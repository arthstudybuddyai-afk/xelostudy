import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Brain, Trash2, Plus, Sparkles, Check, Database, RefreshCw, AlertCircle, Bookmark } from 'lucide-react';
import { StudentProfile } from '../types';

interface MemoryModalProps {
  profile: StudentProfile | null;
  onClose: () => void;
  onUpdateProfile: (updates: Partial<StudentProfile>) => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({ profile, onClose, onUpdateProfile }) => {
  const memories = profile?.memories || [];
  const [newMemory, setNewMemory] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim()) return;

    setIsSaving(true);
    const updatedMemories = [...memories, newMemory.trim()];
    
    // De-duplicate
    const uniqueMemories = Array.from(new Set(updatedMemories));

    setTimeout(() => {
      onUpdateProfile({ memories: uniqueMemories });
      setNewMemory('');
      setIsSaving(false);
      setSuccessMsg('Recollection saved to Xelo\'s active neural core! ✨');
      setTimeout(() => setSuccessMsg(''), 3000);
    }, 400);
  };

  const handleDeleteMemory = (indexToDelete: number) => {
    const updatedMemories = memories.filter((_, idx) => idx !== indexToDelete);
    onUpdateProfile({ memories: updatedMemories });
  };

  const handleClearAllMemories = () => {
    if (window.confirm("Are you sure you want to clear Xelo's memory bank? This will reset your personalized neural context.")) {
      onUpdateProfile({ memories: [] });
    }
  };

  const sampleFactPrompts = [
    "I struggle with decimal addition and fractions",
    "I want to become an engineer or a software designer",
    "My favorite school subject is history and human culture",
    "I prefer visual diagrams and quick summary bullet points"
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Background Dim Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" 
        onClick={onClose}
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[85vh] select-none"
      >
        {/* Sleek Gradient Accent Header */}
        <div className="relative p-6 sm:p-8 bg-slate-950 text-white shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-950 to-slate-900 opacity-90 z-0" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-pink-500 to-cyan-400 z-10"></div>
          
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shadow-lg shadow-indigo-950/20">
                <Brain className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-400 animate-pulse-subtle" />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase text-indigo-400 tracking-[0.4em] mb-0.5">Xelo Personalized Core</div>
                <h2 className="text-xl sm:text-2xl font-black italic tracking-tight uppercase">Memory Bank</h2>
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

        {/* Content Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-slate-700 bg-slate-50/30">
          
          {/* Information Section */}
          <div className="bg-indigo-50/30 border border-indigo-100/60 rounded-2xl p-4 sm:p-5 flex items-start gap-4">
            <div className="p-2 bg-indigo-50 rounded-xl shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs sm:text-sm font-bold text-indigo-900">How Xelo's Memory Layer Works</h4>
              <p className="text-[11px] sm:text-xs text-indigo-700/80 leading-relaxed font-medium">
                As you chat, solve quizzes, and disclose your aims, Xelo's cognitive layer dynamically records key personal details. This ensures Xelo customizes your studies, adjusts mathematical complexity, and structures answers to fit your exact goals.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            
            {/* Left side: Memory List */}
            <div className="md:col-span-3 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-indigo-500 shrink-0" /> Recalled Recollections ({memories.length})
                </h3>
                {memories.length > 0 && (
                  <button 
                    onClick={handleClearAllMemories}
                    className="text-[9px] font-extrabold text-slate-400 hover:text-rose-600 uppercase tracking-wider transition-all"
                  >
                    Wipe Core
                  </button>
                )}
              </div>

              <div className="max-h-[240px] overflow-y-auto pr-1 space-y-2">
                <AnimatePresence initial={false}>
                  {memories.length === 0 ? (
                    <div className="text-center py-10 bg-white border border-dashed border-slate-200 rounded-3xl p-6 text-slate-450 flex flex-col items-center justify-center gap-2.5">
                      <Bookmark className="w-8 h-8 text-slate-200" />
                      <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">Memory core is currently blank</div>
                      <p className="text-[10px] text-slate-400 font-medium max-w-[240px] leading-tight">
                        Tell Xelo facts about your school, dreams, or struggles to begin personalizing your companion!
                      </p>
                    </div>
                  ) : (
                    memories.map((mem, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="flex items-center justify-between p-3 bg-white border border-slate-150 hover:border-indigo-150 rounded-xl sm:rounded-2xl shadow-xs transition-all group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full shrink-0 group-hover:scale-125 transition-all"></span>
                          <span className="text-xs text-slate-700 font-medium leading-tight truncate">{mem}</span>
                        </div>
                        <button 
                          onClick={() => handleDeleteMemory(idx)}
                          className="p-1 text-slate-350 hover:text-rose-600 transition-all rounded-lg hover:bg-rose-50"
                          title="Erase Memory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Right side: Teach Xelo Form */}
            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">
                ✏️ Teach Xelo a Fact
              </h3>
              
              <form onSubmit={handleAddMemory} className="space-y-3">
                <div className="relative">
                  <textarea
                    value={newMemory}
                    onChange={(e) => setNewMemory(e.target.value)}
                    placeholder="Enter what you want Xelo to remember..."
                    className="w-full text-xs p-3.5 border border-slate-200 rounded-2xl outline-none focus:border-indigo-500 min-h-[90px] max-h-[140px] font-medium leading-relaxed bg-white shadow-xs resize-none"
                    maxLength={150}
                  />
                  <div className="absolute bottom-2.5 right-3 text-[9px] font-black text-slate-300">
                    {newMemory.length}/150
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving || !newMemory.trim()}
                  className="w-full py-2.5 bg-slate-950 hover:bg-indigo-600 text-white border border-slate-900 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all shadow-sm disabled:opacity-40"
                >
                  {isSaving ? 'Synapse updating...' : 'Commit to memory'}
                </button>
              </form>

              {successMsg && (
                <div className="p-2 border border-emerald-100 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-xl flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}
            </div>

          </div>

          {/* Prompt Suggestion Cards */}
          <div className="space-y-2.5 border-t border-slate-100 pt-5 shrink-0">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              💡 Example Facts You Can Share
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] leading-tight font-medium text-slate-500">
              {sampleFactPrompts.map((prompt, pIdx) => (
                <button
                  type="button"
                  key={pIdx}
                  onClick={() => setNewMemory(prompt)}
                  className="p-3 bg-white border border-slate-150 rounded-xl text-left hover:border-indigo-400 hover:bg-slate-50 transition-all font-medium leading-relaxed shadow-xs flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-slate-300 shrink-0 group-hover:text-indigo-500" />
                  <span>"{prompt}"</span>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0 font-mono text-[9px] text-slate-400">
          <div className="flex items-center gap-1">
            <Database className="w-3 h-3" />
            <span>Core State: PERSISTED IN SECURE DEEP LOCAL ENGINE</span>
          </div>
          <div className="text-right">
            XeloStudy v3.5
          </div>
        </div>
      </motion.div>
    </div>
  );
};
