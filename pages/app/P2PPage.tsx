import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError, type P2PListing } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

export default function P2PPage() {
  const { refreshUser } = useAuth();
  const [tab, setTab] = useState<'market' | 'mine' | 'sell'>('market');
  const [listings, setListings] = useState<P2PListing[]>([]);
  const [myListings, setMyListings] = useState<P2PListing[]>([]);
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const [m, mine] = await Promise.all([
      api.get<{ listings: P2PListing[] }>('/p2p/listings'),
      api.get<{ listings: P2PListing[] }>('/p2p/my-listings'),
    ]);
    setListings(m.listings);
    setMyListings(mine.listings);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const a = Number(amount);
    const p = Number(price);
    if (!a || a <= 0 || !p || p <= 0) {
      setError('Enter a valid amount and price');
      return;
    }
    setBusy(true);
    try {
      await api.post('/p2p/listings', { amount: a, price: p, paymentMethod: 'SEPA' });
      await Promise.all([load(), refreshUser()]);
      setAmount('');
      setPrice('');
      setTab('mine');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create listing');
    } finally {
      setBusy(false);
    }
  };

  const buy = async (id: string) => {
    try {
      await api.post(`/p2p/listings/${id}/buy`);
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Trade failed');
    }
  };

  const cancel = async (id: string) => {
    await api.post(`/p2p/listings/${id}/cancel`);
    await Promise.all([load(), refreshUser()]);
  };

  return (
    <div className="max-w-2xl space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        P2P Trade
      </h1>

      <div className="flex bg-[--bg-card-2] rounded-full p-1">
        {(['market', 'mine', 'sell'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-full text-[13px] font-semibold capitalize ${tab === t ? 'bg-white shadow text-primary' : 'text-[--text-secondary]'}`}
          >
            {t === 'mine' ? 'My listings' : t}
          </button>
        ))}
      </div>

      {tab === 'market' && (
        <div className="space-y-3">
          {listings.length === 0 && <p className="text-[13px] text-[--text-secondary]">No open listings right now.</p>}
          {listings.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-[--border] p-4 flex items-center justify-between">
              <div>
                <p className="text-[13.5px] font-bold">{fmt(l.amount)}</p>
                <p className="text-[11.5px] text-[--text-hint]">
                  by {l.sellerName} · {l.paymentMethod}
                </p>
              </div>
              <div className="text-right flex items-center gap-3">
                <p className="text-[13.5px] font-semibold text-primary">{fmt(l.price)}</p>
                {!l.isMine && (
                  <button onClick={() => buy(l.id)} className="px-4 py-2 rounded-xl bg-primary text-white text-[12.5px] font-semibold press">
                    Buy
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'mine' && (
        <div className="space-y-3">
          {myListings.length === 0 && <p className="text-[13px] text-[--text-secondary]">You have no listings.</p>}
          {myListings.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-[--border] p-4 flex items-center justify-between">
              <div>
                <p className="text-[13.5px] font-bold">{fmt(l.amount)}</p>
                <p className="text-[11.5px] text-[--text-hint] capitalize">{l.status}</p>
              </div>
              <div className="text-right flex items-center gap-3">
                <p className="text-[13.5px] font-semibold text-primary">{fmt(l.price)}</p>
                {l.status === 'open' && (
                  <button onClick={() => cancel(l.id)} className="px-4 py-2 rounded-xl bg-[--error-bg] text-[--error] text-[12.5px] font-semibold press">
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'sell' && (
        <form onSubmit={create} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
              Amount to sell
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
              Your asking price
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Create listing'}
          </button>
          <p className="text-[11.5px] text-[--text-hint] text-center">
            The listed amount is held from your balance until the listing is filled or cancelled.
          </p>
        </form>
      )}
    </div>
  );
}
