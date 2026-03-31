import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import { AuthProvider } from '@/contexts/AuthContext';
import RequireAuth from '@/components/RequireAuth';

const fontInter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'QuizGen AI | Instant Practice Tests',
  description: 'Turn your notes into instant practice tests and score better in exams.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontInter.variable}`}>
      <body>
        <AuthProvider>
          <Navbar />
          <main className="main-content">
            <RequireAuth>
              {children}
            </RequireAuth>
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
