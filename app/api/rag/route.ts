import { generateText } from "ai"
import { VectorDB } from "@/lib/vector-db"
import { getChicagoData } from "@/lib/chicago-data"

let db: VectorDB | null = null

function getDB(): VectorDB {
  if (!db || !db.isInitialized()) {
    const { documents, metadata, ids } = getChicagoData()
    db = new VectorDB()
    db.addDocuments(documents, metadata, ids)
  }
  return db
}

export async function POST(req: Request) {
  try {
    const { query, topK = 5 } = await req.json()

    if (!query || typeof query !== "string") {
      return Response.json({ error: "Query is required" }, { status: 400 })
    }

    if (query.length > 1000) {
      return Response.json({ error: "Query too long. Maximum 1000 characters." }, { status: 400 })
    }

    const vectorDB = getDB()

    // Search for relevant documents
    const searchResults = vectorDB.search(query.trim(), topK, "bm25")

    // Build context from top documents
    const context = searchResults.map((r, i) => `[Source ${i + 1}]: ${r.document}`).join("\n\n")

    // Generate answer using LLM via Vercel AI Gateway
    const { text } = await generateText({
      model: "openai/gpt-4o-mini",
      system: `You are a friendly and helpful AI assistant. You have special expertise in Chicago topics thanks to your curated knowledge base.

When answering:
1. For Chicago-related questions: Use the provided context if relevant and cite sources as [Source N]. If context doesn't cover it, use general knowledge.
2. For general questions (math, science, coding, etc.): Answer directly and helpfully like any good AI assistant.
3. Always be conversational, accurate, and concise.

You can answer ANY question - you're not limited to just Chicago topics.`,
      prompt: `Context from Chicago knowledge base:\n${context}\n\nUser question: ${query}\n\nAnswer:`,
      maxTokens: 500,
      temperature: 0.7,
    })

    // Normalize scores
    const maxScore = Math.max(...searchResults.map((r) => r.score))

    return Response.json({
      answer: text,
      sources: searchResults.map((result) => ({
        document: result.document,
        score: maxScore > 0 ? result.score / maxScore : 0,
        metadata: result.metadata,
        id: result.id,
      })),
    })
  } catch (error) {
    console.error("RAG API Error:", error)
    return Response.json(
      { error: "Failed to process query", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
