'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

// Define routes that don't require authentication
const PUBLIC_ROUTES = ['/', '/login', '/signup', '/pricing'];

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname) || pathname.startsWith('/quiz/');

  useEffect(() => {
    if (!mounted) return;
    
    // Redirect unauthenticated users
    if (!loading && !user && !isPublicRoute) {
      const t = setTimeout(() => router.replace('/login'), 50);
      return () => clearTimeout(t);
    }
    
    // Redirect authenticated users away from login pages
    if (!loading && user && (pathname === '/login' || pathname === '/signup')) {
      const t = setTimeout(() => router.replace('/dashboard'), 50);
      return () => clearTimeout(t);
    }
  }, [user, loading, router, pathname, isPublicRoute, mounted]);

  // Prevent hydration errors
  if (!mounted) return null;

  // Let public routes render instantly
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // For protected routes, show a localized loader
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="shimmer" style={{ width: '40px', height: '40px', borderRadius: '50%' }}></div>
      </div>
    );
  }

  // Do not flash protected content if redirecting
  if (!user) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', textAlign: 'center', padding: '20px' }}>
        <h3>Authentication Required</h3>
        <p className="text-muted" style={{ marginBottom: '20px' }}>You need to be logged in to access this page.</p>
        <button className="btn-primary" onClick={() => router.push('/login')}>Go to Login</button>
      </div>
    );
  }

  return <>{children}</>;
}
