/* 2호관 · 칵테일 실습실 (무알코올 목업 칵테일): 꾹 눌러 붓고, 선에서 떼기 */
(function () {
  const ORDERS = [
    { to: "3F", who: "경영학부 사무실", name: "선라이즈 에이드", layers: [["#ff7a45", "오렌지"], ["#ffd24d", "레몬"], ["#ff9fc4", "딸기"]] },
    { to: "4F", who: "교수학습지원센터", name: "블루 오션 소다", layers: [["#3d8bfd", "블루 시럽"], ["#9ee6ff", "소다"], ["#ffffff", "우유 거품"]] },
    { to: "5F", who: "자유전공학과 사무실", name: "그린 민트 티", layers: [["#23a26d", "말차"], ["#bff0a8", "라임"], ["#fff3c4", "꿀"]] },
    { to: "4F", who: "스튜디오실", name: "핑크 레모네이드", layers: [["#e0525b", "자몽"], ["#ffb3c7", "복숭아"], ["#fff7a8", "레몬"]] },
  ];
  const TOL = 4;        // 허용 오차 (%)
  const SPEED = 26;     // 1초에 차오르는 양 (%)
  let delivered = [];

  MG.setup({
    id: "2", name: "칵테일 실습실", time: 75, scoreLabel: "배달",
    how: ["2호관 1층 칵테일 실습실! (무알코올 목업 칵테일이에요)", "버튼을 꾹 누르는 동안 음료가 차올라요", "점선에 맞춰 손을 떼세요. 층 3개를 맞추면 주문서에 적힌 층으로 배달!", "3잔 배달하면 클리어 · 실수는 3번까지"],
    learnHint: "2호관 1층에 칵테일 실습실이 있다는 것, 그리고 3층 경영학부 · 4층 교수학습지원센터 · 5층 자유전공학과를 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      delivered = [];
      let orders = MG.shuffle(ORDERS).slice(0, 3), oi = 0, li = 0, level = 0, base = 0, pouring = false, hearts = 3, targets = [];
      const wrap = h("div", "ck-wrap");
      const order = h("div", "ck-order");
      const bar = h("div", "ck-bar");
      const glass = h("div", "ck-glass");
      const tap = h("div", "ck-tap"), stream = h("div", "ck-stream");
      bar.append(glass, tap, stream);
      const bottom = h("div", "mg-stack");
      const heartsEl = h("div", "ck-hearts");
      const hold = h("button", "mg-btn primary ck-hold", "꾹 눌러서 붓기"); hold.type = "button";
      bottom.append(heartsEl, hold);
      wrap.append(order, bar, bottom); area.appendChild(wrap);

      function drawHearts() { heartsEl.textContent = "❤️".repeat(hearts) + "🤍".repeat(3 - hearts); }
      function newGlass() {
        const o = orders[oi];
        order.innerHTML = "";
        const tag = h("span", "tag", o.to); const p = h("p");
        p.append(document.createTextNode(`${o.who} 주문 · ${o.name}`), h("small", null, `${oi + 1}/3잔 · 아래부터 ${o.layers.map((l) => l[1]).join(" → ")}`));
        order.append(tag, p);
        glass.innerHTML = "";
        // 목표 선: 조금씩 다른 높이
        let acc = 0; targets = o.layers.map(() => { acc += 22 + Math.round(Math.random() * 8); return acc; });
        targets.forEach((t, i) => { const ln = h("div", "ck-line"); ln.style.bottom = `${t}%`; ln.appendChild(h("span", null, `${i + 1}`)); glass.appendChild(ln); });
        li = 0; base = 0; level = 0; newLayer();
      }
      let layerEl = null;
      function newLayer() {
        const o = orders[oi];
        layerEl = h("div", "ck-layer"); layerEl.style.background = o.layers[li][0]; layerEl.style.bottom = `${base}%`; layerEl.style.height = "0%";
        glass.insertBefore(layerEl, glass.firstChild);
        stream.style.background = o.layers[li][0];
        hold.textContent = `꾹 눌러서 ${o.layers[li][1]} 붓기`;
      }
      const down = (e) => { e.preventDefault(); if (!ctx.running) return; pouring = true; hold.classList.add("pressing"); stream.classList.add("on"); try { hold.setPointerCapture(e.pointerId); } catch (_) {} };
      const up = () => { if (!pouring) return; pouring = false; hold.classList.remove("pressing"); stream.classList.remove("on"); judge(); };
      hold.addEventListener("pointerdown", down);
      hold.addEventListener("pointerup", up); hold.addEventListener("pointercancel", up);
      hold.addEventListener("contextmenu", (e) => e.preventDefault());

      ctx.onTick((dt) => {
        if (!pouring) return;
        level += SPEED * dt;
        layerEl.style.height = `${level - base}%`;
        if (level > targets[li] + 12) up(); // 넘치면 자동으로 멈춤
      });
      function judge() {
        const diff = level - targets[li];
        if (Math.abs(diff) <= TOL) { ctx.sfx.good(); ctx.toast(Math.abs(diff) < 1.5 ? "딱 맞아요! 👌" : "좋아요!", "good"); }
        else {
          hearts--; drawHearts(); ctx.sfx.bad(); ctx.shake(glass);
          ctx.toast(diff > 0 ? "넘쳤어요! 선까지 맞춰 줄게요" : "조금 모자라요! 선까지 채워 줄게요", "bad");
          if (hearts <= 0) { ctx.lose("실수 3번! 다음엔 점선 바로 앞에서 손을 떼 봐요."); return; }
        }
        level = targets[li]; layerEl.style.height = `${level - base}%`;
        base = level; li++;
        if (li >= orders[oi].layers.length) {
          const o = orders[oi];
          delivered.push([o.to, `${o.who}에 ${o.name} 배달`]);
          ctx.setScore(delivered.length);
          ctx.toast(`🛵 ${o.to} ${o.who}로 배달 완료!`, "good");
          oi++;
          if (oi >= orders.length) { setTimeout(() => ctx.win("3잔 모두 주문서대로 만들어서 배달했어요!"), 500); return; }
          hold.disabled = true;
          setTimeout(() => { hold.disabled = false; if (ctx.running) newGlass(); }, 900);
        } else newLayer();
      }
      drawHearts(); newGlass();
    },
    learned() {
      return [["1F", "칵테일 실습실 · 전산실습실"], ["3F", "경영학부 사무실 · 스마트 강의실"], ["4F", "교수학습지원센터 · 스튜디오실 · 3호관 연결통로"], ["5F", "자유전공학과 사무실 · 3호관 연결통로"], ["B2~B1", "강의실"]];
    },
  });
})();
