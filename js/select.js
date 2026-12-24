/* 호관 선택 화면: 캠퍼스 배치도를 SVG 도형으로 직접 그려요. */
(function () {
  const SVG = "http://www.w3.org/2000/svg";
  const buildings = window.DMU_BUILDINGS || [];
  const svg = document.getElementById("campus");
  const chips = document.getElementById("chips");
  const FLOOR_PX = 9;
  // 메인 지도 그림: Google Gemini가 우리 바탕 그림(코드로 그린 지도)을 보고 다시 그린 일러스트예요 (2차: 신축교사 땅 추가).
  // null 로 바꾸면 예전처럼 코드로 그린 지도로 바로 돌아가요.
  const MAP_IMG = "img/campus-map.webp?v=2";
  // 그림 속 실제 건물 자리 (Gemini 2차 그림을 1376px 폭으로 줄였을 때 픽셀 좌표). 누르는 영역과 번호 핀 위치예요.
  const IMG_FIT = {
    7: { hit: [[291.0,90.9],[339.8,78.1],[376.6,198.1],[341.4,254.1],[304.6,156.5]], pin: [262, 165] },
    6: { hit: [[351.0,230.1],[647.0,230.1],[648.6,338.9],[355.0,348.5]], pin: [495.0, 342.1] },
    5: { hit: [[669.4,217.3],[808.6,215.7],[808.6,260.5],[735.0,278.1],[669.4,278.1]], pin: [819.0, 230.1] },
    3: { hit: [[744.6,284.5],[1055.0,188.5],[1080.6,216.5],[1079.0,288.5],[773.4,374.1],[747.0,336.5]], pin: [847.0, 360.5] },
    2: { hit: [[1072.6,138.9],[1191.0,116.5],[1215.0,132.5],[1287.0,252.5],[1280.6,320.5],[1247.0,328.5],[1199.0,220.5],[1095.0,230.1],[1072.6,220.5]], pin: [1135.0, 236.5] },
    4: { hit: [[671.0,296.5],[728.6,280.5],[784.6,468.5],[783.0,532.5],[735.0,552.5],[693.4,468.5]], pin: [807.0, 508.5] },
    1: { hit: [[1075.0,332.5],[1119.0,284.5],[1227.0,274.9],[1240.6,308.5],[1237.4,468.5],[1159.0,494.1],[1087.0,486.1],[1075.0,396.5]], pin: [1250, 466] },
    "1-lib": { hit: [[931.0,424.5],[1023.0,380.5],[1099.0,444.5],[1079.0,510.1],[959.0,554.9],[925.4,500.5]], pin: [911.0, 544.5] },
    8: { hit: [[576,466],[668,466],[692,470],[692,525],[665,548],[580,548]], pin: [622, 562] },
    9: { hit: [[88,545],[150,495],[195,495],[255,540],[258,640],[160,678],[90,650]], pin: [104, 500] },
  };
  // 번호 없이 이름만 보여 주는 이웃 건물 (게임 · 정보 없음)
  const IMG_EXTRA = [["DMMC", 308, 527], ["학생기숙사", 312, 690]];
  const fromImg = ([x, y]) => [(x - 45) * 1220 / 1295 - 40, (y - 40) * 670 / 711 - 80]; // 그림을 잘라 viewBox(-40 -80 1220 670)에 딱 맞춤 // 지상 1층당 건물 높이(px)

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

  if (MAP_IMG) {
    svg.classList.add("img-map");
    el("image", { href: MAP_IMG, x: -40, y: -80, width: 1220, height: 670, preserveAspectRatio: "none", class: "map-img" }, svg);
  }
  const ground = el("g", {}, svg);
  const site = [[-15,10],[155,0],[160,185],[400,175],[670,160],[940,0],[975,5],[1080,150],[1150,300],[1075,350],[1050,405],[770,545],[280,532],[-10,420],[15,345],[70,282]];
  el("polygon", { points: pts(site.map(([x, y]) => [x, y + 10])), fill: "#7fae63" }, ground); // 두께감
  el("polygon", { points: pts(site), fill: "url(#lawn)", stroke: "#7fae63", "stroke-width": 4, "stroke-linejoin": "round" }, ground);

  // 길 (도형으로 단순화)
  const road = { fill: "none", stroke: "#f3ead7", "stroke-width": 22, "stroke-linecap": "round", "stroke-linejoin": "round" };
  const roadEdge = { ...road, stroke: "#d9ccb0", "stroke-width": 27 };
  [[[110,290],[400,282],[420,262],[600,160]], [[420,262],[555,505],[760,505],[1040,400]], [[560,320],[900,240],[1060,220]], [[115,500],[350,520]]]
    .forEach((r) => el("polyline", { points: pts(r), ...roadEdge }, ground));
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


  /* ---------- 학교 홈페이지 캠퍼스맵 · 건물 사진을 보고 그린 바깥 풍경 ---------- */
  const H = (tag, a, parent = ground) => el(tag, a, parent);
  const pave = el("pattern", { id: "pave", width: 12, height: 12, patternUnits: "userSpaceOnUse", patternTransform: "rotate(-16)" }, defs);
  el("rect", { width: 12, height: 12, fill: "#ece6da" }, pave);
  el("path", { d: "M0 0.5H12M0.5 0V12M6 6.5H12", stroke: "#d4cbb9", "stroke-width": 1 }, pave);
  const wood = el("pattern", { id: "deck", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(-16)" }, defs);
  el("rect", { width: 6, height: 6, fill: "#c98d55" }, wood);
  el("path", { d: "M0 0.5H6", stroke: "#a86f3d", "stroke-width": 1 }, wood);

  // 잔디광장: 3호관 앞 넓은 돌길 광장 + 가운데 타원 잔디 + 네모 잔디밭
  const plazaG = H("g", { class: "plaza" });
  H("polygon", { points: pts([[562,336],[862,250],[888,332],[598,418]]), fill: "url(#pave)", stroke: "#cfc4ae", "stroke-width": 2, "stroke-linejoin": "round" }, plazaG);
  // 3호관 입구로 이어지는 진한 무늬 길
  H("polygon", { points: pts([[680,276],[716,266],[752,370],[716,380]]), fill: "#bfb4a0", opacity: 0.55 }, plazaG);
  [0.25, 0.5, 0.75].forEach((t) => {
    const x1 = 680 + (752 - 680) * t, y1 = 276 + (370 - 276) * t;
    H("polygon", { points: pts([[x1 - 2, y1 + 1], [x1 + 38, y1 - 10], [x1 + 41, y1 - 4], [x1 + 1, y1 + 7]]), fill: "#8f8576", opacity: 0.6 }, plazaG);
  });
  const lawnPatch = (cx, cy, w, hgt) => {
    const c = Math.cos(-0.286), sn = Math.sin(-0.286);
    const pt = (dx, dy) => [cx + dx * c - dy * sn, cy + dx * sn + dy * c];
    H("polygon", { points: pts([pt(-w / 2, -hgt / 2), pt(w / 2, -hgt / 2), pt(w / 2, hgt / 2), pt(-w / 2, hgt / 2)]), fill: "#8fcf6d", stroke: "#6fae55", "stroke-width": 2 }, plazaG);
    H("polygon", { points: pts([pt(-w / 2 + 3, -hgt / 2 + 3), pt(w / 2 - 3, -hgt / 2 + 3), pt(w / 2 - 3, -hgt / 2 + 6), pt(-w / 2 + 3, -hgt / 2 + 6)]), fill: "#ffffff25" }, plazaG);
  };
  lawnPatch(625, 352, 70, 34); lawnPatch(818, 296, 66, 34); lawnPatch(645, 392, 60, 22); lawnPatch(835, 336, 56, 22);
  H("ellipse", { cx: 728, cy: 326, rx: 58, ry: 25, transform: "rotate(-16 728 326)", fill: "#9ad97a", stroke: "#6fae55", "stroke-width": 3 }, plazaG);
  H("ellipse", { cx: 728, cy: 326, rx: 44, ry: 17, transform: "rotate(-16 728 326)", fill: "none", stroke: "#ffffff55", "stroke-width": 1.5, "stroke-dasharray": "4 4" }, plazaG);
  const pl = H("text", { x: 728, y: 331, "text-anchor": "middle", class: "map-label plaza-label", transform: "rotate(-16 728 326)" }, plazaG);
  pl.textContent = "잔디광장";
  // 네모 화분에 심은 나무 (광장 가장자리)
  const planterTree = (x, y, c = "#6aad52", r = 10) => {
    H("rect", { x: x - 8, y: y - 2, width: 16, height: 9, rx: 1.5, fill: "#5f6670", stroke: "#3f454d", "stroke-width": 1 });
    H("rect", { x: x - 1.5, y: y - 8, width: 3, height: 8, fill: "#8a5a3b" });
    H("circle", { cx: x, cy: y - 12, r, fill: shade(c, -0.15) });
    H("circle", { cx: x - 2, cy: y - 14, r: r * 0.75, fill: c });
  };
  [[585,340],[650,321],[770,286],[838,262],[612,412],[700,386],[790,358],[872,332]].forEach(([x, y]) => planterTree(x, y));
  // 동그랗게 다듬은 소나무
  const pine = (x, y) => {
    H("ellipse", { cx: x + 3, cy: y + 6, rx: 9, ry: 3.5, fill: "#0002" });
    [[0, 0, 8], [-5, -6, 6], [4, -7, 6], [0, -12, 5]].forEach(([dx, dy, r]) => H("circle", { cx: x + dx, cy: y + dy, r, fill: "#3f7d3a", stroke: "#2f5f2c", "stroke-width": 1 }));
  };
  [[683,300],[752,280],[668,390],[742,368]].forEach(([x, y]) => pine(x, y));

  // 4호관 앞 시계탑 + 낮은 생울타리
  H("polyline", { points: pts([[492,300],[552,490]]), fill: "none", stroke: "#4f8f3e", "stroke-width": 6, "stroke-linecap": "round" });
  const clock = H("g", { transform: "translate(560,372)" });
  H("ellipse", { cx: 3, cy: 2, rx: 6, ry: 2.5, fill: "#0003" }, clock);
  H("rect", { x: -2, y: -34, width: 4, height: 34, fill: "#6b7385" }, clock);
  H("circle", { cx: 0, cy: -38, r: 7, fill: "#fff", stroke: "#3f454d", "stroke-width": 2 }, clock);
  H("path", { d: "M0-38v-4M0-38l3 2", stroke: "#1d2433", "stroke-width": 1.4, fill: "none", "stroke-linecap": "round" }, clock);

  // 농구장 (운동장 왼쪽)
  const court = H("g", { transform: "translate(76,300)" });
  H("rect", { x: 0, y: 0, width: 48, height: 70, rx: 3, fill: "#d98c5f" }, court);
  H("rect", { x: 4, y: 4, width: 40, height: 62, fill: "#4f8fcf", stroke: "#fff", "stroke-width": 1.5 }, court);
  H("line", { x1: 4, y1: 35, x2: 44, y2: 35, stroke: "#fff", "stroke-width": 1.5 }, court);
  H("circle", { cx: 24, cy: 35, r: 6, fill: "none", stroke: "#fff", "stroke-width": 1.5 }, court);
  H("path", { d: "M12 4a12 12 0 0 0 24 0M12 66a12 12 0 0 1 24 0", fill: "none", stroke: "#fff", "stroke-width": 1.5 }, court);
  H("rect", { x: 20, y: 1, width: 8, height: 3, fill: "#ff7a45" }, court);
  H("rect", { x: 20, y: 66, width: 8, height: 3, fill: "#ff7a45" }, court);
  const cl = H("text", { x: 100, y: 384, "text-anchor": "middle", class: "map-label" });
  cl.textContent = "농구장";

  // 도서관 옆 나무 데크 쉼터 (철제 지붕, 흰 테이블, 좁은 연못, 큐브 의자)
  const deck = H("g", { transform: "translate(-34,14)" });
  H("polygon", { points: pts([[648,452],[712,434],[726,474],[662,492]]), fill: "url(#deck)", stroke: "#8a5a2b", "stroke-width": 2, "stroke-linejoin": "round" }, deck);
  H("polygon", { points: pts([[652,480],[716,462],[718,468],[654,486]]), fill: "#7cc4e8", stroke: "#4f8fb8", "stroke-width": 1 }, deck);
  [[668,452],[684,447],[700,443],[674,466],[690,461],[706,456]].forEach(([x, y]) => { H("circle", { cx: x, cy: y, r: 3.2, fill: "#fff", stroke: "#b9c1ce", "stroke-width": 0.8 }, deck); });
  H("polygon", { points: pts([[650,440],[714,422],[728,462],[664,480]]), fill: "#dfe6ee44", stroke: "#8b93a3", "stroke-width": 1.5 }, deck);
  [[650,440],[714,422],[728,462],[664,480]].forEach(([x, y]) => H("line", { x1: x, y1: y, x2: x, y2: y + 12, stroke: "#8b93a3", "stroke-width": 1.5 }, deck));
  [[640,500],[672,500],[734,482]].forEach(([x, y]) => { H("rect", { x: x - 4, y: y - 4, width: 8, height: 7, fill: "#c9ced6", stroke: "#8b93a3", "stroke-width": 0.8 }, deck); });

  // 1호관 앞 계단 + 화분 나무 (단풍 하나)
  [0, 1, 2].forEach((k) => H("polygon", { points: pts([[922 - k * 2, 440 + k * 3], [952 + k * 2, 432 + k * 3], [953 + k * 2, 434.5 + k * 3], [923 - k * 2, 442.5 + k * 3]]), fill: k % 2 ? "#d9d2c4" : "#ece6da", stroke: "#bfb4a0", "stroke-width": 0.6 }));
  planterTree(898, 462, "#e9894a", 10); planterTree(978, 444, "#6aad52", 10);

  // 나무
  const trees = [[20,30],[120,20],[140,60],[30,320],[40,360],[110,480],[160,292],[560,450],[700,250],[760,233],[820,215],[905,75],[1060,230],[1090,270],[1110,300],[970,445],[760,520],[870,515],[930,480],[180,520],[230,525]];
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
  const gates = MAP_IMG
    ? [["정문", 1138, 228], ["남문", 885, 441], ["서문", 400, 448], ["후문", 515, 84]]
    : [["정문", 1095, 318], ["남문", 815, 530], ["서문", 300, 528], ["후문", 408, 135]];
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


  // 건물이 뭐 하는 곳인지 글 없이 알 수 있게, 옥상(또는 옆)에 올리는 테마 그림. 전부 코드로 직접 그렸어요.
  const K = 'stroke="#1d2433" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const ICON = {
    doc: `<rect x="-20" y="-26" width="36" height="46" rx="3" fill="#fff" ${K}/><path d="M-13-14h22M-13-5h22M-13 4h14" ${K} fill="none"/><circle cx="14" cy="14" r="12" fill="#e0525b" ${K}/><path d="M8 14l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    books: `<rect x="-26" y="8" width="52" height="13" rx="3" fill="#e0525b" ${K}/><rect x="-22" y="-6" width="46" height="14" rx="3" fill="#2f7fe0" ${K}/><rect x="-25" y="-20" width="48" height="14" rx="3" fill="#ffb02e" ${K}/><path d="M-18 14h34M-14 1h30M-17-13h32" stroke="#ffffffaa" stroke-width="2.5"/>`,
    openbook: `<path d="M0-12C-10-20-22-20-28-16v32c6-4 18-4 28 4 10-8 22-8 28-4v-32c-6-4-18-4-28 4z" fill="#fff" ${K}/><path d="M0-12v32" ${K}/><path d="M-22-6c5-2 11-2 16 1M-22 2c5-2 11-2 16 1M6-5c5-3 11-3 16-1M6 3c5-3 11-3 16-1" stroke="#8b93a3" stroke-width="2" fill="none"/>`,
    chart: `<rect x="-26" y="-24" width="52" height="48" rx="6" fill="#fff" ${K}/><rect x="-18" y="4" width="8" height="12" fill="#23a26d" ${K}/><rect x="-5" y="-4" width="8" height="20" fill="#23a26d" ${K}/><rect x="8" y="-12" width="8" height="28" fill="#23a26d" ${K}/><path d="M-18-6L-4-14 4-10 18-20" stroke="#e0525b" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M12-21h7v7" stroke="#e0525b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    cocktail: `<path d="M-22-20h44L0 4z" fill="#ff8fb1" ${K}/><path d="M0 4v18M-12 22h24" ${K}/><circle cx="12" cy="-24" r="6" fill="#4fb06a" ${K}/><path d="M-16-14h32" stroke="#ffffffaa" stroke-width="3"/>`,
    monitor: `<rect x="-28" y="-24" width="56" height="38" rx="5" fill="#2b2f36" ${K}/><rect x="-22" y="-18" width="44" height="26" rx="2" fill="#33d6c8"/><path d="M-10-10l-6 5 6 5M10-10l6 5-6 5M3-13l-6 16" stroke="#1d2433" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-8 14l-4 10h24l-4-10" fill="#8b93a3" ${K}/>`,
    bolt: `<path d="M6-28L-18 4h14l-6 24 26-34H2l6-22z" fill="#ffd43b" ${K}/>`,
    robot: `<path d="M0-30v8" ${K}/><circle cx="0" cy="-31" r="4" fill="#e0525b" ${K}/><rect x="-22" y="-22" width="44" height="34" rx="8" fill="#dfe6ee" ${K}/><circle cx="-9" cy="-6" r="5" fill="#33d6c8" ${K}/><circle cx="9" cy="-6" r="5" fill="#33d6c8" ${K}/><path d="M-8 5h16" ${K}/><rect x="-26" y="-12" width="4" height="12" rx="2" fill="#8b93a3" ${K}/><rect x="22" y="-12" width="4" height="12" rx="2" fill="#8b93a3" ${K}/><rect x="-14" y="12" width="28" height="12" rx="3" fill="#8b93a3" ${K}/>`,
    gear: `<path d="M-4-26h8l2 7 6 3 7-4 6 6-4 7 3 6 7 2v8l-7 2-3 6 4 7-6 6-7-4-6 3-2 7h-8l-2-7-6-3-7 4-6-6 4-7-3-6-7-2v-8l7-2 3-6-4-7 6-6 7 4 6-3z" transform="scale(.9)" fill="#ffb02e" ${K}/><circle r="8" fill="#fff" ${K}/>`,
    flask: `<path d="M-7-26h14M-5-26v16l-17 28c-2 4 0 8 5 8h34c5 0 7-4 5-8L5-10v-16" fill="#fff" ${K}/><path d="M-15 8h30l6 10c1 3 0 5-3 5h-36c-3 0-4-2-3-5z" fill="#4fd18b"/><circle cx="-3" cy="12" r="2.5" fill="#fff"/><circle cx="6" cy="16" r="2" fill="#fff"/>`,
    coffee: `<path d="M-10-30c-4 5 4 7 0 12M2-30c-4 5 4 7 0 12" stroke="#8b93a3" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-22-14h36v22c0 9-7 14-18 14s-18-5-18-14z" fill="#fff" ${K}/><path d="M14-8h5c6 0 6 12 0 12h-5" fill="none" ${K}/><path d="M-22-6h36" stroke="#a0522d" stroke-width="5"/><path d="M-28 24h44" ${K}/>`,
    wrench: `<path d="M-20 22l22-22c-4-9 1-20 12-21l-6 9 4 6 8-2c2 11-10 17-19 12l-21 21c-3 3-9-3-6-6z" fill="#b9c1ce" ${K}/>`,
    camera: `<rect x="-28" y="-16" width="56" height="38" rx="7" fill="#353b47" ${K}/><path d="M-12-16l4-8h16l4 8" fill="#454b57" ${K}/><circle cx="0" cy="3" r="13" fill="#9fd8ff" ${K}/><circle cx="-4" cy="-1" r="4" fill="#fff"/><circle cx="20" cy="-9" r="3" fill="#ff6b6b"/>`,
    frame: `<rect x="-26" y="-22" width="52" height="44" rx="3" fill="#ffd28a" ${K}/><rect x="-18" y="-14" width="36" height="28" fill="#bfe6ff"/><path d="M-18 14l11-14 8 9 6-6 11 11z" fill="#4fb06a"/><circle cx="9" cy="-6" r="4" fill="#ffd43b"/>`,
    ruler: `<path d="M-26 24V-26l50 50z" fill="#ffd43b" ${K}/><path d="M-16 14v-14l14 14z" fill="#fff" ${K}/><path d="M-26-14h6M-26-4h6M-26 6h6M-14 24v-6M-4 24v-6M6 24v-6" stroke="#1d2433" stroke-width="2"/>`,
    house: `<path d="M-24 0L0-22 24 0" fill="#e0525b" ${K}/><rect x="-18" y="-2" width="36" height="26" fill="#fff" ${K}/><rect x="-5" y="8" width="10" height="16" fill="#8a5a3b" ${K}/><rect x="-14" y="4" width="7" height="7" fill="#9fd8ff" stroke="#1d2433" stroke-width="2"/>`,
    tray: `<rect x="-30" y="-20" width="60" height="42" rx="7" fill="#9fb3c8" ${K}/><rect x="-24" y="-14" width="22" height="16" rx="4" fill="#fff" stroke="#1d2433" stroke-width="2"/><rect x="2" y="-14" width="22" height="16" rx="4" fill="#ffd28a" stroke="#1d2433" stroke-width="2"/><rect x="-24" y="5" width="14" height="11" rx="3" fill="#7ccf6a" stroke="#1d2433" stroke-width="2"/><rect x="-7" y="5" width="14" height="11" rx="3" fill="#ff8a5c" stroke="#1d2433" stroke-width="2"/><circle cx="17" cy="10" r="6" fill="#ffe8b0" stroke="#1d2433" stroke-width="2"/><path d="M-20-8h14M6-8h14" stroke="#ffffffaa" stroke-width="2"/>`,
    newsign: `<rect x="-28" y="-22" width="56" height="30" rx="6" fill="#7b5cd6" ${K}/><text x="0" y="-1" text-anchor="middle" font-size="17" font-weight="900" fill="#fff" style="font-family:inherit">NEW</text><path d="M-14 8v18M14 8v18" ${K}/><path d="M22-30l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#ffd43b" stroke="#1d2433" stroke-width="2"/>`,
  };
  // [그림, x, y, 크기, 바닥에 둘지] (x, y는 지도 바닥 좌표, 옥상이면 건물 높이만큼 위로 올라가요)
  const THEME_ICONS = {
    1: [["doc", 1012, 322, 0.95]],
    "1-lib": [["books", 730, 452, 0.85], ["openbook", 852, 410, 0.85]],
    2: [["chart", 925, 128, 0.9], ["cocktail", 1062, 212, 0.85]],
    3: [["monitor", 585, 268, 1.0], ["bolt", 790, 205, 0.95]],
    4: [["robot", 454, 318, 0.9], ["gear", 512, 470, 0.7], ["flask", 572, 470, 0.75, true]],
    5: [["coffee", 448, 206, 0.7], ["wrench", 546, 193, 0.65]],
    6: [["camera", 125, 242, 1.0], ["frame", 330, 232, 0.95]],
    7: [["ruler", 30, 62, 0.6], ["house", 118, 128, 0.8, true]],
    8: [["tray", 428, 466, 0.85, true]],
    9: [["newsign", 74, 470, 0.8, true]],
  };

  drawable.forEach((b) => {
    const n = Math.max(3, aboveCount(b));
    const h = n * FLOOR_PX + 6;
    const L = LOOK[b.id] || { wall: shade(b.color, 0.5), win: "grid", glass: "#a9cde6" };
    const base = b.map.shape;
    const top = base.map(([x, y]) => [x, y - h]);
    const isLocked = b.unlock && !PG.status(b).unlocked;
    const g = el("g", { class: "bldg" + (isLocked ? " locked-b" : "") + (b.hidden ? " hidden-b" : ""), tabindex: 0, role: "button", "aria-label": `${b.name} ${b.nickname}`, "data-id": b.id }, layer);

    el("polygon", { class: "shadow", points: pts(base.map(([x, y]) => [x + 10, y + 8])), fill: "#0003" }, g);
    const fit = MAP_IMG && IMG_FIT[b.id];
    if (fit) el("polygon", { class: "hit", points: pts(fit.hit.map(fromImg)), style: `--bc:${b.color}` }, g);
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
    if (!fit) (THEME_ICONS[b.id] || []).forEach(([k, x, y, sc, onGround]) => {
      const ig = el("g", { class: "theme-ico", transform: `translate(${x},${y - (onGround ? 18 : h + 6)}) scale(${sc * 1.25})` }, pw);
      el("ellipse", { cx: 3, cy: 30, rx: 22, ry: 6, fill: "#0003" }, ig);
      const inner = el("g", {}, ig); inner.innerHTML = ICON[k];
    });
    const pp = fit ? fromImg(fit.pin) : [lx, ly - h - 4];
    const pin = el("g", { class: "pin", transform: `translate(${pp[0]},${pp[1]})${fit ? " scale(.85)" : ""}` }, pw);
    el("circle", { r: 24, fill: b.color }, pin);
    const t = el("text", {}, pin); t.textContent = fit && b.id === "1-lib" ? "📖" : b.badge || b.id;
    if (fit && b.id === "1-lib") t.setAttribute("class", "pin-emoji");
    if (isLocked) el("text", { x: 17, y: -17, class: "pin-sub" }, pin).textContent = "🔒";
    else if (PG.isCleared(b.id)) el("text", { x: 17, y: -17, class: "pin-sub" }, pin).textContent = "✅";
    if (b.badge && !fit) el("text", { x: 17, y: -17, class: "pin-sub" }, pin).textContent = "📖";
    const nm = el("text", { y: 42, class: "pin-name" }, pin); nm.textContent = b.name;
    pw.addEventListener("click", () => select(b.id));
    pins[b.id] = pw;

    g.addEventListener("click", () => select(b.id));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(b.id); } });
    nodes[b.id] = g;
  });

  if (MAP_IMG) IMG_EXTRA.forEach(([name, x, y]) => {
    const [mx, my] = fromImg([x, y]);
    const g = el("g", { transform: `translate(${mx},${my})`, class: "extra-label" }, pinLayer);
    const w = name.length * 15 + 20;
    el("rect", { x: -w / 2, y: -14, width: w, height: 28, rx: 14 }, g);
    el("text", { x: 0, y: 6, "text-anchor": "middle" }, g).textContent = name;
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
    $("pNote").textContent = b.game === "endless" ? "📝 9호관 층 이름은 쌓기 게임용 이름이에요 (실제 층 정보는 아직 없어요)" : "📝 아직 사진으로 확인하지 못한 임시 정보예요";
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
  let me = null;
  try { me = JSON.parse(localStorage.getItem("dmu-me") || "null"); } catch (e) {}
  let tab = "players";
  async function render() {
    let sampleShown = false;
    document.querySelectorAll(".lb-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const ol = $("lbBoard");
    ol.innerHTML = `<li class="empty">불러오는 중…</li>`;
    if (tab === "players") {
      const { rows, hasSample } = await LB.board("players"); sampleShown = hasSample;
      ol.innerHTML = rows.length ? rows.map((r) => {
        const mine = !r.sample && (r.me !== undefined ? r.me : me && r.nick === me.nick && r.dept === me.dept && r.year === me.year);
        return `<li class="${r.sample ? "sample" : ""}"${mine ? ' style="background:#fff6d6"' : ""}>${LB.rankCell(r)}
          <span class="who"><b>${esc(r.nick)}</b><small>${esc(r.dept)} · ${esc(r.year)}</small></span>
          <span class="val">${r.floors}층</span></li>`;
      }).join("") : `<li class="empty">아직 기록이 없어요. 9호관을 열고 첫 기록의 주인공이 되어 보세요!</li>`;
    } else {
      const { rows, hasSample } = await LB.board("depts"); sampleShown = hasSample;
      ol.innerHTML = rows.length ? rows.map((r) => `<li class="${r.sample ? "sample" : ""}"${!r.sample && me && r.dept === me.dept ? ' style="background:#fff6d6"' : ""}>${LB.rankCell(r)}
          <span class="who"><b>${esc(r.dept)}</b><small>${r.sample ? "예시 기록 · 아직 참가자 없음" : `참가 ${r.players}명 · 최고 ${r.top}층`}</small></span>
          <span class="val">${r.floors}층<small>합계</small></span></li>`).join("") : `<li class="empty">아직 기록이 없어요.</li>`;
    }
    $("lbNotice").textContent = (tab === "depts" ? "학과 순위는 학과 사람들 최고 층수를 모두 더한 값이에요. " : "") + (sampleShown ? "'예시' 줄은 보여주기용 예시예요. 그 학과에 진짜 기록이 생기면 사라져요. " : "") +
      (!LB.isLocal() ? "🌐 학교 전체 순위예요." : window.DMU_ONLINE && window.DMU_ONLINE.enabled ? "서버에 연결하지 못해서 이 기기 기록만 보여요." : "지금은 이 기기에 남긴 기록만 보여요.");
  }
  // 순위표는 지도 화면에 늘 보여요. 좁은 화면 위쪽 버튼은 순위표로 내려가기만 해요.
  $("lbOpen").addEventListener("click", () => { $("rankCard").scrollIntoView({ behavior: "smooth", block: "start" }); render(); });
  render();
  document.querySelectorAll(".lb-tabs button").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; render(); }));
})();
