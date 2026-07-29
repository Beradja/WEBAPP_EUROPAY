import { useEffect, useState } from 'react';
import { Plus, Lock, Unlock } from 'lucide-react';
import { api, type Card } from '../../lib/api';

const GRADIENTS: Record<Card['color'], string> = {
  sunset: 'from-[#d48c45] via-[#a85c24] to-[#7a3b12]',
  graphite: 'from-[#3a3a3c] to-[#1c1c1e]',
  forest: 'from-emerald-800 to-emerald-950',
};

export default function CardsPage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [showOrder, setShowOrder] = useState(false);
  const [type, setType] = useState<'virtual' | 'physical'>('virtual');
  const [color, setColor] = useState<Card['color']>('sunset');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get<{ cards: Card[] }>('/cards')
      .then((d) => setCards(d.cards))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const orderCard = async () => {
    setBusy(true);
    try {
      await api.post('/cards', { type, color, label: label || 'EuroPay Card' });
      load();
      setShowOrder(false);
      setLabel('');
    } finally {
      setBusy(false);
    }
  };

  const toggleFreeze = async (id: string) => {
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, frozen: !c.frozen } : c)));
    await api.patch(`/cards/${id}/freeze`);
  };

  return (
    <div className="space-y-6 anim-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          Cards
        </h1>
        <button
          onClick={() => setShowOrder(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-white text-[13.5px] font-semibold press"
        >
          <Plus className="w-4 h-4" /> Order card
        </button>
      </div>

      {loading ? (
        <p className="text-[13px] text-[--text-secondary]">Loading…</p>
      ) : (
        <div className="grid grid-cols-2 gap-5">
          {cards.map((c) => (
            <div key={c.id} className="bg-white rounded-3xl border border-[--border] p-5">
              <div className={`aspect-[1.58/1] rounded-2xl bg-gradient-to-br ${GRADIENTS[c.color]} p-5 flex flex-col justify-between text-white mb-4 ${c.frozen ? 'opacity-50 grayscale' : ''}`}>
                <div className="flex justify-between items-start">
                  <span className="text-[12px] font-semibold tracking-wide opacity-80">{c.type === 'virtual' ? 'VIRTUAL' : 'PHYSICAL'}</span>
                  <span className="text-[11px] font-bold opacity-80">EuroPay</span>
                </div>
                <div>
                  <p className="text-[15px] font-mono tracking-widest mb-1">•••• •••• •••• {c.last4}</p>
                  <p className="text-[12px] opacity-75">{c.label}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] text-[--text-secondary]">{c.frozen ? 'Frozen' : 'Active'}</span>
                <button
                  onClick={() => toggleFreeze(c.id)}
                  className="flex items-center gap-1.5 text-[12.5px] font-semibold text-primary press"
                >
                  {c.frozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {c.frozen ? 'Unfreeze' : 'Freeze'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showOrder && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={() => setShowOrder(false)}>
          <div className="bg-white rounded-3xl p-7 w-full max-w-sm anim-fade-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[18px] font-semibold mb-5" style={{ fontFamily: 'var(--font-serif)' }}>
              Order a new card
            </h3>
            <div className="flex bg-[--bg-card-2] rounded-full p-1 mb-4">
              {(['virtual', 'physical'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`flex-1 py-2 rounded-full text-[13px] font-semibold capitalize ${type === t ? 'bg-white shadow text-primary' : 'text-[--text-secondary]'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-3 justify-center mb-4">
              {(['sunset', 'graphite', 'forest'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${color === c ? 'border-primary' : 'border-transparent'}`}
                >
                  <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${GRADIENTS[c]}`} />
                </button>
              ))}
            </div>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Card name (optional)"
              className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20 mb-4"
            />
            <button
              onClick={orderCard}
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold press disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {busy ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full anim-spin" /> : 'Order card'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
