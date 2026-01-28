import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { LinkItem, ProcessingItem, ViewMode } from './types';
import { analyzeBatch, RateLimitError } from './services/gemini';
import { syncToCloud, CloudLoadResult } from './services/cloud';
import { LinkCard } from './components/LinkCard';
import { AddUrlForm } from './components/AddUrlForm';
import { FilterBar } from './components/FilterBar';
import { CloudSettings } from './components/CloudSettings';
import { Layers, AlertTriangle, Sheet, RefreshCw, X, Clock, Loader2 } from 'lucide-react';

const STORAGE_KEY = 'smartlink-manager-data-v3';
const QUEUE_STORAGE_KEY = 'smartlink-manager-queue-v3';
const SHEET_URL_KEY = 'smartlink-sheet-url-v3';

const isTagMatch = (tag1: string, tag2: string): boolean => {
  return tag1.toLowerCase().trim() === tag2.toLowerCase().trim();
};

const normalizeUrl = (url: string): string => {
  try {
    let clean = url.trim().toLowerCase();
    if (!clean.startsWith('http')) clean = 'https://' + clean;
    const u = new URL(clean);
    return (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
  } catch {
    return url.trim().toLowerCase().replace(/\/$/, '');
  }
};

const App: React.FC = () => {
  const [sheetUrl, setSheetUrl] = useState<string>(() => localStorage.getItem(SHEET_URL_KEY) || '');
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const sanitizeItem = useCallback((l: any): LinkItem => {
    if (!l) return { id: Math.random().toString(), url: '', title: '', summary: '', tags: [], createdAt: Date.now() };

    let tags: string[] = [];
    if (Array.isArray(l.tags)) {
      tags = l.tags.map((t: any) => String(t || '').trim()).filter(Boolean);
    } else if (typeof l.tags === 'string') {
      try {
        const parsed = JSON.parse(l.tags);
        tags = Array.isArray(parsed) ? parsed.map((t: any) => String(t).trim()) : [l.tags.trim()];
      } catch {
        tags = l.tags.split(',').map((t: any) => String(t).trim()).filter(Boolean);
      }
    }

    let createdAt = Date.now();
    if (l.createdAt) {
      const num = Number(l.createdAt);
      if (!isNaN(num) && num > 0) createdAt = num;
      else {
        const parsed = Date.parse(String(l.createdAt));
        if (!isNaN(parsed)) createdAt = parsed;
      }
    }

    return {
      id: String(l.id || Math.random().toString(36).substr(2, 9)),
      url: String(l.url || ''),
      title: String(l.title || l.url || '無標題'),
      summary: String(l.summary || ''),
      tags: [...new Set(tags)],
      createdAt: createdAt
    };
  }, []);

  const [links, setLinks] = useState<LinkItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.map(sanitizeItem) : [];
    } catch (e) { return []; }
  });

  const [processingQueue, setProcessingQueue] = useState<ProcessingItem[]>(() => {
    try {
      const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.map(p => p.status === 'processing' ? { ...p, status: 'pending' as const } : p) : [];
    } catch (e) { return []; }
  });

  const [activeCategories, setActiveCategories] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [globalError, setGlobalError] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(links)); }, [links]);
  useEffect(() => { localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(processingQueue)); }, [processingQueue]);
  useEffect(() => { if (sheetUrl) localStorage.setItem(SHEET_URL_KEY, sheetUrl); }, [sheetUrl]);

  const loadFromCloud = useCallback(async (url: string) => {
    if (!url) return;
    setIsSyncing(true);
    setGlobalError(null);
    try {
      const result = await syncToCloud(url, 'load');
      if (result && typeof result === 'object') {
        const cloudLinksRaw = (result as any).links || [];
        const cloudQueueRaw = (result as any).queue || [];
        const sanitizedLinks = cloudLinksRaw.map(sanitizeItem);

        setLinks(prev => {
          const combined = [...sanitizedLinks];
          prev.forEach(p => { if (!combined.some(c => c.id === p.id)) combined.push(p); });
          return combined.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
        });

        if (cloudQueueRaw.length > 0) {
          setProcessingQueue(prev => {
            const combinedQueue = [...prev];
            cloudQueueRaw.forEach((cq: any) => {
              if (!combinedQueue.some(pq => pq.id === cq.id)) {
                combinedQueue.push({ id: String(cq.id), url: String(cq.url), status: 'pending' });
              }
            });
            return combinedQueue;
          });
        }
      }
    } catch (err: any) {
      setGlobalError(`載入失敗: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  }, [sanitizeItem]);

  const handleToggleCategory = useCallback((cat: string | null) => {
    if (cat === null) {
      setActiveCategories([]);
      return;
    }
    const trimmedCat = cat.trim();
    setActiveCategories(prev => {
      const exists = prev.some(c => c.toLowerCase() === trimmedCat.toLowerCase());
      if (exists) {
        return prev.filter(c => c.toLowerCase() !== trimmedCat.toLowerCase());
      } else {
        return [...prev, trimmedCat];
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleDeleteLink = useCallback(async (id: string) => {
    const backup = [...links];
    // 1. 樂觀 UI 更新
    setLinks(prev => prev.filter(l => l.id !== id));
    
    // 2. 同步到雲端
    if (sheetUrl) {
      try {
        await syncToCloud(sheetUrl, 'delete', { deletedId: id });
      } catch (err: any) {
        console.error("雲端刪除同步失敗:", err);
        setGlobalError(`雲端同步刪除失敗: ${err.message}`);
        // 可選：失敗時回滾
        // setLinks(backup);
      }
    }
  }, [links, sheetUrl]);

  const handleUpdateLink = useCallback(async (id: string, update: Partial<LinkItem>) => {
    let updatedItem: LinkItem | null = null;
    setLinks(prev => prev.map(l => {
      if (l.id === id) {
        updatedItem = { ...l, ...update };
        return updatedItem;
      }
      return l;
    }));

    if (sheetUrl && updatedItem) {
      try {
        await syncToCloud(sheetUrl, 'update', { updatedItem });
      } catch (err: any) {
        setGlobalError(`雲端更新失敗: ${err.message}`);
      }
    }
  }, [sheetUrl]);

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    links.forEach(l => {
      (l.tags || []).forEach(t => {
        const key = String(t || '').trim();
        if (key) counts[key] = (counts[key] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [links]);

  const filteredLinks = useMemo(() => {
    const sorted = [...links].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    if (activeCategories.length === 0) return sorted;
    return sorted.filter(link => 
      activeCategories.every(activeCat => 
        Array.isArray(link.tags) && link.tags.some(tag => isTagMatch(tag, activeCat))
      )
    );
  }, [links, activeCategories]);

  const handleAddUrls = useCallback((urls: string[]) => {
    const newItems: ProcessingItem[] = [];
    urls.forEach(url => {
      const normalized = normalizeUrl(url);
      if (!links.some(l => normalizeUrl(l.url) === normalized) && !processingQueue.some(p => normalizeUrl(p.url) === normalized)) {
        newItems.push({ id: Math.random().toString(36).substring(2, 11), url, status: 'pending' });
      }
    });
    if (newItems.length > 0) {
      setProcessingQueue(prev => [...prev, ...newItems]);
      if (sheetUrl) syncToCloud(sheetUrl, 'sync_batch', { newQueue: newItems }).catch(console.error);
    }
  }, [links, processingQueue, sheetUrl]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      <CloudSettings isOpen={isCloudModalOpen} onClose={() => setIsCloudModalOpen(false)} currentUrl={sheetUrl} onSave={(url) => { setSheetUrl(url); if(url) loadFromCloud(url); }} />
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm h-16">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleToggleCategory(null)}>
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200"><Layers size={22} /></div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">SmartLink <span className="text-indigo-600">Pro</span></h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsCloudModalOpen(true)} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border ${sheetUrl ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
              <Sheet size={18} /><span className="hidden sm:inline">{sheetUrl ? '已同步' : '連接 Sheets'}</span>
            </button>
            {sheetUrl && <button onClick={() => loadFromCloud(sheetUrl)} disabled={isSyncing} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"><RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /></button>}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {globalError && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3"><AlertTriangle className="text-red-500" /><p className="text-sm font-medium">{globalError}</p></div>
            <button onClick={() => setGlobalError(null)} className="text-red-400 hover:text-red-600"><X size={18} /></button>
          </div>
        )}

        <AddUrlForm onAddUrls={handleAddUrls} isProcessing={processingQueue.some(p => p.status === 'processing' || p.status === 'pending')} queueLength={processingQueue.filter(p => p.status === 'pending').length} />
        <FilterBar categories={categories} activeCategories={activeCategories} onToggleCategory={handleToggleCategory} viewMode={viewMode} onViewModeChange={setViewMode} totalLinks={links.length} />

        <div key={activeCategories.sort().join(',')} className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : 'flex flex-col gap-4 max-w-4xl mx-auto'}>
          {activeCategories.length === 0 && processingQueue.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-slate-200 p-5 opacity-70">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-bold uppercase">{item.status}</span>
              <div className="h-4 bg-slate-100 rounded mt-4 animate-pulse"></div>
            </div>
          ))}

          {filteredLinks.map((link) => (
            <LinkCard 
              key={link.id} 
              item={link} 
              activeCategories={activeCategories}
              onClickTag={handleToggleCategory} 
              onDelete={handleDeleteLink} 
              onUpdate={handleUpdateLink} 
              onReAnalyze={() => { handleDeleteLink(link.id); setProcessingQueue(prev => [{id: link.id, url: link.url, status: 'pending'}, ...prev]); }} 
            />
          ))}
        </div>

        {filteredLinks.length === 0 && (
          <div className="text-center py-24 bg-white rounded-3xl border-2 border-dashed border-slate-200 mt-6">
             <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300"><Layers size={32} /></div>
             <p className="text-slate-500 font-medium">在這些條件下查無結果</p>
             <button onClick={() => handleToggleCategory(null)} className="mt-2 text-indigo-600 text-sm font-bold hover:underline">清除所有篩選</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;