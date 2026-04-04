import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, formatApiErrorDetail } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('user');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', dealer_name: '', location: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ ...form, role });
      toast.success('Account created successfully!');
      navigate(role === 'dealer' ? '/dashboard' : '/');
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center px-4" data-testid="register-page">
      <div className="w-full max-w-md">
        <div className="bg-white border border-slate-200 rounded-sm p-8">
          <div className="text-center mb-8">
            <div className="w-10 h-10 bg-red-600 rounded-sm flex items-center justify-center mx-auto mb-4">
              <span className="text-white font-black text-sm">SW</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Account</h1>
            <p className="text-sm text-slate-500 mt-1">Join SelectYourWheel today</p>
          </div>

          <Tabs value={role} onValueChange={setRole} className="mb-6">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="user" data-testid="register-tab-user">Buyer</TabsTrigger>
              <TabsTrigger value="dealer" data-testid="register-tab-dealer">Dealer</TabsTrigger>
            </TabsList>
          </Tabs>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-sm p-3 mb-4" data-testid="register-error">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Full Name</label>
              <Input
                value={form.name}
                onChange={e => update('name', e.target.value)}
                required
                placeholder="John Doe"
                className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                data-testid="register-name-input"
              />
            </div>
            <div>
              <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Email</label>
              <Input
                type="email"
                value={form.email}
                onChange={e => update('email', e.target.value)}
                required
                placeholder="you@example.com"
                className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                data-testid="register-email-input"
              />
            </div>
            <div>
              <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Password</label>
              <Input
                type="password"
                value={form.password}
                onChange={e => update('password', e.target.value)}
                required
                minLength={6}
                placeholder="Min 6 characters"
                className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                data-testid="register-password-input"
              />
            </div>
            <div>
              <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Phone</label>
              <Input
                type="tel"
                value={form.phone}
                onChange={e => update('phone', e.target.value)}
                placeholder="Optional"
                className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                data-testid="register-phone-input"
              />
            </div>

            {role === 'dealer' && (
              <>
                <div>
                  <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Dealership Name</label>
                  <Input
                    value={form.dealer_name}
                    onChange={e => update('dealer_name', e.target.value)}
                    required
                    placeholder="Your dealership"
                    className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                    data-testid="register-dealer-name-input"
                  />
                </div>
                <div>
                  <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Location</label>
                  <Input
                    value={form.location}
                    onChange={e => update('location', e.target.value)}
                    required
                    placeholder="City"
                    className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                    data-testid="register-location-input"
                  />
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white rounded-sm h-11 font-bold"
              data-testid="register-submit-btn"
            >
              {loading ? 'Creating account...' : role === 'dealer' ? 'Register as Dealer' : 'Create Account'}
            </Button>
          </form>

          <p className="text-sm text-slate-500 text-center mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-red-600 hover:text-red-700 font-medium" data-testid="login-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
