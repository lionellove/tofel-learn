"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { db } from "@/lib/db";
import { passages } from "@/lib/bank";

interface DraftQuestion {
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
}

const emptyQ = (): DraftQuestion => ({
  stem: "",
  options: ["", "", "", ""],
  answer: "A",
  explanation: "",
});

export default function ImportPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"paste" | "link">("link");
  const [title, setTitle] = useState("");
  const [passageId, setPassageId] = useState("");
  const [paragraphsText, setParagraphsText] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQ()]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function updateQ(i: number, patch: Partial<DraftQuestion>) {
    setQuestions((qs) => qs.map((q, qi) => (qi === i ? { ...q, ...patch } : q)));
  }

  async function save() {
    setMsg(null);
    if (!title.trim()) return setMsg("请填写标题");
    const paragraphs =
      mode === "paste"
        ? paragraphsText
            .split(/\n{2,}|●/)
            .map((p) => p.trim())
            .filter(Boolean)
        : [];

    if (mode === "paste" && paragraphs.length < 2)
      return setMsg("文章至少需要两个段落（用空行分隔）");

    for (const q of questions) {
      if (q.options.some((o) => !o.trim()))
        return setMsg(`题目「${q.stem.slice(0, 20)}…」有空的选项`);
      const n = q.answer.trim().toUpperCase();
      if (!/^[A-F](,[A-F])*$/.test(n)) return setMsg("答案格式应为 A 或 A,C");
    }

    let id: string;
    let wordCount = 0;

    if (mode === "link") {
      const p = passages.find((x) => x.id === passageId);
      if (!p) return setMsg("请选择一篇 TPO 文章");
      id = p.id;
      wordCount = p.wordCount;
    } else {
      id = `custom-${Date.now()}`;
      wordCount = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
    }

    setSaving(true);
    try {
      await db.sets.put({
        id,
        title: title.trim(),
        source: "custom",
        paragraphs:
          mode === "paste" ? paragraphs : [],
        wordCount,
        questions: questions.map((q, i) => ({
          id: `${id}-q${i}`,
          stem: q.stem.trim(),
          options: q.options.map((o) => o.trim()),
          answer: q.answer
            .toUpperCase()
            .split(",")
            .map((c) => c.charCodeAt(0) - 65),
          explanation: q.explanation.trim() || undefined,
        })),
        minutes: Math.max(5, Math.ceil(wordCount / 40)),
      });
      setMsg("已保存！即将跳转…");
      setTimeout(() => router.push(`/reading/${id}`), 800);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <section>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-2">
          Import question set
        </p>
        <h1 className="font-display text-3xl font-semibold text-pine-deep">导入题组</h1>
        <p className="mt-2 text-sm text-ink-soft leading-relaxed">
          把你手头 TPO 资料的题目和答案录进来，生成专属模考题组。文章可以直接挂接文章库里的
          178 篇 TPO 原文，也可以整段粘贴。
        </p>
      </section>

      <div className="flex gap-2">
        {(
          [
            ["link", "挂接 TPO 文章库"],
            ["paste", "粘贴自己的文章"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            onClick={() => setMode(v)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === v
                ? "bg-pine text-surface"
                : "border border-line bg-surface text-ink-soft hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-5 rounded-xl border border-line bg-surface p-6">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">题组标题</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例：TPO 12 Reading Passage 2"
            className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-pine bg-paper/50"
          />
        </label>

        {mode === "link" ? (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">选择文章（{passages.length} 篇）</span>
            <select
              value={passageId}
              onChange={(e) => setPassageId(e.target.value)}
              className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-pine bg-paper/50"
            >
              <option value="">— 选择文章 —</option>
              {passages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}（{p.wordCount} 词）
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">文章内容（段落之间空一行，● 也会被识别为分段）</span>
            <textarea
              value={paragraphsText}
              onChange={(e) => setParagraphsText(e.target.value)}
              rows={10}
              placeholder="Paste the passage here…"
              className="w-full rounded-lg border border-line px-3 py-2 text-sm leading-relaxed outline-none focus:border-pine bg-paper/50 exam-scroll"
            />
          </label>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-pine-deep">
            题目（{questions.length}）
          </h2>
          <button
            onClick={() => setQuestions((qs) => [...qs, emptyQ()])}
            className="rounded-lg border border-line px-3 py-1.5 text-xs hover:border-pine hover:text-pine transition-colors"
          >
            + 加一题
          </button>
        </div>

        {questions.map((q, i) => (
          <div key={i} className="rounded-xl border border-line bg-surface p-5 space-y-3">
            <div className="flex items-start gap-3">
              <span className="font-mono text-sm text-ink-soft mt-2">{i + 1}.</span>
              <textarea
                value={q.stem}
                onChange={(e) => updateQ(i, { stem: e.target.value })}
                rows={2}
                placeholder="题干…"
                className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-pine bg-paper/50"
              />
              {questions.length > 1 && (
                <button
                  onClick={() => setQuestions((qs) => qs.filter((_, qi) => qi !== i))}
                  className="mt-2 text-xs text-ink-soft underline hover:text-amber shrink-0"
                >
                  删除
                </button>
              )}
            </div>
            {q.options.map((opt, oi) => (
              <div key={oi} className="flex items-center gap-2 pl-8">
                <input
                  type="radio"
                  name={`ans-${i}`}
                  checked={q.answer.startsWith(String.fromCharCode(65 + oi))}
                  onChange={() =>
                    updateQ(i, {
                      answer: String.fromCharCode(65 + oi),
                    })
                  }
                  title="设为正确答案"
                  className="accent-[#c2571c]"
                />
                <input
                  value={opt}
                  onChange={(e) =>
                    updateQ(i, {
                      options: q.options.map((o, j) => (j === oi ? e.target.value : o)),
                    })
                  }
                  placeholder={`选项 ${String.fromCharCode(65 + oi)}`}
                  className={`flex-1 rounded-lg border px-3 py-1.5 text-sm outline-none bg-paper/50 ${
                    q.answer.startsWith(String.fromCharCode(65 + oi))
                      ? "border-pine text-pine-deep"
                      : "border-line focus:border-pine"
                  }`}
                />
              </div>
            ))}
            <label className="block pl-8 space-y-1">
              <span className="text-xs text-ink-soft">解析（选填）</span>
              <input
                value={q.explanation}
                onChange={(e) => updateQ(i, { explanation: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-1.5 text-sm outline-none focus:border-pine bg-paper/50"
              />
            </label>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between sticky bottom-4 rounded-xl border border-line bg-surface px-5 py-3 shadow-lg">
        <span className="text-xs text-ink-soft">{msg}</span>
        <button
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-pine px-6 py-2.5 text-sm font-medium text-surface hover:bg-pine-deep disabled:opacity-50 transition-colors"
        >
          {saving ? "保存中…" : "保存并开始练习"}
        </button>
      </div>
    </div>
  );
}
