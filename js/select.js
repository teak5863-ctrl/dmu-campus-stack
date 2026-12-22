/* 호관 선택 화면: 캠퍼스 배치도를 SVG 도형으로 직접 그려요. */
(function () {
  const SVG = "http://www.w3.org/2000/svg";
  const buildings = window.DMU_BUILDINGS || [];
  const svg = document.getElementById("campus");
  const chips = document.getElementById("chips");
  const FLOOR_PX = 9; // 지상 1층당 건물 높이(px)

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const pts = (arr) => arr.map((p) => p.join(",")).join(" ");
  const shade = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
      Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)))
    );
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  };
  const isUnder = (label) => /^B/i.test(label);
  const aboveCount = (b) => b.floors.filter((f) => !isUnder(f.label)).length;
  const underCount = (b) => b.floors.filter((f) => isUnder(f.label)).length;

  /* ---------- 바닥: 캠퍼스 부지, 길, 운동장, 나무 ---------- */
  const defs = el("defs", {}, svg);
  const grad = el("linearGradient", { id: "lawn", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el("stop", { offset: "0", "stop-color": "#c7e6a9" }, grad);
  el("stop", { offset: "1", "stop-color": "#a8d48a" }, grad);

  const ground = el("g", {}, svg);
  const site = [[-15,10],[155,0],[160,185],[400,175],[670,160],[940,0],[975,5],[1080,150],[1150,300],[1075,350],[1050,405],[770,545],[280,532],[-10,420],[15,345],[70,282]];
  el("polygon", { points: pts(site.map(([x, y]) => [x, y + 10])), fill: "#7fae63" }, ground); // 두께감
  el("polygon", { points: pts(site), fill: "url(#lawn)", stroke: "#7fae63", "stroke-width": 4, "stroke-linejoin": "round" }, ground);

  // 길 (도형으로 단순화)
  const road = { fill: "none", stroke: "#f3ead7", "stroke-width": 22, "stroke-linecap": "round", "stroke-linejoin": "round" };
  el("polyline", { points: pts([[110,290],[400,282],[420,262],[600,160]]), ...road }, ground);
  el("polyline", { points: pts([[420,262],[555,505],[760,505],[1040,400]]), ...road }, ground);
  el("polyline", { points: pts([[560,320],[900,240],[1060,220]]), ...road }, ground);
  el("polyline", { points: pts([[115,500],[350,520]]), ...road }, ground);

  // 운동장
  el("rect", { x: 130, y: 292, width: 260, height: 130, rx: 8, fill: "#d98c5f" }, ground);
  el("rect", { x: 136, y: 297, width: 248, height: 120, rx: 60, fill: "none", stroke: "#ffffff66", "stroke-width": 1.5, "stroke-dasharray": "0" }, ground);
  el("rect", { x: 141, y: 301, width: 238, height: 112, rx: 56, fill: "none", stroke: "#ffffff44", "stroke-width": 1.2 }, ground);
  el("rect", { x: 146, y: 304, width: 228, height: 106, rx: 4, fill: "#5fae5a", stroke: "#fff", "stroke-width": 3 }, ground);
  for (let k = 0; k < 6; k++) el("rect", { x: 148 + k * 38, y: 306, width: 19, height: 102, fill: "#ffffff12" }, ground);
  el("rect", { x: 146, y: 336, width: 18, height: 42, fill: "none", stroke: "#fff", "stroke-width": 2 }, ground);
  el("rect", { x: 356, y: 336, width: 18, height: 42, fill: "none", stroke: "#fff", "stroke-width": 2 }, ground);
  el("line", { x1: 260, y1: 304, x2: 260, y2: 410, stroke: "#fff", "stroke-width": 3 }, ground);
  el("circle", { cx: 260, cy: 357, r: 18, fill: "none", stroke: "#fff", "stroke-width": 3 }, ground);
  const fl = el("text", { x: 260, y: 328, "text-anchor": "middle", class: "map-label field-label" }, ground);
  fl.textContent = "운동장";

  // 나무
  const trees = [[20,30],[120,20],[140,60],[30,320],[40,360],[110,480],[160,292],[600,300],[595,350],[600,400],[560,450],[620,470],[700,250],[760,233],[820,215],[905,75],[1060,230],[1090,270],[1110,300],[970,445],[760,520],[870,515],[930,480],[700,335],[640,410],[180,520],[230,525]];
  const treeG = el("g", {}, ground);
  trees.forEach(([x, y], i) => {
    const r = 11 + (i % 3) * 2, c = i % 2 ? "#5d9b48" : "#6aad52";
    el("ellipse", { cx: x + 4, cy: y + 10, rx: r, ry: 5, fill: "#0002" }, treeG);
    el("rect", { x: x - 2, y: y, width: 4, height: 9, rx: 1.5, fill: "#8a5a3b" }, treeG);
    el("circle", { cx: x, cy: y - 2, r, fill: shade(c, -0.15) }, treeG);
    el("circle", { cx: x - 3, cy: y - 5, r: r * 0.78, fill: c }, treeG);
    el("circle", { cx: x - 5, cy: y - 8, r: r * 0.35, fill: "#ffffff30" }, treeG);
  });

  // 출입구 표시 (학교 홈페이지 캠퍼스맵 기준 위치)
  const gates = [["정문", 1095, 318], ["남문", 815, 530], ["서문", 300, 528], ["후문", 408, 135]];
  const gateLayer = el("g", { "pointer-events": "none" });
  gates.forEach(([name, x, y], i) => {
    const gate = el("g", { transform: `translate(${x},${y})` }, gateLayer);
    el("rect", { x: -34, y: -15, width: 68, height: 30, rx: 15, fill: i === 0 ? "#ff7a45" : "#5a6478", stroke: "#fff", "stroke-width": 3 }, gate);
    el("text", { x: 0, y: 6, "text-anchor": "middle", class: "gate-label" }, gate).textContent = name;
  });

  /* ---------- 건물: 바닥 도형을 위로 밀어 올려 입체로 ---------- */
  const layer = el("g", {}, svg);
  const pinLayer = el("g", {}, svg);
  const nodes = {}, pins = {};

  const PG = window.DMU_PROGRESS;
  const drawable = buildings.filter((b) => b.map);
  // 앞쪽(아래쪽) 건물이 나중에 그려져야 자연스럽게 겹쳐요
  drawable.sort((a, b) => Math.max(...a.map.shape.map((p) => p[1])) - Math.max(...b.map.shape.map((p) => p[1])));

  // 건물마다 재료 · 창문 모양 (학교 홈페이지 건물 사진을 보고 특징만 따서 코드로 그렸어요)
  const LOOK = {
    1: { wall: "#b97a5e", brick: true, win: "grid", glass: "#9cc6e6", door: true, units: 2 },
    "1-lib": { wall: "#d9ccb4", win: "curtain", glass: "#86bfe3", units: 1 },
    2: { wall: "#b65a42", brick: true, win: "ribbon", glass: "#a9d0ea", band: "#efe5d8", units: 1 },
    3: { wall: "#f3eee6", win: "grid", glass: "#7fa8cc", stripe: "#e2794a", units: 2 },
    4: { wall: "#d3cdc1", win: "grid", glass: "#8db4d2", units: 1 },
    5: { wall: "#a9533c", brick: true, win: "grid", glass: "#4f7190", units: 1 },
    6: { wall: "#a3abb5", win: "curtain", glass: "#6fa6da", units: 2 },
    7: { wall: "#9e5d3f", brick: true, win: "grid", glass: "#8ccac2", units: 1 },
    8: { wall: "#6d6578", win: "ribbon", glass: "#c3b4e2", units: 1 },
    9: { wall: "#8d929c", win: "grid", glass: "#cdd2da", units: 0 },
  };
  const brick = el("pattern", { id: "brick", width: 8, height: 4, patternUnits: "userSpaceOnUse" }, defs);
  el("path", { d: "M0 0.5H8M0 2.5H8M2 0.5V2.5M6 2.5V4.5", stroke: "#00000022", "stroke-width": 0.7, fill: "none" }, brick);
  const roofTex = el("pattern", { id: "roofTex", width: 10, height: 10, patternUnits: "userSpaceOnUse" }, defs);
    el("path", { d: "M0 0.5H10M0.5 0V10", stroke: "#ffffff38", "stroke-width": 1 }, roofTex);
  const along = (p, q, t, up) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - up];
  const quad = (p, q, t0, t1, v0, v1) => `M${along(p, q, t0, v0)}L${along(p, q, t1, v0)}L${along(p, q, t1, v1)}L${along(p, q, t0, v1)}Z`;

  drawable.forEach((b) => {
    const n = Math.max(3, aboveCount(b));
    const h = n * FLOOR_PX + 6;
    const L = LOOK[b.id] || { wall: shade(b.color, 0.5), win: "grid", glass: "#a9cde6" };
    const base = b.map.shape;
    const top = base.map(([x, y]) => [x, y - h]);
    const isLocked = b.unlock && !PG.status(b).unlocked;
    const g = el("g", { class: "bldg" + (isLocked ? " locked-b" : "") + (b.hidden ? " hidden-b" : ""), tabindex: 0, role: "button", "aria-label": `${b.name} ${b.nickname}`, "data-id": b.id }, layer);

    el("polygon", { class: "shadow", points: pts(base.map(([x, y]) => [x + 10, y + 8])), fill: "#0003" }, g);
    const lift = el("g", { class: "lift" }, g);

    // 벽: 각 변마다, 뒤쪽 벽부터
    const walls = base.map((p, i) => {
      const q = base[(i + 1) % base.length];
      return { p, q, y: (p[1] + q[1]) / 2, dx: q[0] - p[0], len: Math.hypot(q[0] - p[0], q[1] - p[1]) };
    }).sort((a, c) => a.y - c.y);
    // 아래(보는 사람) 쪽을 향한 벽만 보여요: 벽 가운데 바로 아래 점이 건물 밖이면 앞벽
    const inside = (x, y) => { let c = false; for (let i = 0, j = base.length - 1; i < base.length; j = i++) { const [xi, yi] = base[i], [xj, yj] = base[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    walls.forEach((w) => { w.vis = !inside((w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2 + 3); w.side = inside((w.p[0] + w.q[0]) / 2 - 3, (w.p[1] + w.q[1]) / 2) ? 1 : -1; });
    const front = walls.filter((w) => w.vis && w.len > 30).sort((a, c) => c.len - a.len)[0];
    walls.forEach((w) => {
      const { p, q, len } = w;
      if (!w.vis) return;
      const dx = w.side; // 오른쪽을 향한 벽은 조금 더 어둡게
      const tone = dx >= 0 ? -0.22 : -0.08;
      const wallPts = pts([p, q, [q[0], q[1] - h], [p[0], p[1] - h]]);
      el("polygon", { points: wallPts, fill: shade(L.wall, tone), stroke: shade(L.wall, -0.45), "stroke-width": 1.2, "stroke-linejoin": "round" }, lift);
      if (L.brick) el("polygon", { points: wallPts, fill: "url(#brick)" }, lift);
      const glass = shade(L.glass, dx >= 0 ? -0.18 : 0);
      let d = "", d2 = "";
      if (L.win === "curtain") {
        d = quad(p, q, 0.03, 0.97, FLOOR_PX + 1, h - 4);
        const m = Math.max(2, Math.round(len / 12));
        for (let k = 1; k < m; k++) d2 += `M${along(p, q, 0.03 + 0.94 * k / m, FLOOR_PX + 1)}L${along(p, q, 0.03 + 0.94 * k / m, h - 4)}`;
        for (let k = 2; k < n; k++) d2 += `M${along(p, q, 0.03, k * FLOOR_PX + 3)}L${along(p, q, 0.97, k * FLOOR_PX + 3)}`;
      } else {
        for (let k = 0; k < n; k++) {
          const v0 = 3 + k * FLOOR_PX + 1.6, v1 = v0 + FLOOR_PX - 3.4;
          if (k === 0 && w === front && L.door) continue;
          if (L.stripe) d2 += quad(p, q, 0, 1, v0 - 1.4, v0 - 0.2);
          if (L.win === "ribbon") { if (L.band) d2 += quad(p, q, 0.02, 0.98, v1 + 0.3, v1 + 1.3); d += quad(p, q, 0.04, 0.96, v0, v1); continue; }
          const m = Math.max(1, Math.floor(len / 10));
          for (let j = 0; j < m; j++) d += quad(p, q, (j + 0.22) / m, (j + 0.78) / m, v0, v1);
        }
      }
      if (d) el("path", { d, fill: glass, stroke: shade(L.glass, -0.45), "stroke-width": 0.4 }, lift);
      if (d2) el("path", { d: d2, fill: L.stripe || L.band || "none", stroke: L.stripe || L.band ? "none" : "#ffffff66", "stroke-width": 0.8 }, lift);
      // 지붕 바로 아래 건물 색 띠 (어느 호관인지 한눈에)
      el("polygon", { points: pts([[p[0], p[1] - h], [q[0], q[1] - h], [q[0], q[1] - h + 3.5], [p[0], p[1] - h + 3.5]]), fill: shade(b.color, -0.1) }, lift);
      // 1층 바닥 띠
      el("polygon", { points: pts([p, q, [q[0], q[1] - 2.2], [p[0], p[1] - 2.2]]), fill: shade(L.wall, -0.5) }, lift);
    });
    // 정문 쪽 출입구: 유리문 + 차양
    if (front && front.len > 30) {
      const { p, q } = front, w = Math.min(0.24, 22 / front.len), t0 = 0.5 - w / 2, t1 = 0.5 + w / 2;
      el("path", { d: quad(p, q, t0, t1, 1.5, FLOOR_PX + 2.5), fill: "#3b5f80", stroke: "#1d2433", "stroke-width": 0.6 }, lift);
      el("path", { d: `M${along(p, q, 0.5, 1.5)}L${along(p, q, 0.5, FLOOR_PX + 2.5)}`, stroke: "#cfe6ff", "stroke-width": 0.6 }, lift);
      el("path", { d: quad(p, q, t0 - 0.03, t1 + 0.03, FLOOR_PX + 2.5, FLOOR_PX + 4.5), fill: shade(b.color, -0.15), stroke: shade(b.color, -0.5), "stroke-width": 0.6 }, lift);
    }
    // 옥상: 밝은 옥상 바닥 + 건물 고유 색 난간 + 실외기
    el("polygon", { points: pts(top), fill: shade(b.color, 0.3), stroke: shade(b.color, -0.35), "stroke-width": 2, "stroke-linejoin": "round" }, lift);
    const cx = top.reduce((s, p) => s + p[0], 0) / top.length;
    const cy = top.reduce((s, p) => s + p[1], 0) / top.length;
    const inner = top.map(([x, y]) => { const dx = x - cx, dy = y - cy, dl = Math.hypot(dx, dy) || 1; return [x - dx / dl * 7, y - dy / dl * 7]; });
    el("polygon", { points: pts(top), fill: "none", stroke: shade(b.color, -0.12), "stroke-width": 6, "stroke-linejoin": "round" }, lift);
    el("polygon", { points: pts(inner), fill: shade(b.color, 0.42), stroke: shade(b.color, -0.25), "stroke-width": 1 }, lift);
    el("polygon", { points: pts(inner), fill: "url(#roofTex)" }, lift);
    for (let u = 0; u < (L.units || 0); u++) {
      const ux = cx + (u ? 16 : -18), uy = cy + (u ? 4 : -3);
      el("polygon", { points: pts([[ux - 7, uy], [ux + 7, uy], [ux + 7, uy - 5], [ux - 7, uy - 5]]), fill: "#dfe4ea", stroke: "#8b93a3", "stroke-width": 0.8 }, lift);
      el("polygon", { points: pts([[ux - 7, uy], [ux + 7, uy], [ux + 7, uy + 2.5], [ux - 7, uy + 2.5]]), fill: "#9aa3b2" }, lift);
    }

    // 번호 핀: 건물 위 따로 겹 (다른 건물에 가려지지 않게)
    const [lx, ly] = b.map.label;
    const pw = el("g", { class: "pin-wrap" + (isLocked ? " locked-b" : ""), "data-id": b.id }, pinLayer);
    const pin = el("g", { class: "pin", transform: `translate(${lx},${ly - h - 4})` }, pw);
    el("circle", { r: 24, fill: b.color }, pin);
    const t = el("text", {}, pin); t.textContent = b.badge || b.id;
    if (isLocked) el("text", { x: 17, y: -17, class: "pin-sub" }, pin).textContent = "🔒";
    else if (PG.isCleared(b.id)) el("text", { x: 17, y: -17, class: "pin-sub" }, pin).textContent = "✅";
    if (b.badge) el("text", { x: 17, y: -17, class: "pin-sub" }, pin).textContent = "📖";
    const nm = el("text", { y: 42, class: "pin-name" }, pin); nm.textContent = b.name;
    pw.addEventListener("click", () => select(b.id));
    pins[b.id] = pw;

    g.addEventListener("click", () => select(b.id));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(b.id); } });
    nodes[b.id] = g;
  });

  svg.insertBefore(gateLayer, layer.nextSibling); // 출입구는 건물 위에

  /* ---------- 번호 칩 ---------- */
  buildings.forEach((b) => {
    const c = document.createElement("button");
    c.type = "button";
    const st = PG.status(b);
    c.className = "chip" + (b.unlock && !st.unlocked ? " locked" : "");
    c.dataset.id = b.id;
    c.innerHTML = `<span class="dot" style="background:${b.color}"></span>`;
    c.append(b.name + (b.unlock ? (st.unlocked ? " ⭐" : " 🔒") : PG.isCleared(b.id) ? " ✓" : ""));
    c.addEventListener("click", () => select(b.id));
    chips.appendChild(c);
  });

  /* ---------- 선택 & 정보 패널 ---------- */
  const $ = (id) => document.getElementById(id);
  let current = null;

  function select(id) {
    const b = buildings.find((x) => String(x.id) === String(id));
    if (!b) return;
    current = b;

    svg.classList.add("has-selection");
    Object.values(nodes).forEach((n) => n.classList.toggle("selected", n.dataset.id === String(id)));
    if (nodes[id]) layer.appendChild(nodes[id]); // 선택한 건물을 맨 앞으로
    Object.values(pins).forEach((n) => n.classList.toggle("selected", n.dataset.id === String(id)));
    if (pins[id]) pinLayer.appendChild(pins[id]);
    document.querySelectorAll(".chip").forEach((c) => {
      const on = c.dataset.id === String(id);
      c.classList.toggle("selected", on);
      c.style.background = on ? b.color : "";
    });

    $("panelEmpty").hidden = true;
    const body = $("panelBody");
    body.hidden = false;
    body.style.animation = "none"; void body.offsetWidth; body.style.animation = "";

    $("pBadge").textContent = b.badge || b.id;
    $("pBadge").style.background = b.color;
    $("pName").textContent = b.name;
    $("pNick").textContent = b.nickname;
    $("pSummary").textContent = b.summary;
    $("pNote").hidden = !b.tentative;
    $("pNote").textContent = b.game === "endless" ? "📝 9호관 층 이름은 아직 임시예요" : "📝 아직 사진으로 확인하지 못한 임시 정보예요";
    $("pTip").hidden = !b.tip;
    $("pTip").textContent = b.tip ? `💡 ${b.tip}` : "";
    $("pUnknown").hidden = !(b.unknownFloor && b.unknownFloor.length);
    $("pUnknown").textContent = b.unknownFloor ? `🔍 ${b.unknownFloor.join(", ")}: 몇 층인지 확인 중이에요` : "";
    const up = aboveCount(b), down = underCount(b);
    const st = PG.status(b);
    $("pFloors").textContent = b.game === "endless" ? "∞ 무한" : (down ? `지하 ${down} · ` : "") + `지상 ${up}층` + (PG.isCleared(b.id) ? " · ✓ 클리어" : "");
    $("pTags").innerHTML = "";
    b.tags.forEach((t) => { const li = document.createElement("li"); li.textContent = t; $("pTags").appendChild(li); });

    // 미니 타워 미리보기 (B층은 땅 아래로)
    const tower = $("pTower");
    tower.innerHTML = "";
    const unders = b.floors.filter((f) => isUnder(f.label)).reverse(); // 가장 깊은 층부터
    const ups = b.floors.filter((f) => !isUnder(f.label));
    let delay = 0;
    const addFloor = (f, under) => {
      const d = document.createElement("div");
      d.className = "fl" + (under ? " under" : "");
      d.style.width = `${46 + ((f.label.charCodeAt(0) + f.label.length * 7) % 5) * 4}%`;
      d.style.background = under ? shade(b.color, -0.3) : b.color;
      d.style.animationDelay = `${delay}ms`;
      delay += 70;
      d.title = f.label;
      tower.appendChild(d);
    };
    unders.forEach((f) => addFloor(f, true));
    const gr = document.createElement("div"); gr.className = "ground"; tower.appendChild(gr);
    ups.forEach((f) => addFloor(f, false));

    const go = $("goBtn");
    go.disabled = !b.game || !st.unlocked;
    if (!st.unlocked) {
      const left = st.requires.filter((id) => !PG.isCleared(id)).map((id) => `${id}호관`);
      $("goLabel").textContent = `잠겨 있어요 · ${st.done}/${st.need} 클리어`;
      $("pUnknown").hidden = false;
      $("pUnknown").textContent = `🔒 남은 곳: ${left.join(", ")}`;
    } else if (b.game === "endless") {
      $("goLabel").textContent = `${b.name} 무한 쌓기`;
    } else {
      const what = b.gameName ? `🎮 ${b.gameName}` : `${b.name} 쌓기`;
      $("goLabel").textContent = PG.isCleared(b.id) ? `${what} 다시 하기` : `${what} 하러 가기`;
    }

    history.replaceState(null, "", `#${b.id}`);
    if (window.innerWidth < 900) $("panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  $("goBtn").addEventListener("click", () => {
    if (!current) return;
    if (!current.game || !PG.status(current).unlocked) return;
    // 미니게임 파일 주소가 적혀 있으면 그쪽으로, 아니면 공통 쌓기 게임으로
    location.href = /\.html$/.test(current.game) ? current.game : `game.html#${encodeURIComponent(current.id)}`;
  });

  // 주소 끝에 #3 처럼 번호가 있으면 바로 선택
  // (hash)
  const fromHash = decodeURIComponent(location.hash.slice(1));
  if (fromHash) select(fromHash);
})();

