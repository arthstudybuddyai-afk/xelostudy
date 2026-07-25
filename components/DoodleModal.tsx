import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface DoodleModalProps {
  title: string;
  imageUrl: string;
  explanation: string;
  onClose: () => void;
}

const DoodleModal: React.FC<DoodleModalProps> = ({ title, imageUrl, explanation, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="doodle-title">
      <div className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <header className="p-5 border-b border-gray-200 flex justify-between items-center">
          <h2 id="doodle-title" className="text-2xl font-bold text-gray-800">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close doodle viewer">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <main className="p-6 flex-1 overflow-y-auto space-y-4">
          <div className="bg-white p-4 rounded-lg shadow-inner flex justify-center items-center border border-gray-200">
            <img 
              src={imageUrl} 
              alt={title}
              className="max-w-full max-h-[50vh] object-contain rounded-md"
            />
          </div>
          <div className="bg-white p-4 rounded-lg shadow-inner border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-2 border-b pb-2">Explanation ✨</h3>
            <div className="prose prose-blue max-w-none text-gray-700">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{explanation}</ReactMarkdown>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DoodleModal;
