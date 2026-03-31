'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import './Navbar.css';

import { useAuth } from '@/contexts/AuthContext';

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  // Hide Navbar completely on login page
  if (pathname === '/login') {
    return null;
  }

  return (
    <header className="navbar-container">
      <div className="navbar-inner">
        <Link href="/" className="navbar-logo">
          QuizGen <span className="text-gradient">AI</span>
        </Link>
        <nav className="navbar-links">
          <Link href="/" className={`navbar-link ${pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>
          <Link href="/dashboard" className={`navbar-link ${pathname === '/dashboard' ? 'active' : ''}`}>
            Dashboard
          </Link>
          <div className="navbar-actions">
            {user ? (
              <>
                <button onClick={logout} className="btn-secondary" style={{ border: 'none', background: 'transparent' }}>
                  Log Out
                </button>
                <Link href="/create" className="btn-primary">
                  Generate Quiz
                </Link>
              </>
            ) : (
              // Technically shouldn't render if RequireAuth works perfectly, but as a fallback
              <Link href="/login" className="btn-secondary">
                Login
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
