import React, { useState, useEffect, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Block, FileData } from './types';
import { BlockComponent } from './components/BlockComponent';
import { DraftModal } from './components/DraftModal';
import { draftContent, refineBlock, analyzeContentForSuggestions } from './services/geminiService';
import { PenTool, Sparkles, Loader, Command, Plus } from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [blocks, setBlocks] = useState<Block[]>([
    { id: uuidv4(), content: "Welcome to Muse. Start typing or ask AI to draft something for you...", type: 'paragraph' }
  ]);
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Use a ref for blocks to access current state in timeouts/async without dependency loops
  const blocksRef = useRef(blocks);
  useEffect(() => { blocksRef.current = blocks; }, [blocks]);

  // --- Handlers ---

  const handleContentChange = (id: string, newContent: string) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, content: newContent } : b));
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const currentIndex = blocks.findIndex(b => b.id === id);
      const newBlock: Block = { id: uuidv4(), content: '', type: 'paragraph' };
      
      const newBlocks = [...blocks];
      newBlocks.splice(currentIndex + 1, 0, newBlock);
      setBlocks(newBlocks);
      
      // Focus logic would go here (simplified for this demo by relying on user click or refined implementation)
      setTimeout(() => {
        const nextElement = document.querySelectorAll('textarea')[currentIndex + 1] as HTMLTextAreaElement;
        if(nextElement) nextElement.focus();
      }, 0);
    }
    if (e.key === 'Backspace' && blocks.length > 1) {
        const index = blocks.findIndex(b => b.id === id);
        if (blocks[index].content === '') {
            e.preventDefault();
            const newBlocks = blocks.filter(b => b.id !== id);
            setBlocks(newBlocks);
            setTimeout(() => {
                const prevElement = document.querySelectorAll('textarea')[Math.max(0, index - 1)] as HTMLTextAreaElement;
                if(prevElement) {
                    prevElement.focus();
                    // Move cursor to end
                    prevElement.setSelectionRange(prevElement.value.length, prevElement.value.length);
                }
            }, 0);
        }
    }
  };

  const addBlock = () => {
    setBlocks(prev => [...prev, { id: uuidv4(), content: '', type: 'paragraph' }]);
  };

  // --- AI Interactions ---

  const handleDraftSubmit = async (prompt: string, files: FileData[]) => {
    // Clear current blocks or append? Let's overwrite for "Draft" mode, or append if blocks exist. 
    // For this UX, let's treat it as a new section if blocks exist, or fresh if empty.
    const isFresh = blocks.length <= 1 && blocks[0].content.length < 50;
    
    // Add a placeholder block
    const loadingId = uuidv4();
    setBlocks(prev => isFresh ? [{ id: loadingId, content: 'Writing your draft...', type: 'paragraph', isGenerating: true }] : [...prev, { id: loadingId, content: 'Writing...', type: 'paragraph', isGenerating: true }]);

    try {
      const generatedText = await draftContent(prompt, files);
      const newParagraphs = generatedText.split('\n\n').filter(p => p.trim()).map(p => ({
        id: uuidv4(),
        content: p.trim(),
        type: 'paragraph' as const
      }));

      setBlocks(prev => {
        const withoutLoading = prev.filter(b => b.id !== loadingId);
        return [...withoutLoading, ...newParagraphs];
      });
    } catch (e) {
      setBlocks(prev => prev.map(b => b.id === loadingId ? { ...b, content: 'Error generating content. Please try again.', isGenerating: false } : b));
    }
  };

  const handleRefineBlock = async (id: string, instruction: string) => {
    const block = blocks.find(b => b.id === id);
    if (!block) return;

    // Set loading state
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, isGenerating: true } : b));

    // Get context (surrounding blocks)
    const index = blocks.findIndex(b => b.id === id);
    const context = blocks.slice(Math.max(0, index - 2), Math.min(blocks.length, index + 3)).map(b => b.content).join('\n');

    try {
      const refinedText = await refineBlock(block.content, instruction, context);
      setBlocks(prev => prev.map(b => b.id === id ? { ...b, content: refinedText, isGenerating: false, suggestion: undefined } : b));
    } catch (e) {
      setBlocks(prev => prev.map(b => b.id === id ? { ...b, isGenerating: false } : b));
    }
  };

  const handleAcceptSuggestion = (id: string) => {
    setBlocks(prev => prev.map(b => {
      if (b.id === id && b.suggestion) {
        return { ...b, content: b.suggestion.text, suggestion: undefined };
      }
      return b;
    }));
  };

  const handleRejectSuggestion = (id: string) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, suggestion: undefined } : b));
  };

  // --- Proactive AI (Debounced) ---
  
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      // Don't analyze if already analyzing or typing recently (this is a simple debounce simulation)
      if (isAnalyzing) return;
      
      const textLength = blocksRef.current.reduce((acc, b) => acc + b.content.length, 0);
      if (textLength < 100) return; // Don't annoy on empty docs

      setIsAnalyzing(true);
      const suggestions = await analyzeContentForSuggestions(blocksRef.current);
      
      if (suggestions.length > 0) {
        setBlocks(prev => prev.map(b => {
            const suggestionMatch = suggestions.find(s => s.blockId === b.id);
            // Only add suggestion if one doesn't exist to avoid overwrite flicker
            if (suggestionMatch && !b.suggestion) {
                return { ...b, suggestion: suggestionMatch.suggestion };
            }
            return b;
        }));
      }
      setIsAnalyzing(false);
    }, 10000); // Check every 10 seconds of inactivity roughly (in a real app, use a real debounce on typing)

    return () => clearTimeout(timeoutId);
  }, [blocks]); // Re-schedule on block change

  return (
    <div className="min-h-screen bg-paper font-sans text-ink flex flex-col items-center">
      
      {/* Header / Toolbar */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-gray-100 z-40 flex items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white">
            <PenTool size={16} />
          </div>
          <span className="font-semibold text-lg tracking-tight">Muse</span>
        </div>

        <div className="flex items-center gap-4">
          {isAnalyzing && (
            <div className="flex items-center gap-2 text-xs font-medium text-magic bg-magic/5 px-3 py-1 rounded-full">
              <Sparkles size={12} className="animate-spin-slow" />
              AI Partner Active
            </div>
          )}
          <button 
            onClick={() => setIsDraftModalOpen(true)}
            className="flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition-all shadow-sm"
          >
            <Sparkles size={16} />
            Draft with AI
          </button>
        </div>
      </header>

      {/* Main Editor Surface */}
      <main className="w-full max-w-4xl pt-32 pb-32 px-6 lg:px-12">
        {blocks.map((block) => (
          <BlockComponent
            key={block.id}
            block={block}
            onChange={handleContentChange}
            onRefine={handleRefineBlock}
            onAcceptSuggestion={handleAcceptSuggestion}
            onRejectSuggestion={handleRejectSuggestion}
            onFocus={() => {}} // Could track active block for context
            onKeyDown={handleKeyDown}
          />
        ))}

        {/* Empty State / Add Area */}
        <div 
            className="group mt-4 opacity-0 hover:opacity-100 transition-opacity cursor-pointer flex justify-center"
            onClick={addBlock}
        >
            <div className="flex items-center gap-2 text-gray-400 text-sm">
                <Plus size={16} />
                <span>Click to add paragraph</span>
            </div>
        </div>
      </main>

      <DraftModal 
        isOpen={isDraftModalOpen}
        onClose={() => setIsDraftModalOpen(false)}
        onSubmit={handleDraftSubmit}
      />
      
    </div>
  );
};

export default App;