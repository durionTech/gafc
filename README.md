# Grace Apostolic Faith Church Trust website

Next.js (App Router), Tailwind CSS and Supabase.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values.
3. `npm run dev`, then open http://localhost:3000

Local development uses whichever Supabase project `.env.local` points to.
If that is the live project, changes made in the portal are real.

## Checks

- `npm test`
- `npm run lint`
- `npm run build`

## Pastor portal

Sign in at `/pastor-portal`. Only accounts listed as admins in the database can
change content or read prayer requests.

## Database setup

Run these in the Supabase SQL Editor:

1. `supabase/01_policies.sql` (set the admin email inside it first).
2. `supabase/02_storage.sql`, once the current code is deployed.
3. `supabase/03_event_repeats.sql` (repeating events). Run it before deploying the code that uses it.
4. `supabase/04_event_schedule.sql` (several weekdays, a time per day, multi-day events). Run it after 03 and before deploying.

Keep "Allow new users to sign up" turned off.

## Deploy

Set the three variables from `.env.example` in the hosting settings.
