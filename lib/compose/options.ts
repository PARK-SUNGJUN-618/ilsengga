export const variants = ["Button","OutlinedButton","TextButton","FilledTonalButton","ElevatedButton"] as const;
export const icons = ["Add","Check","Close"] as const;
export const colors = ["containerColor","contentColor","disabledContainerColor","disabledContentColor","borderColor","iconColor"] as const;
export const ranges = {
  fontSize:[8,72], width:[24,600], height:[24,200], radius:[0,100],
  horizontal:[0,100], vertical:[0,60], borderWidth:[1,12], elevation:[0,24],
  iconSize:[8,72], spacing:[0,48],
} as const;
export type ButtonOptions = {
  text:string; enabled:boolean; theme:"light"|"dark";
  variant?:typeof variants[number]; weight?:400|500|700;
  leading?:typeof icons[number]; trailing?:typeof icons[number];
  border?:"none"|"custom"; flat?:true;
} & Partial<Record<keyof typeof ranges,number>> & Partial<Record<typeof colors[number],string>>;
export const MAX_TEXT_LENGTH = 120;

export function isButtonOptions(value:unknown): value is ButtonOptions {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const o = value as ButtonOptions;
  if (typeof o.text !== "string" || o.text.length > MAX_TEXT_LENGTH || typeof o.enabled !== "boolean" ||
      !["light","dark"].includes(o.theme)) return false;
  if (o.flat && o.elevation !== undefined) return false;
  if (o.border === "custom" ? !o.borderWidth || !o.borderColor : o.borderWidth !== undefined || o.borderColor !== undefined) return false;
  if (!o.leading && !o.trailing && [o.iconSize,o.iconColor,o.spacing].some(v => v !== undefined)) return false;
  return Object.entries(o).every(([key,v]) => {
    if (["text","enabled","theme"].includes(key)) return true;
    if (Object.hasOwn(ranges,key)) {
      const [min,max] = ranges[key as keyof typeof ranges];
      return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
    }
    if (colors.some(c => c === key)) return typeof v === "string" && /^#[0-9a-f]{8}$/i.test(v);
    switch(key) {
      case "variant": return variants.some(x => x === v);
      case "weight": return [400,500,700].some(x => x === v);
      case "leading": case "trailing": return icons.some(x => x === v);
      case "flat": return v === true;
      case "border": return v === "none" || v === "custom";
      default: return false;
    }
  });
}

export function copyOptions(value:unknown): ButtonOptions {
  if (!isButtonOptions(value)) throw new TypeError("Invalid Button options");
  return {...value};
}

export const previewRegistry = {
  button: { validate: isButtonOptions, copy: copyOptions, title: "Material 3 Button" },
};
export type ComponentId = keyof typeof previewRegistry;
export type PreviewOptions = ReturnType<typeof previewRegistry[ComponentId]["copy"]>;
