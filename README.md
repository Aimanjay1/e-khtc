# e-KHTC Kelantan

Membership applications and confidential member profiles for KHTC Kelantan.
Built on the same stack as Packet2Flow: Next.js, React, Tailwind CSS and Supabase.

A member registers, fills in the membership form (every field is required) and
gets a profile. Management staff then record updates, marks and fees on it, and the
member pays by QR code and sends the receipt. Only that member and management staff
can see any of this.

| Page | Who | What |
| --- | --- | --- |
| `/` | Everyone | How to apply |
| `/daftar`, `/log-masuk`, `/lupa-kata-laluan` | Everyone | Register, sign in, reset a password |
| `/permohonan` | Signed-in members | The membership form, also used to edit |
| `/profil` | Signed-in members | Own profile, updates, marks, fees and payment QR code |
| `/pengurusan` | Management staff | Member list, search and each profile, where records are added |
| `/yuran` | Management staff | Charge a fee to every member, upload the payment QR code |

## Set up

1. Create a new project at [supabase.com](https://supabase.com/dashboard). Keep it
   separate from other apps, because this one holds IC numbers and addresses.
2. In **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql) and run it once.
   Then do the same with [`supabase/002-records.sql`](supabase/002-records.sql).
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. Run `npm install`, then `npm run dev`, and open http://localhost:3000.

To put it online, import the repository in Vercel, add the same two values as
environment variables, and set the site's address in Supabase under
**Authentication > URL Configuration** (Site URL, and `<address>/log-masuk` and
`<address>/kata-laluan-baharu` as redirect URLs). Without that, the links in emails go
to the wrong place. Supabase's built-in email is only for testing, so set up your own
under **Custom SMTP** before members need confirmation or password reset emails.

### Already ran `schema.sql` before?

Run only `002-records.sql`, before you start the new version of the site. It keeps
existing profiles. Their members are asked to fill in the new questions.

## Add management staff

The person registers on the website first. Then run this in the SQL Editor:

```sql
insert into public.staff (user_id, name)
select id, 'Cikgu Contoh' from auth.users where email = 'name@example.com'
on conflict (user_id) do update set name = excluded.name;
```

The name is shown next to the updates and marks they record. Run it again to change it.

## Change the form

The questions are listed in [`app/_lib/fields.ts`](app/_lib/fields.ts). The form, its
checks and the profile page all follow that list. Each question is also a column in
the `profiles` table, so add, rename or drop the matching column as well.

Update categories and assessment aspects are in [`app/_lib/records.ts`](app/_lib/records.ts).
