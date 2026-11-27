import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, writeFile, readFile, rm, access } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { syncPreview } from "./sync-compose-preview.mjs";
async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "ilsengga-sync-test-"));
  t.after(() => rm(root, { recursive: true })); // Exact mkdtemp-owned test directory.
  const source=path.join(root,"compose-preview/build/dist/wasmJs/productionExecutable");
  await mkdir(source,{recursive:true});
  await writeFile(path.join(source,"index.html"),'<meta name="robots" content="noindex">');
  await writeFile(path.join(source,"app.js"),"hello"); await writeFile(path.join(source,"old.wasm"),"wasm");
  return {root,source,target:path.join(root,"public/compose-preview")};
}
test("sync replaces an owned generation completely, reports sizes and removes safely",async t=>{
  const f=await fixture(t); const result=await syncPreview(f.root); assert.equal(result.files,3);assert.equal(result.wasmBytes,4);
  await rm(path.join(f.source,"old.wasm"));await writeFile(path.join(f.source,"new.wasm"),"new wasm");
  await syncPreview(f.root);await assert.rejects(access(path.join(f.target,"old.wasm")));
  await assert.rejects(syncPreview(f.root,"check-absent"));
  await syncPreview(f.root,"remove");assert.deepEqual(await syncPreview(f.root,"check-absent"),{absent:true});
});
test("incomplete new build preserves the previous generation",async t=>{
  const f=await fixture(t);await syncPreview(f.root);await rm(path.join(f.source,"old.wasm"));
  await assert.rejects(syncPreview(f.root),/Incomplete/);assert.equal(await readFile(path.join(f.target,"old.wasm"),"utf8"),"wasm");
});
test("user files and changed generated files are never overwritten or removed",async t=>{
  const f=await fixture(t);await syncPreview(f.root);await writeFile(path.join(f.target,"personal.txt"),"keep");
  await assert.rejects(syncPreview(f.root),/user-added/);await assert.rejects(syncPreview(f.root,"remove"),/user-added/);
  assert.equal(await readFile(path.join(f.target,"personal.txt"),"utf8"),"keep");
});
test("refuse an existing directory without ownership marker",async t=>{
  const f=await fixture(t);await mkdir(f.target,{recursive:true});await writeFile(path.join(f.target,"mine"),"keep");
  await assert.rejects(syncPreview(f.root),/unowned/);
});
