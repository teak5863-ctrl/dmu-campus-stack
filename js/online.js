/* Supabase 함수(rpc) 호출 도우미. 설정이 비어 있으면 DMU_ONLINE.enabled = false 예요. */
(function () {
  const C = window.DMU_CONFIG || {};
  const url = (C.supabaseUrl || "").trim().replace(/\/+$/, "");
  const key = (C.supabaseKey || "").trim();
  const enabled = /^https:\/\//.test(url) && key.length > 20 && !/^sb_secret_/.test(key);
  async function rpc(fn, args, timeoutMs = 8000, keepalive = false) {
    if (!enabled) throw new Error("offline");
    const headers = { "Content-Type": "application/json", apikey: key };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`; // 예전 anon 키 방식
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(args || {}), signal: ctl.signal, keepalive });
      if (!res.ok) {
        let body = null; try { body = await res.json(); } catch (e) {}
        const err = new Error((body && body.message) || `${fn} ${res.status}`);
        err.server = true; err.detail = body && body.details; // 서버가 거절한 것 (연결 문제 아님)
        throw err;
      }
      return await res.json();
    } finally { clearTimeout(t); }
  }
  window.DMU_ONLINE = { enabled, rpc };
})();
