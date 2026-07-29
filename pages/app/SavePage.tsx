import { useEffect, useState, type FormEvent } from 'react';
import { TrendingUp } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

type Summary = { saveBalance: number; walletBalance: number; apy: number; dailyYield: number };

export default function SavePage() {
  const { refreshUser } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [mode, setMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => api.get<Summary>('/save/summary').then(setSummary);

  useEffect(() => {
    load();
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const value = Number(amount);
    if (!value || value <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    setBusy(true);
    try {
      await api.post(mode === 'deposit' ? '/save/deposit' : '/save/withdraw', { amount: value });
      await Promise.all([load(), refreshUser()]);
      setAmount('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        🐷 Save
      </h1>

      <div className="rounded-3xl p-7 text-white text-center" style={{ background: 'linear-gradient(135deg, #d97706, #ea580c)' }}>
        <p className="text-white/70 text-[13px] mb-1">Total in Save</p>
        <p className="text-[36px] font-semibold mb-3" style={{ fontFamily: 'var(--font-serif)' }}>
          {summary ? fmt(summary.saveBalance) : '—'}
        </p>
        <div className="inline-flex items-center gap-1.5 bg-white/20 rounded-full px-3 py-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          <span className="text-[12.5px] font-semibold">
            {summary?.apy}% APY · +{summary ? fmt(summary.dailyYield) : '—'}/day
          </span>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[--border] p-6">
        <div className="flex bg-[--bg-card-2] rounded-full p-1 mb-5">
          <button
            onClick={() => setMode('deposit')}
            className={`flex-1 py-2 rounded-full text-[13px] font-semibold ${mode === 'deposit' ? 'bg-white shadow text-amber-600' : 'text-[--text-secondary]'}`}
          >
            Add money
          </button>
          <button
            onClick={() => setMode('withdraw')}
            className={`flex-1 py-2 rounded-full text-[13px] font-semibold ${mode === 'withdraw' ? 'bg-white shadow text-amber-600' : 'text-[--text-secondary]'}`}
          >
            Withdraw
          </button>
        </div>
        <p className="text-[12.5px] text-[--text-secondary] mb-2">
          {mode === 'deposit' ? `Wallet balance: ${summary ? fmt(summary.walletBalance) : '—'}` : `In Save: ${summary ? fmt(summary.saveBalance) : '—'}`}
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[22px] font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
          {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-2xl text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, #d97706, #ea580c)' }}
          >
            {busy ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" />
            ) : mode === 'deposit' ? (
              'Add to Save'
            ) : (
              'Withdraw to Wallet'
            )}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-3xl border border-[--border] p-6 space-y-3">
        <h3 className="text-[14px] font-semibold">Why Save?</h3>
        {[
          { i: '📈', t: `${summary?.apy ?? 3.2}% annual yield`, d: 'Earned daily, paid out automatically' },
          { i: '🔓', t: 'No lock-in period', d: 'Withdraw to your wallet anytime' },
          { i: '🛡️', t: 'Held in safeguarded accounts', d: "Separate from EuroPay's own funds" },
        ].map((f) => (
          <div key={f.t} className="flex items-center gap-3">
            <span className="text-xl">{f.i}</span>
            <div>
              <p className="text-[13px] font-medium">{f.t}</p>
              <p className="text-[11.5px] text-[--text-hint]">{f.d}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
