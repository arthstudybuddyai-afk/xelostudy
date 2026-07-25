import React, { useState } from 'react';
import { Feedback } from '../types';
import { sendFeedbackDoc } from '../services/firebase';

interface FeedbackModalProps {
  onClose: () => void;
  userEmail?: string | null;
}

const FEEDBACK_KEY = 'xeloStudyFeedback';

const StarIcon: React.FC<{ filled: boolean; onHover: () => void; onClick: () => void }> = ({ filled, onHover, onClick }) => (
  <svg
    onMouseEnter={onHover}
    onClick={onClick}
    className={`w-8 h-8 cursor-pointer transition-colors ${filled ? 'text-yellow-400' : 'text-gray-300'}`}
    fill="currentColor"
    viewBox="0 0 20 20"
  >
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const FeedbackModal: React.FC<FeedbackModalProps> = ({ onClose, userEmail }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return;

    setIsSubmitting(true);
    
    try {
        const newFeedback: Feedback = {
            id: Date.now().toString(),
            rating,
            comment,
            timestamp: Date.now(),
            userEmail: userEmail || 'Anonymous'
        };

        const existingFeedback = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
        localStorage.setItem(FEEDBACK_KEY, JSON.stringify([newFeedback, ...existingFeedback]));
        sendFeedbackDoc(newFeedback).catch(err => console.warn("Firebase feedback save warning:", err));

        setTimeout(() => {
          setIsSubmitting(false);
          setIsSubmitted(true);
          // Automatically close modal after showing thank you message
          setTimeout(() => {
            onClose();
          }, 2500);
        }, 1000);
    } catch (error) {
        console.error("Failed to save feedback", error);
        setIsSubmitting(false);
        onClose();
    }
  };

  if (isSubmitted) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 text-center">
          <svg className="w-16 h-16 mx-auto text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <h2 className="text-2xl font-bold text-gray-800 mt-4">Thank You!</h2>
          <p className="text-gray-600 mt-2">Your feedback helps us make XeloStudy better for everyone.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
      <div className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
        <header className="p-5 border-b border-gray-200 flex justify-between items-center">
          <h2 id="feedback-title" className="text-xl font-bold text-gray-800">Share Your Feedback</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close feedback form" disabled={isSubmitting}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>
        
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1">
          <div className="mb-6">
            <label className="block text-md font-semibold text-gray-700 mb-2">How was your experience?</label>
            <div className="flex justify-center items-center space-x-2" onMouseLeave={() => setHoverRating(0)}>
              {[1, 2, 3, 4, 5].map((star) => (
                <StarIcon
                  key={star}
                  filled={(hoverRating || rating) >= star}
                  onHover={() => setHoverRating(star)}
                  onClick={() => setRating(star)}
                />
              ))}
            </div>
          </div>
          
          <div>
            <label htmlFor="comment" className="block text-md font-semibold text-gray-700 mb-2">
              Any comments or suggestions? (Optional)
            </label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={5}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none transition"
              placeholder="Tell us what you liked or how we can improve..."
              disabled={isSubmitting}
            />
          </div>
        </form>
        
        <footer className="p-5 bg-white/50 border-t border-gray-200 rounded-b-2xl">
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={rating === 0 || isSubmitting}
            className="w-full bg-blue-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-600 transition-colors disabled:bg-blue-300 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Submitting...
              </>
            ) : 'Submit Feedback'}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default FeedbackModal;