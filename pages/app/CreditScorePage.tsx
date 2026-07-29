import { useEffect, useState } from 'react';
import { api, type CreditScoreData } from '../../lib/api';

export default function CreditScorePage() {
  const [data, setData] = useState<CreditScoreData | null>(null);

  useEffect(() => {
    api.get<CreditScoreData>('/creditscore').then(setData);
  }, []);

  if (!data) return <p className="text-[13px] text-[--text-secondary]">Loading…</p>;
  const pct = (data.score / data.max) * 100;

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        Credit Score
      </h1>

      <div className="bg-white rounded-3xl border border-[--border] p-8 text-center">
        <div className="relative w-40 h-40 mx-auto mb-4">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--bg-card-2)" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--primary)"
              strokeWidth="10"
              strokeDasharray={`${2 * Math.PI * 52}`}
              strokeDashoffset={`${2 * Math.PI * 52 * (1 - pct / 100)}`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[32px] font-bold" style={{ fontFamily: 'var(--font-serif)' }}>
              {data.score}
            </span>
            <span className="text-[11px] text-[--text-hint]">of {data.max}</span>
          </div>
        </div>
        <span className="inline-block px-4 py-1.5 rounded-full bg-primary-50 text-primary text-[13px] font-semibold">{data.band}</span>
      </div>

      <div className="bg-white rounded-3xl border border-[--border] p-6 space-y-4">
        <h2 className="text-[14px] font-semibold">What affects your score</h2>
        {data.factors.map((f) => (
          <div key={f.label} className="flex items-start gap-3">
            <span
              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                f.impact === 'positive' ? 'bg-[--success]' : f.impact === 'negative' ? 'bg-[--error]' : 'bg-[--text-hint]'
              }`}
            />
            <div>
              <p className="text-[13px] font-medium">{f.label}</p>
              <p className="text-[11.5px] text-[--text-hint]">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
