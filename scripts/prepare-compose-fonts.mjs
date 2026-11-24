import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

// Official release tags; verify bytes before writing. No system font installation.
const fonts = [
  ["noto_cjk.otf", "https://raw.githubusercontent.com/notofonts/noto-cjk/Sans2.004/Sans/OTF/Korean/NotoSansCJKkr-Regular.otf", "6bcb2a0703aa137e874fc2dffa85f6c21ba9a67fa329e81b8c801663af7e992a"],
  ["noto_emoji.ttf", "https://raw.githubusercontent.com/googlefonts/noto-emoji/v2.047/fonts/NotoColorEmoji.ttf", "39ee3c587e10e89669b9ff32703261d10d5f9c4dd5ad147b6b5a1c5200591817"],
];
const directory = new URL("../compose-preview/src/commonMain/composeResources/font/", import.meta.url);
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
await mkdir(directory, { recursive: true });
for (const [name, url, expected] of fonts) {
  const destination = new URL(name, directory);
  let bytes = await readFile(destination).catch(() => null);
  if (!bytes || hash(bytes) !== expected) {
    const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`Font download failed: ${response.status} ${name}`);
    bytes = Buffer.from(await response.arrayBuffer());
    if (hash(bytes) !== expected) throw new Error(`Font checksum mismatch: ${name}`);
    await writeFile(destination, bytes);
  }
  console.log(`${name}: ${bytes.length} bytes; SHA-256 verified`);
}
