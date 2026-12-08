import { createHash, randomUUID } from "node:crypto";
import { cp, lstat, mkdir, readFile, readdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const marker = ".ilsengga-preview.json";
const sha = (data) => createHash("sha256").update(data).digest("hex");
async function exists(p) { try { await lstat(p); return true; } catch (e) { if (e.code === "ENOENT") return false; throw e; } }
async function inventory(directory, prefix = "") {
  const files = {};
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error("Preview directories must not contain links");
    const relative = prefix + entry.name, full = path.join(directory, entry.name);
    if (entry.isDirectory()) Object.assign(files, await inventory(full, relative + "/"));
    else if (entry.isFile() && relative !== marker) {
      const bytes = await readFile(full);
      files[relative] = { bytes: bytes.length, sha256: sha(bytes) };
    } else if (!entry.isFile()) throw new Error("Unsupported preview file type");
  }
  return files;
}
async function verifyOwned(target) {
  if ((await lstat(target)).isSymbolicLink()) throw new Error("Refusing linked preview directory");
  const record = JSON.parse(await readFile(path.join(target, marker), "utf8").catch(() => { throw new Error("Refusing unowned preview directory"); }));
  if (record.owner !== "ilsengga-compose-poc-v1") throw new Error("Unknown preview owner");
  const actual = await inventory(target);
  if (JSON.stringify(Object.entries(actual).sort()) !== JSON.stringify(Object.entries(record.files).sort()))
    throw new Error("Preview contains changed or user-added files; leaving it untouched");
}
async function ensureContained(base, directory) {
  await mkdir(directory, { recursive: true });
  const relative = path.relative(base, await realpath(directory));
  if (relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Preview path escapes project");
  if ((await lstat(directory)).isSymbolicLink()) throw new Error("Refusing linked preview path");
}

export async function syncPreview(projectRoot, mode = "sync", prepared, version = "") {
  const root = await realpath(projectRoot);
  const target = path.join(root, "public", "compose-preview");
  if (mode === "check-absent") {
    if (await exists(target)) throw new Error("Remove local preview assets before production deployment");
    return { absent: true };
  }
  await ensureContained(root, path.dirname(target));
  if (await exists(target)) await verifyOwned(target);
  if (mode === "remove") {
    // Exact repository-owned target, checked for links and unmodified inventory above.
    if (await exists(target)) await rm(target, { recursive: true });
    return { removed: true };
  }
  if (mode !== "sync") throw new Error("Unknown sync mode");
  if (version && !/^v1-[a-f0-9]{64}$/.test(version)) throw new Error("Invalid version");
  const source = prepared ?? path.join(root, "compose-preview", "build", "dist", "wasmJs", "productionExecutable");
  const relativeSource = path.relative(root, await realpath(source));
  if (relativeSource.startsWith("..") || path.isAbsolute(relativeSource) || (await lstat(source)).isSymbolicLink()) throw new Error("Invalid distribution path");
  const files = await inventory(source), names = Object.keys(files);
  if (await exists(path.join(source, marker))) throw new Error("Distribution contains reserved marker");
  if (!files["index.html"] || !names.some(n => n.endsWith(".js")) || !names.some(n => n.endsWith(".wasm"))) throw new Error("Incomplete distribution: HTML, JS and Wasm required");
  const html = await readFile(path.join(source, "index.html"), "utf8");
  if (!/name="robots"[^>]+noindex/.test(html)) throw new Error("Preview HTML must include noindex");
  const work = path.join(root, "compose-preview", "build");
  await ensureContained(root, work);
  const stage = path.join(work, `preview-stage-${randomUUID()}`);
  const backup = path.join(work, `preview-backup-${randomUUID()}`);
  await cp(source, path.join(stage, version), { recursive: true, errorOnExist: true, force: false });
  const owned = version ? Object.fromEntries(Object.entries(files).map(([name, meta]) => [version + "/" + name, meta])) : files;
  await writeFile(path.join(stage, marker), JSON.stringify({ owner: "ilsengga-compose-poc-v1", version, files: owned }, null, 2));
  await verifyOwned(stage);
  let backedUp = false;
  try {
    if (await exists(target)) { await verifyOwned(target); await rename(target, backup); backedUp = true; }
    await rename(stage, target);
  } catch (error) {
    if (backedUp && !(await exists(target))) await rename(backup, target);
    // Retain the staged copy for diagnosis; never delete an unverified directory.
    throw error;
  }
  if (backedUp) { await verifyOwned(backup); await rm(backup, { recursive: true }); }
  const wasm = names.filter(n => n.endsWith(".wasm")).map(name => ({ name, bytes: files[name].bytes }));
  return { files: names.length, bytes: Object.values(files).reduce((sum, f) => sum + f.bytes, 0),
    wasm, wasmBytes: wasm.reduce((sum, f) => sum + f.bytes, 0),
    fontBytes: names.filter(n => /\.(otf|ttf)$/.test(n)).reduce((sum, n) => sum + files[n].bytes, 0) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const flag = process.argv[2];
  if (flag && !["--remove", "--check-absent"].includes(flag)) throw new Error("Usage: node scripts/sync-compose-preview.mjs [--remove|--check-absent]");
  console.log(JSON.stringify(await syncPreview(fileURLToPath(new URL("../", import.meta.url)), flag?.slice(2) || "sync"), null, 2));
}
