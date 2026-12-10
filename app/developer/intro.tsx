import Link from "next/link";
import { SITE_URL } from "@/lib/site";

export function pageInfo(path:string, title:string, description:string) {
  const url = SITE_URL + path;
  return { title, description, alternates:{canonical:url},
    openGraph:{title,description,url,siteName:"일생가",locale:"ko_KR",type:"website" as const} };
}

export function Intro({name,description,level}:{name:string;description:string;level:number}) {
  const trail = [["홈","/"],["개발 도구","/developer"],["Compose Playground","/developer/compose"]];
  return <div className="mb-8">
    <nav aria-label="현재 위치"><ol className="flex flex-wrap items-center text-sm text-gray-600">
      {trail.slice(0,level).map(([label,url])=><li key={url}>
        <Link className="inline-flex min-h-11 items-center rounded hover:underline focus-visible:outline-2" href={url}>{label}</Link>
        <span aria-hidden className="mx-3 text-gray-400">/</span>
      </li>)}
      <li aria-current="page">{name}</li>
    </ol></nav>
    <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{name}</h1>
    <p className="mt-3 max-w-2xl leading-7 text-gray-600">{description}</p>
  </div>;
}
