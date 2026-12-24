/* 5호관 · 메이커 조립 공방
   B1 스마트융합제작 실습실에서 설계도를 보고 부품을 끼워 완성품을 만들고,
   완성품을 주문한 5호관 각 층(1F 튜터링 카페 · PD Lab Star, 2F 실험실습실, 3F DM Lab)으로 올려 보내요.
   외울 것 없이 설계도의 점선 모양만 보고 맞추면 돼요. 그림은 모두 코드로 직접 그렸어요. */
(function () {
  const TIME = 120;
  const PEN = 3; // 틀리면 -3초

  // 부품 그림 (100 x 100 상자 안에 그려요)
  const PART = {
    wheel: { name: "바퀴", svg: `<g class="pt-wheel"><circle cx="50" cy="50" r="46" fill="#2b2f36"/><circle cx="50" cy="50" r="46" fill="none" stroke="#454b57" stroke-width="6" stroke-dasharray="7 5"/><circle cx="50" cy="50" r="27" fill="url(#mkMetal)" stroke="#8b93a3" stroke-width="2"/><path d="M50 26v48M26 50h48M33 33l34 34M67 33L33 67" stroke="#9aa3b2" stroke-width="4"/><circle cx="50" cy="50" r="8" fill="#ffb02e" stroke="#c77d0a" stroke-width="2"/></g>` },
    car: { name: "로봇카 몸체", svg: `<rect x="4" y="26" width="92" height="50" rx="12" fill="url(#mkOrange)" stroke="#b8501c" stroke-width="3"/><rect x="14" y="34" width="34" height="16" rx="4" fill="#ffe1c9"/><rect x="54" y="34" width="32" height="16" rx="4" fill="#ffe1c9"/><path d="M10 62h80" stroke="#b8501c" stroke-width="3" stroke-dasharray="6 4"/><circle cx="12" cy="70" r="2.5" fill="#7a3510"/><circle cx="88" cy="70" r="2.5" fill="#7a3510"/>` },
    sonar: { name: "초음파 센서", svg: `<rect x="6" y="32" width="88" height="36" rx="6" fill="#2f7fd6" stroke="#1b4f8a" stroke-width="3"/><circle cx="30" cy="50" r="17" fill="url(#mkMetal)" stroke="#6b7385" stroke-width="2"/><circle cx="70" cy="50" r="17" fill="url(#mkMetal)" stroke="#6b7385" stroke-width="2"/><circle cx="30" cy="50" r="8" fill="#2b2f36"/><circle cx="70" cy="50" r="8" fill="#2b2f36"/><path d="M44 70v12M56 70v12" stroke="#f0c040" stroke-width="3"/>` },
    battery: { name: "배터리", svg: `<rect x="38" y="6" width="24" height="10" rx="3" fill="#8b93a3"/><rect x="20" y="14" width="60" height="80" rx="9" fill="url(#mkGreen)" stroke="#147a4f" stroke-width="3"/><rect x="20" y="66" width="60" height="16" fill="#ffffff55"/><path d="M54 28L40 54h12l-6 20 18-30H52z" fill="#fff59a" stroke="#c7a40a" stroke-width="2" class="pt-bolt"/>` },
    prop: { name: "프로펠러", svg: `<g class="pt-prop"><ellipse cx="50" cy="50" rx="47" ry="9" fill="#c9d3e3" stroke="#5f6b7a" stroke-width="2.5"/><ellipse cx="50" cy="50" rx="9" ry="30" fill="#e5ebf3" stroke="#5f6b7a" stroke-width="2" opacity=".85"/></g><circle cx="50" cy="50" r="9" fill="#e0525b" stroke="#8f2a31" stroke-width="2.5"/>` },
    camera: { name: "카메라", svg: `<rect x="34" y="18" width="20" height="12" rx="3" fill="#454b57"/><rect x="8" y="26" width="84" height="56" rx="10" fill="#353b47" stroke="#1d2433" stroke-width="3"/><circle cx="50" cy="54" r="21" fill="#1d2433" stroke="#8b93a3" stroke-width="4"/><circle cx="50" cy="54" r="12" fill="url(#mkGlass)"/><circle cx="44" cy="48" r="4" fill="#fff" opacity=".8"/><circle cx="80" cy="36" r="4" fill="#e0525b" class="pt-rec"/>` },
    led: { name: "LED 조명", svg: `<circle cx="50" cy="40" r="30" fill="#fff6b3" stroke="#e0a526" stroke-width="3" class="pt-bulb"/><path d="M40 52l10-14 10 14" fill="none" stroke="#e0a526" stroke-width="3"/><rect x="34" y="68" width="32" height="24" rx="4" fill="url(#mkMetal)" stroke="#6b7385" stroke-width="2"/><path d="M34 76h32M34 84h32" stroke="#6b7385" stroke-width="2"/>` },
    screen: { name: "디스플레이", svg: `<rect x="6" y="16" width="88" height="66" rx="10" fill="#2b2f36" stroke="#1d2433" stroke-width="3"/><rect x="14" y="24" width="72" height="50" rx="5" fill="#33d6c8" class="pt-face"/><circle cx="36" cy="44" r="6" fill="#1d2433"/><circle cx="64" cy="44" r="6" fill="#1d2433"/><path d="M38 58q12 9 24 0" fill="none" stroke="#1d2433" stroke-width="4" stroke-linecap="round"/><rect x="42" y="82" width="16" height="10" fill="#454b57"/>` },
    tray: { name: "서빙 쟁반", svg: `<rect x="22" y="26" width="16" height="22" rx="3" fill="#fff" stroke="#8b93a3" stroke-width="2"/><path d="M24 30h12" stroke="#a0522d" stroke-width="5"/><rect x="58" y="22" width="18" height="26" rx="4" fill="#ffe1c9" stroke="#8b93a3" stroke-width="2"/><ellipse cx="50" cy="56" rx="47" ry="10" fill="url(#mkMetal)" stroke="#5f6b7a" stroke-width="3"/><path d="M50 66v26" stroke="#8b93a3" stroke-width="6"/>` },
    tall: { name: "서빙 로봇 몸체", svg: `<rect x="22" y="4" width="56" height="90" rx="20" fill="url(#mkWhite)" stroke="#5b8fb8" stroke-width="3"/><path d="M22 60h56" stroke="#5b8fb8" stroke-width="3"/><circle cx="50" cy="76" r="6" fill="#5b8fb8"/><rect x="30" y="64" width="8" height="4" rx="2" fill="#ffb02e"/>` },
    pot: { name: "화분", svg: `<path d="M50 44C44 24 26 18 14 22c4 14 18 22 36 22zM50 44c6-22 24-30 38-24-4 16-20 24-38 24z" fill="#4fb06a" stroke="#2c7a45" stroke-width="2.5"/><path d="M50 46V30" stroke="#2c7a45" stroke-width="3"/><path d="M14 46h72l-10 48H24z" fill="url(#mkClay)" stroke="#9a4a26" stroke-width="3"/><rect x="10" y="42" width="80" height="12" rx="4" fill="#d9774a" stroke="#9a4a26" stroke-width="3"/>` },
    probe: { name: "습도 센서", svg: `<rect x="22" y="6" width="56" height="30" rx="6" fill="#d14d8a" stroke="#8a2a58" stroke-width="3"/><circle cx="36" cy="21" r="5" fill="#fff"/><rect x="50" y="15" width="20" height="12" rx="2" fill="#2b2f36"/><path d="M34 36v52l6 6 6-6V36M54 36v52l6 6 6-6V36" fill="url(#mkGold)" stroke="#a87a12" stroke-width="2.5"/>` },
    board: { name: "제어 보드", svg: `<rect x="6" y="14" width="88" height="72" rx="6" fill="#2f9e5b" stroke="#1d6b3c" stroke-width="3"/><rect x="34" y="34" width="32" height="32" rx="3" fill="#1d2433"/><path d="M38 34v-6M46 34v-6M54 34v-6M62 34v-6M38 66v6M46 66v6M54 66v6M62 66v6" stroke="#d9dde5" stroke-width="2.5"/><path d="M12 24h16v18M88 76H72V56" fill="none" stroke="#f0c040" stroke-width="2.5"/><circle cx="14" cy="78" r="5" fill="#f0c040"/><circle cx="86" cy="22" r="4" fill="#ff5b5b" class="pt-rec"/>` },
    frame: { name: "드론 프레임", svg: `<path d="M15 15L85 85M85 15L15 85" stroke="#454b57" stroke-width="12" stroke-linecap="round"/><path d="M15 15L85 85M85 15L15 85" stroke="#8b93a3" stroke-width="4" stroke-linecap="round"/><rect x="33" y="33" width="34" height="34" rx="9" fill="url(#mkBlue)" stroke="#1b4f8a" stroke-width="3"/><circle cx="15" cy="15" r="8" fill="#2b2f36"/><circle cx="85" cy="15" r="8" fill="#2b2f36"/><circle cx="15" cy="85" r="8" fill="#2b2f36"/><circle cx="85" cy="85" r="8" fill="#2b2f36"/>` },
    stand: { name: "받침대", svg: `<path d="M8 92l12-34h60l12 34z" fill="url(#mkPurple)" stroke="#4b2f86" stroke-width="3"/><rect x="38" y="20" width="24" height="40" rx="5" fill="#6d4bb8" stroke="#4b2f86" stroke-width="3"/><circle cx="50" cy="20" r="13" fill="url(#mkMetal)" stroke="#6b7385" stroke-width="3"/>` },
    arm: { name: "로봇 팔", svg: `<path d="M18 86L42 42L80 26" fill="none" stroke="#ffb02e" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 86L42 42L80 26" fill="none" stroke="#c77d0a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 8"/><circle cx="18" cy="86" r="10" fill="url(#mkMetal)" stroke="#6b7385" stroke-width="3"/><circle cx="42" cy="42" r="9" fill="url(#mkMetal)" stroke="#6b7385" stroke-width="3"/><path d="M80 26l14-10M80 26l14 6" stroke="#454b57" stroke-width="5" stroke-linecap="round" class="pt-grip"/>` },
  };

  // 설계도 (viewBox 320 x 220). s = 부품 상자 크기, 같은 부품이 여러 개면 자리도 여러 개
  const BUILDS = [
    { floor: "B1", place: "스마트융합제작 실습실", item: "탐사 로봇카", emoji: "🚗", note: "메이커 공간에서 첫 시제품!",
      slots: [["car", 160, 112, 150], ["wheel", 108, 160, 58], ["wheel", 212, 160, 58], ["sonar", 262, 104, 52], ["battery", 160, 74, 46]], decoy: ["prop", "camera"],
      lines: "M240 112h24M160 50v-14h70" },
    { floor: "1F", place: "튜터링 카페", item: "서빙 로봇", emoji: "☕", note: "튜터링 카페에 음료를 날라 줘요",
      slots: [["tall", 160, 122, 150], ["screen", 160, 82, 54], ["tray", 160, 138, 96], ["wheel", 132, 200, 34], ["wheel", 188, 200, 34]], decoy: ["prop", "probe"],
      lines: "M232 82h40M232 138h40" },
    { floor: "1F", place: "PD Lab Star", item: "스마트 화분 시제품", emoji: "🪴", note: "PD Lab Star에서 시제품 발표!",
      slots: [["pot", 140, 150, 112], ["led", 140, 42, 52], ["probe", 196, 150, 56], ["board", 262, 92, 66]], decoy: ["wheel", "camera"],
      lines: "M229 92h-20v-50h-43M262 125v25h-48" },
    { floor: "2F", place: "실험실습실 (바이오미생물 · 단백질분석)", item: "시료 운반 드론", emoji: "🧬", note: "실험실 시료를 조심조심 옮겨요",
      slots: [["frame", 160, 112, 150], ["prop", 107, 60, 62], ["prop", 213, 60, 62], ["prop", 107, 164, 62], ["prop", 213, 164, 62], ["battery", 160, 112, 38], ["camera", 160, 200, 40]], decoy: ["wheel", "tray"],
      lines: "" },
    { floor: "3F", place: "DM Lab", item: "전시 촬영 로봇", emoji: "🎨", note: "DM Lab 작품 전시를 찍어 줘요",
      slots: [["stand", 112, 176, 84], ["arm", 152, 112, 112], ["camera", 222, 76, 54], ["screen", 62, 74, 66]], decoy: ["battery", "wheel"],
      lines: "M95 74h20v60" },
  ];
  const FLOORS = ["3F", "2F", "1F", "B1"];
  let made = 0;

  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="mkMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".5" stop-color="#b9c1ce"/><stop offset="1" stop-color="#e3e8ef"/></linearGradient>
    <linearGradient id="mkOrange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb27a"/><stop offset="1" stop-color="#f0742e"/></linearGradient>
    <linearGradient id="mkGreen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3ccf8e"/><stop offset="1" stop-color="#1f9a62"/></linearGradient>
    <linearGradient id="mkWhite" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e4f0"/></linearGradient>
    <linearGradient id="mkClay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e98a5c"/><stop offset="1" stop-color="#b95a32"/></linearGradient>
    <linearGradient id="mkGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d9a520"/></linearGradient>
    <linearGradient id="mkBlue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb0f0"/><stop offset="1" stop-color="#2f6fb8"/></linearGradient>
    <linearGradient id="mkPurple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9d7ae0"/><stop offset="1" stop-color="#6d4bb8"/></linearGradient>
    <radialGradient id="mkGlass" cx=".35" cy=".35"><stop offset="0" stop-color="#9fd8ff"/><stop offset="1" stop-color="#1b4f8a"/></radialGradient>
  </defs></svg>`;
  const at = (x, y, s) => `translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})`;
  const icon = (p) => `<svg viewBox="0 0 100 100" aria-hidden="true">${PART[p].svg}</svg>`;

  MG.setup({
    id: "5", name: "메이커 조립 공방", time: TIME, scoreLabel: "완성",
    how: ["설계도의 하얀 점선 모양을 보고 맞는 부품을 끼워요", "부품을 누른 다음 설계도 자리를 눌러요. 끌어다 놓아도 돼요!", "설계도에 없는 부품도 섞여 있어요. 틀리면 시간 -3초", "완성품은 주문한 5호관 층으로 배달돼요. 5개 완성하면 클리어!"],
    learnHint: "B1 스마트융합제작 실습실에서 만든 완성품을 1층 튜터링 카페 · PD Lab Star, 2층 실험실습실, 3층 DM Lab으로 올려 보내요.",
    onTimeUp(ctx) { ctx.lose(`시간이 다 됐어요! ${made}/${BUILDS.length}개 완성.\n설계도 점선 모양을 먼저 훑어보면 더 빨라요.`); },
    start(ctx) {
      const { area, h } = ctx;
      made = 0;
      let bi = 0, sel = null, busy = false, slots = [], filled = [], counts = {};
      const wrap = h("div", "mk-wrap");
      wrap.insertAdjacentHTML("beforeend", DEFS);
      // 주문서 + 5호관 층 표시
      const top = h("div", "mk-top");
      const order = h("div", "mk-order");
      const bld = h("div", "mk-bld"); const fEls = {};
      FLOORS.forEach((f) => { const s = h("span", null, f); fEls[f] = s; bld.appendChild(s); });
      top.append(order, bld);
      // 설계도
      const bp = h("div", "mk-bp");
      bp.innerHTML = `<svg class="mk-svg" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid meet"></svg><div class="mk-plate"></div><div class="mk-stamp" hidden></div>`;
      const svg = bp.querySelector("svg"), stamp = bp.querySelector(".mk-stamp"), plate = bp.querySelector(".mk-plate");
      // 부품 선반
      const shelf = h("div", "mk-shelf");
      const shelfTitle = h("p", "mk-shelf-t", "🧰 부품 선반 · B1 스마트융합제작 실습실");
      const tray = h("div", "mk-tray");
      shelf.append(shelfTitle, tray);
      wrap.append(top, bp, shelf); area.appendChild(wrap);
      const ghost = h("div", "mk-ghost"); ghost.hidden = true; document.body.appendChild(ghost);

      function load() {
        const b = BUILDS[bi];
        busy = false; sel = null;
        slots = b.slots.map(([p, x, y, s], i) => ({ p, x, y, s, i, done: false }));
        counts = {}; slots.forEach((s) => { counts[s.p] = (counts[s.p] || 0) + 1; });
        order.innerHTML = "";
        const tag = h("p", "mk-tag"); tag.append(h("b", null, `주문 ${bi + 1}/${BUILDS.length}`), document.createTextNode(` ${b.note}`));
        const to = h("p", "mk-to"); to.append(h("i", null, b.emoji), h("strong", null, b.item), h("span", null, `→ ${b.floor} ${b.place}`));
        order.append(tag, to);
        Object.entries(fEls).forEach(([f, el]) => { el.classList.toggle("to", f === b.floor); el.classList.toggle("here", f === "B1"); });
        // 설계도 그리기: 뒤쪽(큰 부품)부터, 작은 부품이 위에 오게
        const order2 = slots.slice().sort((a, c) => c.s - a.s);
        svg.innerHTML = `<g class="mk-dim">${b.lines ? `<path d="${b.lines}"/>` : ""}</g>
          ` +
          order2.map((s) => `<g class="mk-slot" data-i="${s.i}" data-p="${s.p}" transform="${at(s.x, s.y, s.s)}"><rect class="hit" x="0" y="0" width="100" height="100"/><g class="ghost">${PART[s.p].svg}</g><g class="real"></g></g>`).join("");
        // 화면을 꽉 채우도록 그림 둘레에 맞춰 viewBox 조정
        const m = 14, x0 = Math.min(...slots.map((q) => q.x - q.s / 2)) - m, y0 = Math.min(...slots.map((q) => q.y - q.s / 2)) - m;
        const x1 = Math.max(...slots.map((q) => q.x + q.s / 2)) + m, y1 = Math.max(...slots.map((q) => q.y + q.s / 2)) + m;
        svg.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
        plate.innerHTML = `<b>5호관 ${b.floor} 주문</b><span>No.${bi + 1} ${b.item}</span>`;
        svg.querySelectorAll(".mk-slot").forEach((g) => g.addEventListener("click", (e) => {
          const s = slotAt(e.clientX, e.clientY, sel);
          tapSlot(s ? s.i : +g.dataset.i);
        }));
        // 선반
        const parts = MG.shuffle([...Object.keys(counts), ...b.decoy]);
        tray.innerHTML = "";
        parts.forEach((p) => {
          const btn = h("button", "mk-part"); btn.type = "button"; btn.dataset.p = p;
          btn.innerHTML = `${icon(p)}<span>${PART[p].name}</span>`;
          if (counts[p] > 1) btn.appendChild(h("em", null, `×${counts[p]}`));
          bindPart(btn, p);
          tray.appendChild(btn);
        });
        bp.classList.remove("alive", "send"); stamp.hidden = true;
        bp.classList.remove("in"); void bp.offsetWidth; bp.classList.add("in");
      }

      function select(p) {
        sel = sel === p ? null : p;
        tray.querySelectorAll(".mk-part").forEach((b) => b.classList.toggle("sel", b.dataset.p === sel));
        bp.classList.toggle("picking", !!sel);
        if (sel) ctx.sfx.beep(660, 0.05, "triangle", 0.08);
      }
      // 누른 자리 아래 겹쳐 있는 자리 중에서 고르기: 먼저 끼운 작은 부품이 큰 부품 자리를 가려도
      // (예: 서빙 로봇 쟁반 · 화면을 먼저 끼운 뒤 몸체) 아직 비어 있는 자리, 그중 고른 부품과 맞는 자리를 우선해요.
      function slotAt(x, y, p) {
        const under = document.elementsFromPoint(x, y).map((el) => el.closest && el.closest(".mk-slot")).filter(Boolean);
        const open = [...new Set(under)].map((g) => slots[+g.dataset.i]).filter((q) => q && !q.done);
        return open.find((q) => q.p === p) || open[0] || null;
      }
      function tapSlot(i) {
        if (!ctx.running || busy) return;
        const s = slots[i];
        if (s.done) return;
        if (!sel) { ctx.toast("아래 선반에서 부품을 먼저 골라요 👇"); return; }
        tryPlace(sel, s);
      }
      function tryPlace(p, s) {
        const g = svg.querySelector(`.mk-slot[data-i="${s.i}"]`);
        if (s.p === p) {
          s.done = true; counts[p]--;
          g.classList.add("done");
          g.querySelector(".real").innerHTML = PART[p].svg;
          ctx.sfx.beep(520 + 80 * slots.filter((x) => x.done).length, 0.09, "square", 0.08);
          const btn = tray.querySelector(`.mk-part[data-p="${p}"]`);
          const em = btn.querySelector("em"); if (em) em.textContent = counts[p] > 0 ? `×${counts[p]}` : "✔";
          if (counts[p] <= 0) { btn.classList.add("used"); btn.disabled = true; if (sel === p) select(p); }
          if (slots.every((x) => x.done)) complete();
        } else {
          ctx.sfx.bad(); ctx.addTime(-PEN); ctx.shake(bp);
          const isDecoy = !(p in counts);
          ctx.toast(isDecoy ? `${PART[p].name}은(는) 이 설계도에 없는 부품이에요 (-${PEN}초)` : `모양이 안 맞아요! 점선 모양을 다시 봐요 (-${PEN}초)`, "bad");
          g.classList.remove("nope"); void g.getBoundingClientRect(); g.classList.add("nope");
        }
      }
      function complete() {
        busy = true; made++; ctx.setScore(made);
        const b = BUILDS[bi];
        bp.classList.add("alive");
        ctx.sfx.good();
        setTimeout(() => {
          stamp.hidden = false; stamp.innerHTML = `<b>완성!</b><span>🛗 ${b.floor} ${b.place}로 배달</span>`;
          bp.classList.add("send");
          fEls[b.floor].classList.add("got");
          ctx.toast(`${b.emoji} ${b.item} → 5호관 ${b.floor} ${b.place} 배달 완료!`, "good");
        }, 700);
        setTimeout(() => {
          if (!ctx.running) return;
          if (made >= BUILDS.length) { ctx.win(`B1 메이커 실습실에서 ${made}개 완성!\n3층 DM Lab까지 배달 끝 (남은 시간 ${Math.ceil(ctx.timeLeft)}초)`); return; }
          bi++; load();
        }, 2100);
      }

      // 끌어다 놓기 (짧게 누르면 고르기)
      function bindPart(btn, p) {
        let sx = 0, sy = 0, drag = false, id = null;
        btn.addEventListener("pointerdown", (e) => {
          if (!ctx.running || busy || btn.disabled) return;
          id = e.pointerId; sx = e.clientX; sy = e.clientY; drag = false;
          btn.setPointerCapture(id);
        });
        btn.addEventListener("pointermove", (e) => {
          if (id !== e.pointerId) return;
          if (!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) {
            drag = true; ghost.innerHTML = icon(p); ghost.hidden = false; if (sel !== p) select(p);
          }
          if (drag) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; }
        });
        const end = (e, cancel) => {
          if (id !== e.pointerId) return;
          id = null;
          if (drag) {
            ghost.hidden = true; drag = false;
            if (cancel) return;
            const s = slotAt(e.clientX, e.clientY, p);
            if (s && ctx.running && !busy) tryPlace(p, s);
          } else if (!cancel && ctx.running && !busy) select(p);
        };
        btn.addEventListener("pointerup", (e) => end(e, false));
        btn.addEventListener("pointercancel", (e) => end(e, true));
        btn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (ctx.running && !busy) select(p); } });
      }

      load();
      window.__mk = { slots: () => slots.filter((s) => !s.done).map((s) => ({ i: s.i, p: s.p })), get bi() { return bi; }, get busy() { return busy; } };
    },
    learned() {
      return [["B1", "스마트융합제작 실습실 (메이커 공간)"], ["1F", "튜터링 카페 · PD Lab Star · 실습실 (발효식품분석)"], ["2F", "실험실습실 (바이오미생물 · 단백질분석)"], ["3F", "DM Lab"]];
    },
  });
})();
