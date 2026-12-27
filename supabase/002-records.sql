-- e-KHTC database, part 2: health details, photo, member number, updates,
-- assessments, fees and the payment QR code.
--
-- Run this once in Supabase > SQL Editor, after schema.sql. It keeps every
-- profile that already exists. If any line fails, nothing is changed.
--
-- The rules below are enforced by the database:
--   * a member can read only their own records, and can only add a payment receipt
--   * management staff can read, add and remove records for every member

begin;

-- The name shown next to the updates and assessments a staff member writes.
alter table public.staff add column name text;

create function public.is_staff() returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------- Profiles --

alter table public.profiles
  add column member_no integer generated always as identity unique,
  add column photo_path text,
  add column allergies text,
  add column diet text,
  add column health_issues text,
  add column height_cm numeric(4, 1),
  add column weight_kg numeric(4, 1);

-- "not valid" skips the profiles that already exist, so they are kept. Every
-- new profile, and every edit, must have all of these filled in.
alter table public.profiles
  add constraint photo_required
    check (photo_path is not null and photo_path = user_id || '/photo') not valid,
  add constraint allergies_required
    check (allergies is not null and btrim(allergies) <> '') not valid,
  add constraint diet_required
    check (diet is not null and btrim(diet) <> '') not valid,
  add constraint health_issues_required
    check (health_issues is not null and btrim(health_issues) <> '') not valid,
  add constraint height_required
    check (height_cm is not null and height_cm between 50 and 250) not valid,
  add constraint weight_required
    check (weight_kg is not null and weight_kg between 5 and 300) not valid;

-- ----------------------------------------------------------------- Records --

create table public.updates (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  category text not null check (btrim(category) <> ''),
  note text not null check (btrim(note) <> ''),
  recorded_by text not null,
  created_at timestamptz not null default now()
);

create table public.assessments (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  aspect text not null check (btrim(aspect) <> ''),
  mark integer not null check (mark between 0 and 100),
  assessed_on date not null,
  comment text not null default '',
  recorded_by text not null,
  created_at timestamptz not null default now()
);

create table public.fees (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  title text not null check (btrim(title) <> ''),
  amount numeric(8, 2) not null check (amount > 0),
  receipt_path text,
  paid_on date,
  created_at timestamptz not null default now(),
  -- Stops the same fee from being charged to a member twice.
  unique (user_id, title)
);

create index on public.updates (user_id);
create index on public.assessments (user_id);

-- Fill in who wrote the record here, so that it cannot be faked.
create function public.set_recorded_by() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.recorded_by := coalesce(
    (select name from public.staff where user_id = (select auth.uid())),
    'Pihak pengurusan'
  );
  new.created_at := now();
  return new;
end;
$$;

create trigger set_recorded_by before insert on public.updates
  for each row execute function public.set_recorded_by();
create trigger set_recorded_by before insert on public.assessments
  for each row execute function public.set_recorded_by();

alter table public.updates enable row level security;
alter table public.assessments enable row level security;
alter table public.fees enable row level security;

revoke all on public.updates, public.assessments, public.fees from anon, authenticated;
grant select, insert, delete on public.updates, public.assessments, public.fees to authenticated;
grant update (paid_on) on public.fees to authenticated;

create policy "Read own updates, or any as staff" on public.updates
  for select to authenticated using (user_id = (select auth.uid()) or public.is_staff());
create policy "Staff add updates" on public.updates
  for insert to authenticated with check (public.is_staff());
create policy "Staff remove updates" on public.updates
  for delete to authenticated using (public.is_staff());

create policy "Read own assessments, or any as staff" on public.assessments
  for select to authenticated using (user_id = (select auth.uid()) or public.is_staff());
create policy "Staff add assessments" on public.assessments
  for insert to authenticated with check (public.is_staff());
create policy "Staff remove assessments" on public.assessments
  for delete to authenticated using (public.is_staff());

