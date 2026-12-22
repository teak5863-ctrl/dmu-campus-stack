/* 미니게임 공통 틀
 * 시작 안내 → 게임 → 결과("오늘 알게 된 층") → 클리어 저장(9호관 해방 조건)
 * 각 미니게임은 MG.setup({...}) 한 번만 부르면 돼요.
 */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  /* ---------- 시작 화면 그림: 그 호관 층수만큼 코드로 그린 작은 건물 ---------- */
  const THEME = { 1: ["📋", "🛗", "🏛️"], 2: ["🍹", "🍋", "🧊"], 3: ["⚡", "💡", "🔌"], 4: ["🤖", "⚙️", "🔧"], 5: ["☕", "🛠️", "⭐"], 6: ["🎨", "📷", "🏋️"], 7: ["📐", "✏️", "🏗️"], 8: ["🍱", "🏪", "☕"] };
  function hero(B) {
    const wrap = h("div", "mg-hero");
    const n = Math.max(1, (B.floors || []).length), under = (B.floors || []).filter((f) => /^B/.test(f.label)).length;
    const fh = Math.min(16, 104 / n), W = 96, top = 14, gy = top + (n - under) * fh;
    let svg = `<svg viewBox="0 0 160 ${Math.ceil(top + n * fh + 6)}" aria-hidden="true">`;
    svg += `<rect x="0" y="${gy}" width="160" height="${n * fh}" fill="#00000018"/>`;
    svg += `<rect x="${80 - W / 2 - 4}" y="${top - 6}" width="${W + 8}" height="8" rx="3" fill="var(--cd)"/>`;
    for (let i = 0; i < n; i++) {
      const y = top + i * fh, ug = i >= n - under;
      svg += `<rect x="${80 - W / 2}" y="${y}" width="${W}" height="${fh - 1.5}" fill="${ug ? "var(--cd)" : "var(--c)"}" opacity="${ug ? 0.75 : 1}"/>`;
      const wn = 5, ww = (W - 12) / wn;
      for (let k = 0; k < wn; k++) svg += `<rect x="${80 - W / 2 + 6 + k * ww + 1.5}" y="${y + fh * 0.22}" width="${ww - 3}" height="${fh * 0.5}" rx="1" fill="${(i * 3 + k) % 4 ? "#fff" : "#ffe27a"}" opacity=".9"/>`;
    }
    svg += `</svg>`;
    wrap.innerHTML = svg;
    wrap.appendChild(h("span", "mg-badge", B.badge || B.id));
    (THEME[B.id] || []).forEach((e, i) => wrap.appendChild(h("i", `mg-deco d${i}`, e)));
    return wrap;
  }

  /* ---------- 소리 (Web Audio로 직접 합성) ---------- */
  let actx = null, muted = false;
  try { muted = localStorage.getItem("dmu-mute") === "1"; } catch (e) {}
  function beep(freq, dur = 0.12, type = "triangle", vol = 0.15, slide = 0) {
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
    beep,
    tap: () => beep(520, 0.06, "square", 0.06),
    good: () => { beep(660, 0.1); setTimeout(() => beep(990, 0.14), 70); },
    bad: () => beep(220, 0.25, "sawtooth", 0.08, -80),
    win: () => [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => beep(f, 0.22), k * 120)),
    lose: () => beep(330, 0.6, "sawtooth", 0.08, -220),
  };

  window.MG = {
    setup(opt) {
      const ALL = window.DMU_BUILDINGS || [];
      const B = ALL.find((b) => String(b.id) === String(opt.id));
      const PG = window.DMU_PROGRESS;
      document.documentElement.style.setProperty("--c", B.color);
      document.title = `${B.name} · ${opt.name} | DMU 캠퍼스 쌓기`;
      const root = $("#mg");
      root.className = `mg mg-b${B.id}`;
      root.innerHTML = `
        <header class="mg-top">
          <a class="mg-icon" href="../index.html#${B.id}" aria-label="캠퍼스 지도로">←</a>
          <div class="mg-mid"><div class="mg-title"></div><div class="mg-bar"><i></i></div></div>
          <div class="mg-score"><small></small><span>0</span></div>
          <button class="mg-icon mg-mute" type="button" aria-label="소리 켜기/끄기"></button>
        </header>
        <main class="mg-area"></main>
        <div class="mg-toast" role="status"></div>
        <section class="mg-over mg-intro"><div class="mg-sheet"></div></section>
        <div class="mg-count" hidden></div>
        <section class="mg-over mg-result" hidden><div class="mg-sheet"></div></section>`;
      $(".mg-title", root).append(document.createTextNode(B.name), h("small", null, opt.name));
      $(".mg-score small", root).textContent = opt.scoreLabel || "점수";
      const muteBtn = $(".mg-mute", root);
      const setMute = () => { muteBtn.textContent = muted ? "🔇" : "🔊"; };
      setMute();
      muteBtn.addEventListener("click", () => { muted = !muted; setMute(); try { localStorage.setItem("dmu-mute", muted ? "1" : "0"); } catch (e) {} });

      // 시작 안내
      const intro = $(".mg-intro .mg-sheet", root);
      intro.append(hero(B), h("h1", null, opt.name), h("p", "mg-sub", `${B.name} · ${B.nickname}`));
      const how = h("ol", "mg-how"); opt.how.forEach((t) => how.appendChild(h("li", null, t))); intro.appendChild(how);
      if (opt.learnHint) intro.appendChild(h("p", "mg-learn", `🎓 ${opt.learnHint}`));
      if (PG && PG.isCleared(B.id)) intro.appendChild(h("p", "mg-next", "✅ 이미 클리어한 호관이에요. 연습 삼아 다시 해 봐요!"));
      const startBtn = h("button", "mg-btn primary mg-start", "▶ START"); startBtn.type = "button";
      intro.appendChild(startBtn);

      const area = $(".mg-area", root), bar = $(".mg-bar i", root), scoreEl = $(".mg-score span", root), toastEl = $(".mg-toast", root);
      let raf = 0, last = 0, ticks = [], toastT = 0;

      const ctx = {
        B, area, sfx, h, running: false, score: 0, timeLeft: opt.time || 0,
        addScore(n) { ctx.score = Math.max(0, ctx.score + n); scoreEl.textContent = ctx.score.toLocaleString(); },
        setScore(n) { ctx.score = n; scoreEl.textContent = typeof n === "number" ? n.toLocaleString() : n; },
        addTime(s) { if (opt.time) ctx.timeLeft = Math.max(0, Math.min(opt.time, ctx.timeLeft + s)); },
        setProgress(r) { bar.style.transform = `scaleX(${Math.max(0, Math.min(1, r))})`; bar.className = ""; },
        toast(msg, kind = "") {
          toastEl.textContent = msg; toastEl.className = `mg-toast ${kind}`; void toastEl.offsetWidth; toastEl.classList.add("show");
          clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 1700);
        },
        shake(el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); },
        onTick(fn) { ticks.push(fn); },
        win(msg) { finish(true, msg); },
        lose(msg) { finish(false, msg); },
      };

      function loop(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!ctx.running) return;
        if (opt.time) {
          ctx.timeLeft -= dt;
          const r = ctx.timeLeft / opt.time;
          bar.style.transform = `scaleX(${Math.max(0, r)})`;
          bar.className = r < 0.2 ? "danger" : r < 0.45 ? "warn" : "";
          if (ctx.timeLeft <= 0) { ctx.timeLeft = 0; (opt.onTimeUp || (() => ctx.lose("시간이 다 됐어요!")))(ctx); }
        }
        ticks.forEach((fn) => fn(dt, now));
        if (ctx.running) raf = requestAnimationFrame(loop);
      }

      // START 버튼 → 게임 화면 준비 → 3·2·1 → 시작
      let counting = false;
      function start() {
        if (counting) return;
        counting = true;
        cancelAnimationFrame(raf);
        ticks = []; area.innerHTML = ""; ctx.score = 0; scoreEl.textContent = "0"; ctx.timeLeft = opt.time || 0;
        bar.style.transform = "scaleX(1)"; bar.className = "";
        $(".mg-intro", root).hidden = true; $(".mg-result", root).hidden = true;
        ctx.running = false;
        opt.start(ctx);
        const cd = $(".mg-count", root);
        const steps = ["3", "2", "1", "START!"];
        let i = 0;
        const show = () => {
          cd.hidden = false; cd.textContent = steps[i];
          cd.classList.remove("pop"); void cd.offsetWidth; cd.classList.add("pop");
          sfx.beep(i < 3 ? 520 : 880, i < 3 ? 0.1 : 0.2, "triangle", 0.14);
          i++;
          if (i < steps.length) setTimeout(show, 600);
          else setTimeout(() => {
            cd.hidden = true; counting = false;
            ctx.running = true; last = performance.now(); raf = requestAnimationFrame(loop);
          }, 450);
        };
        show();
      }
      function showIntro() { $(".mg-result", root).hidden = true; $(".mg-intro", root).hidden = false; startBtn.focus(); }

      function finish(win, msg) {
        if (!ctx.running) return;
        ctx.running = false;
        cancelAnimationFrame(raf);
        if (win && PG) PG.markCleared(B.id);
        win ? sfx.win() : sfx.lose();
        setTimeout(() => showResult(win, msg), 500);
      }

      function showResult(win, msg) {
        const s = $(".mg-result .mg-sheet", root);
        s.innerHTML = ""; s.classList.toggle("win", !!win);
        s.append(h("p", "mg-emoji", win ? "🎉" : "😅"), h("h2", null, win ? `${B.name} 클리어!` : "아쉬워요!"), h("p", "mg-sub", msg || ""));
        const nine = (window.DMU_BUILDINGS || []).find((b) => b.unlock);
        if (win && nine && PG) {
          const st = PG.status(nine);
          s.appendChild(h("p", "mg-next", st.unlocked ? "⭐ 1~8호관을 다 깼어요! 히든 스테이지 9호관이 열렸어요!" : `🏁 9호관 해방까지 ${st.need - st.done}곳 남았어요 (${st.done}/${st.need})`));
        }
        const learned = (opt.learned && opt.learned(ctx, win)) || [];
        if (learned.length) {
          s.appendChild(h("p", "mg-sub", "🎓 오늘 알게 된 층"));
          const ul = h("ul", "mg-list");
          learned.forEach(([label, text]) => { const li = h("li"); li.append(h("b", null, label), h("span", null, text)); ul.appendChild(li); });
          s.appendChild(ul);
        }
        const row = h("div", "mg-row");
        const again = h("button", "mg-btn primary", win ? "한 번 더" : "다시 하기"); again.type = "button"; again.addEventListener("click", showIntro);
        const map = h("a", "mg-btn", "캠퍼스 지도"); map.href = `../index.html#${B.id}`;
        row.append(again, map); s.appendChild(row);
        $(".mg-result", root).hidden = false;
      }

      startBtn.addEventListener("click", start);
      window.__mg = ctx; // 자동 테스트용
      return ctx;
    },
    shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
})();
