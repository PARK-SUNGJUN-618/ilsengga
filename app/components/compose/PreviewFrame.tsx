"use client";

import { useEffect, useRef, useState } from "react";
import { previewRegistry, type ComponentId, type PreviewOptions } from "@/lib/compose/options";
import { isExpectedSender, PreviewSession, type PreviewStatus } from "@/lib/compose/protocol";

export default function PreviewFrame({ options, component = "button" }: { options: PreviewOptions; component?: ComponentId }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const session = useRef<PreviewSession | null>(null);
  const initial = useRef(options);
  const [status, setStatus] = useState<PreviewStatus>({ phase: "loading" });
  const [readyMs, setReadyMs] = useState<number | null>(null);
  useEffect(() => {
    const target = frame.current?.contentWindow;
    if (!target) return;
    const origin = window.location.origin;
    const transport = new PreviewSession(crypto.randomUUID(), initial.current,
      (message) => target.postMessage(message, origin),
      (next) => { setStatus(next); if (next.readyMs !== undefined) setReadyMs(next.readyMs); }, undefined, component);
    session.current = transport;
    const receive = (event: MessageEvent) => {
      if (isExpectedSender(event, origin, target)) transport.receive(event.data);
    };
    window.addEventListener("message", receive);
    transport.start();
    return () => { transport.stop(); session.current = null; window.removeEventListener("message", receive); };
  }, [component]);
  useEffect(() => { session.current?.update(options); }, [options]);
  return (
    <section aria-label="Compose 미리보기" className="rounded-xl border bg-white p-4">
      <div role="status" aria-live="polite" className="mb-3 text-sm text-gray-600" data-preview-phase={status.phase}>
        {status.phase === "loading" ? "미리보기를 준비하고 있습니다…" : status.phase === "error" ? status.message : "미리보기 연결됨"}
        {readyMs !== null && <span className="ml-2">READY: {Math.round(readyMs)}ms</span>}
      </div>
      <iframe ref={frame} src={process.env.NEXT_PUBLIC_COMPOSE_FRAME} title={previewRegistry[component].title}
        className="h-72 w-full rounded-lg border" />
      {status.phase === "error" && <p className="mt-3 text-sm text-gray-600">미리보기를 사용할 수 없어도 옵션과 코드 생성은 계속 사용할 수 있습니다.</p>}
    </section>
  );
}
