import React, { useState, useMemo, useRef } from 'react';
import { LayoutGrid, LayoutList, X, Filter, ChevronDown, CheckCircle2 } from 'lucide-react';
import { ViewMode } from '../types';

interface FilterBarProps {
  categories: { name: string; count: number }[];
  activeCategories: string[];
  onToggleCategory: (category: string | null) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  totalLinks: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({ 
  categories, 
  activeCategories, 
  onToggleCategory,
  viewMode,
  onViewModeChange,
  totalLinks
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const collapseTimerRef = useRef<number | null>(null);
  
  const isSelected = (catName: string) => {
    return activeCategories.some(c => c.toLowerCase().trim() === catName.toLowerCase().trim());
  };

  // 將標籤分為「已選」與「未選」兩組，確保已選標籤永遠置頂
  const { selectedTags, unselectedTags } = useMemo(() => {
    const selected = categories.filter(c => isSelected(c.name));
    const unselected = categories.filter(c => !isSelected(c.name));
    return { selectedTags: selected, unselectedTags: unselected };
  }, [categories, activeCategories]);

  // 滑鼠移入：立即展開
  const handleMouseEnter = () => {
    if (collapseTimerRef.current) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    setIsExpanded(true);
  };

  // 滑鼠移出：延遲一小段時間收摺，避免滑鼠不小心滑出時立即縮回造成的挫折感
  const handleMouseLeave = () => {
    collapseTimerRef.current = window.setTimeout(() => {
      setIsExpanded(false);
    }, 400); // 400ms 緩衝
  };

  const hasSelected = activeCategories.length > 0;

  return (
    <div 
      className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-8 sticky top-[72px] z-30 transition-all duration-300 overflow-hidden"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex flex-col">
        {/* 上方控制區域 */}
        <div className="px-5 py-3 flex items-center justify-between border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className={`p-1.5 rounded-lg transition-colors ${hasSelected ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
              <Filter size={16} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">篩選標籤</h3>
              {hasSelected && (
                <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">
                  已選 {activeCategories.length} 個條件
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {hasSelected && (
              <button 
                onClick={(e) => { e.stopPropagation(); onToggleCategory(null); }}
                className="text-xs font-bold text-slate-400 hover:text-red-500 flex items-center gap-1 transition-colors"
              >
                全部清除
              </button>
            )}
            <div className="flex items-center bg-white rounded-lg p-0.5 border border-slate-200 shadow-sm">
              <button
                onClick={() => onViewModeChange('grid')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                onClick={() => onViewModeChange('list')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <LayoutList size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* 標籤雲區域 */}
        <div className="p-4 relative">
          <div 
            className={`flex flex-wrap gap-2 transition-all duration-500 ease-in-out ${isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-[84px] opacity-90'}`}
            style={{ overflowY: isExpanded ? 'auto' : 'hidden' }}
          >
            {/* 全部按鈕 */}
            <button
              onClick={() => onToggleCategory(null)}
              className={`
                px-4 py-1.5 rounded-full text-xs font-bold transition-all border flex-shrink-0
                ${activeCategories.length === 0 
                  ? 'bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-slate-100' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }
              `}
            >
              全部 ({totalLinks})
            </button>

            {/* 已選標籤 (釘選區) */}
            {selectedTags.map((cat) => (
              <button
                key={`selected-${cat.name}`}
                onClick={() => onToggleCategory(cat.name)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border bg-indigo-600 text-white border-indigo-600 shadow-sm ring-2 ring-indigo-100 group"
              >
                <CheckCircle2 size={12} className="text-indigo-200" />
                {cat.name}
                <span className="text-[10px] text-indigo-200">
                  {cat.count}
                </span>
                <X size={12} className="ml-0.5 opacity-60 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}

            {/* 分隔線 (僅在展開且有已選標籤時顯示) */}
            {isExpanded && selectedTags.length > 0 && unselectedTags.length > 0 && (
              <div className="w-full h-px bg-slate-100 my-1"></div>
            )}

            {/* 未選標籤 */}
            {unselectedTags.map((cat) => (
              <button
                key={cat.name}
                onClick={() => onToggleCategory(cat.name)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600 hover:shadow-sm"
              >
                {cat.name}
                <span className="text-[10px] text-slate-400">
                  {cat.count}
                </span>
              </button>
            ))}
          </div>

          {/* 收摺時的視覺提示 */}
          {!isExpanded && categories.length > 10 && (
            <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white to-transparent pointer-events-none flex items-end justify-center pb-1">
              <ChevronDown size={14} className="text-slate-300 animate-bounce" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};