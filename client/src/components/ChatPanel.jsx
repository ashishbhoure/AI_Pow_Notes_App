import { useState, useRef, useEffect } from 'react';
import { Send, X, Sparkles, Bot, User, Loader2, RefreshCw, Lightbulb, BookOpen, PenTool } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import useUIStore from '../store/uiStore';
import useNoteStore from '../store/noteStore';
import { aiAPI } from '../services/api';
import toast from 'react-hot-toast';

const QUICK_ACTIONS = [
  { icon: BookOpen, label: 'Summarize notes', prompt: 'Summarize all my notes' },
  { icon: Lightbulb, label: 'Get suggestions', prompt: 'What should I study or revise based on my notes?' },
  { icon: PenTool, label: 'Revision notes', prompt: 'Create revision notes from my most important topics' },
  { icon: PenTool, label: 'Create a note', prompt: 'Create a new note about' },
];

export default function ChatPanel() {
  const { toggleChatPanel } = useUIStore();
  const { fetchNotes } = useNoteStore();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your AI notes assistant. Ask me anything about your notes — summaries, search, revision help, or even modify notes through chat.\n\nTry: *\"Summarize my backend notes\"* or *\"What did I write about React?\"*" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const sendMessage = async (text) => {
    const messageText = text || input.trim();
    if (!messageText || loading) return;

    const userMessage = { role: 'user', content: messageText };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }));

      const { data } = await aiAPI.chat({ message: messageText, history });

      const assistantMessage = {
        role: 'assistant',
        content: data.data.response,
        action: data.data.action
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (data.data.action) {
        fetchNotes();
        const act = data.data.action;
        if (act.type === 'created') {
          toast.success(`Created note: "${act.title}"`, { duration: 3000 });
        } else if (act.type === 'modified') {
          toast.success(`Modified note: "${act.title}"`, { duration: 3000 });
        } else if (act.type === 'deleted') {
          toast.success(`Deleted note: "${act.title}"`, { duration: 3000 });
        }
      }
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Failed to get response';
      setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${errMsg}`, isError: true }]);
    }

    setLoading(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const loadSuggestions = async () => {
    try {
      const { data } = await aiAPI.getSuggestions();
      setSuggestions(data.data);
    } catch {
      toast.error('Failed to load suggestions');
    }
  };

  const clearChat = () => {
    setMessages([
      { role: 'assistant', content: "Chat cleared. How can I help you with your notes?" }
    ]);
    setSuggestions(null);
  };

  return (
    <div className="h-full flex flex-col bg-dark-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-dark-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <h3 className="font-semibold text-sm">AI Assistant</h3>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={loadSuggestions} className="btn-ghost p-1.5" title="Get suggestions">
            <Lightbulb className="w-4 h-4" />
          </button>
          <button onClick={clearChat} className="btn-ghost p-1.5" title="Clear chat">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={toggleChatPanel} className="btn-ghost p-1.5" title="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Suggestions Bar */}
      {suggestions && suggestions.length > 0 && (
        <div className="px-3 py-2 border-b border-dark-800 bg-dark-850 space-y-1.5 max-h-40 overflow-y-auto">
          <span className="text-[10px] font-semibold text-dark-500 uppercase">Smart Suggestions</span>
          {suggestions.map((s, i) => (
            <div key={i} className="flex items-start gap-2 p-2 bg-dark-800/50 rounded-lg">
              <span className={`text-xs px-1.5 py-0.5 rounded ${
                s.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                s.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                'bg-green-500/20 text-green-400'
              }`}>{s.type}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-dark-200">{s.title}</p>
                <p className="text-[10px] text-dark-400 mt-0.5">{s.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2.5 animate-fade-in ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === 'user' ? 'bg-indigo-600' : 'bg-dark-700'
            }`}>
              {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-indigo-400" />}
            </div>

            <div className={`max-w-[85%] ${msg.role === 'user' ? 'text-right' : ''}`}>
              <div className={`inline-block px-3 py-2 rounded-xl text-sm ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                  : msg.isError
                    ? 'bg-red-500/10 border border-red-500/20 text-red-300 rounded-tl-sm'
                    : 'bg-dark-800 text-dark-200 rounded-tl-sm'
              }`}>
                {msg.role === 'assistant' ? (
                  <div className="markdown-body">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                )}
              </div>

              {msg.action && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-1 bg-green-500/10 border border-green-500/20 rounded-lg text-[10px] text-green-400">
                  <Sparkles className="w-3 h-3" />
                  {msg.action.type === 'created' ? `Created "${msg.action.title}"` : msg.action.type === 'deleted' ? `Deleted "${msg.action.title}"` : `Modified "${msg.action.title}"`}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5 animate-fade-in">
            <div className="w-7 h-7 rounded-full bg-dark-700 flex items-center justify-center flex-shrink-0">
              <Bot className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div className="px-3 py-2 bg-dark-800 rounded-xl rounded-tl-sm">
              <div className="flex items-center gap-2 text-sm text-dark-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Thinking...
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2 flex gap-1.5 flex-wrap">
          {QUICK_ACTIONS.map((action, i) => (
            <button
              key={i}
              onClick={() => sendMessage(action.prompt)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-dark-800 hover:bg-dark-700 rounded-lg text-xs text-dark-300 hover:text-dark-100 transition-colors"
            >
              <action.icon className="w-3 h-3 text-indigo-400" />
              {action.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t border-dark-800">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your notes..."
            className="flex-1 px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none max-h-24"
            rows={1}
            disabled={loading}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="btn-primary p-2 self-end"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
