# e-KHTC Kelantan

Membership applications and confidential member profiles for KHTC Kelantan.
Built on the same stack as Packet2Flow: Next.js, React, Tailwind CSS and Supabase.

A member registers, fills in the membership form (every field is required) and
gets a profile. Only that member and management staff can see it.

| Page | Who | What |
| --- | --- | --- |
| `/` | Everyone | How to apply |
| `/daftar`, `/log-masuk` | Everyone | Register, sign in |
| `/permohonan` | Signed-in members | The membership form, also used to edit |
| `/profil` | Signed-in members | Own profile |
| `/pengurusan` | Management staff | Member list, search and each profile |

## Set up

1. Create a new project at [supabase.com](https://supabase.com/dashboard). Keep it
   separate from other apps, because this one holds IC numbers and addresses.
2. In **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql) and run it once.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. Run `npm install`, then `npm run dev`, and open http://localhost:3000.

To put it online, import the repository in Vercel, add the same two values as
environment variables, and set the site's address in Supabase under
**Authentication > URL Configuration** (Site URL, and `<address>/log-masuk` as a
redirect URL). Without that, the links in confirmation emails go to the wrong place.

## Add management staff

The person registers on the website first. Then run this in the SQL Editor:

```sql
insert into public.staff (user_id)
select id from auth.users where email = 'name@example.com';
```

## Change the form

The questions are listed in [`app/_lib/fields.ts`](app/_lib/fields.ts). The form, its
checks and the profile page all follow that list. Each question is also a column in
the `profiles` table, so add, rename or drop the matching column as well.
