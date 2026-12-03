-- Prayer form submit: one function saves the request and enforces the limits.
-- Run in Supabase Dashboard > SQL Editor AFTER 01-04 and BEFORE deploying the code that calls it.
-- Safe to run again; the old form keeps working until the new code is live.
-- Rollback: drop function public.submit_prayer_request(text, text, text, text, text);
--           alter table public.prayer_requests drop column ip_hash;

alter table public.prayer_requests add column if not exists ip_hash text;

create index if not exists prayer_requests_ip_hash_created_idx
  on public.prayer_requests (ip_hash, created_at);
create index if not exists prayer_requests_email_created_idx
  on public.prayer_requests (lower(email), created_at) where email is not null;

create or replace function public.submit_prayer_request(
  p_name text, p_email text, p_phone text, p_request text, p_ip_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(btrim(coalesce(p_email, '')), '');
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  in_hour int;
  from_ip int := 0;
  for_email int := 0;
  new_id uuid;
begin
  -- Same limits as the form and the table policy.
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 200
     or char_length(btrim(coalesce(p_request, ''))) not between 1 and 5000
     or char_length(coalesce(v_email, '')) > 320
     or char_length(coalesce(v_phone, '')) > 30 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  -- At most 200 requests an hour in total, and 5 an hour from one address.
  select count(*) into in_hour from public.prayer_requests
    where created_at > now() - interval '1 hour';
  if p_ip_hash is not null then
    select count(*) into from_ip from public.prayer_requests
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  end if;
  if in_hour >= 200 or from_ip >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;

  if v_email is not null then
    select count(*) into for_email from public.prayer_requests
      where lower(email) = lower(v_email) and created_at > now() - interval '24 hours';
  end if;

  insert into public.prayer_requests (name, email, phone, prayer_request, status, ip_hash)
  values (btrim(p_name), v_email, v_phone, btrim(p_request), 'new', p_ip_hash)
  returning id into new_id;

  -- A confirmation email is allowed for the first 3 requests from one address in 24 hours.
  return jsonb_build_object('ok', true, 'id', new_id, 'confirm', v_email is not null and for_email < 3);
end $$;

revoke all on function public.submit_prayer_request(text, text, text, text, text) from public;
grant execute on function public.submit_prayer_request(text, text, text, text, text) to anon, authenticated;

-- Later, once the new code is live: drop the old open insert so this function is the only way in.
-- drop policy "Anyone can submit prayer requests" on public.prayer_requests;
