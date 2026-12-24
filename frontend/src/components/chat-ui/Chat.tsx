"use client"

import { Message } from "@/lib/types"
import { API_BASE_URL } from "@/lib/api"
import { useRef, useState } from "react"
import ChatInputForm from "./ChatInputForm"
import Header from "./Header"
import Messages from "./Messages"

const Chat = () => {
  const [message, setMessage] = useState<Message>({
    role: "user",
    message: "",
  })
  const [loading, setLoading] = useState(false)

  const [messages, setMessages] = useState<Message[]>([])

  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  const handleMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!message.message.trim()) return

    const userMessage = message.message

    setMessages((prev) => [...prev, { role: "user", message: userMessage }])
    setMessage({ role: "user", message: "" })

    try {
      setLoading(true)
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userQuery: userMessage }),
      })

      const data: { answer?: unknown; message?: string } = await res.json()
      if (!res.ok) {
        throw new Error(data.message ?? "The chat request failed.")
      }
      if (typeof data.answer !== "string") {
        throw new Error("The server returned an invalid chat response.")
      }
      const answer = data.answer

      setMessages((prev) => [...prev, { role: "system", message: answer }])
    } catch (err) {
      console.error("Error fetching reply:", err)
      setMessages((prev) => [
        ...prev,
        {
          role: "system",
          message:
            err instanceof Error
              ? err.message
              : "Failed to get a response from the server.",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Header />
      <Messages
        messages={messages}
        messagesEndRef={messagesEndRef}
        loading={loading}
      />

      <ChatInputForm
        message={message}
        setMessage={setMessage}
        onSubmit={handleMessageSubmit}
      />
    </div>
  )
}

export default Chat
