import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

export default function SendPage() {
  const { user, refreshUser } = useAuth();
  const [recipientEmail, setRecipientEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{ amount: number; recipient: string } | null>(null);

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
      await api.post('/wallet/send', { recipientEmail, amount: value, note: note || undefined });
      await refreshUser();
      setSuccess({ amount: value, recipient: recipientEmail });
      setRecipientEmail('');
      setAmount('');
      setNote('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Transfer failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto text-center py-16 anim-fade-up">
        <div className="w-16 h-16 rounded-full bg-[--success-bg] text-[--success] flex items-center justify-center mx-auto mb-5 anim-pop">
          <Check className="w-8 h-8" strokeWidth={3} />
        </div>
        <h1 className="text-[22px] font-semibold mb-1" style={{ fontFamily: 'var(--font-serif)' }}>
          Sent {fmt(success.amount)}
        </h1>
        <p className="text-[13.5px] text-[--text-secondary] mb-7">to {success.recipient}</p>
        <button
          onClick={() => setSuccess(null)}
          className="px-6 py-3 rounded-2xl bg-primary text-white font-semibold text-[14px] press"
        >
          Send another transfer
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <div>
        <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          Send money
        </h1>
        <p className="text-[13.5px] text-[--text-secondary] mt-1">
          Available balance: <span className="font-semibold text-[--text-primary]">{user ? fmt(user.balance) : '—'}</span>
        </p>
      </div>

      <form onSubmit={onSubmit} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
            Recipient email
          </label>
          <input
            type="email"
            required
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="friend@europay.test"
            className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20"
          />
          <p className="text-[11.5px] text-[--text-hint] mt-1.5">Must be an existing EuroPay account</p>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
            Amount
          </label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[20px] font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
            Note (optional)
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What's this for?"
            className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Send money'}
        </button>
      </form>
    </div>
  );
}
