import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { LifestyleCategory } from '../../lib/api';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

const META: Record<LifestyleCategory, { title: string; icon: string; presets: { label: string; amount: number }[]; placeholder: string }> = {
  recharge: { title: 'Mobile Recharge', icon: '📱', presets: [{ label: '€10', amount: 10 }, { label: '€20', amount: 20 }, { label: '€50', amount: 50 }], placeholder: 'Phone number top-up' },
  transport: { title: 'Transport', icon: '🚇', presets: [{ label: 'Single ride', amount: 2.9 }, { label: '24h pass', amount: 8.8 }, { label: 'Weekly pass', amount: 29.9 }], placeholder: 'Berlin Transit' },
  food: { title: 'Food Delivery', icon: '🍽️', presets: [{ label: 'Lunch', amount: 12.5 }, { label: 'Dinner', amount: 22 }, { label: 'Groceries', amount: 45 }], placeholder: 'Restaurant name' },
  hotels: { title: 'Hotels', icon: '🏨', presets: [{ label: '1 night', amount: 110 }, { label: '3 nights', amount: 330 }, { label: 'Week', amount: 700 }], placeholder: 'Hotel & city' },
  flights: { title: 'Flights', icon: '✈️', presets: [{ label: 'Short-haul', amount: 65 }, { label: 'Long-haul', amount: 240 }, { label: 'Business', amount: 480 }], placeholder: 'Route (e.g. Berlin → Paris)' },
  health: { title: 'Health', icon: '🏥', presets: [{ label: 'GP visit', amount: 19.9 }, { label: 'Specialist', amount: 34.9 }, { label: 'Therapy', amount: 49.9 }], placeholder: 'Provider name' },
  ride: { title: 'Ride', icon: '🚗', presets: [{ label: 'Economy', amount: 8.5 }, { label: 'Comfort', amount: 12.8 }, { label: 'XL', amount: 17.9 }], placeholder: 'Destination' },
  shopping: { title: 'Shopping', icon: '🛍️', presets: [{ label: 'Small', amount: 25 }, { label: 'Medium', amount: 75 }, { label: 'Large', amount: 150 }], placeholder: 'Store or item' },
};

export default function LifestyleServicePage() {
  const { category } = useParams<{ category: LifestyleCategory }>();
  const { refreshUser } = useAuth();
  const meta = category ? META[category] : null;
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [history, setHistory] = useState<{ id: string; amount: number; desc: string; date: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!category) return;
    api.get<{ purchases: typeof history }>(`/lifestyle/history/${category}`).then((d) => setHistory(d.purchases));
    setAmount('');
    setDesc('');
    setSuccess(false);
    setError('');
  }, [category]);

  if (!meta || !category) return <p className="text-[13px] text-[--text-secondary]">Unknown service.</p>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const value = Number(amount);
    if (!value || value <= 0) {
      setError('Choose or enter an amount');
      return;
    }
    setBusy(true);
    try {
      await api.post('/lifestyle/purchase', { category, amount: value, desc: desc || meta.title });
      await Promise.all([refreshUser(), api.get<{ purchases: typeof history }>(`/lifestyle/history/${category}`).then((d) => setHistory(d.purchases))]);
      setSuccess(true);
      setAmount('');
      setDesc('');
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Purchase failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        {meta.icon} {meta.title}
      </h1>

      <form onSubmit={submit} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {meta.presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setAmount(String(p.amount))}
              className={`py-3 rounded-2xl text-[12.5px] font-semibold border-2 press ${
                Number(amount) === p.amount ? 'border-primary bg-primary-50 text-primary' : 'border-[--border] text-[--text-secondary]'
              }`}
            >
              {p.label}
              <div className="text-[11px] font-normal mt-0.5">{fmt(p.amount)}</div>
            </button>
          ))}
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">Or enter amount</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[18px] font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <input
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder={meta.placeholder}
          className="w-full px-4 py-2.5 rounded-xl bg-[--bg-card-2] text-[13px] outline-none"
        />
        {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
        {success && <p className="text-[12.5px] text-[--success] bg-[--success-bg] rounded-xl px-3 py-2">Payment successful!</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Pay now'}
        </button>
      </form>

      {history.length > 0 && (
        <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
          <div className="px-6 py-4 border-b border-[--border]">
            <h2 className="text-[14px] font-semibold">Recent</h2>
          </div>
          {history.map((h) => (
            <div key={h.id} className="flex items-center justify-between px-6 py-3.5 border-b border-[--border] last:border-0">
              <div>
                <p className="text-[13.5px] font-medium">{h.desc}</p>
                <p className="text-[11.5px] text-[--text-hint]">{new Date(h.date).toLocaleDateString()}</p>
              </div>
              <p className="text-[13.5px] font-semibold text-[--error]">{fmt(h.amount)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
