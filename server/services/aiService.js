const Groq = require('groq-sdk');

let groqClient = null;

const getGroqClient = () => {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
};

const getModel = () => process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

const chatCompletion = async (messages, options = {}) => {
  const client = getGroqClient();
  if (!client) throw new Error('Groq API key not configured');

  const response = await client.chat.completions.create({
    model: getModel(),
    messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 2048,
    top_p: options.topP ?? 1,
    stream: false
  });

  return response.choices[0]?.message?.content || '';
};

const classifyNote = async (title, content, existingSections) => {
  const sectionList = existingSections.map(s => {
    const subs = s.subsections.map(sub => sub.name).join(', ');
    return `${s.name} (subsections: ${subs})`;
  }).join('\n');

  const messages = [
    {
      role: 'system',
      content: `You are a note classification AI. Given a note's title and content, classify it into the most appropriate section and subsection from the provided list. Also generate relevant tags.

Available sections:
${sectionList}

Respond ONLY with valid JSON in this exact format:
{"section": "SectionName", "subsection": "SubsectionName", "tags": ["tag1", "tag2", "tag3"], "confidence": 0.95}

Rules:
- Pick the best matching section and subsection from the list
- If no subsection fits, use empty string for subsection
- Generate 2-5 relevant lowercase tags
- confidence should be 0.0 to 1.0`
    },
    {
      role: 'user',
      content: `Title: ${title}\n\nContent: ${content.substring(0, 2000)}`
    }
  ];

  const result = await chatCompletion(messages, { temperature: 0.1 });

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { section: 'Uncategorized', subsection: '', tags: [], confidence: 0 };
  }
};

const summarizeNotes = async (notes, query) => {
  const notesContext = notes.map((n, i) =>
    `[Note ${i + 1}] ${n.title}\nSection: ${n.section}/${n.subsection}\n${n.plainText?.substring(0, 500) || n.content?.substring(0, 500)}`
  ).join('\n\n---\n\n');

  const messages = [
    {
      role: 'system',
      content: `You are an intelligent notes assistant. You have access to the user's notes. Provide helpful, structured summaries. Use markdown formatting. Be concise but thorough.`
    },
    {
      role: 'user',
      content: `Here are the relevant notes:\n\n${notesContext}\n\nRequest: ${query}`
    }
  ];

  return chatCompletion(messages, { maxTokens: 3000 });
};

const chatWithNotes = async (notes, conversationHistory, userMessage) => {
  const notesContext = notes.map((n, i) =>
    `[Note ${i + 1}: "${n.title}" | Section: ${n.section}/${n.subsection} | Tags: ${n.tags?.join(', ')}]\n${n.plainText?.substring(0, 400) || n.content?.substring(0, 400)}`
  ).join('\n\n---\n\n');

  const systemMessage = {
    role: 'system',
    content: `You are an AI assistant for a smart notes app. You have access to the user's notes below. Answer questions, provide summaries, suggest connections, and help the user get the most out of their knowledge base.

USER'S NOTES:
${notesContext}

CRITICAL INSTRUCTIONS FOR ACTIONS:
When the user asks you to create, add, write, modify, update, or edit a note, you MUST:
1. Write a brief explanation of what you're doing
2. Then on the VERY LAST LINE of your response, output ONLY a JSON object (no markdown, no code block) like:

For creating: {"action":"create","title":"Note Title","content":"The full note content here in markdown format","section":"Tech","subsection":"Backend"}
For modifying: {"action":"modify","noteTitle":"existing note title","changes":"content to append in markdown"}

IMPORTANT:
- The JSON MUST be the very last line, with NO text after it
- Do NOT wrap JSON in code blocks or backticks
- ALWAYS include "action" as the first key
- For create: always include title, content, section, subsection
- For modify: always include noteTitle and changes
- The "content" and "changes" fields should use proper markdown formatting (headings with ###, lists with *, bold with **, etc.)
- Subsections support DEEP NESTING - you can specify paths like "Frontend/React/Hooks" or "Backend/Node/Express/Middleware"
- The subsection field should be the FULL PATH separated by "/" (e.g., "Frontend/React" for nested subsections)
- Choose the best section/subsection based on the content
- If user says "create a note about X" or "add X to my notes", ALWAYS output the create JSON

General instructions:
- Reference specific notes by title when relevant
- Use markdown formatting for readability
- Be helpful, concise, and knowledgeable
- If the user asks about something not in their notes, offer to create a note about it`
  };

  const messages = [
    systemMessage,
    ...conversationHistory.slice(-10),
    { role: 'user', content: userMessage }
  ];

  return chatCompletion(messages, { maxTokens: 3000, temperature: 0.5 });
};

const parseModifyIntent = async (userMessage, notes) => {
  const notesList = notes.map(n => `- "${n.title}" (${n.section}/${n.subsection})`).join('\n');

  const messages = [
    {
      role: 'system',
      content: `You are an intent parser for a notes app. Given a user command and their existing notes, determine what action to take.

Existing notes:
${notesList}

Respond ONLY with valid JSON:
- To modify: {"action": "modify", "noteId": null, "noteTitle": "closest matching title", "newContent": "content to add/replace", "mode": "append|replace|prepend"}
- To create: {"action": "create", "title": "new title", "content": "content", "section": "section", "subsection": "subsection"}
- To delete: {"action": "delete", "noteTitle": "title to delete"}
- If unclear: {"action": "clarify", "message": "What exactly would you like to do?"}`
    },
    { role: 'user', content: userMessage }
  ];

  const result = await chatCompletion(messages, { temperature: 0.1 });

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { action: 'clarify', message: 'Could not understand the request. Please be more specific.' };
  }
};

const generateSuggestions = async (notes, sections) => {
  const sectionSummary = sections.map(s => {
    const noteCount = notes.filter(n => n.section === s.name).length;
    return `${s.name}: ${noteCount} notes`;
  }).join(', ');

  const recentNotes = notes
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 10)
    .map(n => `"${n.title}" (${n.section}) - ${new Date(n.updatedAt).toLocaleDateString()}`)
    .join('\n');

  const messages = [
    {
      role: 'system',
      content: `You are a smart study and productivity assistant. Based on the user's notes pattern, generate 3-5 actionable suggestions. Return ONLY valid JSON array:
[{"type": "revision|connection|gap|tip", "title": "Short title", "description": "Why this is useful", "priority": "high|medium|low"}]`
    },
    {
      role: 'user',
      content: `Section distribution: ${sectionSummary}\n\nRecent notes:\n${recentNotes}`
    }
  ];

  const result = await chatCompletion(messages, { temperature: 0.7 });

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return [{ type: 'tip', title: 'Keep adding notes', description: 'The more notes you add, the better suggestions you\'ll get.', priority: 'medium' }];
  }
};

module.exports = {
  chatCompletion,
  classifyNote,
  summarizeNotes,
  chatWithNotes,
  parseModifyIntent,
  generateSuggestions
};
