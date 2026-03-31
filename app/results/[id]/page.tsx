'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle, XCircle, TrendingUp, RefreshCcw, Home } from 'lucide-react';
import './results.css';

interface QuizData {
  id: string;
  topic: string;
  questions: Array<{
    id: string;
    questionText: string;
    options: string[];
    correctAnswer: number;
    explanation?: string;
  }>;
}

interface AttemptData {
  score: number;
  totalQuestions: number;
  answers: Record<number, number>;
}


export default function QuizResults() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [attempt, setAttempt] = useState<AttemptData | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      // FAST UI HANDOFF: Attempt to load from synchronous local cache
      let cachedQuiz: QuizData | null = null;
      let cachedAttempt: AttemptData | null = null;
      
      try {
        const qCache = sessionStorage.getItem(`quiz_cache_${id}`);
        const aCache = sessionStorage.getItem(`attempt_cache_${id}`);
        if(qCache) cachedQuiz = JSON.parse(qCache);
        if(aCache) cachedAttempt = JSON.parse(aCache);
      } catch(e) {
        console.warn('Cache parsing failed', e);
      }

      // If fully cached, hydrate immediately and bypass network!
      if (cachedQuiz && cachedAttempt) {
        setQuiz(cachedQuiz);
        setAttempt(cachedAttempt);
        return;
      }

      // Fallback Network Read (requires authenticated user for Firestore path)
      if (!user) {
        // If we have at least cached quiz or attempt, show what we can instead of silently doing nothing.
        if (cachedQuiz) setQuiz(cachedQuiz);
        if (cachedAttempt) setAttempt(cachedAttempt);
        return;
      }

      try {
        const quizRef = doc(db, 'quizzes', id as string);
        const attemptRef = doc(db, `users/${user.id}/attempts`, id as string);
        
        // Wait for network response (can be slow if offline)
        const [quizSnap, attemptSnap] = await Promise.all([getDoc(quizRef), getDoc(attemptRef)]);
        
        if (quizSnap.exists() && attemptSnap.exists()) {
          setQuiz(quizSnap.data() as QuizData);
          setAttempt(attemptSnap.data() as AttemptData);
        } else {
          alert("Results not found");
          router.push('/dashboard');
        }
      } catch (err) {
        console.error("Failed to fetch results", err);
      }
    };
    
    fetchResults();
  }, [id, router, user]);

  if (!quiz || !attempt) return <div className="container mt-8 text-center text-muted">Loading results...</div>;

  const percentage = Math.round((attempt.score / attempt.totalQuestions) * 100);
  
  const getFeedbackMessage = () => {
    if (percentage === 100) return 'Perfect Score! Exceptional work.';
    if (percentage >= 80) return 'Great Job! You have a solid grasp of this topic.';
    if (percentage >= 60) return 'Good Effort! A little more practice will get you there.';
    return 'Keep Practicing! Review the explanations to understand your weak spots.';
  };

  return (
    <div className="container results-container animate-fade-in">
      {/* Score Summary Header */}
      <div className="glass-panel results-hero">
        <h1 className="results-title">Quiz Completed!</h1>
        <p className="results-topic">Topic: <strong>{quiz.topic}</strong></p>
        
        <div className="score-circle">
          <div className="score-inner">
            <span className="score-big">{attempt.score}</span>
            <span className="score-denominator">/ {attempt.totalQuestions}</span>
          </div>
          <svg className="score-svg" viewBox="0 0 36 36">
            <path
              className="circle-bg"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className={`circle-fill ${percentage >= 80 ? 'green' : percentage >= 50 ? 'orange' : 'red'}`}
              strokeDasharray={`${percentage}, 100`}
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
        </div>
        <h2 className="feedback-msg">{getFeedbackMessage()}</h2>
        
        <div className="results-actions">
           <Link href={`/quiz/${id}`} className="btn-secondary">
             <RefreshCcw size={18} /> Re-attempt
           </Link>
           <Link href="/dashboard" className="btn-primary">
             <Home size={18} /> Dashboard
           </Link>
        </div>
      </div>

      {/* Detailed Review */}
      <div className="detailed-review">
        <div className="review-header">
          <h2><TrendingUp className="inline-icon" size={24} /> Detailed Review</h2>
          <p className="text-muted">Review your answers and explanations below.</p>
        </div>

        <div className="review-list">
          {quiz.questions.map((q, i) => {
            const userAnswer = attempt.answers[i];
            const isCorrect = userAnswer === q.correctAnswer;
            
            return (
              <div key={q.id} className={`glass-panel review-card ${isCorrect ? 'border-success' : 'border-error'}`}>
                <div className="review-card-header">
                  <div className={`status-icon ${isCorrect ? 'text-success' : 'text-error'}`}>
                    {isCorrect ? <CheckCircle size={24} /> : <XCircle size={24} />}
                  </div>
                  <h3>Question {i + 1}</h3>
                </div>
                
                <p className="review-question">{q.questionText}</p>
                
                <div className="review-options">
                   {q.options.map((opt: string, optIdx: number) => {
                     let className = "review-opt";
                     if (optIdx === q.correctAnswer) className += " correct";
                     else if (optIdx === userAnswer && !isCorrect) className += " incorrect";
                     
                     return (
                       <div key={optIdx} className={className}>
                         {opt}
                       </div>
                     );
                   })}
                </div>
                
                <div className="explanation-box">
                  <strong>Explanation:</strong>
                  <p>{q.explanation}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
