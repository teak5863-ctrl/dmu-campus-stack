/* 8호관 · 편의시설 카드 짝맞추기
 * 시작하면 카드 16장을 2.5초 동안 보여준 뒤 뒤집어요. 위치를 기억해서 층 카드 ↔ 시설 카드를 짝지어요.
 */
(function () {
  const FAC = [
    ["B1", "🚗", "주차장"],
    ["1F", "🎭", "대강당"],
    ["1F", "🏪", "CU"],
    ["1F", "🏦", "KB국민은행 · ATM"],
    ["2F", "📚", "글로세움 (서점)"],
    ["2F", "☕", "제주몰빵 (카페)"],
    ["3F", "🍱", "식당"],
    ["3F", "🥽", "XR스튜디오"],
  ];
  const PEEK = 2.5; // 처음에 보여주는 시간(초)

  MG.setup({
    id: "8", name: "편의시설 카드 짝맞추기", time: 80, scoreLabel: "짝",
    how: [
      `시작하면 카드 ${FAC.length * 2}장을 ${PEEK}초 동안 보여준 뒤 뒤집어요. 잘 외워 두세요!`,
      "카드를 두 장씩 뒤집어서 층 카드(예: 2F)와 그 층에 있는 시설 카드를 짝지어요",
      `1F 카드는 1층 시설 아무거나와 짝이 돼요. ${FAC.length}쌍을 다 맞추면 클리어!`,
    ],
    learnHint: "신입생이 제일 많이 가게 될 건물! 1층 CU · 은행 · 대강당, 2층 서점 · 카페, 3층 식당을 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      const wrap = h("div", "cd-wrap");
      const tip = h("p", "cd-tip", "START 하면 카드를 잠깐 보여줘요. 잘 봐 두세요!");
      const grid = h("div", "cd-grid");
      wrap.append(tip, grid); area.appendChild(wrap);
      const cards = MG.shuffle([
        ...FAC.map((f) => ({ kind: "fac", floor: f[0], icon: f[1], name: f[2] })),
        ...FAC.map((f) => ({ kind: "floor", floor: f[0] })),
      ]);
      let open = [], lock = true, pairs = 0, peek = -1;
      cards.forEach((c) => {
        const b = h("button", "cd"); b.type = "button"; b.setAttribute("aria-label", "카드 뒤집기");
        const inn = h("div", "in"), back = h("div", "b", "?"), face = h("div", "f");
        if (c.kind === "floor") face.appendChild(h("b", null, c.floor));
        else { face.appendChild(h("i", null, c.icon)); face.appendChild(h("span", null, c.name)); }
        inn.append(back, face); b.appendChild(inn); c.el = b;
        b.addEventListener("click", () => flip(c));
        grid.appendChild(b);
      });

      // 처음 2.5초 미리 보여주기 (카운트다운이 끝나고 게임이 시작되면)
      ctx.onTick((dt) => {
        if (peek === -2) return;
        if (peek === -1) { peek = 0; cards.forEach((c) => c.el.classList.add("open")); grid.classList.add("peek"); ctx.sfx.tap(); }
        peek += dt;
        const left = Math.ceil(PEEK - peek);
        tip.textContent = left > 0 ? `👀 외워요! ${left}초 뒤에 뒤집혀요` : "";
        if (peek >= PEEK) {
          peek = -2; lock = false; grid.classList.remove("peek");
          cards.forEach((c) => c.el.classList.remove("open"));
          ctx.sfx.beep(520, 0.12, "triangle", 0.1);
          tip.textContent = "층 카드 ↔ 시설 카드를 맞춰 보세요";
        }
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
            tip.textContent = `${fac.icon} ${fac.name}은(는) 8호관 ${fac.floor}에 있어요`;
            if (pairs >= FAC.length) setTimeout(() => ctx.win("8호관 편의시설 위치를 다 외웠어요!"), 400);
          } else {
            a.el.classList.remove("open"); b.el.classList.remove("open"); ctx.sfx.bad();
            if (a.kind === b.kind) ctx.toast("층 카드 하나, 시설 카드 하나를 골라야 해요", "bad");
          }
          open = []; lock = false;
        }, match ? 250 : 750);
      }
    },
    learned() {
      return [["B1", "주차장"], ["1F", "대강당 · CU · 써브웨이 · KB국민은행·ATM · 여행사(GHRC) · 택배 사물함"], ["2F", "글로세움(서점) · 모닝글로리(문구점) · 제주몰빵(카페)"], ["3F", "식당 · XR스튜디오 · 전산실습실 · 강의실"]];
    },
  });
})();
