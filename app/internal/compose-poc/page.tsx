import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ButtonPlayground from "@/app/components/compose/ButtonPlayground";

export const metadata: Metadata = { title: "Compose Button PoC", robots: { index: false, follow: false } };

export default function ComposePocPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <main className="min-h-screen bg-gray-50 px-4 py-10"><div className="mx-auto max-w-5xl">
    <h1 className="text-2xl font-bold text-gray-900">Material 3 Button Playground</h1>
    <p className="my-4 text-sm text-gray-600">버튼을 조정하고 Android에서 사용할 Compose 코드를 복사하세요.</p>
    <ButtonPlayground />
  </div></main>;
}
