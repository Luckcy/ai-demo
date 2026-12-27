import fs from "node:fs/promises"
let knowledgeCache: Chunk[] | null = null;

export type Chunk = { id: string; text: string; source: string }
const BASE = (process.env.DEEPSEEK_BASE_URL || "").trim().replace(/\/+$/, "");
const KEY = (process.env.DEEPSEEK_API_KEY || "").trim();
export function chunkDocument(text: string, source: string): Chunk[] {
  // 文件切分
  const MAX = 200;
  let buffer = "";
  let chunks: Chunk[] = [];
  for (const p of text.split(/\n\s*\n/)) {
    if (buffer && (buffer + p).length > MAX) {
      chunks.push({ id: `${source}#${chunks.length + 1}`, text: buffer, source });
      buffer = buffer.slice(-100) + p;   // 留 100 字重叠
    } else {
      buffer += p;
    }
  }
  if (buffer) chunks.push({ id: `${source}#${chunks.length + 1}`, text: buffer, source })
  return chunks;
}

export async function embed(texts: string[]): Promise<number[][]> {
  // 进行嵌入
  return await fetch(`${BASE}/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: "embedding-3", input: texts }),
  }).then(async (res: any) => {
    if (!res.ok) throw new Error(`Failed to embed: ${res.status} ${await res.text()}`);
    const json = await res.json();
    return json.data.map((d: any) => d.embedding);
  })
}

async function loadKnowledgeBase(): Promise<Chunk[]> {
  if (knowledgeCache) return knowledgeCache;
  const files = await fs.readdir("./knowledge");
  const all: Chunk[] = [];
  for (const file of files.filter((f) => f.endsWith(".md"))) {
    const text = await fs.readFile(`./knowledge/${file}`, "utf8");
    all.push(...chunkDocument(text, file.replace(/\.md$/, "")));
  }
  knowledgeCache = all;
  return all;
}

export async function retrieve(question: string, k?: number): Promise<Array<Chunk & { score: number }>> {
  // 根据向量化的cosine值输出Top3
  const chunks: Chunk[] = await loadKnowledgeBase();
  const [qVec, ...cVecs] = (await embed([question, ...chunks.map((c) => c.text)]));
  const ranked = chunks
    .map((c, i) => ({ ...c, score: cosine(qVec, cVecs[i]) }))
    .sort((x, y) => y.score - x.score);
  return ranked.slice(0, k || 3);
}

function cosine(arr1: number[], arr2: number[]) {
  let axb = 0, a = 0, b = 0;
  for (let i = 0; i < arr1.length; i++) {
    axb += arr1[i] * arr2[i];
    a += arr1[i] * arr1[i];
    b += arr2[i] * arr2[i];
  }
  return axb / (Math.sqrt(a) * Math.sqrt(b));
}
