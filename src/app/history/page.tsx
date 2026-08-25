"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "@/lib/db";
import { demoSets, resolveSetParagraphs } from "@/lib/bank";
import type { Question, ReadingSet } from "@/lib/types";

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  return `${m} min`;
}

export default function HistoryPage() {
  const attempts = useLiveQuery(
    () => db.attempts.orderBy("createdAt").reverse().toArray(),
    [],
    undefined
  );
  const essays = useLiveQuery(
    () => db.essays.orderBy("createdAt").reverse().toArray(),
    [],
    undefined
  );
  const customSets = useLiveQuery(() => db.sets.toArray(), [], undefined);
  const [openAttempt, setOpenAttempt] = useState<number | null>(null);

  const allSets: ReadingSet[] = [...(customSets ?? []), ...demoSets];

  const readingAttempts = attempts?.filter((a) => a.kind === "reading") ?? [];

  async function clearAll() {
    if (!confirm("确定清空全部练习记录？此操作不可撤销。")) return;
    await db.attempts.clear();
    await db.essays.clear();
  }

  function findQuestions(refId: string): {
    set: ReadingSet;
    questions: Map<string, Question>;
  } | null {
    const set = allSets.find((s) => s.id === refId);
    if (!set) return null;
    return { set, questions: new Map(set.questions.map((q) => [q.id, q])) };
  }

  return (
    <div className="space-y-10">
      <section className="flex items-end justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-2">
            History & Review
          </p>
          <h1 className="font-display text-3xl font-semibold text-pine-deep">记录与错题本</h1>
        </div>
        {(attempts?.length ?? 0) + (essays?.length ?? 0) > 0 && (
          <button
            onClick={clearAll}
            className="text-xs text-ink-soft underline hover:text-amber"
          >
            清空记录
          </button>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-pine-deep mb-4">
          阅读练习 · 错题回顾
        </h2>
        {attempts === undefined ? (
          <p className="text-sm text-ink-soft">加载中…</p>
        ) : readingAttempts.length === 0 ? (
          <p className="text-sm text-ink-soft rounded-xl border border-dashed border-line bg-surface p-6 text-center">
            还没有阅读记录，去{" "}
            <Link href="/reading" className="underline hover:text-ink">
              做一套题
            </Link>{" "}
            吧。
          </p>
        ) : (
          <div className="space-y-3">
            {readingAttempts.map((a) => {
              const found = findQuestions(a.refId);
              const isOpen = openAttempt === a.id;
              const pct = a.total > 0 ? Math.round((a.correct / a.total) * 100) : 0;
              return (
                <div key={a.id} className="rounded-xl border border-line bg-surface overflow-hidden">
                  <button
                    onClick={() => setOpenAttempt(isOpen ? null : a.id!)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-paper/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="block font-medium truncate">{a.title}</span>
                      <span className="block font-mono text-[11px] text-ink-soft mt-0.5">
                        {new Date(a.createdAt).toLocaleString("zh-CN")} · 用时{" "}
                        {fmt(a.durationSec)}
                      </span>
                    </div>
                    <div className="shrink-0 flex items-center gap-3">
                      <span
                        className={`font-mono font-semibold ${
                          pct >= 80 ? "text-pine" : pct >= 50 ? "text-ink" : "text-amber"
                        }`}
                      >
                        {a.correct}/{a.total}
                      </span>
                      <span className="text-ink-soft text-xs">{isOpen ? "▲" : "▼"}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-line px-5 py-4 space-y-4 bg-paper/40">
                      {a.wrongIds.length === 0 ? (
                        <p className="text-sm text-pine">全对，漂亮！</p>
                      ) : (
                        a.wrongIds.map((wid) => {
                          const q = found?.questions.get(wid);
                          if (!q) return null;
                          const letters = ["A", "B", "C", "D", "E", "F"];
                          return (
                            <div key={wid} className="rounded-lg border border-amber/50 bg-amber-soft/30 p-4">
                              <p className="text-sm font-medium">{q.stem}</p>
                              <p className="mt-1.5 text-sm text-pine-deep">
                                正确答案：
                                <span className="font-mono">
                                  {q.answer.map((i) => letters[i]).join("、")}
                                </span>
                              </p>
                              {q.explanation && (
                                <p className="mt-1 text-xs text-ink-soft leading-relaxed">
                                  解析：{q.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })
                      )}
                      <details>
                        <summary className="cursor-pointer text-xs text-ink-soft hover:text-ink">
                          重读原文
                        </summary>
                        <div className="mt-3 max-h-64 overflow-y-auto exam-scroll rounded-lg border border-line bg-surface p-4 space-y-3 text-sm leading-relaxed">
                          {(found ? resolveSetParagraphs(found.set) : []).map((p, i) => (
                            <p key={i}>{p}</p>
                          ))}
                        </div>
                      </details>
                      <Link
                        href={`/reading/${a.refId}`}
                        className="inline-block text-sm text-pine underline hover:text-pine-deep"
                      >
                        重做这套题 →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-pine-deep mb-4">写作存档</h2>
        {essays === undefined ? (
          <p className="text-sm text-ink-soft">加载中…</p>
        ) : essays.length === 0 ? (
          <p className="text-sm text-ink-soft rounded-xl border border-dashed border-line bg-surface p-6 text-center">
            还没有作文存档。
          </p>
        ) : (
          <div className="space-y-3">
            {essays.map((e) => (
              <details key={e.id} className="rounded-xl border border-line bg-surface px-5 py-4">
                <summary className="cursor-pointer flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <span className="block font-medium truncate">{e.title}</span>
                    <span className="block font-mono text-[11px] text-ink-soft mt-0.5">
                      {new Date(e.createdAt).toLocaleString("zh-CN")} · {e.words} 词 · 用时{" "}
                      {fmt(e.durationSec)}
                    </span>
                  </div>
                  {e.grade && (
                    <span className="shrink-0 font-mono font-semibold text-pine">
                      {e.grade.overall}/{e.grade.max}
                    </span>
                  )}
                </summary>
                <div className="mt-4 space-y-3 border-t border-line pt-4">
                  {e.grade && (
                    <div className="space-y-1.5">
                      {e.grade.rubric.map((r) => (
                        <p key={r.dimension} className="text-xs text-ink-soft">
                          <span className="font-medium text-ink">{r.dimension}</span> {r.score}/
                          {r.max} — {r.comment}
                        </p>
                      ))}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
                    {e.essay}
                  </p>
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
