import Image from "next/image";
import Link from "next/link";
import { components } from "@/data/developer/compose-components";
import { Intro, pageInfo } from "../intro";

const description = "Material 3 컴포넌트를 선택하세요. 옵션을 바꾸면 실제 Compose 미리보기와 Kotlin 코드가 함께 바뀝니다.";
export const metadata = pageInfo("/developer/compose","Jetpack Compose Playground",description);

export default function Compose() {
  return <><Intro name="Compose Playground" level={2} description={description}/>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {components.map(item=><Link key={item.slug} prefetch={false} href={"/developer/compose/"+item.slug}
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md focus-visible:outline-2">
        <Image unoptimized src={item.thumbnail} alt="" width={500} height={240} className="w-full"/>
        <div className="border-t border-gray-100 p-5"><h2 className="text-xl font-bold">{item.name}</h2>
          <p className="my-3 text-sm leading-6 text-gray-600">{item.description}</p>
          <span className="text-sm font-semibold text-indigo-700">편집하기 →</span>
        </div>
      </Link>)}
    </div></>;
}
