import React, { useState } from 'react';
import { Sheet, Save, CheckCircle, AlertCircle, X } from 'lucide-react';

interface CloudSettingsProps {
  currentUrl: string;
  onSave: (url: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const CloudSettings: React.FC<CloudSettingsProps> = ({ currentUrl, onSave, isOpen, onClose }) => {
  const [inputUrl, setInputUrl] = useState(currentUrl);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = () => {
    const url = inputUrl.trim();
    if (url && !url.startsWith('https://script.google.com')) {
      setError("請輸入有效的 Google Apps Script 網址");
      return;
    }
    onSave(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-green-600 px-6 py-4 flex justify-between items-center">
          <h3 className="text-white font-bold flex items-center gap-2">
            <Sheet size={20} /> Google Sheets 同步設定
          </h3>
          <button onClick={onClose} className="text-green-100 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-sm text-slate-600 mb-4">
            連接 Google 試算表以啟用即時雲端備份與斷點續傳。
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Web App URL (Apps Script)
              </label>
              <input 
                type="text"
                value={inputUrl}
                onChange={(e) => {
                  setInputUrl(e.target.value);
                  setError(null);
                }}
                placeholder="https://script.google.com/macros/s/..."
                className="w-full text-sm border border-slate-300 bg-white text-slate-900 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
              />
              {error && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10} /> {error}</p>}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-500 space-y-1">
              <p>1. 在 Google Sheet 中建立 Apps Script。</p>
              <p>2. 部署為 Web App (設定 Access 為 Anyone)。</p>
              <p>3. 將產生的網址貼上至此。</p>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg text-sm font-medium transition-colors"
            >
              取消
            </button>
            <button 
              onClick={handleSave}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm transition-all"
            >
              <Save size={16} /> 連接並同步
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};