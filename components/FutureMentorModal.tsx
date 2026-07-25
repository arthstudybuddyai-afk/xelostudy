import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, RefreshCw, Cpu, Flame, Compass, HelpCircle } from 'lucide-react';
import { getFutureYouChatResponse, ChatMessage } from '../services/geminiService';
import { StudentProfile } from '../types';

interface FutureMentorModalProps {
  profile: StudentProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onAddXP?: (amount: number) => void;
}

const STARTER_PROMPTS = [
  { text: "🧬 How did we ace our toughest exams?", icon: Flame, color: "text-amber-400 bg-amber-500/10" },
  { text: "🧘 How did we beat study procrastination?", icon: Cpu, color: "text-teal-400 bg-teal-500/10" },
  { text: "🚀 What does our life look like in 10 years?", icon: Compass, color: "text-sky-400 bg-sky-500/10" },
];

export const FutureMentorModal: React.FC<FutureMentorModalProps> = ({ profile, isOpen, onClose, onAddXP }) => {
  const studentName = profile?.name || 'Academic Hero';
  const gradeLevel = profile?.gradeLevel || 'Grade 9';
  const emailSubKey = profile?.email || 'default';

  // Persistence local storage key
  const historyKey = `xelo_future_chat_history_v2_${emailSubKey}`;

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isAIThinking, setIsAIThinking] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load chat history on mount/open
  useEffect(() => {
    if (isOpen) {
      const savedHistory = localStorage.getItem(historyKey);
      if (savedHistory) {
        setChatHistory(JSON.parse(savedHistory));
      } else {
        setChatHistory([]);
      }
    }
  }, [isOpen, historyKey]);

  // Clean scroll to bottom
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [chatHistory, isAIThinking, isOpen]);

  if (!isOpen) return null;

  // Local fallback responder if API fails (e.g., quota exceeded)
  const getOfflineFallbackResponse = (userMsg: string): string => {
    const msg = userMsg.toLowerCase();
    if (msg.includes('exam') || msg.includes('test') || msg.includes('study') || msg.includes('pass') || msg.includes('fail') || msg.includes('ace')) {
      return `Oh, I remember exactly how stressful those exams felt! Here is a secret from our graduation week: those consistent, deep focus sprints you are doing right now on XeloStudy are what actually saved us. We ended up mastering active recall and spaced repetition. Take it one topic at a time—I can promise you we came out on top with flying colors! 🎓✨`;
    }
    if (msg.includes('procrastinate') || msg.includes('distract') || msg.includes('focus') || msg.includes('lazy') || msg.includes('phone') || msg.includes('beat')) {
      return `Ah, our old nemesis—distraction! To be completely honest, we beat it by starting small, using Xelo's customizable study tools, and placing our phone in another room during high-intensity sessions. Every single 25-minute focus session you complete today is directly wiring our brain for success. Let's conquer this next stretch together! 🧘⚡`;
    }
    if (msg.includes('10 years') || msg.includes('life') || msg.includes('job') || msg.includes('work') || msg.includes('career') || msg.includes('future') || msg.includes('dream')) {
      return `Where are we in 10 years? Let's just say we built something absolutely spectacular! The exact technical topics and study habits you are finding challenging today turned out to be the exact superpowers we needed to unlock our dream career. Every hour of effort you invest today is paying dividends in the future. We are so proud of you! 🚀🌌`;
    }
    return `Hey there! I am speaking to you directly through our timeline. Even when the space-time continuum's connection is slightly fuzzy, my core guidance remains: the discipline you are practicing today is laying the golden bricks for where we are standing right now. Tell me, what topic are we focusing on today? Let's master it! 🔮`;
  };

  const processSendMessage = async (textToSend: string) => {
    if (isAIThinking) return;

    const userMessage = textToSend.trim();
    setChatInput('');
    setIsAIThinking(true);

    const updatedHistory: ChatMessage[] = [...chatHistory, { role: 'user', text: userMessage }];
    setChatHistory(updatedHistory);
    localStorage.setItem(historyKey, JSON.stringify(updatedHistory));

    try {
      // Fetch response from Future You
      const reply = await getFutureYouChatResponse(
        studentName,
        gradeLevel,
        "Daily Motivation & Dream Achievements",
        chatHistory,
        userMessage
      );

      const nextHistory: ChatMessage[] = [...updatedHistory, { role: 'model', text: reply }];
      setChatHistory(nextHistory);
      localStorage.setItem(historyKey, JSON.stringify(nextHistory));

      if (onAddXP) {
        onAddXP(15);
      }
    } catch (err) {
      console.warn("Future Self API limit hit. Switching to local time-capsule fallback.", err);
      // Beautiful seamless fallback if API limits are exceeded
      await new Promise(resolve => setTimeout(resolve, 1200)); // natural typing delay
      const offlineReply = getOfflineFallbackResponse(userMessage);
      const nextHistory: ChatMessage[] = [...updatedHistory, { role: 'model', text: offlineReply }];
      setChatHistory(nextHistory);
      localStorage.setItem(historyKey, JSON.stringify(nextHistory));

      if (onAddXP) {
        onAddXP(15);
      }
    } finally {
      setIsAIThinking(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    processSendMessage(chatInput);
  };

  const handleClearHistory = () => {
    if (window.confirm("Do you want to clear your conversation timeline with Future You?")) {
      localStorage.removeItem(historyKey);
      setChatHistory([]);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Immersive deep space/cyber backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity" 
        onClick={onClose}
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-slate-900 text-slate-100 w-full max-w-2xl rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(139,92,246,0.15)] border border-violet-500/20 flex flex-col h-[85vh] max-h-[750px] z-10"
      >
        {/* Holographic Glowing Header */}
        <div className="relative p-6 bg-slate-950/60 border-b border-slate-800 shrink-0">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-violet-500 to-transparent opacity-60" />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center shadow-[0_0_15px_rgba(139,92,246,0.4)]">
                <Sparkles className="w-5 h-5 text-white animate-pulse" />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
              </div>
              <div>
                <h2 className="text-lg font-black tracking-tight flex items-center gap-2 text-white font-sans">
                  Future {studentName}
                  <span className="text-[9px] uppercase tracking-wider bg-violet-500/20 text-violet-300 border border-violet-500/30 font-bold px-2.5 py-0.5 rounded-full">
                    Timeline Active
                  </span>
                </h2>
                <p className="text-xs text-slate-400 font-mono tracking-wide">Secure channel with your graduated self</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {chatHistory.length > 0 && (
                <button
                  onClick={handleClearHistory}
                  className="text-xs text-slate-500 hover:text-rose-400 font-semibold font-mono transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
                >
                  [Reset Connection]
                </button>
              )}
              <button 
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Timeline Message Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-900/40 relative">
          
          {/* Default Welcoming Transmission */}
          <div className="flex gap-4 items-start">
            <div className="w-9 h-9 rounded-xl bg-violet-950 border border-violet-500/40 flex items-center justify-center text-lg shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.2)]">
              🔮
            </div>
            <div className="bg-slate-950/40 border border-slate-800/80 p-4 rounded-2xl rounded-tl-none shadow-xl max-w-[85%] text-slate-300 text-sm leading-relaxed">
              <p className="font-bold text-violet-400 mb-1 text-xs tracking-wider uppercase font-mono">Future {studentName}:</p>
              "Hey! I am speaking to you directly from our graduation week. We aced our exams, mastered our study habits, and made it exactly where we wanted to go. Ask me how we conquered our obstacles, what the future looks like, or let's just chat about what is currently stressing you out!"
            </div>
          </div>

          {/* Chat history mapping */}
          {chatHistory.map((msg, index) => (
            <div 
              key={index} 
              className={`flex gap-4 items-start ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role !== 'user' && (
                <div className="w-9 h-9 rounded-xl bg-violet-950 border border-violet-500/40 flex items-center justify-center text-lg shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.2)]">
                  🔮
                </div>
              )}
              <div 
                className={`p-4 rounded-2xl text-sm leading-relaxed shadow-lg max-w-[85%] ${
                  msg.role === 'user' 
                    ? 'bg-gradient-to-br from-violet-600 to-indigo-700 text-white rounded-tr-none border border-violet-500/20' 
                    : 'bg-slate-950/40 text-slate-300 border border-slate-800/80 rounded-tl-none'
                }`}
              >
                <p className={`font-mono font-bold mb-1.5 text-[9px] tracking-widest uppercase ${
                  msg.role === 'user' ? 'text-violet-200' : 'text-violet-400'
                }`}>
                  {msg.role === 'user' ? 'You' : `Future ${studentName}`}
                </p>
                <p className="whitespace-pre-line text-[13px] leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ))}

          {/* Holographic Loader */}
          <AnimatePresence>
            {isAIThinking && (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
                className="flex gap-4 items-start"
              >
                <div className="w-9 h-9 rounded-xl bg-violet-950 border border-violet-500/40 flex items-center justify-center text-lg shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.2)]">
                  🔮
                </div>
                <div className="bg-slate-950/40 border border-slate-800/80 p-4 rounded-2xl rounded-tl-none shadow-lg flex items-center gap-3 text-slate-400 text-xs font-mono">
                  <RefreshCw className="w-4 h-4 animate-spin text-violet-400" />
                  <span>Syncing through temporal gateway...</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={chatEndRef} />
        </div>

        {/* Starter Prompts Panel (Hidden if chat history gets long to keep workspace tidy) */}
        {chatHistory.length < 3 && (
          <div className="px-6 py-4 bg-slate-950/20 border-t border-slate-800/50 shrink-0">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono mb-2.5 flex items-center gap-1.5 justify-center">
              <HelpCircle className="w-3.5 h-3.5 text-violet-500" /> Suggest temporal query:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {STARTER_PROMPTS.map((prompt, i) => {
                const IconComponent = prompt.icon;
                return (
                  <button
                    key={i}
                    onClick={() => processSendMessage(prompt.text)}
                    disabled={isAIThinking}
                    className="flex items-center gap-2 text-left text-xs p-2.5 rounded-xl bg-slate-950/40 border border-slate-800 hover:border-violet-500/40 hover:bg-violet-950/10 text-slate-300 transition-all cursor-pointer disabled:opacity-40"
                  >
                    <div className={`p-1 rounded-lg shrink-0 ${prompt.color}`}>
                      <IconComponent className="w-3.5 h-3.5" />
                    </div>
                    <span className="line-clamp-2 leading-snug">{prompt.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Input Dock */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 shrink-0">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              required
              disabled={isAIThinking}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 text-sm px-4 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 focus:border-violet-500 focus:outline-none rounded-xl text-slate-100 placeholder-slate-500 focus:ring-1 focus:ring-violet-500/20 transition-all"
              placeholder="Query your future self... e.g., 'How did we survive biochemistry?'"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || isAIThinking}
              className="px-5 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl disabled:opacity-30 transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-lg shadow-violet-900/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          {profile && (
            <div className="flex items-center justify-center gap-2 mt-3 text-[10px] text-slate-400 font-mono tracking-wide">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500"></span>
              </span>
              <span>Temporal alignment gains <strong className="text-violet-400 font-bold">+15 XP</strong></span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
