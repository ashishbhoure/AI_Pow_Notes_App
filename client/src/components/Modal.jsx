import { useState, useEffect, useRef } from 'react';
import { X, AlertTriangle, Info, Trash2, Link, Image } from 'lucide-react';

export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', variant = 'danger' }) {
  if (!isOpen) return null;

  const variantStyles = {
    danger: { icon: Trash2, iconBg: 'bg-red-500/10', iconColor: 'text-red-400', btnClass: 'bg-red-600 hover:bg-red-700 text-white' },
    warning: { icon: AlertTriangle, iconBg: 'bg-yellow-500/10', iconColor: 'text-yellow-400', btnClass: 'bg-yellow-600 hover:bg-yellow-700 text-white' },
    info: { icon: Info, iconBg: 'bg-indigo-500/10', iconColor: 'text-indigo-400', btnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white' },
  };

  const style = variantStyles[variant] || variantStyles.danger;
  const IconComp = style.icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-dark-900 border border-dark-700 rounded-xl shadow-2xl w-full max-w-sm animate-slide-up">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className={`w-10 h-10 rounded-full ${style.iconBg} flex items-center justify-center flex-shrink-0`}>
              <IconComp className={`w-5 h-5 ${style.iconColor}`} />
            </div>
            <div className="flex-1">
              <h3 className="text-base font-semibold text-dark-100 mb-1">{title}</h3>
              <p className="text-sm text-dark-400">{message}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-dark-800">
          <button onClick={onClose} className="btn-secondary text-sm py-2 px-4">Cancel</button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 active:scale-95 ${style.btnClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PromptModal({ isOpen, onClose, onSubmit, title, message, placeholder, defaultValue = '', icon = 'link' }) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, defaultValue]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (value.trim()) {
      onSubmit(value.trim());
      onClose();
    }
  };

  const icons = {
    link: Link,
    image: Image,
    info: Info,
  };
  const IconComp = icons[icon] || Info;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-dark-900 border border-dark-700 rounded-xl shadow-2xl w-full max-w-md animate-slide-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
              <IconComp className="w-4 h-4 text-indigo-400" />
            </div>
            <h3 className="text-base font-semibold text-dark-100">{title}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-dark-800 rounded-lg text-dark-400 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-4">
            {message && <p className="text-sm text-dark-400 mb-3">{message}</p>}
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="input-field"
              placeholder={placeholder || 'Enter value...'}
            />
          </div>
          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-dark-800">
            <button type="button" onClick={onClose} className="btn-secondary text-sm py-2 px-4">Cancel</button>
            <button type="submit" disabled={!value.trim()} className="btn-primary text-sm py-2 px-4">
              Insert
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
