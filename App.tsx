
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, 
  Telescope, 
  PenTool, 
  Orbit, 
  LogOut, 
  ShieldCheck, 
  Bot,
  Cpu,
  Waves,
  BellRing,
  X,
  User as UserIcon,
  Settings
} from 'lucide-react';
import { ViewType, Task, JournalEntry, Wallpaper, Priority, Language, UserProfile } from './types';
import Dashboard from './components/Dashboard';
import MissionHub from './components/MissionHub';
import Journal from './components/Journal';
import Vault from './components/Vault';
import AIChat from './components/AIChat';
import AetherDock from './components/AetherDock';
import { translations } from './translations';
import { observeAuthState, logoutUser } from './services/firebaseAuth';
import { loadUserDefaultAudio, playAudioForUser } from './services/audioService';
import { getUserData, saveUserData, debounce } from './services/userDataManager';
import { User } from 'firebase/auth';

const App: React.FC = () => {
  const [view, setView] = useState<ViewType>('dashboard');
  const [isLocked, setIsLocked] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthInitializing, setIsAuthInitializing] = useState(true);
  const [isDataLoaded, setIsDataLoaded] = useState(false); 
  
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('nova_orbit_lang');
    return (saved as Language) || 'en';
  });
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [activeWallpaperId, setActiveWallpaperId] = useState<string | null>(null);
  const [userGlobalAudio, setUserGlobalAudio] = useState<string | 'default'>('default');
  
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeAlert, setActiveAlert] = useState<Task | null>(null);
  const alertIntervalRef = useRef<number | null>(null);

  const t = translations[language];

  useEffect(() => {
    localStorage.setItem('nova_orbit_lang', language);
  }, [language]);

  // 1. Auth Observer & Unified Cloud Restore
  useEffect(() => {
    const unsubscribe = observeAuthState(async (firebaseUser) => {
      if (firebaseUser && firebaseUser.emailVerified) {
        setUser(firebaseUser);
        setIsLocked(false);
        
        try {
          // Single source of truth: users/{uid}
          const cloudData = await getUserData(firebaseUser.uid);
          if (cloudData) {
            setTasks(cloudData.tasks || []);
            setJournals(cloudData.journals || []);
            setWallpapers(cloudData.wallpapers || []);
            setActiveWallpaperId(cloudData.activeWallpaperId || null);
            if (cloudData.language) setLanguage(cloudData.language);
            if (cloudData.audio?.url) setUserGlobalAudio(cloudData.audio.url);
          }
          setIsDataLoaded(true); // Signifies we have synced with the cloud
        } catch (err) {
          console.warn("Retrying neural link...");
        }
      } else {
        // Clear all state immediately to prevent ghost syncs from unauthenticated session
        setUser(null);
        setIsLocked(true);
        setIsDataLoaded(false);
        setTasks([]);
        setJournals([]);
        setWallpapers([]);
        setActiveWallpaperId(null);
        setUserGlobalAudio('default');
      }
      setIsAuthInitializing(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. PROTECTED AUTO-SAVE Logic
  const debouncedSave = useRef(
    debounce((uid: string, profile: UserProfile) => {
      saveUserData(uid, profile);
    }, 2000)
  ).current;

  useEffect(() => {
    // CRITICAL: isDataLoaded guard prevents empty local state from wiping cloud data
    if (user && user.uid && isDataLoaded && !isLocked) {
      debouncedSave(user.uid, {
        tasks,
        journals,
        wallpapers,
        activeWallpaperId,
        language,
        audio: {
          url: userGlobalAudio,
          enabled: true,
          updatedAt: new Date().toISOString()
        }
      });
    }
  }, [tasks, journals, wallpapers, activeWallpaperId, language, userGlobalAudio, user, isDataLoaded, isLocked]);

  useEffect(() => {
    if (isLocked) return;

    alertIntervalRef.current = window.setInterval(() => {
      const now = new Date();
      const currentDay = now.toISOString().split('T')[0];
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      setTasks(prevTasks => {
        let updated = false;
        const newTasks = prevTasks.map(task => {
          if (
            !task.completed && 
            task.date === currentDay && 
            task.time === currentTime && 
            !task.alertTriggered
          ) {
            updated = true;
            setActiveAlert(task);
            const signalToPlay = task.alertAudio && task.alertAudio !== 'default' 
              ? task.alertAudio 
              : userGlobalAudio;
            playAudioForUser(signalToPlay);
            return { ...task, alertTriggered: true };
          }
          return task;
        });
        return updated ? newTasks : prevTasks;
      });
    }, 15000); 

    return () => {
      if (alertIntervalRef.current) clearInterval(alertIntervalRef.current);
    };
  }, [isLocked, userGlobalAudio]);

  const activeWallpaper = useMemo(() => 
    wallpapers.find(w => w.id === activeWallpaperId), 
  [wallpapers, activeWallpaperId]);

  const handleNovaCommand = (command: { action: string; args: any }) => {
    if (command.action === 'setBackground') {
      const name = (command.args.wallpaperName || "").toLowerCase();
      if (name === 'default' || name === 'reset' || name === 'starfield') {
        setActiveWallpaperId(null);
        return;
      }
      const found = wallpapers.find(w => w.name.toLowerCase().includes(name));
      if (found) setActiveWallpaperId(found.id);
    }
  };

  const addWallpaper = (wp: Omit<Wallpaper, 'id' | 'createdAt'>) => {
    const newId = Math.random().toString(36).substring(7);
    const newWp: Wallpaper = {
      ...wp,
      id: newId,
      createdAt: new Date().toISOString()
    };
    setWallpapers(prev => [...prev, newWp]);
    return newId;
  };

  const deleteWallpaper = (id: string) => {
    setWallpapers(prev => prev.filter(w => w.id !== id));
    if (activeWallpaperId === id) setActiveWallpaperId(null);
  };

  const onAddTask = (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => {
    const newTask: Task = {
      ...task,
      id: Math.random().toString(36).substring(7),
      createdAt: new Date().toISOString(),
      completed: false,
      alertTriggered: false
    };
    setTasks(prev => [...prev, newTask]);
    return newTask;
  };

  const onUpdateTask = (id: string, updates: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const handleLogout = async () => {
    await logoutUser();
  };

  if (isAuthInitializing) {
    return (
      <div className="h-screen w-screen bg-[#020205] flex items-center justify-center">
        <Cpu className="text-indigo-500 animate-spin" size={40} />
      </div>
    );
  }

  if (isLocked) {
    return <Vault onUnlock={() => setIsLocked(false)} language={language} />;
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-transparent text-slate-100 overflow-hidden font-sans relative scanline">
      
      <div className="md:hidden flex items-center justify-between p-4 bg-black/40 backdrop-blur-xl border-b border-white/10 relative z-50">
         <div className="flex items-center gap-2">
           <Orbit className="text-indigo-400 w-6 h-6 animate-spin-slow" />
           <h1 className="text-sm font-black uppercase tracking-tighter text-white">Nova Orbit</h1>
         </div>
         <div className="flex gap-1.5">
            {(['en', 'hi', 'hinglish'] as Language[]).map(lang => (
               <button 
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`text-[7px] font-black uppercase px-2 py-1 rounded border transition-all ${language === lang ? 'bg-indigo-600 border-indigo-500 text-white shadow-[0_0_100px_rgba(99,102,241,0.3)]' : 'border-white/5 text-slate-500 bg-white/5'}`}
               >
                 {lang === 'hinglish' ? 'HNG' : lang.toUpperCase()}
               </button>
            ))}
         </div>
      </div>

      {activeAlert && (
        <div className="fixed inset-0 z-[300] bg-red-950/40 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in zoom-in duration-500">
           <div className="w-full max-w-lg bg-[#0c0c16] border-2 border-red-500 rounded-[3rem] p-10 space-y-8 shadow-[0_0_100px_rgba(239,68,68,0.3)] text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none" />
              <div className="mx-auto w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/30 mb-4">
                 <BellRing className="text-red-500 animate-bounce" size={40} />
              </div>
              <div className="space-y-2">
                 <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Mission Alert</h2>
                 <p className="text-red-400 text-xs font-black uppercase tracking-[0.4em] font-mono">Neural Signal Triggered</p>
              </div>
              <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                 <h3 className="text-xl font-bold text-slate-200">{activeAlert.title}</h3>
                 <p className="text-indigo-400 font-mono text-[10px] mt-2 uppercase tracking-widest">{activeAlert.time} | Protocol Active</p>
              </div>
              <button 
                onClick={() => setActiveAlert(null)}
                className="w-full py-5 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-[0.4em] hover:bg-red-500 hover:text-white transition-all shadow-xl flex items-center justify-center gap-3"
              >
                <X size={18} /> Acknowledge Mission
              </button>
           </div>
        </div>
      )}

      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none transition-all duration-1000">
        {activeWallpaper ? (
          <div className="absolute inset-0 animate-in fade-in duration-1000">
            {activeWallpaper.type === 'video' ? (
              <video autoPlay loop muted playsInline key={activeWallpaper.data} className="absolute w-full h-full object-cover opacity-40 grayscale-[0.2]">
                <source src={activeWallpaper.data} />
              </video>
            ) : (
              <div className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 grayscale-[0.2]" style={{ backgroundImage: `url(${activeWallpaper.data})` }} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#020205] via-transparent to-[#020205]/40" />
            <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" />
          </div>
        ) : (
          <div className="absolute inset-0 animate-in fade-in duration-1000" />
        )}
      </div>

      <nav className="hidden md:flex w-72 border-r border-white/5 bg-black/40 backdrop-blur-3xl flex-col z-50 relative shrink-0">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />
        <div className="p-8 mb-6 flex items-center gap-4 relative">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-indigo-900 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.4)] ring-1 ring-white/20">
            <Orbit className="text-white w-7 h-7 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-lg font-black uppercase tracking-tighter leading-none text-white">Nova Orbit</h1>
            <span className="text-[10px] text-indigo-400 font-black uppercase tracking-[0.3em] font-mono">Mission Prime</span>
          </div>
        </div>

        <div className="flex-1 px-4 space-y-2 relative">
          <NavItem active={view === 'dashboard'} onClick={() => setView('dashboard')} icon={<LayoutDashboard size={20} />} label={t.sidebar.dashboard} />
          <NavItem active={view === 'missionHub'} onClick={() => setView('missionHub')} icon={<Telescope size={20} />} label={t.sidebar.missionHub} />
          <NavItem active={view === 'journal'} onClick={() => setView('journal')} icon={<PenTool size={20} />} label={t.sidebar.journal} />
          <NavItem active={view === 'aether'} onClick={() => setView('aether')} icon={<Waves size={20} />} label={t.sidebar.aether} />
          
          <div className="pt-6 pb-2 px-6">
            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{t.sidebar.dialect}</span>
          </div>
          <div className="px-4 space-y-1">
             {(['en', 'hi', 'hinglish'] as Language[]).map(lang => (
               <button 
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`w-full text-left px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${language === lang ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.2)]' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
               >
                 {lang === 'en' ? 'EN-US' : lang === 'hi' ? 'HI-IN' : 'HI-NG'}
               </button>
             ))}
          </div>
        </div>

        <div className="p-6 mt-auto border-t border-white/5 relative bg-black/20">
          <div className="flex flex-col gap-2 p-3 bg-white/[0.02] rounded-xl border border-white/5 mb-4 overflow-hidden">
             <div className="flex items-center gap-2">
               <UserIcon size={12} className="text-indigo-400" />
               <span className="text-[8px] font-black text-slate-300 uppercase font-mono truncate max-w-[180px]">{user?.email}</span>
             </div>
             <div className="flex items-center gap-2">
               <ShieldCheck size={12} className="text-emerald-500" />
               <span className="text-[9px] font-black text-slate-400 uppercase font-mono">{t.sidebar.secure}</span>
             </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-4 text-slate-500 hover:text-white rounded-xl transition-all text-xs font-black uppercase tracking-[0.2em]">
            <LogOut size={16} />
            <span>{t.sidebar.endSession}</span>
          </button>
        </div>
      </nav>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-black/80 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around px-2 py-3 shadow-2xl">
        <MobileNavItem active={view === 'dashboard'} onClick={() => setView('dashboard')} icon={<LayoutDashboard size={20} />} />
        <MobileNavItem active={view === 'missionHub'} onClick={() => setView('missionHub')} icon={<Telescope size={20} />} />
        <div className="relative">
          <button 
            onClick={() => setIsChatOpen(true)}
            className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.4)] -mt-12 border-2 border-black active:scale-90 transition-transform"
          >
            <Bot size={24} />
          </button>
        </div>
        <MobileNavItem active={view === 'journal'} onClick={() => setView('journal')} icon={<PenTool size={20} />} />
        <MobileNavItem active={view === 'aether'} onClick={() => setView('aether')} icon={<Waves size={20} />} />
      </nav>

      <main className="flex-1 relative overflow-y-auto scrollbar-hide z-10 pb-28 md:pb-0">
        <div className="p-5 md:p-10 lg:p-16 max-w-7xl mx-auto min-h-full">
          {view === 'dashboard' && <Dashboard tasks={tasks} journals={journals} onSwitchView={setView} onToggleTask={(id) => onUpdateTask(id, { completed: !tasks.find(t=>t.id===id)?.completed })} language={language} />}
          {view === 'missionHub' && <MissionHub tasks={tasks} onAddTask={onAddTask} onUpdateTask={onUpdateTask} onDeleteTask={(id) => setTasks(prev => prev.filter(t => t.id !== id))} language={language} />}
          {view === 'journal' && <Journal entries={journals} onAddEntry={(e) => setJournals(p => [{...e, id: Math.random().toString(36).substring(7), starDate: `STAR-${(Date.now()/10000000).toFixed(4)}`, createdAt: new Date().toISOString()}, ...p])} onDeleteEntry={(id) => setJournals(p => p.filter(j => j.id !== id))} language={language} />}
          {view === 'aether' && <AetherDock wallpapers={wallpapers} activeId={activeWallpaperId} onUpload={addWallpaper} onSelect={setActiveWallpaperId} onDelete={deleteWallpaper} language={language} />}
        </div>
        
        <button 
          onClick={() => setIsChatOpen(true)}
          className={`hidden md:flex fixed bottom-10 right-10 w-16 h-16 bg-white rounded-full shadow-[0_0_50px_rgba(255,255,255,0.3)] items-center justify-center text-black z-[100] hover:scale-110 active:scale-95 transition-all ring-2 ring-white/20 border-4 border-black ${isChatOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
        >
          <Bot size={32} />
        </button>

        {isChatOpen && <AIChat 
            onClose={() => setIsChatOpen(false)} 
            tasks={tasks} 
            wallpapers={wallpapers} 
            onCommand={handleNovaCommand} 
            onAddWallpaper={addWallpaper} 
            language={language} 
          />}
      </main>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-5 px-6 py-4 rounded-xl transition-all group relative overflow-hidden ${active ? 'text-white' : 'text-slate-500 hover:text-slate-200 hover:bg-white/5'}`}>
    {active && <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/20 to-transparent border-l-4 border-indigo-500" />}
    <span className={`relative z-10 transition-all ${active ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.8)]' : ''}`}>{icon}</span>
    <span className="relative z-10 font-black text-[10px] uppercase tracking-[0.2em]">{label}</span>
  </button>
);

const MobileNavItem: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode }> = ({ active, onClick, icon }) => (
  <button onClick={onClick} className={`p-4 rounded-xl transition-all flex items-center justify-center ${active ? 'text-indigo-400 bg-white/5' : 'text-slate-500'}`}>{icon}</button>
);

export default App;
