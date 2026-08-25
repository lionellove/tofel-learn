"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { getPassage } from "@/lib/bank";

export default function PassageReader() {
  const params = useParams<{ id: string }>();
  const passage = getPassage(params.id);

  if (!passage) {
    return (
      <div className="py-20 text-center text-ink-soft">
        <p>未找到该文章。</p>
        <Link href="/reading" className="underline mt-2 inline-block hover:text-ink">
          ← 返回阅读列表
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto">
      <div className="mb-8">
        <Link href="/reading" className="text-xs font-mono text-ink-soft hover:text-ink">
          ← 文章库
        </Link>
        <h1 className="font-display text-3xl font-semibold text-pine-deep mt-3">
          {passage.title}
        </h1>
        <p className="font-mono text-xs text-ink-soft mt-2">
          TPO · {passage.wordCount} words
        </p>
      </div>
      <div className="rounded-xl border border-line bg-surface p-8 sm:p-10 space-y-5 leading-[1.9] text-[15px]">
        {passage.paragraphs.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-ink-soft">
        这篇文章还没有配套题目，可在{" "}
        <Link href="/import" className="underline hover:text-ink">
          导入页
        </Link>{" "}
        为它配置题组。
      </p>
    </article>
  );
}
