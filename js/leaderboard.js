/* 9호관 무한 쌓기 순위표
 * - js/config.js 에 Supabase 값이 없으면: 이 기기(브라우저)에만 저장하는 로컬 버전
 * - 값이 있으면: Supabase 무료 플랜 서버에 저장해서 학교 전체 순위를 보여줘요 (supabase/setup.sql 참고)
 *   서버에 연결이 안 되면 그 순간만 로컬로 대신 저장해요.
 * 저장하는 정보: 닉네임, 학과, 입학년도(예: 26학번), 층수, 점수, 시간. (학번 전체는 저장하지 않아요)
 */
(function () {
  const KEY = "dmu-lb-v1";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } };
  const save = (arr) => { try { localStorage.setItem(KEY, JSON.stringify(arr.slice(-500))); } catch (e) {} };

  // 같은 사람(닉네임+학과+학번) 기록 중 최고 기록만 남기기
  const bestPerPlayer = (rows) => {
    const m = new Map();
    rows.forEach((r) => {
      const k = `${r.nick}|${r.dept}|${r.year}`;
      const cur = m.get(k);
      if (!cur || r.floors > cur.floors) m.set(k, r);
    });
    return [...m.values()].sort((a, b) => b.floors - a.floors || a.at - b.at); // 층수 → 먼저 세운 사람
  };

  const local = {
    name: "local",
    async submit(rec) {
      const rows = load();
      const r = { ...rec, at: Date.now() };
      rows.push(r);
      save(rows);
      const players = bestPerPlayer(rows);
      const me = players.findIndex((p) => p.nick === r.nick && p.dept === r.dept && p.year === r.year);
      const depts = await local.depts();
      return { playerRank: me + 1, deptRank: depts.findIndex((d) => d.dept === r.dept) + 1, best: players[me] };
    },
    async profile() { return null; },
    async players(limit = 50) { return bestPerPlayer(load()).slice(0, limit); },
    // 학과 순위: 학과 사람들 최고 층수를 모두 더한 값 (많이 참여할수록 유리)
    async depts() {
      const m = new Map();
      bestPerPlayer(load()).forEach((p) => {
        const d = m.get(p.dept) || { dept: p.dept, floors: 0, players: 0, top: 0 };
        d.floors += p.floors; d.players++; d.top = Math.max(d.top, p.floors);
        m.set(p.dept, d);
      });
      return [...m.values()].sort((a, b) => b.floors - a.floors || b.top - a.top);
    },
  };

  const O = window.DMU_ONLINE;
  const online = {
    name: "online",
    // 이어하기 코드 1개 = 순위표 1줄. 학과·학번은 첫 기록 때 잠겨요.
    async submit(rec) {
      const code = window.DMU_PROGRESS && window.DMU_PROGRESS.code(true);
      try {
        return await O.rpc("submit_score", { p_code: code, p_nick: rec.nick, p_dept: rec.dept, p_year: rec.year, p_floors: rec.floors, p_score: rec.score });
      } catch (e) {
        if (e.server) {
          let lock = null; try { lock = JSON.parse(e.detail || "null"); } catch (x) {}
          return { error: e.message, lock };
        }
        window.DMU_LB.backend = local; // 서버에 연결이 안 되면 이번엔 로컬로
        return local.submit(rec);
      }
    },
    async profile() {
      const code = window.DMU_PROGRESS && window.DMU_PROGRESS.code(false);
      if (!code) return null;
      try { return await O.rpc("get_profile", { p_code: code }); } catch (e) { return null; }
    },
    async players(limit = 50) {
      const code = window.DMU_PROGRESS && window.DMU_PROGRESS.code(false);
      try { return (await O.rpc("top_players", { p_limit: limit, p_code: code || null })).map((r) => ({ ...r, at: Date.parse(r.at) })); }
      catch (e) { window.DMU_LB.backend = local; return local.players(limit); }
    },
    async depts() {
      try { return (await O.rpc("top_depts", {})).map((d) => ({ ...d, floors: +d.floors, players: +d.players })); }
      catch (e) { window.DMU_LB.backend = local; return local.depts(); }
    },
  };

  /* 예시 기록: 아직 진짜 기록이 없는 학과를 화면에서만 한 줄씩 보여줘요 (서버에는 저장하지 않아요).
   * 진짜 기록은 항상 위에 진짜 순위 번호로, 예시는 그 아래에 "예시" 표시로만 나와요.
   * 그래서 기록을 남겼을 때 받는 순위와 화면 순위가 어긋나지 않고, 진짜 기록이 들어온 학과의 예시는 바로 사라져요. */
  const SAMPLE_NICKS = ["쌓기새싹", "층층이", "블록요정", "꼭대기", "한층더", "탑쌓기왕", "구름위", "벽돌장인"];
  const seed = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const sampleDepts = () => (window.DMU_DEPARTMENTS || []).filter((d) => !/^기타/.test(d));
  const sampleFloors = (d) => 4 + (seed(d) % 15); // 4~18층
  // have: 진짜 기록이 있는 학과 (개인 순위는 상위 일부만 받아오니까 학과 순위로 판단해요)
  function withSamples(rows, kind, have = new Set(rows.map((r) => r.dept))) {
    const real = rows.map((r, i) => ({ ...r, rk: i + 1 }));
    const extra = sampleDepts().filter((d) => !have.has(d)).map((d) => kind === "players"
      ? { nick: SAMPLE_NICKS[seed(d) % SAMPLE_NICKS.length], dept: d, year: "예시 기록", floors: sampleFloors(d), sample: true }
      : { dept: d, floors: sampleFloors(d), players: 0, top: sampleFloors(d), sample: true })
      .sort((a, b) => b.floors - a.floors || a.dept.localeCompare(b.dept, "ko"));
    return [...real, ...extra];
  }
  const rankCell = (r) => (r.sample ? `<span class="rk sample-rk">예시</span>` : `<span class="rk">${r.rk <= 3 ? ["🥇", "🥈", "🥉"][r.rk - 1] : r.rk}</span>`);

  window.DMU_LB = {
    backend: O && O.enabled ? online : local,
    submit: (rec) => window.DMU_LB.backend.submit(rec),
    players: (n) => window.DMU_LB.backend.players(n),
    profile: () => window.DMU_LB.backend.profile(),
    depts: () => window.DMU_LB.backend.depts(),
    isLocal: () => window.DMU_LB.backend.name === "local",
    withSamples, rankCell,
    // 순위표 한 화면 분량: 진짜 기록 + 예시. hasSample이 false면 예시 안내 문구도 숨겨요.
    async board(kind) {
      const depts = await window.DMU_LB.depts();
      const real = kind === "players" ? await window.DMU_LB.players(50) : depts;
      const rows = withSamples(real, kind, new Set(depts.map((d) => d.dept)));
      return { rows, hasSample: rows.some((r) => r.sample) };
    },
  };
})();
