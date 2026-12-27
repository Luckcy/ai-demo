"use client";
import { useRef, useState } from 'react'
type Step = { round: number; tool: string; args: string; result: string };
type Msg = { role: "user" | "assistant"; content: string; steps?: Step[] };
export default function AgentPage() {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState<string>("")
  const [loading, setLoading] = useState<boolean>(false)
  const listRef = useRef<HTMLDivElement>(null)

  async function send() {
    const text = input.trim()
    if (!text) return alert("请输入内容");
    if (loading) return;
    const history: Msg[] = [...messages, { role: "user", content: text }]
    setInput("")
    setLoading(true)
    setMessages([...history, { role: "assistant", content: "正在思考..." }])

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: history, topK: 2
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error ?? `请求失败 (${res.status})`);
      }

      const result: { answer: string; steps?: Step[] } = await res.json();
      setMessages([...history, { role: "assistant", content: result?.answer, steps: result?.steps }])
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
          messages.map((msg, index) => (
            <div key={index} style={{
              margin: "8px 0", textAlign: msg.role === "user" ? "right" : "left",
              paddingLeft: msg.role === "user" ? 0 : 60, paddingRight: msg.role === "user" ? 60 : 0
            }}>
              <span style={{ fontWeight: "bold" }}>{msg.role === "user" ? "我" : "AI"}</span>
              <div style={{ whiteSpace: "pre-wrap" }}>{msg.content}</div>
              {
                msg.steps && msg.steps.length > 0 && (
                  <details>
                    <summary>工具轨迹（{msg.steps.length} 步）</summary>
                    <div>
                      {
                        msg.steps.map((step, index) => (
                          <div key={index}>
                            <div>工具名：{step.tool}</div>
                            <div>参数：{step.args}</div>
                            <div>结果：{step.result.slice(0, 200)}</div>
                          </div>
                        ))
                      }
                    </div>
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
    </div>
  )
}
