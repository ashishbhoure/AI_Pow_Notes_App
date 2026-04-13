import { useEffect } from 'react';
import useNoteStore from '../store/noteStore';
import useUIStore from '../store/uiStore';
import Sidebar from '../components/Sidebar';
import NoteList from '../components/NoteList';
import NoteEditor from '../components/NoteEditor';
import ChatPanel from '../components/ChatPanel';
import SearchModal from '../components/SearchModal';
import TopBar from '../components/TopBar';

export default function Dashboard() {
  const { fetchNotes, fetchSections, fetchStats } = useNoteStore();
  const { sidebarOpen, chatPanelOpen, searchOpen } = useUIStore();
  const activeNote = useNoteStore((s) => s.activeNote);

  const { toggleSearch } = useUIStore();

  useEffect(() => {
    fetchSections();
    fetchNotes();
    fetchStats();
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        toggleSearch();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-dark-950">
      <TopBar />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 overflow-hidden flex-shrink-0`}>
          <Sidebar />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Note List */}
          <div className={`${activeNote ? 'hidden md:block md:w-80' : 'flex-1'} border-r border-dark-800 overflow-hidden flex-shrink-0`}>
            <NoteList />
          </div>

          {/* Note Editor */}
          {activeNote && (
            <div className="flex-1 overflow-hidden">
              <NoteEditor />
            </div>
          )}

          {/* Empty State */}
          {!activeNote && (
            <div className="hidden md:flex flex-1 items-center justify-center">
              <div className="text-center text-dark-500">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-medium mb-2">Select a note</h3>
                <p className="text-sm">Choose a note from the list or create a new one</p>
              </div>
            </div>
          )}
        </div>

        {/* Chat Panel */}
        {chatPanelOpen && (
          <div className="w-96 border-l border-dark-800 flex-shrink-0">
            <ChatPanel />
          </div>
        )}
      </div>

      {/* Search Modal */}
      {searchOpen && <SearchModal />}
    </div>
  );
}
