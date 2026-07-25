
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, X, RotateCcw, Shuffle, Zap, Sparkles, ChevronLeft, ChevronRight, Trophy, BookOpen, Star } from 'lucide-react';
import { FlashcardSet, Flashcard, StudentProfile } from '../types';

interface FlashcardModalProps {
  flashcardSet: FlashcardSet;
  onClose: () => void;
  onSessionComplete?: (results: Flashcard[]) => void;
  profile?: StudentProfile | null;
  userEmail: string;
}

const FlashcardModal: React.FC<FlashcardModalProps> = ({ flashcardSet, onClose, onSessionComplete, profile }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [isSessionComplete, setIsSessionComplete] = useState(false);
  const [direction, setDirection] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showReward, setShowReward] = useState(false);
  const [history, setHistory] = useState<number[]>([]);

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setDirection(1);
      setIsFlipped(false);
      setHistory(prev => [...prev, currentIndex]);
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 150);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setDirection(-1);
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(prev => prev - 1);
        setHistory(prev => prev.slice(0, -1));
      }, 150);
    }
  };

  useEffect(() => {
    if (!flashcardSet || !flashcardSet.flashcards) return;
    // Initialize cards with mastery reset
    setCards(flashcardSet.flashcards.map(c => ({ ...c, mastery: undefined })));
  }, [flashcardSet]);

  const shuffleCards = () => {
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleMastery = (level: 'low' | 'high') => {
    if (isSessionComplete) return;
    
    if (level === 'high') {
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > 0 && newStreak % 5 === 0) {
        setShowReward(true);
        setTimeout(() => setShowReward(false), 3000);
      }
    } else {
      setStreak(0);
    }

    const updatedCard: Flashcard = { ...cards[currentIndex], mastery: level };
    const newCards = [...cards];
    newCards[currentIndex] = updatedCard;

    if (level === 'low') {
        const offset = 3;
        const insertAt = currentIndex + offset + 1;
        newCards.splice(Math.min(insertAt, newCards.length), 0, { ...updatedCard, mastery: undefined });
    }
    
    setCards(newCards);
    
    if (currentIndex < newCards.length - 1) {
        handleNext();
    } else {
        setIsSessionComplete(true);
        if(onSessionComplete) onSessionComplete(newCards);
    }
  };

  const masteredCount = useMemo(() => cards.filter(c => c.mastery === 'high').length, [cards]);
  const progress = Math.min(100, Math.round((currentIndex / flashcardSet.flashcards.length) * 100));

  if (isSessionComplete) {
    return (
      <div className="fixed inset-0 bg-slate-950 z-[500] flex items-center justify-center p-6 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent"></div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative z-10 w-full max-w-md bg-white/5 backdrop-blur-3xl rounded-[3rem] p-12 text-center border border-white/10 shadow-2xl"
        >
          <div className="w-24 h-24 bg-emerald-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-emerald-500/30">
            <Trophy className="w-12 h-12 text-emerald-400" />
          </div>
          <h2 className="text-4xl font-black text-white mb-2 tracking-tighter uppercase italic">Sync Complete</h2>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-10">Neural pathways successfully reinforced</p>
          
          <div className="grid grid-cols-2 gap-4 mb-10">
              <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-1">Mastered</span>
                  <span className="text-3xl font-black text-white">{masteredCount}</span>
              </div>
              <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block mb-1">XP Earned</span>
                  <span className="text-3xl font-black text-white">+200</span>
              </div>
          </div>
          
          <button 
            onClick={onClose} 
            className="w-full py-6 bg-indigo-600 text-white rounded-2xl font-black text-sm shadow-xl hover:bg-indigo-500 transition-all uppercase tracking-widest active:scale-95"
          >
            Return to Hub
          </button>
        </motion.div>
      </div>
    );
  }

  if (cards.length === 0) return null;
  const currentCard = cards[currentIndex];

  return (
    <div className="fixed inset-0 bg-slate-950 z-[500] flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden font-sans">
      {/* Background Decor */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,_#4f46e5_0%,_transparent_50%)] blur-[120px]"></div>
      </div>

      <div className="relative z-10 w-full max-w-4xl flex flex-col h-full max-h-[800px]">
        
        {/* Header */}
        <header className="flex justify-between items-center mb-8 px-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
              <BookOpen className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight uppercase italic">{flashcardSet.title}</h2>
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest">Neural Flashcards • {currentIndex + 1}/{cards.length}</p>
                {streak > 1 && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[8px] font-black rounded-full border border-amber-500/30 uppercase tracking-widest"
                  >
                    🔥 {streak} Streak
                  </motion.span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="p-4 bg-white text-black hover:bg-slate-200 disabled:opacity-20 disabled:cursor-not-allowed transition-all rounded-2xl border border-white shadow-xl"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button 
              onClick={handleNext}
              disabled={currentIndex === cards.length - 1}
              className="p-4 bg-white text-black hover:bg-slate-200 disabled:opacity-20 disabled:cursor-not-allowed transition-all rounded-2xl border border-white shadow-xl"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <button onClick={shuffleCards} className="p-3 bg-white/5 text-white/40 hover:text-white transition-all rounded-xl border border-white/5 hover:bg-white/10">
                <Shuffle className="h-5 w-5" />
            </button>
            <button onClick={onClose} className="p-3 bg-rose-500/10 text-rose-400 hover:text-white transition-all rounded-xl border border-rose-500/20 hover:bg-rose-500">
                <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Main Card Area */}
        <main className="flex-1 relative flex flex-col items-center justify-center perspective-[2000px]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 flex items-center gap-4 z-20">
            <div className="px-4 py-2 bg-white/5 rounded-full border border-white/10 flex items-center gap-2">
              <Zap className="w-3 h-3 text-amber-400" />
              <span className="text-[10px] font-black text-white uppercase tracking-widest">{streak} Streak</span>
            </div>
            {showReward && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="px-4 py-2 bg-emerald-500 rounded-full flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
              >
                <Star className="w-3 h-3 text-white" />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">+50 XP BONUS</span>
              </motion.div>
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div 
              key={currentIndex}
              initial={{ opacity: 0, x: direction * 100, rotateY: 0, scale: 0.9 }}
              animate={{ 
                opacity: 1, 
                x: 0,
                rotateY: isFlipped ? 180 : 0,
                scale: 1
              }}
              exit={{ opacity: 0, x: -direction * 100, scale: 0.9 }}
              transition={{ 
                type: 'spring', 
                damping: 20, 
                stiffness: 100,
                rotateY: { duration: 0.6, ease: "easeInOut" }
              }}
              className="w-full max-w-2xl aspect-[4/3] sm:aspect-[16/10] cursor-pointer preserve-3d relative group" 
              onClick={() => setIsFlipped(!isFlipped)}
            >
              {/* FRONT */}
              <div className="absolute inset-0 backface-hidden flex flex-col items-center justify-center p-12 bg-white/5 rounded-[3rem] border border-white/10 text-center shadow-2xl overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute top-8 left-8">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                    <Zap className="w-6 h-6 text-indigo-400" />
                  </div>
                </div>
                <h3 className="text-3xl sm:text-5xl font-black text-white leading-tight tracking-tighter uppercase italic relative z-10 drop-shadow-2xl">{currentCard.front}</h3>
                <div className="mt-12 flex items-center gap-3 text-[10px] font-black text-indigo-400/40 uppercase tracking-[0.4em] relative z-10">
                  <span className="w-12 h-[1px] bg-indigo-400/10"></span>
                  TAP TO REVEAL
                  <span className="w-12 h-[1px] bg-indigo-400/10"></span>
                </div>
              </div>

              {/* BACK */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 flex flex-col items-center justify-center p-12 bg-indigo-600 rounded-[3rem] shadow-[0_0_80px_rgba(79,70,229,0.4)] text-center border-4 border-indigo-400/30 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent" />
                <div className="absolute top-8 right-8">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-2xl sm:text-4xl font-bold text-white leading-relaxed tracking-tight relative z-10 drop-shadow-lg">{currentCard.back}</p>
                <div className="mt-12 text-[10px] font-black text-white/40 uppercase tracking-widest relative z-10">Knowledge Decrypted</div>
              </div>
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Controls */}
        <footer className="mt-12 space-y-8">
          <div className="flex flex-col sm:flex-row gap-4 w-full max-w-2xl mx-auto">
            <button 
              onClick={(e) => { e.stopPropagation(); handleMastery('low'); }} 
              className="flex-1 py-6 bg-white/5 border border-white/10 text-white/40 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-white/10 hover:text-white transition-all active:scale-95 flex items-center justify-center gap-3 group"
            >
              <RotateCcw className="w-4 h-4 group-hover:rotate-[-180deg] transition-transform duration-500" /> RE-SYNC NEEDED
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleMastery('high'); }} 
              className="flex-1 py-6 bg-emerald-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-emerald-500 transition-all active:scale-95 flex items-center justify-center gap-3 group"
            >
              MASTERED <Sparkles className="w-4 h-4 group-hover:scale-125 transition-transform" />
            </button>
          </div>

          <div className="w-full max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-3 px-2">
                <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Neural Integration</span>
                <span className="text-xs font-black text-indigo-400 tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(79,70,229,0.5)]"
                ></motion.div>
            </div>
          </div>
        </footer>
      </div>

      <style>{`
        .rotate-y-180 { transform: rotateY(180deg); }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
      `}</style>
    </div>
  );
};

export default FlashcardModal;
