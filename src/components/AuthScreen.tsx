import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();

  const handleSubmit = async () => {
    if (!username.trim() || !password) { setError('Please fill in all fields'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setError('');
    setLoading(true);
    const result = isLogin
      ? await signIn(username, password)
      : await signUp(username, password);
    if (result.error) {
      const msg = result.error.message;
      if (msg.includes('Invalid login')) setError('Incorrect username or password');
      else if (msg.includes('already registered')) setError('Username already taken');
      else setError(msg);
    }
    setLoading(false);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-3xl bg-primary flex items-center justify-center mb-4 shadow-xl shadow-primary/30">
            {/* Mountain / plateau SVG */}
            <svg viewBox="0 0 40 40" fill="none" className="w-11 h-11" xmlns="http://www.w3.org/2000/svg">
              <path d="M4 32 L14 16 L20 22 L26 12 L36 32 Z" fill="white" fillOpacity="0.95" />
              <path d="M14 32 L20 22 L26 32 Z" fill="white" fillOpacity="0.5" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Plateau High Zone</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isLogin ? 'Welcome back 👋' : 'Create your account'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-card rounded-3xl shadow-lg border border-border p-6 space-y-4">
          <Input
            placeholder="Username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={handleKey}
            autoCapitalize="none"
            autoCorrect="off"
            className="rounded-2xl h-12 text-sm"
          />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={handleKey}
            className="rounded-2xl h-12 text-sm"
          />

          {error && (
            <p className="text-destructive text-xs px-1">{error}</p>
          )}

          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full rounded-2xl h-12 text-sm font-semibold"
          >
            {loading ? 'Please wait…' : isLogin ? 'Sign In' : 'Sign Up'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-primary font-semibold hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