create policy "Read own fees, or any as staff" on public.fees
  for select to authenticated using (user_id = (select auth.uid()) or public.is_staff());
create policy "Staff add fees" on public.fees
  for insert to authenticated with check (public.is_staff());
create policy "Staff mark fees as paid" on public.fees
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Staff remove fees" on public.fees
  for delete to authenticated using (public.is_staff());

-- Charges one fee to every member. Members who already have a fee with the
-- same title are skipped. Returns how many members were charged.
create function public.charge_all_members(fee_title text, fee_amount numeric) returns integer
language plpgsql set search_path = '' as $$
declare
  charged integer;
begin
  insert into public.fees (user_id, title, amount)
  select user_id, btrim(fee_title), fee_amount from public.profiles
  on conflict (user_id, title) do nothing;
  get diagnostics charged = row_count;
  return charged;
end;
$$;

-- Lets a member attach a receipt to their own unpaid fee, and change nothing
-- else about it. It runs with extra rights, so it checks everything itself.
create function public.submit_receipt(fee_id bigint, path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.fees
  set receipt_path = path
  where id = fee_id
    and user_id = (select auth.uid())
    and paid_on is null
    and path like (select auth.uid()) || '/%';
  if not found then
    raise exception 'This receipt cannot be attached to this fee.';
  end if;
end;
$$;

revoke execute on function
  public.is_staff(),
  public.charge_all_members(text, numeric),
  public.submit_receipt(bigint, text)
from public, anon;
grant execute on function
  public.is_staff(),
  public.charge_all_members(text, numeric),
  public.submit_receipt(bigint, text)
to authenticated;

-- One row per member for the staff list. security_invoker makes it follow the
-- same rules as the tables, so a member sees only their own row.
create view public.member_summary with (security_invoker = true) as
select
  p.user_id,
  p.full_name,
  p.phone,
  p.created_at,
  'KHTC-' || to_char(p.created_at at time zone 'Asia/Kuala_Lumpur', 'YYYY') || '-'
    || lpad(p.member_no::text, greatest(3, length(p.member_no::text)), '0') as member_code,
  (select count(*) from public.fees f where f.user_id = p.user_id) as fees_total,
  (select count(*) from public.fees f
    where f.user_id = p.user_id and f.paid_on is null) as fees_unpaid,
  (select count(*) from public.fees f
    where f.user_id = p.user_id and f.paid_on is null and f.receipt_path is not null)
    as receipts_waiting,
  -- The average of the latest mark in each aspect.
  (select round(avg(latest.mark)) from (
    select distinct on (a.aspect) a.mark from public.assessments a
    where a.user_id = p.user_id
    order by a.aspect, a.assessed_on desc, a.id desc
  ) latest) as average_mark
from public.profiles p;

revoke all on public.member_summary from anon, authenticated;
grant select on public.member_summary to authenticated;

-- ------------------------------------------------------------------- Files --

-- All private: files open only through short-lived links the website asks for.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', false, 2097152, array['image/jpeg']),
  ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'application/pdf']),
  ('payment', 'payment', false, 2097152, array['image/png', 'image/jpeg']);

-- Photos and receipts are kept in a folder named after the member's user id.
create policy "Read own files, or any as staff" on storage.objects
  for select to authenticated using (
    bucket_id in ('photos', 'receipts')
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_staff())
  );
create policy "Add own photo and receipts" on storage.objects
  for insert to authenticated with check (
    bucket_id in ('photos', 'receipts')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Replace own photo" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- The payment QR code: everyone signed in can see it, only staff can change it.
create policy "See the payment QR code" on storage.objects
  for select to authenticated using (bucket_id = 'payment');
create policy "Staff add the payment QR code" on storage.objects
  for insert to authenticated with check (bucket_id = 'payment' and public.is_staff());
create policy "Staff replace the payment QR code" on storage.objects
  for update to authenticated
  using (bucket_id = 'payment' and public.is_staff())
  with check (bucket_id = 'payment' and public.is_staff());

commit;
