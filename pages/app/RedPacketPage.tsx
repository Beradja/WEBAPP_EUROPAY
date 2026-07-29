import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError, type RedPacket } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

export default function RedPacketPage() {
  const { refreshUser } = useAuth();
  const [tab, setTab] = useState<'send' | 'claim' | 'mine'>('send');
  const [amount, setAmount] = useState('');
  const [slots, setSlots] = useState('3');
  const [message, setMessage] = useState('');
  const [code, setCode] = useState('');
  const [mine, setMine] = useState<RedPacket[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentPacket, setSentPacket] = useState<{ code: string; total: number } | null>(null);
  const [claimedAmount, setClaimedAmount] = useState<number | null>(null);

  const loadMine = () => api.get<{ packets: RedPacket[] }>('/redpacket/mine').then((d) => setMine(d.packets));

  useEffect(() => {
    loadMine();
  }, []);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const a = Number(amount);
    const s = Number(slots);
    if (!a || a <= 0 || !s || s < 1) {
      setError('Enter a valid amount and number of recipients');
      return;
    }
    setBusy(true);
    try {
      const { packet } = await api.post<{ packet: { code: string; total: number } }>('/redpacket/send', {
        amount: a,
        slots: s,
        message: message || undefined,
      });
      setSentPacket(packet);
      await Promise.all([loadMine(), refreshUser()]);
      setAmount('');
      setMessage('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send red packet');
    } finally {
      setBusy(false);
    }
  };

  const claim = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setClaimedAmount(null);
    if (!code.trim()) {
      setError('Enter a code');
      return;
    }
    setBusy(true);
    try {
      const { amount } = await api.post<{ amount: number }>('/redpacket/claim', { code });
      setClaimedAmount(amount);
      await refreshUser();
      setCode('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Claim failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        🧧 Red Packet
      </h1>

      <div className="flex bg-[--bg-card-2] rounded-full p-1">
        {(['send', 'claim', 'mine'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setError('');
              setSentPacket(null);
              setClaimedAmount(null);
            }}
            className={`flex-1 py-2 rounded-full text-[13px] font-semibold capitalize ${tab === t ? 'bg-white shadow text-primary' : 'text-[--text-secondary]'}`}
          >
            {t === 'mine' ? 'Sent' : t}
          </button>
        ))}
      </div>

      {tab === 'send' &&
        (sentPacket ? (
          <div className="bg-white rounded-3xl border border-[--border] p-6 text-center">
            <p className="text-4xl mb-3">🧧</p>
            <p className="text-[14px] font-semibold mb-1">Sent {fmt(sentPacket.total)}!</p>
            <p className="text-[12.5px] text-[--text-secondary] mb-4">Share this code with your friends:</p>
            <p className="text-[22px] font-bold tracking-widest bg-[--bg-card-2] rounded-2xl py-3 mb-4">{sentPacket.code}</p>
            <button onClick={() => setSentPacket(null)} className="text-primary text-[13px] font-semibold">
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
                Total amount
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
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
                Number of recipients
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={slots}
                onChange={(e) => setSlots(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a message (optional)"
              className="w-full px-4 py-2.5 rounded-xl bg-[--bg-card-2] text-[13px] outline-none"
            />
            {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-red-500 text-white font-semibold text-[14.5px] press disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Send red packet'}
            </button>
          </form>
        ))}

      {tab === 'claim' &&
        (claimedAmount !== null ? (
          <div className="bg-white rounded-3xl border border-[--border] p-6 text-center">
            <p className="text-4xl mb-3">🎉</p>
            <p className="text-[16px] font-semibold">You claimed {fmt(claimedAmount)}!</p>
          </div>
        ) : (
          <form onSubmit={claim} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter code (e.g. AB12CD)"
              className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[16px] font-bold tracking-widest text-center outline-none focus:ring-2 focus:ring-primary/20"
            />
            {error && <p className="text-[12.5px] text-[--error] bg-[--error-bg] rounded-xl px-3 py-2">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-red-500 text-white font-semibold text-[14.5px] press disabled:opacity-50"
            >
              {busy ? '…' : 'Claim'}
            </button>
          </form>
        ))}

      {tab === 'mine' && (
        <div className="space-y-3">
          {mine.length === 0 && <p className="text-[13px] text-[--text-secondary]">You haven't sent any red packets.</p>}
          {mine.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-[--border] p-4">
              <div className="flex justify-between items-center mb-1">
                <p className="text-[13.5px] font-bold">{fmt(p.total)}</p>
                <p className="text-[12px] font-mono text-[--text-hint]">{p.code}</p>
              </div>
              <p className="text-[11.5px] text-[--text-secondary]">
                {p.slotsClaimed}/{p.slots} claimed {p.message && `· "${p.message}"`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
