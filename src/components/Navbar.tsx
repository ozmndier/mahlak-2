import React, { useState } from 'react';
import {
  Search, ShoppingBag, Globe, User, Store, Home, Compass,
  LayoutDashboard, ShieldCheck, Bell, MessageSquare, Menu, X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MahlakLogo } from './UI';
import { t } from '../utils/helpers';

export const Navbar: React.FC = () => {
  const {
    lang,
    toggleLang,
    route,
    navigate,
    user,
    isAdmin,
    isSeller,
    cartCount,
    unreadNotifications,
    openAuthModal,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { path: '/', label: t(lang, 'الرئيسية', 'Home') },
    { path: '/stores', label: t(lang, 'المتاجر', 'Stores') },
    { path: '/categories', label: t(lang, 'التصنيفات', 'Categories') },
    { path: '/offers', label: t(lang, 'العروض', 'Offers') },
    { path: '/about', label: t(lang, 'عن محلّك', 'About') },
  ];

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className="sticky top-0 z-40 px-3 sm:px-5 pt-3">
        <div className="max-w-[1280px] mx-auto glass-nav rounded-2xl px-4 sm:px-5 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="cursor-pointer whitespace-nowrap shrink-0 flex items-center"
            aria-label={t(lang, 'الصفحة الرئيسية لمحلّك', 'MAHLAK Home')}
          >
            <MahlakLogo lang={lang} />
          </button>

          {/* Zone 2: Clean typographic navigation links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5B645F]">
            {navLinks.map((item) => {
              const active =
                item.path === '/'
                  ? route === '/'
                  : route === item.path || route.startsWith(`${item.path}/`);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'text-[#0F4C3A] font-semibold' : 'hover:text-[#1A1E1C]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#0F4C3A]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact action utilities */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('/search')}
              aria-label={t(lang, 'بحث', 'Search')}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label={t(lang, 'تغيير اللغة إلى الإنجليزية', 'Switch to Arabic')}
            >
              <Globe className="w-4 h-4 text-[#0F4C3A]" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {user && (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('/notifications')}
                  aria-label={t(lang, 'الإشعارات', 'Notifications')}
                  className="hidden sm:flex relative w-9 h-9 rounded-xl items-center justify-center text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1 end-1 min-w-[16px] h-4 px-1 rounded-full bg-[#0F4C3A] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/messages')}
                  aria-label={t(lang, 'الرسائل', 'Messages')}
                  className="hidden sm:flex w-9 h-9 rounded-xl items-center justify-center text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-[18px] h-[18px]" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => handleNav('/cart')}
              aria-label={t(lang, 'سلة التسوق', 'Shopping Cart')}
              className="relative h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer shrink-0"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {cartCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0F4C3A] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="hidden md:flex items-center gap-1.5">
                {isSeller && (
                  <button
                    type="button"
                    onClick={() => handleNav('/seller/dashboard')}
                    className="h-9 px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-[#0F4C3A] bg-[#EAF2EF] hover:bg-[#DCE9E4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>{t(lang, 'لوحة البائع', 'Seller')}</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('/admin/dashboard')}
                    className="h-9 px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-[#8B6F3E] bg-[#F6EFE2] hover:bg-[#EDE2CE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t(lang, 'الإدارة', 'Admin')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNav('/account')}
                  className="h-9 px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <User className="w-4 h-4 text-[#0F4C3A]" />
                  <span className="max-w-[90px] truncate">{t(lang, 'حسابي', 'Account')}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="liquid-btn hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#0B3B2D] cursor-pointer whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5" />
                <span>{t(lang, 'دخول', 'Sign in')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={t(lang, 'القائمة', 'Menu')}
              className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-[#1A1E1C] hover:bg-[#0F4C3A]/8 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-w-[1280px] mx-auto mt-2 glass-panel-strong rounded-2xl p-4 modal-enter">
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    route === item.path ? 'bg-[#EAF2EF] text-[#0F4C3A]' : 'text-[#1A1E1C] hover:bg-[#0F4C3A]/6'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div className="h-px bg-[#0F4C3A]/10 my-2" />
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('/account')}
                    className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium text-[#1A1E1C] hover:bg-[#0F4C3A]/6 cursor-pointer"
                  >
                    {t(lang, 'حسابي وطلباتي', 'My Account & Orders')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('/messages')}
                    className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium text-[#1A1E1C] hover:bg-[#0F4C3A]/6 cursor-pointer"
                  >
                    {t(lang, 'الرسائل', 'Messages')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('/notifications')}
                    className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium text-[#1A1E1C] hover:bg-[#0F4C3A]/6 cursor-pointer flex items-center justify-between"
                  >
                    <span>{t(lang, 'الإشعارات', 'Notifications')}</span>
                    {unreadNotifications > 0 && (
                      <span className="text-xs font-semibold text-[#0F4C3A] tabular-nums">{unreadNotifications}</span>
                    )}
                  </button>
                  {isSeller && (
                    <button
                      type="button"
                      onClick={() => handleNav('/seller/dashboard')}
                      className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-semibold text-[#0F4C3A] bg-[#EAF2EF] cursor-pointer"
                    >
                      {t(lang, 'لوحة تحكم البائع', 'Seller Dashboard')}
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleNav('/admin/dashboard')}
                      className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-semibold text-[#8B6F3E] bg-[#F6EFE2] cursor-pointer mt-1"
                    >
                      {t(lang, 'لوحة الإدارة', 'Admin Dashboard')}
                    </button>
                  )}
                </>
              ) : (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal('login');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#0F4C3A] text-white text-sm font-semibold cursor-pointer"
                  >
                    {t(lang, 'تسجيل الدخول', 'Sign In')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal('seller');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#F0ECE1] text-[#1A1E1C] text-sm font-semibold cursor-pointer"
                  >
                    {t(lang, 'افتح متجرك', 'Open Store')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Floating Glass Bottom Navigation (compact <= 64px) */}
      <nav
        className="md:hidden fixed bottom-2 inset-x-3 z-40 glass-nav rounded-2xl h-[60px] px-2 flex items-center justify-around"
        aria-label={t(lang, 'التنقل السفلي', 'Bottom Navigation')}
      >
        {[
          { path: '/', label: t(lang, 'الرئيسية', 'Home'), icon: Home },
          { path: '/stores', label: t(lang, 'المتاجر', 'Stores'), icon: Store },
          { path: '/search', label: t(lang, 'بحث', 'Search'), icon: Compass },
          { path: '/cart', label: t(lang, 'السلة', 'Cart'), icon: ShoppingBag, badge: cartCount },
          {
            path: user ? '/account' : '__auth__',
            label: user ? t(lang, 'حسابي', 'Account') : t(lang, 'دخول', 'Sign in'),
            icon: User,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = item.path === '/' ? route === '/' : route.startsWith(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => (item.path === '__auth__' ? openAuthModal('login') : navigate(item.path))}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-11 rounded-xl transition-colors cursor-pointer ${
                active ? 'text-[#0F4C3A]' : 'text-[#5B645F]'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
              <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-0.5 end-2 min-w-[16px] h-4 px-1 rounded-full bg-[#0F4C3A] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </>
  );
};
