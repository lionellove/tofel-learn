"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { passages, demoSets, writingTasks } from "@/lib/bank";

export default function Home() {
  const attempts = useLiveQuery(() => db.attempts.toArray(), [], undefined);
  const essays = useLiveQuery(() => db.essays.toArray(), [], undefined);

  const readingAttempts = attempts?.filter((a) => a.kind === "reading") ?? [];
  const totalQ = readingAttempts.reduce((s, a) => s + a.total, 0);
  const correctQ = readingAttempts.reduce((s, a) => s + a.correct, 0);
  const accuracy = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : null;
  const graded = essays?.filter((e) => e.grade).length ?? 0;
  const lastEssay = essays?.length
    ? essays.reduce((a, b) => (a.createdAt > b.createdAt ? a : b))
    : null;

  const cards = [
    {
      href: "/reading",
      eyebrow: "Reading",
      title: "阅读模考",
      desc: `${passages.length} 篇 TPO 真题文章 · ${demoSets.length} 套示范题组 · 18 分钟倒计时 · 自动判分入错题本`,
      stat:
        accuracy !== null
          ? `历史正确率 ${accuracy}%`
          : "还没有做题记录",
    },
    {
      href: "/writing",
      eyebrow: "Writing",
      title: "写作训练台",
      desc: `独立写作 / 学术讨论 / 综合写作 ${writingTasks.length} 题 · DeepSeek 按官方 rubric 批改`,
      stat: graded > 0 ? `已批改 ${graded} 篇` : "写第一篇试试",
    },
    {
      href: "/history",
      eyebrow: "Review",
      title: "记录与错题本",
      desc: "做题历史、错题重练、作文与 AI 批改存档",
      stat: `${(attempts?.length ?? 0) + (essays?.length ?? 0)} 条练习记录`,
    },
    {
      href: "/import",
      eyebrow: "Import",
      title: "导入题组",
      desc: "粘贴任意 TPO 文章 + 题目答案，生成专属模考题组",
      stat: "支持手动录入",
    },
  ];

  return (
    <div className="space-y-10">
      <section className="pt-4">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-3">
          personal training desk
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-pine-deep leading-tight max-w-2xl">
          每天 40 分钟，
          <br />
          把阅读和写作磨到 25+。
        </h1>
        {lastEssay && (
          <p className="mt-4 text-sm text-ink-soft">
            上次写作：
            <Link href="/history" className="underline decoration-line hover:text-ink">
              {lastEssay.title}
            </Link>{" "}
            · {lastEssay.grade ? `得分 ${lastEssay.grade.overall}/${lastEssay.grade.max}` : "待批改"}
          </p>
        )}
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="group rounded-xl border border-line bg-surface p-6 flex flex-col gap-3 hover:border-pine hover:shadow-[0_8px_30px_rgba(18,60,45,0.08)] transition-all"
          >
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft group-hover:text-amber transition-colors">
              {c.eyebrow}
            </span>
            <h2 className="font-display text-2xl font-semibold text-pine-deep">{c.title}</h2>
            <p className="text-sm leading-relaxed text-ink-soft">{c.desc}</p>
            <span className="mt-auto pt-3 font-mono text-xs text-pine border-t border-line/60">
              {c.stat} →
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
