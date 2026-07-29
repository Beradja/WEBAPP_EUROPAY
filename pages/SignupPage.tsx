import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(name, email, phone, password);
      navigate('/app/home');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const field = (label: string, value: string, onChange: (v: string) => void, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
        {label}
      </label>
      <input
        type={type}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary"
      />
    </div>
  );

  return (
    <div className="min-h-screen gradient-dark flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-[400px] bg-white rounded-[28px] p-9 anim-fade-up">
        <Link to="/" className="inline-flex items-center gap-2 mb-8 text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          Euro<span className="text-primary">Pay</span>
        </Link>
        <h1 className="text-2xl font-semibold mb-1" style={{ fontFamily: 'var(--font-serif)' }}>
          Open your account
        </h1>
        <p className="text-[13.5px] text-[--text-secondary] mb-7">
          Start on web today — switch to the app the moment it launches.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          {field('Full name', name, setName, 'text', 'Alexander Schmidt')}
          {field('Email', email, setEmail, 'email', 'you@email.eu')}
          {field('Phone number', phone, setPhone, 'tel', '+49 176 1234 5678')}
          {field('Password', password, setPassword, 'password', 'At least 8 characters')}
          {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#12172A] text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Create account'}
          </button>
        </form>

        <p className="text-center text-[13px] text-[--text-secondary] mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-semibold">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
