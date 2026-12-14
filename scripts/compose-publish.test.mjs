import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { available, publish } from "./compose-publish.mjs";
import { pack, releaseTag, resolveRelease } from "./compose-release.mjs";

const hash = bytes=>createHash("sha256").update(bytes).digest("hex");

test("never replace a missing bootstrap release",async()=>{
  await assert.rejects(available("compose-"+"0".repeat(64),async()=>null),/bootstrap/);
});

test("new fingerprint: verify and publish draft once, then resolve exact files",async t=>{
  const original = process.cwd();
  const root = mkdtempSync(join(tmpdir(),"compose-test-"));
  t.after(()=>{process.chdir(original); rmSync(root,{recursive:true,force:true});});
  process.chdir(root);
  const base="compose-preview/";
  const dist=base+"build/dist/wasmJs/productionExecutable/";
  for (const dir of [base+"src",base+"gradle",dist]) mkdirSync(dir,{recursive:true});
  for (const file of ["build.gradle.kts","settings.gradle.kts","gradle.properties","gradlew","gradlew.bat"])
    writeFileSync(base+file,"test");
  const wasm=["a","b"].map(c=>c.repeat(20)+".wasm");
  for (const name of wasm) writeFileSync(dist+name,Buffer.from("0061736d01000000","hex"));
  writeFileSync(dist+"preview-bridge.js","bridge");
  writeFileSync(dist+"ilsengga-compose-preview.js.LICENSE.txt","license");
  writeFileSync(dist+"ilsengga-compose-preview.js",wasm.join(" "));
  writeFileSync(dist+"index.html",'noindex, nofollow src="./preview-bridge.js" src="./ilsengga-compose-preview.js"');
  const tag=releaseTag(), bytes=pack(), commit="a".repeat(40);
  const checksum=Buffer.from(hash(bytes)+"  preview.json.gz\n");
  const candidate={tag,bytes,checksum,commit};
  const assets=new Map();
  let live=false, drafts=0, reads=0, bad=true, pending=false;
  const api=async(url,method,data)=>{
    if (url.includes("?per_page=")) return pending?[{draft:true,tag_name:tag}]:[];
    if (!method) return live?{tag_name:tag,draft:false}:null;
    if (method==="PATCH") {
      assert.equal(assets.size,2);
      assert.equal(data.draft,false);
      live=true;
      return {draft:false,tag_name:tag};
    }
    if (url.endsWith("/releases")) {
      assert.equal(data.target_commitish,commit);
      assert.equal(data.draft,true);
      pending=true;
      return {id:++drafts,...data};
    }
    const name=new URL(url).searchParams.get("name");
    assets.set(name,data);
    return {name,state:"uploaded",size:data.length,digest:bad?"invalid":"sha256:"+hash(data)};
  };
  const resolve=()=>resolveRelease({wait:()=>{},get:(key,name)=>{
    assert.equal(key,tag);
    assert.ok(live);
    if (++reads===1) throw Object.assign(Error("pending"),{status:404});
    return assets.get(name);
  }});
  await assert.rejects(publish(candidate,api,resolve),/asset verification/);
  assert.equal(live,false);
  await assert.rejects(publish(candidate,api,resolve),/unfinished draft/);
  assert.equal(drafts,1);
  pending=false; // simulate manual recovery after inspecting the failed draft
  bad=false;
  await publish(candidate,api,resolve);
  assert.equal(reads,3);
  await publish(candidate,api,resolve);
  assert.equal(drafts,2);
  assert.equal(reads,5);
  writeFileSync(base+"src/Button.kt","changed");
  assert.notEqual(releaseTag(),tag);
  await assert.rejects(publish(candidate,api,resolve),/unexpected release target/);
});
