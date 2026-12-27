-- e-KHTC database. Run this once in Supabase > SQL Editor on a new project.
--
-- Profiles are confidential. The rules below are enforced by the database, so
-- they hold even if someone skips the website and calls the API directly:
--   * a member can read, create and edit only their own profile
--   * management staff can read every profile, but not edit them
--   * nobody else can read anything

-- Who counts as management. There is no way to join from the website.
-- To add someone, first let them register, then run:
--   insert into public.staff (user_id)
--   select id from auth.users where email = 'name@example.com';
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- One row per member. Every column is required, so a profile cannot exist
-- until the membership form is completely filled in.
-- The columns match app/_lib/fields.ts. When you change one, change both.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,

  full_name text not null check (btrim(full_name) <> ''),
  ic_number text not null unique check (ic_number ~ '^[0-9]{12}$'),
  birth_date date not null check (birth_date > '1900-01-01' and birth_date <= current_date),
  gender text not null check (gender in ('Lelaki', 'Perempuan')),
  occupation text not null check (btrim(occupation) <> ''),

  phone text not null check (phone ~ '^0[0-9]{8,10}$'),
  address text not null check (btrim(address) <> ''),
  postcode text not null check (postcode ~ '^[0-9]{5}$'),
  city text not null check (btrim(city) <> ''),
  state text not null check (btrim(state) <> ''),

  kin_name text not null check (btrim(kin_name) <> ''),
  kin_relationship text not null check (btrim(kin_relationship) <> ''),
  kin_phone text not null check (kin_phone ~ '^0[0-9]{8,10}$'),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Set the dates here so that a member cannot choose their own joining date.
create function public.set_profile_dates() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_profile_dates
  before insert or update on public.profiles
  for each row execute function public.set_profile_dates();

alter table public.staff enable row level security;
alter table public.profiles enable row level security;

revoke all on public.staff, public.profiles from anon, authenticated;
grant select on public.staff to authenticated;
grant select, insert, update on public.profiles to authenticated;

create policy "See whether I am staff" on public.staff
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Read own profile, or any profile as staff" on public.profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.staff where staff.user_id = (select auth.uid()))
  );

-- The email must be the one the member signed in with.
create policy "Create own profile" on public.profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()) and email = (select auth.jwt() ->> 'email'));

create policy "Edit own profile" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and email = (select auth.jwt() ->> 'email'));
