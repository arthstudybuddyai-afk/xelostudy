import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, HelpCircle, Sparkles, RefreshCw, Briefcase, DollarSign, Trophy, Compass, ArrowUpRight, ShieldAlert } from 'lucide-react';
import { explainWhyAmIStudyingThis, StudyUsesResult } from '../services/geminiService';
import { StudentProfile } from '../types';

interface WhyStudyModalProps {
  profile: StudentProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onAddXP?: (amount: number) => void;
}

export const WhyStudyModal: React.FC<WhyStudyModalProps> = ({ profile, isOpen, onClose, onAddXP }) => {
  const [topic, setTopic] = useState('Photosynthesis & Cellular energy cycles');
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [result, setResult] = useState<StudyUsesResult | null>(null);

  const handleFetchExplanation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setIsAIThinking(true);
    setResult(null);

    try {
      const res = await explainWhyAmIStudyingThis(topic);
      if (res) {
        setResult(res);
        if (onAddXP) {
          onAddXP(15);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAIThinking(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 select-none">
      {/* Premium dark glass backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" 
        onClick={onClose}
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-white w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh]"
      >
        {/* Sleek display header */}
        <div className="relative p-6 sm:p-8 bg-slate-950 text-white shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-amber-950/40 to-slate-900 opacity-90 z-0" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-orange-500 to-yellow-300 z-10"></div>
          
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-600/10 border border-amber-500/20 flex items-center justify-center shadow-lg shadow-indigo-950/20">
                <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase text-amber-400 tracking-[0.4em] mb-0.5">Value Proposition Suite</div>
                <h2 className="text-xl sm:text-2xl font-black italic tracking-tight uppercase">"Why Study This?" Engine</h2>
              </div>
            </div>
            
            <button 
              onClick={onClose}
              className="p-2 sm:p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all border border-white/10"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Content body with custom grid scrolling */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-slate-700 bg-slate-50/50">
          
          {/* Concept explainer */}
          <div className="bg-amber-50/20 border border-amber-100/55 rounded-2xl p-4 sm:p-5 flex items-start gap-4">
            <div className="p-2 bg-amber-50 rounded-xl shrink-0 mt-0.5">
              <Compass className="w-4.5 h-4.5 text-amber-600" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs sm:text-sm font-black text-amber-900 uppercase">Abolish Theoretical Boredom</h4>
              <p className="text-[11px] sm:text-xs text-amber-800 leading-relaxed font-medium">
                Every obscure subject you study solved a foundational mystery of the physical world or engineered grand machines. Enter any topic below, and see exactly what monumental achievements, careers, and salaries are powered by it!
              </p>
            </div>
          </div>

          <form onSubmit={handleFetchExplanation} className="bg-white p-4.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
            <div className="flex-1 space-y-1.5">
              <label className="text-[9px] font-mono uppercase tracking-widest font-black text-slate-400">
                Type what you are studying today
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full text-xs p-3.5 border border-slate-200 bg-slate-50/30 rounded-xl font-bold outline-none focus:bg-white focus:border-amber-400 transition-all text-slate-900"
                placeholder="e.g. Organic Chemistry, Quadratic equations, Gravity laws"
              />
            </div>
            <div className="md:self-end">
              <button
                type="submit"
                disabled={isAIThinking || !topic.trim()}
                className="w-full md:w-auto px-6 py-3.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isAIThinking ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Mapping Value...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                    <span>Unearth Practical Uses</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Result view */}
          <AnimatePresence mode="wait">
            {isAIThinking && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="py-16 text-center space-y-3 bg-white border border-slate-150 rounded-3xl"
              >
                <div className="relative w-12 h-12 mx-auto">
                  <div className="absolute inset-0 border-3 border-amber-100 rounded-full"></div>
                  <div className="absolute inset-0 border-3 border-amber-600 rounded-full border-t-transparent animate-spin"></div>
                </div>
                <div className="text-[10px] font-mono tracking-widest uppercase font-black text-amber-700">Connecting Knowledge Nodes...</div>
                <p className="text-xs text-slate-400 font-medium max-w-sm mx-auto px-4">Analyzing global industry applications, salary catalogs, and historic scientific wonders...</p>
              </motion.div>
            )}

            {result && !isAIThinking && (
              <motion.div 
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-12 gap-5"
              >
                {/* 1. Everyday Uses */}
                <div className="md:col-span-6 bg-white p-5 rounded-2.5xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <span className="p-1 px-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-[10px] font-mono font-black">01</span>
                    <h4 className="font-black text-slate-900 uppercase text-xs tracking-wider">Everyday Practical Uses</h4>
                  </div>
                  <ul className="space-y-3 text-slate-600 text-xs leading-relaxed">
                    {result.realWorldUses?.map((item, idx) => (
                      <li key={idx} className="flex gap-2.5 items-start">
                        <span className="text-emerald-500 font-bold shrink-0 mt-0.5">✔</span>
                        <div className="font-medium text-slate-700">{item}</div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 2. Careers & High Salaries */}
                <div className="md:col-span-6 bg-white p-5 rounded-2.5xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-indigo-50">
                    <span className="p-1 px-2.5 rounded-lg bg-indigo-50 text-indigo-800 text-[10px] font-mono font-black">02</span>
                    <h4 className="font-black text-slate-900 uppercase text-xs tracking-wider">Projected Salaries & Jobs</h4>
                  </div>
                  <div className="space-y-4">
                    <ul className="space-y-2.5 text-slate-600 text-xs leading-relaxed">
                      {result.jobs?.map((item, idx) => (
                        <li key={idx} className="flex gap-2.5 items-start">
                          <span className="text-indigo-500 font-extrabold shrink-0 mt-0.5">•</span>
                          <div className="font-black text-slate-800">{item}</div>
                        </li>
                      ))}
                    </ul>
                    
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <span className="text-[9px] uppercase font-mono font-black text-slate-400 block tracking-widest">Active Salary Benchmark (Annual)</span>
                      <div className="flex gap-1.5 flex-wrap items-center">
                        {result.salaries?.map((sal, idx) => (
                          <span key={idx} className="bg-indigo-50 text-indigo-800 border border-indigo-100 text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-lg flex items-center gap-1 shadow-2xs">
                            <DollarSign className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            {sal}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Engineering Monuments/Historical Projects */}
                <div className="md:col-span-12 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-amber-50">
                    <span className="p-1 px-2.5 rounded-lg bg-amber-50 text-amber-800 text-[10px] font-mono font-black">03</span>
                    <h4 className="font-black text-slate-900 uppercase text-xs tracking-wider">Monumental Engineering Projects</h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {result.industryExamples?.map((item, idx) => (
                      <div key={idx} className="bg-amber-50/20 border border-amber-100 rounded-2xl p-4 space-y-2 shadow-2xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                          <span className="font-black text-[10px] uppercase tracking-widest text-amber-800 font-mono">Mega Project Context</span>
                        </div>
                        <p className="text-slate-700 text-xs leading-relaxed font-semibold">
                          {item}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Celebration Alert */}
                <div className="md:col-span-12 bg-emerald-50/40 p-4 border border-emerald-100 rounded-2xl flex items-center justify-between text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold">Knowledge mapped successfully! You acquired <strong className="font-black text-emerald-700">+15 XP</strong>.</span>
                  </div>
                </div>

              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </motion.div>
    </div>
  );
};
