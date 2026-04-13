const Note = require('../models/Note');
const Section = require('../models/Section');
const { classifyNote } = require('../services/aiService');
const { generateEmbedding } = require('../services/embeddingService');

exports.getNotes = async (req, res) => {
  try {
    const { section, subsection, tag, sort, pinned, favorite, limit, page } = req.query;

    const filter = { user: req.user._id };
    if (section) filter.section = section;
    if (subsection) filter.subsection = subsection;
    if (tag) filter.tags = { $in: Array.isArray(tag) ? tag : [tag] };
    if (pinned === 'true') filter.isPinned = true;
    if (favorite === 'true') filter.isFavorite = true;

    let sortObj = { isPinned: -1, updatedAt: -1 };
    if (sort === 'created') sortObj = { isPinned: -1, createdAt: -1 };
    if (sort === 'title') sortObj = { isPinned: -1, title: 1 };

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [notes, total] = await Promise.all([
      Note.find(filter).sort(sortObj).skip(skip).limit(limitNum).lean(),
      Note.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: notes,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    note.lastAccessed = new Date();
    await note.save();

    res.json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNote = async (req, res) => {
  try {
    const { title, content, section, subsection, tags, isPinned, color } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    let noteData = {
      user: req.user._id,
      title,
      content: content || '',
      isPinned: isPinned || false,
      color: color || ''
    };

    if (section) {
      noteData.section = section;
      noteData.subsection = subsection || '';
      noteData.tags = tags || [];
    } else if (process.env.GROQ_API_KEY && (title || content)) {
      try {
        const sections = await Section.find({ user: req.user._id }).lean();
        const classification = await classifyNote(title, content || '', sections);
        noteData.section = classification.section || 'Uncategorized';
        noteData.subsection = classification.subsection || '';
        noteData.tags = [...(tags || []), ...(classification.tags || [])];
        noteData.tags = [...new Set(noteData.tags)];
        noteData.aiClassified = true;
      } catch (err) {
        console.error('AI classification failed:', err.message);
        noteData.section = 'Uncategorized';
        noteData.tags = tags || [];
      }
    } else {
      noteData.section = 'Uncategorized';
      noteData.tags = tags || [];
    }

    const note = await Note.create(noteData);

    generateEmbedding(`${title} ${note.plainText || content || ''}`)
      .then(embedding => {
        Note.findByIdAndUpdate(note._id, { embedding }).exec();
      })
      .catch(err => console.error('Embedding generation failed:', err.message));

    res.status(201).json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const { title, content, section, subsection, tags, isPinned, isFavorite, color } = req.body;

    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;
    if (section !== undefined) note.section = section;
    if (subsection !== undefined) note.subsection = subsection;
    if (tags !== undefined) note.tags = tags;
    if (isPinned !== undefined) note.isPinned = isPinned;
    if (isFavorite !== undefined) note.isFavorite = isFavorite;
    if (color !== undefined) note.color = color;

    await note.save();

    if (title !== undefined || content !== undefined) {
      generateEmbedding(`${note.title} ${note.plainText || note.content || ''}`)
        .then(embedding => {
          Note.findByIdAndUpdate(note._id, { embedding }).exec();
        })
        .catch(err => console.error('Embedding update failed:', err.message));
    }

    res.json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.json({ success: true, message: 'Note deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [totalNotes, sectionStats, tagCloud, recentNotes] = await Promise.all([
      Note.countDocuments({ user: req.user._id }),
      Note.getSectionStats(req.user._id),
      Note.getTagCloud(req.user._id),
      Note.find({ user: req.user._id })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select('title section subsection updatedAt')
        .lean()
    ]);

    res.json({
      success: true,
      data: { totalNotes, sectionStats, tagCloud, recentNotes }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
