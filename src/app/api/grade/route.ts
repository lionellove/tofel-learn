import { NextResponse } from "next/server";

const RUBRIC: Record<string, { max: number; dimensions: string[] }> = {
  independent: {
    max: 5,
    dimensions: ["观点与展开", "组织结构", "语言运用"],
  },
  academic: {
    max: 5,
    dimensions: ["观点明确性", "论证参与度", "语言运用"],
  },
  integrated: {
    max: 5,
    dimensions: ["要点还原", "信息组织", "语言运用"],
  },
};

export async function POST(req: Request) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "未配置 DEEPSEEK_API_KEY 环境变量" },
      { status: 500 }
    );
  }

  let body: {
    taskType: string;
    prompt: string;
    reading?: string[];
    transcript?: string[];
    essay: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const rubric = RUBRIC[body.taskType] ?? RUBRIC.independent;

  const materials = [
    body.reading ? `【阅读材料】\n${body.reading.join("\n")}` : "",
    body.transcript ? `【讲座记录】\n${body.transcript.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const system = `你是托福写作考官。按 ETS 官方 rubric 从严批改，不要客套。维度：${rubric.dimensions.join(
    "、"
  )}，每项满分 ${rubric.max} 分，总分 = 三维平均后四舍五入。
严格以 JSON 输出（不要 markdown 代码块）：
{"overall":number,"max":${rubric.max},"summary":"2-3句中文总评","rubric":[{"dimension":"...","score":number,"max":${rubric.max},"comment":"中文点评，引用原文具体句子说明问题"}],"suggestions":["3-5条具体可操作的改进建议，含词汇/句式升级示例"]}`;

  const user = `${body.prompt}\n\n${materials}\n\n【考生作文】\n${body.essay}`;

  try {
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(120_000),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `DeepSeek API 错误 (${res.status}): ${text.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      choices: { message: { content: string } }[];
    };
    const grade = JSON.parse(data.choices[0].message.content);
    return NextResponse.json(grade);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "unknown error" },
      { status: 502 }
    );
  }
}
