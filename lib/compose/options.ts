export type ButtonOptions = { text: string; enabled: boolean; theme: "light" | "dark" };
export const MAX_TEXT_LENGTH = 120;

export function isButtonOptions(value: unknown): value is ButtonOptions {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const o = value as Record<string, unknown>;
  return Object.keys(o).length === 3 && typeof o.text === "string" &&
    o.text.length <= MAX_TEXT_LENGTH && typeof o.enabled === "boolean" &&
    (o.theme === "light" || o.theme === "dark");
}

export function copyOptions(value: unknown): ButtonOptions {
  if (!isButtonOptions(value)) throw new TypeError("Invalid Button options");
  return { text: value.text, enabled: value.enabled, theme: value.theme };
}
