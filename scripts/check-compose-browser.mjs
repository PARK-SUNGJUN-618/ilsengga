// Dependency-free Chrome/Edge CDP check against the running local dev server.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const base = process.env.COMPOSE_TEST_URL || "http://127.0.0.1:3000";
if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname)) throw new Error("Browser checks must target localhost");
const executable = process.env.COMPOSE_BROWSER || path.join(process.env.ProgramFiles || "C:/Program Files", "Google/Chrome/Application/chrome.exe");
const profile = await mkdtemp(path.join(os.tmpdir(), "ilsengga-browser-"));
const output = fileURLToPath(new URL("../compose-preview/build/browser-check/", import.meta.url));
await mkdir(output, { recursive: true });
const browser = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { windowsHide: true, stdio: "ignore" });
let launchError;
browser.on("error", error => { launchError = error; });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
const errors = [], responses = [], metrics = [];
let phase = "normal";
try {
  let port;
  for (let i = 0; i < 100; i++) {
    if (launchError) throw launchError;
    try { port = (await readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]; break; } catch { await sleep(100); }
  }
  assert.ok(port, "Browser debug port available");
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  socket = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const m = JSON.parse(event.data);
    if (m.id) {
      const request = pending.get(m.id); if (!request) return;
      pending.delete(m.id); clearTimeout(request.timeout);
      if (m.error) request.reject(new Error(JSON.stringify(m.error))); else request.resolve(m.result);
    }
    if (m.method === "Runtime.exceptionThrown") errors.push({ phase, detail: m.params.exceptionDetails.text });
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push({ phase, detail: m.params.args.map(a => a.value ?? a.description).join(" ") });
    if (m.method === "Network.responseReceived") responses.push({ phase, url: m.params.response.url, status: m.params.response.status, mime: m.params.response.mimeType });
    if (m.method === "Network.loadingFailed") errors.push({ phase, detail: m.params.errorText });
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    const timeout = setTimeout(() => { pending.delete(n); reject(new Error(`CDP timeout: ${method}`)); }, 45000);
    pending.set(n, { resolve, reject, timeout }); socket.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async expression => {
    const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const until = async expression => {
    for (let i = 0; i < 300; i++) { if (await evaluate(expression)) return; await sleep(100); }
    throw new Error(`Condition timed out: ${expression}`);
  };
  const screenshot = async name => {
    const image = await call("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    await writeFile(path.join(output, name + ".png"), Buffer.from(image.data, "base64"));
  };
  await call("Runtime.enable"); await call("Page.enable"); await call("Network.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
  const version = await call("Browser.getVersion");
  const measure = async label => {
    await until("document.querySelector('[data-preview-phase]')?.dataset.previewPhase === 'applied'");
    metrics.push({ label, ...await evaluate(`(()=>{const f=document.querySelector('iframe').contentWindow;return {readyLabel:document.querySelector('[data-preview-phase]').textContent,iframeReadyMs:f.performance.getEntriesByName('compose-ready')[0]?.startTime,paint:f.performance.getEntriesByType('paint').map(x=>({name:x.name,ms:x.startTime})),resources:f.performance.getEntriesByType('resource').map(x=>({name:x.name,transferBytes:x.transferSize,encodedBytes:x.encodedBodySize,decodedBytes:x.decodedBodySize}))}})()`) });
  };
  if (process.env.COMPOSE_BENCH) {
    for (let i = 0; i < 5; i++) {
      await call("Network.clearBrowserCache");
      for (const label of ["cold", "warm"]) {
        await call("Page.navigate", { url: "about:blank" });
        await until("location.href === 'about:blank'");
        await call("Page.navigate", { url: base + "/developer/compose/button" });
        await measure(label);
        await screenshot(label + i);
        metrics.at(-1).captureMs = await evaluate("document.querySelector('iframe').contentWindow.performance.now()");
      }
    }
    await writeFile(path.join(output, "timings.json"), JSON.stringify(metrics));
    for (const label of ["cold", "warm"]) {
      const rows = metrics.filter(m => m.label === label);
      const median = fn => rows.map(fn).sort((a,b) => a-b)[2];
      console.log(label, median(m => m.iframeReadyMs), median(m => m.captureMs),
        median(m => m.resources.reduce((sum,r) => sum + r.transferBytes, 0)));
    }
  } else {
  await call("Network.clearBrowserCache");
  await call("Page.navigate", { url: base + "/developer/compose/button" }); await measure("cold");
  await screenshot("light");
  await call("Page.reload", { ignoreCache: false }); await measure("warm");
  const timeOrigin = await evaluate("document.querySelector('iframe').contentWindow.performance.timeOrigin");
  const wasmBefore = responses.filter(r => r.url.endsWith(".wasm")).length;
  await evaluate(`window.__previewReplies=[];window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===document.querySelector('iframe').contentWindow){try{window.__previewReplies.push(JSON.parse(e.data))}catch{}}});`);
  const editText = async text => evaluate(`(()=>{const t=document.querySelector('#button-text');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(t,${JSON.stringify(text)});t.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const change = async (id,value) => {
    await evaluate(`(()=>{
      window.__previewReplies.length=0;
      const el=document.getElementById(${JSON.stringify(id)});
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,${JSON.stringify(value)});
      el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
    })()`);
    await until("window.__previewReplies.some(m=>m.type==='APPLIED')");
  };
  await editText("Save 123 + & !?");
  await evaluate("document.querySelector('#enabled').focus()");
  for (const type of ["keyDown","keyUp"]) await call("Input.dispatchKeyEvent",{type,key:" ",code:"Space",windowsVirtualKeyCode:32});
  await until("!document.querySelector('#enabled').checked");
  await evaluate("document.querySelector('#enabled').click()");
  for (const variant of ["OutlinedButton","TextButton","FilledTonalButton","ElevatedButton","Button"]) {
    await change("variant",variant);
    assert.ok(await evaluate("document.querySelector('pre code').textContent").then(t=>t.includes("    "+variant+"(")));
    await sleep(200);
    await screenshot(variant);
  }
  await evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)");
  for(const [id,value] of Object.entries({containerColor:"#126742",weight:"700",fontSize:"20",radius:"6",border:"custom",borderWidth:"3",shadow:"custom",leading:"Add",trailing:"Check",spacing:"10"})) await change(id,value);
  await sleep(250);
  await screenshot("custom");
  await evaluate("document.querySelectorAll('details').forEach(d=>d.open=false)");
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='옵션 초기화').click()");
  await until("!document.querySelector('pre code').textContent.includes('ButtonGlyph')");
  await editText('변경 완료 · 完了 👋 "$name"');
  await evaluate("document.querySelector('input[type=checkbox]').click();const s=document.querySelector('#preview-theme');s.value='dark';s.dispatchEvent(new Event('change',{bubbles:true}));");
  await until("window.__previewReplies.some(m=>m.type==='APPLIED') && document.querySelector('pre code').textContent.includes('enabled = false')");
  await sleep(300); await screenshot("dark-disabled");
  assert.equal(await evaluate("document.querySelector('iframe').contentWindow.performance.timeOrigin"), timeOrigin, "Options do not reload iframe");
  assert.equal(responses.filter(r => r.url.endsWith(".wasm")).length, wasmBefore, "Options do not reload Wasm");
  await call("Browser.grantPermissions", { origin: base, permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
  await call("Page.bringToFront");
  await call("Emulation.setFocusEmulationEnabled", { enabled: true });
  const copied = await evaluate(`(async()=>{const previous=await navigator.clipboard.readText();try{[...document.querySelectorAll('button')].find(b=>b.textContent==='코드 복사').click();await new Promise(r=>setTimeout(r,500));return (await navigator.clipboard.readText()).replaceAll('\\r\\n','\\n')===document.querySelector('pre code').textContent.replaceAll('\\r\\n','\\n');}finally{await navigator.clipboard.writeText(previous)}})()`);
  assert.ok(await evaluate(`(async()=>{const previous=await navigator.clipboard.readText();try{
    document.querySelector('section[aria-label="Android Kotlin"] details').open=true;
    [...document.querySelectorAll("button")].find(b=>b.textContent==="Import 복사").click();
    await new Promise(r=>setTimeout(r,400));
    return (await navigator.clipboard.readText()).replaceAll('\\r','')===document.querySelector('details pre').textContent;
  }finally{await navigator.clipboard.writeText(previous)}})()`));
  assert.ok(copied, "Full code copied through Clipboard API");
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='옵션 초기화').click()");
  await until("document.querySelector('#preview-theme').value==='light' && document.querySelector('input[type=checkbox]').checked");
  await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(300); await screenshot("mobile");
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "No mobile horizontal overflow");
  const normalErrors = errors.filter(e => e.phase === "normal");
  assert.deepEqual(normalErrors, [], "No runtime, console or network failures");
  assert.ok(responses.filter(r => r.url.endsWith(".wasm")).every(r => r.status === 200 && r.mime === "application/wasm"));
  const scriptResponses = responses.filter(r => r.url.includes("/compose-preview/") && r.url.endsWith(".js"));
  assert.ok(scriptResponses.every(r => (r.status === 200 && /javascript/.test(r.mime)) || r.status === 304), JSON.stringify(scriptResponses));
  for (const route of ["/","/tools/salary","/food/sushi","/developer","/developer/compose"]) {
    await call("Page.navigate",{url:base+route});
    await until("location.pathname==="+JSON.stringify(route)+" && document.readyState==='complete'");
    await sleep(300);
    assert.equal(await evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/compose-preview/') || r.name.endsWith('.wasm'))"),false);
    if (route.startsWith("/developer")) {
      await screenshot(route.slice(1).replace("/","-"));
      await call("Input.dispatchKeyEvent",{type:"keyDown",key:"Tab",windowsVirtualKeyCode:9});
      assert.equal(await evaluate("document.activeElement.tagName"),"A");
    }
  }
  await call("Page.navigate", { url: base + "/" });
  await until("location.pathname==='/' && document.readyState==='complete'");
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/compose-preview/'))"), false);
  phase = "intentional-wasm-failure";
  await call("Network.setBlockedURLs", { urls: ["*.wasm"] });
  await call("Network.setCacheDisabled", { cacheDisabled: true });
  await call("Page.navigate", { url: base + "/developer/compose/button" });
  await until("document.querySelector('[data-preview-phase]')?.dataset.previewPhase==='error'");
  await editText("코드 생성 유지");
  await until("document.querySelector('pre code').textContent.includes('코드 생성 유지')");
  await screenshot("wasm-failure");
  const result = { version, metrics, copied, iframeNotReloaded: true, wasmFailureCodeGeneration: true, normalErrors,
    intentionalFailureErrors: errors.filter(e => e.phase !== "normal"), responses };
  await writeFile(path.join(output, "result.json"), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ browser: version.product, metrics, copied, iframeNotReloaded: true, wasmFailureCodeGeneration: true, output }, null, 2));
  }
  await call("Browser.close");
} finally {
  socket?.close();
  browser.kill();
}
