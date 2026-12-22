/* 6호관 · 지하 B3 다이빙: 5층에서 B3까지 떨어지며 장애물 피하고 층별 아이템 줍기 */
(function () {
  // 위층 → 아래층 순서. [층, 안내판 문구, 아이템 아이콘, 아이템 이름, 옆 통로]
  const LEVELS = [
    ["5F", "교수연구실 · 교수회의실", "📚", "교수연구실", "→ 7호관 연결통로"],
    ["4F", "촬영스튜디오 · 강의실 · 전산실습실", "📷", "촬영스튜디오", "→ 7호관 연결통로"],
    ["3F", "디자인 실습실 · 강의실 · 전산실습실", "🖌️", "디자인 실습실", "→ 7호관 연결통로"],
    ["2F", "원격강의 공용실습실 · 체력측정실 · 강의실", "💻", "원격강의 공용실습실", ""],
    ["1F", "갤러리 · AI PC 실습실 · CHIP-UP 센터", "🖼️", "갤러리", ""],
    ["B1", "DM Gallery · 강의실", "🎨", "DM Gallery", ""],
    ["B2", "동양미디어 · 공용장비활용센터 · 학생휴게공간", "🎙️", "동양미디어", ""],
    ["B3", "휘트니스센터 · 샤워실 · 다목적 실습실", "🏋️", "휘트니스센터", "→ 8호관 연결통로"],
  ];
  let got = [];

  MG.setup({
    id: "6", name: "지하 B3 다이빙", scoreLabel: "아이템",
    how: ["캐릭터가 5층부터 지하 3층까지 쭉 내려가요", "화면을 좌우로 끌어서 🚧 공사 콘과 이젤을 피하고, 층마다 있는 아이템을 주워요", "부딪히면 ❤️가 줄어요. B3까지 살아서 내려가면 클리어!"],
    learnHint: "6호관은 지하가 3층까지 있어요! B3 휘트니스센터, B3에서 8호관으로, 3~5층에서 7호관으로 이어지는 통로도 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      got = [];
      const wrap = h("div", "dv-wrap");
      const cv = h("canvas"); const hud = h("div", "dv-hud");
      const hpEl = h("span"), flEl = h("span");
      hud.append(hpEl, flEl); wrap.append(cv, hud); area.appendChild(wrap);
      const g = cv.getContext("2d");
      let W = 0, H = 0, FH = 0;
      function fit() {
        const r = wrap.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
        W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
        FH = Math.max(320, H * 0.8);
      }
      fit();
      window.addEventListener("resize", fit);

      // 층마다 물건 배치 (화면 폭 비율 x, 층 안 위치 y 0~1)
      const objs = [];
      LEVELS.forEach((L, i) => {
        const itemX = 0.2 + Math.random() * 0.6;
        objs.push({ kind: "item", fl: i, x: itemX, y: 0.55, icon: L[2], name: L[3], label: L[0], got: false });
        const n = i < 2 ? 1 : 2;
        for (let k = 0; k < n; k++) {
          let x; do { x = 0.12 + Math.random() * 0.76; } while (Math.abs(x - itemX) < 0.22);
          objs.push({ kind: k % 2 ? "easel" : "cone", fl: i, x, y: k ? 0.85 : 0.3 });
        }
      });
      let px = 0.5, tx = 0.5, scroll = 0, hp = 3, inv = 0, done = false;
      const total = () => LEVELS.length * FH;
      const speed = () => FH / 3.9;
      const drawHud = () => { hpEl.textContent = "❤️".repeat(hp) + "🤍".repeat(3 - hp); };
      drawHud();

      const setT = (e) => { const r = cv.getBoundingClientRect(); tx = Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / r.width)); };
      cv.addEventListener("pointerdown", (e) => { setT(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
      cv.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") setT(e); });
      window.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") tx = Math.max(0.06, tx - 0.12); if (e.key === "ArrowRight") tx = Math.min(0.94, tx + 0.12); });

      const PY = () => H * 0.3; // 캐릭터 화면 위치
      ctx.onTick((dt) => {
        if (done) return;
        scroll += speed() * dt;
        px += (tx - px) * Math.min(1, dt * 10);
        if (inv > 0) inv -= dt;
        const worldY = scroll + PY();
        const fi = Math.min(LEVELS.length - 1, Math.floor(worldY / FH));
        flEl.textContent = `지금 ${LEVELS[Math.max(0, fi)][0]}`;
        ctx.setProgress(1 - worldY / total());
        objs.forEach((o) => {
          const oy = o.fl * FH + o.y * FH;
          const dx = (o.x - px) * W, dy = oy - worldY;
          if (Math.abs(dy) < 26 && Math.abs(dx) < 30) {
            if (o.kind === "item" && !o.got) { o.got = true; got.push(o); ctx.setScore(got.length); ctx.sfx.good(); ctx.toast(`${o.icon} ${o.label} ${o.name} 획득!`, "good"); }
            else if (o.kind !== "item" && inv <= 0) {
              hp--; inv = 1.2; drawHud(); ctx.sfx.bad(); ctx.toast("앗, 부딪혔어요!", "bad");
              if (hp <= 0) { done = true; ctx.lose(`${LEVELS[fi][0]}에서 멈췄어요. 끌어서 피해 봐요!`); }
            }
          }
        });
        if (worldY >= total() - FH * 0.25 && !done) {
          done = true; ctx.toast("🚪 B3 → 8호관 연결통로 도착!", "good");
          setTimeout(() => ctx.win(`B3까지 내려와서 8호관 연결통로에 도착했어요! 아이템 ${got.length}/${LEVELS.length}개`), 600);
        }
        draw(worldY);
      });

      const rrect = (x, y, w, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
      const BC = (getComputedStyle(document.documentElement).getPropertyValue("--c") || "#2c3e6b").trim();
      function draw(worldY) {
        const top = worldY - PY(), now = performance.now() / 1000;
        g.clearRect(0, 0, W, H);
        LEVELS.forEach((L, i) => {
          const y0 = i * FH - top;
          if (y0 > H || y0 + FH < 0) return;
          const under = /^B/.test(L[0]);
          // 벽: 층마다 살짝 다른 그라데이션
          const gr = g.createLinearGradient(0, y0, 0, y0 + FH);
          if (under) { gr.addColorStop(0, i % 2 ? "#3a3f55" : "#434962"); gr.addColorStop(1, i % 2 ? "#2e3246" : "#363b52"); }
          else { gr.addColorStop(0, i % 2 ? "#f4f7fb" : "#eaf0f7"); gr.addColorStop(1, i % 2 ? "#e6ecf4" : "#dde5ef"); }
          g.fillStyle = gr; g.fillRect(0, y0, W, FH);
          // 창문(지상) / 배관(지하)
          if (!under) {
            for (let k = 0; k < 3; k++) {
              const wx = W * 0.08 + k * W * 0.32, wy = y0 + FH * 0.16, ww = W * 0.18, wh = FH * 0.12;
              const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, "#bfe3ff"); sky.addColorStop(1, "#eaf6ff");
              g.fillStyle = "#b8c2d0"; rrect(wx - 3, wy - 3, ww + 6, wh + 6, 4); g.fill();
              g.fillStyle = sky; rrect(wx, wy, ww, wh, 3); g.fill();
              g.fillStyle = "#ffffffaa"; g.fillRect(wx + ww * 0.15, wy + 2, ww * 0.12, wh - 4);
              g.fillStyle = "#b8c2d0"; g.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
            }
          } else {
            g.strokeStyle = "#ffffff18"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, y0 + FH * 0.2); g.lineTo(W, y0 + FH * 0.2); g.stroke();
            g.strokeStyle = "#ffb02e33"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, y0 + FH * 0.26); g.lineTo(W, y0 + FH * 0.26); g.stroke();
            for (let k = 1; k < 5; k++) { g.fillStyle = "#ffffff22"; g.fillRect(k * W / 5 - 4, y0 + FH * 0.17, 8, FH * 0.12); }
          }
          // 바닥 슬래브: 콘크리트 + 그림자
          g.fillStyle = under ? "#1f2333" : "#b3bcc9"; g.fillRect(0, y0, W, 12);
          g.fillStyle = under ? "#ffffff14" : "#ffffff80"; g.fillRect(0, y0, W, 2);
          g.fillStyle = "#00000022"; g.fillRect(0, y0 + 12, W, 5);
          // 층 안내판
          g.fillStyle = "#00000033"; rrect(13, y0 + 21, 58, 34, 8); g.fill();
          g.fillStyle = BC; rrect(12, y0 + 18, 58, 34, 8); g.fill();
          g.fillStyle = "#ffffff30"; rrect(14, y0 + 20, 54, 12, 6); g.fill();
          g.fillStyle = "#fff"; g.font = "900 20px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(L[0], 41, y0 + 36);
          g.fillStyle = under ? "#d7dcef" : "#3f4658"; g.font = "800 13px system-ui, sans-serif"; g.textAlign = "left";
          g.fillText(L[1], 80, y0 + 36, W - 92);
          if (L[4]) {
            const by = y0 + FH * 0.62;
            g.fillStyle = "#00000033"; rrect(W - 136, by + 3, 132, 28, 8); g.fill();
            g.fillStyle = "#ffb02e"; rrect(W - 138, by, 132, 28, 8); g.fill();
            g.fillStyle = "#1d2433"; g.font = "900 12px system-ui, sans-serif"; g.textAlign = "center";
            g.fillText("🚪 " + L[4].replace("→ ", "") + " →", W - 72, by + 14);
          }
        });
        objs.forEach((o) => {
          const y = o.fl * FH + o.y * FH - top, x = o.x * W;
          if (y < -40 || y > H + 40) return;
          if (o.kind === "item") {
            if (o.got) return;
            const pulse = 1 + Math.sin(now * 5 + o.x * 9) * 0.08;
            const glow = g.createRadialGradient(x, y, 4, x, y, 34 * pulse);
            glow.addColorStop(0, "#fff7c2"); glow.addColorStop(0.6, "#ffd86b88"); glow.addColorStop(1, "#ffd86b00");
            g.fillStyle = glow; g.beginPath(); g.arc(x, y, 34 * pulse, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 21, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#ffb02e"; g.lineWidth = 3; g.stroke();
            g.font = "24px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.icon, x, y + 1);
          } else if (o.kind === "cone") {
            g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(x + 3, y + 22, 24, 5, 0, 0, Math.PI * 2); g.fill();
            const cg = g.createLinearGradient(x - 18, 0, x + 18, 0); cg.addColorStop(0, "#ff9a3d"); cg.addColorStop(0.5, "#ff7a1a"); cg.addColorStop(1, "#d95a00");
            g.fillStyle = cg; g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 18, y + 18); g.lineTo(x - 18, y + 18); g.fill();
            g.fillStyle = "#fff"; g.fillRect(x - 9, y - 2, 18, 6);
            g.fillStyle = "#33384a"; rrect(x - 22, y + 15, 44, 7, 3); g.fill();
          } else {
            g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(x + 3, y + 24, 22, 5, 0, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#8a5a3c"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 16, y + 22); g.lineTo(x, y - 24); g.lineTo(x + 16, y + 22); g.moveTo(x, y - 24); g.lineTo(x, y + 22); g.stroke();
            g.fillStyle = "#fff"; g.fillRect(x - 15, y - 16, 30, 22); g.strokeStyle = "#d6c3a5"; g.lineWidth = 2; g.strokeRect(x - 15, y - 16, 30, 22);
            g.fillStyle = "#4dabf7"; g.fillRect(x - 11, y - 12, 10, 8); g.fillStyle = "#ff6b6b"; g.fillRect(x + 1, y - 6, 10, 8);
          }
        });
        // 캐릭터: 바람 선 + 그림자 원
        const cx = px * W, cy = PY();
        if (inv <= 0 || Math.floor(inv * 10) % 2) {
          g.strokeStyle = "#ffffffcc"; g.lineWidth = 3; g.lineCap = "round";
          for (let k = -1; k <= 1; k++) { const off = ((now * 220 + k * 37) % 40); g.globalAlpha = 0.7; g.beginPath(); g.moveTo(cx + k * 14, cy - 30 - off); g.lineTo(cx + k * 14, cy - 52 - off); g.stroke(); }
          g.globalAlpha = 1;
          const halo = g.createRadialGradient(cx, cy, 6, cx, cy, 30); halo.addColorStop(0, "#ffffffcc"); halo.addColorStop(1, "#ffffff00");
          g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
          g.font = "34px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🧑‍🎓", cx, cy);
        }
      }
      draw(PY());
      // 자동 테스트용
      window.__dive = { objs, setTarget: (x) => { tx = x; }, get worldY() { return scroll + PY(); }, get FH() { return FH; } };
    },
    learned() {
      const have = new Set(got.map((o) => o.label));
      return LEVELS.map((L) => [L[0], L[1] + (L[4] ? ` (${L[4].replace("→ ", "")})` : "") + (have.has(L[0]) ? " ✓" : "")]);
    },
  });
})();
