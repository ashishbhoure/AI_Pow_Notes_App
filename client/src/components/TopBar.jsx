import { PanelLeftClose, PanelLeftOpen, Search, MessageSquare, Plus, LogOut, Brain, Sparkles } from 'lucide-react';
import useUIStore from '../store/uiStore';
import useAuthStore from '../store/authStore';
import useNoteStore from '../store/noteStore';
import toast from 'react-hot-toast';

export default function TopBar() {
  const { sidebarOpen, toggleSidebar, toggleChatPanel, toggleSearch, chatPanelOpen } = useUIStore();
  const { user, logout } = useAuthStore();
  const { createNote, setActiveNote, fetchNotes } = useNoteStore();

  const handleNewNote = async () => {
    try {
      const note = await createNote({ title: 'Untitled Note', content: '' });
      setActiveNote(note);
      toast.success('Note created');
    } catch {
      toast.error('Failed to create note');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
  };

  return (
    <div className="h-12 bg-dark-900/80 backdrop-blur-sm border-b border-dark-800 flex items-center justify-between px-3 flex-shrink-0">
      <div className="flex items-center gap-2">
        <button onClick={toggleSidebar} className="btn-ghost p-2" title="Toggle sidebar">
          {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
        </button>

        <div className="flex items-center gap-2 ml-1">
          <Brain className="w-5 h-5 text-indigo-500" />
          <span className="font-semibold text-sm hidden sm:block">AI Smart Notes</span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button onClick={toggleSearch} className="btn-ghost p-2 flex items-center gap-2" title="Search (Ctrl+K)">
          <Search className="w-4 h-4" />
          <span className="hidden md:block text-xs text-dark-500">Ctrl+K</span>
        </button>

        <button onClick={handleNewNote} className="btn-ghost p-2 flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300" title="New note">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:block text-xs font-medium">New Note</span>
        </button>

        <button
          onClick={toggleChatPanel}
          className={`btn-ghost p-2 flex items-center gap-1.5 ${chatPanelOpen ? 'text-indigo-400 bg-indigo-500/10' : ''}`}
          title="AI Chat"
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:block text-xs font-medium">AI Chat</span>
        </button>

        <div className="w-px h-6 bg-dark-700 mx-1" />

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <button onClick={handleLogout} className="btn-ghost p-2" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
