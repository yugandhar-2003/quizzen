'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';
import './quiz.css';

interface QuizData {
  id: string;
  topic: string;
  questions: Array<{
    questionText: string;
    options: string[];
    correctAnswer: number;
    explanation?: string;
  }>;
}

export default function QuizAttempt() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    
    // Force reset state in case Next.js Router cached this route segment
    setCurrentIndex(0);
    setAnswers({});
    setIsSubmitting(false);

    // Load quiz from Firestore
    const fetchQuiz = async () => {
      try {
        // FAST UI HANDOFF: Check session storage first for instant load
        const cachedStr = sessionStorage.getItem(`quiz_cache_${id}`);
        if (cachedStr) {
          try {
            const cachedQuiz = JSON.parse(cachedStr) as QuizData;
            setQuiz(cachedQuiz);
            return;
          } catch (e) {
            console.error('Failed to parse cached quiz data', e);
          }
        }
        
        // Fallback to network request
        const docRef = doc(db, 'quizzes', id as string);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setQuiz(docSnap.data() as QuizData);
        } else {
          alert("Quiz not found");
          router.push('/dashboard');
        }
      } catch (err) {
        console.error("Error fetching quiz:", err);
      }
    };
    
    fetchQuiz();
  }, [id, router]);

  if (!quiz) return <div className="container mt-8 text-center text-muted">Loading quiz...</div>;

  const currentQuestion = quiz.questions[currentIndex];
  const isLastQuestion = currentIndex === quiz.questions.length - 1;
  const isAnswered = answers[currentIndex] !== undefined;

  const handleSelect = (optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const handleNext = () => {
    if (!isLastQuestion) setCurrentIndex(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(prev => prev - 1);
  };

  const handleSubmit = async () => {
    // calculate score
    let score = 0;
    quiz.questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswer) score++;
    });

    setIsSubmitting(true);
    
    const attemptData = {
      id: id as string, // For dashboard listing
      quizId: id as string,
      topic: quiz.topic,
      answers,
      score,
      totalQuestions: quiz.questions.length,
      date: new Date().toISOString()
    };

    // FAST UI HANDOFF: Cache attempt so results page can load instantly
    try {
      sessionStorage.setItem(`attempt_cache_${id}`, JSON.stringify(attemptData));
    } catch(e) {
      console.warn("Failed to cache attempt", e);
    }

    // BACKGROUND SYNC: Save attempt results to Firestore without blocking navigation
    if (user) {
      const attemptRef = doc(db, `users/${user.id}/attempts`, id as string);
      setDoc(attemptRef, attemptData, { merge: true })
        .catch(err => {
          console.error("Failed to save attempt results:", err);
        });

      // Record quiz attempt activity for this user
      addDoc(collection(db, 'users', user.id, 'activity'), {
        type: 'quiz_attempt',
        quizId: id as string,
        topic: quiz.topic,
        score,
        totalQuestions: quiz.questions.length,
        timestamp: serverTimestamp(),
      }).catch(err => {
        console.warn('Failed to record quiz attempt activity', err);
      });
    }
    
    // Navigate to results instantly
    router.push(`/results/${id}`);
  };

  // Calculate progress percentage
  const progressPercent = Math.round(((currentIndex + 1) / quiz.questions.length) * 100);

  return (
    <div className="container quiz-container animate-fade-in">
      <div className="quiz-header">
        <div className="quiz-meta">
          <span className="quiz-topic">{quiz.topic}</span>
          <span className="quiz-progress-text">Question {currentIndex + 1} of {quiz.questions.length}</span>
        </div>
        <div className="progress-bar-bg">
          <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      <div className="glass-panel question-panel">
        <h2 className="question-text">{currentQuestion.questionText}</h2>
        
        <div className="options-grid">
          {currentQuestion.options.map((option: string, idx: number) => (
            <button
              key={idx}
              className={`option-btn ${answers[currentIndex] === idx ? 'selected' : ''}`}
              onClick={() => handleSelect(idx)}
            >
              <div className="option-indicator">
                 {answers[currentIndex] === idx && <CheckCircle size={18} />}
              </div>
              <span className="option-text">{option}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="quiz-footer">
        <button 
          className="btn-secondary" 
          onClick={handlePrev} 
          disabled={currentIndex === 0}
        >
          <ArrowLeft size={18} /> Previous
        </button>
        
        {isLastQuestion ? (
          <button 
            className="btn-primary" 
            onClick={handleSubmit}
            disabled={!isAnswered || isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Quiz'} <CheckCircle size={18} />
          </button>
        ) : (
          <button 
            className="btn-primary" 
            onClick={handleNext}
            disabled={!isAnswered}
          >
            Next <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
