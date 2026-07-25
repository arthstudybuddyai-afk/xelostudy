
import React, { useState, useEffect } from 'react';
import { TeacherProfile } from '../types';
import { validateUserInput } from '../services/geminiService';
import Logo from './Logo';
import { INDIAN_LOCATIONS } from '../constants/locations';
import { ADMIN_EMAIL } from '../constants';
import { subscribeTeachers, upsertTeacherProfile } from '../services/firebase';

const TEACHERS_KEY = 'xeloStudyTeachers';

interface TeacherAuthProps {
  onLogin: (email: string) => void;
  onBack: () => void;
}

const TeacherAuth: React.FC<TeacherAuthProps> = ({ onLogin, onBack }) => {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', location: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [recentTeachers, setRecentTeachers] = useState<TeacherProfile[]>([]);
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    // Local storage fallback initial load
    const stored = localStorage.getItem(TEACHERS_KEY);
    if (stored) {
      try {
        const parsed: TeacherProfile[] = JSON.parse(stored);
        const unique = Array.from(new Map(parsed.map(t => [t.email.toLowerCase(), t])).values());
        setRecentTeachers(unique);
        if (unique.length === 0) setIsRegistering(true);
      } catch (e) {
        setIsRegistering(true);
      }
    } else {
      setIsRegistering(true);
    }

    // Subscribe to Firebase Firestore real-time updates for Teachers
    const unsubscribe = subscribeTeachers((firestoreTeachers) => {
      if (firestoreTeachers && firestoreTeachers.length > 0) {
        const unique = Array.from(new Map(firestoreTeachers.map(t => [t.email.toLowerCase(), t])).values());
        setRecentTeachers(unique);
        setIsRegistering(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleAuthentication = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, email, phone, location } = formData;
    const cleanEmail = email.trim().toLowerCase();
    
    if (!cleanEmail.includes('@')) { 
        setErrorMessage('VALIDATION ERROR: Institutional email required.'); 
        return; 
    }

    setIsValidating(true);
    setErrorMessage('');

    try {
      const existing = recentTeachers.find(t => t.email.toLowerCase() === cleanEmail);

      if (existing) {
        setIsValidating(false);
        onLogin(existing.email);
      } else {
        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length < 10) {
          setErrorMessage(`PROTOCOL ERROR: Phone must contain at least 10 digits.`);
          setIsValidating(false);
          return;
        }

        if (!name.trim() || !location.trim()) { 
            setErrorMessage('IDENTITY ERROR: All fields are mandatory.'); 
            setIsValidating(false); 
            return; 
        }

        let isNameValid = true;
        try {
          isNameValid = await validateUserInput(name.trim(), 'name');
        } catch (err) {
          console.warn('Name validation skipped due to network timeout:', err);
        }

        if (!isNameValid) { 
          setErrorMessage("IDENTITY REJECTED: Please provide a valid name."); 
          setIsValidating(false); 
          return; 
        }

        const newProfile: TeacherProfile = { 
            name: name.trim(), 
            email: cleanEmail, 
            phone: cleanPhone,
            location: location.trim(), 
            likes: 0
        };
        
        // Save to Firebase Firestore & local cache
        await upsertTeacherProfile(newProfile);
        
        setIsValidating(false);
        onLogin(newProfile.email);
      }
    } catch (error) {
      console.error("Teacher authentication error:", error);
      setErrorMessage("LINK FAILURE: Unable to sync identity. Please try again.");
      setIsValidating(false);
    }
  };

  const handleSavedAccountLogin = (email: string) => {
    setIsValidating(true);
    onLogin(email);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#020617] p-6 font-sans text-white">
      <button onClick={onBack} className="absolute top-10 left-10 text-[10px] font-black uppercase tracking-[0.5em] text-indigo-400/40 hover:text-white transition-all flex items-center gap-3">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path d="M15 19l-7-7 7-7" /></svg>
        Go Back
      </button>

      <div className="w-full max-w-md bg-white/5 backdrop-blur-3xl rounded-[3.5rem] border border-white/10 shadow-2xl overflow-hidden animate-pop-in">
        <div className="p-12 text-center bg-white/[0.02] border-b border-white/5">
            <Logo className="h-20 w-20 mx-auto mb-6" isAnimating={true} />
            <h2 className="text-3xl font-black uppercase italic tracking-tighter">Educator Portal</h2>
            <p className="text-[9px] font-black uppercase tracking-[0.4em] text-indigo-400 mt-2 opacity-50">AUTHORIZED NODES ONLY</p>
        </div>

        <div className="p-12 space-y-8">
            {recentTeachers.length > 0 && !isRegistering ? (
                <div className="space-y-6">
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Saved Identities</p>
                    {recentTeachers.slice(0, 3).map(t => (
                        <button key={t.email} onClick={() => handleSavedAccountLogin(t.email)} className="w-full flex items-center p-4 rounded-3xl bg-white/5 border border-white/5 hover:border-indigo-500 hover:bg-white/10 transition-all text-left">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center font-black">{t.name.charAt(0)}</div>
                            <div className="ml-4">
                                <p className="font-black uppercase italic text-sm">{t.name}</p>
                                <p className="text-[9px] opacity-30 uppercase font-bold tracking-widest">{t.location}</p>
                            </div>
                        </button>
                    ))}
                    <button onClick={() => setIsRegistering(true)} className="w-full py-4 text-[9px] font-black uppercase tracking-widest text-indigo-400 border border-dashed border-white/10 rounded-2xl">Create New Identity</button>
                </div>
            ) : (
                <form onSubmit={handleAuthentication} className="space-y-6">
                    {errorMessage && <p className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-black uppercase rounded-2xl animate-shake">{errorMessage}</p>}
                    
                    <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Display Name</label>
                        <input required type="text" placeholder="e.g. Prof. Smith" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white focus:border-indigo-500 outline-none" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Phone</label>
                            <input required type="tel" maxLength={10} placeholder="10 Digits" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value.replace(/\D/g, '')})} className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white focus:border-indigo-500 outline-none" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Zone</label>
                            <input required list="locs" placeholder="City" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white focus:border-indigo-500 outline-none" />
                            <datalist id="locs">{INDIAN_LOCATIONS.map(l => <option key={l} value={l} />)}</datalist>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Official Email</label>
                        <input required type="email" placeholder="node@registry.com" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white focus:border-indigo-500 outline-none" />
                    </div>

                    <button type="submit" disabled={isValidating} className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl text-xs uppercase tracking-widest hover:bg-indigo-500 active:scale-95 transition-all shadow-xl shadow-indigo-900/40">
                        {isValidating ? 'Validating...' : 'Establish Neural Link'}
                    </button>
                    
                    {recentTeachers.length > 0 && (
                        <button type="button" onClick={() => setIsRegistering(false)} className="w-full text-[9px] font-black uppercase text-white/20 hover:text-white transition-colors">Return to Identities</button>
                    )}
                </form>
            )}
        </div>
      </div>
    </div>
  );
};

export default TeacherAuth;
