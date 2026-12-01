export function previewText(text: string) {
  return text.replace(/[^\x20-\x7e\n]/gu, "?");
}
