/* 9호관 무한 쌓기 순위표
 * 지금은 "이 기기(브라우저)"에만 저장하는 로컬 버전이에요.
 * 나중에 학교 전체 순위를 만들 때는 아래 local 객체와 똑같은 함수(submit, players, depts)를 가진
 * 온라인 버전(Firebase / Supabase 무료 플랜 등)을 만들어서 DMU_LB.backend 만 바꿔 끼우면 돼요.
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
      if (!cur || r.floors > cur.floors || (r.floors === cur.floors && r.score > cur.score)) m.set(k, r);
    });
    return [...m.values()].sort((a, b) => b.floors - a.floors || b.score - a.score || a.at - b.at);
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

  window.DMU_LB = {
    backend: local,
    submit: (rec) => window.DMU_LB.backend.submit(rec),
    players: (n) => window.DMU_LB.backend.players(n),
    depts: () => window.DMU_LB.backend.depts(),
    isLocal: () => window.DMU_LB.backend.name === "local",
  };
})();
