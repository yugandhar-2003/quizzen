'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Check, X, Shield, Zap } from 'lucide-react';
import './pricing.css';

export default function PricingPage() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showMockModal, setShowMockModal] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number>(1400);
  const [selectedLabel, setSelectedLabel] = useState<string>('Pro Student (Lifetime)');

  const goToPayment = (amount: number, plan: string) => {
    if (!user) {
      router.push('/login');
      return;
    }

    if (amount === 0) {
      router.push('/dashboard');
      return;
    }

    router.push(`/payment?amount=${encodeURIComponent(String(amount))}&plan=${encodeURIComponent(plan)}`);
  };

  const handleMockPaymentSuccess = async () => {
    setIsCheckingOut(true);
    
    // Simulate payment API delay
    await new Promise(r => setTimeout(r, 1500));
    
    // Update user to premium
    try {
      await updateUser({ isPremium: true });
    } catch (e) {
      console.error('Failed to update user subscription status', e);
      setIsCheckingOut(false);
      alert('Payment succeeded, but we could not update your account. Please refresh the page or contact support.');
      return;
    }
    
    // NOTE: Institute earnings should be kept in Firestore and updated via a secure backend/Cloud Function.
    // The previous localStorage-based earnings tracking has been removed because it was inconsistent and unreliable.
    
    setIsCheckingOut(false);
    setShowMockModal(false);
    
    alert("Payment Successful! You are now a Premium member. ✨");
    router.push('/dashboard');
  };

  return (
    <div className="container pricing-container animate-fade-in">
      <div className="pricing-header">
        <h1>Simple, straight-forward pricing</h1>
        <p className="text-muted">Master your subjects and score higher with QuizGen AI.</p>
      </div>

      <div className="pricing-grid">
        {/* Free Tier */}
        <div className="glass-panel pricing-card">
          <div className="pricing-card-header">
             <h2>Free Trial</h2>
             <div className="price">₹0<span> / forever</span></div>
             <p className="text-muted text-sm mt-2">Perfect for trying out the platform.</p>
          </div>
          <div className="pricing-features">
            <div className="feature-item"><Check size={18} className="text-success" /> <span>1 AI generated quiz</span></div>
            <div className="feature-item"><Check size={18} className="text-success" /> <span>Text & Image OCR</span></div>
            <div className="feature-item"><Check size={18} className="text-success" /> <span>Basic Analytics</span></div>
            <div className="feature-item text-muted"><X size={18} /> <span>Unlimited quizzes</span></div>
            <div className="feature-item text-muted"><X size={18} /> <span>Priority AI Processing</span></div>
          </div>
          <div className="pricing-cta">
            <button
              className="btn-secondary w-100"
              onClick={() => goToPayment(0, 'free')}
            >
              {user ? 'Continue Free' : 'Get Started Free'}
            </button>
          </div>
        </div>

        {/* Yearly Tier */}
        <div className="glass-panel pricing-card premium-card">
          <div className="popular-badge">Most Popular</div>
          <div className="pricing-card-header">
             <h2>Pro Student</h2>
             <div className="price">₹400<span> / year</span></div>
             <p className="text-purple text-sm mt-2 font-medium">Unlock your full potential with yearly access.</p>
          </div>
          <div className="pricing-features">
            <div className="feature-item"><Check size={18} className="text-purple" /> <span>Unlimited AI generated quizzes</span></div>
            <div className="feature-item"><Check size={18} className="text-purple" /> <span>Text, Image & PDF OCR</span></div>
            <div className="feature-item"><Check size={18} className="text-purple" /> <span>Advanced Analytics & Weakspots</span></div>
            <div className="feature-item"><Check size={18} className="text-purple" /> <span>Priority AI Processing</span></div>
            <div className="feature-item"><Check size={18} className="text-purple" /> <span>No Ads</span></div>
          </div>
          <div className="pricing-cta">
            <button
              className="btn-primary w-100"
              onClick={() => goToPayment(400, 'pro_yearly')}
            >
               <Zap size={18} /> Upgrade Now
            </button>
          </div>
        </div>

        {/* Lifetime Tier */}
        <div className="glass-panel pricing-card">
          <div className="pricing-card-header">
            <h2>Pro Student</h2>
            <div className="price">₹1400<span> / lifetime</span></div>
            <p className="text-muted text-sm mt-2">Best value for long-term study.</p>
          </div>
          <div className="pricing-features">
            <div className="feature-item"><Check size={18} className="text-success" /> <span>Unlimited AI generated quizzes</span></div>
            <div className="feature-item"><Check size={18} className="text-success" /> <span>Text, Image & PDF OCR</span></div>
            <div className="feature-item"><Check size={18} className="text-success" /> <span>Advanced Analytics & Weakspots</span></div>
            <div className="feature-item"><Check size={18} className="text-success" /> <span>Priority AI Processing</span></div>
            <div className="feature-item"><Check size={18} className="text-success" /> <span>No Ads</span></div>
          </div>
          <div className="pricing-cta">
            <button
              className="btn-secondary w-100"
              onClick={() => goToPayment(1400, 'pro_lifetime')}
            >
              <Zap size={18} /> Go Lifetime
            </button>
          </div>
        </div>
      </div>

      {/* Mock Razorpay Modal */}
      {showMockModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
             <div className="modal-header">
               <h3><Shield size={20} className="text-success" /> Secure Checkout (Mock)</h3>
               <button className="close-btn" onClick={() => setShowMockModal(false)}>&times;</button>
             </div>
             
               <div className="mock-checkout-body">
               <div className="checkout-summary">
                 <div className="flex-between">
                   <span>QuizGen AI - {selectedLabel}</span>
                   <strong>₹{selectedAmount}.00</strong>
                 </div>
                 <div className="flex-between text-muted text-sm mt-2">
                  <span>Tax (18% GST)</span>
                  <span>₹0.00 (included in price)</span>
                </div>
                <hr className="divider" />
                <div className="flex-between total-row">
                  <span>Total</span>
                  <strong>₹{selectedAmount}.00</strong>
                </div>
               </div>
               
               <p className="mock-notice">
                 This is a simulated Razorpay checkout for Phase 2 MVP. In production, the Razorpay SDK script runs here.
               </p>
               
               <button 
                 className="btn-primary w-100 pay-btn"
                 onClick={handleMockPaymentSuccess}
                 disabled={isCheckingOut}
               >
                 {isCheckingOut ? 'Processing Payment...' : `Simulate Success: Pay ₹${selectedAmount}`}
               </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
