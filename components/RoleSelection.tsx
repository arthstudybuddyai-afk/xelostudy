import React from 'react';
import Logo from './Logo';

interface RoleSelectionProps {
  onSelect: (role: 'student' | 'teacher') => void;
}

const RoleSelection: React.FC<RoleSelectionProps> = ({ onSelect }) => {
  return (
    <div className="relative min-h-screen w-full bg-[#020617] flex flex-col items-center justify-center p-6 overflow-hidden font-sans text-center">
      {/* BACKGROUND EFFECTS */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/20 blur-[150px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[150px] rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-5xl flex flex-col items-center">
        <header className="mb-16 animate-fade-in-down">
          <div className="flex justify-center mb-8 relative">
            <div className="absolute inset-0 bg-white/10 blur-3xl rounded-full scale-150"></div>
            <Logo className="w-32 h-32 relative z-10" isAnimating={true} />
          </div>
          <h1 className="text-6xl md:text-7xl font-black text-white tracking-tighter mb-4 uppercase">
            Xelo<span className="text-indigo-500">Study</span>
          </h1>
          <p className="text-indigo-200/60 font-bold uppercase tracking-[0.3em] text-xs">
            Your Friendly Smart Study Partner
          </p>
        </header>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 px-4 max-w-4xl">
          <button 
            onClick={() => onSelect('student')}
            className="group relative bg-white/5 backdrop-blur-3xl border border-white/10 p-10 rounded-[3rem] text-left transition-all duration-700 hover:bg-white/10 hover:border-indigo-500/50 hover:-translate-y-2 hover:shadow-[0_40px_100px_rgba(59,130,246,0.1)] overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="text-5xl mb-6 group-hover:scale-110 transition-transform">🎓</div>
            <h2 className="text-3xl font-black text-white tracking-tighter mb-4 group-hover:text-indigo-400 transition-colors uppercase">Student</h2>
            <p className="text-indigo-100/50 font-medium leading-relaxed mb-10 text-sm">
              Learn new things, solve homework, and play fun quizzes with Xelo.
            </p>
            <div className="flex items-center gap-3 text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 w-fit px-6 py-3 rounded-full">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></span>
              Start Learning
            </div>
          </button>

          <button 
            onClick={() => onSelect('teacher')}
            className="group relative bg-white/5 backdrop-blur-3xl border border-white/10 p-10 rounded-[3rem] text-left transition-all duration-700 hover:bg-white/10 hover:border-rose-500/50 hover:-translate-y-2 hover:shadow-[0_40px_100px_rgba(244,63,94,0.1)] overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="text-5xl mb-6 group-hover:scale-110 transition-transform">🧑‍🏫</div>
            <h2 className="text-3xl font-black text-white tracking-tighter mb-4 group-hover:text-rose-400 transition-colors uppercase">Teacher</h2>
            <p className="text-indigo-100/50 font-medium leading-relaxed mb-10 text-sm">
              Share video lessons and help students grow.
            </p>
            <div className="flex items-center gap-3 text-[10px] font-black text-rose-400 uppercase tracking-widest bg-rose-500/10 w-fit px-6 py-3 rounded-full">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span>
              Teacher Area
            </div>
          </button>
        </div>

        <footer className="mt-20 animate-fade-in">
           <div className="inline-flex items-center gap-4 bg-white/5 px-6 py-3 rounded-2xl border border-white/5 backdrop-blur-xl">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="text-[9px] font-black text-indigo-200/20 uppercase tracking-[0.4em]">Secure & Safe for School</span>
           </div>
        </footer>
      </div>

      <style>{`
        @keyframes fade-in-down { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in-down { animation: fade-in-down 0.8s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
        .animate-fade-in { animation: fade-in 1.5s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default RoleSelection;