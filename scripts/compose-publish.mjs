import { createHash } from "node:crypto";
import { readFileSync, appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { repository, releaseTag, resolveRelease, verifyCandidate } from "./compose-release.mjs";

const releases = "https://api.github.com/repos/"+repository+"/releases";

async function request(url, method="GET", body, type="application/json") {
  const response = await fetch(url, {
    method, redirect:"error", signal:AbortSignal.timeout(90000),
    headers:{
      Authorization:"Bearer "+process.env.GH_TOKEN,
      "Content-Type":type, Accept:"application/vnd.github+json"
    },
    body:Buffer.isBuffer(body) ? body : JSON.stringify(body)
  });
  if (method==="GET" && response.status===404) return null;
  if (!response.ok) throw Error(method+" "+url+" failed: "+response.status);
  return response.json();
}

export async function available(tag, api=request, resolve=resolveRelease) {
  const existing = await api(releases+"/tags/"+tag);
  if (!existing) {
    if (!tag.startsWith("compose-src-")) throw Error("Pinned bootstrap release missing");
    return false;
  }
  if (existing.draft || existing.tag_name!==tag) throw Error("Unexpected release state");
  await resolve({maxWait:120000});
  return true;
}

export async function publish({tag,commit,bytes,checksum},api=request,resolve=resolveRelease) {
  if (tag!==releaseTag() || !tag.startsWith("compose-src-") || !/^[a-f0-9]{40}$/.test(commit))
    throw Error("Refusing unexpected release target");
  const {digest} = verifyCandidate(bytes,checksum);
  if (await available(tag,api,resolve)) return;
  if (await api("https://api.github.com/repos/"+repository+"/git/ref/tags/"+tag))
    throw Error("Tag already exists without a published release");
  for (let page=1; ; page++) {
    const entries = await api(releases+"?per_page=100&page="+page);
    if (entries.some(entry=>entry.tag_name===tag))
      throw Error("Release or unfinished draft already exists for "+tag+"; inspect GitHub Releases");
    if (entries.length<100) break;
  }
  // Never edit a previous draft or replace an existing asset.
  const draft = await api(releases,"POST",{
    tag_name:tag,target_commitish:commit,name:tag,draft:true,
    body:"Source commit "+commit+"\nSHA-256 "+digest
  });
  if (!draft.draft || draft.tag_name!==tag || !Number.isSafeInteger(draft.id))
    throw Error("Unexpected draft");
  const upload = "https://uploads.github.com/repos/"+repository+"/releases/"+draft.id+"/assets?name=";
  for (const [name,data,type] of [["preview.json.gz",bytes,"application/gzip"],["preview.sha256",checksum,"text/plain"]]) {
    const asset = await api(upload+name,"POST",data,type);
    const expected = "sha256:"+createHash("sha256").update(data).digest("hex");
    if (asset.name!==name || asset.state!=="uploaded" || asset.size!==data.length || asset.digest!==expected)
      throw Error("Draft asset verification failed: "+name);
  }
  const result = await api(releases+"/"+draft.id,"PATCH",{draft:false,make_latest:"false"});
  if (result.draft!==false || result.tag_name!==tag) throw Error("Release publication failed");
  await resolve({maxWait:120000});
}

async function main(mode) {
  const env = process.env;
  if (env.GITHUB_REF!=="refs/heads/main" || env.GITHUB_REPOSITORY!==repository ||
      !env.GH_TOKEN || !["push","workflow_dispatch"].includes(env.GITHUB_EVENT_NAME))
    throw Error("Only trusted main runs may publish");
  const tag = releaseTag();
  if (mode==="check") {
    appendFileSync(env.GITHUB_OUTPUT,"exists="+await available(tag)+"\n");
  } else if (mode==="publish") {
    await publish({tag,commit:env.GITHUB_SHA,bytes:readFileSync("compose-preview/build/preview.json.gz"),
      checksum:readFileSync("compose-preview/build/preview.sha256")});
  } else throw Error("Expected check or publish");
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main(process.argv[2]);
