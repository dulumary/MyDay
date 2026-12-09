begin;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.diaries to anon, authenticated;
alter table public.diaries enable row level security;

create policy "Shared practice diaries" on public.diaries
  as permissive for all to anon, authenticated
  using (true) with check (true);

lock table public.diarys in access exclusive mode;
do $$
begin
  if exists (select 1 from public.diarys) then
    raise exception 'diarys contains records and cannot be dropped';
  end if;
end $$;

drop table public.diarys;

commit;
