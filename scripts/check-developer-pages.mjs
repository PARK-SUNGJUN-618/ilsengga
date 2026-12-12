import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const base = "http://127.0.0.1:3001";
const enabled = !process.argv.includes("--hidden");
const pages = ["/developer","/developer/compose","/developer/compose/button"];
async function page(path, status=200) {
  const r = await fetch(base+path,{redirect:"manual"});
  assert.equal(r.status,status,path);
  return r.text();
}
const sitemap = await page("/sitemap.xml");
assert.doesNotMatch(sitemap,/compose-preview|internal\/compose|compose\/card/);
for (const path of ["/","/food","/food/sushi","/food/sushi/maguro","/apps","/tools/salary","/tools/living-cost","/tools/job-change","/checklist/japan-life","/checklist/japan-travel","/robots.txt"]) {
  const html=await page(path);
  assert.ok(!html.includes("/compose-preview/"));
  if (path==="/") {
    assert.equal(html.includes('href="/developer/compose"'),enabled);
    const token = readFileSync("app/layout.tsx","utf8").match(/google: "([^"]+)"/)[1];
    assert.ok(html.includes(token));
  }
}
for (const path of ["/internal/compose-poc","/developer/compose/card","/developer/compose/unknown","/compose-preview/index.html"]) await page(path,404);
const titles=new Set();
for (const path of pages) {
  const html=await page(path,enabled?200:404);
  const url="https://ilsengga.com"+path;
  assert.equal(sitemap.includes("<loc>"+url+"</loc>"),enabled);
  if (!enabled) continue;
  titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
  assert.ok(html.includes('rel="canonical" href="'+url+'"'));
  assert.ok(html.includes('property="og:url" content="'+url+'"'));
  assert.match(html,/<meta name="description" content="[^"]+"/);
  assert.equal(html.match(/<h1\b/g)?.length,1);
  assert.equal(html.includes("<iframe"),path===pages[2]);
}
if (enabled) {
  assert.equal(titles.size,3);
  const {files}=JSON.parse(readFileSync("public/compose-preview/.ilsengga-preview.json"));
  for(const name of Object.keys(files)) {
    const url=base+"/compose-preview/"+name;
    const r=await fetch(url);
    assert.equal(r.status,200);
    assert.match(r.headers.get("cache-control"),/immutable/);
    const tag=r.headers.get("etag");
    const data=await r.arrayBuffer();
    assert.equal(data.byteLength,files[name].bytes);
    if(name.endsWith(".html")) assert.match(Buffer.from(data).toString(),/noindex, nofollow/);
    if(name.endsWith(".wasm")) {
      assert.equal(r.headers.get("content-type"),"application/wasm");
      console.log(name,r.headers.get("content-encoding"),tag);
      if(tag) assert.equal((await fetch(url,{cache:"force-cache",headers:{"If-None-Match":tag}})).status,304);
    }
  }
}
console.log("Passed",enabled?"public":"hidden");
