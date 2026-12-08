import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { existsSync } from "node:fs";
import { pack, unpack } from "./compose-release.mjs";

const hash = data => createHash("sha256").update(data).digest("hex");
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
