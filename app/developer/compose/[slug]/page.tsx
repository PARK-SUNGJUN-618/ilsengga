import { notFound } from "next/navigation";
import { components } from "@/data/developer/compose-components";
import ButtonPlayground from "@/app/components/compose/ButtonPlayground";
import { Intro, pageInfo } from "../../intro";

type Props = {params:Promise<{slug:string}>};
export const dynamicParams = false;
export function generateStaticParams() {
  return components.map(({slug})=>({slug}));
}
async function component({params}:Props) {
  const {slug} = await params;
  return components.find(item=>item.slug===slug) ?? notFound();
}
export async function generateMetadata(props:Props) {
  const item = await component(props);
  return pageInfo("/developer/compose/"+item.slug, "Compose "+item.name+" Playground - Material 3 버튼 코드 생성기",item.description);
}
export default async function Playground(props:Props) {
  const item = await component(props);
  return <><Intro name={item.name+" Playground"} level={3} description={item.description}/>
    <ButtonPlayground/>
    <section className="mt-10 max-w-3xl space-y-4 leading-7 text-gray-700">
      <h2 className="text-xl font-bold text-gray-900">Button 사용 방법</h2>
      <p>주요 작업은 Button, 보조 작업은 FilledTonalButton이나 OutlinedButton으로 시작하세요. TextButton은 글자 중심의 버튼이고 ElevatedButton은 그림자로 배경과 구분됩니다.</p>
      <p>Text로 문구를 바꾸고 Enabled로 비활성 상태를 확인하세요. 크기와 여백은 dp, 글자 크기는 sp 단위입니다. 기본값을 선택하면 해당 스타일을 앱 테마에 맡깁니다.</p>
      <p>Gradle 의존성을 확인하고 전체 코드를 Kotlin 파일의 package 선언 아래에 붙여 넣으세요. 앱의 MaterialTheme 안에서 <code>GeneratedButton(onClick = {"{ /* 클릭 동작 */ }"})</code>을 호출하세요.</p>
      <p>미리보기는 영문·숫자·기본 기호를 지원합니다. 한글 등은 ?로 보이지만 생성 코드에 원문이 유지됩니다. 웹과 Android는 글꼴과 그림자가 다르게 보일 수 있습니다.</p>
      <a href={item.docsUrl} className="font-medium underline">Android 공식 Button 문서</a>
    </section></>;
}
