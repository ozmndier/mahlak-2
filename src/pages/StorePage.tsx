import React, { useMemo, useState } from 'react';
import {
  MapPin, Clock, Truck, Phone, Share2, MessageSquare, Star,
  Search, Heart, Flag, ArrowRight, ArrowLeft, ShieldAlert,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { useApp } from '../context/AppContext';
import { ProductCard } from '../components/MarketplaceCards';
import { EmptyState, GlassImage, LiquidButton } from '../components/UI';
import { Modal } from '../components/Modal';
import { buildWhatsappUrl, formatDate, safeId, t } from '../utils/helpers';

export const StorePage: React.FC<{ slug: string }> = ({ slug }) => {
  const {
    lang,
    stores,
    products,
    categories,
    reviews,
    navigate,
    openConversationWithSeller,
    favoriteStoreIds,
    toggleFavorite,
    notify,
    openAuthModal,
  } = useApp();

  const store = useMemo(
    () => stores.find((s) => s.slug === slug || s.id === slug),
    [stores, slug]
  );

  const [inStoreQuery, setInStoreQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  if (!store) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<ShieldAlert className="w-7 h-7" />}
          title={t(lang, 'المتجر غير موجود', 'Store not found')}
          description={t(lang, 'قد يكون الرابط غير صحيح أو تم إيقاف المتجر.', 'The link may be invalid or the store may be unavailable.')}
          action={
            <LiquidButton variant="primary" onClick={() => navigate('/stores')}>
              {t(lang, 'تصفح المتاجر', 'Browse Stores')}
            </LiquidButton>
          }
        />
      </div>
    );
  }

  const name = lang === 'ar' ? store.nameAr : store.nameEn;
  const desc = lang === 'ar' ? store.descAr : store.descEn;
  const hours = lang === 'ar' ? store.hoursAr : store.hoursEn;
  const delivery = lang === 'ar' ? store.deliveryAr : store.deliveryEn;
  const policy = lang === 'ar' ? store.policyAr : store.policyEn;
  const storeProducts = products.filter((p) => p.storeId === store.id && p.status === 'active');
  const storeReviews = reviews.filter((r) => r.storeId === store.id);
  const isFav = favoriteStoreIds.includes(store.id);
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const accent = store.themeAccent || '#0F4C3A';

  const usedCatIds = Array.from(new Set(storeProducts.map((p) => p.categoryId)));
  const filteredProducts = storeProducts.filter((p) => {
    if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
    const q = inStoreQuery.trim().toLowerCase();
    if (!q) return true;
    return p.nameAr.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q);
  });

  const handleShare = async () => {
    const url = `${window.location.origin}/store/${store.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: name, text: desc, url });
      } else {
        await navigator.clipboard.writeText(url);
        notify(t(lang, 'تم نسخ رابط المتجر', 'Store link copied'), 'success');
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      setReportOpen(false);
      openAuthModal('login');
      return;
    }
    if (reportReason.trim().length < 5) return;
    const reportId = safeId('rpt');
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      reporterId: auth.currentUser.uid,
      reporterName: auth.currentUser.displayName || 'User',
      targetType: 'store',
      targetId: store.id,
      reason: reportReason.trim().slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    setReportReason('');
    setReportOpen(false);
    notify(t(lang, 'تم إرسال البلاغ للإدارة للمراجعة', 'Report submitted for admin review'), 'info');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 page-enter space-y-8">
      <button
        type="button"
        onClick={() => navigate('/stores')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5B645F] hover:text-[#0F4C3A] cursor-pointer"
      >
        <BackArrow className="w-4 h-4" />
        <span>{t(lang, 'العودة للمتاجر', 'Back to Stores')}</span>
      </button>

      {/* Storefront Header Card */}
      <div className="glass-panel-strong rounded-[32px] overflow-hidden">
        <div className="relative h-56 sm:h-72 w-full bg-[#EFECE4]">
          <GlassImage
            src={store.coverUrl || store.logoUrl}
            alt={name}
            fallbackTitle={name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
          <div className="absolute bottom-5 inset-x-5 sm:inset-x-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
            <div className="flex items-end gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-white/80 bg-white shadow-lg shrink-0">
                <GlassImage
                  src={store.logoUrl || store.coverUrl}
                  alt={name}
                  fallbackTitle={name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-xs opacity-90 flex items-center gap-2 mb-1">
                  <span>{store.isOpen ? t(lang, 'مفتوح الآن', 'Open Now') : t(lang, 'مغلق حالياً', 'Closed')}</span>
                  {store.isDemo && (
                    <>
                      <span>·</span>
                      <span>{t(lang, 'متجر تجريبي', 'Demo Store')}</span>
                    </>
                  )}
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#E5C67E] text-[#E5C67E]" />
                    {store.ratingAvg.toFixed(1)} ({store.ratingCount})
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{name}</h1>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite('store', store.id)}
                className="h-10 px-3.5 rounded-xl bg-white/90 text-[#1A1E1C] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#9B2C2C] text-[#9B2C2C]' : ''}`} />
                <span>{isFav ? t(lang, 'محفوظ', 'Saved') : t(lang, 'حفظ', 'Save')}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="h-10 px-3.5 rounded-xl bg-white/90 text-[#1A1E1C] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>{t(lang, 'مشاركة', 'Share')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-sm sm:text-base text-[#1A1E1C] leading-relaxed">{desc}</p>
            <div className="flex flex-wrap gap-3">
              <LiquidButton
                variant="primary"
                style={{ backgroundColor: accent, borderColor: accent }}
                onClick={() => openConversationWithSeller(store)}
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t(lang, 'مراسلة البائع', 'Contact Seller')}</span>
              </LiquidButton>
              {store.whatsapp && (
                <a
                  href={buildWhatsappUrl(store.whatsapp, t(lang, `مرحباً ${store.nameAr}، وجدت متجركم عبر منصة محلّك.`, `Hello ${store.nameEn}, I found your store on MAHLAK.`))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm min-h-[42px] rounded-2xl bg-[#F0ECE1] text-[#1A1E1C] hover:bg-[#E7E1D2] border border-[#0F4C3A]/10 font-medium"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t(lang, 'واتساب', 'WhatsApp')}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="text-xs text-[#5B645F] hover:text-[#9B2C2C] inline-flex items-center gap-1 px-2 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{t(lang, 'إبلاغ', 'Report')}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 gap-3 text-xs text-[#5B645F] border-t lg:border-t-0 lg:border-s border-[#0F4C3A]/10 pt-5 lg:pt-0 lg:ps-6">
            {store.city && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <span>{store.city}</span>
              </div>
            )}
            {hours && (
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <span>{hours}</span>
              </div>
            )}
            {delivery && (
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <span>{delivery}</span>
              </div>
            )}
            {policy && (
              <div className="text-[12px] pt-2 border-t border-[#0F4C3A]/8 leading-relaxed">
                <strong className="text-[#1A1E1C] font-semibold">{t(lang, 'السياسة: ', 'Policy: ')}</strong>
                {policy}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Store Catalog */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#1A1E1C]">
            {t(lang, 'منتجات المتجر', 'Store Catalog')} ({filteredProducts.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5B645F] absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="search"
                value={inStoreQuery}
                onChange={(e) => setInStoreQuery(e.target.value)}
                placeholder={t(lang, 'ابحث داخل المتجر...', 'Search in store...')}
                className="glass-input rounded-xl ps-9 pe-3 py-2 text-xs w-52"
              />
            </div>
            {usedCatIds.length > 1 && (
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="glass-input rounded-xl px-3 py-2 text-xs"
              >
                <option value="all">{t(lang, 'الكل', 'All')}</option>
                {usedCatIds.map((cid) => {
                  const cat = categories.find((c) => c.id === cid);
                  return (
                    <option key={cid} value={cid}>
                      {cat ? (lang === 'ar' ? cat.nameAr : cat.nameEn) : cid}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <EmptyState
            icon={<Search className="w-6 h-6" />}
            title={t(lang, 'لا توجد منتجات مطابقة', 'No matching products')}
            description={t(lang, 'لم يعثر المتجر على منتجات تطابق بحثك الحالي.', 'No products matched your current filter inside this store.')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((p) => <ProductCard key={p.id} product={p} store={store} />)}
          </div>
        )}
      </div>

      {/* Store Reviews */}
      {storeReviews.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#1A1E1C]">
            {t(lang, 'آراء العملاء', 'Customer Reviews')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {storeReviews.map((rev) => (
              <div key={rev.id} className="glass-panel rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5B645F]">
                  <span className="font-semibold text-[#1A1E1C]">{rev.authorName || t(lang, 'متسوق', 'Shopper')}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#B59454] text-[#B59454]" />
                    {rev.rating}.0
                  </span>
                </div>
                <p className="text-sm text-[#1A1E1C] leading-relaxed">{rev.comment}</p>
                <div className="text-[11px] text-[#5B645F]">
                  {rev.verifiedPurchase && <span>{t(lang, 'عملية شراء موثقة · ', 'Verified purchase · ')}</span>}
                  <span>{formatDate(rev.createdAt, lang)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title={t(lang, 'الإبلاغ عن متجر', 'Report Store')}>
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <p className="text-sm text-[#5B645F]">
            {t(lang, 'أخبرنا سبب الإبلاغ ليقوم فريق الإدارة بمراجعته بسرية.', 'Tell us the issue so an administrator can review it confidentially.')}
          </p>
          <textarea
            rows={4}
            required
            maxLength={1000}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full glass-input rounded-xl p-3 text-sm"
            placeholder={t(lang, 'اكتب تفاصيل البلاغ...', 'Describe the issue...')}
          />
          <LiquidButton type="submit" variant="danger" className="w-full">
            {t(lang, 'إرسال البلاغ', 'Submit Report')}
          </LiquidButton>
        </form>
      </Modal>
    </div>
  );
};
