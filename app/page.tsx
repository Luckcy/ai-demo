const features = [
  {
    tag: "Week 1",
    title: "流式对话",
    detail: "/api/chat 用 ReadableStream 逐段输出，前端边收边渲染",
    link: "/chat",
  },
  {
    tag: "Week 1",
    title: "工具调用",
    detail: "手写两轮 Function Calling：模型要调 get_weather，回填结果后再生成",
    link: "/tool",
  },
  {
    tag: "Week 2",
    title: "RAG 问答",
    detail: "制度文档切块 + embedding + cosine top-3，答案附引用来源",
    link: "/rag",
  },
  {
    tag: "Week 3",
    title: "最小 Agent",
    detail: "模型自选 search_knowledge / get_weather，最多 5 轮工具调用，展示工具轨迹",
    link: "/agent",
  },
];

export const dynamic = "force-dynamic";

export default function Home() {
  const hasKey = Boolean(process.env.DEEPSEEK_API_KEY);

  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">ai-demo · Next.js 16</p>
        <h1>从流式对话到最小 Agent</h1>
        <p className="lede">
          不引框架、不引向量库：流式对话 → Function Calling → RAG → 手写工具循环，
          每一步都自己实现一遍。
        </p>
        <div className="actions">
          <a className="button primary" href="/api/health">
            检查接口状态
          </a>
          <a
            className="button"
            href="https://github.com/Luckcy/ai-demo"
            target="_blank"
            rel="noreferrer"
          >
            查看源码
          </a>
        </div>
      </section>

      <section className="status">
        <div>
          <span className={hasKey ? "dot ok" : "dot warn"} />
          <strong>模型 API Key（DEEPSEEK_API_KEY）</strong>
        </div>
        <p>
          {hasKey
            ? "已配置，可以直接访问下面四个入口。"
            : "未配置。复制 .env.local.example 为 .env.local，填入 Key 后重启 npm run dev。"}
        </p>
      </section>

      <section className="grid">
        {features.map((feature) => (
          <article className="card" key={feature.title}>
            <a href={feature.link} className="card-link">
              <span className="tag">{feature.tag}</span>
              <h2>{feature.title}</h2>
              <p>{feature.detail}</p>
            </a>
          </article>
        ))}
      </section>

      <section className="notes">
        <h2>四条链路的分工</h2>
        <ol>
          <li>/api/rag：流程固定，每次都先检索 top-3 再交给模型生成。</li>
          <li>/api/agent：把检索包成工具，由模型自己决定查不查、查几次、query 怎么写。</li>
          <li>/api/tool：最小 Function Calling 演示，只挂一个 mock 天气工具。</li>
          <li>设计细节见 docs/rag-design.md，完整复盘见 README。</li>
        </ol>
        <p className="hint">
          环境变量沿用 DEEPSEEK_* 命名，当前实际调用智谱 GLM-5.3-Flash 与 embedding-3。
        </p>
      </section>
    </main>
  );
}
