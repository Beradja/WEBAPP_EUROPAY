import { useEffect, useState } from 'react';
import { api, ApiError, type InsurancePlan, type InsurancePolicy } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

export default function InsurancePage() {
  const { refreshUser } = useAuth();
  const [plans, setPlans] = useState<InsurancePlan[]>([]);
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const [p, pol] = await Promise.all([
      api.get<{ plans: InsurancePlan[] }>('/insurance/plans'),
      api.get<{ policies: InsurancePolicy[] }>('/insurance/policies'),
    ]);
    setPlans(p.plans);
    setPolicies(pol.policies);
  };

  useEffect(() => {
    load();
  }, []);

  const purchase = async (planId: string) => {
    setBusy(planId);
    try {
      await api.post('/insurance/purchase', { planId });
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Purchase failed');
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (id: string) => {
    await api.post(`/insurance/policies/${id}/cancel`);
    await load();
  };

  const activeIds = new Set(policies.filter((p) => p.status === 'active').map((p) => p.plan));

  return (
    <div className="max-w-2xl space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        🛡️ Insurance
      </h1>

      <div className="space-y-3">
        {plans.map((p) => {
          const active = activeIds.has(p.name);
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-[--border] p-5 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <p className="text-[14px] font-bold">{p.name}</p>
                <p className="text-[12px] text-[--text-secondary] mt-1">{p.coverage}</p>
                <p className="text-[13px] font-semibold text-primary mt-2">{fmt(p.premium)}/mo</p>
              </div>
              {active ? (
                <span className="text-[11.5px] text-[--success] font-semibold px-3">Active</span>
              ) : (
                <button
                  onClick={() => purchase(p.id)}
                  disabled={busy === p.id}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-[12.5px] font-semibold press disabled:opacity-50 shrink-0"
                >
                  {busy === p.id ? '…' : 'Subscribe'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {policies.length > 0 && (
        <div>
          <h2 className="text-[14px] font-semibold mb-3">Your policies</h2>
          <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
            {policies.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-6 py-3.5 border-b border-[--border] last:border-0">
                <div>
                  <p className="text-[13.5px] font-medium">{p.plan}</p>
                  <p className="text-[11.5px] text-[--text-hint] capitalize">{p.status}</p>
                </div>
                {p.status === 'active' && (
                  <button onClick={() => cancel(p.id)} className="text-[12px] text-[--error] font-semibold">
                    Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
