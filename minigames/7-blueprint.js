/* 7호관 · 도면 완성하기: 방 스티커를 끌어서 설계도의 맞는 층에 붙이기 */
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
  const STICKERS = ["구조재료실험실", "출력실", "동아리실", "모형제작실", "생활환경공학부 사무실", "교수연구실", "동아리실", "설계실", "통합설계실", "재료실습실"];
  let placed = [];

  MG.setup({
    id: "7", name: "도면 완성하기", time: 75, scoreLabel: "스티커",
    how: ["아래 방 스티커를 손가락으로 끌어서 설계도의 맞는 층에 놓아요", "맞으면 딱 붙고, 틀리면 튕겨 나와요 (시간 -3초)", "도면 10칸을 다 채우면 클리어!"],
    learnHint: "7호관은 건축 · 실내건축 · 시각디자인 계열 건물! B1 구조재료실험실, 2·4층 동아리실, 3층 학부 사무실, 5층 통합설계실을 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      placed = [];
      const wrap = h("div", "bp-wrap");
      const plan = h("div", "bp-plan");
      const rows = {};
      FLOORS.forEach((f) => {
        const row = h("div", "bp-row"); row.dataset.f = f;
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
          const name = queue.pop();
          const s = h("div", "bp-st", name); s.dataset.name = name;
          s.addEventListener("pointerdown", (e) => grab(e, s));
          tray.appendChild(s);
        }
      }
      // 남은 스티커로 남은 빈칸을 다 채울 수 있는지 (같은 방이 여러 층에 있어서 순서에 따라 막힐 수 있음)
      function solvable(stickers, free) {
        const slots = []; Object.entries(free).forEach(([k, n]) => { for (let i = 0; i < n; i++) slots.push(k); });
        const own = new Array(slots.length).fill(-1);
        const tryAt = (si, seen) => {
          for (let j = 0; j < slots.length; j++) {
            if (seen[j] || !HAS[slots[j]].includes(stickers[si])) continue;
            seen[j] = true;
            if (own[j] < 0 || tryAt(own[j], seen)) { own[j] = si; return true; }
          }
          return false;
        };
        return stickers.every((_, si) => tryAt(si, []));
      }
      function leftStickers(except) {
        const inTray = [...tray.children].filter((c) => c !== except).map((c) => c.dataset.name);
        return [...inTray, ...queue];
      }
      function freeSlots(minus) {
        const o = {}; FLOORS.forEach((k) => { o[k] = NEED[k] - rows[k].used - (k === minus ? 1 : 0); }); return o;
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
        const fits = f && HAS[f].includes(name) && rows[f].used < NEED[f];
        if (fits && !solvable(leftStickers(s), freeSlots(f))) {
          // 사실은 맞는 층이지만, 여기 붙이면 다른 스티커가 갈 곳이 없어져요
          const other = FLOORS.filter((k) => k !== f && HAS[k].includes(name) && rows[k].used < NEED[k]);
          ctx.sfx.bad();
          say(`${f}에도 ${name}이(가) 있지만, 이번엔 ${other[0] || "다른 층"}에 붙여 주세요!`, "bad");
          ghost.classList.add("back"); ghost.style.left = `${home.left}px`; ghost.style.top = `${home.top}px`;
          setTimeout(() => { ghost.remove(); s.style.visibility = ""; }, 260);
          return;
        }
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
            const where = FLOORS.filter((k) => HAS[k].includes(name) && rows[k].used < NEED[k]);
            say(rows[f] && rows[f].used >= NEED[f] && HAS[f].includes(name) ? `${f}는 이미 꽉 찼어요` : `${name}은(는) ${f}에 없어요${where.length ? ` · 힌트: ${where[0]}` : ""}`, "bad");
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
