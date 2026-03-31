'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, setDoc, collection, getDocs, query, addDoc, serverTimestamp } from 'firebase/firestore';
import { Upload, Type, Image as ImageIcon, Loader2 } from 'lucide-react';
import './create.css';

export default function CreateQuiz() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  
  const [tab, setTab] = useState<'text' | 'image'>('text');
  const [topic, setTopic] = useState('');
  const [textInput, setTextInput] = useState('');
  const [questionsCount, setQuestionsCount] = useState('5');
  const [clientApiKey, setClientApiKey] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Load saved API key on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('quizgen_gemini_key');
    if (savedKey) setClientApiKey(savedKey);
  }, []);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setTextInput(''); // clear text input when image is selected
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!topic.trim()) {
      setError('Topic is required.');
      return;
    }

    // Enforce 1-quiz free trial for students based on actual attempts in Firestore
    if (user && user.role === 'student' && !user.isPremium) {
      try {
        const attemptsRef = collection(db, `users/${user.id}/attempts`);
        const attemptsSnap = await getDocs(query(attemptsRef));
        const attemptsCount = attemptsSnap.size;

        if (attemptsCount >= 1) {
          alert('You have reached your 1 free quiz limit! Redirecting to pricing...');
          router.push('/pricing');
          return;
        }
      } catch (checkError) {
        console.error('Failed to check free trial usage', checkError);
        // If we cannot verify usage, be conservative and block further free generations
        alert('We could not verify your free trial status. Please upgrade to Pro to continue generating quizzes.');
        router.push('/pricing');
        return;
      }
    }
    
    setIsGenerating(true);
    
    // Save API key if provided
    if (clientApiKey.trim()) {
      localStorage.setItem('quizgen_gemini_key', clientApiKey.trim());
    }
    
    let extractedText = textInput;

    try {
      if (tab === 'image') {
        if (selectedFile) {
          setProgressMsg('Reading text from image (OCR)...');
          const Tesseract = await import('tesseract.js');
          const result = await Tesseract.recognize(selectedFile, 'eng', {
            logger: m => {
              if (m.status === 'recognizing text') {
                setProgressMsg(`Reading text: ${Math.round(m.progress * 100)}%`);
              }
            }
          });
          extractedText = result.data.text;
          setProgressMsg('Text extracted successfully!');
        } else if (topic) {
          // If user only provided a topic but no image/text, fall back to topic-based generation
          extractedText = `General concepts about ${topic}.`;
        }
      } else if (!extractedText.trim() && topic) {
        // If just topic and no text, we assume it's a general topic generation
        extractedText = `General concepts about ${topic}.`;
      }

      setProgressMsg('AI is generating your quiz. This takes a few seconds...');
      
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          text: extractedText,
          questionsCount: parseInt(questionsCount) || 5,
          clientApiKey: clientApiKey.trim() || undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || `API Error: ${response.status}`);
        return; // Exit gracefully without throwing React error overlay
      }

      const data = await response.json();
      
      // FAST UI HANDOFF: Cache the generated quiz locally for instant access by the next page
      try {
        sessionStorage.setItem(`quiz_cache_${data.quiz.id}`, JSON.stringify(data.quiz));
      } catch (e) {
        console.warn('Failed to cache quiz locally', e);
      }

      // BACKGROUND SYNC: Save to Firestore without blocking the UI transition
      const syncToFirestore = async () => {
        try {
          await setDoc(doc(db, 'quizzes', data.quiz.id), data.quiz);
          if (user) {
            await setDoc(doc(db, `users/${user.id}/attempts`, data.quiz.id), {
              id: data.quiz.id,
              topic: data.quiz.topic,
              date: new Date().toISOString(),
              score: null,
              totalQuestions: data.quiz.questions.length
            });
            await updateUser({ quizzesGenerated: (user.quizzesGenerated || 0) + 1 });

            // Record quiz creation activity for this user
            await addDoc(collection(db, 'users', user.id, 'activity'), {
              type: 'quiz_created',
              quizId: data.quiz.id,
              topic: data.quiz.topic,
              totalQuestions: data.quiz.questions.length,
              timestamp: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Background Firestore sync failed', err);
        }
      };
      
      // Fire and forget
      syncToFirestore();

      router.push(`/quiz/${data.quiz.id}`);

    } catch (err) {
      console.error(err);
      setError('Failed to generate quiz. Please try again.');
    } finally {
      setIsGenerating(false);
      setProgressMsg('');
    }
  };

  return (
    <div className="container create-container animate-fade-in">
      <div className="create-header">
        <h1>Transform Notes into a Quiz</h1>
        <p className="text-muted">Provide your notes, pick a topic, and AI will do the rest.</p>
      </div>

      <div className="glass-panel create-panel">
        <form onSubmit={handleGenerate}>
          {error && (
            <div className="login-error" style={{ marginBottom: '16px' }}>
              {error}
            </div>
          )}
          {/* Base inputs */}
          <div className="form-group mb-4">
            <label>What is the topic?</label>
            <input 
              required
              className="input-base" 
              placeholder="e.g. World War II, React Hooks, Biology" 
              value={topic}
              onChange={e => setTopic(e.target.value)}
              disabled={isGenerating}
            />
          </div>

          <div className="form-group mb-4">
            <label>Number of Questions</label>
            <select 
              className="input-base" 
              value={questionsCount}
              onChange={e => setQuestionsCount(e.target.value)}
              disabled={isGenerating}
            >
              <option value="5">5 Questions</option>
              <option value="10">10 Questions</option>
              <option value="20">20 Questions</option>
            </select>
          </div>

          <div className="form-group mb-4">
            <label>Provider Gemini API Key <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-sm" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>(Get Free Key on AI Studio)</a></label>
            <input 
              type="password"
              className="input-base" 
              placeholder="AIzaSy..." 
              value={clientApiKey}
              onChange={e => setClientApiKey(e.target.value)}
              disabled={isGenerating}
            />
            <p className="text-sm mt-1 text-muted">API Keys are exclusively stored in your local browser and are never saved to our servers.</p>
          </div>

          {/* Mode Tabs */}
          <div className="tabs-container">
            <button 
              type="button" 
              className={`tab-btn ${tab === 'text' ? 'active' : ''}`}
              onClick={() => setTab('text')}
              disabled={isGenerating}
            >
              <Type size={18} /> Paste Text
            </button>
            <button 
              type="button" 
              className={`tab-btn ${tab === 'image' ? 'active' : ''}`}
              onClick={() => setTab('image')}
              disabled={isGenerating}
            >
              <ImageIcon size={18} /> Upload Image (Notes)
            </button>
          </div>

          {/* Dynamic Input Area */}
          <div className="input-area">
            {tab === 'text' ? (
              <textarea 
                className="input-base text-area" 
                placeholder="Paste your notes or study material here..."
                value={textInput}
                onChange={e => setTextInput(e.target.value)}
                disabled={isGenerating}
              />
            ) : (
              <div 
                className={`upload-area ${previewUrl ? 'has-image' : ''}`} 
                onClick={() => !isGenerating && fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  accept="image/*" 
                  onChange={handleFileSelect} 
                  style={{ display: 'none' }}
                />
                {previewUrl ? (
                   // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewUrl} alt="Preview" className="preview-image" />
                ) : (
                  <div className="upload-placeholder">
                    <Upload size={48} className="text-muted mb-2" />
                    <strong>Click or drag to upload</strong>
                    <p className="text-muted">JPG, PNG up to 10MB</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Generate Button Wrapper */}
          <div className="generate-actions">
             {isGenerating ? (
               <div className="loading-wrapper text-muted">
                 <Loader2 className="animate-spin" size={24} />
                 <span>{progressMsg}</span>
               </div>
             ) : (
                <button type="submit" className="btn-primary w-100">
                  Generate Quiz ✨
                </button>
             )}
          </div>
        </form>
      </div>
    </div>
  );
}
