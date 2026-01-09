
import React, { useMemo, useState, useEffect } from 'react';
import { Task, JournalEntry, ViewType, Language } from '../types';
import { Activity, Stars, Calendar, CheckCircle2, Moon, Zap } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';
import { translations } from '../translations';

interface DashboardProps {
  tasks: Task[];
  journals: JournalEntry[];
  onSwitchView: (view: ViewType) => void;
  onToggleTask: (id: string) => void;
  language: Language;
}

const Dashboard: React.FC<DashboardProps> = ({ tasks, journals, onSwitchView, onToggleTask, language }) => {
  const t = translations[language].dashboard;
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  
  // Guard for chart rendering to prevent width(-1) warnings
  const [isChartReady, setIsChartReady] = useState(false);
  useEffect(() => {
    // Only flag chart as ready after mount to ensure DOM is measured
    setIsChartReady(true);
  }, []);

  const stats = useMemo(() => {
    const todayTasks = tasks.filter(t => t.date === todayStr);
    const total = todayTasks.length;
    const completed = todayTasks.filter(t => t.completed).length;
    const efficiency = total > 0 ? Math.round((completed / total) * 100) : 0;

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();
    
    const chartData = last7Days.map(date => ({
      name: date.split('-').slice(1).join('/'),
      completed: tasks.filter(t => t.date === date && t.completed).length
    }));

    return { total, completed, efficiency, chartData };
  }, [tasks, todayStr]);

  const displayTasks = useMemo(() => {
    const todayTasks = tasks.filter(t => t.date === todayStr);
    const incomplete = todayTasks.filter(t => !t.completed);
    const completed = todayTasks.filter(t => t.completed).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return [...incomplete, ...completed].slice(0, 4);
  }, [tasks, todayStr]);

  return (
    <div className="space-y-10 md:space-y-16 animate-in slide-in-from-bottom-12 duration-1000">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 md:gap-10">
        <div className="space-y-4 md:space-y-6 w-full lg:w-auto">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full w-fit">
               <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
               <span className="text-indigo-400 text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] font-mono">{t.status}</span>
            </div>
          </div>
          <h2 className="text-4xl md:text-7xl lg:text-8xl font-black text-white tracking-tighter uppercase leading-[0.9]">{t.title}</h2>
          <div className="flex items-center gap-3 text-slate-500 font-black text-[9px] md:text-xs uppercase tracking-[0.3em] font-mono">
            <Calendar size={14} className="text-indigo-500" />
            {new Date().toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
        
        <div className="w-full lg:w-96 p-6 md:p-8 bg-black/40 border border-white/10 rounded-[2rem] md:rounded-[2.5rem] space-y-4 backdrop-blur-3xl relative overflow-hidden ring-1 ring-white/5">
          <div className="absolute top-0 right-0 p-6 md:p-10 opacity-[0.03] pointer-events-none"><Zap size={100} /></div>
          <div className="flex justify-between items-center relative z-10">
            <span className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400 font-mono">{t.integrity} (Today)</span>
            <span className="text-2xl md:text-3xl font-black text-white font-mono">{stats.efficiency}%</span>
          </div>
          <div className="h-2.5 md:h-3 bg-white/5 rounded-full overflow-hidden relative z-10">
            <div className="h-full bg-gradient-to-r from-indigo-700 to-cyan-400 transition-all duration-1000" style={{ width: `${stats.efficiency}%` }} />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 lg:gap-10">
        <section className="lg:col-span-2 bg-black/30 border border-white/10 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 space-y-6 md:space-y-8 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-lg md:text-2xl font-black uppercase tracking-tight text-white">{t.velocity}</h3>
            <Activity size={20} className="text-indigo-500" />
          </div>
          
          <div className="h-40 md:h-64 lg:h-72 w-full min-h-[160px] md:min-h-[256px]">
            {isChartReady ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 8 }} />
                  <Tooltip cursor={{fill: 'rgba(255,255,255,0.02)'}} contentStyle={{ backgroundColor: 'rgba(2, 2, 5, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '10px' }} />
                  <Bar dataKey="completed" radius={[4, 4, 0, 0]} barSize={25}>
                    {stats.chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={index === stats.chartData.length - 1 ? '#6366f1' : '#1e1b4b'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                 <div className="w-8 h-8 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
              </div>
            )}
          </div>
        </section>

        <section className="bg-gradient-to-br from-indigo-950/20 to-black/60 border border-white/10 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-4">
            <div className="w-12 h-12 md:w-16 md:h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-indigo-400"><CheckCircle2 size={24} /></div>
            <h3 className="text-2xl md:text-4xl font-black uppercase tracking-tighter text-white">{t.briefing} (Today)</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 mt-8">
            <div className="p-4 bg-white/[0.03] border border-white/5 rounded-2xl flex justify-between items-center transition-colors hover:bg-white/[0.06]">
              <span className="text-[9px] md:text-[10px] font-black text-slate-500 uppercase font-mono">{t.openNodes}</span>
              <span className="text-xl md:text-2xl font-black font-mono text-white">{stats.total}</span>
            </div>
            <div className="p-4 bg-white/[0.03] border border-white/5 rounded-2xl flex justify-between items-center transition-colors hover:bg-white/[0.06]">
              <span className="text-[9px] md:text-[10px] font-black text-slate-500 uppercase font-mono">{t.closedNodes}</span>
              <span className="text-xl md:text-2xl font-black font-mono text-emerald-500">{stats.completed}</span>
            </div>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 lg:gap-10">
        <section className="bg-black/20 border border-white/10 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 lg:p-12 space-y-6 overflow-hidden">
          <h3 className="text-lg md:text-2xl font-black uppercase tracking-tight text-white">{t.activeFeed} (Today)</h3>
          <div className="space-y-3">
            {displayTasks.length > 0 ? displayTasks.map(task => (
              <div key={task.id} className="flex items-center gap-3 p-4 bg-white/[0.02] rounded-2xl border border-white/5 hover:bg-white/[0.05] transition-all group cursor-pointer" onClick={() => onToggleTask(task.id)}>
                <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${task.completed ? 'bg-indigo-600 border-indigo-600' : 'border-slate-800 group-hover:border-indigo-500/50'}`}>
                  {task.completed && <CheckCircle2 size={12} className="text-white" />}
                </div>
                <div className="flex flex-col truncate">
                  <span className={`text-xs md:text-sm font-bold truncate ${task.completed ? 'line-through text-slate-700' : 'text-slate-200'}`}>{task.title}</span>
                  <span className="text-[8px] font-mono text-slate-600 uppercase tracking-widest">{task.time}</span>
                </div>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center py-10 text-slate-700 opacity-20">
                <Activity size={32} className="mb-2" />
                <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest">No Missions Today</span>
              </div>
            )}
          </div>
        </section>

        <section className="bg-black/20 border border-white/10 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 lg:p-12 space-y-6 overflow-hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-lg md:text-2xl font-black uppercase tracking-tight text-white">{t.logBrief}</h3>
            <Stars size={18} className="text-indigo-400" />
          </div>
          {journals[0] ? (
            <div className="space-y-4">
              <p className="text-[9px] md:text-[10px] font-mono text-indigo-400 uppercase tracking-widest">{journals[0].starDate}</p>
              <h4 className="text-lg md:text-xl font-black text-white uppercase tracking-tight line-clamp-1">{journals[0].title}</h4>
              <p className="text-xs md:text-sm text-slate-400 line-clamp-3 md:line-clamp-4 leading-relaxed font-medium">{journals[0].content}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-slate-700 gap-2">
               <Moon size={32} className="opacity-20" />
               <p className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.4em]">{t.empty}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
