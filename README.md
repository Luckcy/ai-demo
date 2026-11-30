# ai-demo

第 1 周练习项目：Next.js 16 + DeepSeek，从流式对话到工具调用。

> 这个仓库刻意只搭了骨架：首页、健康检查接口、环境变量。聊天功能留给你在 Day 2 亲手实现。

## 环境要求

- Node.js >= 20（当前机器 v24.22.1）
- npm

## 快速开始

```bash
npm install
npm run dev
```

打开 http://localhost:3000 。

安装慢就用镜像：

```bash
npm install --registry=https://registry.npmmirror.com
```

## 配置 DeepSeek

1. 到 https://platform.deepseek.com 注册，创建 API Key，充值 10-20 元。
2. 复制环境变量模板：

```bash
cp .env.local.example .env.local
```

3. 在 `.env.local` 里填入：

```
DEEPSEEK_API_KEY=sk-你的key
```

4. 重启 `npm run dev`，刷新首页，状态应变成「已配置」。

验证接口：http://localhost:3000/api/health

## 目录结构

```
app/
  layout.tsx            根布局
  page.tsx              首页（Server Component）
  globals.css           全局样式
  api/health/route.ts   健康检查（Route Handler 示例）
.env.local.example      环境变量模板
```

## 本周任务

- [ ] Day 1（11/30）：跑通项目、改首页、首次提交
- [ ] Day 2（12/1）：写 `app/api/chat/route.ts`，接通 DeepSeek，流式输出
- [ ] Day 3（12/2）：多轮对话、loading、错误处理
- [ ] Day 4（12/3）：手写 function calling（agent loop）
- [ ] Day 5（12/4）：最小 UI + 部署

详细计划：`../study-plan/week1-plan-2026-11-30.md`

## 常见问题

**端口被占用**

```bash
npm run dev -- -p 3001
```

**改了 .env.local 不生效**

环境变量只在启动时读取，改完必须重启 dev。

**首页一直显示未配置**

确认文件名是 `.env.local`（不是 `.env.local.txt`），Key 前后没有空格。

**Day 2 写接口时找不到模块**

Route Handler 文件路径必须是 `app/api/chat/route.ts`，导出的函数名是 `GET` / `POST`。