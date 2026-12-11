import Link from "next/link";
import { developerEnabled } from "@/data/developer/tools";

export default function Header() {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="inline-flex min-h-11 items-center rounded px-2 text-xl font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-900">
          일생가
        </Link>

        {developerEnabled && (
          <Link href="/developer" className="ml-auto inline-flex min-h-11 items-center rounded px-2 text-sm font-medium text-gray-700 hover:underline focus-visible:outline-2 sm:mr-6">
            개발 도구
          </Link>
        )}
        <p className="hidden text-sm text-gray-500 sm:block">
          일본 생활 가능하세요?
        </p>
      </div>
    </header>
  );
}
