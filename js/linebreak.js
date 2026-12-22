/* 설명 글 줄바꿈 도우미
 * 문장이 끝나는 곳(. ! ? 다음 칸)에서 다음 줄로 넘겨서 읽기 쉽게 해요.
 * 예) "6개 층을 끝까지 쌓으면 클리어! 쌓는 층마다 …" → "…클리어!" 다음에 줄바꿈
 * 아래 SEL 에 적힌 설명 글에만 적용돼요. 글이 나중에 바뀌어도 자동으로 다시 적용돼요.
 */
(function () {
  const SEL = [
    ".lead", ".summary", ".tip", ".note", ".sync-sub", ".save-note", ".sync-msg", ".lb-fine", ".map-hint",
    ".sub", ".fine", ".data-note",
    ".mg-sub", ".mg-how li", ".mg-learn", ".mg-next",
  ].join(",");
  // 문장 끝 기호 뒤에 띄어쓰기가 있으면 그 띄어쓰기를 줄바꿈으로 (괄호·따옴표로 닫히는 경우도 포함)
  const RX = /([.!?…][)"'”’]?)[ \u00a0]+(?=\S)/g;
  function fix(el) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walk.nextNode())) {
      const t = n.nodeValue.replace(RX, "$1\n");
      if (t !== n.nodeValue) n.nodeValue = t;
    }
  }
  function scan(root) {
    if (!(root instanceof Element)) return;
    if (root.matches(SEL)) fix(root);
    root.querySelectorAll(SEL).forEach(fix);
    const up = root.parentElement && root.parentElement.closest(SEL);
    if (up) fix(up);
  }
  const run = () => {
    scan(document.body);
    new MutationObserver((ms) => ms.forEach((m) => {
      if (m.type === "characterData") { const e = m.target.parentElement; if (e && e.closest(SEL)) fix(e.closest(SEL)); }
      else m.addedNodes.forEach((a) => (a.nodeType === 3 ? a.parentElement && scan(a.parentElement) : scan(a)));
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", run) : run();
})();
