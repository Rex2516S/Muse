import React, { useState, useRef } from 'react';
import { FileData } from '../types';
import { X, Paperclip, Sparkles, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';

interface DraftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (prompt: string, files: FileData[]) => Promise<void>;
}

export const DraftModal: React.FC<DraftModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [prompt, setPrompt] = useState('');
  const [files, setFiles] = useState<FileData[]>([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = (reader.result as string).split(',')[1];
          setFiles(prev => [...prev, { mimeType: file.type, data: base64String }]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    await onSubmit(prompt, files);
    setLoading(false);
    onClose();
    setPrompt('');
    setFiles([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <Sparkles className="text-magic" size={20} />
              Draft with Muse
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Provide a prompt and optional files to generate a new draft.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="What would you like to write about today? Be specific..."
            className="w-full h-48 p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-magic/20 outline-none resize-none text-gray-700 placeholder:text-gray-400 text-lg"
            autoFocus
          />

          {files.length > 0 && (
            <div className="flex gap-2 mt-4 flex-wrap">
              {files.map((file, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600">
                  {file.mimeType.startsWith('image') ? <ImageIcon size={14}/> : <FileText size={14}/>}
                  File {idx + 1}
                  <button onClick={() => setFiles(files.filter((_, i) => i !== idx))} className="hover:text-red-500">
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-between items-center">
          <div>
            <input 
              type="file" 
              multiple 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileChange}
              accept="image/*,application/pdf,text/plain"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-magic transition-colors px-3 py-2 rounded-lg hover:bg-white"
            >
              <Paperclip size={18} />
              Attach context
            </button>
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading || !prompt.trim()}
            className="bg-black hover:bg-gray-800 text-white px-6 py-2.5 rounded-xl font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-black/5"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            Generate Draft
          </button>
        </div>
      </div>
    </div>
  );
};