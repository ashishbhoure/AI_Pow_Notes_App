const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Note title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  content: {
    type: String,
    default: ''
  },
  plainText: {
    type: String,
    default: ''
  },
  section: {
    type: String,
    default: 'Uncategorized',
    index: true
  },
  subsection: {
    type: String,
    default: '',
    index: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  isPinned: {
    type: Boolean,
    default: false
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  color: {
    type: String,
    default: ''
  },
  embedding: {
    type: [Number],
    default: [],
    select: false
  },
  aiClassified: {
    type: Boolean,
    default: false
  },
  lastAccessed: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

noteSchema.index({ user: 1, section: 1, subsection: 1 });
noteSchema.index({ user: 1, tags: 1 });
noteSchema.index({ user: 1, createdAt: -1 });
noteSchema.index({ title: 'text', plainText: 'text', tags: 'text' });

noteSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    this.plainText = this.content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&[^;]+;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  next();
});

noteSchema.statics.getTagCloud = async function(userId) {
  return this.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 30 }
  ]);
};

noteSchema.statics.getSectionStats = async function(userId) {
  return this.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: { section: '$section', subsection: '$subsection' },
        count: { $sum: 1 },
        lastUpdated: { $max: '$updatedAt' }
      }
    },
    { $sort: { '_id.section': 1, '_id.subsection': 1 } }
  ]);
};

module.exports = mongoose.model('Note', noteSchema);
