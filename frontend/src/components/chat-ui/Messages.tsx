"use client"
import { Message } from "@/lib/types"
import { useEffect } from "react"
import Loading from "./Loading"
import ReactMarkdown from "react-markdown"
import SyntaxHighlighter from "react-syntax-highlighter/dist/esm/light"
import javascript from "react-syntax-highlighter/dist/esm/languages/hljs/javascript"
import typescript from "react-syntax-highlighter/dist/esm/languages/hljs/typescript"
import json from "react-syntax-highlighter/dist/esm/languages/hljs/json"
import python from "react-syntax-highlighter/dist/esm/languages/hljs/python"
import bash from "react-syntax-highlighter/dist/esm/languages/hljs/bash"
import css from "react-syntax-highlighter/dist/esm/languages/hljs/css"
import xml from "react-syntax-highlighter/dist/esm/languages/hljs/xml"
import markdown from "react-syntax-highlighter/dist/esm/languages/hljs/markdown"
import diff from "react-syntax-highlighter/dist/esm/languages/hljs/diff"
import atomOneDark from "react-syntax-highlighter/dist/esm/styles/hljs/atom-one-dark"

const languageAliases: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  sh: "bash",
  shell: "bash",
  html: "xml",
}
const supportedLanguages = new Set([
  "javascript",
  "typescript",
  "json",
  "python",
  "bash",
  "css",
  "xml",
  "markdown",
  "diff",
])

SyntaxHighlighter.registerLanguage("javascript", javascript)
SyntaxHighlighter.registerLanguage("typescript", typescript)
SyntaxHighlighter.registerLanguage("json", json)
SyntaxHighlighter.registerLanguage("python", python)
SyntaxHighlighter.registerLanguage("bash", bash)
SyntaxHighlighter.registerLanguage("css", css)
SyntaxHighlighter.registerLanguage("xml", xml)
SyntaxHighlighter.registerLanguage("markdown", markdown)
SyntaxHighlighter.registerLanguage("diff", diff)

interface Props {
  messages: Message[]
  messagesEndRef: React.RefObject<HTMLDivElement | null>
  loading: boolean
}

const Messages = ({ messages, messagesEndRef, loading }: Props) => {
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages, messagesEndRef])

  return (
    <div className="flex-1 overflow-y-auto px-5 sm:px-30 py-4 space-y-4 flex flex-col">
      {messages.map((msg, index) => {
        const isUser = msg.role === "user"
        return (
          <div
            key={index}
            className={`max-w-[75%] px-4 py-3 rounded-2xl shadow-sm text-sm leading-relaxed transition-all duration-200
              ${
                isUser
                  ? "bg-indigo-500 text-white self-end rounded-br-sm animate-slideUp"
                  : "bg-gray-200 text-gray-900 self-start rounded-bl-sm animate-slideUp"
              }`}
          >
            <ReactMarkdown
              components={{
                code: ({ className, children, ...props }) => {
                  const match = /language-(\w+)/.exec(className || "")
                  const requestedLanguage = match?.[1].toLowerCase()
                  const language = requestedLanguage
                    ? languageAliases[requestedLanguage] ?? requestedLanguage
                    : undefined
                  return language && supportedLanguages.has(language) ? (
                    <SyntaxHighlighter
                      style={atomOneDark}
                      language={language}
                      PreTag="div"
                      customStyle={{
                        borderRadius: "0.5rem",
                        padding: "1rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      {String(children).replace(/\n$/, "")}
                    </SyntaxHighlighter>
                  ) : (
                    <code
                      className="bg-gray-300 px-1 py-0.5 rounded text-red-600"
                      {...props}
                    >
                      {children}
                    </code>
                  )
                },
              }}
            >
              {msg.message}
            </ReactMarkdown>
          </div>
        )
      })}

      {loading && (
        <div className="max-w-[75%] px-4 py-3 rounded-2xl shadow-sm text-sm leading-relaxed bg-gray-200 text-gray-900 self-start animate-slideUp">
          <Loading label="Thinking..." className="text-gray-500" />
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  )
}

export default Messages
