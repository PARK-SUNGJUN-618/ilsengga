import { copyOptions, type ButtonOptions } from "./options";

// Kotlin regular string literal, not a raw triple-quoted string.
export function escapeKotlinString(text: string): string {
  return text.replace(/[\\"$\u0000-\u001f\u007f-\u009f\u2028\u2029\ud800-\udfff]/g, (char) => {
    const escapes: Record<string, string> = { "\\": "\\\\", '"': '\\"', "$": "\\$", "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b" };
    return escapes[char] ?? `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
  });
}

export function generateButtonCode(input: ButtonOptions): string {
  const o = copyOptions(input);
  const variant = o.variant ?? "Button";
  const imports = new Set<string>();
  function addImport(path:string) {
    imports.add("import androidx.compose." + path);
    return path.split(".").pop()!;
  }
  const material = (name:string) => addImport("material3." + name);
  const defaults = () => material("ButtonDefaults");
  const dp = (n:number) => n + "." + addImport("ui.unit.dp");
  const color = (s:string) => addImport("ui.graphics.Color") + "(0x" + s.slice(1).toUpperCase() + ")";
  addImport("runtime.Composable");
  material(variant);
  material("Text");
  const args = ["onClick = onClick"];
  const size = (["width","height"] as const).flatMap(k => o[k] === undefined ? [] :
    ["." + addImport("foundation.layout." + k) + "(" + dp(o[k]) + ")"]).join("");
  if (size) args.push("modifier = " + addImport("ui.Modifier") + size);
  if (!o.enabled) args.push("enabled = false");
  if (o.radius !== undefined) args.push("shape = " + addImport("foundation.shape.RoundedCornerShape") + "(" + dp(o.radius) + ")");
  const prefix = variant[0].toLowerCase() + variant.slice(1);
  const overrides = (["containerColor","contentColor","disabledContainerColor","disabledContentColor"] as const)
    .flatMap(k => o[k] ? [k + " = " + color(o[k])] : []);
  if (overrides.length) args.push("colors = " + defaults() + "." + prefix + "Colors(" + overrides.join(", ") + ")");
  if (o.border === "none") args.push("border = null");
  if (o.border === "custom") args.push("border = " + addImport("foundation.BorderStroke") + "(" + dp(o.borderWidth!) + ", " + color(o.borderColor!) + ")");
  if (o.flat) args.push("elevation = null");
  if (o.elevation !== undefined) {
    const factory = ["ElevatedButton","FilledTonalButton"].includes(variant) ? prefix : "button";
    args.push("elevation = " + defaults() + "." + factory + "Elevation(defaultElevation = " + dp(o.elevation) + ")");
  }
  if (o.horizontal !== undefined || o.vertical !== undefined) {
    const padding = () => defaults() + (variant === "TextButton" ? ".TextButtonContentPadding" : ".ContentPadding");
    const h = o.horizontal !== undefined ? dp(o.horizontal) : padding() + ".calculateLeftPadding(" + addImport("ui.unit.LayoutDirection") + ".Ltr)";
    const v = o.vertical !== undefined ? dp(o.vertical) : padding() + ".calculateTopPadding()";
    args.push("contentPadding = " + addImport("foundation.layout.PaddingValues") + "(horizontal = " + h + ", vertical = " + v + ")");
  }
  const label = ['text = "' + escapeKotlinString(o.text) + '"'];
  if (o.fontSize) label.push("fontSize = " + o.fontSize + "." + addImport("ui.unit.sp"));
  if (o.weight) label.push("fontWeight = " + addImport("ui.text.font.FontWeight") + "(" + o.weight + ")");
  const body = ["Text(" + label.join(", ") + ")"];
  let helper = "";
  if (o.leading || o.trailing) {
    ["foundation.Canvas","foundation.layout.size","foundation.layout.width","foundation.layout.Spacer","ui.Modifier",
      "ui.graphics.Color","ui.geometry.Offset","ui.graphics.StrokeCap","ui.unit.Dp"].forEach(addImport);
    const tint = o.iconColor ? color(o.iconColor) : material("LocalContentColor") + ".current";
    const iconSize = o.iconSize ? dp(o.iconSize) : defaults() + ".IconSize";
    const gap = o.spacing !== undefined ? dp(o.spacing) : defaults() + ".IconSpacing";
    const spacer = "Spacer(Modifier.width(" + gap + "))";
    const glyph = (name:string) => 'ButtonGlyph("' + name + '", ' + iconSize + ", " + tint + ")";
    if (o.leading) body.unshift(glyph(o.leading), spacer);
    if (o.trailing) body.push(spacer, glyph(o.trailing));
    helper = buttonGlyph;
  }
  return [...imports].sort().join("\n") + "\n\n@Composable\nfun GeneratedButton(onClick: () -> Unit) {\n    " +
    variant + "(\n        " + args.join(",\n        ") + ",\n    ) {\n        " +
    body.join("\n        ") + "\n    }\n}\n" + helper;
}

const buttonGlyph = `
// Original geometric line drawings for this project, no external icon assets.
@Composable
private fun ButtonGlyph(name: String, size: Dp, tint: Color) {
    Canvas(Modifier.size(size)) {
        fun line(x: Int, y: Int, endX: Int, endY: Int) {
            val scale = this.size.minDimension / 24f
            drawLine(tint, Offset(x * scale, y * scale), Offset(endX * scale, endY * scale), 2f * scale, StrokeCap.Round)
        }
        when (name) {
            "Add" -> { line(4, 12, 20, 12); line(12, 4, 12, 20) }
            "Check" -> { line(3, 12, 9, 18); line(9, 18, 21, 5) }
            "Close" -> { line(5, 5, 19, 19); line(5, 19, 19, 5) }
        }
    }
}
`;

export const androidDependency = 'implementation("androidx.compose.material3:material3:1.4.0")';
export const androidSetupNote = "Android 모듈에서 buildFeatures.compose = true를 설정하고, 프로젝트 Kotlin과 같은 버전의 org.jetbrains.kotlin.plugin.compose를 적용하세요. 기존 Compose BOM을 사용한다면 BOM과 Material 3 버전을 함께 확인하세요.";
