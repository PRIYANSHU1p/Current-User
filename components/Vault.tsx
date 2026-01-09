
import React, { useState, useEffect } from 'react';
import { Orbit, Lock, Cpu, ShieldCheck, Mail, Key, UserPlus, RefreshCw, AlertTriangle, ArrowLeft, ShieldAlert } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../translations';
import { loginUser, signUpUser, resetPassword, resendVerification, translateAuthError } from '../services/firebaseAuth';

interface VaultProps {
  onUnlock: () => void;
  language: Language;
}

type AuthMode = 'login' | 'signup' | 'forgot';

const Vault: React.FC<VaultProps> = ({ onUnlock, language }) => {
  const t = translations[language].vault;
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lockoutTime, setLockoutTime] = useState<number>(0);

  const clearStates = () => {
    setError(null);
    setMessage(null);
  };

  useEffect(() => {
    if (lockoutTime <= 0) return;
    const timer = setInterval(() => {
      setLockoutTime(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTime > 0) return;

    clearStates();
    setIsProcessing(true);

    try {
      if (mode === 'login') {
        const user = await loginUser(email, password);
        if (user.emailVerified) {
          onUnlock();
        } else {
          setError("Awaiting Email Verification. Check your subspace inbox.");
        }
      } else if (mode === 'signup') {
        await signUpUser(email, password);
        setMessage("Neural Link Initialized. Please verify your email before login.");
        setMode('login');
      } else if (mode === 'forgot') {
        await resetPassword(email);
        setMessage("Recovery signal transmitted to your ID.");
        setMode('login');
      }
    } catch (err: any) {
      if (err.code === 'auth/too-many-requests') {
        setLockoutTime(60);
        setError("Security Protocol: Terminal locked due to excessive failed attempts.");
      } else {
        setError(translateAuthError(err.code));
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#020205] flex flex-col items-center justify-center p-10 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-indigo-600/5 rounded-full blur-[180px]" />
      </div>

      <div className="relative z-10 w-full max-w-xl text-center space-y-12 animate-in fade-in zoom-in duration-1000">
        <div className="space-y-6">
          <div className="relative mx-auto w-20 h-20">
             <div className="relative w-20 h-20 bg-gradient-to-br from-indigo-500 to-indigo-900 rounded-[2rem] flex items-center justify-center shadow-2xl ring-2 ring-white/20">
               <Orbit size={40} className="text-white animate-spin-slow" />
             </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter leading-none">{t.title}</h2>
            <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.5em] font-mono">
              {lockoutTime > 0 ? 'SECURITY OVERRIDE ACTIVE' : mode === 'login' ? t.awaiting : mode === 'signup' ? 'Uplink Registration' : 'Signal Recovery'}
            </p>
          </div>
        </div>

        <div className={`p-8 md:p-12 bg-black/40 border transition-colors duration-500 ${lockoutTime > 0 ? 'border-red-500/30' : 'border-white/10'} rounded-[3rem] backdrop-blur-3xl ring-1 ring-white/5 space-y-8 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden`}>
          {isProcessing && (
            <div className="absolute inset-0 z-50 bg-indigo-600/10 flex flex-col items-center justify-center backdrop-blur-md">
               <RefreshCw className="text-indigo-400 animate-spin mb-4" size={48} />
               <span className="text-[12px] font-black text-indigo-400 uppercase tracking-[0.4em] font-mono">Processing...</span>
            </div>
          )}

          <div className="flex items-center gap-4 justify-center text-slate-500 font-black text-[9px] uppercase tracking-[0.4em] font-mono">
            {lockoutTime > 0 ? (
              <div className="flex items-center gap-2 text-red-500 animate-pulse">
                <ShieldAlert size={18} /> PROTOCOL: LOCKOUT ACTIVE
              </div>
            ) : (
              <>
                <ShieldCheck size={18} className="text-emerald-500" /> {t.bioActive}
              </>
            )}
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-[10px] font-black uppercase tracking-widest text-left">
              <AlertTriangle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-3 text-emerald-400 text-[10px] font-black uppercase tracking-widest text-left">
              <ShieldCheck size={16} className="shrink-0" />
              <span>{message}</span>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative group">
              <Mail className={`absolute left-6 top-1/2 -translate-y-1/2 transition-colors ${lockoutTime > 0 ? 'text-red-900' : 'text-slate-700 group-focus-within:text-indigo-500'}`} size={18} />
              <input 
                required
                disabled={lockoutTime > 0}
                type="email" 
                placeholder="NEURAL ID (EMAIL)" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={`w-full bg-white/[0.02] border rounded-2xl pl-16 pr-8 py-5 text-indigo-400 font-black focus:outline-none transition-all placeholder:text-slate-800 text-sm tracking-widest ${lockoutTime > 0 ? 'border-red-900/50 opacity-20 cursor-not-allowed' : 'border-white/10 focus:border-indigo-500/50'}`} 
              />
            </div>

            {mode !== 'forgot' && (
              <div className="relative group">
                <Key className={`absolute left-6 top-1/2 -translate-y-1/2 transition-colors ${lockoutTime > 0 ? 'text-red-900' : 'text-slate-700 group-focus-within:text-indigo-500'}`} size={18} />
                <input 
                  required
                  disabled={lockoutTime > 0}
                  type="password" 
                  placeholder="ACCESS KEY" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={`w-full bg-white/[0.02] border rounded-2xl pl-16 pr-8 py-5 text-indigo-400 font-black focus:outline-none transition-all placeholder:text-slate-800 text-sm tracking-widest ${lockoutTime > 0 ? 'border-red-900/50 opacity-20 cursor-not-allowed' : 'border-white/10 focus:border-indigo-500/50'}`} 
                />
              </div>
            )}

            <button 
              type="submit" 
              disabled={lockoutTime > 0}
              className={`w-full py-5 rounded-2xl font-black text-xs uppercase tracking-[0.4em] transition-all flex items-center justify-center gap-3 active:scale-95 shadow-xl ${lockoutTime > 0 ? 'bg-red-950 text-red-500 border border-red-500/20 cursor-not-allowed' : 'bg-white text-black hover:bg-indigo-500 hover:text-white'}`}
            >
              {lockoutTime > 0 ? (
                <>
                  <ShieldAlert size={16} /> LOCKOUT: {lockoutTime}S
                </>
              ) : (
                <>
                  {mode === 'login' ? <Lock size={16} /> : mode === 'signup' ? <UserPlus size={16} /> : <RefreshCw size={16} />} 
                  {mode === 'login' ? t.initiate : mode === 'signup' ? 'INITIATE UPLINK' : 'TRANSMIT SIGNAL'}
                </>
              )}
            </button>
          </form>

          <div className="flex flex-col gap-4 pt-4">
            <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-widest font-mono">
              {mode === 'login' ? (
                <>
                  <button onClick={() => !lockoutTime && setMode('forgot')} disabled={lockoutTime > 0} className={`transition-colors ${lockoutTime > 0 ? 'text-slate-800' : 'text-slate-600 hover:text-indigo-400'}`}>Key Lost?</button>
                  <button onClick={() => !lockoutTime && setMode('signup')} disabled={lockoutTime > 0} className={`flex items-center gap-1 transition-all ${lockoutTime > 0 ? 'text-slate-800' : 'text-indigo-500 hover:text-indigo-400'}`}>New Command Unit <UserPlus size={10} /></button>
                </>
              ) : (
                <button onClick={() => setMode('login')} className="text-slate-600 hover:text-white transition-colors flex items-center gap-2">
                  <ArrowLeft size={10} /> Return to Terminal
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Vault;
