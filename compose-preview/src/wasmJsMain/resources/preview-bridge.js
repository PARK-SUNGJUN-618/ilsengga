/* Fixed transport adapter. No user code is evaluated; Kotlin receives primitives only. */
(() => {
  "use strict";
  const channel = "ilsengga-compose-preview";
  const origin = window.location.origin;
  let hello = null, current = null, apply = null, ready = false, failure = null, revision = -1;
  const token = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(s);
  const object = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
  const validOptions = (o) => object(o) && Object.keys(o).length === 3 &&
    typeof o.text === "string" && o.text.length <= 120 && typeof o.enabled === "boolean" &&
    (o.theme === "light" || o.theme === "dark");
  function reply(request, type, error) {
    if (!request) return;
    const m = { channel, protocolVersion: 1, sessionId: request.sessionId, type,
      requestId: request.requestId, revision: request.revision, component: "button" };
    if (error) m.error = error;
    window.parent.postMessage(JSON.stringify(m), origin);
  }
  function fail() {
    failure = { code: "PREVIEW_FAILED", message: "Compose 초기화 또는 리소스 로딩에 실패했습니다." };
    reply(current || hello, "ERROR", failure);
  }
  function receive(event) {
    if (event.origin !== origin || event.source !== window.parent ||
      typeof event.data !== "string" || event.data.length > 4096) return;
    let m;
    try { m = JSON.parse(event.data); } catch { return; }
    if (!object(m) || m.channel !== channel || m.protocolVersion !== 1 || m.component !== "button" ||
      !token(m.sessionId) || !token(m.requestId) || !Number.isSafeInteger(m.revision) || m.revision < 0 ||
      m.error !== undefined) return;
    if (hello && m.sessionId !== hello.sessionId) return;
    if (m.type === "HELLO" && m.revision === 0 && m.options === undefined) {
      hello = m;
      if (failure) reply(m, "ERROR", failure);
      else if (ready) reply(m, "READY");
      return;
    }
    if (m.type !== "SET_OPTIONS" || !hello || !ready || failure || m.revision <= revision) return;
    if (!validOptions(m.options)) {
      reply(m, "ERROR", { code: "INVALID_OPTIONS", message: "Button 옵션 형식이 올바르지 않습니다." });
      return;
    }
    try {
      current = m;
      apply(m.options.text, m.options.enabled, m.options.theme);
      revision = m.revision;
      reply(m, "APPLIED"); // State acceptance only, not a paint acknowledgement.
    } catch { fail(); }
  }
  const api = Object.freeze({
    attach(callback) { apply = callback; },
    ready() {
      if (!apply || failure || ready) return;
      ready = true;
      performance.mark("compose-ready");
      reply(hello, "READY");
    },
  });
  window.ilsenggaPreview = api;
  window.addEventListener("message", receive);
  window.addEventListener("error", fail, true);
  window.addEventListener("unhandledrejection", fail);
  window.addEventListener("pagehide", () => {
    window.removeEventListener("message", receive);
    window.removeEventListener("error", fail, true);
    window.removeEventListener("unhandledrejection", fail);
    apply = null;
  }, { once: true });
})();
