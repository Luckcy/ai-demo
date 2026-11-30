export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    ok: true,
    service: "ai-demo",
    deepseekConfigured: Boolean(process.env.DEEPSEEK_API_KEY),
    time: new Date().toISOString(),
  });
}