import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ButtonPoc from "./ButtonPoc";

export const metadata: Metadata = { title: "Compose Button PoC", robots: { index: false, follow: false } };

export default function ComposePocPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <main className="min-h-screen bg-gray-50 px-4 py-10"><div className="mx-auto max-w-5xl">
    <h1 className="text-2xl font-bold text-gray-900">Compose Material 3 Button PoC</h1>
    <p className="my-4 text-sm text-gray-600">로컬 기술 검증용 미리보기입니다.</p>
    <ButtonPoc />
  </div></main>;
}
