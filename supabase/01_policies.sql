-- Phase 0: only listed admins may write content or read prayer requests.
-- Run in Supabase Dashboard > SQL Editor. Edit the email list in step 1 first.
-- Safe to run again. It runs in one transaction: if anything fails, nothing changes.

begin;

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;  -- no policies: no client access
revoke all on public.admins from anon, authenticated;

-- 1. WHO IS AN ADMIN. Replace the placeholder with the real login email(s).
do $$
declare
  emails text[] := array['REPLACE_WITH_ADMIN_EMAIL'];
  missing text;
begin
  select string_agg(e, ', ') into missing
  from unnest(emails) as e
  where not exists (select 1 from auth.users u where lower(u.email) = lower(e));

  if missing is not null or coalesce(array_length(emails, 1), 0) = 0 then
    raise exception 'No user account found for: %. Nothing was changed.', coalesce(missing, '(empty list)');
  end if;

  delete from public.admins;
  insert into public.admins (user_id)
  select u.id from auth.users u
  where lower(u.email) in (select lower(e) from unnest(emails) as e);
end $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2. TABLES. Drop every write policy (and every prayer_requests policy), then
-- allow admins only. Existing public read policies on content tables are kept.
do $$
declare
  content_tables text[] := array[
    'blogs', 'daily_promises', 'daily_verses', 'events', 'gallery',
    'monthly_promises', 'prayer_requests'
  ];
  t text;
  p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename = any (content_tables)
      and (cmd <> 'SELECT' or tablename = 'prayer_requests')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;

  foreach t in array content_tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "Admins manage" on public.%I for all to authenticated '
      || 'using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

-- 3. Visitors may submit a prayer request, nothing else.
create policy "Anyone can submit prayer requests"
  on public.prayer_requests for insert to anon, authenticated
  with check (
    char_length(btrim(name)) between 1 and 200
    and char_length(btrim(prayer_request)) between 1 and 5000
    and char_length(coalesce(email, '')) <= 320
    and char_length(coalesce(phone, '')) <= 30
    and coalesce(status, 'new') not in ('read', 'prayed')
  );

-- 4. STORAGE. The project has two buckets (prayers, promises); admins only.
-- Public buckets still serve their public URLs without a read policy.
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy "Admins manage site files"
  on storage.objects for all to authenticated
  using (bucket_id in ('prayers', 'promises') and (select public.is_admin()))
  with check (bucket_id in ('prayers', 'promises') and (select public.is_admin()));

commit;

-- 5. CHECK. Expect: your email(s) only, and no policy other than
-- "Admins manage...", the public content reads, and the prayer insert.
select u.email as admin from public.admins a join auth.users u on u.id = a.user_id;
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public', 'storage')
order by 1, 2, 4;
