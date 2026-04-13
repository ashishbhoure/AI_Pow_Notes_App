import { useState, useEffect, useRef } from 'react';
import { Search, X, FileText, Tag, Clock, Zap, Filter } from 'lucide-react';
import useUIStore from '../store/uiStore';
import useNoteStore from '../store/noteStore';

export default function SearchModal() {
  const { toggleSearch } = useUIStore();
  const { searchNotes, searchResults, clearSearch, setActiveNote, sections } = useNoteStore();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('keyword');
  const [sectionFilter, setSectionFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const inputRef = useRef(null);
  const [debounceTimer, setDebounceTimer] = useState(null);

  useEffect(() => {
    inputRef.current?.focus();

    const handler = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleSearch = (value) => {
    setQuery(value);
    if (debounceTimer) clearTimeout(debounceTimer);

    if (value.trim().length < 2) {
      clearSearch();
      return;
    }

    const timer = setTimeout(() => {
      const filters = { mode };
      if (sectionFilter) filters.section = sectionFilter;
      searchNotes(value, filters);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSelect = (note) => {
    setActiveNote(note);
    handleClose();
  };

  const handleClose = () => {
    clearSearch();
    toggleSearch();
  };

  const timeAgo = (date) => {
    const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative w-full max-w-2xl mx-4 bg-dark-900 border border-dark-700 rounded-xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-dark-800">
          <Search className="w-5 h-5 text-dark-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search your notes..."
            className="flex-1 bg-transparent text-dark-100 placeholder-dark-500 text-base outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-1.5 rounded hover:bg-dark-800 transition-colors ${showFilters ? 'text-indigo-400' : 'text-dark-400'}`}
            >
              <Filter className="w-4 h-4" />
            </button>
            <button onClick={handleClose} className="p-1.5 hover:bg-dark-800 rounded text-dark-400">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="px-4 py-2 border-b border-dark-800 flex items-center gap-3 bg-dark-850">
            <div className="flex items-center gap-2">
              <span className="text-xs text-dark-400">Mode:</span>
              <button
                onClick={() => setMode('keyword')}
                className={`px-2 py-1 rounded text-xs transition-colors ${mode === 'keyword' ? 'bg-indigo-600 text-white' : 'bg-dark-800 text-dark-300'}`}
              >
                Keyword
              </button>
              <button
                onClick={() => setMode('semantic')}
                className={`px-2 py-1 rounded text-xs transition-colors flex items-center gap-1 ${mode === 'semantic' ? 'bg-indigo-600 text-white' : 'bg-dark-800 text-dark-300'}`}
              >
                <Zap className="w-3 h-3" /> Semantic
              </button>
            </div>
            <div className="w-px h-5 bg-dark-700" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-dark-400">Section:</span>
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="px-2 py-1 bg-dark-800 border border-dark-700 rounded text-xs text-dark-300 outline-none"
              >
                <option value="">All</option>
                {sections.map(s => (
                  <option key={s._id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Results */}
        <div className="max-h-[50vh] overflow-y-auto">
          {searchResults && searchResults.length > 0 ? (
            <div className="py-2">
              {searchResults.map((note) => (
                <button
                  key={note._id}
                  onClick={() => handleSelect(note)}
                  className="w-full px-4 py-3 hover:bg-dark-800 flex items-start gap-3 text-left transition-colors"
                >
                  <FileText className="w-4 h-4 text-dark-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-medium text-sm text-dark-100 truncate">{note.title}</span>
                      {note.relevanceScore && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 rounded">
                          {Math.round(note.relevanceScore * 100)}%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-dark-400 line-clamp-1">
                      {(note.plainText || note.content || '').replace(/<[^>]*>/g, '').substring(0, 100)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {note.section && (
                        <span className="text-[10px] text-dark-500 bg-dark-800 px-1.5 py-0.5 rounded">
                          {note.section}
                        </span>
                      )}
                      {note.tags?.slice(0, 2).map(tag => (
                        <span key={tag} className="text-[10px] text-dark-500 flex items-center gap-0.5">
                          <Tag className="w-2 h-2" />{tag}
                        </span>
                      ))}
                      <span className="text-[10px] text-dark-600 flex items-center gap-0.5">
                        <Clock className="w-2 h-2" />{timeAgo(note.updatedAt)}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : query.length >= 2 && searchResults?.length === 0 ? (
            <div className="py-12 text-center text-dark-400">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No results found for "{query}"</p>
              <p className="text-xs text-dark-500 mt-1">Try different keywords or semantic search</p>
            </div>
          ) : (
            <div className="py-8 text-center text-dark-500">
              <p className="text-sm">Type to search your notes</p>
              <p className="text-xs mt-1">Use semantic mode for AI-powered search</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-dark-800 flex items-center justify-between text-[10px] text-dark-500">
          <div className="flex items-center gap-3">
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          {searchResults && <span>{searchResults.length} results</span>}
        </div>
      </div>
    </div>
  );
}
