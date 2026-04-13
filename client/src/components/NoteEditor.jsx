import { useEffect, useState, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import ImageExt from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import {
  ArrowLeft, Bold, Italic, UnderlineIcon, Strikethrough, Code, List, ListOrdered,
  Quote, Heading1, Heading2, Heading3, Image, Link as LinkIcon, Highlighter,
  Minus, MoreHorizontal, Tag, FolderOpen, Save, Trash2, FileCode
} from 'lucide-react';

const lowlight = createLowlight(common);
import { ConfirmModal, PromptModal } from './Modal';
import useNoteStore from '../store/noteStore';
import toast from 'react-hot-toast';

function EditorToolbar({ editor, onLinkClick, onImageClick }) {
  if (!editor) return null;

  const tools = [
    { icon: Bold, action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold'), title: 'Bold' },
    { icon: Italic, action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic'), title: 'Italic' },
    { icon: UnderlineIcon, action: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive('underline'), title: 'Underline' },
    { icon: Strikethrough, action: () => editor.chain().focus().toggleStrike().run(), active: editor.isActive('strike'), title: 'Strikethrough' },
    { icon: Code, action: () => editor.chain().focus().toggleCode().run(), active: editor.isActive('code'), title: 'Code' },
    { icon: Highlighter, action: () => editor.chain().focus().toggleHighlight().run(), active: editor.isActive('highlight'), title: 'Highlight' },
    'divider',
    { icon: Heading1, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }), title: 'Heading 1' },
    { icon: Heading2, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }), title: 'Heading 2' },
    { icon: Heading3, action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }), title: 'Heading 3' },
    'divider',
    { icon: List, action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList'), title: 'Bullet List' },
    { icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList'), title: 'Ordered List' },
    { icon: Quote, action: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote'), title: 'Blockquote' },
    { icon: FileCode, action: () => editor.chain().focus().toggleCodeBlock().run(), active: editor.isActive('codeBlock'), title: 'Code Block' },
    { icon: Minus, action: () => editor.chain().focus().setHorizontalRule().run(), title: 'Divider' },
    'divider',
    { icon: LinkIcon, action: onLinkClick, active: editor.isActive('link'), title: 'Insert Link' },
    { icon: Image, action: onImageClick, title: 'Insert Image' },
  ];

  return (
    <div className="flex items-center gap-0.5 p-2 border-b border-dark-800 flex-wrap">
      {tools.map((tool, i) =>
        tool === 'divider' ? (
          <div key={i} className="w-px h-5 bg-dark-700 mx-1" />
        ) : (
          <button
            key={i}
            onClick={tool.action}
            title={tool.title}
            className={`p-1.5 rounded hover:bg-dark-700 transition-colors ${tool.active ? 'bg-dark-700 text-indigo-400' : 'text-dark-400'}`}
          >
            <tool.icon className="w-4 h-4" />
          </button>
        )
      )}
    </div>
  );
}

export default function NoteEditor() {
  const { activeNote, updateNote, deleteNote, setActiveNote, sections } = useNoteStore();
  const [title, setTitle] = useState('');
  const [section, setSection] = useState('');
  const [subsection, setSubsection] = useState('');
  const [tags, setTags] = useState('');
  const [showMeta, setShowMeta] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false, // Disable default code block
      }),
      CodeBlockLowlight.configure({
        lowlight,
        defaultLanguage: 'javascript',
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false }),
      ImageExt,
      Placeholder.configure({ placeholder: 'Start writing your note...' }),
    ],
    content: activeNote?.content || '',
    editorProps: {
      attributes: {
        class: 'tiptap focus:outline-none min-h-[400px] px-6 py-4'
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;

        for (const item of items) {
          if (item.type.startsWith('image/')) {
            event.preventDefault();
            const file = item.getAsFile();
            if (!file) return false;

            const reader = new FileReader();
            reader.onload = (e) => {
              const src = e.target?.result;
              if (src && editor) {
                editor.chain().focus().setImage({ src }).run();
              }
            };
            reader.readAsDataURL(file);
            return true;
          }
        }
        return false;
      },
      handleDrop: (view, event) => {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;

        for (const file of files) {
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            const reader = new FileReader();
            reader.onload = (e) => {
              const src = e.target?.result;
              if (src && editor) {
                editor.chain().focus().setImage({ src }).run();
              }
            };
            reader.readAsDataURL(file);
            return true;
          }
        }
        return false;
      }
    }
  });

  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title || '');
      setSection(activeNote.section || '');
      setSubsection(activeNote.subsection || '');
      setTags(activeNote.tags?.join(', ') || '');
      if (editor && activeNote.content !== editor.getHTML()) {
        editor.commands.setContent(activeNote.content || '');
      }
    }
  }, [activeNote?._id]);

  const saveNote = useCallback(async () => {
    if (!activeNote) return;
    setSaving(true);
    try {
      const tagArray = tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
      await updateNote(activeNote._id, {
        title,
        content: editor?.getHTML() || '',
        section,
        subsection,
        tags: tagArray
      });
      toast.success('Saved', { duration: 1500 });
    } catch {
      toast.error('Failed to save');
    }
    setSaving(false);
  }, [activeNote, title, section, subsection, tags, editor]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveNote();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [saveNote]);

  const handleDelete = async () => {
    if (!activeNote) return;
    try {
      await deleteNote(activeNote._id);
      toast.success('Note deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleLinkInsert = (url) => {
    if (editor && url) editor.chain().focus().setLink({ href: url }).run();
  };

  const handleImageInsert = (url) => {
    if (editor && url) editor.chain().focus().setImage({ src: url }).run();
  };

  const currentSection = sections.find(s => s.name === section);

  // Recursively flatten subsections with indentation
  const flattenSubsections = (subs, depth = 0) => {
    const result = [];
    subs?.forEach(sub => {
      result.push({ ...sub, depth });
      if (sub.children?.length > 0) {
        result.push(...flattenSubsections(sub.children, depth + 1));
      }
    });
    return result;
  };

  const allSubsections = flattenSubsections(currentSection?.subsections || []);

  if (!activeNote) return null;

  return (
    <div className="h-full flex flex-col bg-dark-950">
      {/* Modals */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete note"
        message={`Are you sure you want to delete "${activeNote.title}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
      <PromptModal
        isOpen={showLinkModal}
        onClose={() => setShowLinkModal(false)}
        onSubmit={handleLinkInsert}
        title="Insert Link"
        message="Enter the URL you want to link to"
        placeholder="https://example.com"
        icon="link"
      />
      <PromptModal
        isOpen={showImageModal}
        onClose={() => setShowImageModal(false)}
        onSubmit={handleImageInsert}
        title="Insert Image"
        message="Enter the image URL, or paste an image directly into the editor"
        placeholder="https://example.com/image.png"
        icon="image"
      />

      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-dark-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveNote(null)}
            className="md:hidden btn-ghost p-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {section && section !== 'Uncategorized' && (
            <span className="text-xs px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-full flex items-center gap-1">
              <FolderOpen className="w-3 h-3" />
              {section}{subsection ? ` / ${subsection}` : ''}
            </span>
          )}

          {activeNote.aiClassified && (
            <span className="text-xs px-2 py-0.5 bg-purple-500/10 text-purple-400 rounded-full">
              AI Classified
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button onClick={() => setShowMeta(!showMeta)} className="btn-ghost p-1.5" title="Edit metadata">
            <MoreHorizontal className="w-4 h-4" />
          </button>
          <button onClick={saveNote} disabled={saving} className="btn-primary text-xs py-1 px-3 flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button onClick={() => setShowDeleteConfirm(true)} className="btn-ghost p-1.5 text-red-400 hover:text-red-300">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metadata Panel */}
      {showMeta && (
        <div className="px-6 py-3 border-b border-dark-800 bg-dark-900/50 animate-slide-up space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Section</label>
              <select
                value={section}
                onChange={(e) => { setSection(e.target.value); setSubsection(''); }}
                className="input-field text-sm py-1.5"
              >
                <option value="Uncategorized">Uncategorized</option>
                {sections.map(s => (
                  <option key={s._id} value={s.name}>{s.icon} {s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Subsection</label>
              <select
                value={subsection}
                onChange={(e) => setSubsection(e.target.value)}
                className="input-field text-sm py-1.5"
              >
                <option value="">None</option>
                {allSubsections.map(sub => (
                  <option key={sub._id} value={sub.name}>
                    {'  '.repeat(sub.depth)}{sub.icon} {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-dark-400 mb-1 flex items-center gap-1">
              <Tag className="w-3 h-3" /> Tags (comma-separated)
            </label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="input-field text-sm py-1.5"
              placeholder="react, hooks, frontend"
            />
          </div>
        </div>
      )}

      {/* Title */}
      <div className="px-6 pt-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full text-2xl font-bold bg-transparent border-none outline-none text-dark-50 placeholder-dark-600"
          placeholder="Note title..."
        />
      </div>

      {/* Toolbar */}
      <EditorToolbar
        editor={editor}
        onLinkClick={() => setShowLinkModal(true)}
        onImageClick={() => setShowImageModal(true)}
      />

      {/* Editor */}
      <div className="flex-1 overflow-y-auto">
        <EditorContent editor={editor} />
      </div>

      {/* Footer */}
      <div className="px-6 py-2 border-t border-dark-800 flex items-center justify-between text-xs text-dark-500">
        <span>Ctrl+S to save · Paste images directly</span>
        <span>Last updated: {new Date(activeNote.updatedAt).toLocaleString()}</span>
      </div>
    </div>
  );
}
