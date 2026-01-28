import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { AIAnalysisResult } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

interface BatchResult extends AIAnalysisResult {
  original_url: string;
}

const TIMEOUT_MS = 25000;

export const analyzeBatch = async (urls: string[]): Promise<BatchResult[]> => {
  if (!apiKey) throw new Error("API Key 缺失");
  if (urls.length === 0) return [];

  const urlListString = urls.map(u => `- ${u}`).join('\n');

  const prompt = `
      任務：請分析以下網頁連結。
      清單：
      ${urlListString}

      指令：
      1. 針對每個網址，回傳標題、摘要（約 30 字）、標籤（2-3個，繁體中文）。
      2. 必須包含 "original_url" 欄位，其值必須與上方清單中提供的網址「完全一致」。
      3. 回傳格式必須是純 JSON Array。
      4. 如果網站無法訪問，請根據你的知識庫推測其內容。
      
      輸出範例：
      [
        {
          "original_url": "https://example.com/",
          "title": "範例網站",
          "summary": "這是一個提供範例內容的展示網頁。",
          "tags": ["範例", "工具"]
        }
      ]
    `;

  try {
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error("REQUEST_TIMEOUT")), TIMEOUT_MS)
    );

    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          ]
        },
      }),
      timeoutPromise
    ]);

    const text = response.text || "";
    const jsonMatch = text.match(/\[\s*\{.*\}\s*\]/s);
    const jsonStr = jsonMatch ? jsonMatch[0] : text;
    
    const data = JSON.parse(jsonStr) as BatchResult[];
    
    return data.map(item => ({
      ...item,
      // 確保標籤在存入 state 前就已經乾淨
      tags: Array.isArray(item.tags) ? item.tags.map(t => String(t).trim()).filter(Boolean) : ["未分類"]
    }));

  } catch (error: any) {
    console.error("[Gemini] Analysis failed:", error);
    if (error.message === "REQUEST_TIMEOUT") throw new Error("AI 服務超時");
    
    const isRateLimit = error.status === 429 || 
                       (error.message && (error.message.includes('429') || error.message.includes('quota')));
    
    if (isRateLimit) {
      throw new RateLimitError("API 額度已達上限或頻率過快，系統將自動重試。");
    }
    throw error;
  }
};