import type OpenAI from "openai";
import { retrieve } from "./rag";

export type ToolStep = {
  round: number;
  tool: string;
  args: string;
  result: string;
};

export const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_knowledge",
      description: "从知识库中获取相关知识",
      parameters: {
        type: "object",
        properties: {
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

export async function executeTool(name: string, args: string, topK?: number): Promise<unknown> {
  switch (name) {
    case "search_knowledge":
      const { query, topK: modelTopK } = JSON.parse(args);
      return retrieve(query, topK ?? modelTopK);
    case "get_weather":
      return {
        temperature: 20,
        condition: "晴天",
        humidity: 60,
      };
  }
  throw new Error(`工具尚未实现: ${name} (${args})`);
}
