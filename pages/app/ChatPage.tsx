import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Send as SendIcon } from 'lucide-react';
import { api, type ChatThread, type ChatMessage } from '../../lib/api';

export default function ChatPage() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [sending, setSending] = useState(false);

  const loadThreads = () => api.get<{ threads: ChatThread[] }>('/chat/threads').then((d) => setThreads(d.threads));

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    if (!active) return;
    api.get<{ messages: ChatMessage[] }>(`/chat/threads/${active}/messages`).then((d) => setMessages(d.messages));
  }, [active]);

  const startThread = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const initials = newName
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
    const { thread } = await api.post<{ thread: ChatThread }>('/chat/threads', { name: newName, avatar: initials });
    setNewName('');
    setShowNew(false);
    await loadThreads();
    setActive(thread.id);
  };

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    setSending(true);
    try {
      const { message } = await api.post<{ message: ChatMessage }>(`/chat/threads/${active}/messages`, { body: draft });
      setMessages((m) => [...m, message]);
      setDraft('');
      loadThreads();
    } finally {
      setSending(false);
    }
  };

  const activeThread = threads.find((t) => t.id === active);

  return (
    <div className="anim-fade-up bg-white rounded-3xl border border-[--border] overflow-hidden flex" style={{ height: 'calc(100vh - 180px)' }}>
      <div className="w-72 border-r border-[--border] flex flex-col">
        <div className="px-5 py-4 border-b border-[--border] flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Messages</h2>
          <button onClick={() => setShowNew(true)} className="w-8 h-8 rounded-full bg-primary-50 flex items-center justify-center press">
            <Plus className="w-4 h-4 text-primary" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {threads.length === 0 && <p className="p-5 text-[13px] text-[--text-secondary]">No conversations yet.</p>}
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => setActive(t.id)}
              className={`w-full text-left flex items-center gap-3 px-5 py-3.5 border-b border-[--border] hover:bg-[--bg-card-2] transition-colors ${active === t.id ? 'bg-primary-50' : ''}`}
            >
              <div className="w-10 h-10 rounded-full gradient-hero flex items-center justify-center text-white text-[12px] font-bold shrink-0">
                {t.avatar}
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold truncate">{t.name}</p>
                <p className="text-[12px] text-[--text-secondary] truncate">{t.lastMsg || 'No messages yet'}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {activeThread ? (
          <>
            <div className="px-6 py-4 border-b border-[--border] flex items-center gap-3">
              <div className="w-9 h-9 rounded-full gradient-hero flex items-center justify-center text-white text-[11px] font-bold">
                {activeThread.avatar}
              </div>
              <p className="text-[14px] font-semibold">{activeThread.name}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-[13.5px] ${
                      m.sender === 'me' ? 'gradient-hero text-white rounded-br-sm' : 'bg-[--bg-card-2] rounded-bl-sm'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              ))}
              {messages.length === 0 && <p className="text-[13px] text-[--text-secondary]">Say hello 👋</p>}
            </div>
            <form onSubmit={sendMessage} className="p-4 border-t border-[--border] flex items-center gap-3">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message…"
                className="flex-1 px-4 py-2.5 rounded-2xl bg-[--bg-card-2] text-[13.5px] outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button type="submit" disabled={sending} className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center press disabled:opacity-50">
                <SendIcon className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[13.5px] text-[--text-secondary]">
            Select a conversation or start a new one
          </div>
        )}
      </div>

      {showNew && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={() => setShowNew(false)}>
          <form onSubmit={startThread} className="bg-white rounded-3xl p-7 w-full max-w-sm anim-fade-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[18px] font-semibold mb-4" style={{ fontFamily: 'var(--font-serif)' }}>
              New conversation
            </h3>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contact name"
              className="w-full px-4 py-3 rounded-2xl bg-[--bg-card-2] text-[14px] outline-none focus:ring-2 focus:ring-primary/20 mb-4"
            />
            <button type="submit" className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold press">
              Start conversation
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
