'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

import './payment.css';

export default function PaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, updateUser, loading } = useAuth();

  const amount = useMemo(() => {
    const raw = searchParams.get('amount');
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [searchParams]);

  const planLabel = useMemo(() => {
    const plan = (searchParams.get('plan') || '').trim();
    if (plan === 'pro_yearly') return 'Pro Student (Yearly)';
    if (plan === 'pro_lifetime') return 'Pro Student (Lifetime)';
    if (plan === 'free') return 'Free';
    return amount === 0 ? 'Free' : 'Pro Student';
  }, [searchParams, amount]);

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const ensureAuthed = () => {
    if (!loading && !user) {
      router.replace('/login');
      return false;
    }
    return true;
  };

  const handlePay = async () => {
    if (!ensureAuthed()) return;

    if (user?.isPremium) {
      alert('You are already subscribed!');
      router.push('/dashboard');
      return;
    }

    if (amount === 0) {
      router.push('/dashboard');
      return;
    }

    setIsCheckingOut(true);
    await new Promise((r) => setTimeout(r, 1500));

    try {
      await updateUser({ isPremium: true });
    } catch (e) {
      console.error('Failed to update user subscription status', e);
      setIsCheckingOut(false);
      alert('Payment succeeded, but we could not update your account. Please refresh the page or contact support.');
      return;
    }

    setIsCheckingOut(false);
    alert('Payment Successful! You are now a Premium member. ✨');
    router.push('/dashboard');
  };

  if (!loading && !user) {
    return <div className="container payment-container">Redirecting to login...</div>;
  }

  return (
    <div className="container payment-container animate-fade-in">
      <div className="payment-header">
        <h1>Checkout</h1>
        <p className="text-muted">Secure Checkout (Mock)</p>
      </div>

      <div className="glass-panel payment-panel">
        <div className="payment-title">
          <Shield size={18} className="text-success" />
          <strong>Razorpay Checkout (Mock)</strong>
        </div>

        <div className="checkout-summary">
          <div className="flex-between">
            <span>QuizGen AI - {planLabel}</span>
            <strong>₹{amount}.00</strong>
          </div>
          <div className="flex-between text-muted text-sm mt-2">
            <span>Tax (18% GST)</span>
            <span>₹0.00 (included in price)</span>
          </div>
          <hr className="divider" />
          <div className="flex-between total-row">
            <span>Total</span>
            <strong>₹{amount}.00</strong>
          </div>
        </div>

        <p className="mock-notice">
          This is a simulated checkout for the MVP. In production, the Razorpay SDK script runs here.
        </p>

        <button className="btn-primary w-100 pay-btn" onClick={handlePay} disabled={isCheckingOut || loading}>
          {isCheckingOut ? 'Processing Payment...' : amount === 0 ? 'Continue' : `Simulate Success: Pay ₹${amount}`}
        </button>

        <button className="btn-secondary w-100 mt-2" onClick={() => router.push('/pricing')} disabled={isCheckingOut}>
          Back to Pricing
        </button>
      </div>
    </div>
  );
}

