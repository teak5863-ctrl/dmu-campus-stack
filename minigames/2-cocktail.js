/* 2호관 · 칵테일 실습실 (무알코올 목업 칵테일 바)
 * 손님 주문을 보고 잔 → 얼음 → 재료(붓기) → 만드는 법 → 가니시를 직접 골라 만들어 서빙해요.
 * 뒤로 갈수록 레시피가 숨겨져서 레시피북을 보고 기억해서 만들어야 해요.
 */
(function () {
  const ING = {
    orange: ["오렌지", "#ff9a3c"], grena: ["석류 시럽", "#d7263d"], blue: ["블루 시럽", "#2f7fe0"],
    soda: ["소다", "#d8f1ff"], lime: ["라임", "#9be15d"], straw: ["딸기", "#ff6f91"],
    milk: ["우유", "#fbf6ec"], espresso: ["에스프레소", "#5a3420"], mango: ["망고", "#ffc93c"],
  };
  const GLASS = { high: ["🥤", "하이볼 잔"], rocks: ["🥃", "온더록 잔"], mug: ["☕", "머그"] };
  const GARN = { orangeSlice: ["🍊", "오렌지"], lemon: ["🍋", "레몬"], mint: ["🌿", "민트"], cherry: ["🍒", "체리"], umbrella: ["⛱️", "우산"], none: ["✖️", "없음"] };
  const METHOD = { build: ["🧱", "층 쌓기", "흔들지 않고 순서대로 부어서 층을 살려요"], shake: ["🫨", "흔들기", "다 넣고 흔들어서 섞어요"] };
  const RECIPES = [
    { name: "선라이즈 에이드", glass: "high", ice: 2, parts: [["orange", 0.5], ["grena", 0.25]], method: "build", garnish: "orangeSlice" },
    { name: "블루 오션 소다", glass: "high", ice: 3, parts: [["blue", 0.25], ["soda", 0.5]], method: "build", garnish: "lemon" },
    { name: "라임 민트 쿨러", glass: "high", ice: 3, parts: [["lime", 0.25], ["soda", 0.5]], method: "shake", garnish: "mint" },
    { name: "딸기 우유 셰이크", glass: "rocks", ice: 1, parts: [["straw", 0.25], ["milk", 0.5]], method: "shake", garnish: "cherry" },
    { name: "2호관 라떼", glass: "mug", ice: 0, parts: [["espresso", 0.25], ["milk", 0.5]], method: "build", garnish: "none" },
    { name: "망고 트로피컬", glass: "rocks", ice: 2, parts: [["mango", 0.5], ["orange", 0.25]], method: "shake", garnish: "umbrella" },
  ];
  const FROM = [
    ["3F", "경영학부 사무실"], ["3F", "스마트강의실"], ["4F", "교수학습지원센터"], ["4F", "스튜디오실"],
    ["2F", "강의실"], ["5F", "교수연구실"], ["2F", "전산실습실"], ["7F", "교수연구실"],
  ];
  const FACES = ["🧑‍🎓", "👩‍🏫", "🧑‍💼", "👨‍🏫", "👩‍🎓", "🧑‍🔬"];
  const ROUNDS = 5, NEED = 10, TOL = 0.07, SPEED = 0.3;
  const frac = (f) => ({ 0.25: "1/4", 0.5: "1/2", 0.75: "3/4" })[f] || `${Math.round(f * 100)}%`;
  const recipeText = (r) => `${GLASS[r.glass][1]} · 얼음 ${r.ice}개 · ${r.parts.map(([k, f]) => `${ING[k][0]} ${frac(f)}`).join(" → ")} · ${METHOD[r.method][1]} · 가니시 ${GARN[r.garnish][1]}`;
  let served = [];

  MG.setup({
    id: "2", name: "칵테일 실습실", scoreLabel: "별",
    how: [
      "2호관 1층 칵테일 실습실! 손님 주문대로 무알코올 칵테일을 직접 만들어요",
      "잔 → 얼음 → 재료 → 만드는 법 → 가니시 순서로 골라요. 재료는 병을 고르고 '붓기'를 꾹 눌러 눈금만큼 부어요",
      "3번째 손님부터는 레시피가 숨겨져요! 📖 레시피북을 보면 되지만 손님은 기다려 주지 않아요",
      `손님 ${ROUNDS}명에게 별 ${NEED}개 이상 받으면 클리어`,
    ],
    learnHint: "2호관 1층엔 칵테일 실습실이 있어요! 손님들이 3층 경영학부, 4층 교수학습지원센터 · 스튜디오실, 5~7층 교수연구실에서 찾아와요.",
    start(ctx) {
      const { area, h } = ctx;
      served = [];
      const orders = MG.shuffle(RECIPES).slice(0, ROUNDS);
      const froms = MG.shuffle(FROM);
      let round = 0, stars = 0, patience = 1, patienceMax = 1, cur, busy = false;
      let G; // 지금 만드는 잔 상태
      const root = h("div", "kt");
      const cust = h("div", "kt-cust");
      const recipe = h("div", "kt-recipe");
      const bar = h("div", "kt-bar");
      const tabs = h("div", "kt-tabs");
      const panel = h("div", "kt-panel");
      const actions = h("div", "kt-actions");
      root.append(cust, recipe, bar, tabs, panel, actions);
      area.appendChild(root);
      const book = h("div", "kt-book"); book.hidden = true; area.appendChild(book);

      // 레시피북
      const bookIn = h("div", "in"); bookIn.appendChild(h("h3", null, "📖 칵테일 실습실 레시피북"));
      const ul = h("ul"); RECIPES.forEach((r) => { const li = h("li"); li.append(h("b", null, r.name), document.createTextNode(recipeText(r))); ul.appendChild(li); });
      const closeB = h("button", "mg-btn primary", "닫고 계속 만들기"); closeB.type = "button"; closeB.addEventListener("click", () => { book.hidden = true; });
      bookIn.append(ul, closeB); book.appendChild(bookIn);

      // 탭
      const TABS = [["glass", "잔"], ["ice", "얼음"], ["pour", "재료"], ["method", "만드는 법"], ["garnish", "가니시"]];
      let tab = "glass";
      const tabBtns = {};
      TABS.forEach(([k, label]) => { const b = h("button", null, label); b.type = "button"; b.addEventListener("click", () => { tab = k; drawPanel(); }); tabBtns[k] = b; tabs.appendChild(b); });

      const trash = h("button", "mg-btn", "🗑 버리기"); trash.type = "button";
      const serve = h("button", "mg-btn primary", "🛎 서빙하기"); serve.type = "button";
      actions.append(trash, serve);
      trash.addEventListener("click", () => { if (!ctx.running || busy) return; ctx.sfx.bad(); newGlass(); ctx.toast("처음부터 다시 만들어요", ""); });
      serve.addEventListener("click", () => judge(false));

      function newGlass() { G = { glass: null, ice: 0, layers: [], method: null, garnish: null, sel: null }; tab = "glass"; drawGlass(); drawPanel(); }

      function nextCustomer() {
        cur = orders[round];
        const fr = froms[round % froms.length];
        cur.from = fr;
        patienceMax = Math.max(40, 62 - round * 5); patience = patienceMax;
        cust.innerHTML = "";
        const say = h("div", "kt-say");
        say.append(document.createTextNode(`"${cur.name}" 한 잔 주세요!`), h("small", null, `${fr[0]} ${fr[1]}에서 왔어요 · 손님 ${round + 1}/${ROUNDS}`));
        cust.append(h("div", "kt-face", FACES[round % FACES.length]), say, h("span", "kt-tag", fr[0]));
        recipe.innerHTML = "";
        const showFull = round < 2;
        recipe.appendChild(h("p", null, showFull ? `📝 ${recipeText(cur)}` : `📝 ${cur.name} · 레시피는 기억나요? 모르면 레시피북!`));
        const bk = h("button", null, "📖 레시피북"); bk.type = "button"; bk.addEventListener("click", () => { book.hidden = false; });
        recipe.appendChild(bk);
        newGlass();
      }

      // 잔 그리기
      function drawGlass() {
        bar.innerHTML = "";
        const gl = h("div", "kt-glass " + (G.glass || "none"));
        if (!G.glass) { gl.textContent = "잔을 먼저 골라요"; bar.appendChild(gl); return; }
        const liq = h("div", "kt-liq");
        let y = 0;
        const total = G.layers.reduce((s, l) => s + l.amt, 0);
        if (G.method === "shake" && total > 0) {
          // 섞인 색 = 양에 따라 평균
          let r = 0, g = 0, b = 0;
          G.layers.forEach((l) => { const n = parseInt(ING[l.ing][1].slice(1), 16); r += (n >> 16) * l.amt; g += ((n >> 8) & 255) * l.amt; b += (n & 255) * l.amt; });
          const c = `rgb(${Math.round(r / total)},${Math.round(g / total)},${Math.round(b / total)})`;
          const d = h("div", "kt-layer"); d.style.bottom = "0"; d.style.height = `${Math.min(100, total * 100)}%`; d.style.background = c; liq.appendChild(d);
        } else {
          G.layers.forEach((l) => {
            const d = h("div", "kt-layer"); d.style.bottom = `${y * 100}%`; d.style.height = `${Math.min(100 - y * 100, l.amt * 100)}%`; d.style.background = ING[l.ing][1];
            l.el = d; liq.appendChild(d); y += l.amt;
          });
        }
        gl.appendChild(liq);
        [0.25, 0.5, 0.75].forEach((t) => { const k = h("div", "kt-tick"); k.style.bottom = `${t * 100}%`; k.appendChild(h("span", null, frac(t))); gl.appendChild(k); });
        for (let i = 0; i < G.ice; i++) { const ic = h("div", "kt-ice", "🧊"); ic.style.left = `${12 + i * 24}%`; ic.style.bottom = `${8 + (i % 2) * 14}%`; gl.appendChild(ic); }
        if (G.garnish && G.garnish !== "none") gl.appendChild(h("div", "kt-garn", GARN[G.garnish][0]));
        const st = h("div", "kt-stream"); gl.appendChild(st); G.stream = st;
        G.gl = gl;
        bar.appendChild(gl);
      }

      function opt(icon, label, sel, fn, dot) {
        const b = h("button", "kt-opt" + (sel ? " sel" : "")); b.type = "button";
        if (dot) { const d = h("span", "dot"); d.style.background = dot; b.appendChild(d); } else b.appendChild(h("i", null, icon));
        b.appendChild(document.createTextNode(label));
        b.addEventListener("click", () => { if (!ctx.running || busy) return; ctx.sfx.tap(); fn(); });
        return b;
      }
      function drawPanel() {
        Object.entries(tabBtns).forEach(([k, b]) => {
          b.classList.toggle("on", k === tab);
          b.classList.toggle("ok", (k === "glass" && G.glass) || (k === "ice" && G.glass && G.iceSet) || (k === "pour" && G.layers.length) || (k === "method" && G.method) || (k === "garnish" && G.garnish));
        });
        panel.innerHTML = "";
        const grid = h("div", "kt-opts");
        if (tab === "glass") {
          Object.entries(GLASS).forEach(([k, [ic, nm]]) => grid.appendChild(opt(ic, nm, G.glass === k, () => {
            if (G.layers.length) { ctx.toast("재료를 부은 뒤엔 잔을 못 바꿔요. 버리고 다시!", "bad"); return; }
            G.glass = k; tab = "ice"; drawGlass(); drawPanel();
          })));
          panel.appendChild(grid);
        } else if (tab === "ice") {
          if (!G.glass) { panel.appendChild(h("p", "kt-note", "잔을 먼저 골라 주세요")); return; }
          [0, 1, 2, 3].forEach((n) => grid.appendChild(opt("🧊".repeat(Math.max(1, n)).slice(0, 6) || "🚫", n ? `얼음 ${n}개` : "얼음 없음", G.iceSet && G.ice === n, () => { G.ice = n; G.iceSet = true; drawGlass(); tab = "pour"; drawPanel(); })));
          grid.firstChild.querySelector("i").textContent = "🚫";
          panel.appendChild(grid);
        } else if (tab === "pour") {
          if (!G.glass) { panel.appendChild(h("p", "kt-note", "잔을 먼저 골라 주세요")); return; }
          Object.entries(ING).forEach(([k, [nm, col]]) => grid.appendChild(opt("", nm, G.sel === k, () => { G.sel = k; drawPanel(); }, col)));
          panel.appendChild(grid);
          const row = h("div", "kt-row");
          const pour = h("button", "mg-btn primary kt-pour", G.sel ? `꾹 눌러서 ${ING[G.sel][0]} 붓기` : "병을 먼저 골라요"); pour.type = "button";
          pour.disabled = !G.sel;
          row.appendChild(pour); panel.appendChild(row);
          panel.appendChild(h("p", "kt-note", "잔 왼쪽 눈금(1/4 · 1/2 · 3/4)을 보고 양을 맞춰요"));
          bindPour(pour);
        } else if (tab === "method") {
          Object.entries(METHOD).forEach(([k, [ic, nm]]) => grid.appendChild(opt(ic, nm, G.method === k, () => {
            if (!G.layers.length) { ctx.toast("재료를 먼저 부어 주세요", "bad"); return; }
            G.method = k;
            if (k === "shake") { drawGlass(); G.gl.classList.add("shake"); ctx.sfx.beep(300, 0.5, "square", 0.04); } else drawGlass();
            tab = "garnish"; drawPanel();
          })));
          panel.appendChild(grid);
          panel.appendChild(h("p", "kt-note", "층 쌓기 = 그대로 두기 · 흔들기 = 섞기 (한번 흔들면 다시 층이 안 돼요)"));
        } else {
          Object.entries(GARN).forEach(([k, [ic, nm]]) => grid.appendChild(opt(ic, nm, G.garnish === k, () => { G.garnish = k; drawGlass(); drawPanel(); })));
          panel.appendChild(grid);
        }
      }

      let pouring = false;
      function bindPour(btn) {
        const down = (e) => {
          e.preventDefault(); if (!ctx.running || busy || !G.sel) return;
          if (G.method === "shake") { ctx.toast("이미 흔들었어요! 버리고 다시 만들어요", "bad"); return; }
          pouring = true; btn.classList.add("pressing");
          const last = G.layers[G.layers.length - 1];
          if (!last || last.ing !== G.sel) G.layers.push({ ing: G.sel, amt: 0 });
          if (G.method === "build") G.method = null;
          drawGlass(); G.stream.style.background = ING[G.sel][1]; G.stream.classList.add("on");
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        };
        const up = () => { if (!pouring) return; pouring = false; btn.classList.remove("pressing"); if (G.stream) G.stream.classList.remove("on"); drawPanel(); };
        btn.addEventListener("pointerdown", down); btn.addEventListener("pointerup", up); btn.addEventListener("pointercancel", up);
        btn.addEventListener("contextmenu", (e) => e.preventDefault());
      }

      ctx.onTick((dt) => {
        if (busy) return;
        if (pouring) {
          const l = G.layers[G.layers.length - 1];
          const total = G.layers.reduce((s, x) => s + x.amt, 0);
          if (total >= 1.05) { pouring = false; ctx.toast("넘쳤어요! 🫗", "bad"); drawPanel(); }
          else { l.amt += SPEED * dt; let y = 0; G.layers.forEach((x) => { if (x.el) { x.el.style.bottom = `${y * 100}%`; x.el.style.height = `${Math.min(100 - y * 100, x.amt * 100)}%`; } y += x.amt; }); }
        }
        patience -= dt;
        ctx.setProgress(patience / patienceMax);
        if (patience <= 0) judge(true);
      });

      function judge(timeout) {
        if (!ctx.running || busy) return;
        if (!timeout && !G.glass) { ctx.toast("잔부터 골라야죠!", "bad"); return; }
        busy = true; pouring = false;
        const miss = [];
        if (timeout) miss.push("손님이 기다리다 가 버렸어요 😢");
        else {
          if (G.glass !== cur.glass) miss.push(`잔은 ${GLASS[cur.glass][1]}였어요`);
          if (G.ice !== cur.ice) miss.push(`얼음은 ${cur.ice}개였어요`);
          const mine = G.layers.filter((l) => l.amt > 0.02);
          const want = cur.parts;
          const seqOk = mine.length === want.length && (cur.method === "build" ? mine.every((l, i) => l.ing === want[i][0]) : want.every(([k]) => mine.some((l) => l.ing === k)));
          if (!seqOk) miss.push(`재료는 ${want.map(([k, f]) => `${ING[k][0]} ${frac(f)}`).join(" → ")}였어요`);
          else want.forEach(([k, f]) => { const l = mine.find((x) => x.ing === k); if (Math.abs(l.amt - f) > TOL) miss.push(`${ING[k][0]}이(가) ${l.amt > f ? "너무 많아요" : "모자라요"} (${frac(f)})`); });
          if ((G.method || "build") !== cur.method) miss.push(`만드는 법은 '${METHOD[cur.method][1]}'였어요`);
          if ((G.garnish || "none") !== cur.garnish) miss.push(`가니시는 ${GARN[cur.garnish][1]}였어요`);
        }
        const st = timeout ? 0 : miss.length === 0 ? 3 : miss.length === 1 ? 2 : miss.length <= 3 ? 1 : 0;
        stars += st; ctx.setScore(stars);
        served.push([cur.from[0], `${cur.from[1]}에 ${cur.name} ${"★".repeat(st) || "✖"}`]);
        st >= 2 ? ctx.sfx.good() : ctx.sfx.bad();
        const card = h("div", "kt-judge");
        card.append(h("div", "stars", "★".repeat(st) + "☆".repeat(3 - st)),
          h("p", null, st === 3 ? `완벽해요! 🛵 ${cur.from[0]} ${cur.from[1]}로 배달 완료` : miss.slice(0, 2).join(" · ")),
          h("p", null, `지금까지 별 ${stars}개 (목표 ${NEED}개)`));
        area.appendChild(card);
        setTimeout(() => {
          card.remove(); busy = false;
          round++;
          if (round >= ROUNDS) { stars >= NEED ? ctx.win(`손님 ${ROUNDS}명에게 별 ${stars}개를 받았어요! 칵테일 실습실 에이스 🍹`) : ctx.lose(`별 ${stars}개 · ${NEED}개가 필요해요. 레시피북을 잘 보고 다시!`); return; }
          if (stars + (ROUNDS - round) * 3 < NEED) { ctx.lose(`별 ${stars}개 · 남은 손님으로는 ${NEED}개를 못 채워요. 다시 도전!`); return; }
          nextCustomer();
        }, st === 3 ? 1300 : 2300);
      }

      nextCustomer();
      window.__kt = { get cur() { return cur; }, get G() { return G; } }; // 자동 테스트용
    },
    learned() {
      return [["1F", "칵테일 실습실 · 전산실습실"], ...served, ["3F", "경영학부 사무실 · 스마트강의실"], ["4F", "교수연구실 · 교수학습지원센터 · 스튜디오실 · 3호관 연결통로"], ["5F", "교수연구실 · 3호관 연결통로"], ["6F~7F", "교수연구실"]];
    },
  });
})();
