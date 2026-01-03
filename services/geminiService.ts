import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Block, AISuggestion, FileData } from '../types';

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to clean Markdown code blocks if returned
const cleanText = (text: string) => {
  return text.replace(/^```(json|markdown|html)?\n/i, '').replace(/\n```$/, '');
};

/**
 * Drafts new content based on a prompt and optional files.
 */
export const draftContent = async (prompt: string, files: FileData[] = []): Promise<string> => {
  const ai = getAI();
  
  const parts: any[] = [];
  
  // Add files
  files.forEach(file => {
    parts.push({
      inlineData: {
        mimeType: file.mimeType,
        data: file.data
      }
    });
  });

  // Add prompt
  parts.push({
    text: `You are an expert writing partner. Write a high-quality draft based on the following request. 
    Use clear, engaging language. 
    Return the content as plain text with paragraphs separated by double newlines. 
    Do not use markdown formatting like bold or headers unless explicitly asked, but prefer plain text structure.
    
    Request: ${prompt}`
  });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Stronger model for drafting
      contents: { parts },
    });
    return cleanText(response.text || '');
  } catch (error) {
    console.error("Drafting error:", error);
    throw error;
  }
};

/**
 * Refines a specific block of text based on user instruction.
 */
export const refineBlock = async (originalText: string, instruction: string, context: string): Promise<string> => {
  const ai = getAI();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', // Fast model for iteration
      contents: `
      You are an expert editor. 
      Context of the document: "${context.slice(0, 1000)}..."
      
      Original Paragraph: "${originalText}"
      
      User Instruction: "${instruction}"
      
      Rewrite the paragraph to follow the instruction. Maintain the voice and tone of the document.
      Return ONLY the rewritten paragraph text. Do not add quotes or explanations.
      `,
    });
    return cleanText(response.text || '');
  } catch (error) {
    console.error("Refining error:", error);
    throw error;
  }
};

/**
 * Proactively analyzes text to offer suggestions.
 */
export const analyzeContentForSuggestions = async (blocks: Block[]): Promise<{ blockId: string, suggestion: AISuggestion }[]> => {
  const ai = getAI();
  
  // Convert blocks to a simple text representation with IDs
  const documentText = blocks.map(b => `[ID: ${b.id}] ${b.content}`).join('\n\n');

  if (documentText.length < 50) return []; // Too short to analyze

  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        blockId: { type: Type.STRING },
        suggestionType: { type: Type.STRING, enum: ['improvement', 'correction', 'continuation'] },
        suggestedText: { type: Type.STRING },
        rationale: { type: Type.STRING },
      },
      required: ['blockId', 'suggestionType', 'suggestedText', 'rationale']
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
      You are a proactive writing coach. Analyze this document.
      Identify 1-2 paragraphs that could be significantly improved (clarity, flow, punchiness).
      Do not suggest changes if the text is already good. Be selective.
      
      Document:
      ${documentText}
      `,
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        systemInstruction: "You are a helpful, non-intrusive writing assistant."
      }
    });

    const rawJSON = response.text || '[]';
    const parsed = JSON.parse(rawJSON);

    // Map response to our internal type
    return parsed.map((item: any) => ({
      blockId: item.blockId,
      suggestion: {
        type: item.suggestionType,
        text: item.suggestedText,
        rationale: item.rationale
      }
    }));

  } catch (error) {
    console.error("Analysis error:", error);
    return [];
  }
};