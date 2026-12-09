import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";

const marker = "public/compose-preview/.ilsengga-preview.json";
const version = existsSync(marker) ? JSON.parse(readFileSync(marker, "utf8")).version : "";
const ready = /^v1-[a-f0-9]{64}$/.test(version);
if (process.env.COMPOSE_RELEASE_SHA256 && version !== "v1-" + process.env.COMPOSE_RELEASE_SHA256) {
  throw new Error("Prepare the pinned Compose release with npm run build:release");
}

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_COMPOSE_FRAME: ready ? `/compose-preview/${version}/index.html` : "",
  },
  async headers() {
    return [{
      source: "/compose-preview/:version(v1-[a-f0-9]{64})/:path*",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }];
  },
};

export default nextConfig;
