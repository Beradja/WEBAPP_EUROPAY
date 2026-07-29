import { useEffect, useState } from 'react';
import { api, ApiError, type RewardsData } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function RewardsPage() {
  const { refreshUser } = useAuth();
  const [data, setData] = useState<RewardsData | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const load = () => api.get<RewardsData>('/rewards').then(setData);

  useEffect(() => {
    load();
  }, []);

  const redeem = async (id: string) => {
    setBusy(id);
    setMsg('');
    try {
      const { redeemed } = await api.post<{ redeemed: string }>(`/rewards/redeem/${id}`);
      setMsg(`Redeemed: ${redeemed}`);
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Redemption failed');
    } finally {
      setBusy(null);
    }
  };

  if (!data) return <p className="text-[13px] text-[--text-secondary]">Loading…</p>;

  return (
    <div className="max-w-2xl space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        ⭐ Rewards
      </h1>

      <div className="rounded-3xl gradient-hero p-7 text-white flex items-center justify-between">
        <div>
          <p className="text-white/70 text-[12.5px] mb-1">Membership tier</p>
          <p className="text-[20px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
            {data.level}
          </p>
          {data.nextLevel && <p className="text-white/60 text-[11.5px] mt-1">{data.nextLevel.pointsNeeded} points to {data.nextLevel.name}</p>}
        </div>
        <div className="text-right">
          <p className="text-white/70 text-[12.5px] mb-1">Points</p>
          <p className="text-[24px] font-bold">{data.points}</p>
        </div>
      </div>

      {msg && <p className="text-[12.5px] text-center text-[--text-secondary] bg-[--bg-card-2] rounded-xl px-3 py-2">{msg}</p>}

      <div>
        <h2 className="text-[14px] font-semibold mb-3">Redeem points</h2>
        <div className="grid grid-cols-2 gap-3">
          {data.catalog.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-[--border] p-4 flex flex-col items-center text-center gap-2">
              <span className="text-2xl">{c.icon}</span>
              <p className="text-[12.5px] font-semibold">{c.label}</p>
              <p className="text-[11px] text-[--text-hint]">{c.cost} pts</p>
              <button
                onClick={() => redeem(c.id)}
                disabled={busy === c.id || data.points < c.cost}
                className="w-full py-2 rounded-xl bg-primary text-white text-[12px] font-semibold press disabled:opacity-40"
              >
                {busy === c.id ? '…' : 'Redeem'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
