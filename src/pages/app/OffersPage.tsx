import { useEffect, useState } from 'react';
import { api, type Offer } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function OffersPage() {
  const { refreshUser } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState<string | null>(null);

  const load = () =>
    api
      .get<{ offers: Offer[] }>('/offers')
      .then((d) => setOffers(d.offers))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const claim = async (id: string) => {
    setClaiming(id);
    try {
      await api.post(`/offers/${id}/claim`);
      setOffers((os) => os.map((o) => (o.id === id ? { ...o, claimed: true } : o)));
      refreshUser();
    } finally {
      setClaiming(null);
    }
  };

  return (
    <div className="max-w-lg space-y-5 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        🏷️ Offers
      </h1>
      <p className="text-[12px] text-[--text-secondary] text-center">
        Sponsored offers from EuroPay partner merchants — never third-party ad networks.
      </p>

      {loading ? (
        <p className="text-[13px] text-[--text-secondary]">Loading…</p>
      ) : (
        <div className="space-y-3">
          {offers.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl border border-[--border] p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[--bg-card-2] flex items-center justify-center text-2xl">{o.icon}</div>
              <div className="flex-1">
                <p className="text-[13.5px] font-bold">{o.brand}</p>
                <p className="text-[11.5px] text-[--text-hint]">{o.desc}</p>
              </div>
              {o.claimed ? (
                <span className="text-[11px] text-[--success] font-semibold px-2">Claimed ✓</span>
              ) : (
                <button
                  onClick={() => claim(o.id)}
                  disabled={claiming === o.id}
                  className="px-3.5 py-2 rounded-xl bg-primary text-white text-[11.5px] font-semibold press disabled:opacity-50"
                >
                  {claiming === o.id ? '…' : 'Claim'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
