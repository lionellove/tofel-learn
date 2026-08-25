"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { passages, demoSets, resolveSetWordCount } from "@/lib/bank";

export default function ReadingPage() {
  const customSets = useLiveQuery(
    () => db.sets.toArray(),
    [],
    undefined
  )?.filter((s) => s.source === "custom");

  const allSets = [...(customSets ?? []), ...demoSets];

  return (
    <div className="space-y-10">
      <section>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-2">
          Reading · 18 min / passage
        </p>
        <h1 className="font-display text-3xl font-semibold text-pine-deep">可练题组</h1>
        <p className="mt-2 text-sm text-ink-soft max-w-2xl leading-relaxed">
          每套题组对应一篇文章和若干道选择题。计时开始后作答，交卷自动判分，错题进入错题本。
          示范题组覆盖两篇文章；其余文章可通过「导入」页配置题目。
        </p>
      </section>

      <section className="space-y-3">
        {allSets.length === 0 && (
          <p className="text-sm text-ink-soft">暂无题组。</p>
        )}
        {allSets.map((set) => (
          <Link
            key={set.id}
            href={`/reading/${set.id}`}
            className="group block rounded-xl border border-line bg-surface p-5 hover:border-pine transition-colors"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-pine-deep truncate group-hover:text-pine transition-colors">
                  {set.title}
                </h2>
                <p className="text-xs text-ink-soft mt-1 font-mono">
                  {set.questions.length} 题 · 约 {resolveSetWordCount(set)} 词 ·{" "}
                  {set.source === "demo" ? "示范题组" : "自定义"}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-pine/10 text-pine px-3 py-1 text-xs font-medium group-hover:bg-pine group-hover:text-surface transition-colors">
                开始 →
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-pine-deep mb-1">TPO 文章库</h2>
        <p className="text-xs text-ink-soft mb-4 font-mono">{passages.length} passages</p>
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-3 [column-fill:_balance]">
          {passages.map((p) => (
            <Link
              key={p.id}
              href={`/reading/passage/${p.id}`}
              className="mb-3 break-inside-avoid block rounded-lg border border-line/70 bg-surface px-4 py-3 hover:border-amber transition-colors"
            >
              <span className="block text-sm font-medium truncate">{p.title}</span>
              <span className="block text-[11px] text-ink-soft font-mono mt-0.5">
                {p.wordCount} words
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
