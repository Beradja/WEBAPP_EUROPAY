import { useEffect, useState } from 'react';
import { api, type ReferralData } from '../../lib/api';

export default function ReferralPage() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get<ReferralData>('/referral').then(setData);
  }, []);

  const copy = () => {
    if (!data) return;
    navigator.clipboard?.writeText(data.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!data) return <p className="text-[13px] text-[--text-secondary]">Loading…</p>;

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        Invite friends
      </h1>

      <div className="rounded-3xl gradient-hero p-7 text-white text-center">
        <p className="text-white/70 text-[13px] mb-2">
          Give €{data.rewardPerReferral.referee}, get €{data.rewardPerReferral.referrer}
        </p>
        <p className="text-white/60 text-[12px] mb-5">Share your code — you both get a bonus when they sign up.</p>
        <div className="bg-white/15 rounded-2xl py-4">
          <p className="text-[26px] font-bold tracking-widest">{data.code}</p>
        </div>
        <button onClick={copy} className="mt-4 px-5 py-2.5 rounded-2xl bg-white text-primary-dark font-semibold text-[13px] press">
          {copied ? 'Copied!' : 'Copy code'}
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-[--border] p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-[14px] font-semibold">Friends invited</h2>
          <span className="text-[13px] font-bold text-primary">{data.referredCount}</span>
        </div>
        {data.referred.length === 0 ? (
          <p className="text-[13px] text-[--text-secondary]">No one yet — share your code to get started.</p>
        ) : (
          <div className="space-y-3">
            {data.referred.map((r, i) => (
              <div key={i} className="flex items-center justify-between">
                <p className="text-[13.5px] font-medium">{r.name}</p>
                <p className="text-[11.5px] text-[--text-hint]">{new Date(r.joinedAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
