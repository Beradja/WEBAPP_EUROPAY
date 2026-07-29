import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { api, type Transaction } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);
const isOutflow = (type: Transaction['type']) => type === 'payment' || type === 'transfer_out';
const signedAmount = (t: Transaction) => (isOutflow(t.type) ? -t.amount : t.amount);

export default function WalletPage() {
  const { refreshUser } = useAuth();
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTopup, setShowTopup] = useState(false);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get<{ transactions: Transaction[] }>('/wallet/transactions')
      .then((d) => setTxs(d.transactions))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const onTopup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const value = Number(amount);
    if (!value || value <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    setBusy(true);
    try {
      await api.post('/wallet/topup', { amount: value });
      await refreshUser();
      load();
      setShowTopup(false);
      setAmount('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Top up failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 anim-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          Wallet
        </h1>
        <button
          onClick={() => setShowTopup(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-white text-[13.5px] font-semibold press"
        >
          <Plus className="w-4 h-4" /> Top up
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
        <div className="px-6 py-4 border-b border-[--border]">
          <h2 className="text-[15px] font-semibold">All transactions</h2>
        </div>
        {loading ? (
          <div className="p-6 text-[13px] text-[--text-secondary]">Loading…</div>
        ) : txs.length === 0 ? (
          <div className="p-6 text-[13px] text-[--text-secondary]">No transactions yet — top up to get started.</div>
        ) : (
          <div>
            {txs.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-6 py-3.5 border-b border-[--border] last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[--bg-card-2] flex items-center justify-center text-[16px]">
                    {t.icon}
                  </div>
                  <div>
                    <p className="text-[13.5px] font-medium">{t.desc}</p>
                    <p className="text-[11.5px] text-[--text-hint]">
                      {new Date(t.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                </div>
                <span className={`text-[13.5px] font-semibold ${isOutflow(t.type) ? 'text-[--error]' : 'text-[--success]'}`}>
                  {isOutflow(t.type) ? '' : '+'}
                  {fmt(signedAmount(t))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showTopup && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={() => setShowTopup(false)}>
          <div className="bg-white rounded-3xl p-7 w-full max-w-sm anim-fade-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[18px] font-semibold mb-1" style={{ fontFamily: 'var(--font-serif)' }}>
              Top up your wallet
            </h3>
            <p className="text-[13px] text-[--text-secondary] mb-5">Instantly add funds to your EuroPay balance.</p>
            <form onSubmit={onTopup} className="space-y-3">
              <input
                type="number"
                min="1"
                step="0.01"
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="€0.00"
                className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[20px] font-semibold outline-none focus:ring-2 focus:ring-primary/20 text-center"
              />
              {error && <p className="text-[12.5px] text-[--error] text-center">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold press disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Confirm top up'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
