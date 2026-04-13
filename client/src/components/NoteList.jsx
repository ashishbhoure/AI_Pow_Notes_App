import { useState } from 'react';
import { Plus, Pin, Star, Trash2, MoreHorizontal, Tag, Clock, Sparkles } from 'lucide-react';
import useNoteStore from '../store/noteStore';
import toast from 'react-hot-toast';

function NoteCard({ note, isActive, onClick }) {
  const { deleteNote, updateNote } = useNoteStore();
  const [showMenu, setShowMenu] = useState(false);

  const plainPreview = (note.plainText || note.content || '')
    .replace(/<[^>]*>/g, '')
    .substring(0, 120);

  const timeAgo = (date) => {
    const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return new Date(date).toLocaleDateString();
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    try {
      await deleteNote(note._id);
      toast.success('Note deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const togglePin = async (e) => {
    e.stopPropagation();
    await updateNote(note._id, { isPinned: !note.isPinned });
  };

  const toggleFavorite = async (e) => {
    e.stopPropagation();
    await updateNote(note._id, { isFavorite: !note.isFavorite });
  };

  return (
    <div
      onClick={onClick}
      className={`group p-3 mx-2 rounded-lg cursor-pointer transition-all duration-200 border ${
        isActive
          ? 'bg-indigo-600/10 border-indigo-500/30'
          : 'border-transparent hover:bg-dark-800/50 hover:border-dark-700/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            {note.isPinned && <Pin className="w-3 h-3 text-indigo-400 flex-shrink-0" />}
            {note.isFavorite && <Star className="w-3 h-3 text-yellow-400 fill-yellow-400 flex-shrink-0" />}
            {note.aiClassified && <Sparkles className="w-3 h-3 text-purple-400 flex-shrink-0" />}
            <h3 className="font-medium text-sm truncate text-dark-100">{note.title}</h3>
          </div>

          {plainPreview && (
            <p className="text-xs text-dark-400 line-clamp-2 mb-1.5">{plainPreview}</p>
          )}

          <div className="flex items-center gap-2 text-xs text-dark-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {timeAgo(note.updatedAt)}
            </span>
            {note.section && note.section !== 'Uncategorized' && (
              <span className="px-1.5 py-0.5 bg-dark-800 rounded text-dark-400">
                {note.section}
              </span>
            )}
          </div>

          {note.tags?.length > 0 && (
            <div className="flex items-center gap-1 mt-1.5 flex-wrap">
              {note.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-dark-800/50 rounded text-[10px] text-dark-400">
                  <Tag className="w-2 h-2" />{tag}
                </span>
              ))}
              {note.tags.length > 3 && (
                <span className="text-[10px] text-dark-500">+{note.tags.length - 3}</span>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
            className="p-1 opacity-0 group-hover:opacity-100 hover:bg-dark-700 rounded transition-all"
          >
            <MoreHorizontal className="w-3.5 h-3.5 text-dark-400" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setShowMenu(false); }} />
              <div className="absolute right-0 top-6 z-20 w-36 bg-dark-800 border border-dark-700 rounded-lg shadow-xl py-1 animate-fade-in">
                <button onClick={togglePin} className="w-full px-3 py-1.5 text-xs text-left hover:bg-dark-700 flex items-center gap-2">
                  <Pin className="w-3 h-3" />{note.isPinned ? 'Unpin' : 'Pin'}
                </button>
                <button onClick={toggleFavorite} className="w-full px-3 py-1.5 text-xs text-left hover:bg-dark-700 flex items-center gap-2">
                  <Star className="w-3 h-3" />{note.isFavorite ? 'Unfavorite' : 'Favorite'}
                </button>
                <div className="h-px bg-dark-700 my-1" />
                <button onClick={handleDelete} className="w-full px-3 py-1.5 text-xs text-left hover:bg-dark-700 flex items-center gap-2 text-red-400">
                  <Trash2 className="w-3 h-3" />Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NoteList() {
  const { notes, activeNote, setActiveNote, createNote, searchResults, loading, activeSection, activeSubsection, clearSearch } = useNoteStore();

  const displayNotes = searchResults || notes;

  const handleCreate = async () => {
    try {
      const note = await createNote({
        title: 'Untitled Note',
        content: '',
        section: activeSection && !activeSection.startsWith('__') ? activeSection : undefined,
        subsection: activeSubsection || undefined
      });
      setActiveNote(note);
      toast.success('Note created');
    } catch {
      toast.error('Failed to create note');
    }
  };

  return (
    <div className="h-full flex flex-col bg-dark-900/50">
      {/* Header */}
      <div className="p-3 border-b border-dark-800 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-sm text-dark-100">
            {searchResults ? 'Search Results' : activeSection && !activeSection.startsWith('__') ? activeSection : 'All Notes'}
          </h2>
          {activeSubsection && <span className="text-xs text-dark-400">{activeSubsection}</span>}
          <span className="text-xs text-dark-500 ml-2">{displayNotes.length} notes</span>
        </div>
        <div className="flex items-center gap-1">
          {searchResults && (
            <button onClick={clearSearch} className="btn-ghost text-xs text-dark-400">Clear</button>
          )}
          <button onClick={handleCreate} className="p-1.5 hover:bg-dark-800 rounded-lg text-indigo-400 transition-colors">
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notes */}
      <div className="flex-1 overflow-y-auto py-1">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-6 h-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          </div>
        ) : displayNotes.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="text-4xl mb-3">📝</div>
            <p className="text-dark-400 text-sm mb-3">No notes yet</p>
            <button onClick={handleCreate} className="btn-primary text-sm py-1.5 px-3">
              <Plus className="w-3.5 h-3.5 inline mr-1" /> Create Note
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {displayNotes.map((note) => (
              <NoteCard
                key={note._id}
                note={note}
                isActive={activeNote?._id === note._id}
                onClick={() => setActiveNote(note)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
