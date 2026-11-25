import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
const hook = registerHooks({ resolve(s, c, next) {
  if (c.parentURL?.endsWith("/compose/protocol.ts") && s === "./options") return next("./options.ts", c);
  return next(s, c);
} });
const { isButtonOptions, copyOptions } = await import("./options.ts");
const { CHANNEL, parseMessage, isExpectedSender, PreviewSession, MAX_HELLO_ATTEMPTS } = await import("./protocol.ts");
hook.deregister();
const options = { text: "안녕 こんにちは 👋", enabled: true, theme: "light" };
const { defaultButtonOptions } = await import("../../data/compose/button.ts");
const envelope = (patch = {}) => ({ channel: CHANNEL, protocolVersion: 1, sessionId: "session", type: "READY", requestId: "hello", revision: 0, component: "button", ...patch });
const raw = (patch) => JSON.stringify(envelope(patch));

test("default options are valid and immutable", () => {
  assert.ok(isButtonOptions(defaultButtonOptions));
  assert.equal(defaultButtonOptions.enabled, true);
  assert.equal(defaultButtonOptions.theme, "light");
  assert.ok(Object.isFrozen(defaultButtonOptions));
});

test("options accept Unicode, empty and maximum-length strings; return an independent copy", () => {
  for (const text of [options.text, "", "a".repeat(120)]) assert.ok(isButtonOptions({ ...options, text }));
  const copy = copyOptions(options); copy.text = "changed"; assert.notEqual(copy.text, options.text);
});
for (const patch of [{ text: 1 }, { text: "a".repeat(121) }, { enabled: "true" }, { theme: "system" }, { extra: true }]) {
  test(`reject invalid options ${JSON.stringify(patch)}`, () => {
    assert.equal(isButtonOptions({ ...options, ...patch }), false);
    assert.throws(() => copyOptions({ ...options, ...patch }), TypeError);
  });
}
test("reject non-object options", () => { for (const x of [null, [], 1, "", {}]) assert.equal(isButtonOptions(x), false); });
test("message bounds, malformed JSON and protocol fields", () => {
  assert.ok(parseMessage(raw()));
  for (const x of [null, {}, "{", "null", "[]", " ".repeat(4097)]) assert.equal(parseMessage(x), null);
  for (const patch of [{ protocolVersion: 2 }, { channel: "other" }, { sessionId: "" }, { revision: -1 }, { revision: 1.5 }, { revision: 1 }, { component: "card" }, { type: "BAD" }, { options }]) assert.equal(parseMessage(raw(patch)), null);
  assert.ok(parseMessage(raw({ type: "SET_OPTIONS", options })));
  assert.equal(parseMessage(raw({ type: "SET_OPTIONS" })), null);
  assert.equal(parseMessage(raw({ type: "ERROR", error: { code: "FAIL", message: "x".repeat(201) } })), null);
});
test("sender requires both exact origin and exact non-null source", () => {
  const source = {};
  assert.ok(isExpectedSender({ origin: "http://localhost:3000", source }, "http://localhost:3000", source));
  assert.equal(isExpectedSender({ origin: "http://evil", source }, "http://localhost:3000", source), false);
  assert.equal(isExpectedSender({ origin: "http://localhost:3000", source: {} }, "http://localhost:3000", source), false);
  assert.equal(isExpectedSender({ origin: "x", source: null }, "x", null), false);
});
function setup() {
  let now = 0, id = 0; const timers = new Map(), sent = [], states = [];
  const clock = { now: () => now, set(fn, ms) { timers.set(++id, { fn, at: now + ms }); return id; }, clear(id) { timers.delete(id); } };
  const session = new PreviewSession("session", options, (s) => sent.push(JSON.parse(s)), (s) => states.push(s), clock);
  const tick = () => { const [id, t] = [...timers.entries()].sort((a,b) => a[1].at-b[1].at)[0] ?? []; if (!t) return; timers.delete(id); now=t.at; t.fn(); };
  session.start(); tick(); return { session, sent, states, timers, tick };
}
test("only latest options are sent after READY and repeated READY does not replay", () => {
  const s = setup(); s.session.update({ ...options, text: "one" }); s.session.update({ ...options, text: "two" });
  assert.deepEqual(s.sent.map(m => m.type), ["HELLO"]);
  s.session.receive(raw()); assert.equal(s.sent.at(-1).options.text, "two");
  s.session.receive(raw()); assert.equal(s.sent.length, 2);
});
test("rapid changes, stale session/revision/request responses and latest acknowledgement", () => {
  const s=setup(); s.session.receive(raw({ sessionId: "old" })); assert.equal(s.sent.length,1);
  s.session.receive(raw());
  for(let i=0;i<100;i++) s.session.update({ ...options, text: String(i) });
  const latest=s.sent.at(-1); assert.equal(latest.options.text,"99");
  s.session.receive(raw({ type:"APPLIED", requestId:"options_0", revision:0 })); assert.equal(s.timers.size,1);
  s.session.receive(raw({ ...latest, type:"APPLIED", options:undefined, requestId:"wrong" })); assert.equal(s.timers.size,1);
  s.session.receive(raw({ ...latest, type:"APPLIED", options:undefined })); assert.equal(s.timers.size,0); assert.equal(s.states.at(-1).phase,"applied");
});
test("bounded handshake timeout and cleanup", () => {
  const s=setup(); for(let i=0;i<MAX_HELLO_ATTEMPTS;i++) s.tick();
  assert.equal(s.sent.length,MAX_HELLO_ATTEMPTS); assert.equal(s.states.at(-1).phase,"error"); assert.equal(s.timers.size,0);
  s.session.receive(raw()); assert.equal(s.sent.length,MAX_HELLO_ATTEMPTS);
  const stopped=setup(); stopped.session.stop(); assert.equal(stopped.timers.size,0);
});
test("apply timeout and matching error response", () => {
  const s=setup(); s.session.receive(raw()); s.tick(); assert.equal(s.states.at(-1).phase,"error");
  const e=setup(); e.session.receive(raw({ type:"ERROR", error:{code:"BOOT",message:"Loading failed"} }));
  assert.equal(e.states.at(-1).message,"Loading failed"); assert.equal(e.timers.size,0);
});
