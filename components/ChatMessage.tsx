
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Message } from '../types';
import Checkpoint from './Checkpoint';
import ConceptCard from './ConceptCard';
import Logo from './Logo';
import { Brain } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  skin?: string;
  onRetry?: (type: 'quiz' | 'worksheet' | 'flashcards', topic: string) => void;
  onToggleSpeech?: (message: Message) => void;
  isSpeaking?: boolean;
  isSpeechPaused?: boolean;
  onCheckpointAnswer: (messageId: string, userAnswer: string, isCorrect: boolean) => void;
  onPlayVideo: (videoUrl: string) => void;
  onUpdateMessage?: (msgId: string, updates: Partial<Message>) => void;
}

const parseMessageTextProgressive = (rawText: string) => {
  let thinking: string | null = null;
  let text = rawText || '';

  // Strip any memory tag first
  const memoryRegex = /\[MEMORIES:\s*([\s\S]*?)\]/gi;
  text = text.replace(memoryRegex, '').trim();

  // Let's check if there is an opening <thinking> tag
  const openTag = "<thinking>";
  const closeTag = "</thinking>";
  const openIdx = text.toLowerCase().indexOf(openTag);
  
  if (openIdx !== -1) {
    const closeIdx = text.toLowerCase().indexOf(closeTag);
    if (closeIdx !== -1) {
      // Complete thinking block has been received
      thinking = text.substring(openIdx + openTag.length, closeIdx).trim();
      text = (text.substring(0, openIdx) + text.substring(closeIdx + closeTag.length)).trim();
    } else {
      // Thinking block is still being streamed
      thinking = text.substring(openIdx + openTag.length).trim();
      text = text.substring(0, openIdx).trim();
    }
  }

  // Also trim any remaining tags from clean text
  text = text.replace(/<\/thinking>/gi, '').trim();

  return { thinking, text };
};

