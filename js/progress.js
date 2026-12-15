/* 클리어 기록 & 잠금 해제
 * - 어떤 호관 게임을 깼는지 이 기기(브라우저)에 저장해요.
 * - 9호관처럼 unlock.requires 가 있는 건물은 그 호관들을 다 깨야 열려요.
 * 테스트용:
 *   개발자 코드 → 지도 화면 '이어하기 코드' 칸에 넣으면 이 기기에서 1~8호관 클리어 처리 (9호관 바로 열림)
 *                 코드 자체는 저장소에 없고, 맞는지 확인용 해시(SHA-256)만 있어요.
 *   index.html#reset → 이 기기 클리어 기록 지우기
 * 온라인 저장(js/config.js 에 Supabase 값이 있을 때):
 *   - 기기마다 "이어하기 코드"(8글자)가 생기고, 클리어하면 서버에도 저장돼요.
 *   - 다른 기기에서 그 코드를 입력하면 클리어 기록을 불러와 합쳐요. (서버 기록은 지워지지 않아요)
 */
(function () {
  const KEY = "dmu-cleared-v1";
  const read = () => {
    try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]").map(String)); }
    catch (e) { return new Set(); }
  };
  const write = (set) => { try { localStorage.setItem(KEY, JSON.stringify([...set])); } catch (e) {} };

  const P = {
    cleared: read,
    isCleared: (id) => read().has(String(id)),
    markCleared(id) { const s = read(); s.add(String(id)); write(s); P.push(); },
    // 잠금 조건 확인: { unlocked, done, need }
    status(b) {
      const req = (b.unlock && b.unlock.requires) || [];
      const s = read();
      const done = req.filter((id) => s.has(String(id))).length;
      return { unlocked: done >= req.length, done, need: req.length, requires: req };
    },
    unlockAll() { write(new Set((window.DMU_BUILDINGS || []).map((b) => String(b.id)))); },
    reset() { write(new Set()); },
    // 개발자 코드 확인 (맞으면 이 기기에서만 전부 클리어 처리)
    async tryDevCode(raw) {
      const v = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (v.length < 10 || !(window.crypto && crypto.subtle)) return false;
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
      const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hex !== DEV_HASH) return false;
      P.unlockAll();
      return true;
    },

    // ---------- 온라인 이어하기 ----------
    online: () => !!(window.DMU_ONLINE && window.DMU_ONLINE.enabled),
    code(create) {
      let c = null;
      try { c = localStorage.getItem(CODE_KEY); } catch (e) {}
      if (!c && create) {
        const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 I, O, 0, 1 빼기
        const r = new Uint32Array(8); crypto.getRandomValues(r);
        c = [...r].map((n) => A[n % A.length]).join("");
        try { localStorage.setItem(CODE_KEY, c); } catch (e) {}
      }
      return c;
    },
    // 이 기기 기록을 서버에 올리기 (서버에서 합쳐진 결과로 로컬도 맞추기)
    async push() {
      if (!P.online()) return false;
      const local = [...read()];
      if (!local.length && !P.code(false)) return false;
      try {
        const merged = await window.DMU_ONLINE.rpc("save_progress", { p_code: P.code(true), p_cleared: local }, 8000, true);
        return mergeIn(merged);
      } catch (e) { return false; }
    },
    // 서버 기록 가져와 합치기. 새로 생긴 게 있으면 true
    async pull() {
      if (!P.online() || !P.code(false)) return false;
      try { return mergeIn(await window.DMU_ONLINE.rpc("load_progress", { p_code: P.code(false) })); }
      catch (e) { return false; }
    },
    // 다른 기기의 코드 입력 → { ok, msg }
    async useCode(raw) {
      const code = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) return { ok: false, msg: "코드는 8글자예요 (영문 대문자 + 숫자)" };
      if (!P.online()) return { ok: false, msg: "지금은 온라인 저장이 꺼져 있어요" };
      try {
        const got = await window.DMU_ONLINE.rpc("load_progress", { p_code: code });
        if (!got) return { ok: false, msg: "그 코드로 저장된 기록이 없어요" };
        try { localStorage.setItem(CODE_KEY, code); } catch (e) {}
        mergeIn(got);
        await P.push();
        return { ok: true, msg: `불러왔어요! ${read().size}개 호관 클리어` };
      } catch (e) { return { ok: false, msg: "서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요" }; }
    },
  };
  const CODE_KEY = "dmu-sync-code";
  const DEV_HASH = "faa65e341d0950ff60f495a53331f5b497b78f33f5b78c075714e4eda40ec491";
  function mergeIn(list) {
    if (!Array.isArray(list)) return false;
    const s = read(); const before = s.size;
    list.forEach((x) => s.add(String(x)));
    if (s.size !== before) { write(s); return true; }
    return false;
  }

  // 주소로 테스트 명령 실행
  const cmd = location.hash.slice(1);
  if (cmd === "reset") { P.reset(); history.replaceState(null, "", location.pathname); }

  window.DMU_PROGRESS = P;
})();
