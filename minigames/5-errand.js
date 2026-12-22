/* 5호관 · 공강 30분 심부름: 위아래로 층을 오가며 쪽지에 적힌 볼일 끝내기 */
(function () {
  const FLOORS = ["B1", "1F", "2F", "3F"];
  const SHOPS = {
    B1: [["🛠️", "스마트융합제작 실습실"]],
    "1F": [["☕", "튜터링 카페"], ["⭐", "PD Lab Star"], ["💻", "실습실"], ["🧫", "발효식품분석실험실"]],
    "2F": [["🔬", "실험실습실"], ["🏢", "바이오융합공학과"], ["🧬", "바이오미생물/단백질분석 실험실"]],
    "3F": [["🎨", "DM Lab"]],
  };
  const TASKS = [
    ["튜터링 받기", "1F", "튜터링 카페"], ["친구랑 스터디하기", "1F", "튜터링 카페"],
    ["PD Lab Star에 자료 전달", "1F", "PD Lab Star"], ["실습실에 노트북 두고 오기", "1F", "실습실"],
    ["발효 실험 결과 확인", "1F", "발효식품분석실험실"], ["시제품 부품 가져오기", "B1", "스마트융합제작 실습실"],
    ["실험 가운 챙기기", "2F", "실험실습실"], ["학과 사무실에 서류 내기", "2F", "바이오융합공학과"],
    ["분석 샘플 맡기기", "2F", "바이오미생물/단백질분석 실험실"], ["DM Lab 회의 참석", "3F", "DM Lab"],
  ];
  const TIME = 50;
  let doneList = [];

  MG.setup({
    id: "5", name: "공강 30분 심부름", time: TIME, scoreLabel: "완료",
    how: ["쪽지에 적힌 볼일 5개를 공강 30분 안에 끝내요", "▲ ▼ 버튼이나 위아래로 쓸어서 5호관 층을 이동해요", "맞는 가게를 누르면 완료! 엉뚱한 가게를 누르면 시간 -2분"],
    learnHint: "5호관은 B1부터 3층까지 아담한 건물! B1 메이커 실습실, 1층 튜터링 카페 · PD Lab Star, 2층 바이오 실험실, 3층 DM Lab을 오가요.",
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
      const tip = h("p", "er-tip", "5호관 1층에서 출발! 위아래로 쓸어서 이동해요");
      wrap.append(note, view, tip); area.appendChild(wrap);

      ctx.onTick(() => { const m = Math.max(0, Math.ceil((ctx.timeLeft / TIME) * 30)); clock.textContent = `⏰ 남은 공강 ${m}분`; });

      function render(dir) {
        const f = FLOORS[fi];
        floor.innerHTML = "";
        const t = h("h3"); t.append(h("b", null, f), document.createTextNode("5호관"));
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
      return [["B1", "스마트융합제작 실습실 (메이커 공간)"], ["1F", "튜터링 카페 · PD Lab Star · 실습실 · 발효식품분석실험실"], ["2F", "실험실습실 · 바이오융합공학과 · 바이오미생물/단백질분석 실험실"], ["3F", "DM Lab"]];
    },
  });
})();
