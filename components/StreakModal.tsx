
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StudentProfile } from '../types';

interface StreakModalProps {
  profile: StudentProfile;
  onClose: (xpEarned: number) => void;
}

const FESTIVALS = [
  { date: '03-04', name: 'Scholar Day', theme: 'theme_gold', accent: '#F59E0B' }, // Today's date from context
  { date: '12-25', name: 'Winter Solstice', theme: 'theme_ocean', accent: '#3B82F6' },
];

const StreakModal: React.FC<StreakModalProps> = ({ profile, onClose }) => {
  const [showXP, setShowXP] = useState(false);
  const today = new Date();
  const dateStr = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const festival = FESTIVALS.find(f => f.date === dateStr);

  const dailyLoginXP = 10;
  const streakBonus = (profile.streak || 0) * 2;
  const totalXP = dailyLoginXP + streakBonus;

  useEffect(() => {
    const timer = setTimeout(() => setShowXP(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/90 backdrop-blur-2xl overflow-hidden">
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 blur-[120px] rounded-full animate-pulse"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-purple-600/10 blur-[80px] rounded-full"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-lg bg-[#0f172a] rounded-[2.5rem] sm:rounded-[3.5rem] border border-white/10 shadow-2xl p-6 sm:p-10 flex flex-col items-center text-center overflow-hidden"
      >
        {/* Close Button */}
        <button 
          onClick={() => onClose(totalXP)}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-[100] p-2.5 sm:p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all shadow-xl border border-white/10"
          aria-label="Close"
        >
          <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        {/* Festival Banner */}
        <AnimatePresence>
          {festival && (
            <motion.div 
              initial={{ y: -50 }}
              animate={{ y: 0 }}
              className="absolute top-0 left-0 right-0 py-3 bg-gradient-to-r from-amber-500 to-orange-600 flex items-center justify-center gap-2"
            >
              <span className="text-lg">🎉</span>
              <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">{festival.name} Active</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Section: Streak Flame */}
        <div className="mt-8 sm:mt-12 mb-6 sm:mb-8 relative">
          <motion.div 
            animate={{ 
              scale: [1, 1.1, 1],
              rotate: [0, 2, -2, 0]
            }}
            transition={{ 
              duration: 3, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="text-7xl sm:text-9xl filter drop-shadow-[0_0_30px_rgba(249,115,22,0.4)]"
          >
            🔥
          </motion.div>
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
            className="absolute -bottom-2 -right-2 sm:-bottom-4 sm:-right-4 bg-white text-slate-900 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center font-black text-xl sm:text-2xl shadow-2xl border-4 border-indigo-600"
          >
            {profile.streak}
          </motion.div>
        </div>

        {/* Message Section */}
        <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tighter uppercase italic mb-1 sm:mb-2 leading-tight">
          Streak Maintained!
        </h2>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] sm:text-xs mb-6 sm:mb-10">
          You've studied for {profile.streak} days in a row
        </p>

        {/* Reward Section: XP Breakdown */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={showXP ? { opacity: 1, x: 0 } : {}}
          className="w-full bg-white/5 rounded-2xl sm:rounded-3xl border border-white/5 p-4 sm:p-6 mb-6 sm:mb-10 relative group overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          
          <div className="flex justify-between items-center mb-2 sm:mb-4 relative z-10">
            <span className="text-[8px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest">Daily Reward</span>
            <span className="text-base sm:text-lg font-black text-white">+{dailyLoginXP} XP</span>
          </div>
          <div className="flex justify-between items-center mb-4 sm:mb-6 relative z-10">
            <span className="text-[8px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest">Streak Bonus ({profile.streak}x)</span>
            <span className="text-base sm:text-lg font-black text-indigo-400">+{streakBonus} XP</span>
          </div>
          
          <div className="pt-3 sm:pt-4 border-t border-white/10 flex justify-between items-center relative z-10">
            <span className="text-[10px] sm:text-xs font-black text-white uppercase tracking-widest">Total Today</span>
            <motion.span 
              key={totalXP}
              initial={{ scale: 1.5, color: '#818cf8' }}
              animate={{ scale: 1, color: '#fff' }}
              className="text-2xl sm:text-3xl font-black tracking-tighter"
            >
              {totalXP} XP
            </motion.span>
          </div>
        </motion.div>

        {/* Progress Section: 7-Day Calendar */}
        <div className="flex gap-2 sm:gap-3 mb-8 sm:mb-12">
          {[...Array(7)].map((_, i) => {
            const isCompleted = i < (profile.streak % 7 || 7);
            const isToday = i === (profile.streak % 7 || 7) - 1;
            return (
              <div key={i} className="flex flex-col items-center gap-1 sm:gap-2">
                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center text-xs sm:text-sm transition-all duration-500 ${isCompleted ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]' : 'bg-white/5 text-slate-600 border border-white/5'}`}>
                  {isCompleted ? '✓' : i + 1}
                </div>
                {isToday && <div className="w-1 h-1 bg-indigo-400 rounded-full animate-ping"></div>}
              </div>
            );
          })}
        </div>

        {/* Action Section */}
        <button 
          onClick={() => onClose(totalXP)}
          className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black text-lg uppercase tracking-[0.2em] shadow-2xl shadow-indigo-600/40 hover:bg-indigo-500 hover:scale-[1.02] active:scale-95 transition-all"
        >
          Continue to Dashboard
        </button>
      </motion.div>
    </div>
  );
};

export default StreakModal;
