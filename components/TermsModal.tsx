import React from 'react';
import Logo from './Logo';

interface TermsModalProps {
  onAccept: () => void;
  onClose?: () => void;
  showAcceptButton: boolean;
}

const TermsModal: React.FC<TermsModalProps> = ({ onAccept, onClose, showAcceptButton }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[200] p-4 animate-fade-in" role="dialog">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-talk-slide border border-gray-100">
        <header className="p-8 border-b border-gray-50 flex justify-between items-center bg-white sticky top-0 z-10">
          <div className="flex items-center gap-4">
             <Logo className="h-10 w-10" />
             <div>
                <h2 className="text-2xl font-black text-gray-900 tracking-tight">Xelo Terms and Conditions</h2>
                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Community Guidelines & Terms</p>
             </div>
          </div>
          {onClose && (
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </header>

        <main className="flex-1 overflow-y-auto p-8 space-y-8 scrollable-container">
          <section>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">1. Friendly Learning Environment</h3>
            <p className="text-gray-700 font-medium leading-relaxed">
              Xelo is here to help you learn! We have zero tolerance for inappropriate content. Any attempts to use the system for harmful purposes will result in restricted access.
            </p>
          </section>

          <section className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
            <h3 className="text-sm font-black text-indigo-600 uppercase tracking-widest mb-4">2. Your Voice & Privacy</h3>
            <p className="text-indigo-900 font-medium leading-relaxed">
              When you use **Talk Mode**, your voice data is processed by our AI systems to provide real-time responses. We do not store your raw audio files permanently; they are used solely to improve your interactive learning experience.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">3. Academic Integrity</h3>
            <p className="text-gray-700 font-medium leading-relaxed">
              Use Xelo as a partner, not a shortcut. We encourage you to understand the *why* behind concepts. While we provide help with homework, we encourage students to adhere to their school's honor codes.
            </p>
          </section>

          <section className="bg-amber-50 p-6 rounded-3xl border border-amber-100">
            <h3 className="text-sm font-black text-amber-700 uppercase tracking-widest mb-4">4. Verification</h3>
            <p className="text-amber-900 font-medium leading-relaxed text-sm">
              Xelo uses live search tools to ground facts, but AI can still make mistakes. Always double-check critical facts with your teachers or verified textbooks!
            </p>
          </section>

          <section>
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">5. Safety Refusal</h3>
            <p className="text-gray-700 font-medium leading-relaxed">
              Xelo will refuse any request that is unethical, dangerous, or harmful. We are committed to a safe educational environment.
            </p>
          </section>
        </main>

        <footer className="p-8 bg-white border-t border-gray-50 flex flex-col gap-3">
          {showAcceptButton ? (
            <button 
              onClick={onAccept}
              className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl shadow-indigo-100 text-lg uppercase tracking-widest transition-all hover:scale-[1.01] active:scale-[0.98]"
            >
              I Agree & Let's Study!
            </button>
          ) : (
            <button 
              onClick={onClose}
              className="w-full py-4 bg-gray-100 text-gray-500 font-black rounded-2xl transition-all"
            >
              Close
            </button>
          )}
          <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-tighter">By clicking agree, you promise to be a great study buddy!</p>
        </footer>
      </div>
    </div>
  );
};

export default TermsModal;