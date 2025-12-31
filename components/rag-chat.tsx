/**
 * RAG Chat Component
 * Chicago Knowledge Base - AI-powered assistant
 *
 * @author Sai Rohith Tanuku
 * @description Interactive chat interface with RAG capabilities
 */

"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, Send, User, ChevronDown, ChevronUp, FileText, Sparkles, MessageSquare, Zap } from "lucide-react"

interface Source {
  document: string
  score: number
  metadata: { category?: string }
  id: string
}

interface Message {
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  timestamp: Date
}

export function RAGChat() {
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [expandedSources, setExpandedSources] = useState<number | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const lastRequestTime = useRef<number>(0)
  const MIN_REQUEST_INTERVAL = 1000

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSearch = async (searchQuery?: string) => {
    const q = searchQuery || query
    if (!q.trim() || loading) return

    const now = Date.now()
    if (now - lastRequestTime.current < MIN_REQUEST_INTERVAL) {
      return
    }
    lastRequestTime.current = now

    const userMessage: Message = {
      role: "user",
      content: q,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMessage])
    setQuery("")
    setLoading(true)

    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, topK: 5 }),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error || `Request failed with status ${res.status}`)
      }

      const data = await res.json()

      const assistantMessage: Message = {
        role: "assistant",
        content: data.answer || "I couldn't process that request.",
        sources: data.sources || [],
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      const errorMessage: Message = {
        role: "assistant",
        content: error instanceof Error ? error.message : "Sorry, something went wrong. Please try again.",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSearch()
    }
  }

  const exampleQueries = [
    { text: "What is ChiEAC?", icon: MessageSquare },
    { text: "Chicago deep dish pizza", icon: Zap },
    { text: "Famous Chicago landmarks", icon: Sparkles },
    { text: "Chicago sports history", icon: FileText },
  ]

  return (
    <div className="h-full flex flex-col">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-6 py-12">
            {/* Hero Section */}
            <div className="relative mb-8">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-400 flex items-center justify-center shadow-2xl shadow-emerald-500/30">
                <Sparkles className="h-10 w-10 text-background" />
              </div>
              <div className="absolute -inset-4 bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-cyan-500/20 rounded-3xl blur-2xl -z-10" />
            </div>

            <h2 className="text-3xl font-bold text-foreground mb-3 text-balance text-center">Explore Chicago</h2>
            <p className="text-muted-foreground mb-10 text-center max-w-lg leading-relaxed">
              Your AI-powered guide to the Windy City. Ask about history, culture, landmarks, food, sports, and ChiEAC
              programs.
            </p>

            {/* Example Queries Grid */}
            <div className="grid grid-cols-2 gap-3 w-full max-w-lg" role="group" aria-label="Example questions">
              {exampleQueries.map((q, idx) => {
                const Icon = q.icon
                return (
                  <button
                    key={idx}
                    onClick={() => handleSearch(q.text)}
                    aria-label={`Ask: ${q.text}`}
                    className="group flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-card hover:bg-secondary hover:border-emerald-500/30 transition-all duration-200 text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-secondary group-hover:bg-emerald-500/10 flex items-center justify-center transition-colors">
                      <Icon className="h-4 w-4 text-muted-foreground group-hover:text-emerald-400 transition-colors" />
                    </div>
                    <span className="text-sm text-foreground/80 group-hover:text-foreground transition-colors">
                      {q.text}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {messages.map((message, idx) => (
              <div key={idx} className={`py-8 px-6 ${message.role === "assistant" ? "bg-card/50" : "bg-transparent"}`}>
                <div className="max-w-3xl mx-auto">
                  <div className="flex gap-4">
                    <div
                      className={`w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center shadow-lg ${
                        message.role === "user"
                          ? "bg-secondary text-foreground"
                          : "bg-gradient-to-br from-emerald-400 to-teal-500 text-background shadow-emerald-500/20"
                      }`}
                    >
                      {message.role === "user" ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                    </div>

                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-sm font-medium text-foreground mb-2">
                        {message.role === "user" ? "You" : "Chicago AI"}
                      </p>
                      <div className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </div>

                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-5">
                          <button
                            onClick={() => setExpandedSources(expandedSources === idx ? null : idx)}
                            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors group"
                          >
                            <div className="w-6 h-6 rounded-md bg-secondary group-hover:bg-emerald-500/10 flex items-center justify-center transition-colors">
                              <FileText className="h-3 w-3 group-hover:text-emerald-400 transition-colors" />
                            </div>
                            <span>{message.sources.length} sources referenced</span>
                            {expandedSources === idx ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {expandedSources === idx && (
                            <div className="mt-4 space-y-3">
                              {message.sources.map((source, sIdx) => (
                                <div key={sIdx} className="p-4 rounded-xl bg-secondary/50 border border-border text-sm">
                                  <div className="flex items-center justify-between mb-3">
                                    <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-medium">
                                      {source.metadata.category || "General"}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {Math.round(source.score * 100)}% relevance
                                    </span>
                                  </div>
                                  <p className="text-foreground/70 leading-relaxed line-clamp-3">{source.document}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="py-8 px-6 bg-card/50" role="status" aria-live="polite">
                <div className="max-w-3xl mx-auto">
                  <div className="flex gap-4">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-background flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground pt-2">
                      <div className="flex gap-1">
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"
                          style={{ animationDelay: "0ms" }}
                        />
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"
                          style={{ animationDelay: "150ms" }}
                        />
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"
                          style={{ animationDelay: "300ms" }}
                        />
                      </div>
                      <span>Searching knowledge base...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-border/50 bg-background/80 backdrop-blur-sm p-6">
        <div className="max-w-3xl mx-auto">
          <label htmlFor="query-input" className="sr-only">
            Ask a question about Chicago
          </label>
          <div className="relative flex items-center">
            <textarea
              id="query-input"
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about Chicago..."
              rows={1}
              maxLength={1000}
              aria-describedby="input-hint"
              className="w-full px-5 py-4 pr-14 rounded-2xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 text-foreground placeholder:text-muted-foreground resize-none text-sm transition-all"
            />
            <Button
              onClick={() => handleSearch()}
              disabled={loading || !query.trim()}
              size="icon"
              aria-label="Send message"
              className="absolute right-2 h-10 w-10 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-background shadow-lg shadow-emerald-500/20 disabled:opacity-30 disabled:shadow-none transition-all"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
          <p id="input-hint" className="text-xs text-muted-foreground text-center mt-3">
            Press Enter to send • Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
