
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StudentProfile } from '../types';
import { Zap, Gift, Calendar, Star, Trophy, Sparkles, CheckCircle2 } from 'lucide-react';

interface DailyRewardsModalProps {
    profile: StudentProfile;
    onClaim: (xp: number, theme?: string) => void;
    onClose: () => void;
}

const SPECIAL_OCCASIONS = [
    { date: '01-01', name: 'New Year', bonus: 7500, icon: '🎆', theme: 'theme_midnight' },
    { date: '01-14', name: 'Makar Sankranti', bonus: 7000, icon: '🪁', theme: 'theme_sunset' },
    { date: '01-19', name: 'MLK Day', bonus: 7000, icon: '⚖️', theme: 'theme_nature' },
    { date: '01-22', name: 'Vasant Panchami', bonus: 7000, icon: '🎻', theme: 'theme_gold' },
    { date: '01-25', name: 'Burns Night', bonus: 7000, icon: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', theme: 'theme_nature' },
    { date: '01-26', name: 'Republic Day', bonus: 8000, icon: '🇮🇳', theme: 'theme_nature' },
    { date: '02-14', name: 'Valentine\'s Day', bonus: 7000, icon: '💖', theme: 'theme_candy' },
    { date: '02-15', name: 'Maha Shivaratri', bonus: 7000, icon: '🔱', theme: 'theme_midnight' },
    { date: '02-16', name: 'Presidents\' Day', bonus: 7000, icon: '🏛️', theme: 'theme_nature' },
    { date: '03-03', name: 'Holi', bonus: 7500, icon: '🎨', theme: 'theme_neon' },
    { date: '03-17', name: 'St Patrick\'s Day', bonus: 7000, icon: '☘️', theme: 'theme_nature' },
    { date: '03-20', name: 'Eid al-Fitr', bonus: 7500, icon: '🌙', theme: 'theme_gold' },
    { date: '03-27', name: 'Ram Navami', bonus: 7000, icon: '🏹', theme: 'theme_gold' },
    { date: '03-31', name: 'Mahavir Jayanti', bonus: 7000, icon: '☸️', theme: 'theme_nature' },
    { date: '04-03', name: 'Good Friday', bonus: 7000, icon: '✝️', theme: 'theme_nature' },
    { date: '04-06', name: 'Easter Monday', bonus: 7000, icon: '🥚', theme: 'theme_candy' },
    { date: '04-14', name: 'Ambedkar Jayanti', bonus: 7500, icon: '⚖️', theme: 'theme_nature' },
    { date: '05-01', name: 'Buddha Purnima', bonus: 7000, icon: '🧘', theme: 'theme_nature' },
    { date: '05-04', name: 'Early May Bank Holiday', bonus: 7000, icon: '🏦', theme: 'theme_nature' },
    { date: '05-10', name: 'Mother\'s Day', bonus: 7000, icon: '💐', theme: 'theme_candy' },
    { date: '05-25', name: 'Memorial Day / Spring Bank Holiday', bonus: 7000, icon: '🎖️', theme: 'theme_nature' },
    { date: '05-27', name: 'Eid al-Adha', bonus: 7500, icon: '🐑', theme: 'theme_gold' },
    { date: '06-19', name: 'Juneteenth', bonus: 7000, icon: '✊🏾', theme: 'theme_nature' },
    { date: '06-21', name: 'Father\'s Day', bonus: 7000, icon: '👔', theme: 'theme_nature' },
    { date: '07-04', name: 'Independence Day (US)', bonus: 7500, icon: '🇺🇸', theme: 'theme_sunset' },
    { date: '07-12', name: 'Battle of the Boyne', bonus: 7000, icon: '⚔️', theme: 'theme_nature' },
    { date: '07-16', name: 'Muharram', bonus: 7000, icon: '🏴', theme: 'theme_midnight' },
    { date: '08-15', name: 'Independence Day (IN)', bonus: 8000, icon: '🇮🇳', theme: 'theme_nature' },
    { date: '08-28', name: 'Raksha Bandhan', bonus: 7000, icon: '🧵', theme: 'theme_gold' },
    { date: '08-31', name: 'Summer Bank Holiday', bonus: 7000, icon: '🏖️', theme: 'theme_sunset' },
    { date: '09-04', name: 'Janmashtami', bonus: 7000, icon: '🏺', theme: 'theme_gold' },
    { date: '09-05', name: 'Teachers Day', bonus: 7500, icon: '👨‍🏫', theme: 'theme_nature' },
    { date: '09-07', name: 'Labor Day', bonus: 7000, icon: '🛠️', theme: 'theme_nature' },
    { date: '10-02', name: 'Gandhi Jayanti', bonus: 7500, icon: '👓', theme: 'theme_nature' },
    { date: '10-12', name: 'Columbus Day', bonus: 7000, icon: '⛵', theme: 'theme_nature' },
    { date: '10-20', name: 'Dussehra', bonus: 7500, icon: '🏹', theme: 'theme_gold' },
    { date: '10-29', name: 'Karva Chauth', bonus: 7000, icon: '🌕', theme: 'theme_gold' },
    { date: '10-31', name: 'Halloween', bonus: 7500, icon: '🎃', theme: 'theme_midnight' },
    { date: '11-08', name: 'Diwali', bonus: 8500, icon: '🪔', theme: 'theme_gold' },
    { date: '11-11', name: 'Veterans Day', bonus: 7000, icon: '🎖️', theme: 'theme_nature' },
    { date: '11-24', name: 'Guru Nanak Jayanti', bonus: 7000, icon: '☬', theme: 'theme_nature' },
    { date: '11-26', name: 'Thanksgiving', bonus: 7500, icon: '🦃', theme: 'theme_sunset' },
    { date: '11-30', name: 'St Andrew\'s Day', bonus: 7000, icon: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', theme: 'theme_nature' },
    { date: '12-25', name: 'Christmas', bonus: 8000, icon: '🎄', theme: 'theme_winter' },
    { date: '12-26', name: 'Boxing Day', bonus: 7000, icon: '🎁', theme: 'theme_winter' },
];

export default function DailyRewardsModal({ profile, onClaim, onClose }: DailyRewardsModalProps) {
    const toDateStr = (date: Date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    const today = new Date();
    const dateStr = toDateStr(today);
    const monthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // Derive claimed status dynamically from the profile prop so it remains perfectly in sync
    const claimedToday = !!profile.rewardHistory?.includes(dateStr);

    // Compute occasion once based on the theme mapping
    const occasion = React.useMemo(() => {
        return SPECIAL_OCCASIONS.find(o => o.date === monthDay) || null;
    }, [monthDay]);

    // Deterministically compute reward amount so that it is stable and doesn't change on profile update
    const rewardAmount = React.useMemo(() => {
        const email = profile.email || "student";
        let hash = 0;
        const str = `${email}-${dateStr}`;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash = hash & hash;
        }
        const absHash = Math.abs(hash);
        const baseXP = 500 + (absHash % 500); // stable 500-999 XP
        return baseXP + (occasion?.bonus || 0);
    }, [profile.email, dateStr, occasion]);

    const [isRevealed, setIsRevealed] = useState(() => claimedToday);
    const [showIntro, setShowIntro] = useState(!localStorage.getItem('xeloStudyRewardsIntroSeen'));

    // Keep isRevealed synced if claimedToday becomes true
    useEffect(() => {
        if (claimedToday) {
            setIsRevealed(true);
        }
    }, [claimedToday]);

    const handleClaim = () => {
        if (claimedToday) return;
        setIsRevealed(true);
        setTimeout(() => {
            onClaim(rewardAmount, occasion?.theme);
        }, 800);
    };

    const closeIntro = () => {
        setShowIntro(false);
        localStorage.setItem('xeloStudyRewardsIntroSeen', 'true');
    };

    // Generate a monthly grid (35 days to cover most months)
    const days = Array.from({ length: 35 }, (_, i) => {
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const startDay = startOfMonth.getDay() === 0 ? 6 : startOfMonth.getDay() - 1; // Monday start
        
        const date = new Date(today.getFullYear(), today.getMonth(), i - startDay + 1);
        const dateStr = toDateStr(date);
        const monthDay = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const isToday = toDateStr(new Date()) === dateStr;
        const isClaimed = profile.rewardHistory?.includes(dateStr);
        const special = SPECIAL_OCCASIONS.find(o => o.date === monthDay);
        const isCurrentMonth = date.getMonth() === today.getMonth();

        return {
            dateStr,
            isToday,
            isClaimed,
            special,
            dayNum: date.getDate(),
            isCurrentMonth
        };
    });

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
                onClick={onClose}
            />

            <AnimatePresence>
                {showIntro && (
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="absolute inset-0 z-[210] flex items-center justify-center p-4"
                    >
                        <div className="bg-white rounded-[3rem] p-8 sm:p-12 max-w-lg w-full text-center shadow-[0_0_50px_rgba(79,70,229,0.3)] border-4 border-indigo-600 relative overflow-hidden">
                            <div className="absolute -top-20 -left-20 w-40 h-40 bg-indigo-600/10 rounded-full blur-3xl" />
                            <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-rose-600/10 rounded-full blur-3xl" />
                            
                            <div className="relative z-10 space-y-6">
                                <div className="w-24 h-24 bg-indigo-600 rounded-3xl mx-auto flex items-center justify-center text-4xl shadow-2xl animate-bounce">
                                    🚀
                                </div>
                                <h3 className="text-3xl font-black italic uppercase tracking-tighter text-slate-900 leading-none">
                                    Welcome to <br/><span className="text-indigo-600">Daily Rewards!</span>
                                </h3>
                                <p className="text-slate-500 font-bold text-sm leading-relaxed">
                                    Unlock mysterious XP caches every single day! <br/>
                                    Plus, catch <span className="text-rose-500">Holiday Specials</span> for exclusive themes and massive bonuses!
                                </p>
                                <div className="grid grid-cols-2 gap-4 pt-4">
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                        <p className="text-2xl mb-1">🎁</p>
                                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Mystery XP</p>
                                    </div>
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                        <p className="text-2xl mb-1">🎭</p>
                                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Daily Themes</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={closeIntro}
                                    className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95"
                                >
                                    Let's Go!
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative w-full max-w-4xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                {/* Header */}
                <div className="p-8 bg-gradient-to-br from-indigo-600 to-violet-700 text-white relative overflow-hidden shrink-0">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl animate-pulse" />
                    <div className="relative z-10 flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="text-center sm:text-left">
                            <h2 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter mb-2 flex items-center gap-3 justify-center sm:justify-start">
                                <Gift className="w-8 h-8 sm:w-10 sm:h-10" />
                                Daily Rewards
                            </h2>
                            <p className="text-indigo-100 font-medium text-sm sm:text-base opacity-80">Login daily to claim your XP and special event bonuses!</p>
                        </div>
                        <div className="bg-white/20 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/20 flex items-center gap-4">
                            <div className="text-right">
                                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 leading-none mb-1">Current Streak</p>
                                <p className="text-2xl font-black leading-none">{profile.streak || 0} Days</p>
                            </div>
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-xl">
                                <Zap className="w-7 h-7 fill-current" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8 scrollable-container bg-slate-50/50">
                    {/* Today's Reward Card */}
                    <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150 duration-700" />
                        
                        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-8">
                            <div className="flex items-center gap-6">
                                <motion.div 
                                    animate={!claimedToday ? { rotate: [0, -5, 5, -5, 5, 0] } : {}}
                                    transition={{ repeat: Infinity, duration: 2 }}
                                    className={`w-20 h-20 rounded-3xl flex items-center justify-center text-3xl shadow-2xl ${claimedToday ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-600 text-white'}`}
                                >
                                    {occasion ? occasion.icon : (claimedToday ? '✅' : '🎁')}
                                </motion.div>
                                <div>
                                    <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-1">
                                        {occasion ? `${occasion.name} Special!` : "Today's Mystery Reward"}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-indigo-600 fill-current" />
                                        <AnimatePresence mode="wait">
                                            {isRevealed ? (
                                                <motion.p 
                                                    key="revealed"
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="text-indigo-600 font-black text-xl"
                                                >
                                                    {rewardAmount} XP
                                                </motion.p>
                                            ) : (
                                                <motion.p 
                                                    key="mystery"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="text-slate-400 font-bold italic"
                                                >
                                                    ??? XP
                                                </motion.p>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={handleClaim}
                                disabled={claimedToday}
                                className={`px-10 py-5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl ${
                                    claimedToday 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 active:scale-95 shadow-indigo-200'
                                }`}
                            >
                                {claimedToday ? 'Claimed Today' : 'Reveal & Claim'}
                            </button>
                        </div>

                        {occasion && occasion.theme && (
                            <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-2xl">
                                        🎭
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-rose-500 leading-none mb-1">Special Holiday Perk</p>
                                        <h4 className="text-sm font-black text-slate-900 uppercase">Free Theme: {occasion.theme.replace('theme_', '').toUpperCase()}</h4>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">
                                    <Sparkles className="w-3 h-3" />
                                    Active for 24h
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Reward Grid */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest flex items-center gap-3">
                                <Calendar className="w-5 h-5 text-indigo-600" />
                                Reward Calendar
                            </h3>
                            <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-indigo-600" /> Special Event</div>
                                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Claimed</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 gap-2 sm:gap-3">
                            {days.map((day, idx) => (
                                <div 
                                    key={idx}
                                    className={`relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                                        !day.isCurrentMonth
                                        ? 'opacity-20 border-transparent'
                                        : day.isToday 
                                        ? 'border-indigo-600 bg-indigo-50/50 shadow-lg shadow-indigo-100' 
                                        : day.isClaimed
                                        ? 'border-emerald-100 bg-emerald-50/30 grayscale'
                                        : day.special
                                        ? 'border-amber-200 bg-amber-50/50'
                                        : 'border-slate-100 bg-white'
                                    }`}
                                >
                                    <span className={`text-[8px] font-black absolute top-1 left-1.5 ${day.isToday ? 'text-indigo-600' : 'text-slate-300'}`}>
                                        {day.dayNum}
                                    </span>
                                    
                                    {day.isCurrentMonth && (
                                        <>
                                            <div className="text-sm sm:text-base mb-0.5">
                                                {day.isClaimed ? '✅' : (day.special ? day.special.icon : '💎')}
                                            </div>
                                            
                                            {day.special && (
                                                <span className="text-[6px] font-black uppercase tracking-tighter text-amber-600 text-center px-0.5 leading-none">
                                                    {day.special.name}
                                                </span>
                                            )}
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-center shrink-0">
                    <button 
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 font-black text-[10px] uppercase tracking-widest transition-all"
                    >
                        Close Rewards
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
