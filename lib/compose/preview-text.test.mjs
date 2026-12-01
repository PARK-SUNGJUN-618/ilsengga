import test from "node:test";
import assert from "node:assert/strict";
import { previewText } from "./preview-text.ts";

test("only preview substitutes unsupported code points", () => {
  const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join("");
  assert.equal(previewText(ascii), ascii);
  assert.equal(previewText("Hello 한日👋\n!"), "Hello ???\n!");
});
