import { previewRegistry, type ComponentId, type PreviewOptions } from "./options";

export const CHANNEL = "ilsengga-compose-preview";
export const PROTOCOL_VERSION = 2;
export const MAX_MESSAGE_LENGTH = 4096; // UTF-16 code units; bounded before JSON.parse.
export const HELLO_INTERVAL_MS = 1500;
export const MAX_HELLO_ATTEMPTS = 20;
export const APPLY_TIMEOUT_MS = 10_000;
type MessageType = "HELLO" | "READY" | "SET_OPTIONS" | "APPLIED" | "ERROR";
export type PreviewMessage = {
  channel: typeof CHANNEL; protocolVersion: typeof PROTOCOL_VERSION;
  sessionId: string; type: MessageType; requestId: string; revision: number;
  component: ComponentId; options?: PreviewOptions;
  error?: { code: string; message: string };
};
const token = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(v);

export function parseMessage(raw: unknown): PreviewMessage | null {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) return null;
  try {
    const m = JSON.parse(raw);
    if (!m || typeof m !== "object" || Array.isArray(m) || m.channel !== CHANNEL ||
      m.protocolVersion !== PROTOCOL_VERSION || !Object.hasOwn(previewRegistry,m.component) || typeof m.component !== "string" ||
      !token(m.sessionId) || !token(m.requestId) || !Number.isSafeInteger(m.revision) || m.revision < 0 ||
      !["HELLO", "READY", "SET_OPTIONS", "APPLIED", "ERROR"].includes(m.type)) return null;
    if ((m.type === "HELLO" || m.type === "READY") && m.revision !== 0) return null;
    if (m.type === "SET_OPTIONS" ? !previewRegistry[m.component as ComponentId].validate(m.options) : m.options !== undefined) return null;
    if (m.type === "ERROR") {
      if (!m.error || !token(m.error.code) || typeof m.error.message !== "string" || m.error.message.length > 200) return null;
    } else if (m.error !== undefined) return null;
    return m as PreviewMessage;
  } catch { return null; }
}

export function isExpectedSender(event: { origin: string; source: unknown }, origin: string, source: unknown) {
  return source != null && event.origin === origin && event.source === source;
}

export type PreviewStatus = { phase: "loading" | "ready" | "applied" | "error"; message?: string; readyMs?: number };
type Clock = { now: () => number; set: (fn: () => void, ms: number) => unknown; clear: (id: unknown) => void };
const browserClock: Clock = {
  now: () => performance.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

// Owns transport timing, never UI state or the iframe. Testable with a deterministic clock.
export class PreviewSession {
  private component: ComponentId;
  private options: PreviewOptions;
  private revision = 0;
  private attempts = 0;
  private ready = false;
  private stopped = false;
  private started = false;
  private startedAt = 0;
  private timer: unknown;
  private pending = "";
  private sessionId: string;
  private send: (message: string) => void;
  private status: (status: PreviewStatus) => void;
  private clock: Clock;
  constructor(
    sessionId: string,
    options: PreviewOptions,
    send: (message: string) => void,
    status: (status: PreviewStatus) => void,
    clock: Clock = browserClock,
    component: ComponentId = "button",
  ) {
    this.component = component;
    this.options = previewRegistry[component].copy(options);
    this.sessionId = sessionId;
    this.send = send;
    this.status = status;
    this.clock = clock;
  }

  private envelope(type: MessageType, requestId: string, revision: number): PreviewMessage {
    return { channel: CHANNEL, protocolVersion: PROTOCOL_VERSION, sessionId: this.sessionId,
      type, requestId, revision, component: this.component };
  }
  start() {
    if (this.started || this.stopped) return;
    this.started = true;
    this.startedAt = this.clock.now();
    this.timer = this.clock.set(() => this.hello(), 0);
  }
  private hello() {
    if (this.stopped || this.ready) return;
    if (this.attempts++ >= MAX_HELLO_ATTEMPTS) return this.fail("미리보기 준비 시간이 초과되었습니다. 빌드와 정적 파일을 확인해주세요.");
    this.send(JSON.stringify(this.envelope("HELLO", "hello", 0)));
    this.timer = this.clock.set(() => this.hello(), HELLO_INTERVAL_MS);
  }
  update(options: PreviewOptions) {
    this.options = previewRegistry[this.component].copy(options);
    this.revision++;
    if (this.ready && !this.stopped) this.transmit();
  }
  private transmit() {
    this.clock.clear(this.timer);
    this.pending = `options_${this.revision}`;
    const message = { ...this.envelope("SET_OPTIONS", this.pending, this.revision), options: this.options };
    this.send(JSON.stringify(message));
    this.timer = this.clock.set(() => this.fail("미리보기에서 옵션 적용 응답이 없습니다."), APPLY_TIMEOUT_MS);
  }
  receive(raw: unknown) {
    if (this.stopped) return;
    const m = parseMessage(raw);
    if (!m || m.component !== this.component || m.sessionId !== this.sessionId) return;
    if (m.type === "READY" && m.requestId === "hello" && !this.ready) {
      this.ready = true;
      this.status({ phase: "ready", readyMs: this.clock.now() - this.startedAt });
      this.transmit();
    } else if (m.type === "APPLIED" && this.ready && m.requestId === this.pending && m.revision === this.revision) {
      this.clock.clear(this.timer);
      this.status({ phase: "applied" });
    } else if (m.type === "ERROR" && (
      (!this.ready && m.requestId === "hello" && m.revision === 0) ||
      (this.ready && m.requestId === this.pending && m.revision === this.revision))) {
      this.fail(m.error!.message);
    }
  }
  private fail(message: string) { this.stop(); this.status({ phase: "error", message }); }
  stop() { this.stopped = true; this.clock.clear(this.timer); }
}