const ChatMessage: React.FC<ChatMessageProps> = ({ message, skin, onRetry, onToggleSpeech, isSpeaking, isSpeechPaused, onCheckpointAnswer, onUpdateMessage }) => {
  const isUser = message.sender === 'user';
  const [isThinkingExpanded, setIsThinkingExpanded] = useState(true);


  return (
    <div className={`group flex w-full mb-4 sm:mb-8 ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
      {!isUser && (
        <div className="flex-shrink-0 mr-2 sm:mr-4 mt-1">
             <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center bg-white shadow-lg border border-gray-100 backdrop-blur-xl group-hover:scale-105 transition-all duration-300">
                <Logo className="h-5 w-5 sm:h-7 sm:w-7" isAnimating={false} skin={skin} />
             </div>
        </div>
      )}

      <div className={`relative max-w-[90%] sm:max-w-xl break-words overflow-wrap-anywhere ${isUser ? 'bg-indigo-600 px-3 sm:px-6 py-2 sm:py-4 rounded-xl sm:rounded-[1.5rem] rounded-tr-sm text-white shadow-xl border border-indigo-500' : 'w-full'}`}>
        
        {message.attachments && message.attachments.length > 0 && (
          <div className={`flex flex-wrap gap-2 mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
            {message.attachments.map((att, idx) => (
              <div key={idx} className="relative overflow-hidden rounded-xl shadow-md border border-white/10">
                {att.mimeType.startsWith('image/') ? (
                  <img src={`data:${att.mimeType};base64,${att.data}`} alt={att.name} className="max-w-[200px] max-h-[150px] object-cover" />
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 bg-white/10 backdrop-blur-xl border border-white/20 min-w-[140px]">
                    <svg className="h-4 w-4 text-indigo-200" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <span className="text-[9px] font-black text-white/80 uppercase tracking-widest truncate">{att.name}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className={`scholar-readability ${isUser ? 'user-bubble' : 'ai-bubble'} break-words`}>
             {isUser ? (
                <div className="flex items-start gap-3">
                    {message.text.startsWith('[TODO]') && (
                        <input 
                            type="checkbox" 
                            checked={message.isTodoChecked} 
                            onChange={(e) => onUpdateMessage?.(message.id, { isTodoChecked: e.target.checked })}
                            className="mt-1.5 h-4 w-4 rounded border-white/20 bg-white/10 text-indigo-600 focus:ring-indigo-500"
                        />
                    )}
                    <p className={`whitespace-pre-wrap font-black text-xs sm:text-base leading-relaxed break-words ${message.isTodoChecked ? 'line-through opacity-60' : ''}`}>
                        {message.text}
                    </p>
                </div>
             ) : (
                <div className="bg-white px-4 sm:px-8 py-4 sm:py-8 rounded-xl sm:rounded-[2rem] shadow-md border border-gray-100 text-slate-800 relative overflow-hidden ring-1 ring-black/5 break-words">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-cyan-400"></div>
                    
                    {!isUser && message.conceptCard && <ConceptCard cardData={message.conceptCard} />}
                    
                    {/* Expandable Deep Thinking Accordion */}
                    {(() => {
                      const { thinking, text: cleanText } = parseMessageTextProgressive(message.text || '');
                      return (
                        <>
                          {thinking && (
                            <div className="mb-4 border border-indigo-100 bg-indigo-50/5 rounded-2xl overflow-hidden shadow-xs relative z-10 transition-all">
                              <button
                                onClick={() => setIsThinkingExpanded(!isThinkingExpanded)}
                                className="w-full flex items-center justify-between px-4 py-2.5 bg-indigo-50/20 text-indigo-700/95 hover:bg-indigo-50/35 transition-all text-left"
                                type="button"
                              >
                                <div className="flex items-center gap-2">
                                  <Brain className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">
                                    {message.text.toLowerCase().includes("</thinking>") ? "Thorough Thinking Process" : "Analyzing synapses..."}
                                  </span>
                                </div>
                                <div className="text-[8px] font-extrabold text-indigo-600/70 border border-indigo-200/60 px-2 py-0.5 rounded-lg flex items-center gap-1 bg-white shadow-xs">
                                  {isThinkingExpanded ? 'Hide' : 'Expand'}
                                  <span className={`transition-transform duration-200 inline-block text-[6px] ${isThinkingExpanded ? 'rotate-180' : ''}`}>▼</span>
                                </div>
                              </button>
                              
                              {isThinkingExpanded && (
                                <div className="px-4 py-3 text-[11px] text-slate-500 font-medium leading-relaxed bg-slate-50/25 border-t border-indigo-150/40 max-h-[140px] overflow-y-auto whitespace-pre-wrap font-mono select-text selection:bg-indigo-100 italic">
                                  {thinking}
                                </div>
                              )}
                            </div>
                          )}

                          <div className={`prose-container overflow-x-auto scrollable-container break-words ${message.isTodoChecked ? 'line-through opacity-60' : ''}`}>
                              <div className="flex items-start gap-3">
                                  {message.text.startsWith('[TODO]') && (
                                      <input 
                                          type="checkbox" 
                                          checked={message.isTodoChecked} 
                                          onChange={(e) => onUpdateMessage?.(message.id, { isTodoChecked: e.target.checked })}
                                          className="mt-1.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                      />
                                  )}
                                  <div className="flex-1">
                                      {cleanText ? (
                                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                              {cleanText}
                                          </ReactMarkdown>
                                      ) : (
                                          <div className="flex items-center gap-3 py-1">
                                              <div className="flex gap-1.5 items-center">
                                                  <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping shrink-0" />
                                                  <span className="text-[10px] uppercase font-black tracking-widest text-indigo-500">Drafting detailed insights...</span>
                                              </div>
                                          </div>
                                      )}
                                  </div>
                              </div>
                          </div>
                        </>
                      );
                    })()}
                    
                    {!isUser && message.groundingSources && message.groundingSources.length > 0 && (
                      <div className="mt-6 border-t border-slate-50 pt-6">
                        <p className="text-[8px] font-black text-indigo-400 uppercase tracking-[0.4em] mb-3 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                          Sources
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {message.groundingSources.map((source, idx) => (
                            <a key={idx} href={source.uri} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-[8px] font-black text-slate-400 hover:text-indigo-600 hover:bg-white transition-all uppercase tracking-widest truncate max-w-[150px]">
                              {source.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
             )}
        </div>

        {!isUser && message.checkpoint && (
            <div className="mt-4 px-2">
                <Checkpoint checkpoint={message.checkpoint} onAnswer={(ans, corr) => onCheckpointAnswer(message.id, ans, corr)} />
            </div>
        )}


      </div>

      <style>{`
        .scholar-readability.ai-bubble {
            font-size: 1rem;
            line-height: 1.6;
            letter-spacing: -0.01em;
            color: #1e293b;
        }
        .prose-container :where(p):not(:where([class~="not-prose"] *)) { margin-bottom: 1.4rem; }
        .prose-container :where(h1, h2, h3):not(:where([class~="not-prose"] *)) { 
            font-weight: 900; 
            text-transform: uppercase; 
            letter-spacing: -0.04em; 
            margin-top: 2rem; 
            margin-bottom: 1rem;
            color: #4338ca;
        }
        .prose-container :where(ul, ol):not(:where([class~="not-prose"] *)) { margin-bottom: 1.4rem; padding-left: 1.2rem; }
        .prose-container :where(li):not(:where([class~="not-prose"] *)) { margin-bottom: 0.5rem; }
        .prose-container :where(code):not(:where([class~="not-prose"] *)) { 
            background: #f1f5f9; 
            padding: 0.15rem 0.4rem; 
            border-radius: 0.4rem; 
            font-weight: 800; 
            color: #4f46e5; 
            font-size: 0.9em;
        }
        .katex { font-size: 1.05em !important; color: #4338ca; font-weight: bold; }
        .katex-display { background: #f8fafc; padding: 1rem; border-radius: 1rem; border: 1px solid #e2e8f0; margin: 1.4rem 0; }
      `}</style>
    </div>
  );
};

export default ChatMessage;