/* 진행도 한 줄 표시 */
(function () {
  const nine = (window.DMU_BUILDINGS || []).find((b) => b.unlock);
  if (!nine) return;
  const st = window.DMU_PROGRESS.status(nine);
  document.getElementById("progLine").textContent = st.unlocked
    ? "⭐ 9호관이 열렸어요! 무한 쌓기로 학과 순위에 도전해 보세요"
    : `🏁 ${st.done}/${st.need}호관 클리어 · 다 깨면 9호관 해방`;
})();

/* 온라인 이어하기 (js/config.js 에 Supabase 값이 있을 때만 보여요) */
(function () {
  const PG = window.DMU_PROGRESS;
  if (!PG.online()) return;
  const $ = (id) => document.getElementById(id);
  $("syncBox").hidden = false;
  $("saveNote").innerHTML = "💾 클리어 기록은 이 기기와 우리 게임의 온라인 저장 공간에 같이 저장돼요. 다른 기기에서는 위 <b>이어하기 코드</b>를 넣어 주세요.";
  const show = () => { const c = PG.code(false); $("syncCode").textContent = c || "첫 클리어 후 생겨요"; $("syncCode").classList.toggle("none", !c); };
  show();
  $("syncCopy").addEventListener("click", async () => {
    const c = PG.code(true); show();
    try { await navigator.clipboard.writeText(c); $("syncMsg").textContent = "코드를 복사했어요 📋"; }
    catch (e) { $("syncMsg").textContent = `코드: ${c}`; }
    PG.push();
  });
  $("syncForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (await PG.tryDevCode($("syncIn").value)) {
      $("syncMsg").textContent = "🛠 개발자 모드: 이 기기에서 1~8호관 클리어 처리! 9호관이 열렸어요";
      setTimeout(() => location.reload(), 900);
      return;
    }
    $("syncMsg").textContent = "불러오는 중…";
    const r = await PG.useCode($("syncIn").value);
    $("syncMsg").textContent = r.msg;
    if (r.ok) setTimeout(() => location.reload(), 900);
  });
  // 들어올 때마다 서버 기록과 맞추기 (새로 생긴 게 있으면 지도 다시 그리기)
  PG.push().then((changed) => { show(); if (changed) location.reload(); });
})();

