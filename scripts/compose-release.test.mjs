import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { existsSync } from "node:fs";
import { pack, unpack, releaseTag, resolveRelease, verifyCandidate } from "./compose-release.mjs";
import bootstrap from "./compose-release-bootstrap.json" with {type:"json"};

test("select the pinned legacy release or the exact new source",()=>{
  const [source,pin] = Object.entries(bootstrap)[0];
  assert.equal(releaseTag(source),"compose-"+pin);
  assert.equal(releaseTag("a".repeat(64)),"compose-src-"+"a".repeat(64));
  assert.throws(()=>releaseTag("latest"));
});

test("retry only transient failures and stop after ten minutes",async()=>{
  let elapsed=0, calls=0;
  await assert.rejects(resolveRelease({
    now:()=>elapsed, wait:ms=>{elapsed+=ms;},
    get:()=>{calls++; throw Object.assign(Error("pending"),{status:calls===1?503:404});}
  }),/Timed out.*redeploy/);
  assert.equal(elapsed,600000);
  assert.equal(calls,21);
});

test("reject a malformed checksum and forbidden downloads immediately",async()=>{
  for (const get of [()=>Buffer.from("bad"),()=>{throw Object.assign(Error("Forbidden"),{status:403});}]) {
    await assert.rejects(resolveRelease({get,wait:()=>assert.fail()}),/SHA-256|Forbidden/);
  }
});

const hash = data => createHash("sha256").update(data).digest("hex");
test("verify the exact archive, source and checksum filename",()=>{
  const bytes=gzipSync(JSON.stringify({source:"other"}));
  const sum=hash(bytes)+"  preview.json.gz\n";
  assert.throws(()=>verifyCandidate(bytes,sum),/source mismatch/);
  assert.throws(()=>verifyCandidate(bytes,sum,"0".repeat(64)),/SHA-256/);
  assert.throws(()=>verifyCandidate(bytes,sum.replace("json","js")),/SHA-256/);
  assert.throws(()=>verifyCandidate(Buffer.from("wrong"),sum),/SHA-256/);
});
test("reject untrusted archive before decompression",()=>{
  assert.throws(()=>unpack(Buffer.from("invalid"),"0".repeat(64)),/SHA-256/);
});
test("validate production modules and reject mixed releases", {
  skip: !existsSync("compose-preview/build/dist/wasmJs/productionExecutable/index.html")
},()=>{
  const bytes=pack();
  assert.equal(unpack(bytes,hash(bytes)).size,6);
  for (const mutate of [a=>delete a.files["index.html"],a=>a.source="stale",
    a=>a.files["../bad"]="YQ==",a=>a.files["ilsengga-compose-preview.js"]="YQ=="]) {
    const data=JSON.parse(gunzipSync(bytes));
    mutate(data);
    const changed=gzipSync(JSON.stringify(data));
    assert.throws(()=>unpack(changed,hash(changed)));
  }
});
