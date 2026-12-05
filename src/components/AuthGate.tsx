import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn } from 'lucide-react';

interface AuthGateProps {
  onSuccess: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onSuccess }) => {
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Password non corretta.');
        return;
      }
      onSuccess();
    } catch {
      setError('Errore di connessione al server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell theme-night">
      <header className="top-bar">
        <div className="top-bar-title">
          <span className="badge-moon">🐺</span>
          <div>
            <h1>Lupus in Tabula</h1>
            <small>Accesso riservato</small>
          </div>
        </div>
      </header>

      <main className="main-content" style={{ display: 'flex', alignItems: 'center' }}>
        <section className="card stack-md full-width">
          <div className="center-box stack-xs">
            <div className="badge-moon" style={{ width: 52, height: 52 }}>
              <Lock size={24} />
            </div>
            <h2>Inserisci la Password</h2>
            <p className="muted">
              Questo tavolo di Lupus in Tabula è protetto. Inserisci la password condivisa dal Master per entrare.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="stack-sm">
            <div className="row gap-xs">
              <input
                type={showPw ? 'text' : 'password'}
                className="input flex-1"
                placeholder="Password del sito..."
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Mostra o nascondi password"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={submitting || !password.trim()}
            >
              <LogIn size={18} /> {submitting ? 'Verifica...' : 'Entra'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
