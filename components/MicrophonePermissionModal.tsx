
import React from 'react';

interface MicrophonePermissionModalProps {
  onClose: () => void;
  onAllow: () => void;
}

const MicrophonePermissionModal: React.FC<MicrophonePermissionModalProps> = ({ onClose, onAllow }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="mic-permission-title">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4zm5 10.5a.5.5 0 01.5-.5h2a.5.5 0 010 1h-2a.5.5 0 01-.5-.5zM3 10a5 5 0 015-5h4a5 5 0 015 5v2a5 5 0 01-5 5h-4a5 5 0 01-5-5v-2z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 id="mic-permission-title" className="text-2xl font-bold text-gray-800">Enable Microphone?</h2>
          <p className="mt-2 text-gray-600">
            XeloStudy uses your microphone for voice interaction:
          </p>
          
          <div className="mt-4 text-left space-y-3">
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                <p className="text-sm font-bold text-blue-800 mb-1 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                    Voice Chat
                </p>
                <p className="text-xs text-blue-700">Speak naturally to ask academic questions.</p>
            </div>

            <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                <p className="text-sm font-bold text-green-800 mb-1 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    Try Voice Commands
                </p>
                <ul className="text-[10px] text-green-700 grid grid-cols-2 gap-1 mt-1 font-medium italic">
                    <li>• "New chat"</li>
                    <li>• "Quiz me"</li>
                    <li>• "Flashcards"</li>
                    <li>• "Video library"</li>
                    <li>• "My scores"</li>
                    <li>• "Log out"</li>
                </ul>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-6 py-2.5 font-semibold bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Not Now
          </button>
          <button
            onClick={onAllow}
            className="px-6 py-2.5 font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 shadow-lg shadow-blue-500/30"
          >
            Enable Voice
          </button>
        </div>
      </div>
    </div>
  );
};

export default MicrophonePermissionModal;
