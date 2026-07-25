
import React, { useState, useEffect } from 'react';
import { StudentProfile } from '../types';
import { validateUserInput } from '../services/geminiService';
import Logo from './Logo';
import { ADMIN_EMAIL } from '../constants';

const STUDENTS_KEY = 'xeloStudyStudents';

interface StudentAuthProps {
  onLogin: (email: string) => void;
  onBack: () => void;
}

const StudentAuth: React.FC<StudentAuthProps> = ({ onLogin, onBack }) => {
  const [formData, setFormData] = useState({ name: '', email: '', gradeLevel: 'Grade 9' });
  const [errorMessage, setErrorMessage] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);
  const [savedAccounts, setSavedAccounts] = useState<StudentProfile[]>([]);
  const [showNewUserForm, setShowNewUserForm] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STUDENTS_KEY);
    if (stored) {
      const parsed: StudentProfile[] = JSON.parse(stored);
      const sanitized = parsed.map(s => ({
        ...s,
        xp: (s.xp && s.xp >= 100000) ? 0 : s.xp,
        unlocks: Array.from(new Set([...(s.unlocks || []), 'theme_fifa', 'theme_xelo_pro']))
      }));
      localStorage.setItem(STUDENTS_KEY, JSON.stringify(sanitized));
      const unique = Array.from(new Map(sanitized.map(s => [s.email.toLowerCase(), s])).values());
      setSavedAccounts(unique);
    }
  }, []);

  const handleAuthentication = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, email } = formData;
    const cleanEmail = email.trim().toLowerCase();
    
    if (!cleanEmail || !cleanEmail.includes('@')) { 
        setErrorMessage('PROTOCOL ERROR: Valid email required.'); 
        return; 
    }

    setIsValidating(true);
    setErrorMessage('');

    try {
      const storedStudents: StudentProfile[] = JSON.parse(localStorage.getItem(STUDENTS_KEY) || '[]');
      const existing = storedStudents.find(s => s.email.toLowerCase() === cleanEmail);

      if (existing) {
        setIsValidating(false);
        onLogin(existing.email);
      } else {
        if (!name.trim()) { 
          setErrorMessage('Please enter your name to create a new profile.'); 
          setIsValidating(false); 
          setShowNewUserForm(true); 
          return; 
        }

        let isValid = true;
        try {
          isValid = await validateUserInput(name.trim(), 'name');
        } catch (err) {
          console.warn('Name validation skipped:', err);
        }

        if (!isValid) { 
            setErrorMessage("Please enter a valid display name."); 
            setIsValidating(false); 
            return; 
        }

        const isAdmin = ADMIN_EMAIL.map(e => e.toLowerCase()).includes(cleanEmail);
        const newProfile: StudentProfile = { 
          name: name.trim(), 
          nameLower: name.trim().toLowerCase(),
          email: cleanEmail,
          gradeLevel: formData.gradeLevel || 'Grade 9',
          streak: 1, lastActive: Date.now(),
          xp: 0, 
          badges: isAdmin ? ['MASTER_ARCHITECT'] : [], 
          unlocks: isAdmin ? ['toolkit_plus', 'deep_notes', 'theme_cyber_neon', 'mascot_golden'] : ['toolkit_plus'], 
          inventory: [], hintCount: 2,
          streakShields: 0,
          activeTheme: isAdmin ? 'theme_cyber_neon' : undefined,
          activeSkin: isAdmin ? 'mascot_golden' : undefined,
          stats: { gamesWon: 0, scramblesSolved: 0, hangmanWins: 0, matchesCompleted: 0, storiesFinished: 0 },
          achievements: [],
          notifications: []
        };
        
        const updatedStudents = [newProfile, ...storedStudents];
        const uniqueStudents = Array.from(new Map(updatedStudents.map(s => [s.email.toLowerCase(), s])).values());
        localStorage.setItem(STUDENTS_KEY, JSON.stringify(uniqueStudents));
        
        setIsValidating(false);
        onLogin(newProfile.email);
      }
    } catch (error) { 
        console.error("Auth Error:", error);
        setErrorMessage("LINK FAILURE: Connection lost or authentication failed."); 
        setIsValidating(false); 
    }
  };

  const handleSavedAccountLogin = (email: string) => {
    setLoadingEmail(email);
    onLogin(email);
  };

  return (
    <div className="relative min-h-screen w-full bg-[#020617] flex flex-col items-center justify-center p-6 overflow-hidden font-sans">
      <div className="absolute inset-0"><div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-indigo-600/10 blur-[150px] rounded-full"></div></div>

      <button onClick={onBack} className="absolute top-8 left-8 z-20 text-[10px] font-black uppercase tracking-widest text-indigo-400/40 hover:text-indigo-400 transition-all flex items-center gap-2">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M15 19l-7-7 7-7" /></svg> Go Back
      </button>

      <div className="relative z-10 w-full max-w-md bg-white/5 backdrop-blur-3xl rounded-[3.5rem] p-12 border border-white/10 shadow-2xl animate-pop-in">
        <div className="text-center mb-10">
            <Logo className="h-24 w-24 mx-auto mb-6 drop-shadow-[0_0_20px_rgba(99,102,241,0.5)]" isAnimating={true} />
            <h2 className="text-3xl font-black text-white tracking-tighter uppercase mb-1">Scholar Link</h2>
            <p className="text-indigo-200/30 font-bold uppercase tracking-widest text-[9px]">Connect your academic node</p>
        </div>

        {savedAccounts.length > 0 && !showNewUserForm ? (
            <div className="space-y-4">
                <div className="grid gap-3">
                    {savedAccounts.slice(0, 3).map((acc) => (
                        <button 
                            key={acc.email} 
                            onClick={() => handleSavedAccountLogin(acc.email)} 
                            disabled={isValidating || !!loadingEmail} 
                            className="w-full flex items-center p-4 rounded-[1.5rem] bg-white/5 border border-white/5 hover:border-indigo-500/50 hover:bg-white/10 transition-all text-left group disabled:opacity-50"
                        >
                            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                {loadingEmail === acc.email ? (
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    acc.name.charAt(0)
                                )}
                            </div>
                            <div className="ml-4 flex-1">
                                <p className="font-black text-white text-sm uppercase">{acc.name}</p>
                                <p className="text-[9px] font-bold text-white/20">XP {acc.xp}</p>
                            </div>
                            <svg className="h-4 w-4 text-white/10 group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M9 5l7 7-7 7" /></svg>
                        </button>
                    ))}
                </div>
                <button onClick={() => setShowNewUserForm(true)} className="w-full py-4 text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:text-white transition-all">Register New Node</button>
                <button 
                    type="button" 
                    onClick={() => onLogin('guest@xelo.anon')} 
                    className="w-full py-4 bg-white/5 border border-white/10 text-white/40 rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] hover:bg-white/10 hover:text-white transition-all"
                >
                    CONTINUE AS GUEST
                </button>
            </div>
        ) : (
            <div className="space-y-5">
                <form onSubmit={handleAuthentication} className="space-y-5">
                {errorMessage && <p className="text-rose-400 text-[10px] font-black uppercase bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20 animate-shake">{errorMessage}</p>}
                
                {showNewUserForm && (
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-white/20 uppercase tracking-widest ml-2">Identity Name</label>
                            <input name="name" type="text" required value={formData.name} placeholder="e.g. Alex" onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-[1.5rem] outline-none font-bold text-white placeholder:text-white/10" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-black text-white/20 uppercase tracking-widest ml-2">Grade Level (Required)</label>
                            <select name="gradeLevel" required value={formData.gradeLevel} onChange={(e) => setFormData({...formData, gradeLevel: e.target.value})} className="w-full px-6 py-4 bg-slate-900 border border-white/10 rounded-[1.5rem] outline-none font-bold text-white focus:border-indigo-500">
                                {['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Undergrad'].map((g) => (
                                    <option key={g} value={g} className="bg-slate-900 text-white font-bold">{g}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}
                
                <div className="space-y-1">
                    <label className="text-[9px] font-black text-white/20 uppercase tracking-widest ml-2">Official Email</label>
                    <input name="email" type="email" required value={formData.email} placeholder="buddy@registry.com" onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-[1.5rem] outline-none font-bold text-white placeholder:text-white/10" />
                </div>

                <button type="submit" disabled={isValidating} className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-black uppercase tracking-widest text-xs shadow-xl hover:bg-indigo-700 transition-all active:scale-95 mt-4">
                    {isValidating ? 'SYNCHRONIZING...' : 'AUTHORIZE LINK'}
                </button>

                <button 
                    type="button" 
                    onClick={() => onLogin('guest@xelo.anon')} 
                    className="w-full py-4 mt-2 bg-white/5 border border-white/10 text-white/40 rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] hover:bg-white/10 hover:text-white transition-all"
                >
                    CONTINUE AS GUEST
                </button>
                
                {savedAccounts.length > 0 && (
                    <button type="button" onClick={() => setShowNewUserForm(false)} className="w-full py-2 text-[10px] font-black uppercase text-white/20 hover:text-white tracking-widest">Return to Identities</button>
                )}
                </form>
            </div>
        )}
      </div>
    </div>
  );
};

export default StudentAuth;
