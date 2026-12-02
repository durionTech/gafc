-- Repeating events. Run in Supabase Dashboard > SQL Editor BEFORE deploying the matching code.
-- Safe to run again. Existing events become "does not repeat" and keep working.
-- Rollback: alter table public.events drop column repeat, drop column repeat_until, drop column skipped_dates;

alter table public.events
  add column if not exists repeat text not null default 'none'
    check (repeat in ('none', 'weekly', 'monthly')),
  add column if not exists repeat_until date,
  add column if not exists skipped_dates date[] not null default '{}';

select column_name, data_type, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'events'
order by ordinal_position;
