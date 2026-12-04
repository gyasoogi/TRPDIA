grant usage on schema public to anon, authenticated;

create table if not exists public.post_likes (
  post_id bigint not null check (post_id > 0),
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (post_id, visitor_id)
);

alter table public.post_likes enable row level security;
revoke all on table public.post_likes from public, anon, authenticated;

create or replace function public.get_post_like_state(
  requested_post_ids bigint[],
  current_visitor_id uuid
)
returns table(post_id bigint, like_count bigint, liked boolean)
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
  select requested.post_id,
         count(likes.visitor_id)::bigint,
         coalesce(bool_or(likes.visitor_id = current_visitor_id), false)
  from unnest(requested_post_ids) as requested(post_id)
  left join public.post_likes as likes
    on likes.post_id = requested.post_id
  group by requested.post_id;
$function$;

create or replace function public.toggle_post_like(
  target_post_id bigint,
  current_visitor_id uuid
)
returns table(like_count bigint, liked boolean)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if target_post_id <= 0 then
    raise exception 'post_id must be positive' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.post_likes
    where post_id = target_post_id
      and visitor_id = current_visitor_id
  ) then
    delete from public.post_likes
    where post_id = target_post_id
      and visitor_id = current_visitor_id;
  else
    insert into public.post_likes (post_id, visitor_id)
    values (target_post_id, current_visitor_id)
    on conflict (post_id, visitor_id) do nothing;
  end if;

  return query
  select count(*)::bigint,
         exists (
           select 1
           from public.post_likes
           where post_id = target_post_id
             and visitor_id = current_visitor_id
         )
  from public.post_likes
  where post_id = target_post_id;
end;
$function$;

revoke all on function public.get_post_like_state(bigint[], uuid) from public;
revoke all on function public.toggle_post_like(bigint, uuid) from public;
grant execute on function public.get_post_like_state(bigint[], uuid) to anon, authenticated;
grant execute on function public.toggle_post_like(bigint, uuid) to anon, authenticated;
