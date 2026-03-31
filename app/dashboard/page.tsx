'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { collection, getDocs, deleteDoc, doc, query, addDoc, serverTimestamp } from 'firebase/firestore';
import { Plus, Clock, Target, Trophy, Copy, Users, DollarSign, Crown, Trash2 } from 'lucide-react';
import './dashboard.css';

interface QuizAttemptSummary {
  id: string;
  quizId?: string;
  topic: string;
  answers?: Record<number, number>;
  score: number | null;
  totalQuestions: number;
  date: string;
}

export default function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizAttemptSummary[]>([]);
  const [copied, setCopied] = useState(false);

  // Routing is exclusively handled by RequireAuth wrapper. No need to double redirect here.

  useEffect(() => {
    const fetchQuizzes = async () => {
      if (user?.role === 'student' && user?.id) {
        try {
          const q = query(collection(db, `users/${user.id}/attempts`));
          const querySnapshot = await getDocs(q);
          const fetchedQuizzes: QuizAttemptSummary[] = [];
          querySnapshot.forEach((docSnapshot) => {
            fetchedQuizzes.push(docSnapshot.data() as QuizAttemptSummary);
          });
          
          // Sort descending by date
          fetchedQuizzes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          setQuizzes(fetchedQuizzes);
        } catch (e) {
          console.error("Failed to fetch quizzes", e);
          setQuizzes([]);
        }
      }
    };
    
    if (user) {
      fetchQuizzes();

      // Record dashboard view activity for analytics
      if (user.id) {
        addDoc(collection(db, 'users', user.id, 'activity'), {
          type: 'dashboard_view',
          timestamp: serverTimestamp(),
        }).catch((err) => {
          console.warn('Failed to record dashboard activity', err);
        });
      }
    }
  }, [user]);

  if (loading) {
    return <div className="loading-state container">Loading your dashboard...</div>;
  }

  if (!user) {
    // Should normally be handled by RequireAuth, but this is a safe fallback.
    router.replace('/login');
    return <div className="loading-state container">Redirecting to login...</div>;
  }

  const generatedCount = quizzes.length;
  const attemptedCount = quizzes.filter(q => q.score !== null).length;

  const handleDeleteQuiz = async (quizId: string) => {
    if (confirm('Are you sure you want to delete this quiz history?')) {
      try {
        await deleteDoc(doc(db, `users/${user?.id}/attempts`, quizId));
        setQuizzes(quizzes.filter(q => q.id !== quizId));
      } catch (err) {
        console.error("Failed to delete quiz:", err);
        alert("Could not delete quiz. Please try again.");
      }
    }
  };

  const handleCopy = () => {
    if (user.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getScoreColor = (score: number | null, total: number) => {
    if (score === null) return 'text-muted';
    const percentage = score / total;
    if (percentage >= 0.8) return 'text-success';
    if (percentage > 0.5) return 'text-warning';
    return 'text-error';
  };

  // INSTITUTE VIEW
  if (user.role === 'institute') {
    return (
      <div className="container dashboard-container animate-fade-in">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Institute Portal</h1>
            <p className="dashboard-subtitle">Manage your students and referral earnings.</p>
          </div>
        </div>

        <div className="glass-panel referral-banner">
          <div className="referral-info">
            <h2>Your Referral Code</h2>
            <p className="text-muted">Share this code with your students. You earn ₹50 for every student who upgrades to Pro.</p>
            <div className="code-display">
              <span className="code-text">{user.referralCode}</span>
              <button className="copy-btn" onClick={handleCopy}>
                {copied ? <span className="text-success text-sm font-medium">Copied!</span> : <><Copy size={16} /> Copy</>}
              </button>
            </div>
          </div>
        </div>

        <div className="stats-grid">
          <div className="glass-panel stat-card">
            <div className="stat-icon green"><Users size={24} /></div>
            <div>
              <div className="stat-value">{user.referredStudentsCount || 0}</div>
              <div className="stat-label">Total Students Referred</div>
            </div>
          </div>
          <div className="glass-panel stat-card">
            <div className="stat-icon orange"><DollarSign size={24} /></div>
            <div>
              <div className="stat-value">₹{user.earnings || 0}</div>
              <div className="stat-label">Total Earnings</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STUDENT VIEW
  return (
    <div className="container dashboard-container animate-fade-in">
      {/* Subscription Banner */}
      {!user.isPremium ? (
        <div className="glass-panel sub-banner standard">
          <div>
            <h3>Free Trial Active</h3>
            <p className="text-sm mt-1">
              You have {Math.max(0, 1 - generatedCount)} free generations remaining.
            </p>
          </div>
          <Link href="/pricing" className="btn-primary btn-sm">Upgrade to Pro</Link>
        </div>
      ) : (
        <div className="glass-panel sub-banner premium">
          <div className="flex-align">
            <Crown size={20} className="text-purple" />
            <div>
              <h3 className="text-purple">Pro Student</h3>
              <p className="text-sm mt-1 opacity-80">Unlimited AI generations activated.</p>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Welcome back, {user.name} 👋</h1>
          <p className="dashboard-subtitle">Here is your study progress</p>
        </div>
        <Link href="/create" className="btn-primary">
          <Plus size={20} />
          <span>New Quiz</span>
        </Link>
      </div>

      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon purple"><Target size={24} /></div>
          <div>
            <div className="stat-value">{generatedCount}</div>
            <div className="stat-label">Quizzes Generated</div>
          </div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-icon green"><Trophy size={24} /></div>
          <div>
            <div className="stat-value">
              {attemptedCount}
            </div>
            <div className="stat-label">Quizzes Attempted</div>
          </div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-icon orange"><Clock size={24} /></div>
          <div>
            <div className="stat-value">
              {(() => {
                const completedCount = quizzes.filter(q => q.score !== null).length;
                const totalMins = completedCount * 15;
                const hours = Math.floor(totalMins / 60);
                const mins = totalMins % 60;
                return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
              })()}
            </div>
            <div className="stat-label">Time Spent Practicing</div>
          </div>
        </div>
      </div>

      <div className="recent-quizzes">
        <h2>Recent Quizzes</h2>
        {quizzes.length === 0 ? (
          <div className="empty-state glass-panel">
            <p>You haven&apos;t generated any quizzes yet.</p>
            <Link href="/create" className="btn-primary mt-4">Generate Your First Quiz</Link>
          </div>
        ) : (
          <div className="quiz-list">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="glass-panel quiz-card">
                <div className="quiz-info">
                  <h3>{quiz.topic}</h3>
                  <div className="quiz-meta text-muted">
                    <span>{new Date(quiz.date).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{quiz.totalQuestions} Questions</span>
                  </div>
                </div>
                <div className="quiz-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {quiz.score !== null ? (
                    <div className="quiz-score">
                      <span className={`score-value ${getScoreColor(quiz.score, quiz.totalQuestions)}`}>
                        {quiz.score}/{quiz.totalQuestions}
                      </span>
                      <Link href={`/results/${quiz.id}`} className="btn-secondary btn-sm">View Result</Link>
                    </div>
                  ) : (
                     <Link href={`/quiz/${quiz.id}`} className="btn-primary btn-sm">Attempt Now</Link>
                  )}
                  <button onClick={() => handleDeleteQuiz(quiz.id)} className="btn-secondary btn-sm" style={{ padding: '6px', color: 'var(--error)', borderColor: 'transparent' }} title="Delete Quiz">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
