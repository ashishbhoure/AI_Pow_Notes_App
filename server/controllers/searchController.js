const Note = require('../models/Note');
const { semanticSearch } = require('../services/embeddingService');

exports.search = async (req, res) => {
  try {
    const { q, section, subsection, tag, dateFrom, dateTo, mode } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Search query is required' });
    }

    const filter = { user: req.user._id };
    if (section) filter.section = section;
    if (subsection) filter.subsection = subsection;
    if (tag) filter.tags = { $in: Array.isArray(tag) ? tag : [tag] };
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    let results = [];

    if (mode === 'semantic') {
      const allNotes = await Note.find(filter).select('+embedding').lean();
      const semanticResults = await semanticSearch(q, allNotes, 20);
      results = semanticResults.map(r => ({
        ...r.note,
        embedding: undefined,
        relevanceScore: r.score
      }));
    } else {
      const textResults = await Note.find({
        ...filter,
        $text: { $search: q }
      })
        .select({ score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
        .limit(30)
        .lean();

      if (textResults.length > 0) {
        results = textResults.map(r => ({ ...r, relevanceScore: r.score }));
      } else {
        const regex = new RegExp(q.split(/\s+/).join('|'), 'i');
        results = await Note.find({
          ...filter,
          $or: [
            { title: regex },
            { plainText: regex },
            { tags: regex }
          ]
        })
          .sort({ updatedAt: -1 })
          .limit(30)
          .lean();

        results = results.map(r => ({ ...r, relevanceScore: 0.5 }));
      }
    }

    res.json({ success: true, data: results, total: results.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
