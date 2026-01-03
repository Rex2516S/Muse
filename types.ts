export interface Block {
  id: string;
  content: string;
  type: 'paragraph' | 'heading';
  suggestion?: AISuggestion; // Proactive suggestion
  isGenerating?: boolean;
}

export interface AISuggestion {
  type: 'improvement' | 'correction' | 'continuation';
  text: string;
  rationale: string;
}

export interface DraftRequest {
  prompt: string;
  files: FileData[];
}

export interface FileData {
  mimeType: string;
  data: string; // Base64
}

export enum AppMode {
  WRITING = 'WRITING',
  DRAFTING = 'DRAFTING',
}