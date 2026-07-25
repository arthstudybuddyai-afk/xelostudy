
import React, { useState, useMemo } from 'react';
import { ChatSession } from '../types';

interface HistoryPanelProps {
  isOpen: boolean;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onClose: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, newTitle: string) => void;
  onTogglePin: (id: string) => void;
  onSwitchRole: () => void;
  onLogout: () => void;
  onOpenScores: () => void;
  onOpenFeedback: () => void;
  onOpenLab: () => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({
  isOpen,
  sessions,
  currentSessionId,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onTogglePin,
  onLogout,
  onOpenScores,
  onOpenFeedback,
  onOpenLab,
  onSwitchRole
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSessions = useMemo(() => {
    const searchLower = searchQuery.toLowerCase();
    return sessions.filter(session => {
      return session.title.toLowerCase().includes(searchLower) || 
             session.messages.some(m => m.text.toLowerCase().includes(searchLower));
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [sessions, searchQuery]);

  const pinnedSessions = filteredSessions.filter(s => s.isPinned);
  const otherSessions = filteredSessions.filter(s => !s.isPinned);

  const renderSessionItem = (session: ChatSession) => (
    <li key={session.id} className="relative group mx-1">
      <div className={`flex items-center justify-between rounded-xl transition-all mb-0.5 ${session.id === currentSessionId ? 'bg-white/10 text-white shadow-inner' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
        <button
          onClick={() => { onSelectChat(session.id); if(window.innerWidth < 1024) onClose(); }}
          className="flex-grow text-left px-4 py-3 text-sm truncate min-w-0 font-bold"
        >
          {session.isPinned && <span className="mr-2">📌</span>}
          {session.title}
        </button>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pr-2">
            <button onClick={() => onTogglePin(session.id)} className="p-1.5 hover:text-yellow-400">{session.isPinned ? '📍' : '📌'}</button>
            <button onClick={() => onDeleteChat(session.id)} className="p-1.5 hover:text-red-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
        </div>
      </div>
    </li>
  );

  return (
    <>
      <div className={`fixed inset-0 bg-black/60 z-40 lg:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose} />
      <div className={`fixed lg:relative inset-y-0 left-0 bg-[#020617] text-white z-50 transform transition-all duration-500 flex flex-col border-r border-white/5 ${isOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0 lg:w-0 lg:opacity-0 lg:pointer-events-none'}`}>
        
        <div className="p-4 space-y-4">
            <button onClick={onNewChat} className="w-full py-4 bg-indigo-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-500 shadow-xl transition-all active:scale-95 border border-white/10">New Lesson</button>
            <input 
                type="text" 
                placeholder="Search history..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-xs outline-none focus:border-indigo-500"
            />
        </div>

        <div className="flex-1 overflow-y-auto scrollable-container space-y-6 pt-4">
            {pinnedSessions.length > 0 && (
                <div>
                    <p className="px-6 text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-2">Pinned</p>
                    <ul>{pinnedSessions.map(renderSessionItem)}</ul>
                </div>
            )}
            <div>
                <p className="px-6 text-[9px] font-black text-white/20 uppercase tracking-widest mb-2">Recents</p>
                <ul>{otherSessions.map(renderSessionItem)}</ul>
            </div>
        </div>

        <div className="p-4 space-y-2 bg-black/20 border-t border-white/5">
            <button onClick={onOpenLab} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-indigo-600/20 text-indigo-400 group transition-all">
                <span className="text-xl group-hover:scale-125 transition-transform">🧪</span>
                <span className="font-black text-[10px] uppercase tracking-widest">Synthesis Lab</span>
            </button>
            <button onClick={onOpenScores} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 transition-all">
                <span className="text-xl">🏆</span>
                <span className="font-black text-[10px] uppercase tracking-widest">Scholar Stats</span>
            </button>
            <button onClick={onOpenFeedback} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 transition-all">
                <span className="text-xl">💬</span>
                <span className="font-black text-[10px] uppercase tracking-widest">Feedback</span>
            </button>
            <button onClick={onSwitchRole} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 transition-all">
                <span className="text-xl">🎭</span>
                <span className="font-black text-[10px] uppercase tracking-widest">Switch Role</span>
            </button>
            <div className="h-px bg-white/5 my-2 mx-2" />
            <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-rose-500/10 text-white/20 hover:text-rose-500 transition-all group">
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center font-black text-[10px] text-white group-hover:bg-rose-600 transition-colors">SB</div>
                <div className="flex flex-col text-left">
                    <span className="text-[10px] font-black uppercase leading-none mb-1">Terminate Link</span>
                    <span className="text-[8px] font-black uppercase opacity-40">Log out</span>
                </div>
            </button>
        </div>
      </div>
    </>
  );
};

export default HistoryPanel;
