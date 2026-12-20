import type OpenAI from "openai";
import { retrieve } from "./rag";

export type ToolStep = {
  round: number;
  tool: string;
  args: string;
  result: string;
};

// 周一：补全两个工具的 description（何时用）和 parameters（JSON Schema）
// 参考 app/api/tool/route.ts 里 get_weather 的写法
export const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_knowledge",
      description: "从知识库中获取相关知识",
      parameters: {
        type: "object",
        properties: {
          // TODO: query（必填）、topK（可选）
          query: {
            type: "string",
            description: "用户查询的问题",
          },
          topK: {
            type: "number",
            description: "获取前多少条数据",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_weather",
      description: "获取天气信息",
      parameters: {
        type: "object",
        properties: {
          location: {
            type: "string",
            description: "用户查询的地区名称",
          },
        },
        required: ["location"],
      },
    },
  },
];

// 周二：解析 args（模型给的 JSON 字符串），按 name 分发
// - search_knowledge: retrieve(query, topK) → [{ id, score, text }]
// - get_weather: 返回 mock 数据（temperature / condition / humidity）
export async function executeTool(name: string, args: string): Promise<unknown> {
  switch (name) {
    case "search_knowledge":
      const { query, topK } = JSON.parse(args);
      return retrieve(query, topK);
    case "get_weather":
      return {
        temperature: 20,
        condition: "晴天",
        humidity: 60,
      };
  }
  throw new Error(`工具尚未实现: ${name} (${args})`);
}
