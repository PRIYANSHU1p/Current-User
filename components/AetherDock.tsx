
import React, { useState, useRef } from 'react';
import { Wallpaper, Language } from '../types';
import { Upload, Trash2, CheckCircle2, Waves, Play, Image as ImageIcon, Monitor, RefreshCcw, Activity, ShieldCheck } from 'lucide-react';
import { translations } from '../translations';
import { uploadToNeuralStorage } from '../services/storageService';

interface AetherDockProps {
  wallpapers: Wallpaper[];
  activeId: string | null;
  onUpload: (wp: Omit<Wallpaper, 'id' | 'createdAt'>) => void;
  onSelect: (id: string | null) => void;
  onDelete: (id: string) => void;
  language: Language;
}

const AetherDock: React.FC<AetherDockProps> = ({ wallpapers, activeId, onUpload, onSelect, onDelete, language }) => {
  const t = translations[language].aether;
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // START UPLINK SEQUENCE
    setIsUploading(true);
    setError(null);
    
    try {
      // DIRECT UPLINK: Passes the raw File object to avoid Base64 memory overhead
      const storageUrl = await uploadToNeuralStorage('wallpapers', file);
      
      onUpload({ 
        name: file.name.split('.')[0] || 'Unknown', 
        data: storageUrl, 
        type: file.type.startsWith('video') ? 'video' : 'image' 
      });
    } catch (err: any) {
      console.error("Aether Uplink Failed:", err);
      setError(err.message || "Uplink disrupted.");
      // Auto-clear error after 6s
      setTimeout(() => setError(null), 6000);
    } finally {
      // ABSOLUTE STATE RECOVERY
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-12 md:space-y-20 animate-in slide-in-from-bottom-12 duration-1000">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end border-b border-white/10 pb-10 md:pb-12 gap-8">
        <div className="space-y-4 md:space-y-6">
          <div className="flex items-center gap-4">
             <div className="p-2 md:p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20"><Monitor className="w-[18px] h-[18px] md:w-5 md:h-5 text-indigo-400" /></div>
             <span className="text-indigo-400 text-[10px] md:text-[11px] font-black uppercase tracking-[0.4em] font-mono">{t.mapping}</span>
          </div>
          <h2 className="text-4xl md:text-7xl lg:text-8xl font-black text-white uppercase tracking-tighter leading-none">{t.title}</h2>
          {error && (
            <div className="flex items-center gap-2 text-red-500 text-[10px] font-black uppercase tracking-widest animate-pulse font-mono">
               <Activity size={14} /> ERROR: {error}
            </div>
          )}
        </div>
        <button 
          onClick={() => fileInputRef.current?.click()} 
          disabled={isUploading} 
          className="w-full lg:w-auto bg-white text-black px-8 md:px-12 py-5 md:py-6 rounded-xl md:rounded-2xl font-black text-[10px] md:text-xs uppercase tracking-[0.3em] flex items-center justify-center gap-4 hover:bg-indigo-500 hover:text-white transition-all shadow-2xl active:scale-95 disabled:opacity-50"
        >
          {isUploading ? <RefreshCcw className="animate-spin" size={20} /> : <Upload size={20} />}
          <span>{isUploading ? 'Neural Uplink...' : t.uplink}</span>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="video/*,image/*" />
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-10">
        <div 
          onClick={() => onSelect(null)} 
          className={`group relative h-[360px] md:h-[450px] rounded-[2.5rem] md:rounded-[3rem] border-2 transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center space-y-6 md:space-y-8 ${!activeId ? 'border-indigo-500 bg-indigo-500/10 shadow-2xl' : 'border-white/5 bg-black/40 hover:border-white/20'}`}
        >
          <div className={`p-6 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border transition-all ${!activeId ? 'bg-indigo-500/20 border-indigo-500/40' : 'bg-white/5 border-white/10 group-hover:scale-110'}`}>
            <Waves className={`w-12 h-12 md:w-16 md:h-16 ${!activeId ? 'text-indigo-400' : 'text-slate-700'}`} />
          </div>
          <div className="text-center space-y-2 px-4">
            <span className="block font-black uppercase tracking-[0.4em] text-[10px] md:text-[12px] text-white">{t.coreStarfield}</span>
            <span className="block text-[8px] md:text-[10px] font-bold text-slate-600 uppercase tracking-widest font-mono">{t.neutralPattern}</span>
          </div>
          {!activeId && <div className="absolute top-6 right-6 md:top-8 md:right-8 text-indigo-400 bg-black/60 p-2 md:p-3 rounded-full backdrop-blur-md border border-indigo-500/30"><CheckCircle2 className="w-6 h-6 md:w-7 md:h-7" /></div>}
        </div>

        {wallpapers.map((wp) => (
          <div 
            key={wp.id} 
            className={`group relative h-[360px] md:h-[450px] rounded-[2.5rem] md:rounded-[3rem] border-2 transition-all cursor-pointer overflow-hidden ${activeId === wp.id ? 'border-indigo-500 shadow-2xl' : 'border-white/5 hover:border-indigo-500/40'}`}
          >
            {wp.type === 'video' ? (
              <video muted loop playsInline className="absolute inset-0 w-full h-full object-cover opacity-30 grayscale-[0.5] group-hover:grayscale-0 group-hover:opacity-70 transition-all duration-1000">
                <source src={wp.data} />
              </video>
            ) : (
              <div 
                className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-30 grayscale-[0.5] group-hover:grayscale-0 group-hover:opacity-70 transition-all duration-1000" 
                style={{ backgroundImage: `url(${wp.data})` }} 
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            
            <div className="absolute inset-0 p-8 md:p-10 flex flex-col justify-end" onClick={() => onSelect(wp.id)}>
              <div className="flex items-center gap-3 md:gap-4 mb-3 md:mb-4">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-black/70 flex items-center justify-center border border-white/20 shadow-xl">
                  {wp.type === 'video' ? <Play className="w-3.5 h-3.5 md:w-4 md:h-4 text-indigo-400 fill-indigo-400" /> : <ImageIcon className="w-3.5 h-3.5 md:w-4 md:h-4 text-indigo-400" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-[7px] md:text-[9px] font-black uppercase tracking-[0.3em] font-mono text-indigo-400">Archive Link</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <ShieldCheck className="w-2 h-2 md:w-2.5 md:h-2.5 text-emerald-500" />
                    <span className="text-[6px] md:text-[8px] font-bold text-emerald-500 uppercase tracking-widest font-mono">Storage Verified</span>
                  </div>
                </div>
              </div>
              <h4 className="text-xl md:text-3xl font-black text-white truncate uppercase tracking-tighter leading-none">{wp.name}</h4>
            </div>

            <div className="absolute top-6 right-6 md:top-8 md:right-8 flex gap-3">
              {activeId === wp.id && <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10 text-indigo-400 bg-black/60 p-1.5 md:p-2 rounded-full border border-indigo-500/30" />}
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(wp.id); }} 
                className="w-10 h-10 md:w-14 md:h-14 bg-black/80 rounded-xl md:rounded-2xl flex items-center justify-center text-slate-600 hover:text-red-500 transition-all md:opacity-0 md:group-hover:opacity-100 border border-white/10 active:scale-90"
              >
                <Trash2 className="w-5 h-5 md:w-6 md:h-6" />
              </button>
            </div>

            {activeId === wp.id && (
              <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500/50">
                <div className="h-full bg-indigo-400 animate-[progress_2s_ease-in-out_infinite]" />
              </div>
            )}
          </div>
        ))}
      </div>
      <style>{`
        @keyframes progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default AetherDock;
