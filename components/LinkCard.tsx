import React, { useState, useEffect } from 'react';
import { LinkItem } from '../types';
import { ExternalLink, Clock, Tag, Trash2, Edit2, Save, X, Plus, RefreshCw } from 'lucide-react';

interface LinkCardProps {
  item: LinkItem;
  activeCategories: string[];
  onClickTag: (tag: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updatedItem: Partial<LinkItem>) => void;
  onReAnalyze: () => void;
}

export const LinkCard: React.FC<LinkCardProps> = ({ item, activeCategories, onClickTag, onDelete, onUpdate, onReAnalyze }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(item.title);
  const [editedSummary, setEditedSummary] = useState(item.summary);
  const [editedTags, setEditedTags] = useState<string[]>(item.tags);
  const [newTagInput, setNewTagInput] = useState('');
  
  useEffect(() => {
    if (isEditing) {
      setEditedTitle(item.title);
      setEditedSummary(item.summary);
      setEditedTags(item.tags);
    }
  }, [isEditing, item]);

  const handleSave = () => {
    onUpdate(item.id, {
      title: editedTitle,
      summary: editedSummary,
      tags: editedTags
    });
    setIsEditing(false);
  };

  const handleAddTag = (e?: React.KeyboardEvent) => {
    if (e && e.key !== 'Enter') return;
    e?.preventDefault();
    const tag = newTagInput.trim();
    if (tag && !editedTags.includes(tag)) {
      setEditedTags([...editedTags, tag]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setEditedTags(editedTags.filter(t => t !== tagToRemove));
  };

  if (isEditing) {
    return (
      <div className="bg-white rounded-xl border border-indigo-200 shadow-lg ring-2 ring-indigo-50 flex flex-col h-full overflow-hidden p-4 gap-3 relative">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">編輯模式</span>
          <button onClick={() => setIsEditing(false)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
        </div>
        <div className="space-y-3 flex-1 overflow-y-auto">
          <div>
            <label className="block text-xs text-slate-500 mb-1">標題</label>
            <input value={editedTitle} onChange={(e) => setEditedTitle(e.target.value)} className="w-full text-sm font-semibold text-slate-900 bg-white border-b border-slate-300 focus:border-indigo-500 outline-none py-1" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">摘要</label>
            <textarea value={editedSummary} onChange={(e) => setEditedSummary(e.target.value)} rows={3} className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded p-2 focus:border-indigo-500 outline-none resize-none" />
          </div>
          <div>
             <label className="block text-xs text-slate-500 mb-1">標籤</label>
             <div className="flex flex-wrap gap-2 mb-2">
                {editedTags.map((tag, idx) => (
                  <div key={idx} className="flex items-center bg-slate-100 rounded-md px-2 py-1 gap-1">
                    <span className="text-xs font-medium text-slate-700">{tag}</span>
                    <button onClick={() => handleRemoveTag(tag)} className="text-slate-400 hover:text-red-500"><X size={12} /></button>
                  </div>
                ))}
             </div>
             <div className="flex gap-2">
               <input value={newTagInput} onChange={(e) => setNewTagInput(e.target.value)} onKeyDown={handleAddTag} placeholder="新增標籤..." className="flex-1 text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-900 focus:border-indigo-500 outline-none" />
               <button onClick={(e) => { e.preventDefault(); handleAddTag(); }} className="bg-slate-100 hover:bg-slate-200 text-slate-600 rounded px-2"><Plus size={14} /></button>
             </div>
          </div>
        </div>
        <button onClick={handleSave} className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Save size={16} /> 保存修改</button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col h-full overflow-hidden relative group">
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start gap-3 mb-2">
          <h3 className="font-semibold text-slate-800 text-lg leading-tight line-clamp-2" title={item.title}>{item.title || item.url}</h3>
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-indigo-600 transition-colors p-1 flex-shrink-0"><ExternalLink size={18} /></a>
        </div>
        <p className="text-sm text-slate-500 mb-4 line-clamp-3 flex-1">{item.summary}</p>
        <div className="flex flex-wrap gap-2 mt-auto">
          {item.tags.map((tag) => {
            const isMatch = activeCategories.some(ac => ac.toLowerCase().trim() === tag.toLowerCase().trim());
            return (
              <button
                key={tag}
                onClick={(e) => { e.stopPropagation(); onClickTag(tag); }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all border
                  ${isMatch 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm scale-105' 
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
              >
                <Tag size={10} />
                {tag}
              </button>
            );
          })}
        </div>
      </div>
      <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
        <span className="truncate max-w-[40%] font-mono" title={item.url}>{new URL(item.url).hostname}</span>
        <div className="flex items-center gap-2">
           <span className="flex items-center gap-1"><Clock size={10} />{new Date(item.createdAt).toLocaleDateString()}</span>
          <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
            <button onClick={(e) => { e.stopPropagation(); onReAnalyze(); }} className="p-1 hover:text-indigo-600" title="重新分析"><RefreshCw size={12} /></button>
            <button onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} className="p-1 hover:text-indigo-600" title="編輯"><Edit2 size={12} /></button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(item.id); }} className="p-1 hover:text-red-600" title="刪除"><Trash2 size={12} /></button>
          </div>
        </div>
      </div>
    </div>
  );
};