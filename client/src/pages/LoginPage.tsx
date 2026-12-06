import { useState, type FormEvent } from 'react';
import { Link2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode: AuthMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cutlink-ambient flex min-h-screen items-center justify-center bg-[#090A10] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link
            to="/"
            className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#2F6BFF]/15 text-[#2F6BFF] transition-colors hover:bg-[#2F6BFF]/25"
          >
            <Link2 className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F6FA]">
            Cut<span className="text-[#2F6BFF]">Link</span>
          </h1>
          <p className="mt-1 text-sm text-[#9298A8]">
            {mode === 'login'
              ? 'Sign in to manage links and view analytics'
              : 'Create an account for persistent links and insights'}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#292D3B] bg-[#12141D] p-6 shadow-xl">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#FF7A1A]/60 to-transparent" />
          <div className="mb-6 grid grid-cols-2 rounded-lg border border-[#292D3B] bg-[#0E1018] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-[#191C27] text-[#F5F6FA]'
                  : 'text-[#9298A8] hover:text-[#F5F6FA]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-[#191C27] text-[#F5F6FA]'
                  : 'text-[#9298A8] hover:text-[#F5F6FA]'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-[#F5F6FA]">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2.5 text-sm text-[#F5F6FA] placeholder:text-[#9298A8]/60 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-[#F5F6FA]">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2.5 text-sm text-[#F5F6FA] placeholder:text-[#9298A8]/60 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-[#F5F6FA]">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2.5 text-sm text-[#F5F6FA] placeholder:text-[#9298A8]/60 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#2F6BFF] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2F6BFF]/90 disabled:opacity-60"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#9298A8]">
          Just need a quick short link?{' '}
          <Link to="/" className="font-medium text-[#2F6BFF] hover:underline">
            Shorten without an account
          </Link>
        </p>
      </div>
    </div>
  );
}
