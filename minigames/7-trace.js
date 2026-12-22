/* 7호관 · 설계도 따라 그리기
 * 7호관은 건축·실내건축·시각디자인 학과가 쓰는 건물이에요. 그래서 7호관 게임은 '설계도'예요.
 * 점선으로 그려진 층 평면도를 손가락(마우스)으로 따라 그리면 그 층이 완성되고,
 * 그 층의 이름과 시설이 옆 단면도에 하나씩 나타나요. 층 지식은 몰라도 되고, 그리면서 알게 돼요.
 */
(function () {
  // 아래층부터 위층까지. pts: 0~1 좌표로 된 평면도 외곽선(닫힌 도형)
  const FLOORS = [
    { f: "B1", rooms: "실험실습실 · 구조재료실험실", pts: [[.15,.3],[.85,.3],[.85,.7],[.15,.7]] },
    { f: "1F", rooms: "전산실습실 · 실험실습실 · 강의실 · 출력실", pts: [[.15,.15],[.45,.15],[.45,.55],[.85,.55],[.85,.85],[.15,.85]] },
    { f: "2F", rooms: "모형제작실 · 설계실 · 동아리실 · 강의실", pts: [[.12,.18],[.38,.18],[.38,.55],[.62,.55],[.62,.18],[.88,.18],[.88,.82],[.12,.82]] },
    { f: "3F", rooms: "생활환경공학부 사무실 (건축·실내·시각·AR·VR) · 교수연구실", pts: [[.1,.15],[.9,.15],[.9,.42],[.62,.42],[.62,.85],[.38,.85],[.38,.42],[.1,.42]] },
    { f: "4F", rooms: "설계실 · 강의실 · 동아리실 · 실험실습실", pts: [[.35,.12],[.65,.12],[.65,.35],[.88,.35],[.88,.65],[.65,.65],[.65,.88],[.35,.88],[.35,.65],[.12,.65],[.12,.35],[.35,.35]] },
    { f: "5F", rooms: "통합설계실 · 모형제작실 · 재료실습실 · 전산실습실", pts: [[.12,.15],[.4,.15],[.4,.35],[.65,.35],[.65,.58],[.88,.58],[.88,.85],[.12,.85]] },
  ];
  const NEED = 0.88;      // 이만큼 덮으면 그 층 완성
  let built = [];

  MG.setup({
    id: "7", name: "설계도 따라 그리기", time: 90, scoreLabel: "완성 층",
    how: [
      "점선으로 된 7호관 평면도를 손가락(마우스)으로 꾹 누른 채 따라 그려요",
      "선을 거의 다 덮으면 그 층 완성! 위에 그 층 이름과 시설이 나타나요",
      "B1부터 5F까지 6개 층을 다 그리면 클리어 (선 밖으로 많이 벗어나면 시간 -2초)",
    ],
    learnHint: "7호관은 건축·실내건축·시각디자인 과가 쓰는 건물! 2F·5F 모형제작실, 3F 학부 사무실처럼 설계 수업 공간이 층마다 있어요.",
    start(ctx) {
      const { area, h } = ctx;
      built = [];
      let fi = 0, pts = [], covered = [], drawing = false, last = null, offRun = 0, trail = [];

      const wrap = h("div", "tr-wrap");
      const sec = h("div", "tr-sec");
      const rows = FLOORS.map((F) => { const r = h("div", "tr-row"); r.append(h("b", null, F.f), h("span", null, "？ 아직 몰라요")); return r; }).reverse();
      rows.forEach((r) => sec.appendChild(r));
      const tip = h("p", "tr-tip", "7호관 B1 평면도를 따라 그려 보세요");
      const board = h("div", "tr-board");
      const cv = document.createElement("canvas"); board.appendChild(cv);
      const meter = h("div", "tr-meter"); const fill = h("i"); meter.appendChild(fill);
      wrap.append(sec, tip, board, meter); area.appendChild(wrap);
      const g = cv.getContext("2d");
      let W = 0, D = 1;

      function rowOf(i) { return rows[FLOORS.length - 1 - i]; }
      function resize() {
        const r = board.getBoundingClientRect(); W = Math.min(r.width, r.height); D = window.devicePixelRatio || 1;
        cv.style.width = cv.style.height = W + "px"; cv.width = cv.height = Math.round(W * D);
        sample(); draw();
      }
      // 외곽선 위에 촘촘한 점을 찍어 두고, 손가락이 지나간 점을 '덮였다'로 표시
      function sample() {
        if (!FLOORS[fi]) return;
        const P = FLOORS[fi].pts.map(([x, y]) => [x * W, y * W]);
        const keep = pts.length ? covered.filter(Boolean).length / pts.length : 0;
        pts = [];
        for (let i = 0; i < P.length; i++) {
          const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
          const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 6));
          for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
        }
        covered = pts.map((_, i) => keep > 0 && i / pts.length < keep);
      }
      function draw() {
        if (!FLOORS[fi]) return;
        g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, W);
        // 모눈종이
        g.strokeStyle = "#cfe0f5"; g.lineWidth = 1;
        for (let x = 0; x <= W; x += W / 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, W); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(W, x); g.stroke(); }
        // 점선 외곽선
        const P = FLOORS[fi].pts.map(([x, y]) => [x * W, y * W]);
        g.setLineDash([8, 8]); g.strokeStyle = "#2f5fa8"; g.lineWidth = 4; g.lineJoin = "round";
        g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.setLineDash([]);
        // 덮인 부분
        g.fillStyle = "#ff7a45";
        pts.forEach(([x, y], i) => { if (covered[i]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
        // 손가락 자국
        if (trail.length > 1) { g.strokeStyle = "#1d243355"; g.lineWidth = 3; g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
        g.fillStyle = "#1d2433"; g.font = `900 ${Math.round(W * 0.07)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(FLOORS[fi].f, W / 2, W * 0.5);
        const r = covered.filter(Boolean).length / pts.length;
        fill.style.transform = `scaleX(${Math.min(1, r / NEED)})`;
      }
      function setFloor() {
        rows.forEach((r) => r.classList.remove("now")); rowOf(fi).classList.add("now");
        rowOf(fi).querySelector("span").textContent = "✏️ 지금 그리는 중";
        setTimeout(() => { if (FLOORS[fi]) tip.textContent = `7호관 ${FLOORS[fi].f} 평면도를 따라 그려 보세요`; }, 900);
        pts = []; trail = []; sample(); draw();
      }
      function at(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      function rub([x, y]) {
        const R = Math.max(16, W * 0.05);
        let hit = false;
        for (let i = 0; i < pts.length; i++) {
          const d = Math.hypot(pts[i][0] - x, pts[i][1] - y);
          if (d < R) { hit = true; covered[i] = true; } else if (d < R * 1.6) hit = true;
        }
        if (!hit) {
          offRun++;
          if (offRun === 25) { ctx.addTime(-2); ctx.sfx.bad(); tip.textContent = "선 밖이에요! 점선을 따라가요 (-2초)"; ctx.shake(board); offRun = 0; drawing = false; trail = []; }
        } else offRun = Math.max(0, offRun - 1);
      }
      function check() {
        const r = covered.filter(Boolean).length / pts.length;
        if (r < NEED) return;
        const F = FLOORS[fi];
        ctx.sfx.good(); built.push([F.f, F.rooms]);
        const row = rowOf(fi); row.classList.remove("now"); row.classList.add("done"); row.querySelector("span").textContent = F.rooms;
        ctx.setScore(built.length); ctx.setProgress(built.length / FLOORS.length);
        tip.textContent = `🏗️ ${F.f} 완성! ${F.rooms.split(" · ")[0]} 등장`;
        drawing = false; trail = [];
        fi++;
        if (fi >= FLOORS.length) { setTimeout(() => ctx.win("B1부터 5F까지 7호관 설계도 완성! 🏗️"), 300); return; }
        setTimeout(setFloor, 250);
      }
      cv.addEventListener("pointerdown", (e) => { if (!ctx.running) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); drawing = true; last = at(e); trail = [last]; rub(last); draw(); });
      cv.addEventListener("pointermove", (e) => {
        if (!drawing || !ctx.running || !FLOORS[fi]) return;
        const p = at(e);
        // 빠르게 움직여도 빈틈이 없도록 사이 구간도 채워 줌
        const n = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 5);
        for (let k = 1; k <= n; k++) rub([last[0] + (p[0] - last[0]) * k / n, last[1] + (p[1] - last[1]) * k / n]);
        last = p; trail.push(p); if (trail.length > 60) trail.shift();
        draw(); check();
      });
      const up = () => { drawing = false; trail = []; draw(); };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      window.addEventListener("resize", resize);
      window.__tr = { path: () => { const r = cv.getBoundingClientRect(); return FLOORS[fi] ? FLOORS[fi].pts.map(([x, y]) => [r.left + x * W, r.top + y * W]) : null; }, get fi() { return fi; } }; // 자동 테스트용
      requestAnimationFrame(() => { resize(); setFloor(); });
    },
    learned() { return built.length ? built : FLOORS.map((F) => [F.f, F.rooms]); },
  });
})();
