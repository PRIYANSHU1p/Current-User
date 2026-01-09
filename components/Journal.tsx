
import React, { useState } from 'react';
import { JournalEntry, Language } from '../types';
import { Save, Trash2, Moon, Search, RefreshCcw } from 'lucide-react';
import { translations } from '../translations';

interface JournalProps {
  entries: JournalEntry[];
  onAddEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'starDate'>) => void;
  onDeleteEntry: (id: string) => void;
  language: Language;
}

const Journal: React.FC<JournalProps> = ({ entries, onAddEntry, onDeleteEntry, language }) => {
  const t = translations[language].journal;
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSave = async () => {
    if (!draftContent.trim()) return;
    setIsSaving(true);
    // Simulate tactical uplink
    setTimeout(() => {
      onAddEntry({ title: draftTitle || `LOG-${Math.floor(Math.random() * 9999)}`, content: draftContent });
      setDraftTitle('');
      setDraftContent('');
      setIsSaving(false);
    }, 1000);
  };

  const filteredEntries = entries.filter(e => 
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    e.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-10 md:space-y-16 animate-in slide-in-from-bottom-8 duration-700">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/10 pb-8 md:pb-10 gap-6">
        <div className="space-y-3 md:space-y-4">
          <h2 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter leading-none">{t.title}</h2>
          <p className="text-indigo-400 text-[10px] md:text-xs font-black uppercase tracking-[0.4em] font-mono">{t.mapping}</p>
        </div>
        <div className="w-full md:w-auto text-left md:text-right border-l md:border-l-0 md:border-r border-white/10 pl-4 md:pl-0 md:pr-4">
          <p className="text-[8px] md:text-[10px] font-mono text-slate-500 uppercase tracking-widest">{t.starDate}</p>
          <p className="text-lg md:text-2xl font-black text-white font-mono uppercase tracking-tighter">STAR-{(Date.now() / 10000000).toFixed(4)}</p>
        </div>
      </header>

      <section className="bg-[#0c0c16] border border-white/10 rounded-[2rem] md:rounded-[3rem] p-6 md:p-12 space-y-6 md:space-y-10 relative overflow-hidden shadow-2xl backdrop-blur-3xl">
         <div className="space-y-4 relative z-10">
           <input 
            type="text" 
            placeholder={t.placeholderTitle} 
            value={draftTitle} 
            onChange={e => setDraftTitle(e.target.value)} 
            className="w-full bg-transparent border-none text-xl md:text-4xl font-black text-white focus:outline-none placeholder:text-slate-800 uppercase tracking-tighter transition-all" 
           />
         </div>
         <div className="space-y-4 relative z-10">
           <textarea 
            placeholder={t.placeholderContent} 
            value={draftContent} 
            onChange={e => setDraftContent(e.target.value)} 
            className="w-full h-48 md:h-80 bg-transparent border-none text-base md:text-lg text-slate-300 focus:outline-none resize-none leading-relaxed font-medium placeholder:text-slate-800 scrollbar-hide" 
           />
         </div>
         <div className="flex flex-col md:flex-row justify-between items-center pt-6 md:pt-10 border-t border-white/5 gap-4">
            <button 
              disabled={isSaving || !draftContent.trim()} 
              onClick={handleSave} 
              className="w-full md:w-auto bg-white text-black px-10 py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-[10px] md:text-xs uppercase tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl"
            >
              {isSaving ? <RefreshCcw size={18} className="animate-spin" /> : <><Save size={18} /> {t.archive}</>}
            </button>
            <div className="hidden lg:flex items-center gap-3 text-slate-600 font-mono text-[9px] uppercase tracking-widest">
               <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
               Draft Synchronization Active
            </div>
         </div>
      </section>

      <div className="space-y-6 md:space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b border-white/5 pb-6">
          <h3 className="text-xl md:text-2xl font-black uppercase tracking-widest text-white self-start">{t.archives}</h3>
          <div className="relative w-full sm:w-72 md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input 
              type="text" 
              placeholder="Filter archives..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl md:rounded-2xl pl-11 pr-4 py-2.5 text-xs md:text-sm focus:border-indigo-500 outline-none text-white font-medium" 
            />
          </div>
        </div>

        {filteredEntries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {filteredEntries.map(log => (
              <div key={log.id} className="p-6 md:p-10 bg-white/[0.02] border border-white/5 rounded-[1.5rem] md:rounded-[2.5rem] hover:border-indigo-500/40 transition-all duration-500 space-y-4 md:space-y-6 flex flex-col group">
                <div className="flex justify-between items-start">
                  <span className="text-[8px] md:text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 md:px-3 py-1 rounded-full font-black uppercase tracking-widest border border-indigo-500/20">{log.starDate}</span>
                  <button onClick={() => onDeleteEntry(log.id)} className="p-2 text-slate-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={16}/></button>
                </div>
                <h4 className="text-lg md:text-2xl font-black text-white uppercase tracking-tight line-clamp-1">{log.title}</h4>
                <p className="text-sm md:text-base text-slate-400 line-clamp-4 md:line-clamp-6 font-medium leading-relaxed">{log.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-slate-700 gap-3 opacity-30">
             <Moon size={48} />
             <p className="text-[10px] font-black uppercase tracking-[0.4em]">{t.noLogs}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Journal;
