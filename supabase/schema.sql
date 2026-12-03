-- 토스트아웃 — 모두의 레시피 표
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여 넣고 Run.
-- 무료 요금제는 프로젝트를 2개까지만 켤 수 있어서, 이미 쓰는 프로젝트에 같이 넣어도 되도록
-- 표·함수 이름 앞에 모두 toastout_ 을 붙였다. 다른 표는 건드리지 않는다.
--
-- 이 사이트는 서버 없이 브라우저가 공개 키(anon)로 바로 읽고 쓴다.
-- 그래서 "누구나 할 수 있는 일"을 DB 가 직접 막는다:
--   · 읽기: 숨겨지지 않은 레시피만
--   · 쓰기: 재료 · 이럴 때 · 이렇게 세 칸만, 글자 수 제한 안에서
--   · 고치기 · 지우기: 아무도 못 함 (관리자는 대시보드에서)
--   · 신고: toastout_report_recipe() 함수로만. 신고 3번이면 자동으로 숨김

create table if not exists public.toastout_recipes (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in (
                'cheese','ham','egg','tomato','basil','lettuce','jam','butter','cream-cheese','crab-stick')),
  when_text   text not null default '' check (char_length(when_text) <= 40),
  how_text    text not null check (char_length(btrim(how_text)) between 1 and 80),
  hidden      boolean not null default false,
  report_count int not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists toastout_recipes_kind_recent on public.toastout_recipes (kind, created_at desc) where not hidden;

alter table public.toastout_recipes enable row level security;

-- 공개 키로는 세 칸만 쓸 수 있다 (hidden · report_count 는 손댈 수 없음)
revoke all on public.toastout_recipes from anon, authenticated;
grant select on public.toastout_recipes to anon, authenticated;
grant insert (kind, when_text, how_text) on public.toastout_recipes to anon, authenticated;

drop policy if exists "숨기지 않은 레시피는 누구나 읽기" on public.toastout_recipes;
create policy "숨기지 않은 레시피는 누구나 읽기" on public.toastout_recipes
  for select to anon, authenticated using (not hidden);

drop policy if exists "누구나 레시피 쓰기" on public.toastout_recipes;
create policy "누구나 레시피 쓰기" on public.toastout_recipes
  for insert to anon, authenticated with check (not hidden and report_count = 0);

-- 신고: 한 번 부를 때마다 1 씩 올리고, 3 번이면 숨긴다.
-- security definer = 이 함수만 표를 고칠 수 있게 (공개 키에는 update 권한이 없으니까)
create or replace function public.toastout_report_recipe(recipe_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.toastout_recipes
     set report_count = report_count + 1,
         hidden = hidden or report_count + 1 >= 3
   where id = recipe_id;
$$;

revoke all on function public.toastout_report_recipe(bigint) from public;
grant execute on function public.toastout_report_recipe(bigint) to anon, authenticated;
