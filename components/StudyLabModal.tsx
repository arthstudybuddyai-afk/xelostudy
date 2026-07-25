import React, { useState, useMemo } from 'react';
import { StudentProfile } from '../types';

interface StudyLabModalProps {
  profile: StudentProfile;
  onClose: () => void;
  onPurchase: (item: LabItem) => void;
}

export interface LabItem {
    id: string;
    name: string;
    icon: string;
    cost: number;
    desc: string;
    type: 'booster' | 'upgrade' | 'theme' | 'mascot';
    catLabel: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    isFeatured?: boolean;
}

const LAB_ITEMS: LabItem[] = [
    // 🎨 DISTINCT THEMES
    { id: 'theme_xelo_pro', name: 'Xelo Studio Pro', icon: '✨', cost: 0, desc: 'FREE THEME: Modern high-contrast palette with Indigo #4F46E5 & Cyan #06B6D4 accents!', type: 'theme', catLabel: 'FREE THEME', rarity: 'legendary', isFeatured: true },
    { id: 'theme_fifa', name: 'FIFA Gold Champion', icon: '⚽', cost: 0, desc: 'FREE SPECIAL: Premium FIFA Champion Gold & Royal Blue stadium theme!', type: 'theme', catLabel: 'FREE THEME', rarity: 'legendary', isFeatured: true },
    { id: 'theme_dark_matter', name: 'Obsidian Midnight', icon: '🌌', cost: 4000, desc: 'Sleek obsidian canvas optimized for late-night deep focus.', type: 'theme', catLabel: 'LOOK', rarity: 'rare' },
    { id: 'theme_cyber_neon', name: 'Cyberpunk Neon', icon: '⚡', cost: 6000, desc: 'Futuristic electric neon green and magenta high-contrast styling.', type: 'theme', catLabel: 'LOOK', rarity: 'epic', isFeatured: true },
    { id: 'theme_tokyo_sakura', name: 'Tokyo Sakura', icon: '🌸', cost: 3500, desc: 'Soft cherry blossom pink accents on a warm slate aesthetic.', type: 'theme', catLabel: 'LOOK', rarity: 'common' },
    { id: 'theme_gold', name: 'Solar Gold', icon: '👑', cost: 10000, desc: 'Royal gold and amber glow for top-tier academic achievers.', type: 'theme', catLabel: 'LOOK', rarity: 'legendary', isFeatured: true },
    { id: 'theme_forest', name: 'Emerald Zen', icon: '🌲', cost: 3500, desc: 'Serene forest green and deep sage palette to soothe study fatigue.', type: 'theme', catLabel: 'LOOK', rarity: 'common' },
    { id: 'theme_ocean', name: 'Abyssal Ocean', icon: '🌊', cost: 3500, desc: 'Cool aquamarine and deep navy gradients for calm concentration.', type: 'theme', catLabel: 'LOOK', rarity: 'common' },
    { id: 'theme_vaporwave', name: 'Sunset Synthwave', icon: '🌴', cost: 7000, desc: 'Retro 80s magenta, orange, and purple synthwave aesthetic.', type: 'theme', catLabel: 'LOOK', rarity: 'epic' },
    { id: 'theme_matrix', name: 'Matrix Terminal', icon: '📟', cost: 8000, desc: 'Classic green phosphor monospaced code matrix interface.', type: 'theme', catLabel: 'LOOK', rarity: 'epic' },

    // 🤖 DISTINCT MASCOT SKINS
    { id: 'mascot_golden', name: 'Golden Xelo', icon: '🤖', cost: 10000, desc: 'Prestige golden chrome skin for your AI study companion.', type: 'mascot', catLabel: 'MASCOT', rarity: 'legendary', isFeatured: true },
    { id: 'mascot_wizard', name: 'Archmage Xelo', icon: '🧙‍♂️', cost: 5500, desc: 'Mystic wizard mantle with a glowing arcane study orb.', type: 'mascot', catLabel: 'MASCOT', rarity: 'epic' },
    { id: 'mascot_ninja', name: 'Shadow Ninja', icon: '🥷', cost: 4500, desc: 'Covert ninja gear for swift, distraction-free study sprints.', type: 'mascot', catLabel: 'MASCOT', rarity: 'rare' },
    { id: 'mascot_astronaut', name: 'Cosmic Explorer', icon: '👨‍🚀', cost: 7000, desc: 'Zero-gravity space suit with holographic HUD helmet.', type: 'mascot', catLabel: 'MASCOT', rarity: 'epic' },
    { id: 'mascot_scientist', name: 'Quantum Alchemist', icon: '👨‍🔬', cost: 4000, desc: 'Lab coat and safety goggles ready for complex synthesis.', type: 'mascot', catLabel: 'MASCOT', rarity: 'rare' },
    { id: 'mascot_dragon', name: 'Pyromancer Dragon', icon: '🐲', cost: 15000, desc: 'Legendary dragon skin that breathes fire into exam prep.', type: 'mascot', catLabel: 'MASCOT', rarity: 'legendary' },
    { id: 'mascot_pixel', name: '8-Bit Retro Hero', icon: '👾', cost: 3000, desc: 'Old-school arcade pixel art look for nostalgic scholars.', type: 'mascot', catLabel: 'MASCOT', rarity: 'common' },
    { id: 'mascot_knight', name: 'Cyber Paladin', icon: '🛡️', cost: 5000, desc: 'Armored knight protecting your study focus against failure.', type: 'mascot', catLabel: 'MASCOT', rarity: 'rare' },

    // ⚡ BOOSTERS & UTILITIES
    { id: 'hint_pack_10', name: 'Smart Hints x10', icon: '💡', cost: 1500, desc: '10 instant hint tokens to break down complex quiz questions.', type: 'booster', catLabel: 'UTILITY', rarity: 'common' },
    { id: 'hint_pack_50', name: 'Master Hints x50', icon: '🔥', cost: 5000, desc: '50 hint tokens for marathon exam study sessions.', type: 'booster', catLabel: 'UTILITY', rarity: 'rare' },
    { id: 'streak_shield', name: 'Aegis Streak Shield', icon: '🛡️', cost: 2500, desc: 'Automatically protects your daily streak if you miss a day.', type: 'booster', catLabel: 'SAFETY', rarity: 'rare', isFeatured: true },
    { id: 'streak_shield_gold', name: 'Golden Tri-Shield', icon: '🔱', cost: 6500, desc: 'Multi-layer shield that covers up to 3 missed study days.', type: 'booster', catLabel: 'SAFETY', rarity: 'epic' },
    { id: 'xp_booster_2x', name: '2X Speed Surge', icon: '⚡', cost: 2000, desc: 'Earn double XP on all activities for 30 minutes.', type: 'booster', catLabel: 'BOOST', rarity: 'rare' },
    { id: 'xp_booster_3x', name: '3X Focus Overdrive', icon: '🚀', cost: 5000, desc: 'Earn triple XP on all activities for 1 hour.', type: 'booster', catLabel: 'BOOST', rarity: 'epic' },
    { id: 'xp_booster_5x', name: '5X Quantum Charge', icon: '☄️', cost: 12000, desc: 'Earn 5x XP on all activities for 2 full hours.', type: 'booster', catLabel: 'BOOST', rarity: 'legendary' },
    { id: 'booster_discount_card', name: 'Synthesis VIP Pass', icon: '🏷️', cost: 15000, desc: 'Permanent 10% discount on all future Synthesis Lab purchases.', type: 'booster', catLabel: 'ECONOMY', rarity: 'legendary' },

    // 🎓 ACADEMIC POWER-UPS
    { id: 'academic_coding_boost', name: 'Code Terminal Engine', icon: '💻', cost: 8000, desc: 'Unlocks interactive code execution & syntax analysis in chat.', type: 'upgrade', catLabel: 'POWER-UP', rarity: 'epic' },
    { id: 'academic_audio_boost', name: 'AI Audio Summarizer', icon: '🎙️', cost: 10000, desc: 'Transforms lecture audio clips into structured revision notes.', type: 'upgrade', catLabel: 'POWER-UP', rarity: 'legendary' },
    { id: 'academic_formula_sheet', name: 'Formula Vault', icon: '📐', cost: 6000, desc: 'Instant access to multi-disciplinary mathematical & scientific formulas.', type: 'upgrade', catLabel: 'POWER-UP', rarity: 'rare' },
    { id: 'academic_spaced_rep', name: 'Spaced Memory Matrix', icon: '🧠', cost: 9000, desc: 'Neuro-adaptive memory retention algorithm for flashcards.', type: 'upgrade', catLabel: 'POWER-UP', rarity: 'epic' }
];

