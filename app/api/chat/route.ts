export const dynamic = 'force-dynamic'
import OpenAI from "openai";

const openai = new OpenAI({
    baseURL: process.env.DEEPSEEK_BASE_URL,
    apiKey: process.env.DEEPSEEK_API_KEY,
});

export async function POST(request: Request) {
    if (!process.env.DEEPSEEK_API_KEY) {
        return Response.json({ error: "DEEPSEEK_API_KEY 未配置" }, { status: 500 });
    }
    const { messages } = await request.json();
    try {
        const stream = await openai.chat.completions.create({
            messages,
            model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
            stream: true,
        });
        const encoder = new TextEncoder();
        const reader = new ReadableStream({
            async start(controller) {
                try {
                    for await (const chunk of stream) {
                        const text = chunk.choices[0].delta.content;
                        if (text) controller.enqueue(encoder.encode(text));
                    }
                } finally {
                    controller.close();
                }
            }
        })
        return new Response(reader, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
        //     return Response.json({
        //     ok: true,
        //     service: "ai-demo",
        //     time: new Date().toISOString(),
        //     completion: stream,
        // });
    }
    catch (error: any) {
        const status = (error as { status?: number }).status;
        if (status === 401) return Response.json({ error: "API Key 无效" }, { status: 401 });
        if (status === 429) return Response.json({ error: "触发限流" }, { status: 429 });
        return Response.json({ error: (error as Error).message }, { status: 502 });
    }
}
