begin;

create table if not exists public.diarys (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  title text not null check (btrim(title) <> ''),
  content text not null default '',
  place text,
  weather jsonb,
  mood jsonb
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.diarys, public.todos to anon, authenticated;

alter table public.diarys enable row level security;
alter table public.todos enable row level security;

drop policy if exists "Shared practice diarys" on public.diarys;
create policy "Shared practice diarys" on public.diarys
  as permissive for all to anon, authenticated
  using (true) with check (true);

drop policy if exists "Shared practice todos" on public.todos;
create policy "Shared practice todos" on public.todos
  as permissive for all to anon, authenticated
  using (true) with check (true);

commit;
