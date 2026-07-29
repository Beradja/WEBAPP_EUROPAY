import { useEffect, useState } from 'react';
import { api, type LinkedAccount } from '../../lib/api';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

const AVAILABLE_BANKS = [
  { bank: 'ING', icon: '🦁' },
  { bank: 'BNP Paribas', icon: '🏛️' },
  { bank: 'N26', icon: '⬛' },
  { bank: 'Deutsche Bank', icon: '🏦' },
  { bank: 'Revolut', icon: '💳' },
];

export default function LinkedAccountsPage() {
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);

  const load = () =>
    api
      .get<{ accounts: LinkedAccount[] }>('/linked-accounts')
      .then((d) => setAccounts(d.accounts))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const connect = async (bank: { bank: string; icon: string }) => {
    setConnecting(bank.bank);
    try {
      await api.post('/linked-accounts', bank);
      await load();
    } finally {
      setConnecting(null);
    }
  };

  const total = accounts.reduce((sum, a) => sum + a.balance, 0);
  const remaining = AVAILABLE_BANKS.filter((b) => !accounts.find((a) => a.bank === b.bank));

  return (
    <div className="max-w-2xl space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        🔗 Linked Accounts
      </h1>

      <div className="rounded-3xl p-7 text-white text-center bg-[#12172A]">
        <p className="text-white/60 text-[13px] mb-1">Total across linked banks</p>
        <p className="text-[32px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          {fmt(total)}
        </p>
        <p className="text-white/40 text-[11px] mt-1">via Open Banking (PSD2) · read-only</p>
      </div>

      <div>
        <h2 className="text-[14px] font-semibold mb-3">Connected</h2>
        {loading ? (
          <p className="text-[13px] text-[--text-secondary]">Loading…</p>
        ) : accounts.length === 0 ? (
          <p className="text-[13px] text-[--text-secondary]">No banks connected yet.</p>
        ) : (
          <div className="space-y-3">
            {accounts.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border border-[--border] p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[--bg-card-2] flex items-center justify-center text-2xl">{a.icon}</div>
                <div className="flex-1">
                  <p className="text-[13.5px] font-bold">{a.bank}</p>
                  <p className="text-[11.5px] text-[--text-hint]">•••• {a.last4}</p>
                </div>
                <div className="text-right">
                  <p className="text-[13.5px] font-bold">{fmt(a.balance)}</p>
                  <p className="text-[10.5px] text-[--success] font-medium">Connected</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {remaining.length > 0 && (
        <div>
          <h2 className="text-[14px] font-semibold mb-3">Add another bank</h2>
          <div className="space-y-3">
            {remaining.map((b) => (
              <button
                key={b.bank}
                onClick={() => connect(b)}
                disabled={connecting === b.bank}
                className="w-full flex items-center gap-3 bg-white rounded-2xl border border-[--border] p-4 press hover:border-primary/30 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-[--bg-card-2] flex items-center justify-center text-2xl">{b.icon}</div>
                <span className="flex-1 text-left text-[13.5px] font-semibold">{b.bank}</span>
                {connecting === b.bank ? (
                  <span className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full anim-spin" />
                ) : (
                  <span className="text-primary text-[12.5px] font-semibold">Connect</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
