const OpenAI = require('openai');

let openaiClient = null;

const getOpenAIClient = () => {
  if (!openaiClient && process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
};

const generateEmbedding = async (text) => {
  const client = getOpenAIClient();

  if (client) {
    try {
      const response = await client.embeddings.create({
        model: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
        input: text.substring(0, 8000)
      });
      return response.data[0].embedding;
    } catch (error) {
      console.error('OpenAI embedding error:', error.message);
      return generateLocalEmbedding(text);
    }
  }

  return generateLocalEmbedding(text);
};

const generateLocalEmbedding = (text) => {
  const words = text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2);

  const vocab = {};
  const stopWords = new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'has', 'have', 'been', 'that', 'this', 'with', 'they', 'from', 'will', 'what', 'when', 'make', 'like', 'just', 'know', 'take', 'into', 'your', 'some', 'than', 'them', 'very', 'would', 'about', 'which', 'their', 'there', 'these', 'other', 'could', 'after', 'also']);

  const filteredWords = words.filter(w => !stopWords.has(w));
  filteredWords.forEach(w => { vocab[w] = (vocab[w] || 0) + 1; });

  const dim = 256;
  const embedding = new Array(dim).fill(0);

  Object.entries(vocab).forEach(([word, count]) => {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = ((hash << 5) - hash + word.charCodeAt(i)) & 0xffffffff;
    }
    const tf = count / filteredWords.length;
    for (let d = 0; d < dim; d++) {
      const seed = (hash * (d + 1) * 2654435761) & 0xffffffff;
      const val = ((seed / 0xffffffff) * 2 - 1) * tf;
      embedding[d] += val;
    }
  });

  const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
  if (magnitude > 0) {
    for (let i = 0; i < dim; i++) embedding[i] /= magnitude;
  }

  return embedding;
};

const cosineSimilarity = (a, b) => {
  if (!a || !b || a.length !== b.length) return 0;

  let dotProduct = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
};

const semanticSearch = async (query, notes, topK = 10) => {
  const queryEmbedding = await generateEmbedding(query);

  const scored = notes
    .filter(n => n.embedding && n.embedding.length > 0)
    .map(note => ({
      note,
      score: cosineSimilarity(queryEmbedding, note.embedding)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored;
};

module.exports = {
  generateEmbedding,
  cosineSimilarity,
  semanticSearch
};
