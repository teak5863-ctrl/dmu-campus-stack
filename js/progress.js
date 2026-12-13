/* 클리어 기록 & 잠금 해제
 * - 어떤 호관 게임을 깼는지 이 기기(브라우저)에 저장해요.
 * - 9호관처럼 unlock.requires 가 있는 건물은 그 호관들을 다 깨야 열려요.
 * 테스트용 주소:
 *   index.html#unlock-all  → 모든 호관 클리어 처리 (9호관 바로 열림)
 *   index.html#reset       → 클리어 기록 지우기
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
    markCleared(id) { const s = read(); s.add(String(id)); write(s); },
    // 잠금 조건 확인: { unlocked, done, need }
    status(b) {
      const req = (b.unlock && b.unlock.requires) || [];
      const s = read();
      const done = req.filter((id) => s.has(String(id))).length;
      return { unlocked: done >= req.length, done, need: req.length, requires: req };
    },
    unlockAll() { write(new Set((window.DMU_BUILDINGS || []).map((b) => String(b.id)))); },
    reset() { write(new Set()); },
  };

  // 주소로 테스트 명령 실행
  const cmd = location.hash.slice(1);
  if (cmd === "unlock-all") { P.unlockAll(); history.replaceState(null, "", location.pathname); }
  if (cmd === "reset") { P.reset(); history.replaceState(null, "", location.pathname); }

  window.DMU_PROGRESS = P;
})();
