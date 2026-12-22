/* 1호관 · 서류 도장 릴레이
 * 서류에 적힌 순서대로 층을 돌며 도장을 받아요. 엘리베이터가 위아래로 계속 움직이니까
 * 서류에 적힌 층에 왔을 때 '도장 쾅!'을 눌러 멈춰요. 층 번호는 서류에 다 적혀 있어서 몰라도 되고,
 * 엘리베이터 옆 층별 안내를 보면서 어느 층에 어떤 부서가 있는지 자연스럽게 알게 돼요.
 */
(function () {
  // 엘리베이터 옆 층별 안내 (1호관 대학본부 층별 안내판 기준)
  const BOARD = {
    10: "",
    9: "이사장실 · 법인사무국",
    8: "총장실 · 부총장실 · 종합회의실",
    7: "교무입학처",
    6: "산학협력단 · 기획혁신처",
    5: "사무처 · 소강당",
    4: "학생서비스센터 · 취업지원센터 · 현장실습지원센터 · 학생활동지원팀",
    3: "교양과 사무실 · 예비군연대",
    2: "국제교류센터 · 유학생지원실",
    1: "입학상담센터 · 웰컴라운지",
  };
  const COLOR = { 1: "#e0525b", 2: "#ff8a3d", 3: "#e2b100", 4: "#23a26d", 5: "#1fa5b8", 6: "#2f7fe0", 7: "#6b5bd6", 8: "#b44fb8", 9: "#6b7280", 10: "#9aa3b5" };
  // 서류: [이름, [[층, 부서, 할 일], ...]]
  const DOCS = [
    ["휴학 신청서", [[4, "학생서비스센터", "휴학 접수"], [7, "교무입학처", "학적 확인"]]],
    ["현장실습 신청서", [[4, "현장실습지원센터", "신청 접수"], [6, "산학협력단", "기업 협약 확인"], [8, "총장실", "최종 결재"]]],
    ["교환학생 신청서", [[2, "국제교류센터", "지원 접수"], [4, "학생서비스센터", "성적 확인"], [7, "교무입학처", "학점 인정"]]],
    ["동아리 행사 신청서", [[4, "학생활동지원팀", "행사 접수"], [5, "사무처", "소강당 대관"], [8, "부총장실", "결재"]]],
    ["입학 서류", [[1, "입학상담센터", "서류 접수"], [7, "교무입학처", "입학 확인"], [9, "이사장실", "보고"]]],
  ];
  const ROUNDS = 4, TOL = 0.32; // TOL: 층 가운데에서 얼마나 벗어나도 되는지 (층 단위)
  let stamped = [];

  MG.setup({
    id: "1", name: "서류 도장 릴레이", time: 75, scoreLabel: "도장",
    how: [
      "서류에 적힌 순서대로 층을 돌며 도장을 받아요 (층 번호는 서류에 다 적혀 있어요)",
      "엘리베이터가 위아래로 계속 움직여요. 서류에 적힌 층에 딱 왔을 때 '🖃 도장 쾅!'을 눌러요",
      `서류 ${ROUNDS}장을 다 처리하면 클리어! 엉뚱한 층에서 누르면 시간 -3초`,
    ],
    learnHint: "1호관 대학본부는 학교 행정이 다 모인 곳! 4층 학생서비스센터, 7층 교무입학처, 8층 총장실처럼 서류가 어디를 거치는지 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      stamped = [];
      const docs = MG.shuffle(DOCS).slice(0, ROUNDS);
      let di = 0, si = 0, pos = 1, dir = 1, speed = 1.5, lock = 0, done = 0;

      const wrap = h("div", "sp-wrap");
      const paper = h("div", "sp-paper");
      const shaft = h("div", "sp-shaft");
      const rows = {};
      for (let f = 10; f >= 1; f--) {
        const r = h("div", "sp-row"); r.style.setProperty("--fc", COLOR[f]);
        r.append(h("b", null, `${f}F`), h("span", null, BOARD[f] || "—"));
        rows[f] = r; shaft.appendChild(r);
      }
      const car = h("div", "sp-car", "🛗"); shaft.appendChild(car);
      const btn = h("button", "mg-btn primary sp-btn", "🖃 도장 쾅!"); btn.type = "button";
      wrap.append(paper, shaft, btn); area.appendChild(wrap);

      function drawPaper() {
        const [name, steps] = docs[di];
        paper.innerHTML = "";
        paper.appendChild(h("p", "sp-title", `📄 ${name} · ${di + 1}/${ROUNDS}`));
        const ol = h("ol");
        steps.forEach(([f, dept, job], i) => {
          const li = h("li", i < si ? "done" : i === si ? "now" : "");
          li.style.setProperty("--fc", COLOR[f]);
          li.append(h("b", null, `${f}F`), document.createTextNode(` ${dept} · ${job}`), h("em", null, i < si ? "✅" : i === si ? "← 지금" : ""));
          ol.appendChild(li);
        });
        paper.appendChild(ol);
        Object.values(rows).forEach((r) => r.classList.remove("target"));
        rows[steps[si][0]].classList.add("target");
      }
      function placeCar() {
        // 1F 가 맨 아래, 10F 가 맨 위
        car.style.bottom = `calc(4px + (100% - 8px) * ${(pos - 1) / 10})`;
      }
      ctx.onTick((dt) => {
        if (lock > 0) { lock -= dt; return; }
        pos += dir * speed * dt;
        if (pos >= 10) { pos = 10; dir = -1; }
        if (pos <= 1) { pos = 1; dir = 1; }
        placeCar();
      });
      function stamp() {
        if (!ctx.running || lock > 0) return;
        const [name, steps] = docs[di];
        const [f, dept] = steps[si];
        const near = Math.round(pos);
        if (Math.abs(pos - f) <= TOL) {
          pos = f; placeCar(); lock = 0.55;
          ctx.sfx.good(); done++; ctx.setScore(done);
          const mark = h("div", "sp-stamp", "승인"); rows[f].appendChild(mark); setTimeout(() => mark.remove(), 700);
          ctx.toast(`✔ ${f}F ${dept} 도장 쾅!`, "good");
          stamped.push([`${f}F`, `${dept} (${name})`]);
          si++;
          if (si >= steps.length) {
            di++; si = 0; speed *= 1.15;
            if (di >= ROUNDS) { setTimeout(() => ctx.win(`서류 ${ROUNDS}장을 다 처리했어요! 1호관 행정 동선 마스터 📄`), 400); return; }
            setTimeout(() => { ctx.toast(`📄 다음 서류: ${docs[di][0]}`, ""); drawPaper(); }, 450);
          } else drawPaper();
        } else {
          ctx.sfx.bad(); ctx.addTime(-3); ctx.shake(btn); lock = 0.35;
          ctx.toast(`${near}F 예요! ${dept}는 ${f}F에 있어요`, "bad");
        }
      }
      btn.addEventListener("click", stamp);
      shaft.addEventListener("pointerdown", (e) => { e.preventDefault(); stamp(); });
      window.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stamp(); } });
      window.__sp = { get pos() { return pos; }, get target() { return docs[di] && docs[di][1][si] ? docs[di][1][si][0] : null; } }; // 자동 테스트용
      drawPaper(); placeCar();
    },
    learned() {
      const base = [["1F", "입학상담센터 · 웰컴라운지"], ["2F", "국제교류센터 · 유학생지원실"], ["3F", "교양과 사무실 · 예비군연대"],
        ["4F", "학생서비스센터 · 취업지원센터 · 현장실습지원센터 · 학생활동지원팀"], ["5F", "사무처 · 소강당"], ["6F", "산학협력단 · 기획혁신처"],
        ["7F", "교무입학처"], ["8F", "총장실 · 부총장실"], ["9F", "이사장실 · 법인사무국"]];
      return base;
    },
  });
})();
