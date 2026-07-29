import { useEffect, useState } from 'react';
import { api, type NotificationItem } from '../../lib/api';

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    api
      .get<{ notifications: NotificationItem[] }>('/notifications')
      .then((d) => setItems(d.notifications))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    setItems((its) => its.map((i) => (i.id === id ? { ...i, read: true } : i)));
    await api.patch(`/notifications/${id}/read`);
  };

  const markAllRead = async () => {
    setItems((its) => its.map((i) => ({ ...i, read: true })));
    await api.patch('/notifications/read-all');
  };

  return (
    <div className="max-w-lg space-y-6 anim-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          Notifications
        </h1>
        {items.some((i) => !i.read) && (
          <button onClick={markAllRead} className="text-primary text-[13px] font-semibold">
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-[13px] text-[--text-secondary]">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-[13px] text-[--text-secondary]">You're all caught up — no notifications yet.</p>
      ) : (
        <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
          {items.map((n) => (
            <button
              key={n.id}
              onClick={() => !n.read && markRead(n.id)}
              className={`w-full text-left flex items-start gap-3 px-6 py-4 border-b border-[--border] last:border-0 ${!n.read ? 'bg-primary-50/40' : ''}`}
            >
              <span className="text-xl">{n.icon}</span>
              <div className="flex-1">
                <p className="text-[13.5px] font-semibold">{n.title}</p>
                <p className="text-[12px] text-[--text-secondary] mt-0.5">{n.body}</p>
                <p className="text-[10.5px] text-[--text-hint] mt-1">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              {!n.read && <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
