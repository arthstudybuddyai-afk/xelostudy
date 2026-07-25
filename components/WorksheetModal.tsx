
import React, { useState, useMemo, useCallback } from 'react';
import { Worksheet, WorksheetSection, WorksheetQuestion, StudentProfile } from '../types';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { Mic } from 'lucide-react';

interface WorksheetModalProps {
  worksheet: Worksheet;
  profile: StudentProfile | null;
  onUseHint: () => boolean;
  onClose: () => void;
  onWorksheetComplete: (result: { title: string, score: number, total: number }) => void;
}

const WorksheetModal: React.FC<WorksheetModalProps> = ({ worksheet, profile, onUseHint, onClose, onWorksheetComplete }) => {
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeInputKey, setActiveInputKey] = useState<string | null>(null);

  const { isListening, toggleListening } = useSpeechRecognition(useCallback((transcript) => {
    if (activeInputKey) {
      setUserAnswers(prev => ({
        ...prev,
        [activeInputKey]: (prev[activeInputKey] || '') + (prev[activeInputKey] ? ' ' : '') + transcript
      }));
    }
  }, [activeInputKey]));
  const [unlockedKeys, setUnlockedKeys] = useState<Set<string>>(new Set());

  const sections = worksheet.sections || [];
  const totalQuestions = useMemo(() => sections.reduce((a, s) => a + (s.questions || []).length, 0), [sections]);

  const normalize = (str: string) => {
    if (!str) return "";
    return str.toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[.,!?;:]+$/, '')
      .replace(/\b(a|an|the)\b/g, '') // Remove common articles
      .trim();
  };
  const answeredCount = useMemo(() => Object.keys(userAnswers).filter(k => userAnswers[k].trim() !== '').length, [userAnswers]);

  const unlockQuestion = (key: string, answer: string) => {
    if (onUseHint()) { setUnlockedKeys(prev => new Set(prev).add(key)); setUserAnswers(prev => ({ ...prev, [key]: answer })); }
  };

  const handleSubmit = () => {
    let currentScore = 0;
    sections.forEach((s, sIdx) => s.questions?.forEach((q, qIdx) => {
        if (normalize(userAnswers[`${sIdx}-${qIdx}`] || '') === normalize(q.answer)) currentScore++;
    }));
    setIsSubmitted(true);
    onWorksheetComplete({ title: worksheet.title, score: currentScore, total: totalQuestions });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl z-[200] p-0 sm:p-4 flex items-center justify-center" role="dialog">
      <div className="bg-white h-full w-full sm:max-w-5xl sm:h-auto sm:max-h-[95vh] sm:rounded-[3rem] shadow-2xl flex flex-col overflow-hidden animate-pop-in">
        <header className="px-6 py-6 sm:px-8 sm:py-8 border-b border-slate-50 bg-white flex flex-col gap-4 sm:gap-6 shrink-0">
          <div className="flex justify-between items-start">
            <div className="flex-1">
                <div className="text-[9px] sm:text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-1">Practice Worksheet</div>
                <h2 className="text-xl sm:text-3xl font-black tracking-tight text-slate-900 leading-none">{worksheet.title}</h2>
            </div>
            <button onClick={onClose} className="p-2 sm:p-3 bg-slate-50 text-slate-300 hover:text-rose-500 transition-all rounded-full hover:bg-rose-50"><svg className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path d="M6 18L18 6M6 6l12 12" /></svg></button>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
                <div className="flex-1 h-1.5 sm:h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}></div>
                </div>
                <div className="flex items-center gap-3 sm:gap-4">
                    <div className="px-2 py-1 sm:px-3 sm:py-1.5 bg-amber-50 text-amber-600 rounded-lg sm:rounded-xl flex items-center gap-1.5 sm:gap-2 border border-amber-100">
                        <span className="text-xs sm:text-sm">💡</span>
                        <span className="text-[9px] sm:text-[10px] font-black uppercase tabular-nums">{profile?.hintCount || 0}</span>
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-black text-slate-400 tabular-nums uppercase whitespace-nowrap">{answeredCount}/{totalQuestions}</span>
                </div>
          </div>
        </header>
        
        <main className="p-4 sm:p-12 overflow-y-auto flex-1 scrollable-container bg-slate-50/30">
          {sections.map((section, sIdx) => (
            <div key={sIdx} className="mb-10 sm:mb-16">
              <h3 className="text-[9px] sm:text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6 sm:mb-8 flex items-center gap-3 sm:gap-4">
                <span className="h-px w-4 sm:w-8 bg-slate-200"></span>
                Section: {section.title}
                <span className="h-px flex-1 bg-slate-200"></span>
              </h3>
              <ul className="space-y-4 sm:space-y-6">
                {(section.questions || []).map((q, qIdx) => {
                    const key = `${sIdx}-${qIdx}`;
                    const val = userAnswers[key] || '';
                    const isCorrect = isSubmitted && normalize(val) === normalize(q.answer);
                    return (
                        <li key={qIdx} className={`p-6 sm:p-8 rounded-2xl sm:rounded-[2.5rem] border-2 transition-all duration-300 ${isSubmitted ? (isCorrect ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100') : 'bg-white border-slate-100 hover:border-indigo-100 shadow-sm'}`}>
                            <p className="font-bold text-slate-800 text-lg sm:text-xl leading-tight mb-4 sm:mb-6 flex gap-3 sm:gap-4">
                                <span className="text-indigo-400 tabular-nums opacity-40 font-black">{qIdx + 1}.</span>
                                {q.question}
                            </p>
                            <div className="relative group">
                              <input 
                                type="text" 
                                value={val} 
                                onFocus={() => setActiveInputKey(key)}
                                onChange={(e) => !isSubmitted && setUserAnswers({...userAnswers, [key]: e.target.value})} 
                                placeholder="Write your answer here..." 
                                className={`w-full p-4 sm:p-5 pr-12 rounded-xl sm:rounded-2xl border-2 transition-all font-bold text-base sm:text-lg outline-none ${isSubmitted ? (isCorrect ? 'border-emerald-500 text-emerald-600 bg-white' : 'border-rose-500 text-rose-600 bg-white') : 'border-slate-50 bg-slate-50/50 focus:border-indigo-500 focus:bg-white'}`} 
                                disabled={isSubmitted} 
                              />
                              {!isSubmitted && (
                                <button 
                                  onClick={() => { setActiveInputKey(key); toggleListening(); }}
                                  className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all ${isListening && activeInputKey === key ? 'bg-rose-100 text-rose-600 animate-pulse' : 'text-slate-300 hover:text-indigo-500 hover:bg-slate-100'}`}
                                >
                                  <Mic className="w-5 h-5" />
                                </button>
                              )}
                            </div>
                            {isSubmitted && !isCorrect && (
                                <p className="mt-4 sm:mt-6 text-[10px] sm:text-xs font-bold text-emerald-600 bg-emerald-50/50 p-3 sm:p-4 rounded-xl border border-emerald-100 italic">Correct Answer: {q.answer}</p>
                            )}
                            {!isSubmitted && !unlockedKeys.has(key) && (profile && profile.hintCount > 0) && (
                                <button onClick={() => unlockQuestion(key, q.answer)} className="mt-4 sm:mt-6 px-4 py-1.5 sm:px-5 sm:py-2 bg-indigo-50 text-[9px] sm:text-[10px] font-black text-indigo-500 rounded-full uppercase tracking-widest flex items-center gap-2 hover:bg-indigo-100 transition-all border border-indigo-100">🔑 Reveal Hint</button>
                            )}
                        </li>
                    );
                })}
              </ul>
            </div>
          ))}
        </main>
        
        <footer className="p-6 sm:p-8 bg-white border-t border-slate-50 shrink-0">
          {isSubmitted ? (
            <button onClick={onClose} className="w-full py-4 sm:py-5 bg-slate-900 text-white font-black rounded-2xl text-sm uppercase tracking-widest shadow-xl active:scale-95">Close Worksheet</button>
          ) : (
            <button onClick={handleSubmit} disabled={answeredCount === 0} className="w-full py-4 sm:py-5 bg-indigo-600 text-white font-black rounded-2xl text-sm uppercase tracking-widest shadow-xl hover:bg-indigo-700 transition-all active:scale-95">Submit My Work</button>
          )}
        </footer>
      </div>
      <style>{`
        @keyframes pop-in { from { opacity: 0; transform: scale(0.98) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .animate-pop-in { animation: pop-in 0.6s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
      `}</style>
    </div>
  );
};

export default WorksheetModal;
