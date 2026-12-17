/* 1호관 · 민원 엘리베이터: 말풍선 고민을 보고 맞는 층 버튼 누르기 */
(function () {
  const Q = [
    ["휴학하고 싶어요…", 4, "학생서비스센터 (휴·복학)"],
    ["장학금 물어볼래요!", 4, "학생서비스센터 (장학)"],
    ["수업 변경 문의요", 4, "학생서비스센터 (수업)"],
    ["취업 상담 받고 싶어요", 4, "취업지원센터"],
    ["현장실습 신청하러 왔어요", 4, "현장실습지원센터"],
    ["증명서 뽑아야 해요", 4, "증명서발급기"],
    ["ATM에서 돈 뽑을래요", 4, "KB국민 ATM"],
    ["잔디광장으로 나가고 싶어요", 4, "잔디광장 출구 (2~8호관 방향)"],
    ["교환학생 가고 싶어요!", 2, "국제교류센터"],
    ["유학생 친구 도와주러 왔어요", 2, "유학생지원실"],
    ["입학 상담 받으러 왔어요", 1, "입학상담센터"],
    ["웰컴라운지에서 친구 만나요", 1, "웰컴라운지"],
    ["예비군 신고하러 왔어요", 3, "예비군연대"],
    ["교양 수업 물어볼래요", 3, "교양과 사무실"],
    ["소강당 행사 보러 왔어요", 5, "소강당"],
    ["산학협력단에 서류 내요", 6, "산학협력단"],
    ["교무입학처 가야 해요", 7, "교무입학처"],
    ["총장님 뵈러 왔어요 (떨려…)", 8, "총장실"],
    ["이사장님 뵈러 왔어요", 9, "이사장실 · 법인사무국"],
  ];
  const GOAL = 8;
  const faces = ["🧑‍🎓", "👩‍🎓", "🙋", "🧑‍💼", "🙆", "🧑"];
  let seen = new Map();

  MG.setup({
    id: "1", name: "민원 엘리베이터", time: 45, scoreLabel: "맞힘",
    how: ["신입생이 말풍선으로 볼일을 말해요", "엘리베이터 층 버튼(1~10)을 눌러 맞는 층으로 보내 주세요", `45초 안에 ${GOAL}명 보내면 클리어! 틀리면 시간 -3초`],
    learnHint: "1호관 대학본부에서 어떤 볼일을 몇 층에서 보는지 알게 돼요. 힌트: 웬만한 학생 볼일은 4층!",
    start(ctx) {
      const { area, h } = ctx;
      seen = new Map();
      let deck = MG.shuffle(Q), cur = null, ok = 0, busy = false;
      const wrap = h("div", "ev-wrap");
      const goal = h("p", "ev-goal", `${GOAL}명 보내기 · 0/${GOAL}`);
      const scene = h("div", "ev-scene");
      const person = h("div", "ev-person");
      const shaft = h("div", "ev-shaft");
      for (let f = 1; f <= 10; f++) { const fl = h("div", "ev-floor", `${f}F`); fl.style.bottom = `${(f - 1) * 10}%`; shaft.appendChild(fl); }
      const car = h("div", "ev-car", "🛗"); car.style.bottom = "0.5%"; shaft.appendChild(car);
      scene.append(person, shaft);
      const pad = h("div", "ev-pad");
      const btns = [];
      for (let f = 1; f <= 10; f++) {
        const b = h("button", "ev-btn", String(f)); b.type = "button"; b.setAttribute("aria-label", `${f}층`);
        b.addEventListener("click", () => press(f, b)); pad.appendChild(b); btns[f] = b;
      }
      wrap.append(goal, scene, pad); area.appendChild(wrap);

      function next() {
        if (!deck.length) deck = MG.shuffle(Q);
        cur = deck.pop();
        person.innerHTML = "";
        person.append(h("div", "ev-bubble", cur[0]), h("div", "ev-face", faces[Math.floor(Math.random() * faces.length)]));
      }
      function press(f, b) {
        if (!ctx.running || busy) return;
        busy = true;
        ctx.sfx.tap();
        car.style.bottom = `${(f - 1) * 10 + 0.5}%`;
        if (f === cur[1]) {
          ok++; ctx.setScore(ok); b.classList.add("right");
          seen.set(cur[2], cur[1]);
          ctx.sfx.good(); ctx.toast(`✔ ${f}F ${cur[2]}`, "good");
          goal.textContent = `${GOAL}명 보내기 · ${ok}/${GOAL}`;
          if (ok >= GOAL) { setTimeout(() => ctx.win(`${GOAL}명을 전부 제 층으로 보냈어요!`), 400); return; }
        } else {
          b.classList.add("wrong"); ctx.sfx.bad(); ctx.addTime(-3); ctx.shake(pad);
          btns[cur[1]].classList.add("right");
          ctx.toast(`✖ 정답은 ${cur[1]}F ${cur[2]}`, "bad");
          seen.set(cur[2], cur[1]);
        }
        setTimeout(() => { btns.forEach((x) => x && x.classList.remove("right", "wrong")); busy = false; if (ctx.running) next(); }, 650);
      }
      next();
    },
    learned() {
      const base = [["4F", "학생서비스센터(휴·복학·수업·장학), 취업지원센터, 현장실습지원센터, ATM·증명서발급기, 잔디광장 출구"],
        ["1F", "입학상담센터, 웰컴라운지"], ["2F", "국제교류센터, 유학생지원실"], ["3F", "예비군연대, 교양과 사무실"],
        ["5F", "소강당"], ["6F", "산학협력단, 기획혁신처"], ["7F", "교무입학처"], ["8F", "총장실"], ["9F", "이사장실, 법인사무국"]];
      return base;
    },
  });
})();
