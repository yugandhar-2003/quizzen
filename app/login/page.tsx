'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, Role } from '@/contexts/AuthContext';
import './login.css';

export default function LoginPage() {
  const [isLoginState, setIsLoginState] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [referralCode, setReferralCode] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [institutionAddress, setInstitutionAddress] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { login, signup, loginWithGoogle } = useAuth();
  const router = useRouter();

  const toggleAuthMode = () => {
    setIsLoginState(!isLoginState);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    
    if (!isLoginState && !password) {
       setError("Password is required for registration.");
       return;
    }

    if (!isLoginState && !name.trim()) {
       setError("Your formal Name is required.");
       return;
    }

    if (!isLoginState) {
       if (!institutionName.trim()) {
          setError("Institution Name is required.");
          return;
       }
    }

    setIsSubmitting(true);
    setError('');

    try {
      if (isLoginState) {
         await login(email, password);
         router.push('/dashboard');
      } else {
         await signup(
            email, 
            password, 
            name, 
            role, 
            role === 'student' ? referralCode : undefined,
            institutionName,
            institutionAddress
         );
         router.push('/pricing'); // Go directly to subscription methods
      }
    } catch (err: unknown) {
      const errorObj = err as Record<string, unknown>;
      setError((errorObj.message as string) || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      await loginWithGoogle();
      router.push('/dashboard');
    } catch (err: unknown) {
      const errorObj = err as Record<string, unknown>;
      setError((errorObj.message as string) || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      {/* Product Details Sidebar */}
      <div className="login-info-sidebar animate-fade-in">
        <div className="info-content">
          <h2 className="info-title">🎯 PRODUCT DETAILS:</h2>
          <ul className="info-list">
            <li>
              <span className="list-icon">📚</span>
              <span>QuizGen AI converts notes, images, or text into quizzes instantly using AI</span>
            </li>
            <li>
              <span className="list-icon">🚀</span>
              <span>Crack any competitive exam</span>
            </li>
            <li>
              <span className="list-icon">💎</span>
              <span><strong>Pricing:</strong> ₹300/year (less than ₹1/day)</span>
            </li>
          </ul>
          
          <div className="info-visuals mt-8">
            <div className="floating-emojis">
              <span className="emoji e1">📝</span>
              <span className="emoji e2">📖</span>
              <span className="emoji e3">🎓</span>
              <span className="emoji e4">🖋️</span>
              <span className="emoji e5">✨</span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-container">
      <div className="glass-panel login-panel animate-fade-in">
        <h1 className="login-title">{isLoginState ? 'Welcome Back' : 'Create an Account'}</h1>
        <p className="login-subtitle">
          {isLoginState ? 'Sign in to access your dashboard' : 'Join QuizGen AI today'}
        </p>

        {error && <div className="login-error animate-fade-in">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          {/* Sign Up Exclusive Toggle Menu */}
          {!isLoginState && (
            <div className="role-toggle animate-fade-in">
              <button
                type="button"
                className={`role-btn ${role === 'student' ? 'active' : ''}`}
                onClick={() => setRole('student')}
              >
                Student
              </button>
              <button
                type="button"
                className={`role-btn ${role === 'institute' ? 'active' : ''}`}
                onClick={() => setRole('institute')}
              >
                Institute
              </button>
            </div>
          )}
          
          {/* Sign Up Exclusive Fields */}
          {!isLoginState && (
            <div className="form-group animate-fade-in">
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                placeholder="John Doe"
                className="input-base"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                required={!isLoginState}
              />
            </div>
          )}

          {/* Institution Fields (for all users) */}
          {!isLoginState && (
            <>
              <div className="form-group animate-fade-in">
                <label htmlFor="instName">Institution Name</label>
                <input
                  type="text"
                  id="instName"
                  placeholder="e.g. Excellence Academy"
                  className="input-base"
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  disabled={isSubmitting}
                  required={!isLoginState}
                />
              </div>
              <div className="form-group animate-fade-in">
                <label htmlFor="instAddr">Institution Address (City, State)</label>
                <input
                  type="text"
                  id="instAddr"
                  placeholder="e.g. Mumbai, Maharashtra"
                  className="input-base"
                  value={institutionAddress}
                  onChange={(e) => setInstitutionAddress(e.target.value)}
                  disabled={isSubmitting}
                  required={!isLoginState}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              placeholder="you@example.com"
              className="input-base"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              autoComplete="email"
              required
            />
          </div>
          
          <div className="form-group">
             <label htmlFor="password">Password</label>
             <input
               type="password"
               id="password"
               placeholder="********"
               className="input-base"
               value={password}
               onChange={(e) => setPassword(e.target.value)}
               disabled={isSubmitting}
               autoComplete="current-password"
               required={!isLoginState}
             />
          </div>

          {/* Referral Code (only for students on sign up) */}
          {!isLoginState && role === 'student' && (
            <div className="form-group animate-fade-in">
              <label htmlFor="referral">Referral Code (Optional)</label>
              <input
                type="text"
                id="referral"
                placeholder="e.g. QGX81B"
                className="input-base"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                disabled={isSubmitting}
                maxLength={8}
              />
              <span className="info-text text-muted">Did your coaching institute refer you?</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary login-btn mt-2"
            disabled={isSubmitting}
          >
            {isSubmitting 
               ? (isLoginState ? 'Signing in...' : 'Creating Account...') 
               : (isLoginState ? 'Sign In' : 'Sign Up')}
          </button>

          {/* Google Sign-In */}
          {isLoginState && (
            <button
              type="button"
              className="btn-secondary login-btn mt-2"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
            >
              Continue with Google
            </button>
          )}
        </form>
        
        <p className="login-footer">
          {isLoginState ? "Don't have an account? " : "Already have an account? "}
          <button 
             type="button" 
             onClick={toggleAuthMode}
             style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}
          >
             {isLoginState ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
      </div>
    </div>
  );
}
