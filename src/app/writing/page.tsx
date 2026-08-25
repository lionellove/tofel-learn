"use client";

import Link from "next/link";
import { writingTasks } from "@/lib/bank";
import type { WritingType } from "@/lib/types";

const typeLabel: Record<WritingType, string> = {
  independent: "Independent · 30 min",
  academic: "Academic Discussion · 10 min",
  integrated: "Integrated · 20 min",
};

const typeDesc: Record<WritingType, string> = {
  independent: "就给定话题表明立场并用理由和例子展开，300 词左右。",
  academic: "阅读教授提问与同学观点后发表己见并回应他人，至少 100 词。",
  integrated: "先读短文、再看讲座记录，总结讲座如何反驳阅读要点，200 词左右。",
};

export default function WritingPage() {
  const groups = ["independent", "academic", "integrated"] as const;

  return (
    <div className="space-y-10">
      <section>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-2">
          Writing · DeepSeek graded
        </p>
        <h1 className="font-display text-3xl font-semibold text-pine-deep">写作训练台</h1>
        <p className="mt-2 text-sm text-ink-soft max-w-2xl leading-relaxed">
          选择题型开始限时写作。提交后会按官方评分维度（观点展开、组织结构、语言运用）由
          AI 批改并给出改进建议；每篇作文自动存档。
        </p>
      </section>

      {groups.map((g) => (
        <section key={g}>
          <div className="flex items-baseline justify-between mb-1">
            <h2 className="font-display text-xl font-semibold text-pine-deep">
              {typeLabel[g]}
            </h2>
          </div>
          <p className="text-xs text-ink-soft mb-4">{typeDesc[g]}</p>
          <div className="space-y-3">
            {writingTasks
              .filter((t) => t.type === g)
              .map((t) => (
                <Link
                  key={t.id}
                  href={`/writing/${t.id}`}
                  className="group block rounded-xl border border-line bg-surface p-5 hover:border-pine transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-medium group-hover:text-pine transition-colors truncate">
                        {t.title}
                      </h3>
                      <p className="text-xs text-ink-soft mt-1 line-clamp-2">
                        {t.prompt.slice(0, 90)}…
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber/10 text-amber px-3 py-1 text-xs font-medium">
                      开写 →
                    </span>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
