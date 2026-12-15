/* 캠퍼스 쌓기 게임
 * - "stack"   모드 (1~8호관): 실제 층수만큼 다 쌓으면 클리어 → 9호관 잠금 해제에 쓰여요
 * - "endless" 모드 (9호관)  : 끝없이 쌓고 순위표에 기록
 * 좌우로 움직이는 층을 탭/스페이스바로 떨어뜨리면, 아래층과 겹친 만큼만 남아요.
 * 그래픽은 캔버스 도형, 소리는 Web Audio로 직접 만들어요. (외부 이미지·소리 파일 없음)
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const ALL = window.DMU_BUILDINGS || [];
  const PG = window.DMU_PROGRESS;
  const LB = window.DMU_LB;
  const wanted = decodeURIComponent(location.hash.slice(1) || "9");
  const B = ALL.find((b) => String(b.id) === wanted && b.game) || ALL.find((b) => b.game === "endless");
  if (!B) { location.href = "index.html"; return; }
  const ENDLESS = B.game === "endless";
  const FLOORS = B.floors || [];
  const TOTAL = ENDLESS ? Infinity : FLOORS.length;

  /* ---------- 층 이름 ---------- */
  const isUnder = (label) => /^B/i.test(label);
  function floorInfo(i) {
    if (i < FLOORS.length) return FLOORS[i];
    const n = i + 1 - FLOORS.filter((f) => isUnder(f.label)).length; // 지상 층 번호
    const special = B.milestoneNames && B.milestoneNames[n];
    const names = B.endlessNames || ["끝없는 층"];
    return { label: `${n}F`, rooms: [special || names[(i - FLOORS.length) % names.length]] };
  }
  // 다른 호관 높이를 넘을 때 알려주기 (무한 모드)
  const heightMarks = {};
  ALL.filter((b) => b.game === "stack" && b.floors).forEach((b) => {
    const up = b.floors.filter((f) => !isUnder(f.label)).length;
    (heightMarks[up] = heightMarks[up] || []).push(b.name);
  });

  /* ---------- 색 ---------- */
  const shade = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
      Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  };
  const mix = (a, b, t) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };
  // 무한 모드: 높이에 따라 외관이 바뀌어요 (벽돌 → 유리 → 밤 → 금빛)
  function facade(lv) {
    if (!ENDLESS) return { kind: "plain", base: isUnder(floorInfo(lv).label) ? shade(B.color, -0.35) : shade(B.color, lv % 2 ? 0.08 : 0) };
    if (lv < 10) return { kind: "brick", base: lv % 2 ? "#b8573f" : "#c0603f" };
    if (lv < 25) return { kind: "glass", base: lv % 2 ? "#4f8fd0" : "#5a9ad8" };
    if (lv < 45) return { kind: "night", base: "#2e3352" };
    return { kind: "gold", base: lv % 2 ? "#e9b949" : "#f2c55a" };
  }

  document.documentElement.style.setProperty("--c", B.color);
  document.title = `DMU 캠퍼스 쌓기 · ${B.name}`;

  /* ---------- 소리 ---------- */
  let actx = null, muted = false;
  try { muted = localStorage.getItem("dmu-mute") === "1"; } catch (e) {}
  const setMuteIcon = () => { $("muteBtn").textContent = muted ? "🔇" : "🔊"; };
  setMuteIcon();
  function beep(freq, dur = 0.12, type = "triangle", vol = 0.16, slide = 0) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  const sfx = {
    drop: (i) => beep(240 + (i % 12) * 20, 0.09, "square", 0.07),
    good: () => beep(520, 0.1, "triangle", 0.12),
    perfect: (c) => { beep(660 + Math.min(c, 8) * 40, 0.1); setTimeout(() => beep(990 + Math.min(c, 8) * 40, 0.15, "triangle", 0.13), 70); },
    miss: () => beep(320, 0.6, "sawtooth", 0.09, -240),
    win: () => [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => beep(f, 0.22), k * 120)),
    mark: () => [784, 988].forEach((f, k) => setTimeout(() => beep(f, 0.14, "sine", 0.12), k * 90)),
  };
  $("muteBtn").addEventListener("click", (e) => {
    e.stopPropagation(); muted = !muted; setMuteIcon();
    try { localStorage.setItem("dmu-mute", muted ? "1" : "0"); } catch (err) {}
  });

  /* ---------- 캔버스 ---------- */
  const cv = $("cv"), ctx = cv.getContext("2d");
  let W = 0, H = 0, BH = 34, BASE_W = 200;
  function resize() {
    const r = $("stage").getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const oldW = W, oldBase = BASE_W;
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    BH = Math.max(26, Math.min(40, H * 0.05));
    BASE_W = Math.min(W * 0.6, 300);
    if (state && oldW) {
      const k = BASE_W / oldBase;
      const fix = (b) => { b.x = W / 2 + (b.x - oldW / 2) * k; b.w *= k; };
      state.blocks.forEach(fix); if (state.cur) fix(state.cur);
      state.debris = [];
    }
  }
  const groundY = () => H - Math.max(80, H * 0.13);

  /* ---------- 상태 ---------- */
  let state = null;
  function newGame() {
    state = {
      phase: "ready", // ready → play → ending → over
      blocks: [{ x: W / 2 - BASE_W / 2, w: BASE_W, lv: -1, ground: true }],
      cur: null, debris: [], sparkles: [],
      level: 0, score: 0, combo: 0, maxCombo: 0, perfects: 0, goods: 0,
      cam: 0, zoom: 1, shake: 0, t: 0, timer: 1, timeLimit: 5,
      win: false,
    };
    $("hudScore").textContent = "0";
    setFloorHud(-1);
    $("timeFill").style.transform = "scaleX(1)";
  }

  function setFloorHud(i) {
    if (i < 0) {
      $("floorNum").textContent = ENDLESS ? "0F" : B.name;
      $("floorName").textContent = ENDLESS ? "히든 스테이지 · 무한 쌓기" : `${B.nickname} · ${FLOORS.length}개 층`;
      return;
    }
    const f = floorInfo(i);
    $("floorNum").textContent = f.label;
    $("floorName").textContent = f.rooms.length ? f.rooms.join(" · ") : "안내판에 적힌 곳이 없는 층";
    const hud = $("floorHud"); hud.classList.remove("bump"); void hud.offsetWidth; hud.classList.add("bump");
  }

  function spawn() {
    const top = state.blocks[state.blocks.length - 1];
    const fromLeft = state.level % 2 === 0;
    const lv = state.level;
    state.cur = {
      x: fromLeft ? -top.w * 0.6 : W - top.w * 0.4, w: top.w, lv,
      dir: fromLeft ? 1 : -1,
      speed: W * (0.42 + Math.min(lv, 30) * 0.03),
    };
    state.timeLimit = Math.max(2.2, 5.5 - lv * 0.07);
    state.timer = state.timeLimit;
    // 지금 움직이는 층 이름을 위에 띄우기
    setFloorHud(lv);
  }

  function judge(text, cls) {
    const j = $("judge");
    j.textContent = text; j.className = `judge ${cls}`;
    void j.offsetWidth; j.classList.add("show");
  }
  function banner(text) {
    const b = $("banner");
    b.textContent = text; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
  }

  function drop() {
    if (state.phase !== "play" || !state.cur) return;
    $("tapHint").hidden = true;
    const cur = state.cur, top = state.blocks[state.blocks.length - 1];
    const tol = Math.max(4, W * 0.012);
    const diff = cur.x - top.x;

    if (Math.abs(diff) <= tol) {
      cur.x = top.x;
      state.combo++; state.perfects++;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.score += 100 + 25 * (state.combo - 1);
      // PERFECT 3연속마다 폭을 조금 돌려받아요
      if (state.combo % 3 === 0) { const g = Math.min(BASE_W - cur.w, BASE_W * 0.08); cur.x -= g / 2; cur.w += g; }
      judge(state.combo > 1 ? `PERFECT ×${state.combo}` : "PERFECT", "perfect");
      sfx.perfect(state.combo);
      burst(cur.x + cur.w / 2, cur.lv);
      place(cur);
      return;
    }
    const left = Math.max(cur.x, top.x), right = Math.min(cur.x + cur.w, top.x + top.w);
    const ov = right - left;
    if (ov <= 0) {
      state.debris.push({ x: cur.x, w: cur.w, lv: cur.lv, dy: 0, vy: 0, vx: cur.dir * 60, rot: 0, vr: cur.dir * 1.6 });
      state.cur = null; state.combo = 0; state.shake = 10;
      sfx.miss();
      end(false);
      return;
    }
    const leftCut = cur.x < top.x;
    state.debris.push({ x: leftCut ? cur.x : right, w: cur.w - ov, lv: cur.lv, dy: 0, vy: 0, vx: (leftCut ? -1 : 1) * 50, rot: 0, vr: (leftCut ? -1 : 1) * 2.2 });
    const acc = ov / cur.w;
    state.combo = 0;
    state.score += Math.round(60 * acc);
    if (acc >= 0.85) { state.goods++; judge("GOOD", "good"); sfx.good(); } else sfx.drop(cur.lv);
    cur.x = left; cur.w = ov;
    place(cur);
  }

  function place(cur) {
    state.blocks.push({ x: cur.x, w: cur.w, lv: cur.lv, land: 1 });
    state.cur = null;
    state.shake = Math.max(state.shake, 3);
    state.level++;
    $("hudScore").textContent = state.score.toLocaleString();

    if (ENDLESS) {
      const n = state.level - FLOORS.filter((f) => isUnder(f.label)).length;
      if (heightMarks[n]) { banner(`🏢 ${heightMarks[n].join(" · ")} 높이 돌파! (${n}층)`); sfx.mark(); }
      else if (B.milestoneNames && B.milestoneNames[n + 1]) { /* 다음 층이 특별한 층 */ }
      if (n === 10) banner("🪟 유리 외벽 구간 진입!");
      if (n === 25) banner("🌙 밤하늘 구간 진입!");
      if (n === 45) banner("✨ 금빛 꼭대기 구간!");
    }
    if (state.level >= TOTAL) {
      state.score += 300;
      $("hudScore").textContent = state.score.toLocaleString();
      sfx.win();
      end(true);
      return;
    }
    setTimeout(() => { if (state.phase === "play") spawn(); }, 160);
  }

  /* ---------- 끝 ---------- */
  function end(win) {
    if (state.phase !== "play") return;
    state.phase = "ending";
    state.win = win;
    if (state.level > 0) setFloorHud(state.level - 1); // 마지막으로 쌓은 층 표시
    $("tapHint").hidden = true;
    if (!ENDLESS && win) PG.markCleared(B.id);
    // 카메라가 빠지면서 건물 전체를 보여줘요
    setTimeout(showResult, 1600);
  }

  function bestKey() { return `dmu-best-${B.id}`; }
  function getBest() { try { return JSON.parse(localStorage.getItem(bestKey()) || "null"); } catch (e) { return null; } }

  function showResult() {
    state.phase = "over";
    const built = state.level;
    const prev = getBest();
    const isBest = !prev || built > prev.floors || (built === prev.floors && state.score > prev.score);
    if (isBest) try { localStorage.setItem(bestKey(), JSON.stringify({ floors: built, score: state.score })); } catch (e) {}

    if (ENDLESS) {
      $("resEmoji").textContent = isBest && built > 0 ? "🏆" : built >= 20 ? "🎉" : "🏗️";
      $("resTitle").textContent = `${built}층까지 쌓았어요!`;
      $("resSub").textContent = isBest && built > 0 ? "내 최고 기록 경신!" : prev ? `내 최고 기록: ${prev.floors}층` : "";
    } else if (state.win) {
      const st = PG.status(ALL.find((b) => b.unlock) || {});
      $("resEmoji").textContent = "🎉";
      $("resTitle").textContent = `${B.name} 클리어!`;
      $("resSub").textContent = st.unlocked
        ? "1~8호관을 다 깼어요! 히든 스테이지 9호관이 열렸어요 ⭐"
        : `9호관 해방까지 ${st.need - st.done}곳 남았어요 (${st.done}/${st.need})`;
    } else {
      $("resEmoji").textContent = built ? "😮" : "😅";
      $("resTitle").textContent = "와르르…";
      $("resSub").textContent = built ? `${FLOORS.length}개 층 중 ${built}개 층까지 쌓았어요. 한 번 더!` : "아직 한 층도 못 쌓았어요. 천천히 다시 해 봐요!";
    }
    $("resFloors").textContent = ENDLESS ? built : `${built}/${FLOORS.length}`;
    $("resScore").textContent = state.score.toLocaleString();
    $("resPerfect").textContent = state.perfects;
    $("resCombo").textContent = state.maxCombo;

    // 지나온 층 정리 (학교 구조 복습)
    const ul = $("recap"); ul.innerHTML = "";
    const count = ENDLESS ? Math.min(built, 60) : FLOORS.length;
    for (let i = 0; i < count; i++) {
      const f = floorInfo(i);
      const li = document.createElement("li");
      if (i >= built) li.className = "miss";
      const b = document.createElement("b"); b.textContent = f.label;
      const sp = document.createElement("span");
      sp.textContent = i < built ? (f.rooms.length ? f.rooms.join(", ") : "안내판에 적힌 곳 없음") : "아직 못 쌓았어요";
      li.append(b, sp); ul.appendChild(li);
    }
    $("recapBox").hidden = count === 0;
    $("recapBox").open = !ENDLESS;

    $("recordForm").hidden = !ENDLESS || built === 0;
    $("recordForm").querySelectorAll("button").forEach((b) => { b.disabled = false; });
    $("rankResult").hidden = true;
    $("rankBtn2").hidden = !ENDLESS;
    $("resultView").hidden = false;
  }

  /* ---------- 반짝이 ---------- */
  function burst(cx, lv) {
    for (let k = 0; k < 16; k++) {
      const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 150;
      state.sparkles.push({ x: cx, lv, dy: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.7, c: k % 3 ? "#ffffff" : "#ffe27a" });
    }
  }

  /* ---------- 그리기 ---------- */
  const clouds = Array.from({ length: 8 }, (_, i) => ({ x: Math.random(), y: i * 230 + Math.random() * 100, s: 0.6 + Math.random() * 0.7 }));
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4 }));

  // 높이(쌓은 층)에 따라 하늘 색이 바뀌어요
  function skyColors(h) {
    if (!ENDLESS) return ["#8fd3ff", "#e6f6ff", 0];
    const keys = [
      [0, "#8fd3ff", "#e6f6ff"], [15, "#7cc4ff", "#d4efff"], [25, "#ff9e7a", "#ffd9a8"],
      [35, "#3b3f8f", "#8a6fb8"], [45, "#12163a", "#2c2f6b"], [70, "#05060f", "#151a3a"],
    ];
    let i = 0; while (i < keys.length - 1 && h >= keys[i + 1][0]) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    const t = b === a ? 0 : Math.min(1, (h - a[0]) / (b[0] - a[0]));
    const night = Math.max(0, Math.min(1, (h - 30) / 15));
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), night];
  }

  function drawSky() {
    const h = state.cam / BH;
    const [top, bot, night] = skyColors(h);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (night > 0) {
      ctx.fillStyle = "#ffffff";
      stars.forEach((s, i) => {
        ctx.globalAlpha = night * (0.5 + 0.5 * Math.sin(state.t * 2 + i));
        ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    clouds.forEach((c) => {
      const y = ((c.y + state.cam * 0.35) % (H + 200)) - 100;
      const x = ((c.x * (W + 240) + state.t * 8 * c.s) % (W + 240)) - 120;
      ctx.globalAlpha = 1 - night * 0.8;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(x, y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 16 * c.s, y - 12 * c.s, 24 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 14 * c.s, y - 16 * c.s, 28 * c.s, 24 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // 월드 좌표: 땅 = y 0, 위로 갈수록 음수. 층 lv의 윗면 y = -(lv + 2) * BH (lv -1 = 바닥판)
  const blockTop = (lv) => -(lv + 2) * BH;

  function drawGround() {
    // 땅 (월드 좌표)
    ctx.fillStyle = "#b9d7ea";
    [[-0.3, 0.2, 95], [0.0, 0.14, 130], [0.72, 0.16, 115], [0.9, 0.12, 75], [1.1, 0.2, 100]].forEach(([x, w, h]) => ctx.fillRect(x * W, -h, w * W, h));
    ctx.fillStyle = "#9fd17e"; ctx.fillRect(-W * 2, 0, W * 5, H * 3);
    ctx.fillStyle = "#86bf63"; ctx.fillRect(-W * 2, 0, W * 5, 8);
    ctx.fillStyle = "#f3ead7"; ctx.fillRect(W * 0.16, 22, W * 0.68, 14);
    [[0.07, 1], [0.93, 0.85], [0.15, 0.7], [0.85, 1.1]].forEach(([x, s]) => {
      const tx = x * W, ty = 4;
      ctx.fillStyle = "#7a5a3c"; ctx.fillRect(tx - 3 * s, ty - 18 * s, 6 * s, 18 * s);
      ctx.fillStyle = "#5d9b48"; ctx.beginPath(); ctx.arc(tx, ty - 26 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6aad52"; ctx.beginPath(); ctx.arc(tx - 5 * s, ty - 30 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    });
  }

  function hash(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

  function drawBlock(x, y, w, lv, ground) {
    const h = BH, d = Math.min(9, h * 0.25);
    const fc = ground ? { kind: "ground", base: "#8f98a3" } : facade(lv);
    const base = fc.base;
    ctx.fillStyle = shade(base, -0.32);
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w + d, y + h - d); ctx.lineTo(x + w, y + h); ctx.fill();
    ctx.fillStyle = shade(base, 0.22);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d, y - d); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w, y); ctx.fill();
    ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
    if (ground) return;

    if (fc.kind === "brick") {
      ctx.strokeStyle = "#00000022"; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let r = 1; r < 3; r++) { ctx.moveTo(x, y + (h * r) / 3); ctx.lineTo(x + w, y + (h * r) / 3); }
      ctx.stroke();
    }
    // 창문
    const ww = Math.max(7, h * 0.32), gap = fc.kind === "glass" ? 3 : ww * 0.8, wh = h * (fc.kind === "glass" ? 0.62 : 0.42);
    const n = Math.floor((w - 10) / (ww + gap));
    const label = floorInfo(lv).label;
    const showLabel = w > 70;
    const start = x + (w - (n * ww + (n - 1) * gap)) / 2;
    for (let k = 0; k < n; k++) {
      const wx = start + k * (ww + gap);
      if (showLabel && wx < x + 36) continue;
      const wy = y + (h - wh) / 2 - 1;
      if (fc.kind === "night") {
        const on = hash(lv, k) > 0.45;
        ctx.fillStyle = on ? "#ffd970" : "#454b70"; ctx.fillRect(wx, wy, ww, wh);
      } else if (fc.kind === "glass") {
        ctx.fillStyle = hash(lv, k) > 0.7 ? "#cfe9ff" : "#9fcdf5"; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = "#ffffff55"; ctx.fillRect(wx, wy, ww * 0.3, wh);
      } else if (fc.kind === "gold") {
        ctx.fillStyle = "#fff4cf"; ctx.fillRect(wx, wy, ww, wh);
      } else {
        ctx.fillStyle = "#f4ecdf"; ctx.fillRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3);
        ctx.fillStyle = "#cfeaff"; ctx.fillRect(wx, wy, ww, wh);
      }
    }
    ctx.fillStyle = "#0000001c"; ctx.fillRect(x, y + h - 3, w, 3);
    if (showLabel) {
      ctx.fillStyle = fc.kind === "gold" ? "#6b4a00" : "#ffffff";
      ctx.font = `900 ${Math.round(h * 0.4)}px system-ui, sans-serif`;
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      ctx.fillText(label, x + 6, y + h / 2 + 1);
    }
  }

  function render() {
    ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    drawSky();
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    // 카메라: 땅 기준으로 확대/축소 + 위로 따라가기
    ctx.translate(W / 2, groundY());
    ctx.scale(state.zoom, state.zoom);
    ctx.translate(-W / 2, state.cam);
    drawGround();
    const viewTop = -state.cam - groundY() / state.zoom - BH * 2;
    state.blocks.forEach((b) => {
      const y = blockTop(b.lv) - (b.land ? b.land * 10 : 0);
      if (y < viewTop || y > -state.cam + H / state.zoom) return;
      drawBlock(b.x, y, b.w, b.lv, b.ground);
    });
    if (state.cur) {
      const c = state.cur;
      ctx.fillStyle = "#1d243322"; ctx.fillRect(c.x, blockTop(c.lv - 1) - 2, c.w, 3);
      drawBlock(c.x, blockTop(c.lv), c.w, c.lv);
    }
    state.debris.forEach((d) => {
      ctx.save();
      ctx.translate(d.x + d.w / 2, blockTop(d.lv) + d.dy + BH / 2); ctx.rotate(d.rot);
      drawBlock(-d.w / 2, -BH / 2, d.w, d.lv);
      ctx.restore();
    });
    state.sparkles.forEach((s) => {
      ctx.globalAlpha = Math.max(0, s.life / 0.7);
      ctx.fillStyle = s.c; ctx.fillRect(s.x - 3, blockTop(s.lv) + s.dy - 3, 6, 6);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ---------- 업데이트 ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    state.t += dt;
    const c = state.cur;
    if (c && state.phase === "play") {
      c.x += c.dir * c.speed * dt;
      const minX = -c.w * 0.8, maxX = W - c.w * 0.2;
      if (c.x > maxX) { c.x = maxX; c.dir = -1; }
      if (c.x < minX) { c.x = minX; c.dir = 1; }
      // 시간 바: 다 떨어지면 자동으로 떨어져요
      state.timer -= dt;
      const r = Math.max(0, state.timer / state.timeLimit);
      const tf = $("timeFill");
      tf.style.transform = `scaleX(${r})`;
      tf.className = r < 0.25 ? "danger" : r < 0.5 ? "warn" : "";
      if (state.timer <= 0) drop();
    }
    // 카메라 목표
    const n = state.blocks.length; // 다음 층 lv = n-1
    let camT, zoomT = 1;
    if (state.phase === "ending" || state.phase === "over") {
      const towerH = (n + 1) * BH;
      zoomT = Math.min(1, (groundY() - H * 0.3) / towerH);
      camT = 0;
    } else {
      camT = Math.max(0, (n + 1) * BH - (groundY() - H * 0.5));
    }
    const k = Math.min(1, dt * (state.phase === "play" ? 6 : 2.5));
    state.cam += (camT - state.cam) * k;
    state.zoom += (zoomT - state.zoom) * k;

    state.blocks.forEach((b) => { if (b.land) b.land = Math.max(0, b.land - dt * 9); });
    state.debris.forEach((d) => { d.vy += 1600 * dt; d.dy += d.vy * dt; d.x += d.vx * dt; d.rot += d.vr * dt; });
    state.debris = state.debris.filter((d) => d.dy < H * 2);
    state.sparkles.forEach((s) => { s.vy += 500 * dt; s.x += s.vx * dt; s.dy += s.vy * dt; s.life -= dt; });
    state.sparkles = state.sparkles.filter((s) => s.life > 0);
    state.shake = Math.max(0, state.shake - dt * 40);
    render();
    requestAnimationFrame(frame);
  }

  /* ---------- 순위표 ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let lastMe = null, tab = "players";
  async function renderBoard() {
    const ol = $("board");
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === tab));
    if (tab === "players") {
      const rows = await LB.players(50);
      ol.innerHTML = rows.length ? rows.map((r, i) => {
        const me = r.me !== undefined ? r.me : lastMe && r.nick === lastMe.nick && r.dept === lastMe.dept && r.year === lastMe.year;
        return `<li class="${me ? "me" : ""}"><span class="rk">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
          <span class="who"><b>${esc(r.nick)}</b><small>${esc(r.dept)} · ${esc(r.year)}</small></span>
          <span class="val">${r.floors}층<small>${Number(r.score).toLocaleString()}점</small></span></li>`;
      }).join("") : `<li class="empty">아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!</li>`;
    } else {
      const rows = await LB.depts();
      ol.innerHTML = rows.length ? rows.map((r, i) => {
        const me = lastMe && r.dept === lastMe.dept;
        return `<li class="${me ? "me" : ""}"><span class="rk">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
          <span class="who"><b>${esc(r.dept)}</b><small>참가 ${r.players}명 · 최고 ${r.top}층</small></span>
          <span class="val">${r.floors}층<small>합계</small></span></li>`;
      }).join("") : `<li class="empty">아직 기록이 없어요.</li>`;
    }
    $("boardNotice").textContent = (tab === "depts" ? "학과 순위는 학과 사람들 최고 층수를 모두 더한 값이에요. " : "") +
      (!LB.isLocal() ? "🌐 학교 전체 순위예요." : window.DMU_ONLINE && window.DMU_ONLINE.enabled ? "서버에 연결하지 못해서 이 기기에 남긴 기록만 보여요." : "지금은 프로토타입이라 이 기기에 남긴 기록만 보여요.");
  }
  function openBoard() { $("rankView").hidden = false; renderBoard(); }
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => { tab = t.dataset.tab; renderBoard(); }));
  $("rankBtn").addEventListener("click", openBoard);
  $("rankBtn2").addEventListener("click", openBoard);
  $("rankClose").addEventListener("click", () => { $("rankView").hidden = true; });

  // 기록 폼
  (window.DMU_DEPT_GROUPS || [["학과", window.DMU_DEPARTMENTS || ["기타 (교직원 부서 등)"]]]).forEach(([group, list]) => {
    const og = document.createElement("optgroup"); og.label = group; // 학부는 묶음 제목으로만
    list.forEach((d) => og.appendChild(new Option(d, d)));
    $("fDept").appendChild(og);
  });
  const yNow = new Date().getFullYear() % 100 + 1; // 신입생 학번까지
  for (let y = yNow; y >= yNow - 9; y--) $("fYear").add(new Option(`${y}학번`, `${y}학번`));
  $("fYear").add(new Option("교직원 (교수님 · 직원)", "교직원"));
  $("fYear").value = `${yNow - 1}학번`;
  const setIf = (sel, v) => { if (v && [...$(sel).options].some((o) => o.value === v)) $(sel).value = v; };
  try {
    const saved = JSON.parse(localStorage.getItem("dmu-me") || "null");
    if (saved) { $("fNick").value = saved.nick; setIf("fDept", saved.dept); setIf("fYear", saved.year); }
  } catch (e) {}
  const baseNotice = "닉네임, 학과, 학번 앞 두 자리(또는 교직원)만 저장해요. 이름이나 학번 전체는 적지 마세요." +
    (LB.isLocal() ? " (지금은 이 기기에만 저장돼요)" : "");
  $("lbNotice").textContent = baseNotice;
  // 서버에 이미 내 줄이 있으면 학과·학번 잠그기
  function lockProfile(p) {
    if (!p) return;
    if (p.nick) $("fNick").value = p.nick;
    setIf("fDept", p.dept); setIf("fYear", p.year);
    $("fDept").disabled = $("fYear").disabled = true;
    $("lbNotice").textContent = `🔒 학과 · 학번은 첫 기록 때 정해져서 바꿀 수 없어요 (${p.dept} · ${p.year}). 닉네임은 바꿀 수 있고, 내 순위표 줄의 이름이 바뀌어요.`;
  }
  async function refreshProfile() { if (!LB.isLocal()) lockProfile(await LB.profile()); }
  refreshProfile();
  $("recordForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const rec = { nick: $("fNick").value.trim().slice(0, 10), dept: $("fDept").value, year: $("fYear").value, floors: state.level, score: state.score };
    if (!rec.nick) return;
    const sb = e.submitter || $("recordForm").querySelector("button[type=submit], button:not([type])");
    if (sb) { if (sb.disabled) return; sb.disabled = true; }
    const res = await LB.submit(rec);
    const rr = $("rankResult");
    if (res.error) {
      if (sb) sb.disabled = false;
      rr.hidden = false;
      if (res.error === "locked" && res.lock) { lockProfile({ nick: rec.nick, ...res.lock }); rr.textContent = "이 코드는 이미 다른 학과 · 학번으로 기록이 있어요. 잠긴 값으로 다시 남겨 주세요."; }
      else if (res.error === "too fast") rr.textContent = "조금만 천천히! 몇 초 뒤에 다시 눌러 주세요.";
      else rr.textContent = "기록을 남기지 못했어요. 입력한 값을 확인해 주세요.";
      return;
    }
    try { localStorage.setItem("dmu-me", JSON.stringify({ nick: rec.nick, dept: rec.dept, year: rec.year })); } catch (err) {}
    lastMe = rec;
    $("recordForm").hidden = true;
    rr.hidden = false;
    rr.textContent = `🏆 개인 ${res.playerRank}위 · ${rec.dept} 학과 순위 ${res.deptRank}위` +
      (res.best && (res.best.floors > rec.floors || (res.best.floors === rec.floors && res.best.score > rec.score)) ? ` (내 최고 ${res.best.floors}층 기록이 그대로 남아요)` : "");
    if (!LB.isLocal()) lockProfile(res.best);
  });

  /* ---------- 시작 ---------- */
  // START 버튼 → 3·2·1 → 시작
  let counting = false;
  function start() {
    if (counting) return;
    counting = true;
    newGame();
    ["startView", "resultView", "rankView"].forEach((id) => { $(id).hidden = true; });
    const cd = $("countdown"), steps = ["3", "2", "1", "START!"];
    let i = 0;
    const show = () => {
      cd.hidden = false; cd.textContent = steps[i];
      cd.classList.remove("pop"); void cd.offsetWidth; cd.classList.add("pop");
      beep(i < 3 ? 520 : 880, i < 3 ? 0.1 : 0.2, "triangle", 0.14);
      i++;
      if (i < steps.length) setTimeout(show, 600);
      else setTimeout(() => {
        cd.hidden = true; counting = false;
        state.phase = "play";
        $("tapHint").hidden = false;
        spawn();
      }, 450);
    };
    show();
  }
  function showStart() { ["resultView", "rankView"].forEach((id) => { $(id).hidden = true; }); $("startView").hidden = false; }
  $("stage").addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, input, select, label, .overlay")) return;
    e.preventDefault();
    drop();
  });
  window.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input, select")) return;
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      if (state.phase === "play") drop();
      else if (!$("startView").hidden && $("rankView").hidden) start();
    }
  });
  $("startBtn").addEventListener("click", start);
  $("retryBtn").addEventListener("click", showStart);

  // 시작 화면 채우기
  $("startBadge").textContent = B.badge || B.id;
  $("startName").textContent = ENDLESS ? `${B.name} 무한 쌓기` : B.name;
  $("startSub").textContent = ENDLESS
    ? "1~8호관을 모두 깬 사람만 오는 히든 스테이지! 끝없이 쌓아서 개인 · 학과 순위에 도전해요."
    : `${B.nickname} · ${FLOORS.length}개 층을 끝까지 쌓으면 클리어! 쌓는 층마다 그 층에 뭐가 있는지 위에 떠요.`;
  const best = getBest();
  if (best) { $("startBest").hidden = false; $("startBest").textContent = ENDLESS ? `🏅 내 최고 기록 ${best.floors}층 · ${best.score.toLocaleString()}점` : PG.isCleared(B.id) ? "✅ 클리어한 호관이에요" : `🏅 최고 ${best.floors}층`; }
  $("rankBtn").hidden = !ENDLESS;

  // 잠금 확인 (9호관)
  const st = PG.status(B);
  if (!st.unlocked) {
    $("startView").hidden = true;
    $("lockedView").hidden = false;
    const left = st.requires.filter((id) => !PG.isCleared(id)).map((id) => `${id}호관`);
    $("lockedSub").textContent = `1~8호관 게임을 모두 클리어하면 열려요. (${st.done}/${st.need}) 남은 곳: ${left.join(", ")}`;
  }

  window.addEventListener("resize", resize);
  window.addEventListener("hashchange", () => location.reload()); // 다른 호관으로 바뀌면 새로 시작
  resize();
  newGame();
  requestAnimationFrame(frame);

  // 자동 테스트용
  window.__dmuGame = { get state() { return state; }, drop, start };
})();
