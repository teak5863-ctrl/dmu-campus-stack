/* 8호관 · 공강 30분 심부름: 위아래로 층을 오가며 쪽지에 적힌 볼일 끝내기 */
(function () {
  const FLOORS = ["B1", "1F", "2F", "3F"];
  const SHOPS = {
    B1: [["🚗", "주차장"]],
    "1F": [["🎭", "대강당"], ["🏪", "CU"], ["🥪", "써브웨이"], ["🏦", "KB국민은행 · ATM"], ["✈️", "여행사 (GHRC)"], ["📦", "택배 사물함"]],
    "2F": [["📚", "글로세움 (서점)"], ["✏️", "모닝글로리 (문구점)"], ["☕", "제주몰빵 (카페)"]],
    "3F": [["🍱", "식당"], ["🥽", "XR스튜디오"], ["🖥️", "전산실습실"], ["📖", "강의실"]],
  };
  const TASKS = [
    ["아메리카노 사기", "2F", "제주몰빵 (카페)"], ["볼펜 사기", "2F", "모닝글로리 (문구점)"], ["전공책 사기", "2F", "글로세움 (서점)"],
    ["학식 먹기", "3F", "식당"], ["돈 뽑기", "1F", "KB국민은행 · ATM"], ["샌드위치 사기", "1F", "써브웨이"],
    ["삼각김밥 사기", "1F", "CU"], ["택배 맡기기", "1F", "택배 사물함"], ["차 빼기", "B1", "주차장"],
    ["입학식 자리 맡기", "1F", "대강당"], ["VR 영상 찍기", "3F", "XR스튜디오"], ["여행 상담 받기", "1F", "여행사 (GHRC)"],
  ];
  const TIME = 50;
  let doneList = [];

  MG.setup({
    id: "8", name: "공강 30분 심부름", time: TIME, scoreLabel: "완료",
    how: ["쪽지에 적힌 볼일 5개를 공강 30분 안에 끝내요", "▲ ▼ 버튼이나 위아래로 쓸어서 8호관 층을 이동해요", "맞는 가게를 누르면 완료! 엉뚱한 가게를 누르면 시간 -2분"],
    learnHint: "신입생이 제일 많이 가게 될 건물! 1층 CU · 써브웨이 · 은행 · 대강당, 2층 서점 · 문구점 · 카페, 3층 식당을 알게 돼요.",
    onTimeUp(ctx) { ctx.lose(`공강이 끝났어요! ${doneList.length}/5개 완료. 동선을 짜서 다시 해 봐요.`); },
    start(ctx) {
      const { area, h } = ctx;
      doneList = [];
      const tasks = MG.shuffle(TASKS).slice(0, 5);
      let fi = 1; // 1F에서 시작
      const wrap = h("div", "er-wrap");
      const note = h("div", "er-note");
      const head = h("p"); const clock = h("span"); head.append(document.createTextNode("📝 공강 심부름 쪽지"), clock);
      const ul = h("ul"); tasks.forEach((t) => { const li = h("li", null, `□ ${t[0]}`); t.el = li; ul.appendChild(li); });
      note.append(head, ul);
      const view = h("div", "er-view");
      const floor = h("div", "er-floor");
      const lift = h("div", "er-lift");
      const upB = h("button", null, "▲"), map = h("div", "er-map"), dnB = h("button", null, "▼");
      upB.type = dnB.type = "button"; upB.setAttribute("aria-label", "위층으로"); dnB.setAttribute("aria-label", "아래층으로");
      const mapEls = {}; [...FLOORS].reverse().forEach((f) => { const s = h("span", null, f); mapEls[f] = s; map.appendChild(s); });
      lift.append(upB, map, dnB);
      view.append(floor, lift);
      const tip = h("p", "er-tip", "8호관 1층에서 출발! 위아래로 쓸어서 이동해요");
      wrap.append(note, view, tip); area.appendChild(wrap);

      ctx.onTick(() => { const m = Math.max(0, Math.ceil((ctx.timeLeft / TIME) * 30)); clock.textContent = `⏰ 남은 공강 ${m}분`; });

      function render(dir) {
        const f = FLOORS[fi];
        floor.innerHTML = "";
        const t = h("h3"); t.append(h("b", null, f), document.createTextNode("8호관"));
        const shops = h("div", "er-shops");
        SHOPS[f].forEach(([ic, name]) => {
          const b = h("button", "er-shop"); b.type = "button";
          b.append(h("i", null, ic), document.createTextNode(name));
          if (doneList.some((d) => d[2] === name)) b.classList.add("ok");
          b.addEventListener("click", () => visit(f, name, b));
          shops.appendChild(b);
        });
        floor.append(t, shops);
        if (dir) { floor.classList.remove("slide-up", "slide-down"); void floor.offsetWidth; floor.classList.add(dir); }
        upB.disabled = fi >= FLOORS.length - 1; dnB.disabled = fi <= 0;
        Object.entries(mapEls).forEach(([k, el]) => el.classList.toggle("here", k === f));
      }
      function move(d) { if (!ctx.running) return; const n = fi + d; if (n < 0 || n >= FLOORS.length) return; fi = n; ctx.sfx.beep(d > 0 ? 600 : 420, 0.08, "sine", 0.1); render(d > 0 ? "slide-up" : "slide-down"); }
      upB.addEventListener("click", () => move(1)); dnB.addEventListener("click", () => move(-1));
      let sy = null;
      view.addEventListener("pointerdown", (e) => { sy = e.clientY; });
      view.addEventListener("pointerup", (e) => { if (sy == null) return; const d = e.clientY - sy; sy = null; if (Math.abs(d) > 40) move(d < 0 ? 1 : -1); });
      window.addEventListener("keydown", (e) => { if (e.key === "ArrowUp") move(1); if (e.key === "ArrowDown") move(-1); });

      function visit(f, name, b) {
        if (!ctx.running) return;
        const t = tasks.find((x) => !x.done && x[1] === f && x[2] === name);
        if (t) {
          t.done = true; t.el.textContent = `☑ ${t[0]}`; t.el.classList.add("done"); b.classList.add("ok");
          doneList.push(t); ctx.setScore(doneList.length); ctx.sfx.good(); ctx.toast(`✔ ${f} ${name}에서 ${t[0]} 완료!`, "good");
          if (doneList.length >= tasks.length) setTimeout(() => ctx.win(`공강 안에 심부름 5개 끝! (남은 공강 ${Math.ceil((ctx.timeLeft / TIME) * 30)}분)`), 400);
        } else if (!b.classList.contains("ok")) {
          ctx.sfx.bad(); ctx.addTime(-TIME / 15); ctx.shake(b); ctx.toast(`${name}에선 볼일이 없어요 (-2분)`, "bad");
        }
      }
      render();
    },
    learned() {
      return [["B1", "주차장"], ["1F", "대강당 · CU · 써브웨이 · KB국민은행·ATM · 여행사(GHRC) · 택배 사물함"], ["2F", "글로세움(서점) · 모닝글로리(문구점) · 제주몰빵(카페)"], ["3F", "식당 · XR스튜디오 · 전산실습실 · 강의실"]];
    },
  });
})();
