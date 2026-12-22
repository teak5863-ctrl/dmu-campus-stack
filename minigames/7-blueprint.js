/* 7호관 · 도면 완성하기
 * 방 스티커에 층과 층 색이 적혀 있어요. 같은 색 층 줄에 끌어다 붙이면서 7호관 층 구성을 익혀요.
 */
(function () {
  const FLOORS = ["5F", "4F", "3F", "2F", "1F", "B1"]; // 위 → 아래 (화면 순서)
  // 층별 시설 (홈페이지 + 안내판)
  const HAS = {
    B1: ["구조재료실험실", "실험실습실"],
    "1F": ["출력실", "전산실습실", "강의실"],
    "2F": ["동아리실", "모형제작실", "설계실", "강의실"],
    "3F": ["생활환경공학부 사무실", "교수연구실"],
    "4F": ["동아리실", "설계실", "강의실"],
    "5F": ["통합설계실", "재료실습실", "모형제작실", "전산실습실"],
  };
  // 붙여야 할 스티커 (층마다 2칸, B1·1F는 1칸)
  const NEED = { B1: 1, "1F": 1, "2F": 2, "3F": 2, "4F": 2, "5F": 2 };
  // 스티커마다 붙일 층이 정해져 있어요 [층, 방]
  const STICKERS = [["B1", "구조재료실험실"], ["1F", "출력실"], ["2F", "동아리실"], ["2F", "모형제작실"], ["3F", "생활환경공학부 사무실"], ["3F", "교수연구실"], ["4F", "동아리실"], ["4F", "설계실"], ["5F", "통합설계실"], ["5F", "재료실습실"]];
  const COLOR = { B1: "#6b7280", "1F": "#e0525b", "2F": "#ff8a3d", "3F": "#e2b100", "4F": "#23a26d", "5F": "#2f7fe0" };
  let placed = [];

  MG.setup({
    id: "7", name: "도면 완성하기", time: 75, scoreLabel: "스티커",
    how: ["아래 방 스티커에 층과 색이 적혀 있어요", "스티커를 손가락으로 끌어서 같은 색 층 줄에 놓아요. 틀리면 튕겨 나와요 (시간 -3초)", "도면 10칸을 다 채우면 클리어! 다 채우면 7호관 단면도가 완성돼요"],
    learnHint: "7호관은 건축 · 실내건축 · 시각디자인 계열 건물! B1 구조재료실험실, 2·4층 동아리실, 3층 학부 사무실, 5층 통합설계실을 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      placed = [];
      const wrap = h("div", "bp-wrap");
      const plan = h("div", "bp-plan");
      const rows = {};
      FLOORS.forEach((f) => {
        const row = h("div", "bp-row"); row.dataset.f = f; row.style.setProperty("--fc", COLOR[f]);
        row.appendChild(h("div", "lab", f));
        const slots = [];
        for (let k = 0; k < 2; k++) { const s = h("div", "bp-slot", k < NEED[f] ? "?" : ""); if (k >= NEED[f]) s.style.visibility = "hidden"; slots.push(s); row.appendChild(s); }
        rows[f] = { row, slots, used: 0 };
        plan.appendChild(row);
      });
      const tip = h("p", "bp-tip", "7호관 단면 설계도 · 빈칸을 채워요");
      const tray = h("div", "bp-tray");
      wrap.append(plan, tip, tray); area.appendChild(wrap);
      // 안내는 설계도를 가리지 않게 아래 안내줄에 띄워요
      let tipT = 0;
      const say = (msg, kind) => {
        tip.textContent = msg; tip.className = `bp-tip ${kind || ""}`;
        clearTimeout(tipT); tipT = setTimeout(() => { tip.textContent = "7호관 단면 설계도 · 빈칸을 채워요"; tip.className = "bp-tip"; }, 2200);
      };

      let queue = MG.shuffle(STICKERS), count = 0;
      function refill() {
        while (tray.children.length < 3 && queue.length) {
          const [fl, name] = queue.pop();
          const s = h("div", "bp-st"); s.dataset.name = name; s.dataset.f = fl;
          s.style.setProperty("--fc", COLOR[fl]);
          s.append(h("b", null, fl), document.createTextNode(name));
          s.addEventListener("pointerdown", (e) => grab(e, s));
          tray.appendChild(s);
        }
      }
      let drag = null;
      function rowAt(x, y) {
        for (const f of FLOORS) { const r = rows[f].row.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return f; }
        return null;
      }
      function grab(e, s) {
        if (!ctx.running || drag) return;
        e.preventDefault();
        const r = s.getBoundingClientRect();
        const ghost = s.cloneNode(true); ghost.classList.add("drag");
        ghost.style.width = `${r.width}px`; ghost.style.height = `${r.height}px`;
        ghost.style.left = `${r.left}px`; ghost.style.top = `${r.top}px`;
        document.body.appendChild(ghost);
        s.style.visibility = "hidden";
        drag = { s, ghost, dx: e.clientX - r.left, dy: e.clientY - r.top, home: r };
        ctx.sfx.tap();
      }
      window.addEventListener("pointermove", (e) => {
        if (!drag) return;
        drag.ghost.style.left = `${e.clientX - drag.dx}px`; drag.ghost.style.top = `${e.clientY - drag.dy}px`;
        const f = rowAt(e.clientX, e.clientY);
        FLOORS.forEach((k) => rows[k].row.classList.toggle("hover", k === f));
      });
      const release = (e) => {
        if (!drag) return;
        const { s, ghost, home } = drag; drag = null;
        FLOORS.forEach((k) => rows[k].row.classList.remove("hover"));
        const f = rowAt(e.clientX, e.clientY), name = s.dataset.name;
        const fits = f && f === s.dataset.f && rows[f].used < NEED[f];
        if (fits) {
          const R = rows[f]; const slot = R.slots[R.used++];
          slot.textContent = name; slot.classList.add("fill");
          ghost.remove(); s.remove();
          count++; ctx.setScore(count); ctx.sfx.good(); say(`✔ ${f} ${name}`, "good");
          placed.push([f, name]);
          if (count >= STICKERS.length) { setTimeout(() => ctx.win("7호관 설계도를 완성했어요! 🏗️"), 400); return; }
          refill();
        } else {
          if (f) {
            ctx.sfx.bad(); ctx.addTime(-3);
            say(`${name} 스티커는 ${s.dataset.f} 줄(같은 색)에 붙여요`, "bad");
          }
          ghost.classList.add("back"); ghost.style.left = `${home.left}px`; ghost.style.top = `${home.top}px`;
          setTimeout(() => { ghost.remove(); s.style.visibility = ""; }, 260);
        }
      };
      window.addEventListener("pointerup", release); window.addEventListener("pointercancel", release);
      refill();
    },
    learned() {
      return [["B1", "구조재료실험실 · 실험실습실"], ["1F", "출력실 · 전산실습실 · 강의실"], ["2F", "동아리실 · 모형제작실 · 설계실"], ["3F", "생활환경공학부 사무실(건축·실내·시각·AR/VR) · 교수연구실"], ["4F", "동아리실 · 설계실 · 강의실"], ["5F", "통합설계실 · 재료실습실 · 모형제작실 · 전산실습실"]];
    },
  });
})();
