
import React, { useState, useMemo } from 'react';
import { ScoreRecord, StudentProfile } from '../types';

interface ScoresModalProps {
  scores: {
    quiz: ScoreRecord[];
    worksheet: ScoreRecord[];
    flashcards: ScoreRecord[];
    notes: ScoreRecord[];
    chapter_explainer: ScoreRecord[];
  };
  onClose: () => void;
  studentProfile: StudentProfile | null;
}

type ActiveTab = 'quiz' | 'worksheet' | 'flashcards' | 'notes' | 'chapter_explainer';

const ScoreItem: React.FC<{ record: ScoreRecord }> = ({ record }) => {
  const date = new Date(record.timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  
  const percentage = record.total > 0 ? Math.round((record.score / record.total) * 100) : 0;
  let barColor = 'bg-rose-500';
  const typeLabel = record.type.replace('_', ' ').toUpperCase();

  if (record.type === 'notes' || record.type === 'chapter_explainer') {
    barColor = 'bg-indigo-500';
  } else {
    if (percentage >= 85) barColor = 'bg-emerald-500';
    else if (percentage >= 60) barColor = 'bg-amber-500';
  }

  return (
    <li className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-xl transition-all group">
      <div className="flex-1 min-w-0 pr-6">
        <div className="flex items-center gap-3 mb-2">
           <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest px-2 py-1 bg-indigo-50 rounded-lg">{typeLabel}</span>
           <span className="text-[10px] text-slate-300 font-black uppercase tracking-tighter">{date}</span>
        </div>
        <p className="font-black text-slate-800 truncate text-lg tracking-tight" title={record.title}>{record.title}</p>
      </div>
      <div className="flex items-center shrink-0">
        {record.type !== 'notes' && record.type !== 'chapter_explainer' ? (
          <div className="flex flex-col items-end">
            <div className="flex items-end gap-2 mb-2">
                <span className="text-3xl font-black text-slate-800 tabular-nums">{record.score}</span>
                <span className="text-sm font-black text-slate-300 mb-1">/ {record.total}</span>
            </div>
            <div className="w-24 sm:w-32 bg-slate-100 rounded-full h-2 overflow-hidden shadow-inner">
              <div className={`${barColor} h-full rounded-full transition-all duration-1000`} style={{ width: `${percentage}%` }}></div>
            </div>
            {record.xpEarned && <span className="text-[8px] font-black text-emerald-500 mt-2">+{record.xpEarned} XP</span>}
          </div>
        ) : (
          <div className="flex flex-col items-end">
             <span className="px-4 py-1.5 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">Chapter Complete</span>
             {record.xpEarned && <span className="text-[8px] font-black text-emerald-500 mt-1">+{record.xpEarned} XP</span>}
          </div>
        )}
      </div>
    </li>
  );
};

const ScoresModal: React.FC<ScoresModalProps> = ({ scores, onClose, studentProfile }) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('quiz');
  
  const renderList = (records: ScoreRecord[], type: string) => {
    if (records.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-24 opacity-20">
            <span className="text-7xl mb-6">🎯</span>
            <p className="text-xs font-black uppercase tracking-[0.5em] text-center">No {type} verification data found.</p>
        </div>
      );
    }
    return (
      <ul className="space-y-4">
        {records.map(record => <ScoreItem key={record.id} record={record} />)}
      </ul>
    );
  };
  
  const tabs: { id: ActiveTab, label: string, icon: string }[] = [
    { id: 'quiz', label: 'Quizzes', icon: '🧠' },
    { id: 'worksheet', label: 'Workbooks', icon: '📝' },
    { id: 'flashcards', label: 'Memory', icon: '📇' },
    { id: 'notes', label: 'Insights', icon: '📖' },
    { id: 'chapter_explainer', label: 'Chapters', icon: '✨' },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl flex items-center justify-center z-50 p-0 sm:p-4" role="dialog">
      <div className="bg-slate-50 h-full w-full sm:max-w-3xl sm:h-auto sm:max-h-[90vh] sm:rounded-[3rem] shadow-2xl flex flex-col overflow-hidden animate-pop-in border border-white/20">
        
        <header className="p-6 sm:p-12 bg-white border-b border-slate-100 flex flex-col gap-6 sm:gap-8 shrink-0">
          <div className="flex justify-between items-start">
             <div>
                <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tighter">Scholarly Hub</h2>
                <div className={`mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 font-black text-[10px] uppercase tracking-widest border border-current`}>
                    <span>📊</span>
                    Knowledge Statistics
                </div>
             </div>
             <button onClick={onClose} className="p-2 sm:p-4 text-slate-300 hover:text-slate-900 transition-all rounded-full hover:bg-slate-50">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M6 18L18 6M6 6l12 12" /></svg>
             </button>
          </div>

          {studentProfile && (
              <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 bg-indigo-600 rounded-2xl sm:rounded-[2rem] p-4 sm:p-6 text-white shadow-xl shadow-indigo-200 flex items-center gap-4 sm:gap-6 border border-white/10">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center font-black shrink-0">
                          <span className="text-[8px] sm:text-[10px] opacity-60 uppercase">Total</span>
                          <span className="text-xl sm:text-2xl">XP</span>
                      </div>
                      <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-end mb-2">
                              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest opacity-60 truncate">Knowledge Mastery</span>
                              <span className="text-xl sm:text-2xl font-black">{(studentProfile.xp || 0).toLocaleString()}</span>
                          </div>
                      </div>
                  </div>
                  <div className="bg-orange-500 rounded-2xl sm:rounded-[2rem] p-4 sm:p-6 text-white shadow-xl shadow-orange-100 flex items-center gap-4 sm:gap-6 border border-white/10 shrink-0">
                      <div className="text-center flex sm:block items-center gap-2">
                          <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest opacity-60 block">Streak</span>
                          <span className="text-xl sm:text-3xl font-black">{studentProfile.streak}🔥</span>
                      </div>
                  </div>
              </div>
          )}
        </header>

        <nav className="px-4 sm:px-6 py-3 sm:py-4 bg-white border-b border-slate-100 shrink-0 overflow-x-auto scrollable-container">
          <div className="flex justify-start sm:justify-center gap-2">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 sm:gap-3 px-4 py-3 sm:px-6 sm:py-4 rounded-2xl sm:rounded-3xl font-black transition-all text-[8px] sm:text-[10px] uppercase tracking-widest whitespace-nowrap border-2 ${
                        activeTab === tab.id 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-100 scale-105' 
                        : 'bg-white border-slate-50 text-slate-400 hover:border-slate-200'
                    }`}
                >
                    <span className="text-base sm:text-lg">{tab.icon}</span>
                    {tab.label}
                </button>
            ))}
          </div>
        </nav>
        
        <main className="p-4 sm:p-12 overflow-y-auto flex-1 scrollable-container">
          {activeTab === 'quiz' && renderList(scores.quiz, 'quiz')}
          {activeTab === 'worksheet' && renderList(scores.worksheet, 'workbook')}
          {activeTab === 'flashcards' && renderList(scores.flashcards, 'memory')}
          {activeTab === 'notes' && renderList(scores.notes, 'insight')}
          {activeTab === 'chapter_explainer' && renderList(scores.chapter_explainer, 'chapter')}
        </main>

        <footer className="p-6 bg-white border-t border-slate-100 text-center shrink-0">
             <div className="text-[9px] font-black text-slate-200 uppercase tracking-[0.6em]">XeloStudy Scholar-Metrics v3.5</div>
        </footer>
      </div>
      <style>{`
        @keyframes pop-in { from { opacity: 0; transform: scale(0.95) translateY(40px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .animate-pop-in { animation: pop-in 0.6s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
      `}</style>
    </div>
  );
};

export default ScoresModal;
