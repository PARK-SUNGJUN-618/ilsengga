import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
const hook=registerHooks({resolve(s,c,next){return next(c.parentURL?.endsWith("/compose/generate-button-code.ts")&&s==="./options"?"./options.ts":s,c);}});
const {escapeKotlinString,generateButtonCode,androidDependency}=await import("./generate-button-code.ts");
hook.deregister();
const cases = [
  ["Hello","Hello"], ["",""], ["안녕하세요","안녕하세요"], ["こんにちは","こんにちは"],
  ["👋","\\ud83d\\udc4b"], ['"','\\"'], ["\\","\\\\"], ["$","\\$"],
  ["${Runtime.getRuntime()}","\\${Runtime.getRuntime()}"], ["a\nb\r\nc","a\\nb\\r\\nc"],
  ["\t\b\u0000\u0001\u000c\u007f\u0085","\\t\\b\\u0000\\u0001\\u000c\\u007f\\u0085"],
  ["\u2028\u2029\ud800","\\u2028\\u2029\\ud800"],
];
for(const [input,expected] of cases) test(`Kotlin escape ${JSON.stringify(input)}`,()=>assert.equal(escapeKotlinString(input),expected));
test("complete composable includes imports, callback and disabled flag",()=>{
  assert.equal(generateButtonCode({text:'Say "hi" $name',enabled:false,theme:"dark"}),`import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun GeneratedButton(onClick: () -> Unit) {
    Button(
        onClick = onClick,
        enabled = false,
    ) {
        Text(text = "Say \\"hi\\" \\$name")
    }
}
`);
});
test("theme is a preview-only setting and dependency is Android",()=>{
  const o={text:"Button",enabled:true,theme:"light"};
  assert.equal(generateButtonCode(o),generateButtonCode({...o,theme:"dark"}));
  assert.match(androidDependency,/androidx\.compose\.material3:material3:1\.4\.0/);
  assert.throws(()=>generateButtonCode({...o,enabled:"true"}),TypeError);
});
