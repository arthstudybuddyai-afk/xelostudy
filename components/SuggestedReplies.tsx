import React from 'react';

interface SuggestedRepliesProps {
  replies: string[];
  onReplyClick: (reply: string) => void;
}

const SuggestedReplies: React.FC<SuggestedRepliesProps> = ({ replies, onReplyClick }) => {
  if (replies.length === 0) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-0 mb-3 animate-fade-in">
      <div className="flex flex-wrap justify-start gap-2">
        {replies.map((reply, index) => (
          <button
            key={index}
            onClick={() => onReplyClick(reply)}
            className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-100 rounded-full hover:bg-blue-200 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400"
          >
            {reply}
          </button>
        ))}
      </div>
       <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }
       `}</style>
    </div>
  );
};

export default SuggestedReplies;
