const Note = require('../models/Note');
const Section = require('../models/Section');
const { summarizeNotes, chatWithNotes, parseModifyIntent, generateSuggestions, classifyNote } = require('../services/aiService');
const { semanticSearch, generateEmbedding } = require('../services/embeddingService');
const { marked } = require('marked');

// Configure marked for better HTML output
marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: false,
  mangle: false
});

const markdownToHtml = (markdown) => {
  if (!markdown) return '';
  return marked.parse(markdown);
};

exports.chat = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ success: false, message: 'AI service not configured. Add GROQ_API_KEY to .env' });
    }

    const allNotes = await Note.find({ user: req.user._id }).select('+embedding').lean();

    let relevantNotes;
    if (allNotes.some(n => n.embedding?.length > 0)) {
      const results = await semanticSearch(message, allNotes, 15);
      relevantNotes = results.map(r => r.note);
    } else {
      relevantNotes = allNotes.slice(0, 20);
    }

    const response = await chatWithNotes(relevantNotes, history || [], message);

    let actionResult = null;
    let cleanResponse = response;

    // Robust JSON extraction: find all JSON-like objects with "action" key
    const jsonPatterns = [
      // Last line JSON (our prompt asks for this)
      /\n(\{[^\n]*"action"\s*:\s*"[^"]+?"[^\n]*\})\s*$/,
      // JSON in code blocks
      /```(?:json)?\s*(\{[\s\S]*?"action"\s*:[\s\S]*?\})\s*```/,
      // Any standalone JSON with action
      /(\{"action"\s*:\s*"(?:create|modify|delete)"[\s\S]*?\})\s*$/,
    ];

    let actionJson = null;
    for (const pattern of jsonPatterns) {
      const match = response.match(pattern);
      if (match) {
        try {
          actionJson = JSON.parse(match[1]);
          cleanResponse = response.replace(match[0], '').trim();
          break;
        } catch { /* try next pattern */ }
      }
    }

    // Fallback: try to find JSON starting from last { that contains "action"
    if (!actionJson) {
      const lines = response.split('\n');
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i].trim();
        if (line.startsWith('{') && line.includes('"action"')) {
          try {
            actionJson = JSON.parse(line);
            cleanResponse = lines.slice(0, i).join('\n').trim();
            break;
          } catch { /* continue */ }
        }
      }
    }

    if (actionJson) {
      try {
        if (actionJson.action === 'create' && actionJson.title) {
          const sections = await Section.find({ user: req.user._id }).lean();
          let section = actionJson.section || 'Uncategorized';
          let subsection = actionJson.subsection || '';

          // Validate section exists, auto-classify if not
          const validSection = sections.find(s => s.name.toLowerCase() === section.toLowerCase());
          if (!validSection && sections.length > 0) {
            const classification = await classifyNote(actionJson.title, actionJson.content || '', sections);
            section = classification.section || 'Uncategorized';
            subsection = classification.subsection || '';
          }

          const newNote = await Note.create({
            user: req.user._id,
            title: actionJson.title,
            content: markdownToHtml(actionJson.content || ''),
            section,
            subsection,
            aiClassified: true
          });

          generateEmbedding(`${newNote.title} ${newNote.plainText || newNote.content}`)
            .then(emb => Note.findByIdAndUpdate(newNote._id, { embedding: emb }).exec())
            .catch(() => {});

          actionResult = { type: 'created', noteId: newNote._id, title: newNote.title };
        } else if (actionJson.action === 'modify' && actionJson.noteTitle) {
          const note = await Note.findOne({
            user: req.user._id,
            title: { $regex: new RegExp(actionJson.noteTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }
          });
          if (note) {
            const additionalContent = markdownToHtml(actionJson.changes || actionJson.content || '');
            note.content = (note.content || '') + '\n\n' + additionalContent;
            await note.save();

            generateEmbedding(`${note.title} ${note.plainText || note.content}`)
              .then(emb => Note.findByIdAndUpdate(note._id, { embedding: emb }).exec())
              .catch(() => {});

            actionResult = { type: 'modified', noteId: note._id, title: note.title };
          }
        } else if (actionJson.action === 'delete' && actionJson.noteTitle) {
          const note = await Note.findOneAndDelete({
            user: req.user._id,
            title: { $regex: new RegExp(actionJson.noteTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }
          });
          if (note) {
            actionResult = { type: 'deleted', title: note.title };
          }
        }
      } catch (e) {
        console.error('Action execution error:', e.message);
      }
    }

    res.json({
      success: true,
      data: {
        response: cleanResponse || response,
        action: actionResult
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.summarize = async (req, res) => {
  try {
    const { section, subsection, noteIds, query } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ success: false, message: 'AI service not configured' });
    }

    let notes;

    if (noteIds && noteIds.length > 0) {
      notes = await Note.find({ _id: { $in: noteIds }, user: req.user._id }).lean();
    } else {
      const filter = { user: req.user._id };
      if (section) filter.section = section;
      if (subsection) filter.subsection = subsection;
      notes = await Note.find(filter).sort({ updatedAt: -1 }).limit(20).lean();
    }

    if (notes.length === 0) {
      return res.json({ success: true, data: { summary: 'No notes found matching the criteria.' } });
    }

    const summary = await summarizeNotes(notes, query || `Summarize these ${notes.length} notes comprehensively`);

    res.json({ success: true, data: { summary, noteCount: notes.length } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.classify = async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ success: false, message: 'AI service not configured' });
    }

    const sections = await Section.find({ user: req.user._id }).lean();
    const classification = await classifyNote(title, content, sections);

    res.json({ success: true, data: classification });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.modify = async (req, res) => {
  try {
    const { command } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ success: false, message: 'AI service not configured' });
    }

    const notes = await Note.find({ user: req.user._id })
      .select('title section subsection tags')
      .lean();

    const intent = await parseModifyIntent(command, notes);

    if (intent.action === 'clarify') {
      return res.json({ success: true, data: { action: 'clarify', message: intent.message } });
    }

    if (intent.action === 'create') {
      const sections = await Section.find({ user: req.user._id }).lean();
      let section = intent.section;
      let subsection = intent.subsection || '';

      const validSection = sections.find(s => s.name.toLowerCase() === section?.toLowerCase());
      if (!validSection) {
        const classification = await classifyNote(intent.title, intent.content, sections);
        section = classification.section;
        subsection = classification.subsection;
      }

      const newNote = await Note.create({
        user: req.user._id,
        title: intent.title,
        content: intent.content,
        section,
        subsection
      });

      generateEmbedding(`${newNote.title} ${newNote.plainText || newNote.content}`)
        .then(embedding => Note.findByIdAndUpdate(newNote._id, { embedding }).exec())
        .catch(() => {});

      return res.json({
        success: true,
        data: { action: 'created', note: newNote }
      });
    }

    if (intent.action === 'modify') {
      const note = await Note.findOne({
        user: req.user._id,
        title: { $regex: new RegExp(intent.noteTitle, 'i') }
      });

      if (!note) {
        return res.json({
          success: true,
          data: { action: 'error', message: `Could not find a note matching "${intent.noteTitle}"` }
        });
      }

      if (intent.mode === 'replace') {
        note.content = intent.newContent;
      } else if (intent.mode === 'prepend') {
        note.content = intent.newContent + '\n\n' + note.content;
      } else {
        note.content = note.content + '\n\n' + intent.newContent;
      }

      await note.save();

      generateEmbedding(`${note.title} ${note.plainText || note.content}`)
        .then(embedding => Note.findByIdAndUpdate(note._id, { embedding }).exec())
        .catch(() => {});

      return res.json({
        success: true,
        data: { action: 'modified', note }
      });
    }

    if (intent.action === 'delete') {
      const note = await Note.findOneAndDelete({
        user: req.user._id,
        title: { $regex: new RegExp(intent.noteTitle, 'i') }
      });

      return res.json({
        success: true,
        data: { action: note ? 'deleted' : 'error', message: note ? `Deleted "${note.title}"` : 'Note not found' }
      });
    }

    res.json({ success: true, data: intent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.suggestions = async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.json({ success: true, data: [] });
    }

    const [notes, sections] = await Promise.all([
      Note.find({ user: req.user._id }).select('title section subsection tags updatedAt').lean(),
      Section.find({ user: req.user._id }).lean()
    ]);

    if (notes.length < 3) {
      return res.json({
        success: true,
        data: [{ type: 'tip', title: 'Add more notes', description: 'Add at least 3 notes to get personalized suggestions.', priority: 'medium' }]
      });
    }

    const suggestions = await generateSuggestions(notes, sections);

    res.json({ success: true, data: suggestions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
