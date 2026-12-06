import { link } from "fs";

const steps = [
  {
    day: "Day 1",
    title: "环境与第一个页面",
    detail: "跑通项目、改首页、完成首次提交",
  },
  {
    day: "Day 2",
    title: "流式对话",
    detail: "写 /api/chat，接通 DeepSeek，逐字输出",
    link: "/chat",
  },
  {
    day: "Day 3",
    title: "多轮对话",
    detail: "messages 历史、loading、错误处理",
    link: "/chat",
  },
  {
    day: "Day 4",
    title: "工具调用",
    detail: "手写 agent loop，完成 function calling",
    link: "/tool",
  },
];

export const dynamic = "force-dynamic";

export default function Home() {
  const hasKey = Boolean(process.env.DEEPSEEK_API_KEY);

  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">第 1 周 · 2026-11-30 起</p>
        <h1>AI 应用练习</h1>
        <p className="lede">
          Next.js 16 + DeepSeek，从流式对话到工具调用。这个模板只搭骨架，
          聊天功能留给你在 Day 2 亲手写。
        </p>
        <div className="actions">
          <a className="button primary" href="/api/health">
            检查接口状态
          </a>
          <a
            className="button"
            href="https://platform.deepseek.com"
            target="_blank"
            rel="noreferrer"
          >
            申请 API Key
          </a>
        </div>
      </section>

      <section className="status">
        <div>
          <span className={hasKey ? "dot ok" : "dot warn"} />
          <strong>DeepSeek API Key</strong>
        </div>
        <p>
          {hasKey
            ? "已配置。Day 2 可以直接在 /api/chat 里使用。"
            : "未配置。复制 .env.local.example 为 .env.local，填入 Key 后重启 dev。"}
        </p>
      </section>

      <section className="grid">
        {steps.map((step) => (
          <article className="card" key={step.day}>
            <a href={step.link || '#'} className="card-link" >
              <span className="tag">{step.day}</span>
              <h2>{step.title}</h2>
              <p>{step.detail}</p>
            </a>
          </article>
        ))}
      </section>

      <section className="notes">
        <h2>今天先做三件事</h2>
        <ol>
          <li>运行 npm run dev，打开 localhost:3000，确认页面正常。</li>
          <li>复制 .env.local.example 为 .env.local，填入 DeepSeek Key，重启。</li>
          <li>git init，完成第一次 commit。</li>
        </ol>
        <p className="hint">
          详细安排见 study-plan/week1-plan-2026-11-30.md
        </p>
      </section>
    </main>
  );
}