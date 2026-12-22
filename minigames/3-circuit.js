/* 3호관 · 회로 이어 붙이기: 같은 색 단자끼리 선을 그어 연결 (선끼리 겹치면 안 돼요) */
(function () {
  // 각 판: 크기, 단자 쌍 [층, 이름, 아이콘, 색, 시작칸, 끝칸]
  const LEVELS = [
    { n: 5, pairs: [
      ["1F", "보건실", "💊", "#ff6b6b", [0, 0], [2, 4]],
      ["2F", "컴퓨터공학부 사무실", "💻", "#4dabf7", [1, 0], [4, 4]],
      ["4F", "전기전자통신공학부 사무실", "⚡", "#ffd43b", [2, 0], [4, 3]],
    ] },
    { n: 5, pairs: [
      ["1F", "총학생회", "📣", "#ff6b6b", [0, 0], [4, 0]],
      ["1F", "학생상담센터", "💬", "#b197fc", [0, 1], [4, 4]],
      ["3F", "전기전자통신공학부", "🔌", "#69db7c", [1, 1], [4, 3]],
      ["5F", "실험실습실", "🔬", "#4dabf7", [2, 1], [4, 2]],
    ] },
    { n: 6, pairs: [
      ["1F", "장애학생지원실", "🤝", "#ff6b6b", [0, 0], [5, 0]],
      ["1F", "여학생휴게실", "🛋️", "#f783ac", [0, 1], [2, 5]],
      ["2F", "전산실습실", "🖥️", "#4dabf7", [1, 1], [5, 5]],
      ["3F", "전산실습실", "⌨️", "#69db7c", [2, 1], [4, 4]],
      ["4F", "전기전자 실험실습실", "⚡", "#ffd43b", [2, 2], [4, 3]],
    ] },
  ];
  let learnedSet = new Map();

  MG.setup({
    id: "3", name: "회로 이어 붙이기", time: 100, scoreLabel: "판",
    how: ["같은 색 동그라미(단자)끼리 손가락으로 선을 그어 이어요", "판의 빈칸을 하나도 남기지 말고 모두 채워야 해요! 선을 구불구불 돌려서 채워 보세요", "선끼리는 겹칠 수 없어요. 막히면 선을 다시 그으면 돼요", "이을 때마다 3호관 그 층에 불이 켜져요. 3판 깨면 클리어!"],
    learnHint: "3호관 1층에 총학생회 · 보건실 · 학생상담센터처럼 학교생활에 꼭 필요한 곳이 몰려 있어요. 2층 컴공 사무실, 3층 전산실습실, 4층 전기전자 사무실도!",
    start(ctx) {
      const { area, h } = ctx;
      learnedSet = new Map();
      const wrap = h("div", "cc-wrap");
      const floors = h("div", "cc-floors");
      const flEls = {};
      ["1F", "2F", "3F", "4F", "5F"].forEach((f) => { const d = h("div", "cc-fl", `3호관 ${f}`); flEls[f] = d; floors.appendChild(d); });
      const info = h("p", "cc-info", "같은 색끼리 이어서 빈칸을 모두 채우세요");
      const board = h("div", "cc-board");
      const cv = h("canvas"); board.appendChild(cv);
      wrap.append(floors, info, board); area.appendChild(wrap);
      const g = cv.getContext("2d");

      let L, lvl = 0, paths, cell, size, active = -1, done;
      function load(i) {
        lvl = i; L = LEVELS[i];
        paths = L.pairs.map((p) => [p[4]]); done = L.pairs.map(() => false); active = -1;
        Object.values(flEls).forEach((e) => e.classList.remove("on"));
        info.textContent = `${i + 1}/3판 · 같은 색끼리 이어서 빈칸을 모두 채우세요`;
        fit();
      }
      function fit() {
        const r = board.getBoundingClientRect();
        size = Math.floor(Math.min(r.width, r.height, 440));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = size * dpr; cv.height = size * dpr; cv.style.width = cv.style.height = `${size}px`;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        cell = size / L.n; draw();
      }
      const key = (c) => `${c[0]},${c[1]}`;
      function endpointAt(c) { for (let i = 0; i < L.pairs.length; i++) { const p = L.pairs[i]; if (key(p[4]) === key(c) || key(p[5]) === key(c)) return i; } return -1; }
      function pathAt(c) { for (let i = 0; i < paths.length; i++) if (paths[i].some((x) => key(x) === key(c))) return i; return -1; }
      function cellFrom(e) {
        const r = cv.getBoundingClientRect();
        const c = Math.floor((e.clientX - r.left) / (r.width / L.n)), rr = Math.floor((e.clientY - r.top) / (r.height / L.n));
        return c >= 0 && rr >= 0 && c < L.n && rr < L.n ? [rr, c] : null;
      }
      let tAnim = 0;
      ctx.onTick((dt) => { tAnim += dt; if (done.some(Boolean)) draw(); });
      function draw() {
        g.clearRect(0, 0, size, size);
        // 기판: 칸마다 구리 패드 + 옅은 격자
        g.strokeStyle = "#ffffff12"; g.lineWidth = 1;
        for (let i = 1; i < L.n; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, size); g.moveTo(0, i * cell); g.lineTo(size, i * cell); g.stroke(); }
        g.fillStyle = "#c9a24a33";
        for (let r = 0; r < L.n; r++) for (let c = 0; c < L.n; c++) { g.beginPath(); g.arc(c * cell + cell / 2, r * cell + cell / 2, cell * 0.07, 0, Math.PI * 2); g.fill(); }
        const ctr = (c) => [c[1] * cell + cell / 2, c[0] * cell + cell / 2];
        const line = (p) => { g.beginPath(); p.forEach((c, k) => { const [x, y] = ctr(c); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
        g.lineCap = g.lineJoin = "round";
        paths.forEach((p, i) => {
          if (p.length < 2) return;
          const col = L.pairs[i][3];
          // 전선: 어두운 테두리 → 색 → 가운데 하이라이트
          g.strokeStyle = "#0008"; g.lineWidth = cell * 0.40; line(p);
          if (done[i]) { g.shadowColor = col; g.shadowBlur = 18; }
          g.strokeStyle = col; g.lineWidth = cell * 0.30; line(p);
          g.shadowBlur = 0;
          g.strokeStyle = "#ffffff66"; g.lineWidth = cell * 0.07; line(p);
          // 다 이은 선에는 전기가 흘러가는 빛 알갱이
          if (done[i]) {
            const n = p.length - 1;
            for (let k = 0; k < 2; k++) {
              const f = ((tAnim * 2.2 + k * n / 2) % n), a = Math.floor(f), b = Math.min(n, a + 1), u = f - a;
              const [x1, y1] = ctr(p[a]), [x2, y2] = ctr(p[b]);
              g.fillStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 10;
              g.beginPath(); g.arc(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, cell * 0.08, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
            }
          }
        });
        L.pairs.forEach((p, i) => {
          [p[4], p[5]].forEach((c, k) => {
            const [x, y] = ctr(c), R = cell * 0.36;
            // 단자: 그림자 → 은색 링 → 색 → 반사광
            g.fillStyle = "#0007"; g.beginPath(); g.arc(x, y + 3, R + 2, 0, Math.PI * 2); g.fill();
            g.fillStyle = done[i] ? "#fff6c2" : "#d6dce6"; g.beginPath(); g.arc(x, y, R + 3, 0, Math.PI * 2); g.fill();
            const gr = g.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
            gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, p[3]); gr.addColorStop(1, p[3]);
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#1d2433"; g.textAlign = "center"; g.textBaseline = "middle";
            g.font = k ? `${Math.round(cell * 0.36)}px system-ui, sans-serif` : `900 ${Math.round(cell * 0.26)}px system-ui, sans-serif`;
            g.fillText(k ? p[2] : p[0], x, y + 1);
          });
        });
      }
      function complete(i) {
        const p = paths[i], end = key(p[p.length - 1]);
        return p.length > 1 && (end === key(L.pairs[i][5]) || end === key(L.pairs[i][4])) && key(p[0]) !== end;
      }
      cv.addEventListener("pointerdown", (e) => {
        if (!ctx.running) return;
        const c = cellFrom(e); if (!c) return;
        const ep = endpointAt(c);
        if (ep >= 0) { active = ep; paths[ep] = [c]; done[ep] = false; flEls[L.pairs[ep][0]].classList.toggle("on", done.some((d, j) => d && L.pairs[j][0] === L.pairs[ep][0])); }
        else { const pi = pathAt(c); if (pi < 0) return; active = pi; const k = paths[pi].findIndex((x) => key(x) === key(c)); paths[pi] = paths[pi].slice(0, k + 1); done[pi] = false; }
        try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        draw();
      });
      cv.addEventListener("pointermove", (e) => {
        if (active < 0 || !ctx.running) return;
        const c = cellFrom(e); if (!c) return;
        const p = paths[active], lastC = p[p.length - 1];
        if (key(c) === key(lastC)) return;
        if (Math.abs(c[0] - lastC[0]) + Math.abs(c[1] - lastC[1]) !== 1) return; // 옆 칸만
        const back = p.findIndex((x) => key(x) === key(c));
        if (back >= 0) { paths[active] = p.slice(0, back + 1); draw(); return; }
        if (done[active]) return;
        const ep = endpointAt(c);
        if (ep >= 0 && ep !== active) return;
        const other = pathAt(c);
        if (other >= 0 && other !== active) return; // 다른 선이 있으면 막힘
        p.push(c);
        if (ep === active && complete(active)) {
          done[active] = true;
          const pr = L.pairs[active];
          flEls[pr[0]].classList.add("on");
          learnedSet.set(`${pr[0]} ${pr[1]}`, [pr[0], pr[1]]);
          info.textContent = `💡 ${pr[0]} ${pr[1]} 연결!`;
          ctx.sfx.good();
          const filled = paths.reduce((n, q) => n + q.length, 0) >= L.n * L.n;
          if (done.every(Boolean) && !filled) { info.textContent = "다 이었지만 빈칸이 남았어요! 선을 돌려서 모두 채워 보세요"; ctx.toast("빈칸을 모두 채워야 해요", "bad"); }
          if (done.every(Boolean) && filled) {
            ctx.setScore(lvl + 1);
            if (lvl + 1 >= LEVELS.length) { setTimeout(() => ctx.win("3판 모두 회로를 이어서 3호관 전체에 불을 켰어요!"), 400); }
            else { ctx.toast(`${lvl + 1}판 클리어! ⚡`, "good"); setTimeout(() => ctx.running && load(lvl + 1), 900); }
          }
        } else ctx.sfx.beep(300 + p.length * 30, 0.04, "square", 0.04);
        draw();
      });
      const stop = () => { active = -1; };
      cv.addEventListener("pointerup", stop); cv.addEventListener("pointercancel", stop);
      window.addEventListener("resize", () => L && fit());
      requestAnimationFrame(() => load(0));
    },
    learned() {
      return [["1F", "총학생회 · 대의원회 · 보건실 · 학생상담센터 · 장애학생지원실 · 여학생휴게실 · 통합공동훈련센터"], ["2F", "컴퓨터공학부 사무실 · 전산실습실"], ["3F", "전산실습실 · 컴퓨터공학부 · 전기전자통신공학부"], ["4F", "전기전자통신공학부 사무실 · 실험실습실"], ["5F", "실험실습실 · 강의실"]];
    },
  });
})();
