-- DMU 캠퍼스 쌓기 · Supabase 설정 SQL (무료 플랜용)
-- Supabase 대시보드 → SQL Editor → New query 에 이 파일 내용을 통째로 붙여넣고 Run 하세요.
-- 여러 번 실행해도 괜찮아요.
--
-- 보안 방식: 테이블은 브라우저(anon)에서 직접 읽고 쓰지 못하게 막아 두고(RLS 켜고 정책 없음),
-- 아래 함수들(rpc)로만 정해진 일(기록 올리기, 순위 보기, 진행도 저장/불러오기)을 할 수 있어요.
-- 함수 안에서 글자 수·숫자 범위를 검사해서 이상한 값은 거절해요.

-- 1) 9호관 무한 쌓기 기록 --------------------------------------------------
create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  nick       text not null check (char_length(nick) between 1 and 10),
  dept       text not null check (char_length(dept) between 1 and 30),
  year       text not null check (char_length(year) between 1 and 8),
  floors     int  not null check (floors between 0 and 500),
  score      int  not null check (score between 0 and 10000000),
  created_at timestamptz not null default now()
);
create index if not exists scores_rank_idx on public.scores (floors desc, score desc);
alter table public.scores enable row level security;

-- 2) 1~8호관 클리어 진행도 (이어하기 코드로 다른 기기에서 불러오기) --------------
create table if not exists public.progress (
  code       text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  cleared    text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;

-- 브라우저 역할은 테이블에 직접 접근 못 하게
revoke all on public.scores, public.progress from anon, authenticated;

-- 3) 함수들 ----------------------------------------------------------------
-- 같은 사람(닉네임+학과+학번) 중 최고 기록만
create or replace function public.top_players(p_limit int default 50)
returns table (nick text, dept text, year text, floors int, score int, at timestamptz)
language sql stable security definer set search_path = public as $$
  select nick, dept, year, floors, score, created_at
  from (
    select distinct on (nick, dept, year) nick, dept, year, floors, score, created_at
    from scores order by nick, dept, year, floors desc, score desc, created_at
  ) b
  order by floors desc, score desc, created_at
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- 학과 순위: 학과 사람들 최고 층수 합계
create or replace function public.top_depts()
returns table (dept text, floors bigint, players bigint, top int)
language sql stable security definer set search_path = public as $$
  select dept, sum(floors), count(*), max(floors)
  from (
    select distinct on (nick, dept, year) nick, dept, year, floors
    from scores order by nick, dept, year, floors desc, score desc
  ) b
  group by dept
  order by sum(floors) desc, max(floors) desc;
$$;

create or replace function public.submit_score(p_nick text, p_dept text, p_year text, p_floors int, p_score int)
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_nick text := btrim(p_nick);
  v_player_rank int; v_dept_rank int; v_best record;
begin
  if v_nick is null or char_length(v_nick) not between 1 and 10 then raise exception 'bad nick'; end if;
  -- 같은 사람이 너무 빨리 연속으로 올리는 것 막기 (5초)
  if exists (select 1 from scores where nick = v_nick and dept = p_dept and year = p_year
             and created_at > now() - interval '5 seconds') then
    raise exception 'too fast';
  end if;
  insert into scores (nick, dept, year, floors, score) values (v_nick, p_dept, p_year, p_floors, p_score);

  select floors, score into v_best from scores
    where nick = v_nick and dept = p_dept and year = p_year
    order by floors desc, score desc limit 1;
  select 1 + count(*) into v_player_rank from (
    select distinct on (nick, dept, year) floors, score
    from scores order by nick, dept, year, floors desc, score desc
  ) b where b.floors > v_best.floors or (b.floors = v_best.floors and b.score > v_best.score);
  select 1 + count(*) into v_dept_rank from top_depts() d
    where d.floors > (select t.floors from top_depts() t where t.dept = p_dept);

  return json_build_object(
    'playerRank', v_player_rank, 'deptRank', v_dept_rank,
    'best', json_build_object('nick', v_nick, 'dept', p_dept, 'year', p_year, 'floors', v_best.floors, 'score', v_best.score));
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

-- 브라우저(anon)는 함수만 실행 가능
revoke all on function public.top_players(int), public.top_depts(),
  public.submit_score(text, text, text, int, int), public.save_progress(text, text[]), public.load_progress(text) from public;
grant execute on function public.top_players(int), public.top_depts(),
  public.submit_score(text, text, text, int, int), public.save_progress(text, text[]), public.load_progress(text) to anon, authenticated;
