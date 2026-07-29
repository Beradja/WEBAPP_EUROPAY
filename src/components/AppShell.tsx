import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, Wallet, Send, CreditCard, PiggyBank, Grid3x3, MessageCircle, User, LogOut, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, type NotificationItem } from '../lib/api';

const NAV = [
  { to: '/app/home', label: 'Home', icon: Home },
  { to: '/app/wallet', label: 'Wallet', icon: Wallet },
  { to: '/app/send', label: 'Send', icon: Send },
  { to: '/app/cards', label: 'Cards', icon: CreditCard },
  { to: '/app/save', label: 'Save', icon: PiggyBank },
  { to: '/app/services', label: 'Services', icon: Grid3x3 },
  { to: '/app/chat', label: 'Chat', icon: MessageCircle },
  { to: '/app/me', label: 'Me', icon: User },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    api
      .get<{ notifications: NotificationItem[] }>('/notifications')
      .then((d) => setUnread(d.notifications.filter((n) => !n.read).length))
      .catch(() => {});
  }, []);

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[--bg]">
      <aside className="w-64 shrink-0 bg-white border-r border-[--border] flex flex-col p-5 sticky top-0 h-screen">
        <div className="flex items-center gap-2 px-2 mb-8 text-[20px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
          Euro<span className="text-primary">Pay</span>
        </div>
        <nav className="flex-1 space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[14px] font-medium transition-colors ${
                  isActive ? 'bg-primary-50 text-primary' : 'text-[--text-secondary] hover:bg-[--bg-card-2]'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={onLogout}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[14px] font-medium text-[--error] hover:bg-[--error-bg] press"
        >
          <LogOut className="w-[18px] h-[18px]" />
          Log out
        </button>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="h-16 flex items-center justify-between px-8 border-b border-[--border] bg-white sticky top-0 z-10">
          <div className="text-[14px] text-[--text-secondary]">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/app/notifications')}
              className="w-9 h-9 rounded-full bg-[--bg-card-2] flex items-center justify-center press relative"
            >
              <Bell className="w-[17px] h-[17px] text-[--text-secondary]" />
              {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[--error]" />}
            </button>
            <button onClick={() => navigate('/app/me')} className="w-9 h-9 rounded-full gradient-hero flex items-center justify-center text-white text-[12px] font-bold">
              {user?.avatar}
            </button>
          </div>
        </header>
        <main className="p-8 max-w-5xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
