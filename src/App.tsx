import React from 'react';
import { WifiOff, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { HomePage } from './pages/HomePage';
import {
  AboutPage, CategoriesPage, OffersPage, SearchPage, StoresDirectoryPage,
} from './pages/BrowsePages';
import { StorePage } from './pages/StorePage';
import { ProductPage } from './pages/ProductPage';
import { CartPage, CheckoutPage } from './pages/CartCheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { SellerDashboard } from './pages/SellerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { t } from './utils/helpers';

const ToastRack: React.FC = () => {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 end-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="modal-enter pointer-events-auto glass-panel-strong rounded-2xl px-4 py-3 text-xs font-medium text-[#1A1E1C] flex items-center gap-2.5 shadow-xl"
        >
          {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-[#0F4C3A] shrink-0" />}
          {toast.tone === 'info' && <Info className="w-4 h-4 text-[#1E4D5C] shrink-0" />}
          {toast.tone === 'error' && <AlertTriangle className="w-4 h-4 text-[#9B2C2C] shrink-0" />}
          <span>{toast.text}</span>
        </div>
      ))}
    </div>
  );
};

const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useApp();
  if (isOnline) return null;

  return (
    <div className="fixed top-20 inset-x-4 z-50 max-w-md mx-auto glass-panel-strong rounded-2xl px-4 py-2.5 text-xs font-semibold text-[#8B6F3E] flex items-center justify-center gap-2 shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{t(lang, 'أنت غير متصل بالإنترنت — يتم عرض المحتوى المخزّن.', 'Offline mode — showing cached content.')}</span>
    </div>
  );
};

const AppShell: React.FC = () => {
  const { route } = useApp();

  const renderPage = () => {
    const clean = route.replace(/\/+$/, '') || '/';

    if (clean === '/') return <HomePage />;
    if (clean === '/stores') return <StoresDirectoryPage />;
    if (clean === '/categories') return <CategoriesPage />;
    if (clean.startsWith('/categories/')) {
      return <CategoriesPage activeSlug={decodeURIComponent(clean.slice('/categories/'.length))} />;
    }
    if (clean === '/offers') return <OffersPage />;
    if (clean === '/search') return <SearchPage />;
    if (clean === '/about') return <AboutPage />;
    if (clean.startsWith('/store/')) {
      return <StorePage slug={decodeURIComponent(clean.slice('/store/'.length))} />;
    }
    if (clean.startsWith('/product/')) {
      return <ProductPage productId={decodeURIComponent(clean.slice('/product/'.length))} />;
    }
    if (clean === '/cart') return <CartPage />;
    if (clean === '/checkout') return <CheckoutPage />;
    if (clean === '/account') return <AccountPage />;
    if (clean === '/seller/dashboard') return <SellerDashboard />;
    if (clean === '/admin/dashboard') return <AdminDashboard />;
    if (clean === '/messages') return <MessagesPage />;
    if (clean === '/notifications') return <NotificationsPage />;

    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <AuthModal />
      <ToastRack />
      <OfflineBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
