import { copyOptions, type ButtonOptions } from "./options";

// Kotlin regular string literal, not a raw triple-quoted string.
export function escapeKotlinString(text: string): string {
  return text.replace(/[\\"$\u0000-\u001f\u007f-\u009f\u2028\u2029\ud800-\udfff]/g, (char) => {
    const escapes: Record<string, string> = { "\\": "\\\\", '"': '\\"', "$": "\\$", "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b" };
    return escapes[char] ?? `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
  });
}

export function generateButtonCode(input: ButtonOptions): string {
  const options = copyOptions(input);
  return `import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun GeneratedButton(onClick: () -> Unit) {
    Button(
        onClick = onClick,
        enabled = ${options.enabled},
    ) {
        Text(text = "${escapeKotlinString(options.text)}")
    }
}
`;
}

export const androidDependency = 'implementation("androidx.compose.material3:material3:1.4.0")';
export const androidSetupNote = "Android 모듈에서 buildFeatures.compose = true를 설정하고, 프로젝트 Kotlin과 같은 버전의 org.jetbrains.kotlin.plugin.compose를 적용하세요. 기존 Compose BOM을 사용한다면 BOM과 Material 3 버전을 함께 확인하세요.";
