/* 캠퍼스 쌓기 게임 본체
 * 좌우로 움직이는 층을 타이밍 맞춰 떨어뜨려 쌓는 게임이에요.
 * 그래픽과 소리는 모두 코드로 직접 그리고 만들어요.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const buildings = window.DMU_BUILDINGS || [];
  const wanted = decodeURIComponent(location.hash.slice(1) || "1");
  const B = buildings.find((b) => String(b.id) === wanted && b.playable) || buildings.find((b) => b.playable);
  if (!B) { location.href = "index.html"; return; }

  // 지하층 → 지상층 순서 (데이터가 이미 아래층부터 위층 순서)
  const FLOORS = B.floors;
  const TOTAL = FLOORS.length;

  /* ---------- 색 도우미 ---------- */
  const shade = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
      Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  };
  const isUnder = (f) => /^B/i.test(f.label);
  const floorColor = (f, i) => isUnder(f) ? shade(B.color, -0.35) : shade(B.color, i % 2 ? 0.08 : 0);

  document.documentElement.style.setProperty("--c", B.color);
  document.title = `DMU 캠퍼스 쌓기 · ${B.name}`;
  $("hudName").textContent = B.name;
  $("startBadge").textContent = B.badge || B.id;
  $("startName").textContent = B.name;
  $("startNick").textContent = `${B.nickname} · ${TOTAL}개 층`;

  /* ---------- 소리 (Web Audio로 직접 만든 효과음) ---------- */
  let actx = null, muted = false;
  try { muted = localStorage.getItem("dmu-mute") === "1"; } catch (e) {}
  const setMuteIcon = () => { $("muteBtn").textContent = muted ? "🔇" : "🔊"; };
  setMuteIcon();
  function beep(freq, dur = 0.12, type = "triangle", vol = 0.18, slide = 0) {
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
    drop: (i) => beep(260 + i * 22, 0.1, "square", 0.08),
    perfect: (c) => { beep(660 + c * 40, 0.12, "triangle", 0.16); setTimeout(() => beep(990 + c * 40, 0.16, "triangle", 0.14), 70); },
    miss: () => beep(300, 0.5, "sawtooth", 0.1, -220),
    win: () => [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => beep(f, 0.22, "triangle", 0.16), k * 120)),
  };
  $("muteBtn").addEventListener("click", (e) => {
    e.stopPropagation(); muted = !muted; setMuteIcon();
    try { localStorage.setItem("dmu-mute", muted ? "1" : "0"); } catch (err) {}
  });

  /* ---------- 캔버스 ---------- */
  const cv = $("cv"), ctx = cv.getContext("2d");
  let W = 0, H = 0, DPR = 1, BH = 36, BASE_W = 200;
  function resize() {
    const r = $("stage").getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    BH = Math.max(28, Math.min(44, H * 0.055));
    const newBase = Math.min(W * 0.62, 300);
    if (state && state.blocks.length && BASE_W) {
      // 화면 크기가 바뀌면 비율대로 다시 맞추기
      const k = newBase / BASE_W, cx0 = oldW / 2, cx1 = W / 2;
      const fix = (b) => { b.x = cx1 + (b.x - cx0) * k; b.w *= k; };
      state.blocks.forEach(fix); if (state.cur) fix(state.cur);
      state.debris = [];
    }
    BASE_W = newBase; oldW = W;
  }
  let oldW = 0;

  /* ---------- 게임 상태 ---------- */
  let state = null;
  function newGame() {
    state = {
      phase: "ready",            // ready → play → over
      blocks: [{ x: W / 2 - BASE_W / 2, w: BASE_W, color: "#9aa3ad", label: "", ground: true }],
      cur: null,
      debris: [],
      level: 0,                  // 지금 쌓는 층 번호 (FLOORS 인덱스)
      score: 0, combo: 0, perfects: 0, accSum: 0,
      cam: 0, camTarget: 0, shake: 0, t: 0,
      sparkles: [],
    };
    $("hudScore").textContent = "0";
    $("progBar").style.width = "0%";
    $("floorCard").hidden = true;
  }

  function spawn() {
    const f = FLOORS[state.level];
    const top = state.blocks[state.blocks.length - 1];
    const fromLeft = state.level % 2 === 0;
    const speed = W * (0.42 + Math.min(state.level, 12) * 0.045); // 위로 갈수록 빨라져요
    state.cur = {
      x: fromLeft ? -top.w * 0.6 : W - top.w * 0.4, w: top.w,
      dir: fromLeft ? 1 : -1, speed,
      color: floorColor(f, state.level), label: f.label,
    };
  }

  function drop() {
    if (state.phase !== "play" || !state.cur) return;
    const cur = state.cur, top = state.blocks[state.blocks.length - 1];
    const tol = Math.max(4, W * 0.012);
    const diff = cur.x - top.x;
    const y = state.blocks.length; // 쌓일 자리의 단 번호

    if (Math.abs(diff) <= tol) {
      // PERFECT: 그대로 맞춰 줌
      cur.x = top.x;
      state.combo++; state.perfects++;
      const bonus = 50 * state.combo;
      state.score += 100 + bonus; state.accSum += 1;
      // 콤보 3번마다 살짝 넓어지는 보상
      if (state.combo % 3 === 0) { const grow = Math.min(BASE_W - cur.w, BASE_W * 0.08); cur.x -= grow / 2; cur.w += grow; }
      place(cur);
      showCombo(state.combo > 1 ? `PERFECT ×${state.combo}` : "PERFECT!");
      sfx.perfect(state.combo);
      burst(cur.x + cur.w / 2, y, cur.color);
      return;
    }

    const left = Math.max(cur.x, top.x), right = Math.min(cur.x + cur.w, top.x + top.w);
    const ov = right - left;
    if (ov <= 0) {
      // 완전히 빗나감 → 게임 끝
      state.debris.push({ x: cur.x, w: cur.w, y, vy: 0, vx: cur.dir * 60, rot: 0, vr: cur.dir * 1.5, color: cur.color, label: cur.label });
      state.cur = null; state.combo = 0; state.shake = 10;
      sfx.miss();
      finish(false);
      return;
    }
    // 겹친 만큼만 남기고 나머지는 떨어뜨리기
    const cutX = cur.x < top.x ? cur.x : right;
    const cutW = cur.w - ov;
    state.debris.push({ x: cutX, w: cutW, y, vy: 0, vx: (cur.x < top.x ? -1 : 1) * 40, rot: 0, vr: (cur.x < top.x ? -1 : 1) * 2, color: cur.color });
    const acc = ov / cur.w;
    state.accSum += acc; state.combo = 0;
    state.score += Math.round(100 * acc);
    cur.x = left; cur.w = ov;
    place(cur);
    sfx.drop(state.level);
  }

  function place(cur) {
    state.blocks.push({ x: cur.x, w: cur.w, color: cur.color, label: cur.label, land: 1 });
    state.cur = null;
    state.shake = 3;
    showFloor(FLOORS[state.level]);
    state.level++;
    $("hudScore").textContent = state.score.toLocaleString();
    $("progBar").style.width = `${(state.level / TOTAL) * 100}%`;
    if (state.level >= TOTAL) {
      state.score += 300; // 완공 보너스
      $("hudScore").textContent = state.score.toLocaleString();
      setTimeout(() => finish(true), 500);
      state.phase = "done";
      sfx.win();
      return;
    }
    setTimeout(() => { if (state.phase === "play") spawn(); }, 180);
  }

  /* ---------- 층 정보 카드 ---------- */
  function floorTitle(f) {
    const m = /^B(\d+)/i.exec(f.label);
    if (m) return `지하 ${m[1]}층에는`;
    return `${parseInt(f.label, 10)}층에는`;
  }
  function showFloor(f) {
    const card = $("floorCard");
    card.hidden = false;
    $("fcLabel").textContent = f.label;
    const rooms = $("fcRooms");
    rooms.innerHTML = "";
    if (!f.rooms.length) {
      $("fcTitle").textContent = `${floorTitle(f).replace("에는", "")}은 안내판에 적힌 곳이 없어요`;
    } else {
      $("fcTitle").textContent = `${floorTitle(f)}…`;
      f.rooms.forEach((r) => { const li = document.createElement("li"); li.textContent = r; rooms.appendChild(li); });
    }
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
  }
  function showCombo(text) {
    const c = $("combo");
    c.textContent = text;
    c.classList.remove("show"); void c.offsetWidth; c.classList.add("show");
  }

  /* ---------- 결과 ---------- */
  function finish(win) {
    if (state.phase === "over") return;
    state.phase = "over";
    const built = state.level;
    setTimeout(() => {
      $("resEmoji").textContent = win ? "🎉" : built >= TOTAL / 2 ? "😮" : "😅";
      $("resTitle").textContent = win ? `${B.name} 완공!` : "와르르…";
      $("resSub").textContent = win
        ? `${TOTAL}개 층을 전부 쌓았어요. 이제 ${B.name}는 안 헤매겠죠?`
        : built ? `${built}개 층까지 쌓았어요. 한 번 더 하면 꼭대기까지!` : "아직 한 층도 못 쌓았어요. 천천히 다시 해 봐요!";
      $("resScore").textContent = state.score.toLocaleString();
      $("resFloors").textContent = `${built}/${TOTAL}`;
      $("resAcc").textContent = built ? `${Math.round((state.accSum / built) * 100)}%` : "0%";
      $("resPerfect").textContent = state.perfects;
      const ul = $("recap");
      ul.innerHTML = "";
      FLOORS.forEach((f, i) => {
        const li = document.createElement("li");
        if (i >= built) li.className = "miss";
        const b = document.createElement("b"); b.textContent = f.label;
        const span = document.createElement("span");
        span.textContent = i < built ? (f.rooms.length ? f.rooms.join(", ") : "안내판에 적힌 곳 없음") : "아직 못 쌓았어요";
        li.append(b, span);
        ul.appendChild(li);
      });
      $("resultView").hidden = false;
    }, win ? 700 : 900);
  }

  /* ---------- 반짝이 ---------- */
  function burst(cx, level, color) {
    for (let k = 0; k < 18; k++) {
      const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 160;
      state.sparkles.push({ x: cx, lv: level, dy: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.7, color: k % 3 ? "#fff" : color });
    }
  }

  /* ---------- 그리기 ---------- */
  const clouds = Array.from({ length: 7 }, (_, i) => ({ x: Math.random(), y: i * 260 + Math.random() * 120, s: 0.6 + Math.random() * 0.7 }));

  function groundY() { return H - Math.max(70, H * 0.12); }
  // 단 번호(0 = 바닥 판)의 화면 y (블록 윗면)
  function levelY(lv) { return groundY() - (lv + 1) * BH + state.cam; }

  function drawSky() {
    const hgt = state.cam;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const t = Math.min(1, hgt / 1400); // 높이 올라갈수록 하늘이 진해져요
    g.addColorStop(0, mix("#8fd3ff", "#3d6fd1", t));
    g.addColorStop(1, mix("#e6f6ff", "#9fd0ff", t));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    clouds.forEach((c) => {
      const y = ((c.y + hgt * 0.35) % (H + 200)) - 100;
      const x = ((c.x * (W + 240) + state.t * 8 * c.s) % (W + 240)) - 120;
      cloud(x, y, c.s);
    });
  }
  function cloud(x, y, s) {
    ctx.fillStyle = "#ffffffcc";
    ctx.beginPath();
    ctx.ellipse(x, y, 52 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 16 * s, y - 12 * s, 24 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 14 * s, y - 16 * s, 28 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  function drawGround() {
    const gy = groundY() + state.cam;
    if (gy > H + 10) return;
    // 멀리 보이는 캠퍼스 건물 실루엣
    ctx.fillStyle = "#b9d7ea";
    [[0.02, 0.18, 90], [0.2, 0.12, 130], [0.7, 0.16, 110], [0.86, 0.13, 70]].forEach(([x, w, h]) => ctx.fillRect(x * W, gy - h, w * W, h));
    ctx.fillStyle = "#9fd17e"; ctx.fillRect(0, gy, W, H - gy + 10);
    ctx.fillStyle = "#86bf63"; ctx.fillRect(0, gy, W, 8);
    ctx.fillStyle = "#f3ead7"; ctx.fillRect(W * 0.18, gy + 22, W * 0.64, 14);
    // 나무
    [[0.08, 1], [0.92, 0.85], [0.16, 0.7], [0.84, 1.1]].forEach(([x, s]) => {
      const tx = x * W, ty = gy + 4;
      ctx.fillStyle = "#7a5a3c"; ctx.fillRect(tx - 3 * s, ty - 18 * s, 6 * s, 18 * s);
      ctx.fillStyle = "#5d9b48"; ctx.beginPath(); ctx.arc(tx, ty - 26 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6aad52"; ctx.beginPath(); ctx.arc(tx - 5 * s, ty - 30 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawBlock(x, y, w, color, label, opts = {}) {
    const h = BH;
    // 옆면(살짝 입체)
    const d = Math.min(10, h * 0.25);
    ctx.fillStyle = shade(color, -0.3);
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w + d, y + h - d); ctx.lineTo(x + w, y + h); ctx.fill();
    ctx.fillStyle = shade(color, 0.25);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d, y - d); ctx.lineTo(x + w + d, y - d); ctx.lineTo(x + w, y); ctx.fill();
    // 앞면
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#0000001f"; ctx.fillRect(x, y + h - 4, w, 4);
    if (opts.ground) return;
    // 창문
    const ww = Math.max(8, h * 0.34), gap = ww * 0.9, wh = h * 0.42;
    const n = Math.floor((w - 12) / (ww + gap));
    if (n > 0) {
      const start = x + (w - (n * ww + (n - 1) * gap)) / 2;
      for (let k = 0; k < n; k++) {
        const wx = start + k * (ww + gap);
        if (label && k === 0 && w > 90) continue; // 층 이름 자리
        ctx.fillStyle = "#dff3ff"; ctx.fillRect(wx, y + h * 0.24, ww, wh);
        ctx.fillStyle = "#ffffff99"; ctx.fillRect(wx, y + h * 0.24, ww * 0.35, wh);
      }
    }
    if (label && w > 44) {
      ctx.fillStyle = "#ffffff"; ctx.font = `900 ${Math.round(h * 0.42)}px system-ui, sans-serif`;
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      ctx.fillText(label, x + 7, y + h / 2 + 1);
    }
  }

  function render() {
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    drawSky();
    drawGround();
    // 쌓인 층
    state.blocks.forEach((b, i) => {
      const y = levelY(i) - (b.land ? b.land * 10 : 0);
      if (y > H + BH || y < -BH * 2) return;
      drawBlock(b.x, y, b.w, b.color, b.label, { ground: b.ground });
    });
    // 움직이는 층 + 그림자 가이드
    if (state.cur) {
      const c = state.cur, y = levelY(state.blocks.length);
      ctx.fillStyle = "#1d243318"; ctx.fillRect(c.x, levelY(state.blocks.length - 1) - 2, c.w, 3);
      drawBlock(c.x, y, c.w, c.color, c.label);
    }
    // 떨어지는 조각
    state.debris.forEach((d) => {
      const y = levelY(d.y) + d.dy;
      ctx.save();
      ctx.translate(d.x + d.w / 2, y + BH / 2); ctx.rotate(d.rot);
      drawBlock(-d.w / 2, -BH / 2, d.w, d.color, d.label);
      ctx.restore();
    });
    // 반짝이
    state.sparkles.forEach((s) => {
      ctx.globalAlpha = Math.max(0, s.life / 0.7);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 3, levelY(s.lv) + s.dy - 3, 6, 6);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ---------- 업데이트 ---------- */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    state.t += dt;
    const c = state.cur;
    if (c && state.phase === "play") {
      c.x += c.dir * c.speed * dt;
      const minX = -c.w * 0.8, maxX = W - c.w * 0.2;
      if (c.x > maxX) { c.x = maxX; c.dir = -1; }
      if (c.x < minX) { c.x = minX; c.dir = 1; }
    }
    // 카메라: 맨 위층이 화면 아래쪽 55% 근처에 오도록
    const want = Math.max(0, (state.blocks.length + 1) * BH - (groundY() - H * 0.5));
    state.camTarget = want;
    state.cam += (state.camTarget - state.cam) * Math.min(1, dt * 6);
    state.blocks.forEach((b) => { if (b.land) b.land = Math.max(0, b.land - dt * 9); });
    state.debris.forEach((d) => { d.vy += 1600 * dt; d.dy += d.vy * dt; d.x += d.vx * dt; d.rot += d.vr * dt; });
    state.debris = state.debris.filter((d) => levelY(d.y) + d.dy < H + 200);
    state.sparkles.forEach((s) => { s.vy += 500 * dt; s.x += s.vx * dt; s.dy += s.vy * dt; s.life -= dt; });
    state.sparkles = state.sparkles.filter((s) => s.life > 0);
    state.shake = Math.max(0, state.shake - dt * 40);
    render();
    requestAnimationFrame(loop);
  }

  /* ---------- 입력 ---------- */
  function start() {
    newGame();
    $("startView").hidden = true;
    $("resultView").hidden = true;
    state.phase = "play";
    beep(440, 0.08, "triangle", 0.12);
    spawn();
  }
  $("stage").addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, .overlay")) return;
    e.preventDefault();
    drop();
  });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      if (state.phase === "play") drop();
      else if (!$("startView").hidden || !$("resultView").hidden) start();
    }
  });
  $("startBtn").addEventListener("click", start);
  $("retryBtn").addEventListener("click", start);

  window.addEventListener("resize", resize);
  resize();
  newGame();
  requestAnimationFrame(loop);

  // 테스트용: 자동으로 딱 맞춰 쌓는 함수 (콘솔에서 window.__dmuGame 확인)
  window.__dmuGame = { get state() { return state; }, drop, start };
})();
