import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard, Globe, Shield, Gift, Star, Users, BarChart3, Search,
  Zap, Train, Utensils, Building2, Plane, Stethoscope, Car, ShoppingBag,
  Link2, Store, Heart, Tag,
} from 'lucide-react';

const GROUPS = [
  {
    label: 'Financial',
    items: [
      { icon: Link2, label: 'Linked Banks', color: 'text-slate-600', bg: 'bg-slate-100', to: '/app/linked-accounts' },
      { icon: CreditCard, label: 'Pay Later', color: 'text-purple-600', bg: 'bg-purple-50', to: '/app/paylater' },
      { icon: Globe, label: 'P2P Trade', color: 'text-emerald-600', bg: 'bg-emerald-50', to: '/app/p2p' },
      { icon: Shield, label: 'Insurance', color: 'text-blue-500', bg: 'bg-blue-50', to: '/app/insurance' },
      { icon: BarChart3, label: 'Credit Score', color: 'text-indigo-600', bg: 'bg-indigo-50', to: '/app/creditscore' },
    ],
  },
  {
    label: 'Rewards & Social',
    items: [
      { icon: Store, label: 'Accept Payment', color: 'text-gray-800', bg: 'bg-gray-100', to: '/app/merchant' },
      { icon: Heart, label: 'Activity', color: 'text-rose-500', bg: 'bg-rose-50', to: '/app/activity' },
      { icon: Tag, label: 'Offers', color: 'text-lime-600', bg: 'bg-lime-50', to: '/app/offers' },
      { icon: Gift, label: 'Red Packet', color: 'text-red-500', bg: 'bg-red-50', to: '/app/redpacket' },
      { icon: Star, label: 'Rewards', color: 'text-yellow-500', bg: 'bg-yellow-50', to: '/app/rewards' },
      { icon: Users, label: 'Referral', color: 'text-cyan-600', bg: 'bg-cyan-50', to: '/app/referral' },
    ],
  },
  {
    label: 'Travel & Living',
    items: [
      { icon: Zap, label: 'Recharge', color: 'text-orange-500', bg: 'bg-orange-50', to: '/app/services/recharge' },
      { icon: Train, label: 'Transport', color: 'text-green-600', bg: 'bg-green-50', to: '/app/services/transport' },
      { icon: Utensils, label: 'Food', color: 'text-orange-600', bg: 'bg-orange-50', to: '/app/services/food' },
      { icon: Building2, label: 'Hotels', color: 'text-indigo-500', bg: 'bg-indigo-50', to: '/app/services/hotels' },
      { icon: Plane, label: 'Flights', color: 'text-sky-500', bg: 'bg-sky-50', to: '/app/services/flights' },
      { icon: Stethoscope, label: 'Health', color: 'text-red-400', bg: 'bg-red-50', to: '/app/services/health' },
      { icon: Car, label: 'Ride', color: 'text-gray-800', bg: 'bg-gray-100', to: '/app/services/ride' },
      { icon: ShoppingBag, label: 'Shopping', color: 'text-pink-500', bg: 'bg-pink-50', to: '/app/services/shopping' },
    ],
  },
];

export default function AllServicesPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const filtered = GROUPS.map((g) => ({ ...g, items: g.items.filter((it) => it.label.toLowerCase().includes(query)) })).filter(
    (g) => g.items.length
  );

  return (
    <div className="max-w-3xl space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        All Services
      </h1>

      <div className="relative">
        <Search className="w-4 h-4 text-[--text-hint] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search services"
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[--border] text-[14px] outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {filtered.map((g) => (
        <div key={g.label}>
          <h2 className="text-[14px] font-semibold mb-3">{g.label}</h2>
          <div className="bg-white rounded-3xl border border-[--border] p-5 grid grid-cols-4 sm:grid-cols-6 gap-y-6 gap-x-2">
            {g.items.map((it) => (
              <button key={it.label} onClick={() => navigate(it.to)} className="flex flex-col items-center gap-2 press">
                <div className={`w-11 h-11 rounded-2xl ${it.bg} flex items-center justify-center`}>
                  <it.icon className={`w-5 h-5 ${it.color}`} />
                </div>
                <span className="text-[11px] font-medium text-[--text-secondary] text-center leading-tight">{it.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {filtered.length === 0 && <p className="text-[13px] text-[--text-secondary] text-center">No services match "{q}"</p>}
    </div>
  );
}
