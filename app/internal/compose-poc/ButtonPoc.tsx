"use client";

import PreviewFrame from "@/app/components/compose/PreviewFrame";
import { previewText } from "@/lib/compose/preview-text";
import { defaultButtonOptions } from "@/data/compose/button";
import { useState } from "react";
import { MAX_TEXT_LENGTH, type ButtonOptions } from "@/lib/compose/options";
import { androidDependency, androidSetupNote, generateButtonCode } from "@/lib/compose/generate-button-code";

export default function ButtonPoc() {
  const [options, setOptions] = useState<ButtonOptions>(() => ({ ...defaultButtonOptions }));
  const [copyStatus, setCopyStatus] = useState("");
  const code = generateButtonCode(options);
  function update(patch: Partial<ButtonOptions>) {
    setOptions(previous => ({ ...previous, ...patch }));
    setCopyStatus("");
  }
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopyStatus("import를 포함한 코드를 복사했습니다."); }
    catch { setCopyStatus("복사 권한을 확인하거나 아래 코드를 직접 선택해 복사해주세요."); }
  }
  return <div className="space-y-6">
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section aria-labelledby="options-title" className="space-y-5 rounded-xl border bg-white p-5">
        <h2 id="options-title" className="font-semibold">Button 옵션</h2>
        <div>
          <label htmlFor="button-text" className="mb-2 block text-sm font-medium">버튼 텍스트</label>
          <textarea id="button-text" value={options.text} maxLength={MAX_TEXT_LENGTH} rows={3}
            onChange={event => update({ text: event.target.value })}
            className="w-full rounded-lg border p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2" />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={options.enabled} onChange={event => update({ enabled: event.target.checked })} />
          버튼 활성화 (enabled)
        </label>
        <div>
          <label htmlFor="preview-theme" className="mb-2 block text-sm font-medium">미리보기 테마</label>
          <select id="preview-theme" value={options.theme}
            onChange={event => update({ theme: event.target.value === "dark" ? "dark" : "light" })}
            className="min-h-11 w-full rounded-lg border px-3 text-sm">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
          <p className="mt-2 text-xs leading-5 text-gray-500">테마는 미리보기에만 적용합니다. Android에서는 앱의 MaterialTheme을 사용합니다.</p>
        </div>
        <button type="button" onClick={() => { setOptions({ ...defaultButtonOptions }); setCopyStatus(""); }}
          className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-gray-50">옵션 초기화</button>
      </section>
      <div className="min-w-0">
        {previewText(options.text) !== options.text && <p role="status">미리보기에서만 영문·숫자·기본 기호 외 문자를 ?로 표시합니다. 코드에는 원문이 유지됩니다.</p>}
        <PreviewFrame options={{ ...options, text: previewText(options.text) }} />
      </div>
    </div>
    <section aria-labelledby="code-title" className="min-w-0 rounded-xl border bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="code-title" className="font-semibold">Android Jetpack Compose 코드</h2>
        <button type="button" onClick={copy} className="min-h-11 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-700">코드 복사</button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-gray-600">{copyStatus}</p>
      <pre tabIndex={0} aria-label="생성된 Kotlin 코드" className="mt-3 overflow-x-auto rounded-lg bg-gray-950 p-4 text-sm leading-6 text-gray-100"><code>{code}</code></pre>
      <p className="mt-3 text-sm leading-6 text-gray-600">import를 포함한 Composable 함수입니다. 앱의 MaterialTheme 안에서 <code>GeneratedButton(onClick = {'{ /* 동작 */ }'})</code>으로 호출하세요. Activity 전체 예제는 아닙니다.</p>
      <h3 className="mt-5 text-sm font-semibold">Android Gradle 의존성</h3>
      <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-100 p-3 text-sm"><code>{androidDependency}</code></pre>
      <p className="mt-2 text-sm leading-6 text-gray-600">{androidSetupNote}</p>
      <p className="mt-2 text-xs leading-5 text-gray-500">Web 미리보기는 Compose Multiplatform 1.9.3 / Material 3 1.9.0을 사용합니다. 폰트와 플랫폼 차이로 Android 화면과 다를 수 있습니다.</p>
      <a href="https://developer.android.com/develop/ui/compose/components/button" target="_blank" rel="noreferrer"
        className="mt-3 inline-block text-sm underline underline-offset-4">Android Button 공식 문서</a>
    </section>
  </div>;
}
