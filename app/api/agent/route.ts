export const dynamic = 'force-dynamic'
import OpenAI from "openai";
import { tools, executeTool, type ToolStep } from "../../../lib/tools";

const openai = new OpenAI({
  baseURL: process.env.DEEPSEEK_BASE_URL,
  apiKey: process.env.DEEPSEEK_API_KEY,
});

const MAX_ROUNDS = 5;

async function send_messages(messages: any, topK: number, steps: ToolStep[] = []) {
  const request = await openai.chat.completions.create({
    messages,
    model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
    tools: tools,
  } as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming);
  const response = request.choices[0].message;
  if (!response.tool_calls || !response.tool_calls?.length) {
    // 没有触发工具
    return { answer: response.content ?? "", steps };
  }
  messages.push(response)
  for (const toolCall of response.tool_calls) {
    if (toolCall.type !== "function") continue;
    const toolResult: any = await executeTool(toolCall.function.name, toolCall.function.arguments, topK);
    messages.push({
      "role": "tool",
      "content": JSON.stringify(toolResult),
      "tool_call_id": toolCall.id
    })
    steps.push({ round: steps.length + 1, tool: toolCall.function.name, args: toolCall.function.arguments, result: JSON.stringify(toolResult) });
  }
  if (steps.length < MAX_ROUNDS) {
    return send_messages(messages, topK, steps);
  } else {
    return { answer: response.content ?? `已达到最大工具调用次数（${MAX_ROUNDS}），未能得出结论。`, steps };
  }
}
export async function POST(request: Request) {
  if (!process.env.DEEPSEEK_API_KEY) {
    return Response.json({ error: "DEEPSEEK_API_KEY 未配置" }, { status: 500 });
  }
  const { messages, topK } = await request.json();
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "messages 必填" }, { status: 400 });
  }
  try {
    const response = await send_messages(messages, topK);
    // 周一~周三：Agent 循环，成功时返回 { answer, steps }
    //   1. chat.completions.create({ model, messages, tools })
    //   2. 没有 tool_calls → 跳出循环，answer = message.content
    //   3. 有 tool_calls → 把 assistant 消息加进历史 → 逐个 executeTool
    //      → 以 { role: "tool", tool_call_id, content } 回填 → 下一轮
    //   4. 最多 MAX_ROUNDS 轮，触发时也要给出回答而不是挂起
    //   steps 每项记录一轮工具调用，页面靠它展示工具轨迹
    return Response.json(response, { status: 200 });
  }
  catch (error: any) {
    const status = (error as { status?: number }).status;
    if (status === 401) return Response.json({ error: "API Key 无效" }, { status: 401 });
    if (status === 429) return Response.json({ error: "触发限流" }, { status: 429 });
    return Response.json({ error: (error as Error).message }, { status: 502 });
  }
}
