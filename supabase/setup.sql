-- DMU 캠퍼스 쌓기 · Supabase 설정 SQL (무료 플랜용) · v3
-- Supabase 대시보드 → SQL Editor → New query 에 이 파일 내용을 통째로 붙여넣고 Run 하세요.
-- 여러 번 실행해도 괜찮아요. (v1 을 이미 실행했어도 그대로 이걸 실행하면 v2 로 바뀌어요)
--
-- v2 규칙: 이어하기 코드 1개 = 순위표 1줄
--   - 처음 기록을 남길 때 고른 학과 · 학번(또는 교직원)은 바꿀 수 없어요
--   - 닉네임은 바꿀 수 있고, 바꾸면 같은 줄의 이름이 바뀌어요
--   - 더 높은 층을 쌓으면 같은 줄의 기록이 올라가요 (새 줄이 생기지 않아요)
-- v3: 점수는 안 쓰고 층수로만 순위를 매겨요. 같은 층이면 그 층을 먼저 쌓은 사람이 위예요.
--
-- 보안 방식: 테이블은 브라우저(anon)에서 직접 읽고 쓰지 못하게 막아 두고(RLS 켜고 정책 없음),
-- 아래 함수들(rpc)로만 정해진 일을 할 수 있어요. 함수 안에서 값을 검사해서 이상한 값은 거절해요.

