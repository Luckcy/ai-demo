export const dynamic = 'force-dynamic'
import OpenAI from "openai";

const openai = new OpenAI({
    baseURL: process.env.DEEPSEEK_BASE_URL,
    apiKey: process.env.DEEPSEEK_API_KEY,
});

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": `获取指定城市的实时天气。
            当用户询问天气、气温、是否下雨、要不要带伞、穿衣建议时使用。
            返回当前温度（摄氏度）、天气状况和湿度`,
            "parameters": {
                "type": "object",
                "properties": {
                    "location": {
                        "type": "string",
                        "description": '城市名称，如"武汉"或"武汉, 湖北"'
                    }
                },
                "required": ["location"]
            }
        }
    }
]
async function send_messages(messages: any) {
    const response = await openai.chat.completions.create({
        messages,
        model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
        tools: tools,
    } as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming);
    return response.choices[0].message;
}

export async function POST(request: Request) {
    if (!process.env.DEEPSEEK_API_KEY) {
        return Response.json({ error: "DEEPSEEK_API_KEY 未配置" }, { status: 500 });
    }
    const { messages } = await request.json();
    try {
        const response = await send_messages(messages);
        console.log("send_messages executed successfully" + JSON.stringify(response.tool_calls));
        if (!response.tool_calls || !response.tool_calls?.filter(t => t.type === "function")) {
            // 没有触发工具
            return Response.json(response, { status: 200 });
        }
        const tool: any = response.tool_calls[0];
        console.log("② 模型解析出的参数 =", tool.function.arguments);
        const result = { temperature: 13, condition: "多云", humidity: 62, unit: "℃" };
        messages.push(response)
        messages.push({
            "role": "tool",
            "content": JSON.stringify(result),
            "tool_call_id": tool.id
        })
        const finalResult = await send_messages(messages);
        console.log("send_messages executed successfully" + JSON.stringify(finalResult));
        return Response.json(finalResult, { status: 200 });
    }
    catch (error: any) {
        const status = (error as { status?: number }).status;
        if (status === 401) return Response.json({ error: "API Key 无效" }, { status: 401 });
        if (status === 429) return Response.json({ error: "触发限流" }, { status: 429 });
        return Response.json({ error: (error as Error).message }, { status: 502 });
    }
}
