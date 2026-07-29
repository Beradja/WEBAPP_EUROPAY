import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { MerchantCharge } from '../../lib/api';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

export default function MerchantPage() {
  const { refreshUser } = useAuth();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [charge, setCharge] = useState<MerchantCharge | null>(null);
  const [busy, setBusy] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generate = async (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) return;
    setBusy(true);
    const { charge } = await api.post<{ charge: MerchantCharge }>('/merchant/charge', {
      amount: value,
      note: note || undefined,
    });
    setCharge(charge);
    setBusy(false);

    // Demo only: simulate a customer completing payment after a few seconds.
    // A real merchant integration would flip this via a payment-network webhook.
    setTimeout(async () => {
      const { charge: updated } = await api.post<{ charge: MerchantCharge }>(
        `/merchant/charge/${charge.id}/simulate-complete`
      );
      setCharge(updated);
      refreshUser();
    }, 4000);
  };

  useEffect(() => () => {
    if (pollRef.current) clearInterval(pollRef.current);
  }, []);

  if (charge?.status === 'completed') {
    return (
      <div className="max-w-md mx-auto text-center py-16 anim-fade-up">
        <div className="w-16 h-16 rounded-full bg-[--success-bg] text-[--success] flex items-center justify-center mx-auto mb-5 anim-pop">
          <Check className="w-8 h-8" strokeWidth={3} />
        </div>
        <h1 className="text-[22px] font-semibold mb-1" style={{ fontFamily: 'var(--font-serif)' }}>
          Payment received!
        </h1>
        <p className="text-[13.5px] text-[--text-secondary] mb-7">
          {fmt(charge.amount)} {charge.note && `· ${charge.note}`}
        </p>
        <button
          onClick={() => {
            setCharge(null);
            setAmount('');
            setNote('');
          }}
          className="px-6 py-3 rounded-2xl bg-primary text-white font-semibold text-[14px] press"
        >
          New charge
        </button>
      </div>
    );
  }

  if (charge?.status === 'pending') {
    return (
      <div className="max-w-md mx-auto text-center py-12 anim-fade-up">
        <p className="text-[13.5px] text-[--text-secondary] mb-2">Ask customer to scan</p>
        <p className="text-[30px] font-semibold mb-6" style={{ fontFamily: 'var(--font-serif)' }}>
          {fmt(charge.amount)}
        </p>
        <div className="inline-block p-5 bg-white rounded-3xl border border-[--border]">
          <QRCodeSVG value={`europay://merchant?charge=${charge.id}`} size={220} />
        </div>
        <p className="text-[--text-hint] text-[12.5px] mt-6">Waiting for payment…</p>
        <span className="inline-block w-5 h-5 border-2 border-[--border] border-t-primary rounded-full anim-spin mt-3" />
      </div>
    );
  }

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        🏪 Accept Payment
      </h1>
      <form onSubmit={generate} className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[--text-secondary] mb-1.5">
            Amount to charge
          </label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[22px] font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What's this for? (optional)"
          className="w-full px-4 py-2.5 rounded-xl bg-[--bg-card-2] text-[13px] outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3.5 rounded-2xl bg-[#12172A] text-white font-bold press disabled:opacity-50"
        >
          Generate QR to receive
        </button>
      </form>
      <p className="text-center text-[11.5px] text-[--text-hint]">
        Turns your device into a payment terminal — customers scan and pay you directly, no card reader needed.
      </p>
    </div>
  );
}
