import { useEffect, useState } from 'react';
import { api, type UserSettings } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${checked ? 'bg-primary' : 'bg-[--border]'}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  );
}

export default function SettingsPage() {
  const { logout } = useAuth();
  const [settings, setSettings] = useState<UserSettings | null>(null);

  useEffect(() => {
    api.get<{ settings: UserSettings }>('/settings').then((d) => setSettings(d.settings));
  }, []);

  const update = async (patch: Partial<UserSettings>) => {
    setSettings((s) => (s ? { ...s, ...patch } : s));
    const { settings: updated } = await api.patch<{ settings: UserSettings }>('/settings', patch);
    setSettings(updated);
  };

  if (!settings) return <p className="text-[13px] text-[--text-secondary]">Loading…</p>;

  return (
    <div className="max-w-md space-y-6 anim-fade-up">
      <h1 className="text-[22px] font-semibold" style={{ fontFamily: 'var(--font-serif)' }}>
        Settings
      </h1>

      <div className="bg-white rounded-3xl border border-[--border] divide-y divide-[--border]">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <p className="text-[13.5px] font-medium">Dark mode</p>
            <p className="text-[11.5px] text-[--text-hint]">Switch between light and dark theme</p>
          </div>
          <Toggle checked={settings.theme === 'dark'} onChange={(v) => update({ theme: v ? 'dark' : 'light' })} />
        </div>
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <p className="text-[13.5px] font-medium">Biometric login</p>
            <p className="text-[11.5px] text-[--text-hint]">Use Face ID / fingerprint to sign in</p>
          </div>
          <Toggle checked={settings.biometric} onChange={(v) => update({ biometric: v })} />
        </div>
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <p className="text-[13.5px] font-medium">Notifications</p>
            <p className="text-[11.5px] text-[--text-hint]">Push alerts for transactions and offers</p>
          </div>
          <Toggle checked={settings.notifications} onChange={(v) => update({ notifications: v })} />
        </div>
        <div className="flex items-center justify-between px-6 py-4">
          <p className="text-[13.5px] font-medium">Language</p>
          <select
            value={settings.language}
            onChange={(e) => update({ language: e.target.value })}
            className="px-3 py-1.5 rounded-lg bg-[--bg-card-2] text-[13px] font-medium outline-none"
          >
            <option value="en">English</option>
            <option value="de">Deutsch</option>
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </div>
        <div className="flex items-center justify-between px-6 py-4">
          <p className="text-[13.5px] font-medium">Display currency</p>
          <select
            value={settings.currency}
            onChange={(e) => update({ currency: e.target.value })}
            className="px-3 py-1.5 rounded-lg bg-[--bg-card-2] text-[13px] font-medium outline-none"
          >
            <option value="EUR">EUR €</option>
            <option value="GBP">GBP £</option>
            <option value="CHF">CHF ₣</option>
            <option value="USD">USD $</option>
          </select>
        </div>
      </div>

      <button onClick={logout} className="w-full py-3.5 rounded-2xl bg-[--error-bg] text-[--error] font-semibold text-[14px] press">
        Log out
      </button>
    </div>
  );
}
