import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setError('Missing sign-in token. Please try logging in again.');
      return;
    }
    localStorage.setItem('europay_token', token);
    refreshUser().then(() => {
      if (localStorage.getItem('europay_token')) {
        navigate('/app/home', { replace: true });
      } else {
        setError('That sign-in link is invalid or has expired.');
      }
    });
  }, [params]);

  return (
    <div className="min-h-screen gradient-dark flex flex-col items-center justify-center px-6 text-center">
      {error ? (
        <>
          <p className="text-white text-[15px] font-medium mb-4">{error}</p>
          <button onClick={() => navigate('/login')} className="px-5 py-2.5 rounded-2xl bg-white text-[--ink] font-semibold text-[13.5px]">
            Go to login
          </button>
        </>
      ) : (
        <>
          <span className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full anim-spin mb-4" />
          <p className="text-white/70 text-[14px]">Signing you in…</p>
        </>
      )}
    </div>
  );
}
