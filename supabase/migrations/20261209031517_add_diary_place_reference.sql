alter table public.diaries
  add column if not exists place_id text,
  add column if not exists place_url text,
  add column if not exists place_keyword text;
