
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { Task, Priority, Language } from "../types";
import { withTimeout, UPLINK_TIMEOUT_MS } from "./storageService";

const setBackgroundFunction: FunctionDeclaration = {
  name: 'setBackground',
  parameters: {
    type: Type.OBJECT,
    description: 'Change the current live wallpaper or background of the command center.',
    properties: {
      wallpaperName: {
        type: Type.STRING,
        description: 'The name or description of the wallpaper to switch to (e.g., "Nebula", "Cyber City", "Default Starfield").',
      }
    },
    required: ['wallpaperName'],
  },
};

const generateImageFunction: FunctionDeclaration = {
  name: 'generateImage',
  parameters: {
    type: Type.OBJECT,
    description: 'Synthesize a new visual theme or background based on a descriptive prompt.',
    properties: {
      prompt: {
        type: Type.STRING,
        description: 'A detailed description of the space-themed visual to generate (e.g., "A purple gas nebula with distant stars", "A high-tech sci-fi bridge overlooking a ringed planet").',
      },
      name: {
        type: Type.STRING,
        description: 'A short, cool name for this new visual archive.',
      }
    },
    required: ['prompt', 'name'],
  },
};

export const organizeWeeklySchedule = (tasks: Partial<Task>[]): Partial<Task>[] => {
  if (!tasks || tasks.length === 0) return [];
  const uniqueDays = new Set(tasks.filter(t => t.date).map(t => t.date));
  const isWeekly = uniqueDays.size >= 5;
  if (!isWeekly) return tasks;

  return [...tasks].sort((a, b) => {
    const dateA = a.date || '9999-12-31';
    const dateB = b.date || '9999-12-31';
    if (dateA !== dateB) return dateA.localeCompare(dateB);
    const timeA = a.time || '23:59';
    const timeB = b.time || '23:59';
    return timeA.localeCompare(timeB);
  });
};

export const parseTasksFromText = async (text: string, referenceDate?: string): Promise<Partial<Task>[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const stationDate = referenceDate || new Date().toISOString().split('T')[0];

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze the following notes and convert them into a structured task list. 
    CURRENT STATION DATE: ${stationDate}. 
    Notes: ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            time: { type: Type.STRING, description: "HH:mm format" },
            date: { type: Type.STRING, description: "YYYY-MM-DD format" },
            priority: { type: Type.STRING, enum: ["Low", "Medium", "High"] }
          },
          required: ["title", "priority", "date"]
        }
      }
    }
  });

  try {
    const parsed = JSON.parse(response.text || "[]");
    return organizeWeeklySchedule(parsed);
  } catch (e) {
    console.error("Failed to parse AI response:", e);
    return [];
  }
};

export const chatWithNova = async (
  history: { role: string; parts: { text: string }[] }[], 
  message: string,
  availableWallpapers: string[],
  language: Language = 'en'
) => {
  const langContext = {
    en: "Respond in professional English. Be authoritative and space-themed.",
    hi: "शुद्ध हिंदी में उत्तर दें। अत्यंत औपचारिक और गरिमामयी भाषा का प्रयोग करें।",
    hinglish: "Respond in Hinglish (a mix of Hindi and English). Keep it urban, cool, and professional like a modern space commander."
  };

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: history.concat([{ role: 'user', parts: [{ text: message }] }]),
    config: {
      systemInstruction: `You are 'Nova Core'. AVAILABLE BACKGROUNDS: [${availableWallpapers.join(', ')}]. 
      LANGUAGE CONTEXT: ${langContext[language]}.`,
      tools: [{ functionDeclarations: [setBackgroundFunction, generateImageFunction] }]
    }
  });

  return response;
};

export const generateAetherVisual = async (prompt: string): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const generateTask = async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { 
        parts: [{ text: `A cinematic, ultra-high-definition space-themed visual. Theme: ${prompt}` }] 
      }
    });
    const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (part?.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
    return null;
  };

  try {
    // Apply 15s timeout to visual synthesis as well
    return await withTimeout(generateTask(), UPLINK_TIMEOUT_MS, "Visual Synthesis Timed Out.");
  } catch (error) {
    console.error("Visual synthesis failed:", error);
    return null;
  }
};
