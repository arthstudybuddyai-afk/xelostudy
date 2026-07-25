import React, { useState } from 'react';

interface WorksheetCustomizationModalProps {
  topic: string;
  onClose: () => void;
  onSubmit: (config: { types: string[], numQuestions: number, difficulty: string, gradeLevel: string }) => void;
}

const ALL_TYPES = [
  { id: 'multiple-choice', label: 'Multiple Choice' },
  { id: 'fill-in-the-blank', label: 'Fill in the Blanks' },
  { id: 'short-answer', label: 'Short Answer' },
  { id: 'true-false', label: 'True/False' },
  { id: 'vocabulary', label: 'Vocabulary' },
];

const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Extreme'];
const GRADES = ['Kindergarten', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

const WorksheetCustomizationModal: React.FC<WorksheetCustomizationModalProps> = ({ topic, onClose, onSubmit }) => {
  const [selectedTypes, setSelectedTypes] = useState<string[]>(['multiple-choice', 'fill-in-the-blank']);
  const [numQuestions, setNumQuestions] = useState<number>(10);
  const [difficulty, setDifficulty] = useState('Medium');
  const [gradeLevel, setGradeLevel] = useState('Class 8');

  const handleTypeToggle = (typeId: string) => {
    setSelectedTypes(prev =>
      prev.includes(typeId)
        ? prev.filter(t => t !== typeId)
        : [...prev, typeId]
    );
  };

  const handleSubmit = () => {
    if (selectedTypes.length > 0 && numQuestions >= 5 && numQuestions <= 50) {
      onSubmit({ types: selectedTypes, numQuestions, difficulty, gradeLevel });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="worksheet-custom-title">
      <div className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        <header className="p-4 sm:p-5 border-b border-gray-200 flex justify-between items-center bg-white shrink-0">
          <div>
            <h2 id="worksheet-custom-title" className="text-xl sm:text-2xl font-bold text-gray-800">Customize Worksheet</h2>
            <p className="text-sm sm:text-base text-gray-600">Topic: <span className="font-semibold text-blue-600">{topic}</span></p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600" aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <main className="p-6 overflow-y-auto flex-1 space-y-6">
          <div>
            <label className="block text-md font-semibold text-gray-700 mb-3">Class / Grade Level</label>
            <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white"
            >
                {GRADES.map((grade) => (
                    <option key={grade} value={grade}>{grade}</option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-md font-semibold text-gray-700 mb-3">Question Types</label>
            <div className="grid grid-cols-2 gap-3">
              {ALL_TYPES.map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => handleTypeToggle(id)}
                  className={`p-3 rounded-lg border text-left transition-colors text-sm font-medium ${
                    selectedTypes.includes(id)
                      ? 'bg-blue-100 border-blue-500 ring-2 ring-blue-400 text-blue-800'
                      : 'bg-white border-gray-300 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-md font-semibold text-gray-700 mb-3">Difficulty Level</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  onClick={() => setDifficulty(level)}
                  className={`p-3 rounded-lg border text-center transition-colors text-sm font-medium ${
                    difficulty === level
                      ? 'bg-blue-100 border-blue-500 ring-2 ring-blue-400 text-blue-800'
                      : 'bg-white border-gray-300 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="num-questions" className="block text-md font-semibold text-gray-700 mb-2">Total Number of Questions</label>
            <input
              id="num-questions"
              type="number"
              value={numQuestions}
              onChange={(e) => setNumQuestions(Math.max(5, Math.min(50, parseInt(e.target.value, 10) || 5)))}
              min="5"
              max="50"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none"
            />
             <p className="text-xs text-gray-500 mt-1">Enter a number between 5 and 50.</p>
          </div>
        </main>
        
        <footer className="p-4 sm:p-5 bg-white border-t border-gray-200 shrink-0">
          <button
            onClick={handleSubmit}
            disabled={selectedTypes.length === 0}
            className="w-full bg-green-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed shadow-lg"
          >
            Generate Worksheet
          </button>
        </footer>
      </div>
    </div>
  );
};

export default WorksheetCustomizationModal;