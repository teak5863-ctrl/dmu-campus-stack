/* 1호관 · 민원 엘리베이터
 * 손님이 볼일과 가야 할 곳을 말하면, 옆의 1호관 층별 안내판에서 그곳을 찾아 같은 색 층 버튼을 눌러요.
 * 층 정보를 몰라도 안내판을 읽으면서 깰 수 있고, 하다 보면 자연스럽게 외워져요.
 */
(function () {
  const Q = [
    ["휴학하고 싶어요…", 4, "학생서비스센터"],
    ["장학금 물어볼래요!", 4, "학생서비스센터"],
    ["수업 변경 문의요", 4, "학생서비스센터"],
    ["취업 상담 받고 싶어요", 4, "취업지원센터"],
    ["현장실습 신청하러 왔어요", 4, "현장실습지원센터"],
    ["증명서 뽑아야 해요", 4, "증명서발급기"],
    ["ATM에서 돈 뽑을래요", 4, "KB국민 ATM"],
    ["잔디광장으로 나가고 싶어요", 4, "잔디광장 출구"],
    ["교환학생 가고 싶어요!", 2, "국제교류센터"],
    ["유학생 친구 도와주러 왔어요", 2, "유학생지원실"],
    ["입시 서류 내러 왔어요", 1, "입시지원팀"],
    ["웰컴라운지에서 친구 만나요", 1, "웰컴라운지"],
    ["예비군 신고하러 왔어요", 3, "예비군연대"],
    ["교양 수업 물어볼래요", 3, "교양과 사무실"],
    ["소강당 행사 보러 왔어요", 5, "소강당"],
    ["산학협력단에 서류 내요", 6, "산학협력단"],
    ["교무입학처 가야 해요", 7, "교무입학처"],
    ["총장님 뵈러 왔어요 (떨려…)", 8, "총장실"],
    ["법인사무국에 서류 내요", 9, "법인사무국"],
    ["공학교육 프로그램 신청해요", 4, "공학기술교육혁신센터"],
    ["학생처장님 뵈러 왔어요", 8, "학생처장실"],
    ["학교 행정 서류 내러 왔어요", 5, "사무처"],
    ["HiVE 센터 프로그램 신청해요", 2, "HiVE 센터"],
  ];
  // 층별 안내판 (1호관 대학본부 층별 안내 기준, 게임에 나오는 곳 위주)
  const BOARD = {
    1: ["입시지원팀", "웰컴라운지", "고척돔 방향 출구"],
    2: ["국제교류센터", "유학생지원실", "HiVE 센터"],
    3: ["교양과 사무실", "예비군연대", "전산실습실"],
    4: ["학생서비스센터", "취업지원센터", "현장실습지원센터", "공학기술교육혁신센터", "KB국민 ATM", "증명서발급기", "잔디광장 출구"],
    5: ["소강당", "사무처"],
    6: ["산학협력단", "기획혁신처"],
    7: ["교무입학처"],
    8: ["총장실", "학생처장실", "사무처장실"],
    9: ["법인사무국"],
  };
  const COLOR = { 1: "#e0525b", 2: "#ff8a3d", 3: "#e2b100", 4: "#23a26d", 5: "#1fa5b8", 6: "#2f7fe0", 7: "#6b5bd6", 8: "#b44fb8", 9: "#6b7280" };
  const GOAL = 8;
  const faces = ["🧑‍🎓", "👩‍🎓", "🙋", "🧑‍💼", "🙆", "🧑"];
  let seen = new Map();

  MG.setup({
    id: "1", name: "민원 엘리베이터", time: 60, scoreLabel: "맞힘",
    how: ["손님이 볼일과 가야 할 곳을 말해요", "옆의 📋 층별 안내판에서 그곳을 찾아, 같은 색 층 버튼을 눌러요", `60초 안에 ${GOAL}명 보내면 클리어! 틀리면 시간 -3초`],
    learnHint: "1호관 대학본부 안내판을 보면서 어떤 볼일을 몇 층에서 보는지 알게 돼요. 학생 볼일은 대부분 4층!",
    start(ctx) {
      const { area, h } = ctx;
      seen = new Map();
      let deck = MG.shuffle(Q), cur = null, ok = 0, busy = false;
      const wrap = h("div", "ev-wrap");
      const goal = h("p", "ev-goal", `${GOAL}명 보내기 · 0/${GOAL}`);
      const scene = h("div", "ev-scene");
      const person = h("div", "ev-person");
      const board = h("div", "ev-board");
      board.appendChild(h("p", "ev-board-title", "📋 1호관 층별 안내"));
      const rows = {}, items = {};
      for (let f = 9; f >= 1; f--) {
        const row = h("div", "ev-row"); row.style.setProperty("--fc", COLOR[f]);
        row.appendChild(h("b", null, `${f}F`));
        const list = h("span");
        BOARD[f].forEach((n, i) => { const it = h("i", null, n); items[n] = it; list.appendChild(it); if (i < BOARD[f].length - 1) list.appendChild(document.createTextNode(" · ")); });
        row.appendChild(list); rows[f] = row; board.appendChild(row);
      }
      scene.append(person, board);
      const pad = h("div", "ev-pad");
      const btns = [];
      for (let f = 1; f <= 10; f++) {
        const b = h("button", "ev-btn", String(f)); b.type = "button"; b.setAttribute("aria-label", `${f}층`);
        if (COLOR[f]) b.style.setProperty("--fc", COLOR[f]); else b.classList.add("none");
        b.addEventListener("click", () => press(f, b)); pad.appendChild(b); btns[f] = b;
      }
      wrap.append(goal, scene, pad); area.appendChild(wrap);

      function next() {
        if (!deck.length) deck = MG.shuffle(Q);
        cur = deck.pop();
        person.innerHTML = "";
        const bub = h("div", "ev-bubble");
        bub.append(document.createTextNode(cur[0]), h("small", null, `👉 ${cur[2]}에 가야 해요`));
        person.append(bub, h("div", "ev-face", faces[Math.floor(Math.random() * faces.length)]));
      }
      function flash(f) { const r = rows[f]; r.classList.remove("hit"); void r.offsetWidth; r.classList.add("hit"); const it = items[cur[2]]; if (it) { it.classList.add("hit"); setTimeout(() => it.classList.remove("hit"), 900); } }
      function press(f, b) {
        if (!ctx.running || busy) return;
        busy = true;
        ctx.sfx.tap();
        if (f === cur[1]) {
          ok++; ctx.setScore(ok); b.classList.add("right"); flash(f);
          seen.set(cur[2], cur[1]);
          ctx.sfx.good(); ctx.toast(`✔ ${f}F ${cur[2]}`, "good");
          goal.textContent = `${GOAL}명 보내기 · ${ok}/${GOAL}`;
          if (ok >= GOAL) { setTimeout(() => ctx.win(`${GOAL}명을 전부 제 층으로 보냈어요!`), 400); return; }
        } else {
          b.classList.add("wrong"); ctx.sfx.bad(); ctx.addTime(-3); ctx.shake(pad);
          btns[cur[1]].classList.add("right"); flash(cur[1]);
          ctx.toast(`✖ ${cur[2]}은(는) ${cur[1]}F에 있어요`, "bad");
          seen.set(cur[2], cur[1]);
        }
        setTimeout(() => { btns.forEach((x) => x && x.classList.remove("right", "wrong")); busy = false; if (ctx.running) next(); }, 700);
      }
      next();
    },
    learned() {
      const base = [["4F", "학생서비스센터(휴·복학·수업·장학), 취업지원센터, 현장실습지원센터, 공학기술교육혁신센터, ATM·증명서발급기, 잔디광장 출구"],
        ["1F", "입시지원팀, 웰컴라운지, 웰컴갤러리, 고척돔 방향 출구"], ["2F", "국제교류센터, 유학생지원실, HiVE 센터"], ["3F", "예비군연대, 교양과 사무실"],
        ["5F", "소강당, 사무처"], ["6F", "산학협력단, 기획혁신처"], ["7F", "교무입학처"], ["8F", "총장실, 학생처장실, 사무처장실"], ["9F", "법인사무국"]];
      return base;
    },
  });
})();
