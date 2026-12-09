alter table public.todos enable row level security;
alter table public.diaries enable row level security;

drop policy "Shared practice todos" on public.todos;
drop policy "Shared practice diaries" on public.diaries;

revoke select, insert, update, delete on public.todos, public.diaries from anon;

create policy "Owners manage their todos" on public.todos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Owners manage their diaries" on public.diaries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
