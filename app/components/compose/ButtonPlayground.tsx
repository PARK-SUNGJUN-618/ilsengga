"use client";

import { useState, type ReactNode } from "react";
import PreviewFrame from "@/app/components/compose/PreviewFrame";
import { defaultButtonOptions } from "@/data/compose/button";
import { previewText } from "@/lib/compose/preview-text";
import { ranges, icons, variants, MAX_TEXT_LENGTH, type ButtonOptions, type colors } from "@/lib/compose/options";
import { androidDependency, androidSetupNote, generateButtonCode } from "@/lib/compose/generate-button-code";

const field = "min-h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm focus-visible:outline-indigo-600";
const action = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700";
const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

function Highlight({ code }: { code:string }) {
  return code.split(/("(?:\\.|[^"\\])*"|\/\/[^\n]*|\b(?:import|fun|val|when|true|false|null|private|[A-Z]\w*|\d+)\b)/g).map((part,i) =>
    <span key={i} className={i%2 === 0 ? "" : part.startsWith('"') ? "text-emerald-300" :
      part.startsWith("//") ? "text-slate-400" : /^[A-Z]/.test(part) ? "text-sky-300" : "text-violet-300"}>{part}</span>);
}

export default function ButtonPlayground() {
  const [o,set] = useState<ButtonOptions>(defaultButtonOptions);
  const [drafts,draft] = useState<Record<string,string>>({});
  const [status,notify] = useState("");
  const code = generateButtonCode(o);
  const imports = code.split("\n\n")[0];
  const text = previewText(o.text);
  function update(patch: Partial<ButtonOptions>) {
    const next = {...o,...patch};
    if (!next.leading && !next.trailing) {
      delete next.iconSize;
      delete next.iconColor;
      delete next.spacing;
    }
    for (const key of Object.keys(next) as (keyof ButtonOptions)[]) {
      if (next[key] === undefined) delete next[key];
    }
    set(next);
    notify("");
  }
  async function copy(value:string, title:string) {
    try { await navigator.clipboard.writeText(value); notify(title + " 복사 완료"); }
    catch { notify("복사 권한을 확인하거나 코드를 직접 선택해 주세요."); }
  }
  function row(id:string, name:string, hint:string, control:ReactNode, reset:()=>void) {
    return <div key={id} className="space-y-1.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">{name}</label>
        <button className="px-1 py-1 text-xs text-indigo-700 underline" aria-label={name+" 기본값 복원"} onClick={reset}>기본값</button>
      </div>
      {control}
      <p id={id+"-help"} className="text-xs leading-5 text-slate-600">{hint}</p>
    </div>;
  }
  function select(id:string,name:string,hint:string,items:readonly string[],value:string,change:(s:string)=>void) {
    return row(id,name,hint,<select id={id} aria-describedby={id+"-help"} className={field} value={value} onChange={e=>change(e.target.value)}>
      {items.map(item=><option key={item} value={item}>{item || "기본값"}</option>)}
    </select>,()=>change(items[0]));
  }
  function number(key:keyof typeof ranges,name:string, hint:string) {
    const [min,max]=ranges[key];
    const unit=key==="fontSize"?"sp":"dp";
    const reset=()=>{const next={...drafts};delete next[key];draft(next); update({[key]:key==="borderWidth"?1:undefined});};
    return row(key,name,hint+" · "+min+"–"+max+" "+unit,
      <input id={key} aria-describedby={key+"-help"} className={field} type="number" min={min} max={max}
        value={drafts[key] ?? o[key] ?? ""} onBlur={()=>{const next={...drafts};delete next[key];draft(next);}} placeholder="Material 기본값"
        onChange={e=>{
          const el=e.currentTarget;
          draft({...drafts,[key]:el.value});
          if (!el.value) reset();
          else if (el.validity.valid) update({[key]:el.valueAsNumber});
        }} />,reset);
  }
  function color(key:typeof colors[number],name:string,hint:string) {
    const value=o[key] ?? "#FF6750A4";
    return row(key,name,hint,<div className="flex items-center gap-3">
      <input id={key} type="color" aria-describedby={key+"-help"} className="h-10 w-12" value={"#"+value.slice(3)}
        onChange={e=>update({[key]:value.slice(0,3)+e.target.value.slice(1)})}/>
      <input className="min-w-0 flex-1" aria-label={name+" 불투명도"} type="range" min="0" max="255"
        value={parseInt(value.slice(1,3),16)} onChange={e=>update({[key]:"#"+Number(e.target.value).toString(16).padStart(2,"0")+value.slice(3)})}/>
      <button className="text-xs font-mono text-indigo-700" onClick={()=>update({[key]:value})}>{o[key] ?? "색상 적용"}</button>
    </div>,()=>update({[key]:key==="borderColor"?"#FF6750A4":undefined}));
  }
  function section(name:string,children:ReactNode) {
    return <details className="border-t border-slate-200 py-3"><summary className="cursor-pointer py-1 font-semibold">{name}</summary>{children}</details>;
  }
  return <div className="grid items-start gap-5 text-slate-900 lg:grid-cols-[340px_minmax(0,1fr)]">
    <section className={panel} aria-label="Button 옵션">
      <div className="flex items-center justify-between"><h2 className="font-bold">Button 옵션</h2>
        <button className={action} onClick={()=>{draft({});set(defaultButtonOptions);notify("");}}>옵션 초기화</button></div>
      {select("variant","Button Type","종류에 맞는 Material 기본 스타일을 적용합니다.",variants,o.variant ?? "Button",v=>update({variant:v as ButtonOptions["variant"]}))}
      {row("button-text","Text","버튼에 표시할 문구 · 최대 120자",<textarea className={field+" py-2"} id="button-text" maxLength={MAX_TEXT_LENGTH} value={o.text} onChange={e=>update({text:e.target.value})}/>,()=>update({text:defaultButtonOptions.text}))}
      {row("enabled","Enabled","선택을 해제하면 비활성 색상을 확인할 수 있습니다.",<input id="enabled" className="size-5" type="checkbox" checked={o.enabled} onChange={e=>update({enabled:e.target.checked})}/>,()=>update({enabled:true}))}
      {section("색상",<>
        {color("containerColor","Container Color","버튼 배경과 불투명도")}
        {color("contentColor","Content Color","텍스트와 기본 아이콘 색상")}
        {color("disabledContainerColor","Disabled Container Color","비활성 배경")}
        {color("disabledContentColor","Disabled Content Color","비활성 내용")}
      </>)}
      {section("텍스트",<>
        {number("fontSize","Font Size","글자 크기")}
        {select("weight","Font Weight","400 보통 · 500 중간 · 700 굵게",["","400","500","700"],String(o.weight ?? ""),v=>update({weight:v?Number(v) as ButtonOptions["weight"]:undefined}))}
      </>)}
      {section("크기와 모양",<>
        {number("width","Width","버튼 너비")}
        {number("height","Height","버튼 높이")}
        {number("radius","Corner Radius","모서리 반경")}
        {number("horizontal","Horizontal Padding","좌우 안쪽 여백")}
        {number("vertical","Vertical Padding","상하 안쪽 여백")}
        {select("border","Border","none은 기본 테두리도 제거합니다.",["","none","custom"],o.border ?? "",v=>update(v==="custom"?{border:"custom",borderWidth:1,borderColor:"#FF6750A4"}:{border:v?"none":undefined,borderColor:undefined,borderWidth:undefined}))}
        {o.border==="custom" && <>{color("borderColor","Border Color","테두리 색상")}{number("borderWidth","Border Width","선 두께")}</>}
        {select("shadow","Elevation","none은 그림자를 제거합니다.",["","none","custom"],o.flat?"none":o.elevation!==undefined?"custom":"",v=>update({flat:v==="none"?true:undefined,elevation:v==="custom"?2:undefined}))}
        {o.elevation!==undefined && number("elevation","Default Elevation","기본 상태의 높이")}
      </>)}
      {section("벡터 아이콘",<>
        {(["leading","trailing"] as const).map(k=>select(k,k==="leading"?"Leading Icon":"Trailing Icon",k==="leading"?"텍스트 앞":"텍스트 뒤",["",...icons],o[k] ?? "",v=>update({[k]:v||undefined})))}
        {(o.leading || o.trailing) && <>
          {number("iconSize","Icon Size","아이콘 한 변의 길이")}
          {number("spacing","Icon Spacing","텍스트와의 간격")}
          {color("iconColor","Icon Color","지정하면 비활성 상태에도 같은 색상을 사용합니다.")}
        </>}
      </>)}
    </section>
    <div className="min-w-0 space-y-4">
      <div className={panel}>
        {select("preview-theme","Light / Dark","미리보기에만 적용합니다.",["light","dark"],o.theme,v=>update({theme:v==="dark"?"dark":"light"}))}
        {text!==o.text && <p role="status" className="mb-2 text-sm text-amber-800">미리보기에서만 지원하지 않는 문자를 ?로 표시합니다. 코드에는 원문이 유지됩니다.</p>}
        <PreviewFrame options={{...o,text}}/>
      </div>
      <section className={panel} aria-label="Android Kotlin">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">Android · Kotlin</h2>
          <button className={action} onClick={()=>copy(code,"전체 코드")}>코드 복사</button></div>
        <p role="status" className="my-2 text-sm text-indigo-700">{status}</p>
        <pre tabIndex={0} aria-label="전체 Kotlin 코드" className="max-h-[32rem] overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-6 text-slate-100"><code><Highlight code={code}/></code></pre>
        <details className="my-4"><summary className="cursor-pointer font-semibold">Import</summary>
          <pre className="my-3 overflow-auto text-xs">{imports}</pre><button className={action} onClick={()=>copy(imports,"Import")}>Import 복사</button>
        </details>
        <h3 className="font-semibold">Gradle</h3>
        <pre className="my-2 overflow-auto bg-slate-50 p-3 text-xs">{androidDependency}</pre>
        <p className="text-sm leading-6 text-slate-600">{androidSetupNote} 앱의 MaterialTheme 안에서 GeneratedButton을 호출하세요. 웹과 Android의 글꼴 및 렌더링 차이가 있을 수 있습니다.</p>
        <a className="mt-3 inline-block text-sm text-indigo-700 underline" href="https://developer.android.com/develop/ui/compose/components/button">Android Button 공식 문서</a>
      </section>
    </div>
  </div>;
}
