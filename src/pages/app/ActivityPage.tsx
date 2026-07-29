import { useEffect, useState } from 'react';
import { api, type ActivityItem } from '../../lib/api';

const REACTIONS = ['❤️', '😂', '🙌', '🔥'];

export default function ActivityPage() {
  const [feed, setFeed] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ feed: ActivityItem[] }>('/activity/feed')
      .then((d) => setFeed(d.feed))
      .finally(() => setLoading(false));
  }, []);

  const react = async (id: string, emoji: string) => {
    const { myReaction } = await api.post<{ myReaction: string | null }>(`/activity/${id}/react`, { emoji });
    setFeed((f) => f.map((item) => (item.id === id ? { ...item, myReaction } : item)));
  };

  return (
    <div className="max-w-lg space-y-5 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        💫 Activity
      </h1>
      <p className="text-[12px] text-[--text-secondary] text-center">
        See what friends are up to — amounts stay private, only the moment is shared.
      </p>

      {loading ? (
        <p className="text-[13px] text-[--text-secondary]">Loading…</p>
      ) : feed.length === 0 ? (
        <p className="text-[13px] text-[--text-secondary]">
          No shared activity yet — send or split a bill with a friend to see it here.
        </p>
      ) : (
        <div className="space-y-3">
          {feed.map((f) => (
            <div key={f.id} className="bg-white rounded-2xl border border-[--border] p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">{f.emoji}</span>
                <p className="text-[13.5px] flex-1">
                  <span className="font-bold">{f.a}</span> paid <span className="font-bold">{f.b}</span>
                </p>
                <span className="text-[10.5px] text-[--text-hint]">{new Date(f.time).toLocaleDateString()}</span>
              </div>
              <p className="text-[12.5px] text-[--text-secondary] mb-3">{f.note}</p>
              <div className="flex gap-2">
                {REACTIONS.map((e) => (
                  <button
                    key={e}
                    onClick={() => react(f.id, e)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm press ${
                      f.myReaction === e ? 'bg-primary-50 ring-2 ring-primary' : 'bg-[--bg-card-2]'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
