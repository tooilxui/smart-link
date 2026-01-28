import React, { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';

interface AddUrlFormProps {
  onAddUrls: (urls: string[]) => void;
  isProcessing: boolean;
  queueLength: number;
}

export const AddUrlForm: React.FC<AddUrlFormProps> = ({ onAddUrls, isProcessing, queueLength }) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Process input line by line to handle lists correctly
    const rawUrls = input.split('\n').flatMap(line => {
      // Strategy 1: Look for standard URLs (http/https) and extract them directly.
      const httpMatches = line.match(/(https?:\/\/[^\s,]+)/g);
      if (httpMatches && httpMatches.length > 0) {
        return httpMatches;
      }
      
      // Strategy 2: Clean common list numbering patterns
      const cleaned = line
        .replace(/^\s*[\d\*\-\•]+[\.\)\-]?\s+/, '') 
        .trim();
        
      return cleaned.split(/[, ]+/);
    }).map(u => u.trim()).filter(Boolean);
    
    // Simple validation
    const validUrls = rawUrls.filter(u => {
      try {
        new URL(u.startsWith('http') ? u : `https://${u}`);
        return true;
      } catch {
        return false;
      }
    });

    if (validUrls.length > 0) {
      onAddUrls(validUrls);
      setInput('');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
      <h2 className="text-lg font-semibold text-slate-800 mb-2">匯入網址</h2>
      <p className="text-slate-500 text-sm mb-4">
        在此貼上網址列表。我們將自動分析內容、加上標籤並整理您的收藏。
      </p>
      
      <form onSubmit={handleSubmit} className="relative">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'例如：\n1. https://google.com\n2. ai.google.dev'}
          className="w-full h-32 p-4 rounded-xl border border-slate-300 bg-white text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none transition-all resize-none font-mono text-sm"
        />
        
        <div className="absolute bottom-4 right-4 flex items-center gap-3">
           {isProcessing && (
            <div className="flex items-center gap-2 text-indigo-600 text-sm font-medium bg-indigo-50 px-3 py-1.5 rounded-lg animate-pulse">
              <Loader2 size={16} className="animate-spin" />
              處理中 ({queueLength}) ...
            </div>
          )}
          
          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className={`
              flex items-center gap-2 px-5 py-2 rounded-lg font-medium text-white transition-all shadow-md
              ${!input.trim() || isProcessing 
                ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200 hover:-translate-y-0.5'
              }
            `}
          >
            <Plus size={18} />
            開始分析
          </button>
        </div>
      </form>
    </div>
  );
};