export class VectorDB {
  private vocabularyMap: Map<string, number> = new Map()
  private vocabulary: string[] = []
  private documents: string[] = []
  private embeddings: number[][] = []
  private idfScores: Map<number, number> = new Map()
  private metadata: any[] = []
  private ids: string[] = []
  private initialized = false

  tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 1)
  }

  buildVocabulary(documents: string[]) {
    const uniqueWords = new Set<string>()
    documents.forEach((doc) => {
      this.tokenize(doc).forEach((word) => uniqueWords.add(word))
    })
    this.vocabulary = Array.from(uniqueWords).sort()
    this.vocabularyMap.clear()
    this.vocabulary.forEach((word, index) => {
      this.vocabularyMap.set(word, index)
    })
  }

  vectorize(text: string): number[] {
    const tokens = this.tokenize(text)
    const vector = new Array(this.vocabulary.length).fill(0)

    tokens.forEach((token) => {
      const index = this.vocabularyMap.get(token)
      if (index !== undefined) {
        vector[index]++
      }
    })

    return vector
  }

  cosineSimilarity(vec1: number[], vec2: number[]): number {
    const dotProduct = vec1.reduce((sum, val, i) => sum + val * vec2[i], 0)
    const mag1 = Math.sqrt(vec1.reduce((sum, val) => sum + val * val, 0))
    const mag2 = Math.sqrt(vec2.reduce((sum, val) => sum + val * val, 0))

    if (mag1 * mag2 === 0) return 0
    return dotProduct / (mag1 * mag2)
  }

  computeIDF() {
    const docCount = this.embeddings.length
    const vocabSize = this.vocabulary.length
    const docFrequency = new Array(vocabSize).fill(0)

    this.embeddings.forEach((embedding) => {
      embedding.forEach((count, idx) => {
        if (count > 0) docFrequency[idx]++
      })
    })

    this.idfScores.clear()
    docFrequency.forEach((df, idx) => {
      if (df > 0) {
        this.idfScores.set(idx, Math.log(docCount / df) + 1)
      }
    })
  }

  calculateTFIDF(tfVector: number[]): number[] {
    return tfVector.map((tf, idx) => tf * (this.idfScores.get(idx) || 0))
  }

  bm25Score(
    queryTerms: number[],
    docEmbedding: number[],
    docLength: number,
    avgDocLength: number,
    k1 = 1.5,
    b = 0.75,
  ): number {
    let score = 0

    const docCount = this.embeddings.length

    queryTerms.forEach((queryFreq, termIdx) => {
      if (queryFreq === 0) return

      const docFreq = docEmbedding[termIdx]
      if (docFreq === 0) return

      const docsWithTerm = this.embeddings.filter((emb) => emb[termIdx] > 0).length
      const idf = Math.log((docCount - docsWithTerm + 0.5) / (docsWithTerm + 0.5) + 1)

      const numerator = docFreq * (k1 + 1)
      const denominator = docFreq + k1 * (1 - b + b * (docLength / avgDocLength))
      score += idf * (numerator / denominator)
    })

    return Math.max(0, score)
  }

  addDocuments(documents: string[], metadata?: any[], ids?: string[]) {
    if (this.initialized && this.documents.length === documents.length) {
      return
    }
    this.documents = documents
    this.metadata = metadata || []
    this.ids = ids || []
    this.buildVocabulary(documents)
    this.embeddings = documents.map((doc) => this.vectorize(doc))
    this.computeIDF()
    this.initialized = true
  }

  search(queryText: string, topK = 5, algorithm: "cosine" | "tfidf" | "bm25" = "bm25") {
    const results = this.query(queryText, algorithm, topK)

    return results.map((result) => ({
      document: result.document,
      score: result.score,
      metadata: this.metadata[result.index] || {},
      id: this.ids[result.index] || `doc-${result.index}`,
    }))
  }

  query(queryText: string, algorithm: "cosine" | "tfidf" | "bm25" = "cosine", topK = 5) {
    if (!queryText || queryText.trim().length === 0) {
      return []
    }

    const queryVector = this.vectorize(queryText)

    const hasMatchingTerms = queryVector.some((val) => val > 0)
    if (!hasMatchingTerms) {
      return []
    }

    let scores: number[]

    if (algorithm === "cosine") {
      scores = this.embeddings.map((emb) => this.cosineSimilarity(queryVector, emb))
    } else if (algorithm === "tfidf") {
      const queryTFIDF = this.calculateTFIDF(queryVector)
      scores = this.embeddings.map((emb) => {
        const docTFIDF = this.calculateTFIDF(emb)
        return this.cosineSimilarity(queryTFIDF, docTFIDF)
      })
    } else {
      const docLengths = this.embeddings.map((emb) => emb.reduce((sum, val) => sum + val, 0))
      const avgDocLength = docLengths.reduce((sum, len) => sum + len, 0) / docLengths.length
      scores = this.embeddings.map((emb, idx) => this.bm25Score(queryVector, emb, docLengths[idx], avgDocLength))
    }

    const results = scores
      .map((score, idx) => ({ score, document: this.documents[idx], index: idx }))
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)

    return results
  }

  getStats() {
    const docLengths = this.embeddings.map((emb) => emb.reduce((sum, val) => sum + val, 0))
    const avgLength = docLengths.reduce((sum, len) => sum + len, 0) / docLengths.length || 0

    return {
      totalDocuments: this.documents.length,
      vocabularySize: this.vocabulary.length,
      avgDocumentLength: Math.round(avgLength),
      minDocLength: Math.min(...docLengths) || 0,
      maxDocLength: Math.max(...docLengths) || 0,
    }
  }

  isInitialized(): boolean {
    return this.initialized
  }
}
