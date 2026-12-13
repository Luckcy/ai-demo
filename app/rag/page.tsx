"use client";
import { useRef, useState } from 'react'
type Msg = { role: "user" | "assistant"; content: string; sources?: Source[] };
type Source = { id: string; text: string; score: number };
export default function RagPage() {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState<string>("")
  const [loading, setLoading] = useState<boolean>(false)
  const listRef = useRef<HTMLDivElement>(null)

  async function send() {
    // 输入空检测
    const text = input.trim()
    if (!text) return alert("请输入内容");
    if (loading) return;
    // 历史对话赋值
    const history: Msg[] = [...messages, { role: "user", content: text }]
    setInput("")
    setLoading(true)
    setMessages([...history, { role: "assistant", content: "正在思考..." }])

    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: history,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error ?? `请求失败 (${res.status})`);
      }

      const result: { answer: string; sources?: Source[] } = await res.json();
      setMessages([...history, { role: "assistant", content: result?.answer, sources: result?.sources }])
    } catch (error) {
      setMessages([...history, { role: "assistant", content: `出错了： ${(error as Error).message}` }])
    } finally {
      setLoading(false)
    }

  }

  return (
    <div style={{ maxWidth: 960, margin: "40px auto", padding: 16 }}>
      <div ref={listRef} style={{ height: 480, overflowY: "auto", border: "1px solid #333", borderRadius: 8, padding: 12 }}>
        {
          messages.map((messages, index) => (
            <div key={index} style={{
              margin: "8px 0", textAlign: messages.role === "user" ? "right" : "left",
              paddingLeft: messages.role === "user" ? 0 : 60, paddingRight: messages.role === "user" ? 60 : 0
            }}>
              <span style={{ fontWeight: "bold" }}>{messages.role === "user" ? "我" : "AI"}</span>
              <div style={{ whiteSpace: "pre-wrap" }}>{messages.content}</div>
              {
                messages.sources && messages.sources.length > 0 && (
                  <details>
                    <summary>引用来源（{messages.sources.length}）</summary>
                    {messages.sources.map((source, index) => (
                      <div key={source.id} style={{ whiteSpace: "pre-wrap", margin: "4px 0" }}>
                        <b>{source.id}</b> [{source.score.toFixed(4)}]
                        <br />{source.text}
                      </div>
                    ))}
                  </details>
                )
              }
            </div>
          ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <textarea rows={3} style={{ flex: 1 }} value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              send();
            }
          }} />
        <button onClick={send} disabled={loading}>{loading ? "生成中..." : "发送"}</button>
      </div>
    </div >
  )

}

