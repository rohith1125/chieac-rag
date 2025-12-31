import { RAGChat } from "@/components/rag-chat"

export default function Home() {
  console.log("[v0] Home page component rendering")

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-50 bg-background/80">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <span className="text-background font-bold text-lg">C</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-background flex items-center justify-center">
                <span className="text-[8px] text-background font-bold">AI</span>
              </div>
            </div>
            <div>
              <h1 className="font-semibold text-foreground tracking-tight">Chicago Knowledge Base</h1>
              <p className="text-xs text-muted-foreground">Powered by RAG + GPT-4o-mini</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 text-xs font-medium bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
              115+ docs indexed
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <RAGChat />
      </main>

      <footer className="border-t border-border/50 py-4 bg-background/50">
        <div className="max-w-4xl mx-auto px-6 flex items-center justify-between text-xs text-muted-foreground">
          <span>Built with Next.js + Vercel AI SDK</span>
          <span
            className="flex items-center gap-2 cursor-default select-none group"
            title="Crafted by Sai Rohith Tanuku"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="group-hover:hidden">System operational</span>
            <span className="hidden group-hover:inline text-emerald-400">Made by Sai Rohith Tanuku</span>
          </span>
        </div>
      </footer>
    </div>
  )
}
