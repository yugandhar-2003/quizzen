import Link from 'next/link';
import './page.css';

export default function Home() {
  return (
    <div className="home-container">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-content animate-fade-in">
          <div className="hero-badge">✨ V1.0 is Live</div>
          <h1 className="hero-title">
            Turn your notes into <br />
            <span className="text-gradient">instant practice tests</span>
          </h1>
          <p className="hero-subtitle">
            Upload your handwritten notes, PDFs, or paste text and let QuizGen AI generate MCQs instantly to help you score better in exams.
          </p>
          <div className="hero-cta">
            <Link href="/create" className="btn-primary hero-btn">
              Get Started for Free
            </Link>
            <Link href="#how-it-works" className="btn-secondary hero-btn">
              See How It Works
            </Link>
          </div>
        </div>
        
        {/* Placeholder image representation */}
        <div className="hero-visual container animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="glass-panel mockup-panel">
            <div className="mockup-header">
              <div className="dot red"></div>
              <div className="dot yellow"></div>
              <div className="dot green"></div>
            </div>
            <div className="mockup-body" style={{ padding: '32px', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span style={{ background: 'rgba(139, 92, 246, 0.1)', color: 'var(--primary)', padding: '4px 12px', borderRadius: '16px', fontSize: '0.85rem', fontWeight: 600 }}>AI Generated Quiz</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Question 1 of 5</span>
              </div>
              
              <h3 style={{ fontSize: '1.25rem', marginBottom: '24px', lineHeight: '1.5', color: 'var(--foreground)' }}>
                Which fundamental force is responsible for keeping the planets in orbit around the Sun?
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ padding: '14px 20px', borderRadius: '12px', border: '1px solid rgba(0,0,0,0.1)', background: 'var(--bg-main)', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid rgba(0,0,0,0.2)' }}></div>
                  <span style={{ color: 'var(--foreground)' }}>Electromagnetism</span>
                </div>
                
                <div style={{ padding: '14px 20px', borderRadius: '12px', border: '2px solid var(--primary)', background: 'rgba(139, 92, 246, 0.05)', display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--primary)' }}></div>
                  </div>
                  <span style={{ color: 'var(--foreground)', fontWeight: 500 }}>Gravity</span>
                  <div className="shimmer delay" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.1, pointerEvents: 'none' }}></div>
                </div>
                
                <div style={{ padding: '14px 20px', borderRadius: '12px', border: '1px solid rgba(0,0,0,0.1)', background: 'var(--bg-main)', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid rgba(0,0,0,0.2)' }}></div>
                  <span style={{ color: 'var(--foreground)' }}>Strong Nuclear Force</span>
                </div>
              </div>
              
              <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn-primary" style={{ padding: '8px 24px', opacity: 0.8, cursor: 'default' }}>Submit</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="how-it-works" className="features-section container">
        <h2 className="section-title">How it works</h2>
        <div className="features-grid">
          <div className="glass-panel feature-card">
            <div className="feature-icon">📸</div>
            <h3>1. Upload Notes</h3>
            <p className="text-muted">Snap a picture of your notes or paste any text directly.</p>
          </div>
          <div className="glass-panel feature-card">
            <div className="feature-icon">⚙️</div>
            <h3>2. AI Processing</h3>
            <p className="text-muted">Our AI extracts the core concepts and concepts automatically.</p>
          </div>
          <div className="glass-panel feature-card">
            <div className="feature-icon">📝</div>
            <h3>3. Attempt Quiz</h3>
            <p className="text-muted">Test your knowledge immediately and find your weak spots.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
