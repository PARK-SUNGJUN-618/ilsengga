import CategorySection from "@/app/components/CategorySection";
import { tools } from "@/data/developer/tools";
import { Intro, pageInfo } from "./intro";

const description = "브라우저에서 Android UI를 설계하고 프로젝트에 사용할 코드를 만들어 보세요.";
export const metadata = pageInfo("/developer","개발 도구",description);

export default function Developer() {
  return <><Intro name="개발 도구" level={1} description={description}/>
    <CategorySection title="Android" description="Jetpack Compose로 만드는 사용자 인터페이스" tools={tools}/>
  </>;
}
