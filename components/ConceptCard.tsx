import React from 'react';
import { ConceptCardData } from '../types';

interface ConceptCardProps {
  cardData: ConceptCardData;
}

const ConceptCard: React.FC<ConceptCardProps> = ({ cardData }) => {
  return (
    <div className="not-prose mb-4 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl shadow-md overflow-hidden border border-blue-200 animate-fade-in">
      <div className="p-5">
        <div className="w-full h-40 bg-blue-200 rounded-lg flex items-center justify-center overflow-hidden mb-4">
          {cardData.imageUrl ? (
            <img src={cardData.imageUrl} alt={cardData.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gray-200 animate-pulse"></div>
          )}
        </div>
        <h3 className="text-2xl font-bold text-gray-800 truncate" title={cardData.title}>
          {cardData.title}
        </h3>
        <p className="text-gray-600 mt-1 text-md">
          {cardData.summary}
        </p>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default ConceptCard;