-- 1) 1~8호관 클리어 진행도 (이어하기 코드) -------------------------------------
create table if not exists public.progress (
  code       text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  cleared    text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;

-- 2) 9호관 순위표: 코드당 한 줄 ---------------------------------------------------
create table if not exists public.players (
  code       text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  nick       text not null check (char_length(nick) between 1 and 10),
  dept       text not null check (char_length(dept) between 1 and 30),
  year       text not null check (year ~ '^([0-9]{2}학번|교직원)$'),
  floors     int  not null check (floors between 0 and 500),
  score      int  not null check (score between 0 and 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.players add column if not exists floors_at timestamptz not null default now();
drop index if exists players_rank_idx;
create index if not exists players_rank2_idx on public.players (floors desc, floors_at);
alter table public.players enable row level security;

-- v1 에서 쓰던 함수 정리 (v1 의 scores 표는 지우지 않고 그대로 둬요. 순위표에는 안 쓰여요)
drop function if exists public.submit_score(text, text, text, int, int);
drop function if exists public.top_players(int);
drop function if exists public.top_depts();
do $$ begin
  if to_regclass('public.scores') is not null then
    execute 'revoke all on public.scores from anon, authenticated';
  end if;
end $$;

revoke all on public.progress, public.players from anon, authenticated;

-- 3) 함수들 ----------------------------------------------------------------
create or replace function public.dmu_depts()
returns text[] language sql immutable as $$
  select array[
    '기계공학과','기계설계공학과','자동화공학과','로봇소프트웨어과',
    '전기공학과','반도체전자공학과','정보통신공학과','소방안전관리과',
    '컴퓨터공학과','컴퓨터소프트웨어공학과','인공지능소프트웨어학과',
    '생명화학공학과','바이오융합공학과','건축과','실내건축디자인과','시각디자인과','AR·VR콘텐츠디자인과',
    '경영학과','세무회계학과','유통마케팅학과','호텔관광학과','경영정보학과','빅데이터경영과',
    '자유전공학과','교양과','기타 (교직원 부서 등)'
  ];
$$;

-- 개인 순위 (p_code 를 주면 내 줄에 me = true)
create or replace function public.top_players(p_limit int default 50, p_code text default null)
returns table (nick text, dept text, year text, floors int, score int, at timestamptz, me boolean)
language sql stable security definer set search_path = public as $$
  select nick, dept, year, floors, score, updated_at, (p_code is not null and code = upper(p_code))
  from players
  order by floors desc, floors_at
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- 학과 순위: 학과 사람들 최고 층수 합계
create or replace function public.top_depts()
returns table (dept text, floors bigint, players bigint, top int)
language sql stable security definer set search_path = public as $$
  select dept, sum(floors), count(*), max(floors)
  from players group by dept
  order by sum(floors) desc, max(floors) desc;
$$;

-- 내 정보 (학과 · 학번 잠금 확인용)
create or replace function public.get_profile(p_code text)
returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('nick', nick, 'dept', dept, 'year', year, 'floors', floors, 'score', score)
  from players where code = upper(p_code);
$$;

create or replace function public.submit_score(p_code text, p_nick text, p_dept text, p_year text, p_floors int, p_score int)
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(coalesce(p_code, ''));
  v_nick text := btrim(coalesce(p_nick, ''));
  v_row players%rowtype;
  v_player_rank int; v_dept_rank int;
begin
  if v_code !~ '^[A-HJ-NP-Z2-9]{8}$' then raise exception 'bad code'; end if;
  if char_length(v_nick) not between 1 and 10 then raise exception 'bad nick'; end if;
  if not (p_dept = any(dmu_depts())) then raise exception 'bad dept'; end if;
  if p_year !~ '^([0-9]{2}학번|교직원)$' then raise exception 'bad year'; end if;
  if p_floors not between 0 and 500 or p_score not between 0 and 10000000 then raise exception 'bad score'; end if;

  select * into v_row from players where code = v_code for update;
  if found then
    if v_row.dept <> p_dept or v_row.year <> p_year then
      raise exception 'locked' using detail = json_build_object('dept', v_row.dept, 'year', v_row.year)::text;
    end if;
    if v_row.updated_at > now() - interval '3 seconds' then raise exception 'too fast'; end if;
    update players set
      nick = v_nick,
      floors    = greatest(floors, p_floors),
      floors_at = case when p_floors > floors then now() else floors_at end,
      updated_at = now()
    where code = v_code
    returning * into v_row;
  else
    insert into players (code, nick, dept, year, floors, score)
    values (v_code, v_nick, p_dept, p_year, p_floors, p_score)
    returning * into v_row;
  end if;

  select 1 + count(*) into v_player_rank from players b
    where b.floors > v_row.floors or (b.floors = v_row.floors and b.floors_at < v_row.floors_at);
  select 1 + count(*) into v_dept_rank from top_depts() d
    where d.floors > (select t.floors from top_depts() t where t.dept = v_row.dept);

  return json_build_object(
    'playerRank', v_player_rank, 'deptRank', v_dept_rank,
    'best', json_build_object('nick', v_row.nick, 'dept', v_row.dept, 'year', v_row.year, 'floors', v_row.floors, 'score', v_row.score));
end;
$$;

-- 진행도 저장: 기존 기록에 합치기만 해요 (지우기 불가)
create or replace function public.save_progress(p_code text, p_cleared text[])
returns text[]
language plpgsql security definer set search_path = public as $$
declare
  v_ok text[] := array['1','1-lib','2','3','4','5','6','7','8','9'];
  v_in text[];
  v_out text[];
begin
  if p_code !~ '^[A-HJ-NP-Z2-9]{8}$' then raise exception 'bad code'; end if;
  select coalesce(array_agg(distinct x), '{}') into v_in from unnest(coalesce(p_cleared, '{}')) x where x = any(v_ok);
  insert into progress (code, cleared) values (p_code, v_in)
  on conflict (code) do update
    set cleared = (select coalesce(array_agg(distinct y), '{}') from unnest(progress.cleared || excluded.cleared) y),
        updated_at = now()
  returning cleared into v_out;
  return v_out;
end;
$$;

create or replace function public.load_progress(p_code text)
returns text[]
language sql stable security definer set search_path = public as $$
  select cleared from progress where code = upper(p_code);
$$;

-- 브라우저(anon)는 이 함수들만 실행 가능
revoke all on function public.top_players(int, text), public.top_depts(), public.get_profile(text),
  public.submit_score(text, text, text, text, int, int), public.save_progress(text, text[]), public.load_progress(text) from public;
grant execute on function public.top_players(int, text), public.top_depts(), public.get_profile(text),
  public.submit_score(text, text, text, text, int, int), public.save_progress(text, text[]), public.load_progress(text) to anon, authenticated;
