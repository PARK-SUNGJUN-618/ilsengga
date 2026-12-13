import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { readFileSync, readdirSync, writeFileSync, mkdirSync, mkdtempSync, lstatSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { syncPreview } from "./sync-compose-preview.mjs";
import { setTimeout as sleep } from "node:timers/promises";
import bootstrap from "./compose-release-bootstrap.json" with { type: "json" };

const base = "compose-preview/";
const build = base + "build/";
const dist = build + "dist/wasmJs/productionExecutable/";
const sha = b => createHash("sha256").update(b).digest("hex");
const fixed = ["index.html","preview-bridge.js","ilsengga-compose-preview.js","ilsengga-compose-preview.js.LICENSE.txt"];
const wasm = /^[a-f0-9]{20}\.wasm$/;
const limit = 20 * 1024 ** 2;

export function sourceHash() {
  const paths = ["build.gradle.kts","settings.gradle.kts","gradle.properties","gradlew","gradlew.bat",
    ...["gradle","src"].flatMap(dir => readdirSync(base+dir,{recursive:true,withFileTypes:true})
      .filter(e=>e.isFile()).map(e=>(e.parentPath+"/"+e.name).replaceAll("\\","/").slice(base.length)))];
  return sha(JSON.stringify(paths.sort().map(p=>{
    const bytes = readFileSync(base+p);
    return [p,sha(p.endsWith(".jar") ? bytes : bytes.toString().replaceAll("\r\n","\n"))];
  })));
}

export function unpack(bytes, digest) {
  if (bytes.length > limit || sha(bytes)!==digest) throw Error("Artifact SHA-256 mismatch");
  const {source,files} = JSON.parse(gunzipSync(bytes,{maxOutputLength:32*1024**2}));
  if (source !== sourceHash()) throw Error("Compose source mismatch");
  const names = Object.keys(files);
  const modules = names.filter(n=>wasm.test(n));
  if (modules.length!==2 || names.length!==6 || !fixed.every(n=>names.includes(n))) throw Error("Invalid file list");
  const result = new Map();
  let total = 0;
  for (const name of names) {
    const data = Buffer.from(files[name],"base64");
    total += data.length;
    if (!data.length || total > limit || data.toString("base64")!==files[name]) throw Error("Invalid size or encoding");
    if (wasm.test(name) && !WebAssembly.validate(data)) throw Error("Invalid Wasm");
    result.set(name,data);
  }
  const html = result.get("index.html").toString();
  if (!html.includes("noindex, nofollow") || !fixed.slice(1,3).every(n=>html.includes('src="./'+n+'"')) ||
      !modules.every(n=>result.get(fixed[2]).includes(n))) throw Error("Inconsistent preview references");
  return result;
}

export function pack() {
  const files = {};
  for (const name of readdirSync(dist).sort()) {
    if (name==="composeResources" && !readdirSync(dist+name,{recursive:true,withFileTypes:true}).some(e=>!e.isDirectory())) continue;
    if (!lstatSync(dist+name).isFile()) throw Error("Unexpected directory or link");
    if (name===fixed[2]+".map") continue;
    if (!fixed.includes(name) && !wasm.test(name)) throw Error("Unexpected asset");
    files[name]=readFileSync(dist+name).toString("base64");
  }
  return gzipSync(JSON.stringify({source:sourceHash(),files}));
}

export const repository = "PARK-SUNGJUN-618/ilsengga";
export function releaseTag(source = sourceHash()) {
  if (!/^[a-f0-9]{64}$/.test(source)) throw Error("Invalid source fingerprint");
  return bootstrap[source] ? "compose-"+bootstrap[source] : "compose-src-"+source;
}

function parseDigest(checksum, pin) {
  const digest = /^([a-f0-9]{64})  preview\.json\.gz\r?\n?$/.exec(checksum.toString())?.[1];
  if (!digest || (pin && digest !== pin)) throw Error("Invalid release SHA-256");
  return digest;
}

export function verifyCandidate(bytes, checksum, pin) {
  const digest = parseDigest(checksum,pin);
  return {digest, files: unpack(bytes,digest)};
}

async function download(tag, name, timeout = 90000) {
  const url = "https://github.com/"+repository+"/releases/download/"+tag+"/"+name;
  const response = await fetch(url,{signal:AbortSignal.timeout(timeout)});
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(Error(name+" HTTP "+response.status), {status:response.status});
  }
  if (!response.url.startsWith("https://")) throw Error("Invalid release URL");
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > (name==="preview.sha256" ? 128 : limit)) throw Error("Oversized release");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function resolveRelease({get=download, now=()=>performance.now(), wait=sleep,
  maxWait=600000}={}) {
  const source = sourceHash();
  const tag = releaseTag(source);
  const remaining = () => Math.ceil(maxWait - (now() - start));
  const start = now();
  let delay = 10000;
  let lastError;
  console.log("Compose source", source, "release", tag);
  while (remaining() > 0) {
    try {
      const checksum = await get(tag,"preview.sha256",Math.min(90000,remaining()));
      parseDigest(checksum,bootstrap[source]);
      if (remaining() <= 0) break;
      const bytes = await get(tag,"preview.json.gz",Math.min(90000,remaining()));
      if (remaining() <= 0) break;
      return verifyCandidate(bytes,checksum,bootstrap[source]);
    } catch (error) {
      if (![404,408,429,500,502,503,504].includes(error.status) &&
          error.name !== "TimeoutError" && !(error instanceof TypeError && error.cause)) throw error;
      lastError = error;
      console.warn("Waiting for",tag,error.message);
      await wait(Math.max(0,Math.min(delay,remaining())));
      delay = Math.min(30000,delay+10000);
    }
  }
  throw Error("Timed out waiting for "+tag+". Check Prepare Compose release in GitHub Actions, rerun the failed job and redeploy this commit in Vercel.", {cause:lastError});
}

async function main(mode) {
  if (mode==="resolve") {
    const {files,digest} = await resolveRelease();
    return install(files,digest);
  }
  if (!["pack","local","fetch"].includes(mode)) throw Error("Expected pack, local, resolve or fetch");
  const pin = process.env.COMPOSE_RELEASE_SHA256;
  if (mode==="fetch" && !/^[a-f0-9]{64}$/.test(pin ?? "")) throw Error("Missing or invalid COMPOSE_RELEASE_SHA256");
  const bytes = mode==="fetch" ? await download("compose-"+pin,"preview.json.gz") : pack();
  const digest = mode==="fetch" ? pin : sha(bytes);
  const files = unpack(bytes,digest);
  mkdirSync(build,{recursive:true});
  console.log("SHA-256",digest,"bytes",bytes.length);
  for (const [name,data] of files) console.log(name,data.length);
  if (mode==="pack") {
    writeFileSync(build+"preview.json.gz",bytes);
    writeFileSync(build+"preview.sha256",digest+"  preview.json.gz\n");
    return;
  }
  return install(files,digest);
}

async function install(files,digest) {
  mkdirSync(build,{recursive:true});
  console.log("Installing verified Compose SHA-256",digest);
  const stage = mkdtempSync(build+"validated-");
  for (const [name,data] of files) writeFileSync(stage+"/"+name,data,{flag:"wx"});
  console.log(await syncPreview(process.cwd(),"sync",stage,"v1-"+digest));
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main(process.argv[2]);
