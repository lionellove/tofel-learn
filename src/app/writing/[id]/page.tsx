"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { db } from "@/lib/db";
import { getWritingTask } from "@/lib/bank";
import type { GradeResult } from "@/lib/types";

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function WritingPractice() {
  const params = useParams<{ id: string }>();
  const task = useMemo(() => getWritingTask(params.id), [params.id]);

  const [started, setStarted] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [essay, setEssay] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!task || !started || submitted) return;
    const t = setInterval(() => {
      setElapsed((e) => e + 1);
      setRemaining((r) => {
        if (r <= 1) return 0;
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [task, started, submitted]);

  function begin() {
    if (!task) return;
    setRemaining(task.minutes * 60);
    setStarted(true);
    setTimeout(() => taRef.current?.focus(), 50);
  }

  async function submit() {
    if (!task) return;
    setSubmitted(true);
    setGrading(true);
    setError(null);
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskType: task.type,
          prompt: task.prompt,
          reading: task.reading,
          transcript: task.transcript,
          essay,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data: GradeResult = await res.json();
      setGrade(data);
      const words = essay.trim().split(/\s+/).filter(Boolean).length;
      await db.essays.add({
        taskId: task.id,
        taskType: task.type,
        title: task.title,
        essay,
        words,
        durationSec: elapsed,
        grade: data,
        createdAt: Date.now(),
      });
      await db.attempts.add({
        kind: "writing",
        refId: task.id,
        title: task.title,
        total: 1,
        correct: 1,
        durationSec: elapsed,
        createdAt: Date.now(),
        wrongIds: [],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "批改失败");
    } finally {
      setGrading(false);
    }
  }

  const words = essay.trim().split(/\s+/).filter(Boolean).length;

  if (!task) {
    return (
      <div className="py-20 text-center text-ink-soft">
        <p>未找到该写作任务。</p>
        <Link href="/writing" className="underline mt-2 inline-block hover:text-ink">
          ← 返回
        </Link>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="max-w-xl mx-auto py-16 space-y-6 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber">
          {task.type} · {task.minutes} min
        </p>
        <h1 className="font-display text-3xl font-semibold text-pine-deep">{task.title}</h1>
        <div className="rounded-xl border border-line bg-surface p-6 text-left text-sm leading-relaxed whitespace-pre-wrap">
          {task.prompt}
        </div>
        {(task.reading || task.transcript) && (
          <p className="text-xs text-ink-soft">
            综合写作：开始后先阅读材料，点击「显示讲座记录」查看听力内容。
          </p>
        )}
        <button
          onClick={begin}
          className="rounded-lg bg-pine px-8 py-3 font-medium text-surface hover:bg-pine-deep transition-colors"
        >
          开始计时
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pb-10">
        <div className="rounded-xl border border-line bg-surface p-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft mb-4">
            {grading ? "AI 批改中…" : "批改结果"}
          </p>
          {grading && (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 bg-paper rounded w-3/4" />
              <div className="h-4 bg-paper rounded w-full" />
              <div className="h-4 bg-paper rounded w-5/6" />
            </div>
          )}
          {error && (
            <div className="text-sm text-amber leading-relaxed">
              批改失败:{error}
              <br />
              <span className="text-ink-soft text-xs">
                请确认已在 Vercel（或本地 .env.local）配置 DEEPSEEK_API_KEY。
              </span>
            </div>
          )}
          {!grading && !error && !grade && (
            <p className="text-sm text-ink-soft">作文已保存。</p>
          )}
          {grade && (
            <div className="space-y-5">
              <p className="font-display text-5xl font-semibold text-pine">
                {grade.overall}
                <span className="text-2xl text-ink-soft">/{grade.max}</span>
              </p>
              <p className="text-sm leading-relaxed">{grade.summary}</p>
              <div className="space-y-3">
                {grade.rubric.map((r) => (
                  <div key={r.dimension}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{r.dimension}</span>
                      <span className="font-mono text-ink-soft">
                        {r.score}/{r.max}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-paper overflow-hidden">
                      <div
                        className="h-full bg-pine"
                        style={{ width: `${(r.score / r.max) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-ink-soft leading-relaxed">{r.comment}</p>
                  </div>
                ))}
              </div>
              {grade.suggestions.length > 0 && (
                <div className="border-t border-line pt-4">
                  <p className="font-mono text-xs uppercase tracking-widest text-amber mb-2">
                    Suggestions
                  </p>
                  <ul className="space-y-1.5 list-disc pl-5 text-sm text-ink-soft leading-relaxed">
                    {grade.suggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <details className="rounded-xl border border-line bg-surface p-5">
          <summary className="cursor-pointer text-sm font-medium">查看我的作文</summary>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
            {essay}
          </p>
        </details>

        <div className="flex justify-center gap-6">
          <Link href="/history" className="underline text-sm text-ink-soft hover:text-ink">
            历史记录 →
          </Link>
          <Link href="/writing" className="underline text-sm text-ink-soft hover:text-ink">
            再写一篇 →
          </Link>
        </div>
      </div>
    );
  }

  const showMaterials = task.reading || task.transcript;

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-16">
      <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-5 py-3 sticky top-20 z-20 shadow-sm">
        <span
          className={`font-mono text-2xl font-semibold tabular-nums ${
            remaining <= 120 ? "text-amber" : "text-pine"
          }`}
        >
          {fmt(remaining)}
        </span>
        <span className="font-mono text-xs text-ink-soft">{words} words</span>
      </div>

      <div className="rounded-xl border border-line bg-surface p-6 text-sm leading-relaxed whitespace-pre-wrap">
        {task.prompt}
      </div>

      {showMaterials && (
        <details className="rounded-xl border border-line bg-amber-soft/30 p-5">
          <summary className="cursor-pointer text-sm font-medium text-amber">
            {task.reading ? "阅读材料 / 讲座记录" : "讲座记录"}
          </summary>
          <div className="mt-3 space-y-3 text-sm leading-relaxed">
            {task.reading?.map((p, i) => (
              <p key={`r${i}`}>{p}</p>
            ))}
            {task.reading && task.transcript && <hr className="border-line" />}
            {task.transcript?.map((p, i) => (
              <p key={`t${i}`} className="italic text-ink-soft">
                {p}
              </p>
            ))}
          </div>
        </details>
      )}

      <textarea
        ref={taRef}
        value={essay}
        onChange={(e) => setEssay(e.target.value)}
        placeholder="Begin your essay here…"
        className="w-full h-[420px] resize-y rounded-xl border border-line bg-surface p-6 text-[15px] leading-[1.9] outline-none focus:border-pine transition-colors exam-scroll"
      />

      <div className="flex items-center justify-between gap-4">
        <Link href="/writing" className="underline text-xs text-ink-soft hover:text-ink">
          放弃本次练习
        </Link>
        <button
          onClick={submit}
          disabled={words < 20}
          className="rounded-lg bg-amber px-8 py-3 font-medium text-white hover:bg-amber/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          提交并批改{remaining === 0 ? "（时间到）" : ""}
        </button>
      </div>
    </div>
  );
}
