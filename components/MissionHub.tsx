
import React, { useState, useMemo, useRef } from 'react';
import { Task, Priority, Language } from '../types';
import { 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  CheckCircle2, 
  Trash2, 
  Plus, 
  Zap, 
  X, 
  Edit2, 
  Check, 
  Calendar as CalendarIcon, 
  Bell, 
  BellRing, 
  Upload, 
  Play, 
  Square,
  Volume2,
  Clock,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { parseTasksFromText } from '../services/geminiService';
import { translations } from '../translations';
import { playAudioForUser, stopAudioForUser, saveUserAudioPreference } from '../services/audioService';
import { uploadToNeuralStorage } from '../services/storageService';
import { auth } from '../services/firebase';

interface MissionHubProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => Task;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  language: Language;
}

const MissionHub: React.FC<MissionHubProps> = ({ tasks, onAddTask, onUpdateTask, onDeleteTask, language }) => {
  const t = translations[language].missionHub;
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isParserOpen, setIsParserOpen] = useState(false);
  const [parserInput, setParserInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [activeAlertTask, setActiveAlertTask] = useState<Task | null>(null);
  const [alertAudioType, setAlertAudioType] = useState<'default' | 'custom'>('default');
  const [customAudioData, setCustomAudioData] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const calendarDays = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const daysCount = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push({ day: null, dateStr: null });
    for (let d = 1; d <= daysCount; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayTasks = tasks.filter(t => t.date === dateStr);
      days.push({ day: d, dateStr, tasks: dayTasks });
    }
    return days;
  }, [currentMonthDate, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter(t => t.date === selectedDateStr)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [tasks, selectedDateStr]);

  const handleToggleAudio = () => {
    if (isAudioPlaying) {
      stopAudioForUser();
      setIsAudioPlaying(false);
    } else {
      const audioToPlay = alertAudioType === 'custom' ? customAudioData || 'default' : 'default';
      setIsAudioPlaying(true);
      playAudioForUser(audioToPlay, () => {
        setIsAudioPlaying(false);
      });
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setAudioError(null);
    if (!file) return;

    // 10MB soft limit for storage
    if (file.size > 10000000) {
      setAudioError("Neural Alert: File exceeds 10MB safety limit.");
      return;
    }
    
    setIsUploading(true);
    try {
      // DIRECT UPLINK: No Base64 conversion, uses Resumable Upload
      const storageUrl = await uploadToNeuralStorage('audio', file);
      setCustomAudioData(storageUrl);
      setAlertAudioType('custom');
    } catch (err: any) {
      setAudioError(`Uplink Failure: ${err.message || 'Transmission disrupted.'}`);
    } finally {
      // ABSOLUTE RECOVERY
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const saveAlertSignal = () => {
    if (activeAlertTask) {
      const finalAudio = alertAudioType === 'default' ? 'default' : (customAudioData || 'default');
      onUpdateTask(activeAlertTask.id, { alertAudio: finalAudio });
      
      const uid = auth.currentUser?.uid;
      if (uid) {
        saveUserAudioPreference(uid, finalAudio).catch(() => {});
      }
      
      setIsAlertModalOpen(false);
      setActiveAlertTask(null);
      stopAudioForUser();
      setIsAudioPlaying(false);
    }
  };

  const openAlertConfig = (task: Task) => {
    setAudioError(null);
    setActiveAlertTask(task);
    setAlertAudioType(task.alertAudio && task.alertAudio !== 'default' ? 'custom' : 'default');
    setCustomAudioData(task.alertAudio && task.alertAudio !== 'default' ? task.alertAudio : null);
    setIsAlertModalOpen(true);
  };

  const handleAIParse = async () => {
    if (!parserInput.trim()) return;
    setIsParsing(true);
    try {
      const results = await parseTasksFromText(parserInput, new Date().toISOString().split('T')[0]);
      if (results && Array.isArray(results)) {
        results.forEach(pt => {
          onAddTask({
            title: pt.title || 'Untitled Mission',
            time: pt.time || '12:00',
            date: pt.date || selectedDateStr,
            priority: (pt.priority as Priority) || Priority.MEDIUM
          });
        });
      }
      setParserInput('');
      setIsParserOpen(false);
    } catch (err) {
      console.error("Mission extraction failed:", err);
    } finally {
      setIsParsing(false);
    }
  };

  const startEditing = (task: Task) => {
    setEditingId(task.id);
    setEditValue(task.title);
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      onUpdateTask(editingId, { title: editValue.trim() });
    }
    setEditingId(null);
  };

  const handleInitializeNode = () => {
    const newTask = onAddTask({ 
      title: 'New Mission Target', 
      time: '12:00', 
      date: selectedDateStr, 
      priority: Priority.MEDIUM 
    });
    setEditingId(newTask.id);
    setEditValue(newTask.title);
  };

  const formattedSelectedDate = useMemo(() => {
    const d = new Date(selectedDateStr);
    return d.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'short' 
    });
  }, [selectedDateStr, language]);

  return (
    <div className="space-y-10 md:space-y-12 animate-in slide-in-from-bottom-8 duration-700">
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-end justify-between">
         <div className="space-y-2">
            <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter">{t.title}</h2>
            <p className="text-indigo-400 text-[9px] md:text-xs font-black uppercase tracking-[0.4em] font-mono">{t.mapping}</p>
         </div>
         <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <button 
              onClick={() => setIsParserOpen(true)}
              className="bg-white text-black px-5 py-3 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-500 hover:text-white transition-all shadow-xl"
            >
              <Sparkles size={14}/> {t.parser}
            </button>
            <div className="bg-white/[0.05] border border-white/10 rounded-xl flex items-center justify-between gap-4 px-4 py-2">
              <button onClick={() => setCurrentMonthDate(new Date(currentMonthDate.setMonth(currentMonthDate.getMonth() - 1)))}><ChevronLeft size={16}/></button>
              <span className="text-[9px] font-black uppercase tracking-widest min-w-[80px] md:min-w-[100px] text-center font-mono">{currentMonthDate.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', { month: 'short', year: 'numeric' })}</span>
              <button onClick={() => setCurrentMonthDate(new Date(currentMonthDate.setMonth(currentMonthDate.getMonth() + 1)))}><ChevronRight size={16}/></button>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-10">
        <div className="lg:col-span-7 overflow-x-auto scrollbar-hide -mx-5 px-5 md:mx-0 md:px-0">
           <div className="grid grid-cols-7 gap-px bg-white/5 border border-white/5 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-2xl min-w-[320px]">
              {['SUN','MON','TUE','WED','THU','FRI','SAT'].map((d) => (
                <div key={d} className="bg-[#0c0c16] py-2 md:py-3 text-center text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest font-mono border-b border-white/5">{d}</div>
              ))}
              {calendarDays.map((dateObj, i) => {
                const isSelected = dateObj.dateStr === selectedDateStr;
                const isToday = dateObj.dateStr === new Date().toISOString().split('T')[0];
                return (
                  <div 
                    key={`day-${i}`} 
                    onClick={() => dateObj.dateStr && setSelectedDateStr(dateObj.dateStr)}
                    className={`min-h-[80px] md:min-h-[110px] bg-[#0c0c16] p-1.5 md:p-2 border-t border-white/5 transition-all cursor-pointer relative group ${!dateObj.day ? 'opacity-10 pointer-events-none' : 'hover:bg-white/[0.02]'} ${isSelected ? 'ring-2 ring-inset ring-indigo-500 bg-indigo-500/5' : ''}`}
                  >
                    <span className={`text-[7px] md:text-[10px] font-black font-mono transition-colors ${isSelected ? 'text-indigo-400' : isToday ? 'text-white bg-indigo-600 px-1 py-0.5 rounded shadow-[0_0_100px_rgba(99,102,241,0.5)]' : 'text-slate-500'}`}>
                      {dateObj.day}
                    </span>
                    <div className="space-y-0.5 md:space-y-1 mt-1 md:mt-2">
                       {dateObj.tasks?.slice(0, 3).map(t => (
                         <div key={t.id} className={`text-[5px] md:text-[8px] px-1 py-0.5 md:px-1.5 md:py-1 rounded truncate font-bold border transition-colors ${t.completed ? 'bg-black/40 border-slate-800 text-slate-600' : 'bg-indigo-500/5 text-indigo-400 border-indigo-500/20'}`}>
                           {t.title}
                         </div>
                       ))}
                    </div>
                  </div>
                );
              })}
           </div>
        </div>

        <div className="lg:col-span-5 bg-[#0c0c16]/50 border border-white/5 rounded-2xl md:rounded-[2.5rem] p-6 md:p-8 lg:h-[640px] flex flex-col backdrop-blur-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 pb-4 border-b border-white/5 gap-3">
            <h3 className="font-black uppercase tracking-widest text-[10px] flex items-center gap-2">
              <Zap size={14} className="text-indigo-400" /> {t.protocol}
            </h3>
            <div className="flex items-center gap-2 self-end sm:self-auto">
               <CalendarIcon size={12} className="text-slate-500" />
               <span className="text-[8px] md:text-[9px] font-bold text-indigo-400 font-mono uppercase tracking-widest">{formattedSelectedDate}</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-3 scrollbar-hide pr-1 py-2">
            {filteredTasks.length === 0 ? (
               <div className="flex flex-col items-center justify-center py-20 text-slate-700 opacity-20">
                  <Plus size={40} className="mb-3" />
                  <span className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] text-center">No Missions Recovered</span>
               </div>
            ) : filteredTasks.map(task => (
              <div key={task.id} className="flex items-center gap-3 p-3 md:p-4 bg-white/[0.03] border border-white/5 rounded-xl md:rounded-2xl hover:bg-white/[0.05] group transition-all">
                <button 
                  onClick={() => onUpdateTask(task.id, { completed: !task.completed })} 
                  className={`shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${task.completed ? 'bg-indigo-500 border-indigo-500' : 'border-slate-700 group-hover:border-indigo-500/50'}`}
                >
                  {task.completed && <CheckCircle2 size={14} className="text-white" />}
                </button>
                <div className="flex-1 min-w-0">
                  {editingId === task.id ? (
                    <div className="flex items-center gap-2">
                      <input 
                        autoFocus
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onBlur={saveEdit}
                        onKeyDown={e => e.key === 'Enter' && saveEdit()}
                        className="w-full bg-white/10 border-none rounded px-2 py-1 text-xs md:text-sm font-bold text-white focus:outline-none focus:ring-1 ring-indigo-500"
                      />
                      <button onClick={saveEdit} className="text-emerald-500 hover:text-emerald-400"><Check size={16}/></button>
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <h4 onClick={() => startEditing(task)} className={`text-xs md:text-sm font-bold truncate cursor-text hover:text-indigo-400 transition-colors ${task.completed ? 'line-through text-slate-600' : 'text-slate-100'}`}>
                          {task.title}
                        </h4>
                        {task.alertAudio && <Volume2 size={12} className="text-indigo-500 animate-pulse shrink-0" />}
                      </div>
                      <div className="flex items-center gap-2 mt-1 opacity-60">
                         <Clock size={10} className="text-indigo-400" />
                         <span className="text-[8px] font-mono text-slate-400">{task.time}</span>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                   <button onClick={() => openAlertConfig(task)} className={`p-1.5 transition-colors ${task.alertAudio ? 'text-indigo-400' : 'text-slate-600 hover:text-indigo-400'}`}>
                     {task.alertAudio ? <BellRing size={14} /> : <Bell size={14} />}
                   </button>
                   <button onClick={() => startEditing(task)} className="text-slate-600 hover:text-indigo-400 p-1.5"><Edit2 size={14} /></button>
                   <button onClick={() => onDeleteTask(task.id)} className="text-slate-600 hover:text-red-400 p-1.5"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
          <button onClick={handleInitializeNode} className="mt-6 w-full py-4 md:py-5 bg-white/[0.05] border border-white/10 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-300 hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2">
            <Plus size={16} /> {t.initNode}
          </button>
        </div>
      </div>

      {isParserOpen && (
        <div className="fixed inset-0 z-[150] bg-[#020205]/80 backdrop-blur-2xl flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-300">
           <div className="w-full max-w-2xl bg-[#0c0c16]/60 border border-white/20 rounded-[2rem] md:rounded-[3rem] p-6 md:p-12 space-y-6 md:space-y-8 shadow-[0_0_100px_rgba(99,102,241,0.2)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 md:gap-4">
                   <div className="p-2 md:p-3 bg-indigo-500/20 rounded-xl md:rounded-2xl text-indigo-400 border border-indigo-500/20"><Sparkles className="w-5 h-5 md:w-6 md:h-6"/></div>
                   <div>
                     <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-tighter">Astro Parser</h3>
                     <p className="text-indigo-400 text-[8px] md:text-[10px] font-black uppercase tracking-[0.3em] font-mono">Neural Mission Extraction</p>
                   </div>
                </div>
                <button onClick={() => setIsParserOpen(false)} className="p-2 text-slate-500 hover:text-white transition-colors"><X size={24}/></button>
              </div>
              <div className="space-y-3">
                <textarea 
                  autoFocus
                  value={parserInput}
                  onChange={e => setParserInput(e.target.value)}
                  placeholder="Example: Morning workout at 7am tomorrow..."
                  className="w-full h-32 md:h-48 bg-white/5 border border-white/10 rounded-2xl md:rounded-[2rem] p-5 md:p-6 text-sm text-white placeholder:text-slate-800 focus:outline-none focus:border-indigo-500/50 resize-none font-medium backdrop-blur-sm"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                 <button 
                  disabled={isParsing || !parserInput.trim()}
                  onClick={handleAIParse}
                  className="flex-1 bg-white text-black py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-[9px] md:text-xs uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-3 disabled:opacity-10 shadow-xl"
                 >
                   {isParsing ? <Zap size={16} className="animate-pulse text-indigo-600" /> : <Sparkles size={16}/>}
                   {isParsing ? 'Calibrating...' : 'Initialize Extraction'}
                 </button>
                 <button onClick={() => setIsParserOpen(false)} className="px-6 py-4 md:py-5 border border-white/10 rounded-xl md:rounded-2xl font-black text-[9px] md:text-xs uppercase tracking-widest text-slate-400 hover:text-white transition-all bg-white/5">
                   Cancel
                 </button>
              </div>
           </div>
        </div>
      )}

      {isAlertModalOpen && activeAlertTask && (
        <div className="fixed inset-0 z-[160] bg-[#020205]/90 backdrop-blur-3xl flex items-center justify-center p-4 md:p-6 animate-in zoom-in duration-300">
           <div className="w-full max-w-xl bg-[#0c0c16]/80 border border-white/10 rounded-[3rem] p-8 md:p-12 space-y-10 shadow-[0_0_80px_rgba(99,102,241,0.1)] relative">
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-4">
                   <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20"><Bell className="w-6 h-6"/></div>
                   <div>
                     <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{t.setAlert}</h3>
                     <p className="text-indigo-400 text-[9px] font-black uppercase tracking-[0.3em] font-mono">{activeAlertTask.title}</p>
                   </div>
                </div>
                <button onClick={() => { setIsAlertModalOpen(false); stopAudioForUser(); setIsAudioPlaying(false); }} className="p-2 text-slate-500 hover:text-white transition-colors"><X size={24}/></button>
              </div>

              {audioError && (
                <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-2xl flex items-center gap-3 text-red-400 text-[10px] font-black uppercase tracking-widest animate-in fade-in slide-in-from-top-2">
                  <AlertTriangle size={16} />
                  <span>{audioError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                 <button 
                  onClick={() => { setAlertAudioType('default'); setAudioError(null); stopAudioForUser(); setIsAudioPlaying(false); }}
                  className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-4 text-center ${alertAudioType === 'default' ? 'bg-indigo-500/10 border-indigo-500 text-white' : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/10'}`}
                 >
                    <Volume2 size={32} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{t.defaultSignal}</span>
                 </button>
                 <button 
                  disabled={isUploading}
                  onClick={() => { fileInputRef.current?.click(); stopAudioForUser(); setIsAudioPlaying(false); }}
                  className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-4 text-center relative ${alertAudioType === 'custom' ? 'bg-indigo-500/10 border-indigo-500 text-white' : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/10'}`}
                 >
                    {isUploading ? <RefreshCw className="w-8 h-8 md:w-10 md:h-10 animate-spin text-indigo-400" /> : <Upload size={32} />}
                    <span className="text-[10px] font-black uppercase tracking-widest">{isUploading ? 'Uploading...' : t.customSignal}</span>
                    <input type="file" ref={fileInputRef} onChange={handleAudioUpload} accept="audio/*" className="hidden" />
                 </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-6 relative z-10">
                 <button 
                  disabled={isUploading}
                  onClick={handleToggleAudio}
                  className={`flex-1 px-8 py-5 border rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-3 ${isAudioPlaying ? 'border-red-500/50 text-red-400' : 'border-indigo-500/30 text-indigo-400 disabled:opacity-20'}`}
                 >
                   {isAudioPlaying ? <Square size={16} /> : <Play size={16}/>} 
                   {isAudioPlaying ? 'Stop' : t.testSignal}
                 </button>
                 <button 
                  disabled={isUploading}
                  onClick={saveAlertSignal} 
                  className="flex-1 px-8 py-5 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-xl disabled:opacity-50"
                 >
                   {t.saveSignal}
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default MissionHub;
