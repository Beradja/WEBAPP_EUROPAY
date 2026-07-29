import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError, type PayLaterSummary, type PayLaterCharge } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

export default function PayLaterPage() {
  const { refreshUser } = useAuth();
  const [summary, setSummary] = useState<PayLaterSummary | null>(null);
  const [charges, setCharges] = useState<PayLaterCharge[]>([]);
  const [tab, setTab] = useState<'overview' | 'repay'>('overview');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const [s, c] = await Promise.all([
      api.get<PayLaterSummary>('/paylater/summary'),
      api.get<{ charges: PayLaterCharge[] }>('/paylater/charges'),
    ]);
    setSummary(s);
    setCharges(c.charges);
  };

  useEffect(() => {
    load();
  }, []);

  const band = summary && summary.score >= 750 ? 'Excellent' : summary && summary.score >= 650 ? 'Good' : 'Fair';

  const repay = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const value = Number(amount);
    if (!value || value <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    setBusy(true);
    try {
      await api.post('/paylater/repay', { amount: value });
      await Promise.all([load(), refreshUser()]);
      setAmount('');
      setTab('overview');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Repayment failed');
    } finally {
      setBusy(false);
    }
  };

  if (!summary) return <p className="text-[13px] text-[--text-secondary]">Loading…</p>;
  const usedPct = summary.limit > 0 ? Math.min(100, (summary.used / summary.limit) * 100) : 0;

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        Pay Later
      </h1>

      <div className="rounded-3xl p-7 text-white" style={{ background: 'linear-gradient(135deg,#1e1b4b,#4c1d95)' }}>
        <p className="text-white/60 text-[12.5px] mb-1">Available credit</p>
        <p className="text-[28px] font-semibold mb-4" style={{ fontFamily: 'var(--font-serif)' }}>
          {fmt(summary.available)}
        </p>
        <div className="h-2 rounded-full bg-white/15 overflow-hidden mb-2">
          <div className="h-full bg-white rounded-full" style={{ width: `${usedPct}%` }} />
        </div>
        <p className="text-white/40 text-[11px]">
          {fmt(summary.used)} used of {fmt(summary.limit)}
        </p>
        <p className="text-white/40 text-[11px] mt-1">
          Limit based on your credit score ({summary.score} · {band})
        </p>
      </div>

      <div className="flex bg-[--bg-card-2] rounded-full p-1">
        <button
          onClick={() => setTab('overview')}
          className={`flex-1 py-2 rounded-full text-[13px] font-semibold ${tab === 'overview' ? 'bg-white shadow text-primary' : 'text-[--text-secondary]'}`}
        >
          Overview
        </button>
        <button
          onClick={() => setTab('repay')}
          className={`flex-1 py-2 rounded-full text-[13px] font-semibold ${tab === 'repay' ? 'bg-white shadow text-primary' : 'text-[--text-secondary]'}`}
        >
          Repay
        </button>
      </div>

      {tab === 'overview' ? (
        <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
          <div className="px-6 py-4 border-b border-[--border]">
            <h2 className="text-[14px] font-semibold">Charges</h2>
          </div>
          {charges.length === 0 ? (
            <p className="p-6 text-[13px] text-[--text-secondary]">No Pay Later charges yet.</p>
          ) : (
            charges.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-6 py-3.5 border-b border-[--border] last:border-0">
                <div>
                  <p className="text-[13.5px] font-medium">{c.desc}</p>
                  <p className="text-[11.5px] text-[--text-hint]">{new Date(c.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-[13.5px] font-semibold">{fmt(c.amount)}</p>
                  <p className={`text-[10.5px] font-medium ${c.status === 'open' ? 'text-[--warning]' : 'text-[--success]'}`}>
                    {c.status === 'open' ? 'Outstanding' : 'Repaid'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <form onSubmit={repay} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
              Repayment amount
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[20px] font-semibold outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Repay from wallet'}
          </button>
        </form>
      )}
    </div>
  );
}
