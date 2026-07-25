import React, { useState } from 'react';
import { CheckpointData } from '../types';

interface CheckpointProps {
  checkpoint: CheckpointData;
  onAnswer: (userAnswer: string, isCorrect: boolean) => void;
}

const Checkpoint: React.FC<CheckpointProps> = ({ checkpoint, onAnswer }) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(checkpoint.userAnswer || null);
  const isComplete = checkpoint.isComplete;

  const handleOptionClick = (option: string) => {
    if (isComplete) return;

    setSelectedOption(option);
    const isCorrect = option === checkpoint.answer;
    onAnswer(option, isCorrect);
  };

  return (
    <div className="mt-4 not-prose border-t border-blue-200 pt-4">
      <div className="flex items-start space-x-2 text-blue-800 font-semibold mb-3">
         <span className="text-xl">💡</span>
         <span>Quick Checkpoint!</span>
      </div>
      <p className="text-gray-800 font-medium mb-3">{checkpoint.question}</p>
      <div className="space-y-2">
        {checkpoint.options.map((option, index) => {
          const isSelected = selectedOption === option;
          let buttonClass = "w-full text-left p-2.5 rounded-lg border text-sm transition-all duration-200";

          if (isComplete) {
            if (option === checkpoint.answer) {
              buttonClass += " bg-green-100 border-green-400 text-green-800 font-semibold";
            } else if (isSelected && option !== checkpoint.answer) {
              buttonClass += " bg-red-100 border-red-400 text-red-800";
            } else {
              buttonClass += " bg-gray-100 border-gray-300 text-gray-500";
            }
          } else {
             buttonClass += isSelected ? " bg-blue-100 border-blue-500 ring-2 ring-blue-400" : " bg-white border-gray-300 hover:bg-blue-50";
          }

          return (
            <button
              key={index}
              onClick={() => handleOptionClick(option)}
              className={buttonClass}
              disabled={isComplete}
              aria-pressed={isSelected}
            >
              <span className="mr-2 font-bold">{String.fromCharCode(65 + index)}.</span>
              {option}
            </button>
          );
        })}
      </div>
       {isComplete && selectedOption !== checkpoint.answer && (
            <p className="text-sm text-green-700 mt-2">The correct answer was: <strong>{checkpoint.answer}</strong></p>
       )}
    </div>
  );
};

export default Checkpoint;