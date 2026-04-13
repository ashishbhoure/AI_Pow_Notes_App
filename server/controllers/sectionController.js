const Section = require('../models/Section');

exports.getSections = async (req, res) => {
  try {
    const sections = await Section.find({ user: req.user._id }).sort({ order: 1 }).lean();
    res.json({ success: true, data: sections });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSection = async (req, res) => {
  try {
    const { name, icon, color, subsections } = req.body;

    const maxOrder = await Section.findOne({ user: req.user._id }).sort({ order: -1 }).select('order');
    const order = maxOrder ? maxOrder.order + 1 : 0;

    const section = await Section.create({
      user: req.user._id,
      name,
      icon: icon || '📁',
      color: color || '#6366f1',
      subsections: subsections || [],
      order
    });

    res.status(201).json({ success: true, data: section });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Section with this name already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateSection = async (req, res) => {
  try {
    const { name, icon, color, order } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (icon !== undefined) updates.icon = icon;
    if (color !== undefined) updates.color = color;
    if (order !== undefined) updates.order = order;

    const section = await Section.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    res.json({ success: true, data: section });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteSection = async (req, res) => {
  try {
    const section = await Section.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    res.json({ success: true, message: 'Section deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addSubsection = async (req, res) => {
  try {
    const { name, icon } = req.body;

    const section = await Section.findOne({ _id: req.params.id, user: req.user._id });
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    const exists = section.subsections.some(s => s.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      return res.status(400).json({ success: false, message: 'Subsection already exists' });
    }

    const maxOrder = section.subsections.reduce((max, s) => Math.max(max, s.order || 0), -1);

    section.subsections.push({ name, icon: icon || '📄', order: maxOrder + 1 });
    await section.save();

    res.status(201).json({ success: true, data: section });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.removeSubsection = async (req, res) => {
  try {
    const section = await Section.findOne({ _id: req.params.id, user: req.user._id });
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    section.subsections = section.subsections.filter(s => s._id.toString() !== req.params.subId);
    await section.save();

    res.json({ success: true, data: section });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Recursive helper to find subsection by path array
const findSubByPath = (subsections, pathArray) => {
  if (!pathArray || pathArray.length === 0) return null;
  
  const [first, ...rest] = pathArray;
  const sub = subsections.find(s => s._id.toString() === first);
  
  if (!sub) return null;
  if (rest.length === 0) return sub;
  return findSubByPath(sub.children || [], rest);
};

// Add child to any depth - path is array of subsection IDs
exports.addChildSubsection = async (req, res) => {
  try {
    const { name, icon, path } = req.body; // path = array of parent IDs
    const section = await Section.findOne({ _id: req.params.id, user: req.user._id });
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    let targetParent;
    if (!path || path.length === 0) {
      // Add to root level
      targetParent = { children: section.subsections };
    } else {
      // Find parent at any depth
      targetParent = findSubByPath(section.subsections, path);
      if (!targetParent) {
        return res.status(404).json({ success: false, message: 'Parent subsection not found' });
      }
      if (!targetParent.children) targetParent.children = [];
    }

    const exists = targetParent.children.some(c => c.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      return res.status(400).json({ success: false, message: 'Subsection already exists' });
    }

    const maxOrder = targetParent.children.reduce((max, c) => Math.max(max, c.order || 0), -1);
    targetParent.children.push({ name, icon: icon || '📄', order: maxOrder + 1 });
    
    section.markModified('subsections');
    await section.save();

    res.status(201).json({ success: true, data: section });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Remove child at any depth - path is array leading to parent
exports.removeChildSubsection = async (req, res) => {
  try {
    const { path } = req.body; // path = array of IDs leading to parent of item to delete
    const { childId } = req.params;
    const section = await Section.findOne({ _id: req.params.id, user: req.user._id });
    
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    let targetParent;
    if (!path || path.length === 0) {
      // Delete from root level
      targetParent = { children: section.subsections };
    } else {
      // Find parent at any depth
      targetParent = findSubByPath(section.subsections, path);
      if (!targetParent) {
        return res.status(404).json({ success: false, message: 'Parent subsection not found' });
      }
    }

    if (!targetParent.children) {
      return res.status(404).json({ success: false, message: 'No children found' });
    }

    targetParent.children = targetParent.children.filter(c => c._id.toString() !== childId);
    
    section.markModified('subsections');
    await section.save();

    res.json({ success: true, data: section });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
