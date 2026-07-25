
import React from 'react';
import { ChapterExplainer, StudentProfile } from '../types';
import Markdown from 'react-markdown';
import { Gamepad2 } from 'lucide-react';

interface ChapterExplainerModalProps {
  explainer: ChapterExplainer;
  profile: StudentProfile | null;
  onClose: () => void;
  onOpenGames?: () => void;
}

const ChapterExplainerModal: React.FC<ChapterExplainerModalProps> = ({ explainer, profile, onClose, onOpenGames }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[100] p-0 sm:p-4 md:p-8 overflow-hidden">
      <div className="bg-white rounded-none sm:rounded-[3rem] shadow-2xl w-full max-w-5xl h-full sm:h-auto sm:max-h-[95vh] flex flex-col animate-scale-in overflow-hidden border border-slate-100">
        <header className="p-4 sm:p-8 border-b border-slate-100 flex justify-between items-center shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-600 rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-lg shadow-purple-200">
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tighter uppercase italic truncate max-w-[150px] sm:max-w-none">{explainer.title}</h2>
              <p className="text-[8px] sm:text-[10px] font-black text-purple-500 uppercase tracking-widest">Chapter Explainer • Adventure Mode</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={onClose} className="p-2 sm:p-3 hover:bg-white rounded-xl sm:rounded-2xl transition-all text-slate-400 hover:text-slate-900 border border-transparent hover:border-slate-200">
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 sm:p-12 scrollable-container space-y-8 sm:space-y-12">
          {/* Core Idea */}
          <section className="space-y-4">
            <h3 className="text-[10px] sm:text-sm font-black text-purple-600 uppercase tracking-[0.2em] flex items-center gap-3">
              <span className="w-4 sm:w-8 h-px bg-purple-200"></span>
              Chapter Core Idea
            </h3>
            <div className="bg-purple-50/50 p-6 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-purple-100 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 sm:opacity-10 group-hover:opacity-20 transition-opacity">
                <svg className="w-16 h-16 sm:w-24 sm:h-24 text-purple-600" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
              </div>
              <div className="prose prose-sm sm:prose-slate max-w-none relative z-10">
                <Markdown>{explainer.coreIdea}</Markdown>
              </div>
            </div>
          </section>

          {/* Sections */}
          <section className="space-y-6 sm:space-y-8">
            <h3 className="text-[10px] sm:text-sm font-black text-indigo-600 uppercase tracking-[0.2em] flex items-center gap-3">
              <span className="w-4 sm:w-8 h-px bg-indigo-200"></span>
              Detailed Section Walkthrough
            </h3>
            <div className="space-y-4 sm:space-y-6">
              {explainer.sections.map((section, idx) => (
                <div key={idx} className="bg-white p-6 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all">
                  <h4 className="text-lg sm:text-xl font-black text-slate-900 mb-3 sm:mb-4 flex items-center gap-3">
                    <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-900 text-white text-[8px] sm:text-[10px] flex items-center justify-center shrink-0">{idx + 1}</span>
                    {section.title}
                  </h4>
                  <div className="prose prose-sm sm:prose-slate max-w-none text-slate-600 leading-relaxed">
                    <Markdown>{section.content}</Markdown>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Exam Essentials */}
          <section className="space-y-4">
            <h3 className="text-sm font-black text-rose-600 uppercase tracking-[0.2em] flex items-center gap-3">
              <span className="w-8 h-px bg-rose-200"></span>
              Exam Essentials
            </h3>
            <div className="bg-rose-50/50 p-8 rounded-[2rem] border border-rose-100">
              <div className="prose prose-rose max-w-none">
                <Markdown>{explainer.examEssentials}</Markdown>
              </div>
            </div>
          </section>

          {/* Exam Questions */}
          <section className="space-y-8">
            <h3 className="text-sm font-black text-amber-600 uppercase tracking-[0.2em] flex items-center gap-3">
              <span className="w-8 h-px bg-amber-200"></span>
              Exam Questions + Model Answers
            </h3>
            <div className="space-y-6">
              {explainer.examQuestions.map((q, idx) => (
                <div key={idx} className="space-y-4">
                  <div className="bg-amber-50 p-6 rounded-2xl border-l-4 border-amber-400">
                    <p className="font-black text-slate-900">Q: {q.question}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Model Answer</p>
                    <div className="prose prose-slate max-w-none text-slate-700">
                      <Markdown>{q.answer}</Markdown>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Strategy Tips */}
          <section className="space-y-4">
            <h3 className="text-sm font-black text-emerald-600 uppercase tracking-[0.2em] flex items-center gap-3">
              <span className="w-8 h-px bg-emerald-200"></span>
              Answer Strategy Tips
            </h3>
            <div className="bg-emerald-50/50 p-8 rounded-[2rem] border border-emerald-100">
              <div className="prose prose-emerald max-w-none">
                <Markdown>{explainer.strategyTips}</Markdown>
              </div>
            </div>
          </section>

          {/* Final Recap */}
          <section className="space-y-4">
            <h3 className="text-sm font-black text-sky-600 uppercase tracking-[0.2em] flex items-center gap-3">
              <span className="w-8 h-px bg-sky-200"></span>
              Final Recap
            </h3>
            <div className="bg-sky-50/50 p-8 rounded-[2rem] border border-sky-100">
              <div className="prose prose-sky max-w-none">
                <Markdown>{explainer.finalRecap}</Markdown>
              </div>
            </div>
          </section>
        </main>

        <footer className="p-8 border-t border-slate-100 bg-slate-50/50 flex justify-center shrink-0">
          <button 
            onClick={onClose}
            className="px-12 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-xs hover:bg-indigo-600 transition-all shadow-xl shadow-slate-200"
          >
            Mission Complete
          </button>
        </footer>
      </div>
    </div>
  );
};

export default ChapterExplainerModal;
