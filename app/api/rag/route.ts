export const dynamic = 'force-dynamic'
import OpenAI from "openai";
import { retrieve } from "../../../lib/rag"

const openai = new OpenAI({
  baseURL: process.env.DEEPSEEK_BASE_URL,
  apiKey: process.env.DEEPSEEK_API_KEY,
});

export async function POST(request: Request) {
  if (!process.env.DEEPSEEK_API_KEY) {
    return Response.json({ error: "DEEPSEEK_API_KEY 未配置" }, { status: 500 });
  }
  const { messages, topK } = await request.json();
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "question 必填" }, { status: 400 });
  }
  try {
    const hits = (await retrieve(messages[messages.length - 1].content, topK));
    const context = hits.map(chunk => `[${chunk.id}] ${chunk.text}`).join("\n\n");
    const completion = await openai.chat.completions.create({
      messages: [{ role: "system", content: `只根据下面的资料回答，资料中没有的信息回答“资料未提及”，不要编造。\n\n${context}` }, ...messages],
      model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
    });
    return Response.json({
      answer: completion.choices[0].message?.content ?? "",
      sources: hits.map(({ id, score, text }) => ({ id, score, text })),
    });
  }
  catch (error: any) {
    const status = (error as { status?: number }).status;
    if (status === 401) return Response.json({ error: "API Key 无效" }, { status: 401 });
    if (status === 429) return Response.json({ error: "触发限流" }, { status: 429 });
    return Response.json({ error: (error as Error).message }, { status: 502 });
  }
}
