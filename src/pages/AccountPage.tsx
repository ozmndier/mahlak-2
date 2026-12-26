import React, { useEffect, useState } from 'react';
import {
  User, Package, Heart, Settings, LogOut, Store as StoreIcon,
  MessageSquare, Star, ShieldCheck, Globe, Bell,
} from 'lucide-react';
import {
  collection, doc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { useApp } from '../context/AppContext';
import { Order, OrderStatus } from '../types';
import { ProductCard, StoreCard } from '../components/MarketplaceCards';
import { EmptyState, LiquidButton } from '../components/UI';
import { Modal } from '../components/Modal';
import {
  JORDAN_CITIES, ORDER_STATUS_LABELS, formatDate, formatPriceJOD, t,
} from '../utils/helpers';

const STATUS_STEPS: OrderStatus[] = ['new', 'confirmed', 'preparing', 'shipped', 'completed'];

export const AccountPage: React.FC = () => {
  const {
    lang,
    setLang,
    user,
    profile,
    isSeller,
    isAdmin,
    navigate,
    openAuthModal,
    logout,
    refreshProfile,
    favoriteProductIds,
    favoriteStoreIds,
    products,
    stores,
    guestDemoOrders,
    notify,
    reloadCatalog,
  } = useApp();

  const [tab, setTab] = useState<'orders' | 'favorites' | 'profile' | 'settings'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || 'عمّان');
  const [address, setAddress] = useState(profile?.address || '');
  const [notifEnabled, setNotifEnabled] = useState(profile?.notificationsEnabled ?? true);
  const [saving, setSaving] = useState(false);

  const [reviewOrder, setReviewOrder] = useState<{ order: Order; productId: string; name: string } | null>(null);
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setCity(profile.city || 'عمّان');
      setAddress(profile.address || '');
      setNotifEnabled(profile.notificationsEnabled ?? true);
    }
  }, [profile]);

  useEffect(() => {
    if (!user?.uid) {
      setOrders(guestDemoOrders);
      return;
    }
    setLoadingOrders(true);
    const q = query(collection(db, 'orders'), where('customerId', '==', user.uid), limit(50));
    getDocs(q)
      .then((snap) => {
        const fetched = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
        fetched.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setOrders(fetched);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [user?.uid, guestDemoOrders]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        displayName: displayName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 40),
        city: city.trim().slice(0, 80),
        address: address.trim().slice(0, 300),
        notificationsEnabled: notifEnabled,
        language: lang,
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      notify(t(lang, 'تم حفظ التغييرات بنجاح', 'Profile updated'), 'success');
    } catch {
      notify(t(lang, 'تعذر حفظ التغييرات', 'Could not update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifiedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !reviewOrder) return;
    try {
      const id = `rev_${auth.currentUser.uid}_${reviewOrder.order.id}_${reviewOrder.productId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      await setDoc(doc(db, 'reviews', id), {
        id,
        targetType: 'product',
        targetId: reviewOrder.productId,
        storeId: reviewOrder.order.storeId,
        authorId: auth.currentUser.uid,
        authorName: (profile?.displayName || auth.currentUser.displayName || 'Customer').slice(0, 120),
        orderId: reviewOrder.order.id,
        rating: revRating,
        comment: revComment.trim().slice(0, 1000),
        verifiedPurchase: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReviewOrder(null);
      setRevComment('');
      await reloadCatalog();
      notify(t(lang, 'تم نشر تقييمك الموثق بنجاح', 'Verified review published'), 'success');
    } catch {
      notify(t(lang, 'تعذر إرسال التقييم أو تم تقييم الطلب مسبقاً', 'Could not submit review'), 'error');
    }
  };

  const favProducts = products.filter((p) => favoriteProductIds.includes(p.id));
  const favStores = stores.filter((s) => favoriteStoreIds.includes(s.id));

  if (!user && guestDemoOrders.length === 0) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<User className="w-7 h-7" />}
          title={t(lang, 'حسابي في محلّك', 'Your MAHLAK Account')}
          description={t(
            lang,
            'سجّل الدخول بحساب Google لإدارة طلباتك، متابعة الشحنات، حفظ المفضلة، ومراسلة البائعين.',
            'Sign in with Google to track orders, save favorites, manage your profile, and message sellers.'
          )}
          action={
            <LiquidButton variant="primary" size="lg" onClick={() => openAuthModal('login')}>
              {t(lang, 'تسجيل الدخول عبر Google', 'Sign in with Google')}
            </LiquidButton>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 page-enter space-y-6">
      {/* Header Card */}
      <div className="glass-panel-strong rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EAF2EF] text-[#0F4C3A] flex items-center justify-center font-bold text-xl shrink-0">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover rounded-2xl" />
            ) : (
              (profile?.displayName || 'M')[0]
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1A1E1C]">
              {user ? (profile?.displayName || user.displayName) : t(lang, 'زائر (وضع التجربة)', 'Guest (Demo Preview)')}
            </h1>
            <p className="text-xs text-[#5B645F]">
              {user ? user.email : t(lang, 'طلباتك التجريبية محفوظة محلياً', 'Your demo orders are stored locally')}
              {isAdmin && ` · ${t(lang, 'مدير المنصة', 'Admin')}`}
              {!isAdmin && isSeller && ` · ${t(lang, 'بائع', 'Seller')}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {user && isSeller && (
            <LiquidButton variant="primary" size="sm" onClick={() => navigate('/seller/dashboard')}>
              <StoreIcon className="w-4 h-4" />
              <span>{t(lang, 'لوحة البائع', 'Seller Dashboard')}</span>
            </LiquidButton>
          )}
          {user && !isSeller && (
            <LiquidButton variant="secondary" size="sm" onClick={() => openAuthModal('seller')}>
              <StoreIcon className="w-4 h-4" />
              <span>{t(lang, 'افتح متجرك مجاناً', 'Open Free Store')}</span>
            </LiquidButton>
          )}
          {user && isAdmin && (
            <LiquidButton variant="glass" size="sm" onClick={() => navigate('/admin/dashboard')}>
              <ShieldCheck className="w-4 h-4 text-[#8B6F3E]" />
              <span>{t(lang, 'لوحة الإدارة', 'Admin')}</span>
            </LiquidButton>
          )}
          {user && (
            <LiquidButton variant="ghost" size="sm" onClick={logout}>
              <LogOut className="w-4 h-4" />
              <span>{t(lang, 'خروج', 'Sign out')}</span>
            </LiquidButton>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'orders' as const, label: t(lang, 'طلباتي', 'Orders'), icon: Package },
          { id: 'favorites' as const, label: t(lang, 'المفضلة', 'Favorites'), icon: Heart },
          ...(user
            ? [
                { id: 'profile' as const, label: t(lang, 'المعلومات الشخصية', 'Profile'), icon: User },
                { id: 'settings' as const, label: t(lang, 'الإعدادات', 'Settings'), icon: Settings },
              ]
            : []),
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active ? 'bg-[#0F4C3A] text-white' : 'glass-panel text-[#5B645F] hover:text-[#1A1E1C]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        {user && (
          <button
            type="button"
            onClick={() => navigate('/messages')}
            className="px-4 py-2.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer glass-panel text-[#5B645F] hover:text-[#1A1E1C]"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{t(lang, 'المحادثات', 'Messages')}</span>
          </button>
        )}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="glass-panel rounded-3xl p-8 text-center text-sm text-[#5B645F]">
              {t(lang, 'جاري تحميل الطلبات...', 'Loading orders...')}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package className="w-7 h-7" />}
              title={t(lang, 'لا توجد طلبات بعد', 'No orders yet')}
              description={t(lang, 'عند إتمام أول عملية طلب ستظهر تفاصيلها وحالة تجهيزها هنا.', 'Once you place an order, its status and delivery steps appear here.')}
              action={<LiquidButton variant="primary" onClick={() => navigate('/stores')}>{t(lang, 'تصفح المتاجر', 'Browse Stores')}</LiquidButton>}
            />
          ) : (
            orders.map((ord) => {
              const stepIdx = STATUS_STEPS.indexOf(ord.status);
              const label = ORDER_STATUS_LABELS[ord.status];
              return (
                <div key={ord.id} className="glass-panel rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0F4C3A]/10">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#0F4C3A]">{ord.orderNumber}</span>
                      <span className="text-xs text-[#5B645F] ms-2">
                        {ord.storeName} · {formatDate(ord.createdAt, lang)}
                        {ord.isDemo && ` · ${t(lang, 'تجريبي', 'Demo')}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-semibold ${label.color}`}>{lang === 'ar' ? label.ar : label.en}</span>
                      <span className="text-sm font-bold text-[#1A1E1C] tabular-nums">
                        {formatPriceJOD(ord.totalPrice, lang)}
                      </span>
                    </div>
                  </div>

                  {/* Progress Tracker */}
                  {ord.status !== 'cancelled' && (
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
                      {STATUS_STEPS.map((st, idx) => {
                        const done = idx <= stepIdx;
                        return (
                          <div key={st} className="flex-1 min-w-[72px]">
                            <div className={`h-1.5 rounded-full mb-1.5 ${done ? 'bg-[#0F4C3A]' : 'bg-[#E5E0D5]'}`} />
                            <span className={`text-[11px] font-medium block ${done ? 'text-[#0F4C3A]' : 'text-[#5B645F]'}`}>
                              {lang === 'ar' ? ORDER_STATUS_LABELS[st].ar : ORDER_STATUS_LABELS[st].en}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="divide-y divide-[#0F4C3A]/6">
                    {ord.items.map((item, i) => (
                      <div key={i} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="text-[#1A1E1C] font-medium">
                          {item.quantity}× {lang === 'ar' ? item.nameAr : item.nameEn}
                          {item.variantLabel ? ` (${item.variantLabel})` : ''}
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="tabular-nums text-[#5B645F]">{formatPriceJOD(item.unitPrice * item.quantity, lang)}</span>
                          {user && ord.status === 'completed' && !ord.isDemo && (
                            <button
                              type="button"
                              onClick={() => setReviewOrder({ order: ord, productId: item.productId, name: lang === 'ar' ? item.nameAr : item.nameEn })}
                              className="text-[#0F4C3A] font-semibold hover:underline cursor-pointer"
                            >
                              {t(lang, 'تقييم', 'Review')}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Favorites Tab */}
      {tab === 'favorites' && (
        <div className="space-y-8">
          <div>
            <h2 className="text-lg font-semibold text-[#1A1E1C] mb-4">
              {t(lang, 'المنتجات المفضلة', 'Favorite Products')} ({favProducts.length})
            </h2>
            {favProducts.length === 0 ? (
              <p className="text-sm text-[#5B645F] glass-panel rounded-2xl p-6">
                {t(lang, 'لم تقم بحفظ منتجات في المفضلة بعد.', 'No favorite products saved yet.')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {favProducts.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#1A1E1C] mb-4">
              {t(lang, 'المتاجر المفضلة', 'Favorite Stores')} ({favStores.length})
            </h2>
            {favStores.length === 0 ? (
              <p className="text-sm text-[#5B645F] glass-panel rounded-2xl p-6">
                {t(lang, 'لم تقم بحفظ متاجر في المفضلة بعد.', 'No favorite stores saved yet.')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {favStores.map((s) => <StoreCard key={s.id} store={s} />)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && user && (
        <form onSubmit={handleSaveProfile} className="glass-panel rounded-3xl p-6 sm:p-8 max-w-2xl space-y-4">
          <h2 className="text-lg font-semibold text-[#1A1E1C]">{t(lang, 'تعديل البيانات الشخصية', 'Edit Personal Information')}</h2>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'الاسم الكامل', 'Full Name')}</label>
            <input
              type="text"
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'رقم الهاتف', 'Phone')}</label>
              <input
                type="tel"
                dir="ltr"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'المدينة', 'City')}</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm">
                {JORDAN_CITIES.map((c) => (
                  <option key={c.en} value={lang === 'ar' ? c.ar : c.en}>{lang === 'ar' ? c.ar : c.en}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'عنوان التوصيل الافتراضي', 'Default Delivery Address')}</label>
            <input
              type="text"
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <LiquidButton type="submit" variant="primary" disabled={saving}>
            {saving ? t(lang, 'جاري الحفظ...', 'Saving...') : t(lang, 'حفظ التغييرات', 'Save Changes')}
          </LiquidButton>
        </form>
      )}

      {/* Settings Tab */}
      {tab === 'settings' && user && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-2xl space-y-5">
          <h2 className="text-lg font-semibold text-[#1A1E1C]">{t(lang, 'إعدادات اللغة والإشعارات', 'Language & Notification Settings')}</h2>
          <div className="flex items-center justify-between py-3 border-b border-[#0F4C3A]/10">
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <Globe className="w-4 h-4 text-[#0F4C3A]" />
              {t(lang, 'لغة الواجهة', 'Interface Language')}
            </span>
            <div className="flex gap-1 p-1 rounded-xl bg-[#F0ECE1]">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${lang === 'ar' ? 'bg-white text-[#0F4C3A] shadow-sm' : 'text-[#5B645F]'}`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${lang === 'en' ? 'bg-white text-[#0F4C3A] shadow-sm' : 'text-[#5B645F]'}`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-[#0F4C3A]/10">
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <Bell className="w-4 h-4 text-[#0F4C3A]" />
              {t(lang, 'إشعارات الطلبات والرسائل', 'Order & Message Notifications')}
            </span>
            <input
              type="checkbox"
              checked={notifEnabled}
              onChange={(e) => setNotifEnabled(e.target.checked)}
              className="w-5 h-5 accent-[#0F4C3A] cursor-pointer"
            />
          </div>

          <p className="text-xs text-[#5B645F] leading-relaxed">
            {t(
              lang,
              'يتم تأمين حسابك عبر مصادقة Google الرسمية دون حفظ كلمات مرور على المنصة.',
              'Your account security is managed directly through Google Authentication—no passwords are stored on MAHLAK.'
            )}
          </p>
        </div>
      )}

      <Modal open={!!reviewOrder} onClose={() => setReviewOrder(null)} title={t(lang, 'تقييم منتج مشترى', 'Review Purchased Product')}>
        <form onSubmit={handleVerifiedReview} className="space-y-4">
          <p className="text-sm font-medium text-[#1A1E1C]">{reviewOrder?.name}</p>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} type="button" onClick={() => setRevRating(s)} className="cursor-pointer p-1">
                <Star className={`w-6 h-6 ${s <= revRating ? 'fill-[#B59454] text-[#B59454]' : 'text-[#D5D1C7]'}`} />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            required
            maxLength={1000}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder={t(lang, 'اكتب تقييمك بصراحة...', 'Share your review...')}
            className="w-full glass-input rounded-xl p-3 text-sm"
          />
          <LiquidButton type="submit" variant="primary" className="w-full">
            {t(lang, 'نشر التقييم الموثق', 'Publish Verified Review')}
          </LiquidButton>
        </form>
      </Modal>
    </div>
  );
};
