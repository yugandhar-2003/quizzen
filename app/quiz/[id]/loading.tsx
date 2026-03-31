import './quiz.css';

export default function Loading() {
  return (
    <div className="container quiz-container animate-fade-in" aria-hidden="true">
      {/* Skeleton Header */}
      <div className="quiz-header">
        <div className="quiz-meta" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div className="skeleton-box" style={{ width: '150px', height: '28px', borderRadius: '6px' }}></div>
          <div className="skeleton-box" style={{ width: '100px', height: '20px', borderRadius: '6px' }}></div>
        </div>
        <div className="progress-bar-bg skeleton-box" style={{ height: '8px', width: '100%' }}></div>
      </div>

      {/* Skeleton Question Panel */}
      <div className="glass-panel question-panel">
        <div className="skeleton-box" style={{ height: '36px', width: '85%', marginBottom: '12px', borderRadius: '8px' }}></div>
        <div className="skeleton-box" style={{ height: '36px', width: '60%', marginBottom: '40px', borderRadius: '8px' }}></div>
        
        <div className="options-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="option-btn" style={{ height: '68px', padding: '16px', display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div className="skeleton-box" style={{ width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0 }}></div>
              <div className="skeleton-box" style={{ height: '20px', width: `${Math.floor(Math.random() * (70 - 40 + 1) + 40)}%`, borderRadius: '6px' }}></div>
            </div>
          ))}
        </div>
      </div>

      {/* Skeleton Footer */}
      <div className="quiz-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="skeleton-box" style={{ width: '100px', height: '48px', borderRadius: '8px' }}></div>
        <div className="skeleton-box" style={{ width: '100px', height: '48px', borderRadius: '8px' }}></div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .skeleton-box {
          background: linear-gradient(90deg, rgba(139, 92, 246, 0.1) 25%, rgba(139, 92, 246, 0.2) 50%, rgba(139, 92, 246, 0.1) 75%);
          background-size: 200% 100%;
          animation: skeletonShimmer 2s infinite linear;
        }
        @media (prefers-color-scheme: dark) {
          .skeleton-box {
             background: linear-gradient(90deg, rgba(255, 255, 255, 0.05) 25%, rgba(255, 255, 255, 0.1) 50%, rgba(255, 255, 255, 0.05) 75%);
             background-size: 200% 100%;
          }
        }
        @keyframes skeletonShimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}} />
    </div>
  );
}