/* 지도에서 바로 보는 9호관 순위표 */
(function () {
  const LB = window.DMU_LB;
  if (!LB) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const medal = (i) => (i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1);
  let me = null;
  try { me = JSON.parse(localStorage.getItem("dmu-me") || "null"); } catch (e) {}
  let tab = "players";
  async function render() {
    document.querySelectorAll(".lb-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const ol = $("lbBoard");
    ol.innerHTML = `<li class="empty">불러오는 중…</li>`;
    if (tab === "players") {
      const rows = await LB.players(50);
      ol.innerHTML = rows.length ? rows.map((r, i) => {
        const mine = r.me !== undefined ? r.me : me && r.nick === me.nick && r.dept === me.dept && r.year === me.year;
        return `<li${mine ? ' style="background:#fff6d6"' : ""}><span class="rk">${medal(i)}</span>
          <span class="who"><b>${esc(r.nick)}</b><small>${esc(r.dept)} · ${esc(r.year)}</small></span>
          <span class="val">${r.floors}층</span></li>`;
      }).join("") : `<li class="empty">아직 기록이 없어요. 9호관을 열고 첫 기록의 주인공이 되어 보세요!</li>`;
    } else {
      const rows = await LB.depts();
      ol.innerHTML = rows.length ? rows.map((r, i) => `<li${me && r.dept === me.dept ? ' style="background:#fff6d6"' : ""}><span class="rk">${medal(i)}</span>
          <span class="who"><b>${esc(r.dept)}</b><small>참가 ${r.players}명 · 최고 ${r.top}층</small></span>
          <span class="val">${r.floors}층<small>합계</small></span></li>`).join("") : `<li class="empty">아직 기록이 없어요.</li>`;
    }
    $("lbNotice").textContent = (tab === "depts" ? "학과 순위는 학과 사람들 최고 층수를 모두 더한 값이에요. " : "") +
      (!LB.isLocal() ? "🌐 학교 전체 순위예요." : window.DMU_ONLINE && window.DMU_ONLINE.enabled ? "서버에 연결하지 못해서 이 기기 기록만 보여요." : "지금은 이 기기에 남긴 기록만 보여요.");
  }
  const close = () => { $("lbView").hidden = true; };
  $("lbOpen").addEventListener("click", () => { $("lbView").hidden = false; render(); });
  $("lbClose").addEventListener("click", close);
  $("lbView").addEventListener("click", (e) => { if (e.target === $("lbView")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.querySelectorAll(".lb-tabs button").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; render(); }));
})();
