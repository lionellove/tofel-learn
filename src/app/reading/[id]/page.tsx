"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import {
  demoSets,
  resolveSetParagraphs,
  resolveSetWordCount,
} from "@/lib/bank";
import type { ReadingSet } from "@/lib/types";

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ReadingPractice() {
  const params = useParams<{ id: string }>();
  const setId = params.id;

  const demo = useMemo(
    () => demoSets.find((s) => s.id === setId),
    [setId]
  );
  const customSet = useLiveQuery(
    () => (demo ? undefined : db.sets.get(setId)),
    [setId, demo],
    undefined
  );

  const set: ReadingSet | undefined = demo ?? customSet;
  const paragraphs = set ? resolveSetParagraphs(set) : [];
  const [started, setStarted] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!set || !started || submitted) return;
    timerRef.current = setInterval(() => {
      setElapsed((e) => e + 1);
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(timerRef.current!);
          setSubmitted(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [set, started, submitted]);

  function begin() {
    if (!set) return;
    setRemaining((set.minutes ?? 18) * 60);
    setStarted(true);
  }

  function toggleOption(qid: string, idx: number) {
    if (submitted) return;
    setAnswers((prev) => {
      const cur = prev[qid] ?? [];
      if (cur.includes(idx)) {
        return { ...prev, [qid]: cur.filter((i) => i !== idx) };
      }
      return { ...prev, [qid]: [...cur, idx].sort() };
    });
  }

  const results = useMemo(() => {
    if (!set || !submitted) return null;
    let correct = 0;
    const wrongIds: string[] = [];
    for (const q of set.questions) {
      const picked = answers[q.id] ?? [];
      const ok =
        picked.length === q.answer.length &&
        q.answer.every((a) => picked.includes(a));
      if (ok) correct++;
      else wrongIds.push(q.id);
    }
    return { correct, total: set.questions.length, wrongIds };
  }, [set, submitted, answers]);

  useEffect(() => {
    if (!results || !set) return;
    db.attempts.add({
      kind: "reading",
      refId: set.id,
      title: set.title,
      total: results.total,
      correct: results.correct,
      durationSec: elapsed,
      createdAt: Date.now(),
      wrongIds: results.wrongIds,
    });
  }, [results, set, elapsed]);

  if (customSet === undefined && !demo) {
    return (
      <div className="py-20 text-center text-ink-soft">
        <p>加载中…</p>
      </div>
    );
  }

  if (!set) {
    return (
      <div className="py-20 text-center text-ink-soft">
        <p>未找到该题组。</p>
        <Link href="/reading" className="underline mt-2 inline-block hover:text-ink">
          ← 返回
        </Link>
      </div>
    );
  }

  if (paragraphs.length === 0) {
    return (
      <div className="py-20 text-center text-ink-soft">
        <p>该题组没有文章内容。</p>
        <Link href="/reading" className="underline mt-2 inline-block hover:text-ink">
          ← 返回
        </Link>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber">Reading drill</p>
        <h1 className="font-display text-4xl font-semibold text-pine-deep">{set.title}</h1>
        <p className="text-sm text-ink-soft leading-relaxed">
          {resolveSetWordCount(set)} 词 · {set.questions.length} 道选择题 ·{" "}
          {set.minutes ?? 18} 分钟限时。倒计时结束后自动交卷。
        </p>
        <button
          onClick={begin}
          className="rounded-lg bg-pine px-8 py-3 font-medium text-surface hover:bg-pine-deep transition-colors"
        >
          开始计时
        </button>
        <div>
          <Link href="/reading" className="underline text-xs text-ink-soft hover:text-ink">
            先不做了，回去
          </Link>
        </div>
      </div>
    );
  }

  if (submitted && results && set) {
    const pct = Math.round((results.correct / results.total) * 100);
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-xl border border-line bg-surface p-8 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">Score</p>
          <p className="font-display text-5xl font-semibold text-pine mt-2">
            {results.correct}
            <span className="text-2xl text-ink-soft">/{results.total}</span>
          </p>
          <p className="font-mono text-sm text-ink-soft mt-2">
            正确率 {pct}% · 用时 {fmt(elapsed)}
          </p>
          <div className="mt-5 h-2 rounded-full bg-paper overflow-hidden">
            <div
              className="h-full bg-pine transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="space-y-4">
          {set.questions.map((q, qi) => {
            const picked = answers[q.id] ?? [];
            const ok =
              picked.length === q.answer.length &&
              q.answer.every((a) => picked.includes(a));
            const letters = ["A", "B", "C", "D", "E", "F"];
            return (
              <div
                key={q.id}
                className={`rounded-xl border p-5 ${
                  ok ? "border-line bg-surface" : "border-amber/60 bg-amber-soft/40"
                }`}
              >
                <p className="font-medium text-sm">
                  <span className="font-mono text-ink-soft mr-2">{qi + 1}.</span>
                  {q.stem}
                  {!ok && (
                    <span className="ml-2 font-mono text-[10px] uppercase text-amber">
                      wrong
                    </span>
                  )}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {q.options.map((opt, oi) => (
                    <li
                      key={oi}
                      className={`flex gap-2 px-2 py-1 rounded ${
                        q.answer.includes(oi)
                          ? "bg-pine/10 text-pine-deep font-medium"
                          : picked.includes(oi)
                            ? "bg-amber/10 text-amber line-through"
                            : "text-ink-soft"
                      }`}
                    >
                      <span className="font-mono">{letters[oi]}.</span>
                      <span>{opt}</span>
                    </li>
                  ))}
                </ul>
                {q.explanation && !ok && (
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft border-t border-line/60 pt-2">
                    解析：{q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-center gap-4 pb-8">
          <Link href="/history" className="underline text-sm text-ink-soft hover:text-ink">
            查看记录与错题本 →
          </Link>
        </div>
      </div>
    );
  }

  const letters = ["A", "B", "C", "D", "E", "F"];
  const answeredCount = Object.values(answers).filter((a) => a.length > 0).length;

  return (
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5 items-start">
      <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-7rem)] overflow-y-auto exam-scroll rounded-xl border border-line bg-surface p-7 sm:p-9 leading-[1.95] text-[15px]">
        <h1 className="font-display text-2xl font-semibold text-pine-deep mb-6 sticky top-0 bg-surface pb-2">
          {set.title}
        </h1>
        {paragraphs.map((para, i) => (
          <p key={i} className="mb-4 indent-8 first-letter:tracking-normal">
            {para}
          </p>
        ))}
      </div>

      <div className="space-y-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto exam-scroll lg:pr-1 pb-24 lg:pb-4">
        <div className="sticky top-0 z-10 flex items-center justify-between rounded-xl border border-line bg-surface px-5 py-3 shadow-sm">
          <span
            className={`font-mono text-2xl font-semibold tabular-nums ${
              remaining <= 60 ? "text-amber animate-pulse" : "text-pine"
            }`}
          >
            {fmt(remaining)}
          </span>
          <span className="font-mono text-xs text-ink-soft">
            {answeredCount}/{set.questions.length} answered
          </span>
        </div>

        {set.questions.map((q, qi) => {
          const picked = answers[q.id] ?? [];
          return (
            <div key={q.id} className="rounded-xl border border-line bg-surface p-5">
              <p className="text-sm font-medium leading-relaxed">
                <span className="font-mono text-ink-soft mr-2">{qi + 1}.</span>
                {q.stem}
              </p>
              <div className="mt-3 space-y-1.5">
                {q.options.map((opt, oi) => {
                  const active = picked.includes(oi);
                  return (
                    <button
                      key={oi}
                      onClick={() => toggleOption(q.id, oi)}
                      className={`w-full text-left flex gap-2.5 items-start px-3 py-2 rounded-lg border text-sm transition-colors ${
                        active
                          ? "border-pine bg-pine/10 text-pine-deep font-medium"
                          : "border-transparent hover:border-line hover:bg-paper text-ink"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[11px] ${
                          active
                            ? "border-pine bg-pine text-surface"
                            : "border-line text-ink-soft"
                        }`}
                      >
                        {letters[oi]}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <button
          onClick={() => setSubmitted(true)}
          className="sticky bottom-0 w-full rounded-lg bg-amber px-6 py-3 font-medium text-white hover:bg-amber/90 transition-colors shadow-lg"
        >
          交卷（{answeredCount}/{set.questions.length} 已作答）
        </button>
      </div>
    </div>
  );
}