const StudyLabModal: React.FC<StudyLabModalProps> = ({ profile, onClose, onPurchase }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'theme' | 'mascot' | 'booster' | 'upgrade'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const hasDiscount = useMemo(() => {
    return profile?.unlocks?.includes('booster_discount_card');
  }, [profile?.unlocks]);

  const filteredItems = useMemo(() => {
    return LAB_ITEMS.filter(item => {
      const matchesTab = activeTab === 'all' || item.type === activeTab;
      const matchesSearch = searchQuery.trim() === '' || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.desc.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchQuery]);

  const featuredItems = useMemo(() => {
    return LAB_ITEMS.filter(i => i.isFeatured);
  }, []);

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'legendary':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'epic':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'rare':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      default:
        return 'bg-slate-500/10 text-slate-300 border-slate-500/30';
    }
  };

  return (
    <div className="fixed inset-0 bg-[#020617] z-[300] flex flex-col animate-fade-in text-white font-sans overflow-hidden">
        {/* Ambient Light Effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/15 blur-[140px] rounded-full"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/15 blur-[140px] rounded-full"></div>
        </div>

        {/* Header */}
        <header className="relative z-10 px-6 py-5 lg:px-16 border-b border-white/10 bg-black/40 backdrop-blur-3xl flex flex-col lg:flex-row justify-between items-center gap-5 shrink-0 shadow-2xl">
            <div className="flex items-center gap-5">
                <div className="h-14 w-14 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl border border-white/20 shrink-0 relative group">
                    <span className="text-3xl animate-float">🧪</span>
                    <div className="absolute -inset-1 bg-indigo-500 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-500"></div>
                </div>
                <div>
                    <h2 className="text-2xl lg:text-3xl font-black italic tracking-tighter uppercase leading-none bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                      Synthesis Lab
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 mt-2">
                        <div className="bg-white/5 border border-white/10 px-3.5 py-1 rounded-xl flex items-center gap-2">
                            <span className="text-base font-black text-amber-400">⚡</span>
                            <span className="text-sm font-black text-white">
                                {(profile.xp || 0).toLocaleString()} <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest ml-1">XP</span>
                            </span>
                        </div>
                        <div className="bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-xl flex items-center gap-1.5">
                            <span className="text-sm">💡</span>
                            <span className="text-[11px] font-black text-amber-300 uppercase tracking-wider">{(profile.hintCount || 0)} Hints</span>
                        </div>
                        {hasDiscount && (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-xl flex items-center gap-1.5">
                                <span className="text-sm">🏷️</span>
                                <span className="text-[11px] font-black text-emerald-300 uppercase tracking-wider">VIP 10% OFF</span>
                            </div>
                        )}
                        {profile.streakShields > 0 && (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-xl flex items-center gap-1.5">
                                <span className="text-sm">🛡️</span>
                                <span className="text-[11px] font-black text-emerald-300 uppercase tracking-wider">{profile.streakShields} Shields</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Navigation Tabs & Search */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                <div className="relative w-full sm:w-48">
                  <input
                    type="text"
                    placeholder="Search lab..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2 text-xs text-white/40 hover:text-white">✕</button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-2xl border border-white/10 w-full sm:w-auto overflow-x-auto">
                    {[
                      { id: 'all', label: 'All Items', icon: '📦' },
                      { id: 'theme', label: 'Themes', icon: '🎨' },
                      { id: 'mascot', label: 'Avatars', icon: '🤖' },
                      { id: 'booster', label: 'Boosters', icon: '⚡' },
                      { id: 'upgrade', label: 'Power-Ups', icon: '🎓' },
                    ].map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as any)}
                          className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap ${
                            activeTab === tab.id
                              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25 border border-white/20'
                              : 'text-white/40 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <span>{tab.icon}</span>
                          <span>{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Close Button */}
            <button 
                onClick={onClose} 
                className="p-3 bg-white/5 hover:bg-rose-500/20 text-white/60 hover:text-rose-400 rounded-2xl transition-all border border-white/10 flex items-center justify-center group shrink-0"
                title="Close Lab"
            >
                <svg className="h-5 w-5 group-hover:rotate-90 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-6 py-8 lg:px-16 relative z-10">
            {/* Featured Section (when tab is ALL and search is empty) */}
            {activeTab === 'all' && searchQuery === '' && (
                <section className="mb-12">
                    <div className="flex items-center gap-2.5 mb-6">
                        <span className="text-xl">✨</span>
                        <h3 className="text-lg font-black uppercase tracking-wider text-white/90">Featured Lab Drops</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {featuredItems.map(item => {
                            const isConsumable = item.type === 'booster';
                            const isOwned = !isConsumable && (profile.unlocks?.includes(item.id) || item.cost === 0 || profile.activeTheme === item.id || profile.activeSkin === item.id);
                            const isEquipped = (item.type === 'theme' && profile.activeTheme === item.id) || (item.type === 'mascot' && profile.activeSkin === item.id);
                            const actualCost = isOwned ? 0 : (hasDiscount ? Math.floor(item.cost * 0.9) : item.cost);
                            const canAfford = (profile.xp || 0) >= actualCost;
                            const rarityStyle = getRarityBadge(item.rarity);

                            return (
                                <div key={item.id} className={`group relative p-6 lg:p-8 rounded-[2.5rem] border transition-all overflow-hidden bg-white/5 backdrop-blur-2xl ${isEquipped ? 'border-indigo-500/80 shadow-2xl shadow-indigo-500/20 bg-indigo-500/10' : 'border-white/10 hover:border-white/30'}`}>
                                    <div className={`absolute top-4 right-4 px-3 py-1 rounded-lg font-black text-[9px] tracking-widest uppercase border ${rarityStyle}`}>
                                        {item.rarity}
                                    </div>
                                    
                                    <div className="relative z-10">
                                        <div className="h-20 w-20 rounded-2xl flex items-center justify-center text-5xl bg-black/40 border border-white/10 mb-6 group-hover:scale-105 transition-transform duration-300 shadow-inner">
                                            {item.icon}
                                        </div>
                                        <div className="mb-6">
                                            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">{item.catLabel}</p>
                                            <h4 className="text-xl font-black uppercase mb-2 leading-snug">{item.name}</h4>
                                            <p className="text-xs text-white/50 font-medium leading-relaxed">{item.desc}</p>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                                            <div className="flex flex-col">
                                                {hasDiscount && !isOwned && <span className="text-[9px] text-white/30 line-through">{item.cost.toLocaleString()} XP</span>}
                                                <div className="text-lg font-black text-amber-300 flex items-center gap-1">
                                                    {isOwned ? (
                                                      <span className="text-emerald-400 text-xs tracking-wider uppercase font-black">{isEquipped ? 'ACTIVE' : 'OWNED'}</span>
                                                    ) : (
                                                      <>
                                                        <span>{actualCost.toLocaleString()}</span>
                                                        <span className="text-[10px] text-indigo-300 font-bold">XP</span>
                                                      </>
                                                    )}
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => { if (canAfford) onPurchase(item); }}
                                                disabled={isEquipped || (isOwned && item.type === 'upgrade')}
                                                className={`px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all shadow-md ${
                                                  isEquipped 
                                                    ? 'bg-indigo-500 text-white border border-indigo-300/40 cursor-default' 
                                                    : isOwned 
                                                    ? 'bg-emerald-500 text-black hover:bg-emerald-400 border border-emerald-400' 
                                                    : canAfford 
                                                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black hover:brightness-110' 
                                                    : 'bg-white/5 text-white/20 border border-white/5 cursor-not-allowed'
                                                }`}
                                            >
                                                {isEquipped ? 'Active' : isOwned ? (item.type === 'upgrade' ? 'Unlocked' : 'Equip') : 'Unlock'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Catalog Grid */}
            <section>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2.5">
                        <span className="text-xl">📦</span>
                        <h3 className="text-lg font-black uppercase tracking-wider text-white/90">
                            {activeTab === 'all' ? 'All Catalog Items' : `${activeTab.toUpperCase()} COLLECTION`}
                        </h3>
                    </div>
                    <span className="text-xs text-white/40 font-bold">{filteredItems.length} items available</span>
                </div>

                {filteredItems.length === 0 ? (
                  <div className="py-20 text-center bg-white/5 rounded-3xl border border-white/10">
                    <span className="text-4xl block mb-3">🔍</span>
                    <p className="text-sm font-bold text-white/60">No matching items found.</p>
                    <button onClick={() => { setActiveTab('all'); setSearchQuery(''); }} className="mt-3 text-xs text-indigo-400 underline font-black uppercase">Reset Filters</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pb-20">
                      {filteredItems.map(item => {
                          const isConsumable = item.type === 'booster';
                          const isOwned = !isConsumable && (profile.unlocks?.includes(item.id) || item.cost === 0 || profile.activeTheme === item.id || profile.activeSkin === item.id);
                          const isEquipped = (item.type === 'theme' && profile.activeTheme === item.id) || (item.type === 'mascot' && profile.activeSkin === item.id);
                          const actualCost = isOwned ? 0 : (hasDiscount ? Math.floor(item.cost * 0.9) : item.cost);
                          const canAfford = (profile.xp || 0) >= actualCost;
                          const rarityStyle = getRarityBadge(item.rarity);

                          return (
                              <div key={item.id} className={`group relative p-5 rounded-3xl border transition-all flex flex-col justify-between bg-white/5 backdrop-blur-xl ${
                                isEquipped ? 'border-indigo-500/80 bg-indigo-500/10' : isOwned ? 'border-white/15 bg-white/5' : 'border-white/10 hover:border-white/25'
                              }`}>
                                  <div>
                                      <div className="flex justify-between items-start mb-4">
                                          <div className="h-14 w-14 rounded-2xl flex items-center justify-center text-3xl bg-black/40 border border-white/10 group-hover:scale-110 transition-transform">
                                              {item.icon}
                                          </div>
                                          <div className={`px-2 py-0.5 rounded-md font-black text-[8px] tracking-widest uppercase border ${rarityStyle}`}>
                                              {item.rarity}
                                          </div>
                                      </div>
                                      <div className="mb-4">
                                          <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">{item.catLabel}</p>
                                          <h4 className="text-base font-black uppercase mb-1 leading-tight text-white">{item.name}</h4>
                                          <p className="text-[11px] text-white/50 font-medium leading-relaxed">{item.desc}</p>
                                      </div>
                                  </div>
                                  
                                  <div className="flex flex-col gap-2.5 pt-3 border-t border-white/10">
                                      <div className="flex justify-between items-center px-1">
                                          <div className="flex flex-col">
                                              {hasDiscount && !isOwned && <span className="text-[8px] text-white/30 line-through mb-0.5">{item.cost.toLocaleString()} XP</span>}
                                              <span className="text-xs font-black text-amber-300">
                                                {isOwned ? (isEquipped ? 'ACTIVE' : 'FREE EQUIP') : `${actualCost.toLocaleString()} XP`}
                                              </span>
                                          </div>
                                          {isEquipped && <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Active</span>}
                                      </div>
                                      <button 
                                          onClick={() => { if (canAfford) onPurchase(item); }}
                                          disabled={isEquipped || (isOwned && item.type === 'upgrade')}
                                          className={`w-full py-2.5 rounded-xl font-black text-[9px] uppercase tracking-wider transition-all ${
                                            isEquipped 
                                              ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 cursor-default' 
                                              : isOwned 
                                              ? 'bg-emerald-500 text-black border border-emerald-400 hover:bg-emerald-400' 
                                              : canAfford 
                                              ? 'bg-white border border-white text-black hover:bg-amber-400 hover:border-amber-400' 
                                              : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
                                          }`}
                                      >
                                          {isEquipped ? 'Equipped' : isOwned ? (item.type === 'upgrade' ? 'Unlocked' : 'Equip') : 'Unlock Item'}
                                      </button>
                                  </div>
                              </div>
                          );
                      })}
                  </div>
                )}
            </section>
        </main>

        {/* Footer Bar */}
        <footer className="relative z-10 px-6 py-3.5 lg:px-16 border-t border-white/10 bg-black/60 backdrop-blur-3xl flex justify-between items-center shrink-0">
            <div className="flex items-center gap-4">
                <div className="flex flex-col">
                    <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Collection Unlocked</span>
                    <div className="flex items-center gap-2 mt-0.5">
                        <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: `${Math.min(100, ((profile.unlocks?.length || 0) / LAB_ITEMS.length) * 100)}%` }}></div>
                        </div>
                        <span className="text-[10px] font-black text-indigo-300">{profile.unlocks?.length || 0} / {LAB_ITEMS.length}</span>
                    </div>
                </div>
            </div>
            <div className="text-[9px] font-black text-white/30 uppercase tracking-widest">XeloStudy Synthesis Lab v3.0</div>
        </footer>

        <style>{`
            @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
            .animate-float { animation: float 3s ease-in-out infinite; }
        `}</style>
    </div>
  );
};

export default StudyLabModal;
