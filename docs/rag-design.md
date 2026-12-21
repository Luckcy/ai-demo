# RAG 方案设计

> 第 2 周欠账（计划 12-18 补交，12-21 补写）。对照代码：`lib/rag.ts`、`app/api/rag/route.ts`、`app/rag/page.tsx`、`lib/tools.ts`。

## 1. 架构流程图

```mermaid
flowchart LR
  subgraph ingest ["加载知识库（dev server 进程内，首次检索时做一次）"]
    A["knowledge/*.md<br/>差旅 934 字 / 年假 2006 字 / 考勤IT 1190 字"] --> B["chunkDocument()<br/>按空行分段，目标 ≤500 字，相邻块尾部重叠 100 字"]
    B --> C["knowledgeCache<br/>内存数组：10 个 chunk"]
  end

  subgraph online ["每次检索（/api/rag 或 Agent 的 search_knowledge 工具）"]
    D["用户问题"] --> E["embed()<br/>问题 + 全部 chunk 文本 → 向量（embedding-3）"]
    C --> E
    E --> F["cosine() 全量打分 → 排序 → 取 top-3"]
    F --> G["拼 system prompt<br/>只根据资料回答 + [id] text 上下文"]
    G --> H["chat.completions 生成回答"]
    H --> I["返回 { answer, sources: id / score / text }"]
    I --> J["/rag 页面：答案 + 引用来源折叠区"]
  end
```

## 2. 选型表

| 维度 | 选择 | 理由（当时的取舍） | 备选 / 以后再说 |
|---|---|---|---|
| 切分策略 | 按空行（`\n\s*\n`）分段累积到 ~500 字切块，相邻块尾部留 100 字重叠（`buffer.slice(-100)`） | 制度文档一条一段，按段切能保住条款完整；重叠防止一句话被切在块边界（第六条病假 / 第七条折算都跨段）；纯字符串逻辑，零依赖 | 固定长度滑窗；按 markdown 标题层级切；语义切分。注意：单段超过 500 字会整段成一块（实测 差旅#2 = 931 字、考勤IT#2 = 1187 字），周六 300/500/800 对比时一起看 |
| embedding 模型 | 智谱 `embedding-3`（OpenAI 兼容 `/embeddings`，`lib/rag.ts` 里写死 `model: "embedding-3"`） | 对话和向量走同一个 baseURL / key（`DEEPSEEK_*` 环境变量），不再引第二个供应商；中文语义效果好 | 阿里百炼 `text-embedding-v4`；`bge-m3` 本地部署（离线、免费）；OpenAI `text-embedding-3-small` |
| 向量存储 | 进程内存数组 `knowledgeCache`（模块级变量），不引数据库 | 3 篇文档共 10 个 chunk，暴力遍历毫秒级；最小闭环、零运维 | SQLite + sqlite-vec；pgvector；Chroma / Qdrant。语料上量、要增量更新或持久化时再换 |
| 检索方式 | 手写 `cosine()` 余弦相似度，全量暴力打分排序取 top-k；**向量每次查询现算，不缓存** | 10 个 chunk 不值得上 ANN 索引；手写一遍能把相似度讲清楚；embedding-3 输出已归一化，cosine 与点积等价 | 混合检索（BM25 + 向量）解决"第六条""261 天"这类字面词；rerank；向量库 ANN（HNSW） |
| k 值 | k = 3（`/api/rag` 写死 `retrieve(question, 3)`；Agent 的 `search_knowledge` 默认 3，实测模型会传 `topK: 5`） | 能覆盖命中条款 + 相邻条款，又不会把 prompt token 撑大；第 2 周 5/5、第 3 周复合题都命中 | k = 2 / 5 对比（周六）；分数阈值截断（当前没有） |
| 拒答策略 | system prompt 固定指令：「只根据下面的资料回答，资料中没有的信息回答“资料未提及”，不要编造。」 | 实测「食堂几点开饭」不编造；不引入分数阈值，实现最简单 | 分数阈值 / 重排后过滤 / 让模型输出结构化拒答标记 |

## 3. 已知限制

1. **`knowledgeCache` 没有 TTL / 失效机制**：改了 `knowledge/*.md` 必须重启 dev server 才生效（12-11 踩过的坑）。
2. **向量不缓存**：每次 `retrieve()` 都把「问题 + 全部 10 个 chunk 文本（约 4100 字）」一起送一次 `/embeddings`；`knowledgeCache` 里只有 chunk 文本，没有 `cVecs`。语料变大后延迟和费用会线性上涨（优化：把 chunk 向量也存进缓存）。
3. **top-k 永远凑满**：没有分数阈值，相关度很低（0.3x）的 chunk 也会进 prompt；拒答完全靠 prompt 约束，模型不听话就失守。
4. **切分没有超长保护**：单段 > 500 字整段成块，`差旅#2`（931 字）和 `考勤IT#2`（1187 字）占了 10 块里一半以上篇幅；`buffer.slice(-100) + p` 在新段落超长时同样超限。
5. **内存态、单进程**：dev 环境没问题；多实例或 Serverless 下每个实例各自加载语料、各自现算向量，没有共享索引。
6. **分数只在同一个问题内有比较意义**：不同 query 之间的 cosine 分数不可比，不能直接拿固定阈值卡。
7. **字面符号匹配弱**：条款编号、数字（「第六条」「261 天」）embedding 对字面不敏感，需要时用混合检索补。

## 4. 与第 3 周 Agent 的关系

- `/api/rag` 流程固定：**每次都必须**先检索，再把 top-3 塞进 system prompt，模型只是生成。
- `/api/agent` 把同一个 `retrieve()` 包装成 `search_knowledge` 工具（`lib/tools.ts`），由模型自己决定**查不查、查几次、query 怎么写、topK 传多少**；`get_weather` 是另一个 mock 工具用来证明「选择」。
- 两套接口共用 `knowledgeCache` 和同一份语料；`/rag` 页面保留作为纯 RAG 对照。
