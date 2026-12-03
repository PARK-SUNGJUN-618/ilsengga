import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../../compose-preview/src/wasmJsMain/resources/preview-bridge.js", import.meta.url), "utf8");
function setup() {
  const listeners = new Map(), replies = [], applied = [];
  const parent = { postMessage(data, origin) { replies.push({ ...JSON.parse(data), origin }); } };
  const window = { parent, location: { origin: "http://localhost:3000" },
    addEventListener(name, fn) { listeners.set(name, fn); }, removeEventListener(name) { listeners.delete(name); } };
  // Execute only our fixed transport source in an isolated test context.
  vm.runInNewContext(source, { window, performance: { mark() {} } });
  window.ilsenggaPreview.attach((...args) => applied.push(args));
  const send = (patch = {}, eventPatch = {}) => listeners.get("message")?.({ origin: window.location.origin, source: parent,
    data: JSON.stringify({ channel: "ilsengga-compose-preview", protocolVersion: 2, sessionId: "session", requestId: "hello", type: "HELLO", revision: 0, component: "button", ...patch }), ...eventPatch });
  return { window, listeners, replies, applied, send };
}
const options = { text: "안녕 👋", enabled: false, theme: "dark" };
test("child waits for Compose ready, applies options and acknowledges", () => {
  const s=setup(); s.send(); assert.equal(s.replies.length,0); s.window.ilsenggaPreview.ready();
  assert.equal(s.replies[0].type,"READY"); assert.equal(s.replies[0].origin,"http://localhost:3000");
  s.send({ type:"SET_OPTIONS", requestId:"options_1", revision:1, options });
  assert.deepEqual(structuredClone(s.applied),[[options]]); assert.equal(s.replies.at(-1).type,"APPLIED");
});
test("child rejects malformed, oversized, wrong-origin/source/version and stale-session messages", () => {
  const s=setup(); s.window.ilsenggaPreview.ready();
  for(const data of ["{","null","[]"," ".repeat(4097),{}]) s.send({}, {data});
  s.send({}, {origin:"http://evil"}); s.send({}, {source:{}}); s.send({protocolVersion: 1}); assert.equal(s.replies.length,0);
  s.send(); s.send({ sessionId:"old" }); assert.equal(s.replies.length,1);
  s.send({ type:"SET_OPTIONS",requestId:"options_2",revision:2,options });
  s.send({ type:"SET_OPTIONS",requestId:"options_1",revision:1,options }); assert.equal(s.applied.length,1);
});
test("child rejects invalid options, reports boot failures and removes listeners", () => {
  const s=setup(); s.send(); s.window.ilsenggaPreview.ready();
  s.send({type:"SET_OPTIONS",revision:1,options:{...options,enabled:"false"}});
  assert.equal(s.replies.at(-1).error.code,"INVALID_OPTIONS"); assert.equal(s.applied.length,0);
  s.listeners.get("pagehide")(); assert.equal(s.listeners.has("message"),false);
  const failed=setup(); failed.listeners.get("error")(); failed.send();
  assert.equal(failed.replies[0].type,"ERROR");
});

test("reject inconsistent styles and out-of-range values", () => {
  for (const patch of [{width:0},{weight:450},{border:"custom"},{variant:"Other"},{spacing:4},{flat:true,elevation:4},{iconColor:"red",leading:"Add"}]) {
    const s = setup();
    s.send();
    s.window.ilsenggaPreview.ready();
    s.send({type:"SET_OPTIONS",revision:1,options:{...options,...patch}});
    assert.equal(s.replies.at(-1).error.code, "INVALID_OPTIONS");
  }
});
