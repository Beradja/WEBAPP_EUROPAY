import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppShell from './components/AppShell';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import HomePage from './pages/app/HomePage';
import WalletPage from './pages/app/WalletPage';
import SendPage from './pages/app/SendPage';
import CardsPage from './pages/app/CardsPage';
import ChatPage from './pages/app/ChatPage';
import MePage from './pages/app/MePage';
import SavePage from './pages/app/SavePage';
import LinkedAccountsPage from './pages/app/LinkedAccountsPage';
import MerchantPage from './pages/app/MerchantPage';
import ActivityPage from './pages/app/ActivityPage';
import OffersPage from './pages/app/OffersPage';
import AllServicesPage from './pages/app/AllServicesPage';
import SettingsPage from './pages/app/SettingsPage';
import PayLaterPage from './pages/app/PayLaterPage';
import P2PPage from './pages/app/P2PPage';
import InsurancePage from './pages/app/InsurancePage';
import RedPacketPage from './pages/app/RedPacketPage';
import RewardsPage from './pages/app/RewardsPage';
import ReferralPage from './pages/app/ReferralPage';
import CreditScorePage from './pages/app/CreditScorePage';
import NotificationsPage from './pages/app/NotificationsPage';
import LifestyleServicePage from './pages/app/LifestyleServicePage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="home" replace />} />
            <Route path="home" element={<HomePage />} />
            <Route path="wallet" element={<WalletPage />} />
            <Route path="send" element={<SendPage />} />
            <Route path="cards" element={<CardsPage />} />
            <Route path="save" element={<SavePage />} />
            <Route path="linked-accounts" element={<LinkedAccountsPage />} />
            <Route path="merchant" element={<MerchantPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="offers" element={<OffersPage />} />
            <Route path="services" element={<AllServicesPage />} />
            <Route path="services/:category" element={<LifestyleServicePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="paylater" element={<PayLaterPage />} />
            <Route path="p2p" element={<P2PPage />} />
            <Route path="insurance" element={<InsurancePage />} />
            <Route path="redpacket" element={<RedPacketPage />} />
            <Route path="rewards" element={<RewardsPage />} />
            <Route path="referral" element={<ReferralPage />} />
            <Route path="creditscore" element={<CreditScorePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="me" element={<MePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
