/* 7호관 · 설계도 외워 그리기
 * 7호관은 건축·실내건축·시각디자인 학과가 쓰는 건물이에요. 그래서 7호관 게임은 '설계도'예요.
 * 층 평면도를 잠깐 보여줬다가 숨기면, 기억나는 대로 손가락(마우스)으로 그려요.
 * 원래 도면과 얼마나 비슷한지 %로 채점하고, 통과하면 그 층의 이름과 시설이 단면도에 나타나요.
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
  const PASS = 60;        // 이 점수(%) 이상이면 그 층 완성
  const SHOW = 2.5;       // 도면을 보여주는 시간(초)
  let built = [], scores = [];

  MG.setup({
    id: "7", name: "설계도 외워 그리기", time: 150, scoreLabel: "완성 층",
    how: [
      "7호관 평면도가 2.5초 동안 보였다가 사라져요. 모양을 잘 기억해 두세요",
      "사라지면 손가락(마우스)으로 기억나는 대로 그리고 '다 그렸어요'를 눌러요",
      `원래 도면과 ${PASS}% 이상 비슷하면 그 층 완성! 위에 그 층 시설이 나타나요. 못 넘으면 도면을 다시 보여줘요`,
    ],
    learnHint: "7호관은 건축·실내건축·시각디자인 과가 쓰는 건물! 2F·5F 모형제작실, 3F 학부 사무실처럼 설계 수업 공간이 층마다 있어요.",
    start(ctx) {
      const { area, h } = ctx;
      built = []; scores = [];
      // phase: show(외우기) → draw(그리기) → judge(채점 결과)
      let fi = 0, phase = "show", showLeft = SHOW, strokes = [], cur = null, tries = 0;

      const wrap = h("div", "tr-wrap");
      const sec = h("div", "tr-sec");
      const rows = FLOORS.map((F) => { const r = h("div", "tr-row"); r.append(h("b", null, F.f), h("span", null, "？ 아직 몰라요")); return r; }).reverse();
      rows.forEach((r) => sec.appendChild(r));
      const tip = h("p", "tr-tip", "");
      const board = h("div", "tr-board");
      const cv = document.createElement("canvas"); board.appendChild(cv);
      const badge = h("div", "tr-badge"); board.appendChild(badge);
      const bar = h("div", "tr-bar");
      const clearBtn = h("button", "mg-btn", "🧽 지우기"); clearBtn.type = "button";
      const doneBtn = h("button", "mg-btn primary", "✔ 다 그렸어요"); doneBtn.type = "button";
      bar.append(clearBtn, doneBtn);
      wrap.append(sec, tip, board, bar); area.appendChild(wrap);
      const g = cv.getContext("2d");
      let W = 0, D = 1;

      function rowOf(i) { return rows[FLOORS.length - 1 - i]; }
      function outline() { return FLOORS[fi].pts.map(([x, y]) => [x * W, y * W]); }
      function resize() {
        const r = board.getBoundingClientRect(); W = Math.min(r.width, r.height); D = window.devicePixelRatio || 1;
        cv.style.width = cv.style.height = W + "px"; cv.width = cv.height = Math.round(W * D);
        draw();
      }
      // 선을 촘촘한 점들로 바꿈 (채점용)
      function dense(P, closed, step) {
        const out = [];
        const n = closed ? P.length : P.length - 1;
        for (let i = 0; i < n; i++) {
          const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
          const k = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
          for (let j = 0; j < k; j++) out.push([ax + (bx - ax) * j / k, ay + (by - ay) * j / k]);
        }
        if (!closed && P.length) out.push(P[P.length - 1]);
        return out;
      }
      function path(P, closed) { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (closed) g.closePath(); g.stroke(); }
      function draw() {
        if (!FLOORS[fi]) return;
        g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, W);
        g.strokeStyle = "#cfe0f5"; g.lineWidth = 1;
        for (let x = 0; x <= W; x += W / 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, W); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(W, x); g.stroke(); }
        g.lineJoin = g.lineCap = "round";
        if (phase === "show" || phase === "judge") {
          g.setLineDash(phase === "judge" ? [8, 8] : []); g.strokeStyle = phase === "judge" ? "#2f5fa8" : "#2f5fa8"; g.lineWidth = phase === "judge" ? 4 : 6;
          path(outline(), true); g.setLineDash([]);
        }
        // 연필 선: 그림자 → 주황 선 → 가운데 밝은 줄
        g.shadowColor = "#ff7a4588"; g.shadowBlur = 6;
        g.strokeStyle = "#ff7a45"; g.lineWidth = 6;
        strokes.forEach((s) => path(s, false));
        g.shadowBlur = 0; g.strokeStyle = "#ffd2b8"; g.lineWidth = 1.5;
        strokes.forEach((s) => path(s, false));
        g.fillStyle = "#1d243355"; g.font = `900 ${Math.round(W * 0.07)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        if (phase === "show") g.fillText(FLOORS[fi].f, W / 2, W * 0.5);
        // 도면 오른쪽 아래 표제란
        const tw = W * 0.34, th = W * 0.09, tx = W - tw - 8, ty = W - th - 8;
        g.fillStyle = "#ffffffdd"; g.fillRect(tx, ty, tw, th); g.strokeStyle = "#2f5fa8"; g.lineWidth = 1.5; g.strokeRect(tx, ty, tw, th);
        g.beginPath(); g.moveTo(tx + tw * 0.38, ty); g.lineTo(tx + tw * 0.38, ty + th); g.stroke();
        g.fillStyle = "#2f5fa8"; g.font = `900 ${Math.round(th * 0.42)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("7호관", tx + tw * 0.19, ty + th / 2); g.fillText(`${FLOORS[fi].f} 평면도`, tx + tw * 0.69, ty + th / 2);
      }
      // 비슷한 정도 = '도면 선을 얼마나 덮었나'와 '그린 선이 도면 근처에 있나'를 둘 다 따져서(조화평균) %로
      function similarity() {
        const A = dense(outline(), true, 4);
        const B = [].concat(...strokes.map((s) => dense(s, false, 4)));
        if (B.length < 5) return 0;
        // 가까울수록 높은 점수: 선에서 R*0.12 안이면 만점, R*1.12 넘게 떨어지면 0점
        const R = W * 0.06, R2 = R * 1.35;
        const credit = (p, Q) => {
          let m = Infinity;
          for (const q of Q) { const dx = q[0] - p[0], dy = q[1] - p[1]; if (Math.abs(dx) < R2 && Math.abs(dy) < R2) m = Math.min(m, Math.hypot(dx, dy)); }
          return Math.max(0, Math.min(1, 1 - (m - R * 0.12) / R));
        };
        const avg = (P, Q) => P.reduce((t, p) => t + credit(p, Q), 0) / P.length;
        const rec = avg(A, B), pre = avg(B, A);
        return rec + pre ? Math.round((200 * rec * pre) / (rec + pre)) : 0;
      }
      function setFloor() {
        phase = "show"; showLeft = SHOW; strokes = []; tries++;
        rows.forEach((r) => r.classList.remove("now")); rowOf(fi).classList.add("now");
        rowOf(fi).querySelector("span").textContent = "✏️ 지금 그리는 중";
        tip.textContent = `👀 7호관 ${FLOORS[fi].f} 평면도를 외워요!`;
        badge.className = "tr-badge"; badge.textContent = "";
        clearBtn.disabled = doneBtn.disabled = true;
        draw();
      }
      ctx.onTick((dt) => {
        if (phase !== "show") return;
        showLeft -= dt;
        badge.className = "tr-badge count"; badge.textContent = Math.max(1, Math.ceil(showLeft));
        if (showLeft <= 0) {
          phase = "draw"; badge.className = "tr-badge"; badge.textContent = "";
          tip.textContent = `✏️ 기억나는 대로 ${FLOORS[fi].f} 모양을 그려요`;
          clearBtn.disabled = doneBtn.disabled = false; ctx.sfx.tap(); draw();
        }
      });
      function judge() {
        if (phase !== "draw" || !ctx.running) return;
        const sc = similarity();
        phase = "judge"; clearBtn.disabled = doneBtn.disabled = true; draw();
        badge.className = "tr-badge " + (sc >= PASS ? "ok" : "no"); badge.textContent = `${sc}%`;
        const F = FLOORS[fi];
        if (sc >= PASS) {
          ctx.sfx.good(); scores.push(sc); built.push([F.f, F.rooms]); tries = 0;
          const row = rowOf(fi); row.classList.remove("now"); row.classList.add("done"); row.querySelector("span").textContent = F.rooms;
          ctx.setScore(built.length); ctx.setProgress(built.length / FLOORS.length);
          tip.textContent = `🏗️ ${sc}% 비슷해요! ${F.f} 완성 · ${F.rooms.split(" · ")[0]} 등장`;
          fi++;
          if (fi >= FLOORS.length) {
            const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
            setTimeout(() => ctx.win(`B1부터 5F까지 7호관 설계도 완성! 평균 ${avg}% 비슷했어요 🏗️`), 1200); return;
          }
          setTimeout(() => { if (ctx.running) setFloor(); }, 1500);
        } else {
          ctx.sfx.bad(); ctx.shake(board);
          tip.textContent = `${sc}%… ${PASS}%가 넘어야 해요. 도면을 다시 보여줄게요!`;
          setTimeout(() => { if (ctx.running) setFloor(); }, 1800);
        }
      }
      function at(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      cv.addEventListener("pointerdown", (e) => { if (!ctx.running || phase !== "draw") return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [at(e)]; strokes.push(cur); draw(); });
      cv.addEventListener("pointermove", (e) => { if (!cur || phase !== "draw") return; cur.push(at(e)); draw(); });
      const up = () => { cur = null; };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      clearBtn.addEventListener("click", () => { if (phase === "draw") { strokes = []; draw(); } });
      doneBtn.addEventListener("click", judge);
      window.addEventListener("resize", resize);
      window.__tr = { path: () => { const r = cv.getBoundingClientRect(); return FLOORS[fi] ? FLOORS[fi].pts.map(([x, y]) => [r.left + x * W, r.top + y * W]) : null; }, get phase() { return phase; } }; // 자동 테스트용
      requestAnimationFrame(() => { resize(); setFloor(); });
    },
    learned() { return built.length ? built : FLOORS.map((F) => [F.f, F.rooms]); },
  });
})();
