const mongoose = require('mongoose');

// Recursive subsection schema - subsections can have infinite children
const subsectionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  icon: {
    type: String,
    default: '📄'
  },
  order: {
    type: Number,
    default: 0
  }
}, { _id: true });

// Add children array that references itself for infinite nesting
subsectionSchema.add({
  children: [subsectionSchema]
});

const sectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Section name is required'],
    trim: true
  },
  icon: {
    type: String,
    default: '📁'
  },
  color: {
    type: String,
    default: '#6366f1'
  },
  subsections: [subsectionSchema],
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

sectionSchema.index({ user: 1, name: 1 }, { unique: true });

sectionSchema.statics.getDefaultSections = function() {
  return [
    { name: 'Tech', icon: '💻', color: '#6366f1', subsections: [
      { name: 'Frontend', icon: '🎨', order: 0 },
      { name: 'Backend', icon: '⚙️', order: 1 },
      { name: 'DevOps', icon: '🚀', order: 2 }
    ], order: 0 },
    { name: 'DSA', icon: '🧮', color: '#f59e0b', subsections: [
      { name: 'Arrays', icon: '📊', order: 0 },
      { name: 'Trees', icon: '🌳', order: 1 },
      { name: 'Graphs', icon: '🕸️', order: 2 },
      { name: 'Dynamic Programming', icon: '📐', order: 3 }
    ], order: 1 },
    { name: 'Study', icon: '📚', color: '#10b981', subsections: [
      { name: 'Notes', icon: '📝', order: 0 },
      { name: 'Resources', icon: '🔗', order: 1 }
    ], order: 2 },
    { name: 'Industry', icon: '🏢', color: '#ef4444', subsections: [
      { name: 'Trends', icon: '📈', order: 0 },
      { name: 'Companies', icon: '🏛️', order: 1 }
    ], order: 3 },
    { name: 'Personal', icon: '👤', color: '#8b5cf6', subsections: [
      { name: 'Ideas', icon: '💡', order: 0 },
      { name: 'Goals', icon: '🎯', order: 1 }
    ], order: 4 }
  ];
};

module.exports = mongoose.model('Section', sectionSchema);
