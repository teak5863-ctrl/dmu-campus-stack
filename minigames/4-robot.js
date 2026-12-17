/* 4호관 · 로봇 길찾기 코딩: 명령 카드를 순서대로 넣고 실행해서 로봇을 목표 방까지 */
(function () {
  const FLOORS = ["B1", "1F", "2F", "3F", "4F", "5F", "6F"]; // 아래 → 위
  // 각 층 칸 이름 (왼쪽 → 오른쪽 4칸)
  const ROOMS = {
    B1: ["실험실습실", "실험실습실", "창고", "복도"],
    "1F": ["실험실습실", "복도", "실험실습실", "복도"],
    "2F": ["기계공학부 사무실", "부트캠프사업단", "로봇자동화공학부 사무실", "실험실습실"],
    "3F": ["생명화학공학과 사무실", "복도", "바이오융합공학과 사무실", "전산실습실"],
    "4F": ["전산실습실", "복도", "전산실습실", "복도"],
    "5F": ["실험실습실", "복도", "전산실습실", "복도"],
    "6F": ["복도", "복도", "복도", "C.I Lab (취미동아리)"],
  };
  // 층 사이 계단 위치 (아래층 → 위층으로 오를 수 있는 칸)
  const STAIR = { B1: 0, "1F": 3, "2F": 1, "3F": 3, "4F": 0, "5F": 2 };
  const STAGES = [
    { from: ["B1", 1], to: ["2F", 2], text: "B1 실습실에서 출발! 2층 로봇자동화공학부 사무실에 과제를 내러 가자" },
    { from: ["1F", 0], to: ["3F", 2], text: "1층에서 출발! 3층 바이오융합공학과 사무실에 샘플을 배달하자" },
    { from: ["3F", 2], to: ["6F", 3], text: "마지막! 6층 C.I Lab(취미동아리)으로 놀러 가자" },
  ];
  const MAX = 12;
  const ICON = { L: "←", R: "→", U: "↑", D: "↓" };

  MG.setup({
    id: "4", name: "로봇 길찾기 코딩", time: 150, scoreLabel: "스테이지",
    how: ["화면 맨 아래 명령 카드(← → ↑ ↓)를 순서대로 눌러 프로그램을 짜요. PC에선 키보드 방향키로 넣어도 돼요", "↑ ↓ 는 두 층 사이에 🪜 계단이 있는 칸에서만 오르내릴 수 있어요", "▶ 실행(또는 Enter)을 누르면 로봇이 그대로 움직여요. 노란 칸에 도착하면 성공! (3스테이지)"],
    learnHint: "명령을 순서대로 짜서 로봇을 움직이는 게 바로 프로그래밍의 기초예요. 4호관 2층 기계·로봇, 3층 생명화학·바이오, 6층 C.I Lab도 알게 돼요.",
    start(ctx) {
      const { area, h } = ctx;
      const wrap = h("div", "rb-wrap");
      const mission = h("p", "rb-mission");
      const bld = h("div", "rb-bld");
      const cells = {};
      [...FLOORS].reverse().forEach((f) => {
        const row = h("div", "rb-row");
        row.appendChild(h("div", "rb-lab", f));
        ROOMS[f].forEach((name, c) => {
          const d = h("div", "rb-cell", name === "복도" ? "" : name);
          cells[`${f}|${c}`] = d; row.appendChild(d);
        });
        bld.appendChild(row);
      });
      const bot = h("div", "rb-bot", "🤖"); bld.appendChild(bot);
      // 계단: 아래층 칸과 위층 칸 사이(경계)에 표시
      const stairs = Object.entries(STAIR).map(([f, c]) => {
        const up = FLOORS[FLOORS.indexOf(f) + 1];
        const m = h("div", "rb-stair", "🪜"); m.title = `${f} ↔ ${up} 계단`;
        bld.appendChild(m);
        return { m, lo: cells[`${f}|${c}`], hi: cells[`${up}|${c}`] };
      });
      function layoutStairs() {
        const br = bld.getBoundingClientRect();
        stairs.forEach(({ m, lo, hi }) => {
          const a = lo.getBoundingClientRect(), b = hi.getBoundingClientRect();
          m.style.left = `${a.left - br.left + a.width / 2}px`;
          m.style.top = `${(a.top + b.bottom) / 2 - br.top}px`;
        });
      }
      const prog = h("div", "rb-prog");
      const padBox = h("div", "rb-padbox");
      padBox.appendChild(h("p", "rb-padtitle", "👇 명령 카드를 눌러서 넣어요 · 키보드 방향키도 돼요"));
      const pad = h("div", "rb-pad");
      padBox.appendChild(pad);
      wrap.append(mission, bld, prog, padBox); area.appendChild(wrap);

      let st = 0, pos, program = [], running = false;
      const mk = (label, sub, fn, cls) => {
        const b = h("button", cls || "cmd"); b.type = "button";
        b.append(h("b", null, label), h("small", null, sub));
        b.setAttribute("aria-label", sub); b.addEventListener("click", fn); pad.appendChild(b); return b;
      };
      const SUB = { L: "왼쪽", R: "오른쪽", U: "계단 위", D: "계단 아래" };
      ["L", "R", "U", "D"].forEach((k) => mk(ICON[k], SUB[k], () => add(k)));
      const del = () => { if (!running) { program.pop(); drawProg(); } };
      mk("⌫", "지우기", del, "del");
      mk("▶", "실행", run, "run");
      // 키보드: 방향키 = 명령 넣기, Backspace = 지우기, Enter/스페이스 = 실행
      const KEY = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D" };
      window.addEventListener("keydown", (e) => {
        if (!ctx.running) return;
        if (KEY[e.key]) { e.preventDefault(); add(KEY[e.key]); }
        else if (e.key === "Backspace") { e.preventDefault(); del(); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); }
      });

      function place() {
        const cell = cells[`${FLOORS[pos[0]]}|${pos[1]}`];
        const r = cell.getBoundingClientRect(), br = bld.getBoundingClientRect();
        bot.style.left = `${r.left - br.left + r.width / 2 - 15}px`;
        bot.style.top = `${r.top - br.top + r.height / 2 - 12}px`;
      }
      function load(i) {
        st = i; const S = STAGES[i];
        pos = [FLOORS.indexOf(S.from[0]), S.from[1]];
        Object.values(cells).forEach((c) => c.classList.remove("goal"));
        cells[`${S.to[0]}|${S.to[1]}`].classList.add("goal");
        mission.innerHTML = "";
        mission.append(document.createTextNode(`🎯 ${S.text}`), h("small", null, `스테이지 ${i + 1}/3 · 목표: ${S.to[0]} ${ROOMS[S.to[0]][S.to[1]]}`));
        program = []; drawProg(); place();
      }
      function add(k) { if (running || program.length >= MAX) return; ctx.sfx.tap(); program.push(k); drawProg(); }
      function drawProg(runIdx = -1) {
        prog.innerHTML = "";
        if (!program.length) { prog.appendChild(h("span", "empty", `명령을 넣어 주세요 (최대 ${MAX}개)`)); return; }
        program.forEach((k, i) => prog.appendChild(h("span", "slot" + (i === runIdx ? " run" : ""), ICON[k])));
      }
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      async function run() {
        if (running || !program.length || !ctx.running) return;
        running = true; pad.querySelectorAll("button").forEach((b) => (b.disabled = true));
        const S = STAGES[st];
        const start = [FLOORS.indexOf(S.from[0]), S.from[1]];
        pos = start.slice(); place(); await wait(200);
        let ok = true;
        for (let i = 0; i < program.length && ctx.running; i++) {
          drawProg(i);
          const k = program[i], f = FLOORS[pos[0]];
          let np = pos.slice(), why = "";
          if (k === "L") np[1]--; if (k === "R") np[1]++;
          if (k === "U") { if (STAIR[f] === pos[1] && pos[0] < FLOORS.length - 1) np[0]++; else why = "여기엔 위로 가는 계단이 없어요"; }
          if (k === "D") { const below = FLOORS[pos[0] - 1]; if (below && STAIR[below] === pos[1]) np[0]--; else why = "여기엔 아래로 가는 계단이 없어요"; }
          if (np[1] < 0 || np[1] > 3) why = "벽에 부딪혔어요";
          if (why) { bot.classList.remove("bonk"); void bot.offsetWidth; bot.classList.add("bonk"); ctx.sfx.bad(); ctx.toast(`🤖 ${i + 1}번째 명령: ${why}`, "bad"); ok = false; break; }
          pos = np; place(); ctx.sfx.beep(380 + i * 25, 0.06, "square", 0.05);
          const name = ROOMS[FLOORS[pos[0]]][pos[1]];
          if (k === "U" || k === "D") ctx.toast(`${FLOORS[pos[0]]} 도착`, "");
          await wait(330);
          void name;
        }
        const goal = pos[0] === FLOORS.indexOf(S.to[0]) && pos[1] === S.to[1];
        if (ok && goal) {
          ctx.sfx.good(); ctx.setScore(st + 1);
          ctx.toast(`✔ ${S.to[0]} ${ROOMS[S.to[0]][S.to[1]]} 도착!`, "good");
          await wait(900);
          if (st + 1 >= STAGES.length) { ctx.win("로봇이 B1부터 6층 C.I Lab까지 무사히 도착했어요!"); return; }
          load(st + 1);
        } else if (ok) {
          ctx.sfx.bad(); ctx.toast("목표 칸에 못 갔어요. 프로그램을 고쳐 봐요!", "bad");
          await wait(700); pos = start; place();
        } else { await wait(700); pos = start; place(); }
        drawProg(); running = false; pad.querySelectorAll("button").forEach((b) => (b.disabled = false));
      }
      const ro = new ResizeObserver(() => { layoutStairs(); if (pos) place(); }); ro.observe(bld);
      requestAnimationFrame(() => { layoutStairs(); load(0); });
    },
    learned() {
      return [["2F", "기계공학부 · 로봇자동화공학부 사무실, 부트캠프사업단"], ["3F", "생명화학공학과 · 바이오융합공학과 사무실"], ["4F~5F", "전산실습실 · 실험실습실"], ["6F", "C.I Lab (취미동아리)"], ["B1~1F", "실험실습실"]];
    },
  });
})();
