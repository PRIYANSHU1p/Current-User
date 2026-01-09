
import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Bot, RefreshCcw, Image as ImageIcon, Activity, Mic, MicOff, CloudUpload, AlertCircle } from 'lucide-react';
import { ChatMessage, Task, Wallpaper, Language } from '../types';
import { chatWithNova, generateAetherVisual } from '../services/geminiService';
import { translations } from '../translations';
import { uploadToNeuralStorage } from '../services/storageService';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface AIChatProps {
  onClose: () => void;
  tasks: Task[];
  wallpapers: Wallpaper[];
  onCommand: (command: { action: string; args: any }) => void;
  onAddWallpaper: (wp: Omit<Wallpaper, 'id' | 'createdAt'>) => string;
  language: Language;
}

const AIChat: React.FC<AIChatProps> = ({ onClose, tasks, wallpapers, onCommand, onAddWallpaper, language }) => {
  const t = translations[language].chat;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isUplinking, setIsUplinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading, isGeneratingImage, isUplinking]);

  const initSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result: any) => result.transcript)
          .join('');
        setInput(transcript);
        setMicError(null);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        setMicError(`Signal Interference.`);
      };

      recognitionRef.current = recognition;
    }
  };

  useEffect(() => {
    initSpeechRecognition();
    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
    };
  }, [language]);

  const toggleListening = (e: React.MouseEvent) => {
    e.preventDefault(); 
    setMicError(null);
    if (!recognitionRef.current) initSpeechRecognition();
    if (!recognitionRef.current) {
      setMicError(t.micError);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        setIsListening(true);
        recognitionRef.current.start();
      } catch (err) {
        recognitionRef.current.abort();
        setTimeout(() => recognitionRef.current.start(), 100);
      }
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading || isGeneratingImage || isUplinking) return;
    const userMessage = input;
    setInput('');
    setMicError(null);
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));
      const availableNames = wallpapers.map(w => w.name).concat(['Default', 'Reset', 'Starfield']);
      const response = await chatWithNova(history, userMessage, availableNames, language);
      
      if (response.functionCalls && response.functionCalls.length > 0) {
        for (const fc of response.functionCalls) {
          if (fc.name === 'setBackground') {
            onCommand({ action: 'setBackground', args: fc.args });
            setMessages(prev => [...prev, { role: 'assistant', content: language === 'hi' ? `स्वीकृत, कमांडर। पर्यावरण को पुनः कॉन्फ़िगर किया जा रहा है: "${fc.args.wallpaperName}"` : language === 'hinglish' ? `Theek hai Commander, background change kar raha hoon: "${fc.args.wallpaperName}"` : `Acknowledged, Commander. Reconfiguring interface to: "${fc.args.wallpaperName}"` }]);
          } else if (fc.name === 'generateImage') {
            let base64ImageData = null;
            
            // ATOMIC STEP 1: Generation
            try {
              setIsGeneratingImage(true);
              base64ImageData = await generateAetherVisual(fc.args.prompt);
            } catch (genErr) {
              console.error("AI Generation Error:", genErr);
            } finally {
              setIsGeneratingImage(false);
            }
            
            // ATOMIC STEP 2: Storage Uplink (Unified Blob Flow)
            if (base64ImageData) {
              try {
                setIsUplinking(true);
                const storageUrl = await uploadToNeuralStorage('ai_visuals', base64ImageData);
                
                onAddWallpaper({
                  name: fc.args.name || "AI Generated",
                  data: storageUrl,
                  type: 'image'
                });
                
                onCommand({ action: 'setBackground', args: { wallpaperName: fc.args.name } });
                setMessages(prev => [...prev, { role: 'assistant', content: t.success }]);
              } catch (upErr: any) {
                setMessages(prev => [...prev, { role: 'assistant', content: `Neural link failed: ${upErr.message}` }]);
              } finally {
                setIsUplinking(false);
              }
            } else {
              setMessages(prev => [...prev, { role: 'assistant', content: t.error }]);
            }
          }
        }
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: response.text || "Signal interrupted." }]);
      }
    } catch (error: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Core malfunction: ${error.message}` }]);
    } finally {
      // MASTER RESET: Ensures UI recovery regardless of exit point
      setIsUplinking(false);
      setIsGeneratingImage(false);
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 md:inset-auto md:bottom-10 md:right-10 z-[200] flex items-end md:items-stretch justify-center animate-in fade-in slide-in-from-bottom-10">
      <div className="bg-[#0c0c16]/98 md:bg-[#0c0c16]/95 border-t md:border border-white/10 w-full md:w-[440px] h-[100dvh] md:h-[700px] md:rounded-[3rem] shadow-2xl flex flex-col overflow-hidden backdrop-blur-3xl ring-1 ring-white/10">
         <div className="px-6 py-5 md:px-8 md:py-8 bg-gradient-to-r from-indigo-900 to-indigo-950 flex items-center justify-between text-white shrink-0 shadow-xl relative z-20">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 backdrop-blur-md">
                <Bot className="w-5 h-5 md:w-6 md:h-6 text-indigo-300" />
              </div>
              <div>
                <h3 className="font-black text-lg md:text-xl tracking-tight uppercase leading-none">Nova Core</h3>
                <span className="text-[7px] md:text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400 font-mono mt-1 block">Tactical Link: Online</span>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24} /></button>
         </div>

         <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-hide bg-black/40 relative">
            {messages.length === 0 && (
              <div className="bg-indigo-500/5 border border-indigo-500/20 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] rounded-tl-none text-xs md:text-sm text-slate-300 border-l-4 border-l-indigo-500 leading-relaxed italic">
                {t.welcome}
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={`msg-${i}`} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-4 md:p-5 rounded-2xl md:rounded-[2rem] text-xs md:text-sm max-w-[85%] md:max-w-[90%] font-medium leading-relaxed ${msg.role === 'user' ? 'bg-indigo-600/90 text-white rounded-tr-none shadow-lg' : 'bg-white/[0.04] border border-white/10 text-slate-200 rounded-tl-none backdrop-blur-md'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            
            {isGeneratingImage && (
              <div className="flex justify-start animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 space-y-3 max-w-[85%]">
                   <div className="flex items-center gap-3">
                      <ImageIcon className="animate-pulse" size={18} />
                      <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] font-mono">{t.generating}</span>
                   </div>
                   <div className="h-1 bg-white/5 rounded-full overflow-hidden w-32 md:w-40">
                      <div className="h-full bg-indigo-500 animate-[loading_2s_ease-in-out_infinite]" />
                   </div>
                </div>
              </div>
            )}

            {isUplinking && (
              <div className="flex justify-start animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 space-y-3 max-w-[85%]">
                   <div className="flex items-center gap-3">
                      <CloudUpload className="animate-bounce" size={18} />
                      <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] font-mono">Neural Storage Uplink...</span>
                   </div>
                   <p className="text-[9px] font-bold opacity-60">Uplink deadline: 15 seconds.</p>
                </div>
              </div>
            )}

            {isLoading && !isGeneratingImage && !isUplinking && (
              <div className="flex justify-start"><Activity className="text-indigo-500 animate-spin opacity-40" size={18} /></div>
            )}

            {micError && (
              <div className="sticky bottom-0 mx-auto w-fit bg-red-500/10 border border-red-500/30 px-4 py-2 rounded-full flex items-center gap-2 text-[10px] font-black uppercase text-red-400 backdrop-blur-md animate-in slide-in-from-bottom-2">
                <AlertCircle size={14} />
                {micError}
              </div>
            )}
         </div>

         <div className="p-4 md:p-8 border-t border-white/10 flex gap-3 bg-[#05050a]/90 backdrop-blur-md pb-10 md:pb-8">
            <button 
              type="button"
              onClick={toggleListening}
              className={`w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center transition-all shrink-0 border border-white/10 shadow-lg ${isListening ? 'bg-indigo-900 text-indigo-300' : 'bg-white/[0.03] text-slate-500 hover:text-white'}`}
            >
              {isListening ? <Mic className="animate-pulse" size={20} /> : <MicOff size={20} />}
            </button>
            <input 
              type="text" 
              inputMode="text"
              value={input} 
              onChange={e => setInput(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && handleSend()} 
              placeholder={isListening ? t.listening : t.placeholder} 
              className={`flex-1 bg-white/[0.03] border border-white/10 rounded-xl md:rounded-2xl px-5 md:px-6 py-3.5 md:py-4 text-xs md:text-sm outline-none text-white focus:border-indigo-500/50 transition-all ${isListening ? 'placeholder:text-indigo-500/50' : 'placeholder:text-slate-700'}`} 
            />
            <button 
              type="button"
              disabled={isLoading || isGeneratingImage || isUplinking || !input.trim()} 
              onClick={(e) => { e.preventDefault(); handleSend(); }} 
              className="bg-white text-black w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center hover:bg-indigo-500 hover:text-white transition-all disabled:opacity-10 active:scale-90 shadow-lg shrink-0"
            >
               {isLoading || isGeneratingImage || isUplinking ? <RefreshCcw size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
         </div>
      </div>
      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default AIChat;
