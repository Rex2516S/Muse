import React, { useState, useRef, useEffect } from 'react';
import { Block, AISuggestion } from '../types';
import { Sparkles, RefreshCw, Check, X, MessageSquarePlus } from 'lucide-react';
import autosize from 'autosize';

interface BlockComponentProps {
  block: Block;
  onChange: (id: string, newContent: string) => void;
  onRefine: (id: string, instruction: string) => void;
  onAcceptSuggestion: (id: string) => void;
  onRejectSuggestion: (id: string) => void;
  onFocus: (id: string) => void;
  onKeyDown: (e: React.KeyboardEvent, id: string) => void;
}

export const BlockComponent: React.FC<BlockComponentProps> = ({
  block,
  onChange,
  onRefine,
  onAcceptSuggestion,
  onRejectSuggestion,
  onFocus,
  onKeyDown
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showRefineInput, setShowRefineInput] = useState(false);
  const [refinePrompt, setRefinePrompt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      autosize(textareaRef.current);
    }
  }, [block.content]);

  const handleRefineSubmit = () => {
    if (refinePrompt.trim()) {
      onRefine(block.id, refinePrompt);
      setShowRefineInput(false);
      setRefinePrompt('');
    }
  };

  return (
    <div 
      className="group relative mb-4 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* AI Controls - Floating Left */}
      <div className={`absolute -left-12 top-1 flex flex-col gap-2 transition-opacity duration-200 ${isHovered || showRefineInput || block.suggestion ? 'opacity-100' : 'opacity-0'}`}>
        {/* Refine Button */}
        <button
          onClick={() => setShowRefineInput(!showRefineInput)}
          className="p-2 bg-white rounded-full shadow-sm border border-gray-100 text-gray-400 hover:text-magic hover:border-magic/30 transition-colors"
          title="Refine with AI"
        >
          <Sparkles size={16} />
        </button>
        
        {/* Suggestion Indicator */}
        {block.suggestion && (
          <div className="p-2 bg-magic/10 rounded-full text-magic animate-pulse" title="AI Suggestion Available">
             <MessageSquarePlus size={16} />
          </div>
        )}
      </div>

      <div className="relative max-w-3xl mx-auto">
        {/* Main Editor Area */}
        <textarea
          ref={textareaRef}
          value={block.content}
          onChange={(e) => onChange(block.id, e.target.value)}
          onKeyDown={(e) => onKeyDown(e, block.id)}
          onFocus={() => onFocus(block.id)}
          placeholder="Type something..."
          className={`w-full resize-none bg-transparent outline-none border-none p-0 text-xl text-ink leading-relaxed font-serif placeholder:text-gray-300 ${block.isGenerating ? 'animate-pulse text-gray-400' : ''}`}
          rows={1}
        />

        {/* Inline Refine Box */}
        {showRefineInput && (
          <div className="absolute z-20 top-full left-0 w-full mt-2 bg-white rounded-xl shadow-xl border border-gray-100 p-3 flex gap-2 items-center animate-in fade-in slide-in-from-top-2">
            <Sparkles size={16} className="text-magic shrink-0" />
            <input 
              type="text"
              autoFocus
              value={refinePrompt}
              onChange={(e) => setRefinePrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRefineSubmit()}
              placeholder="How should AI change this? (e.g., 'Make it punchier', 'Fix grammar')"
              className="flex-1 bg-transparent text-sm outline-none text-gray-700 placeholder:text-gray-400 font-sans"
            />
            <button 
              onClick={handleRefineSubmit}
              className="bg-magic text-white px-3 py-1 rounded-md text-xs font-medium hover:bg-violet-600"
            >
              Go
            </button>
          </div>
        )}

        {/* Proactive Suggestion Box */}
        {block.suggestion && !showRefineInput && (
          <div className="mt-3 bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-100 rounded-lg p-4 font-sans text-sm relative">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 text-magic font-medium uppercase text-xs tracking-wide">
                  <Sparkles size={12} />
                  AI Suggestion: {block.suggestion.type}
                </div>
                <p className="text-gray-600 mb-2 italic">"{block.suggestion.rationale}"</p>
                <div className="bg-white/60 p-2 rounded border border-violet-100 text-gray-800">
                  {block.suggestion.text}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => onAcceptSuggestion(block.id)}
                  className="p-1.5 bg-white border border-green-200 text-green-600 rounded-md hover:bg-green-50 transition-colors"
                  title="Accept"
                >
                  <Check size={16} />
                </button>
                <button 
                  onClick={() => onRejectSuggestion(block.id)}
                  className="p-1.5 bg-white border border-red-200 text-red-600 rounded-md hover:bg-red-50 transition-colors"
                  title="Dismiss"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};