import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Download, CreditCard, PiggyBank, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, type Transaction } from '../../lib/api';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);
const isOutflow = (type: Transaction['type']) => type === 'payment' || type === 'transfer_out';
const signedAmount = (t: Transaction) => (isOutflow(t.type) ? -t.amount : t.amount);

export default function HomePage() {
  const { user } = useAuth();
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ recentTransactions: Transaction[] }>('/wallet/summary')
      .then((d) => setTxs(d.recentTransactions))
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.name.split(' ')[0] || '';

  return (
    <div className="space-y-7 anim-fade-up">
      <div>
        <p className="text-[14px] text-[--text-secondary]">Good to see you,</p>
        <h1 className="text-[26px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          {firstName}
        </h1>
      </div>

      <div className="rounded-[28px] gradient-hero p-8 text-white relative overflow-hidden">
        <p className="text-white/70 text-[13px] mb-2">Available balance</p>
        <p className="text-[40px] font-semibold mb-6" style={{ fontFamily: 'var(--font-serif)' }}>
          {user ? fmt(user.balance) : '—'}
        </p>
        <div className="flex items-center gap-3 text-[12.5px] text-white/70">
          <span className="bg-white/15 rounded-full px-3 py-1 font-medium">{user?.level}</span>
          <span>{user?.points} points</span>
          <span className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Score {user?.score}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <QuickAction to="/app/send" icon={Send} label="Send" />
        <QuickAction to="/app/wallet" icon={Download} label="Top up" />
        <QuickAction to="/app/cards" icon={CreditCard} label="Cards" />
        <QuickAction to="/app/save" icon={PiggyBank} label="Save" />
      </div>

      <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
        <div className="px-6 py-4 border-b border-[--border] flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Recent activity</h2>
          <Link to="/app/wallet" className="text-[13px] text-primary font-medium">
            View all
          </Link>
        </div>
        {loading ? (
          <div className="p-6 text-[13px] text-[--text-secondary]">Loading…</div>
        ) : txs.length === 0 ? (
          <div className="p-6 text-[13px] text-[--text-secondary]">No transactions yet.</div>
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
                    <p className="text-[11.5px] text-[--text-hint]">{new Date(t.date).toLocaleDateString()}</p>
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
    </div>
  );
}

function QuickAction({ to, icon: Icon, label }: { to: string; icon: typeof Send; label: string }) {
  return (
    <Link
      to={to}
      className="bg-white border border-[--border] rounded-2xl p-4 flex flex-col items-center gap-2 press hover:border-primary/30 transition-colors"
    >
      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
        <Icon className="w-[18px] h-[18px] text-primary" />
      </div>
      <span className="text-[12.5px] font-medium text-[--text-secondary]">{label}</span>
    </Link>
  );
}
