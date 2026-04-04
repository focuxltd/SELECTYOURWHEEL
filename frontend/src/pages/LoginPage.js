import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, formatApiErrorDetail } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      toast.success('Welcome back!');
      if (data.role === 'dealer') navigate('/dashboard');
      else navigate('/');
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center px-4" data-testid="login-page">
      <div className="w-full max-w-md">
        <div className="bg-white border border-slate-200 rounded-sm p-8">
          <div className="text-center mb-8">
            <div className="w-10 h-10 bg-red-600 rounded-sm flex items-center justify-center mx-auto mb-4">
              <span className="text-white font-black text-sm">SW</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in</h1>
            <p className="text-sm text-slate-500 mt-1">Welcome back to SelectYourWheel</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-sm p-3 mb-4" data-testid="login-error">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Email</label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Password</label>
              <Input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                data-testid="login-password-input"
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white rounded-sm h-11 font-bold"
              data-testid="login-submit-btn"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="text-sm text-slate-500 text-center mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-red-600 hover:text-red-700 font-medium" data-testid="register-link">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
