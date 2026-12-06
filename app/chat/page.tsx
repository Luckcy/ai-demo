"use client";
import { useRef, useState } from 'react'
type Msg = { role: "user" | "assistant"; content: string };
export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState<string>("")
  const [loading, setLoading] = useState<boolean>(false)
  const listRef = useRef<HTMLDivElement>(null)

  async function send() {
    // 输入空检测
    const text = input.trim()
    if (!text || loading) return alert("请输入内容");
    // 历史对话赋值
    const history: Msg[] = [...messages, { role: "user", content: text }]
    setInput("")
    setLoading(true)
    setMessages([...history, { role: "assistant", content: "正在思考..." }])

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: history,
        }),
      })

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error ?? `请求失败 (${res.status})`);
      }

      const reader = await res.body.getReader()
      const decoder = new TextDecoder()
      let answer = "";

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        answer += decoder.decode(value, { stream: true })
        setMessages([...history, { role: "assistant", content: answer }])
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight
      }
      answer += decoder.decode()
      setMessages([...history, { role: "assistant", content: answer }])
    } catch (error) {
      console.error(error)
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
              {messages.content}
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

