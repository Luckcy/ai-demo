# ai-demo

从 0 手写的 AI 应用练习项目：不引框架、不引向量库，依次实现 **流式对话 → Function Calling → RAG → 最小 Agent**。

- 技术文章：[RAG 到 Agent 的最小实现：工具让模型自己选路](https://juejin.cn/post/7722873224531820553)
- 仓库：GitHub [Luckcy/ai-demo](https://github.com/Luckcy/ai-demo) ｜ Gitee [luckcy1/ai-demo](https://gitee.com/luckcy1/ai-demo)

## 功能

| 能力 | 页面 | 接口 | 说明 |
|---|---|---|---|
| 流式对话 | `/chat` | `POST /api/chat` | `ReadableStream` 逐段返回，前端 `getReader()` 累加渲染 |
| 工具调用 | `/tool` | `POST /api/tool` | 手写两轮 Function Calling：模型要调 `get_weather`（mock）→ 回填 tool 消息 → 二轮生成回答 |
| RAG 问答 | `/rag` | `POST /api/rag` | 固定先检索 top-3，塞进 system prompt 作答，返回 `answer` + `sources`（引用来源折叠区） |
| 最小 Agent | `/agent` | `POST /api/agent` | 同一套工具交给模型自选：`search_knowledge`（包 `retrieve()`）+ `get_weather`，最多 5 轮工具调用，返回 `answer` + `steps`（页面显示工具轨迹） |
| 健康检查 | `/` | `GET /api/health` | 返回 `ok` 与 Key 是否已配置 |

`/api/rag` 流程固定、每次必检索；`/api/agent` 由模型自己决定查不查、查几次、query 和 topK 怎么传。

## 技术栈

- Next.js 16（App Router）+ React 19 + TypeScript 5
- `openai` SDK（OpenAI 兼容协议）；当前实际调用 **智谱 GLM-5.3-Flash**（对话）与 **embedding-3**（向量）
- 知识库：`knowledge/*.md` 3 份制度文档（差旅 / 年假 / 考勤IT），首次检索时内存切分为 10 个 chunk（目标 ≤500 字、相邻块尾部重叠 100 字），手写 `cosine()` 暴力检索
- 无数据库、无向量库、无 LangChain

## 快速开始

环境要求：Node.js >= 20、npm。

```bash
cp .env.local.example .env.local   # 然后填入 API Key
npm install                        # 慢的话加 --registry=https://registry.npmmirror.com
npm run dev
```

打开 http://localhost:3000 ，访问 `/api/health` 确认 `deepseekConfigured: true`。

环境变量（沿用 `DEEPSEEK_*` 命名，实际接的是智谱；换平台只改这三项）：

| 变量 | 作用 | 当前取值示例 |
|---|---|---|
| `DEEPSEEK_API_KEY` | API Key | 你自己的 Key（不要提交） |
| `DEEPSEEK_BASE_URL` | OpenAI 兼容 baseURL | `https://open.bigmodel.cn/api/paas/v4/` |
| `DEEPSEEK_MODEL` | 对话模型 | `GLM-5.3-Flash` |

注意：向量模型名 `embedding-3` 写死在 `lib/rag.ts` 里，换供应商时要一起改。`.env.local` 已在 `.gitignore` 中，模板里的占位值仅为示例。

## 目录结构

```
app/
  page.tsx                  首页
  chat/page.tsx             流式对话
  tool/page.tsx             Function Calling 两轮调用
  rag/page.tsx              RAG 问答 + 引用来源
  agent/page.tsx            Agent 问答 + 工具轨迹
  api/chat/route.ts         流式对话接口
  api/tool/route.ts          Function Calling 接口
  api/rag/route.ts           RAG 接口
  api/agent/route.ts         Agent 循环接口
  api/health/route.ts        健康检查
lib/
  rag.ts                    切分、embedding、cosine 检索与 retrieve()
  tools.ts                  工具定义与 executeTool：search_knowledge / get_weather
knowledge/                  知识库语料（差旅、年假、考勤IT）
docs/rag-design.md          RAG 方案设计：架构图、选型表、拒答策略、已知限制
code.dockerfile             Docker 多阶段构建（本地构建通过，尚未实际部署）
.env.local.example          环境变量模板
```

## 架构

```mermaid
flowchart LR
  subgraph UI ["浏览器页面（Client Components）"]
    C["/chat"]
    T["/tool"]
    R["/rag"]
    A["/agent"]
  end

  subgraph API ["Route Handlers（force-dynamic）"]
    CH["/api/chat<br/>流式输出"]
    TO["/api/tool<br/>两轮工具调用"]
    RA["/api/rag<br/>必检索 top-3"]
    AG["/api/agent<br/>手写工具循环，最多 5 轮"]
  end

  LLM["OpenAI 兼容接口<br/>GLM-5.3-Flash / embedding-3"]
  RAGLIB["lib/rag.ts<br/>切分 → embedding → cosine top-k"]
  TOOLS["lib/tools.ts<br/>search_knowledge / get_weather"]

  C --> CH --> LLM
  T --> TO --> LLM
  R --> RA --> LLM
  A --> AG --> LLM
  RA --> RAGLIB --> LLM
  AG --> TOOLS
  TOOLS --> RAGLIB
```

更细的 RAG 架构图与每个环节的选型理由见 [docs/rag-design.md](docs/rag-design.md)。

## 验收情况

- `/api/rag` 制度问答 5/5：工龄 12 年 → 10 天；满 12 年 + 病假 3 个月 → 不享受当年年假；住宿超标 → 个人自付；未休年假补偿 → 300% 计算基数；语料外问题 → 回答「资料未提及」不编造。
- `/api/agent` 复合题 3/3：满 12 年 + 病假 3 个月年假判断 + 武汉天气（search + weather）；迟到扣款上限 + 住宿超标（两次 search、不调 weather）；住宿上限 + 天气。拒答回归通过。
- `/chat` 流式输出、`/tool` 工具调用在本地和临时公网地址（SSH 隧道，手机 4G）均验证通过。

## 已知限制

详见 [docs/rag-design.md](docs/rag-design.md) 第 3 节，要点：

1. `knowledgeCache` 无 TTL：修改 `knowledge/*.md` 后必须重启 dev server 才生效。
2. 向量不缓存：每次 `retrieve()` 都把「问题 + 全部 chunk 文本（约 4100 字）」重新送一次 `/embeddings`。
3. 无分数阈值：top-k 永远凑满，拒答完全依赖 system prompt 约束。
4. 切分无超长保护：单段超过 500 字会整段成块（实测 `差旅#2` 931 字、`考勤IT#2` 1187 字）。
5. 内存态单进程：多实例或 Serverless 下各自加载语料、各自现算向量。
6. 不同 query 之间的 cosine 分数不可比。
7. 条款编号、数字（「第六条」「261 天」）等字面匹配弱，需要时补混合检索。

## 常见问题

**端口被占用**

```bash
npm run dev -- -p 3005
```

**改了 `.env.local` 不生效**

环境变量只在启动时读取，改完必须重启 dev server。

**`/api/health` 显示未配置**

确认文件名是 `.env.local`（不是 `.env.local.txt`），Key 前后没有空格。
