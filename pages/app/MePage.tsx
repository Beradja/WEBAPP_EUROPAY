import { useNavigate } from 'react-router-dom';
import { Shield, Bell, Globe, HelpCircle, ChevronRight, Star, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function MePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const items = [
    { icon: Shield, label: 'Security & PIN', desc: 'Password, biometric login', to: '/app/settings' },
    { icon: Bell, label: 'Notifications', desc: 'Manage alerts and emails', to: '/app/notifications' },
    { icon: Globe, label: 'Language & currency', desc: `${user?.settings?.language?.toUpperCase() || 'EN'} · ${user?.settings?.currency || 'EUR'}`, to: '/app/settings' },
    { icon: Users, label: 'Invite friends', desc: 'Share your referral code', to: '/app/referral' },
    { icon: HelpCircle, label: 'Help & support', desc: 'Get in touch with our team', to: '/app/settings' },
  ];

  return (
    <div className="max-w-2xl space-y-6 anim-fade-up">
      <div className="bg-white rounded-3xl border border-[--border] p-7 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full gradient-hero flex items-center justify-center text-white text-[20px] font-bold shrink-0">
          {user?.avatar}
        </div>
        <div>
          <h1 className="text-[19px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
            {user?.name}
          </h1>
          <p className="text-[13px] text-[--text-secondary]">{user?.email}</p>
          <p className="text-[13px] text-[--text-secondary]">{user?.phone}</p>
        </div>
      </div>

      <button
        onClick={() => navigate('/app/rewards')}
        className="w-full text-left bg-white rounded-3xl gradient-hero p-6 text-white flex items-center justify-between press"
      >
        <div>
          <p className="text-[13px] text-white/70 mb-1 flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5" /> Membership tier
          </p>
          <p className="text-[18px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
            {user?.level}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[13px] text-white/70 mb-1">Points</p>
          <p className="text-[18px] font-semibold">{user?.points}</p>
        </div>
      </button>

      <div className="bg-white rounded-3xl border border-[--border] overflow-hidden">
        {items.map(({ icon: Icon, label, desc, to }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            className="w-full flex items-center gap-4 px-6 py-4 border-b border-[--border] last:border-0 hover:bg-[--bg-card-2] transition-colors text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-[--bg-card-2] flex items-center justify-center">
              <Icon className="w-[18px] h-[18px] text-[--text-secondary]" />
            </div>
            <div className="flex-1">
              <p className="text-[13.5px] font-medium">{label}</p>
              <p className="text-[12px] text-[--text-hint]">{desc}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[--text-hint]" />
          </button>
        ))}
      </div>
    </div>
  );
}
