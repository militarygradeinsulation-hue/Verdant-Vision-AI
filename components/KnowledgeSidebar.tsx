
import React, { useState } from 'react';
import { LANDSCAPE_LIBRARY } from '../constants';

interface KnowledgeSidebarProps {
  onInsertMaterial: (name: string) => void;
}

const KnowledgeSidebar: React.FC<KnowledgeSidebarProps> = ({ onInsertMaterial }) => {
  const [isOpen, setIsOpen] = useState(true);
  const categories = ['Mulch', 'Grass', 'Flower', 'Shrub', 'Tree', 'Hardscape'];

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed right-0 top-1/2 -translate-y-1/2 glass text-amber-500 p-2 rounded-l-xl shadow-lg z-40 hover:pr-4 transition-all border-l-2 border-amber-500"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
        </svg>
      </button>
    );
  }

  return (
    <aside className="w-full lg:w-72 glass border-l border-amber-500/20 flex flex-col h-full relative z-40">
      <div className="p-4 border-b border-amber-500/10 flex items-center justify-between">
        <h3 className="font-bold text-amber-500 flex items-center gap-2 text-glow font-display">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          Material Palette
        </h3>
        <button onClick={() => setIsOpen(false)} className="text-amber-800 hover:text-amber-500 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {categories.map(cat => (
          <div key={cat}>
            <h4 className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-2 border-b border-amber-900 pb-1 font-display">{cat}s</h4>
            <div className="flex flex-wrap gap-2">
              {LANDSCAPE_LIBRARY.filter(item => item.category === cat).map(item => (
                <button 
                  key={item.name}
                  onClick={() => onInsertMaterial(item.name)}
                  title={item.description}
                  className="px-3 py-1.5 bg-amber-950/20 hover:bg-amber-500/20 text-amber-100/70 hover:text-amber-500 rounded-lg text-xs font-medium border border-amber-500/10 hover:border-amber-500/40 transition-all text-left"
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-4 bg-amber-950/40 text-[10px] text-amber-300 leading-relaxed rounded-t-2xl border-t border-amber-500/20">
        <span className="text-amber-500 font-bold uppercase mr-1 font-display">Design Guide:</span>
        Select materials to instantly populate your vision prompt.
      </div>
    </aside>
  );
};

export default KnowledgeSidebar;
