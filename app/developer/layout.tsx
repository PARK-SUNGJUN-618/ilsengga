import Header from "@/app/components/Header";
import { developerEnabled } from "@/data/developer/tools";
import { notFound } from "next/navigation";

export default function DeveloperLayout({children}:{children:React.ReactNode}) {
  if (!developerEnabled) notFound();
  return <><Header/><main className="min-h-screen bg-gray-50 text-gray-900">
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-7">{children}</div>
  </main></>;
}
