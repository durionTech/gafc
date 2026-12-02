-- Event schedules: multi-day events, several weekdays, a day of the month, a time per weekday.
-- Run in Supabase Dashboard > SQL Editor AFTER 03_event_repeats.sql and BEFORE deploying the matching code.
-- Safe to run again. Existing events keep working.
-- Rollback: alter table public.events drop column end_date, drop column weekdays, drop column month_day, drop column day_times;

alter table public.events
  add column if not exists end_date date,
  add column if not exists weekdays smallint[] not null default '{}',
  add column if not exists month_day smallint check (month_day between 1 and 31),
  add column if not exists day_times jsonb not null default '{}';

alter table public.events drop constraint if exists events_end_after_start;
alter table public.events
  add constraint events_end_after_start check (end_date is null or end_date >= date);

select column_name, data_type, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'events'
order by ordinal_position;
