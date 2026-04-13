import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2, FolderOpen, Star, Clock, Hash, X } from 'lucide-react';
import { ConfirmModal } from './Modal';
import useNoteStore from '../store/noteStore';
import toast from 'react-hot-toast';

// Recursive subsection tree component
function SubsectionTree({ subsections, sectionId, section, parentPath = [], depth = 0 }) {
  const { activeSection, activeSubsection, setActiveSection, addChild, removeChild } = useNoteStore();
  const [expanded, setExpanded] = useState({});
  const [addingTo, setAddingTo] = useState(null); // path array
  const [newName, setNewName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const toggle = (key) => setExpanded(p => ({ ...p, [key]: !p[key] }));

  const handleAdd = async (e, path) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await addChild(sectionId, { name: newName.trim(), path });
      setNewName('');
      setAddingTo(null);
      toast.success('Added');
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (childId, path) => {
    try {
      await removeChild(sectionId, childId, path);
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
    setDeleteConfirm(null);
  };

  const renderSub = (sub, currentPath) => {
    const subKey = currentPath.join('-');
    const hasChildren = sub.children && sub.children.length > 0;
    const isExpanded = expanded[subKey];
    const isActive = activeSection === section.name && activeSubsection === sub.name;
    const isAdding = addingTo && JSON.stringify(addingTo) === JSON.stringify(currentPath);

    return (
      <div key={sub._id} style={{ marginLeft: `${depth * 12}px` }}>
        <div
          className={`sidebar-item w-full text-xs group/sub ${isActive ? 'active' : ''}`}
          onClick={() => { setActiveSection(section.name, sub.name); if (hasChildren) toggle(subKey); }}
        >
          <span className="flex-shrink-0">{sub.icon}</span>
          <span className="flex-1 truncate">{sub.name}</span>

          <div className="hidden group-hover/sub:flex items-center gap-0.5">
            <button onClick={(e) => { e.stopPropagation(); setAddingTo(currentPath); toggle(subKey); }}
              className="p-0.5 hover:bg-dark-700 rounded"><Plus className="w-2.5 h-2.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); setDeleteConfirm({ id: sub._id, name: sub.name, path: parentPath }); }}
              className="p-0.5 hover:bg-dark-700 rounded text-red-400"><Trash2 className="w-2.5 h-2.5" /></button>
          </div>

          {hasChildren && (
            <span className="text-dark-500">
              {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </span>
          )}
        </div>

        {isExpanded && hasChildren && (
          <div className="mt-0.5 space-y-0.5">
            {sub.children.map(child => renderSub(child, [...currentPath, child._id]))}
          </div>
        )}

        {isAdding && (
          <form onSubmit={(e) => handleAdd(e, currentPath)} className="flex gap-1 mt-0.5" style={{ marginLeft: `${(depth + 1) * 12}px` }}>
            <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)}
              onBlur={() => { if (!newName.trim()) setAddingTo(null); }}
              className="flex-1 px-2 py-0.5 bg-dark-800 border border-dark-600 rounded text-xs text-dark-100 focus:outline-none focus:border-indigo-500"
              placeholder="Name..." />
            <button type="button" onClick={() => setAddingTo(null)} className="text-dark-400 hover:text-dark-200">
              <X className="w-3 h-3" />
            </button>
          </form>
        )}
      </div>
    );
  };

  return (
    <>
      <ConfirmModal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => handleDelete(deleteConfirm.id, deleteConfirm.path)}
        title="Delete subsection?"
        message={`Delete "${deleteConfirm?.name}"? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
      {subsections.map(sub => renderSub(sub, [sub._id]))}
    </>
  );
}

export default function Sidebar() {
  const {
    sections, activeSection, setActiveSection, clearFilters,
    createSection, addSubsection, deleteSection, removeSubsection, stats
  } = useNoteStore();
  const [expanded, setExpanded] = useState({});
  const [newSectionName, setNewSectionName] = useState('');
  const [showNewSection, setShowNewSection] = useState(false);
  const [addingRootSub, setAddingRootSub] = useState(null);
  const [newSubName, setNewSubName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const toggle = (key) => setExpanded(p => ({ ...p, [key]: !p[key] }));

  const handleCreateSection = async (e) => {
    e.preventDefault();
    if (!newSectionName.trim()) return;
    try {
      await createSection({ name: newSectionName.trim() });
      setNewSectionName('');
      setShowNewSection(false);
      toast.success('Section created');
    } catch { toast.error('Failed'); }
  };

  const handleAddRootSub = async (e, sectionId) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    try {
      await addSubsection(sectionId, { name: newSubName.trim() });
      setNewSubName('');
      setAddingRootSub(null);
      toast.success('Added');
    } catch { toast.error('Failed'); }
  };

  const handleDeleteSection = async () => {
    try {
      await deleteSection(deleteConfirm.id);
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
    setDeleteConfirm(null);
  };

  return (
    <div className="h-full bg-dark-900 border-r border-dark-800 flex flex-col">
      <ConfirmModal
        isOpen={!!deleteConfirm && deleteConfirm.type === 'section'}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDeleteSection}
        title="Delete section?"
        message={`Delete "${deleteConfirm?.name}"? All subsections and notes will remain but be uncategorized.`}
        confirmText="Delete"
        variant="danger"
      />

      {/* Quick Filters */}
      <div className="p-3 space-y-0.5">
        <button onClick={clearFilters} className={`sidebar-item w-full ${!activeSection ? 'active' : ''}`}>
          <FolderOpen className="w-4 h-4 flex-shrink-0" /><span>All Notes</span>
          {stats && <span className="ml-auto text-xs text-dark-500">{stats.totalNotes}</span>}
        </button>
        <button onClick={() => setActiveSection('__favorites')} className={`sidebar-item w-full ${activeSection === '__favorites' ? 'active' : ''}`}>
          <Star className="w-4 h-4 flex-shrink-0" /><span>Favorites</span>
        </button>
        <button onClick={() => setActiveSection('__recent')} className={`sidebar-item w-full ${activeSection === '__recent' ? 'active' : ''}`}>
          <Clock className="w-4 h-4 flex-shrink-0" /><span>Recent</span>
        </button>
      </div>

      <div className="h-px bg-dark-800 mx-3" />

      {/* Sections */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-dark-500 uppercase tracking-wider">Sections</span>
          <button onClick={() => setShowNewSection(true)} className="p-1 hover:bg-dark-800 rounded text-dark-400 hover:text-dark-200 transition-colors">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {showNewSection && (
          <form onSubmit={handleCreateSection} className="mb-2 flex gap-1">
            <input autoFocus value={newSectionName} onChange={(e) => setNewSectionName(e.target.value)}
              className="flex-1 px-2 py-1 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 focus:outline-none focus:border-indigo-500" placeholder="Section name" />
            <button type="button" onClick={() => setShowNewSection(false)} className="p-1 text-dark-400 hover:text-dark-200"><X className="w-3.5 h-3.5" /></button>
          </form>
        )}

        <div className="space-y-0.5">
          {sections.map((section) => (
            <div key={section._id}>
              <div
                className={`sidebar-item w-full group ${activeSection === section.name && !activeSubsection ? 'active' : ''}`}
                onClick={() => { setActiveSection(section.name, null); toggle(section._id); }}
              >
                <span className="text-base flex-shrink-0">{section.icon}</span>
                <span className="flex-1 truncate">{section.name}</span>

                <div className="hidden group-hover:flex items-center gap-0.5">
                  <button onClick={(e) => { e.stopPropagation(); setAddingRootSub(section._id); toggle(section._id); }}
                    className="p-0.5 hover:bg-dark-700 rounded"><Plus className="w-3 h-3" /></button>
                  <button onClick={(e) => { e.stopPropagation(); setDeleteConfirm({ type: 'section', id: section._id, name: section.name }); }}
                    className="p-0.5 hover:bg-dark-700 rounded text-red-400"><Trash2 className="w-3 h-3" /></button>
                </div>

                {section.subsections?.length > 0 && (
                  <span className="text-dark-500">
                    {expanded[section._id] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </span>
                )}
              </div>

              {expanded[section._id] && (
                <div className="ml-4 mt-0.5 space-y-0.5">
                  <SubsectionTree subsections={section.subsections || []} sectionId={section._id} section={section} />
                  
                  {addingRootSub === section._id && (
                    <form onSubmit={(e) => handleAddRootSub(e, section._id)} className="flex gap-1">
                      <input autoFocus value={newSubName} onChange={(e) => setNewSubName(e.target.value)}
                        onBlur={() => { if (!newSubName.trim()) setAddingRootSub(null); }}
                        className="flex-1 px-2 py-0.5 bg-dark-800 border border-dark-600 rounded text-xs text-dark-100 focus:outline-none focus:border-indigo-500"
                        placeholder="Name..." />
                      <button type="button" onClick={() => setAddingRootSub(null)} className="text-dark-400 hover:text-dark-200">
                        <X className="w-3 h-3" />
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tags Cloud */}
      {stats?.tagCloud?.length > 0 && (
        <div className="p-3 border-t border-dark-800">
          <span className="text-xs font-semibold text-dark-500 uppercase tracking-wider mb-2 block">Tags</span>
          <div className="flex flex-wrap gap-1">
            {stats.tagCloud.slice(0, 10).map((tag) => (
              <span key={tag._id} className="inline-flex items-center gap-1 px-2 py-0.5 bg-dark-800 rounded-full text-xs text-dark-300 hover:text-indigo-400 cursor-pointer transition-colors">
                <Hash className="w-2.5 h-2.5" />{tag._id}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
