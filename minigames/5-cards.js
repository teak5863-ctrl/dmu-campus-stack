/* 5호관 · 튜터링 카드 짝맞추기: 층 카드와 시설 카드를 뒤집어 짝 맞추기 */
(function () {
  const FAC = [
    ["B1", "🛠️", "스마트융합제작 실습실"],
    ["1F", "☕", "튜터링 카페"],
    ["1F", "⭐", "PD Lab Star"],
    ["1F", "🧫", "발효식품분석실험실"],
    ["2F", "🔬", "바이오 실험실습실"],
    ["3F", "🎨", "DM Lab"],
  ];
  MG.setup({
    id: "5", name: "튜터링 카드 짝맞추기", time: 70, scoreLabel: "짝",
    how: ["카드를 두 장씩 뒤집어요", "층 카드(예: 1F)와 그 층에 있는 시설 카드가 짝이에요", "1F 카드는 1층 시설 아무거나와 짝이 돼요. 6쌍을 다 맞추면 클리어!"],
    learnHint: "5호관은 4개 층짜리 아담한 건물! B1 메이커 실습실, 1층 튜터링 카페, 2층 바이오 실험실, 3층 DM Lab을 기억해요.",
    start(ctx) {
      const { area, h } = ctx;
      const wrap = h("div", "cd-wrap");
      const tip = h("p", "cd-tip", "층 카드 ↔ 시설 카드를 맞춰 보세요");
      const grid = h("div", "cd-grid");
      wrap.append(tip, grid); area.appendChild(wrap);
      const cards = MG.shuffle([
        ...FAC.map((f) => ({ kind: "fac", floor: f[0], icon: f[1], name: f[2] })),
        ...FAC.map((f) => ({ kind: "floor", floor: f[0] })),
      ]);
      let open = [], lock = false, pairs = 0;
      cards.forEach((c) => {
        const b = h("button", "cd"); b.type = "button"; b.setAttribute("aria-label", "카드 뒤집기");
        const inn = h("div", "in"), back = h("div", "b", "?"), face = h("div", "f");
        if (c.kind === "floor") face.appendChild(h("b", null, c.floor));
        else { face.appendChild(h("i", null, c.icon)); face.appendChild(h("span", null, c.name)); }
        inn.append(back, face); b.appendChild(inn); c.el = b;
        b.addEventListener("click", () => flip(c));
        grid.appendChild(b);
      });
      function flip(c) {
        if (lock || !ctx.running || c.el.classList.contains("done") || open.includes(c)) return;
        c.el.classList.add("open"); ctx.sfx.tap(); open.push(c);
        if (open.length < 2) return;
        const [a, b] = open;
        const match = a.kind !== b.kind && a.floor === b.floor;
        lock = true;
        setTimeout(() => {
          if (match) {
            a.el.classList.add("done"); b.el.classList.add("done");
            const fac = a.kind === "fac" ? a : b;
            pairs++; ctx.setScore(pairs); ctx.sfx.good();
            ctx.toast(`✔ ${fac.floor} ${fac.name}`, "good");
            tip.textContent = `${fac.icon} ${fac.name}은(는) 5호관 ${fac.floor}에 있어요`;
            if (pairs >= FAC.length) setTimeout(() => ctx.win("5호관 B1부터 3층까지 다 외웠어요!"), 400);
          } else {
            a.el.classList.remove("open"); b.el.classList.remove("open"); ctx.sfx.bad();
            if (a.kind === b.kind) ctx.toast("층 카드 하나, 시설 카드 하나를 골라야 해요", "bad");
          }
          open = []; lock = false;
        }, match ? 250 : 750);
      }
    },
    learned() {
      return [["B1", "스마트융합제작 실습실 (메이커 공간)"], ["1F", "튜터링 카페 · PD Lab Star · 발효식품분석실험실"], ["2F", "바이오 실험실습실 · 바이오융합공학과"], ["3F", "DM Lab"]];
    },
  });
})();
