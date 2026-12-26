import React, { useState } from 'react';
import { Store, ShieldCheck, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from './Modal';
import { LiquidButton } from './UI';
import { JORDAN_CITIES, t } from '../utils/helpers';

export const AuthModal: React.FC = () => {
  const {
    lang,
    authModalOpen,
    authModalMode,
    closeAuthModal,
    loginWithGoogle,
    user,
    categories,
    createSellerStore,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'seller'>(authModalMode);
  const [submitting, setSubmitting] = useState(false);

  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [categoryId, setCategoryId] = useState('fashion');
  const [city, setCity] = useState('عمّان');
  const [phone, setPhone] = useState('');
  const [descAr, setDescAr] = useState('');
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    setTab(authModalMode);
    setFormError('');
  }, [authModalMode, authModalOpen]);

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    const ok = await loginWithGoogle();
    setSubmitting(false);
    if (ok && tab === 'login') {
      closeAuthModal();
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!user) {
      await handleGoogleLogin();
      return;
    }
    if (nameAr.trim().length < 2) {
      setFormError(t(lang, 'يرجى إدخال اسم المتجر بالعربية', 'Please enter a store name'));
      return;
    }
    if (phone.trim().length < 7) {
      setFormError(t(lang, 'يرجى إدخال رقم هاتف صحيح للتواصل', 'Please enter a valid phone number'));
      return;
    }
    setSubmitting(true);
    const created = await createSellerStore({
      nameAr,
      nameEn: nameEn || nameAr,
      categoryId,
      city,
      phone,
      whatsapp: phone,
      descAr: descAr || t(lang, 'متجر محلي على منصة محلّك', 'Local store on MAHLAK'),
      descEn: descAr || 'Local store on MAHLAK',
    });
    setSubmitting(false);
    if (created) {
      closeAuthModal();
      navigate('/seller/dashboard');
    }
  };

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuthModal}
      title={tab === 'seller' ? t(lang, 'افتح متجرك مجاناً', 'Open Your Free Store') : t(lang, 'مرحباً بك في محلّك', 'Welcome to MAHLAK')}
      maxWidth="max-w-lg"
    >
      {/* Segmented switcher */}
      <div className="flex gap-1 p-1 rounded-2xl bg-[#F0ECE1] mb-5">
        <button
          type="button"
          onClick={() => setTab('login')}
          className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
            tab === 'login' ? 'bg-white text-[#0F4C3A] shadow-sm' : 'text-[#5B645F]'
          }`}
        >
          {t(lang, 'تسجيل الدخول', 'Sign In')}
        </button>
        <button
          type="button"
          onClick={() => setTab('seller')}
          className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
            tab === 'seller' ? 'bg-white text-[#0F4C3A] shadow-sm' : 'text-[#5B645F]'
          }`}
        >
          {t(lang, 'ابدأ البيع مجاناً', 'Become a Seller')}
        </button>
      </div>

      {tab === 'login' ? (
        <div className="space-y-4">
          <p className="text-sm text-[#5B645F] leading-relaxed">
            {t(
              lang,
              'سجّل الدخول بحساب Google لحفظ طلباتك، المفضلة، ومراسلة البائعين بأمان. يمكنك أيضاً تصفح السوق وتجربة السلة دون حساب.',
              'Sign in with Google to save your orders, favorites, and message sellers securely. You can also explore the market and test the cart without an account.'
            )}
          </p>

          <LiquidButton
            variant="primary"
            size="lg"
            className="w-full"
            onClick={handleGoogleLogin}
            disabled={submitting}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {submitting
                ? t(lang, 'جاري تسجيل الدخول...', 'Signing in...')
                : t(lang, 'المتابعة باستخدام Google', 'Continue with Google')}
            </span>
          </LiquidButton>

          <div className="rounded-2xl bg-[#F0ECE1]/70 p-3.5 text-xs text-[#5B645F] flex gap-2.5 items-start leading-relaxed">
            <Info className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
            <span>
              {t(
                lang,
                'التسجيل بالبريد الإلكتروني وكلمة المرور يتطلب تفعيل موفر Email/Password من لوحة تحكم Firebase Console. تسجيل الدخول عبر Google مفعّل وجاهز الآن.',
                'Email/password authentication requires enabling the Email/Password provider in Firebase Console. Google Sign-In is configured and ready now.'
              )}
            </span>
          </div>

          <div className="pt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#5B645F]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C3A]" />
              {t(lang, 'مجاني 100%', '100% Free')}
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C3A]" />
              {t(lang, 'بدون بطاقة ائتمان', 'No credit card')}
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C3A]" />
              {t(lang, 'خصوصية محمية', 'Protected privacy')}
            </span>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateStore} className="space-y-4">
          {!user && (
            <div className="rounded-2xl bg-[#EAF2EF] p-3.5 flex items-center justify-between gap-3">
              <p className="text-xs text-[#0F4C3A] leading-relaxed">
                {t(lang, 'خطوة 1: سجّل دخولك عبر Google لربط متجرك بحسابك بأمان.', 'Step 1: Sign in with Google to link your free store.')}
              </p>
              <LiquidButton variant="primary" size="sm" onClick={handleGoogleLogin} disabled={submitting}>
                {t(lang, 'دخول Google', 'Sign in')}
              </LiquidButton>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1E1C] mb-1">
                {t(lang, 'اسم المتجر (بالعربية) *', 'Store Name (Arabic) *')}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder={t(lang, 'مثال: دار القهوة', 'e.g. Dar Al-Qahwa')}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1E1C] mb-1">
                {t(lang, 'اسم المتجر (بالإنجليزية)', 'Store Name (English)')}
              </label>
              <input
                type="text"
                maxLength={120}
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Coffee House"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1E1C] mb-1">
                {t(lang, 'تصنيف المتجر', 'Category')}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {lang === 'ar' ? cat.nameAr : cat.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1E1C] mb-1">
                {t(lang, 'المدينة', 'City')}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              >
                {JORDAN_CITIES.map((c) => (
                  <option key={c.en} value={lang === 'ar' ? c.ar : c.en}>
                    {lang === 'ar' ? c.ar : c.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1E1C] mb-1">
              {t(lang, 'رقم الهاتف / واتساب للتواصل *', 'Phone / WhatsApp Number *')}
            </label>
            <input
              type="tel"
              required
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+962 79 000 0000"
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1E1C] mb-1">
              {t(lang, 'وصف مختصر للمتجر', 'Short Store Description')}
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              placeholder={t(lang, 'عرّف العملاء بمنتجاتك وما يميز متجرك...', 'Tell shoppers about your store and products...')}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm resize-none"
            />
          </div>

          {formError && <p className="text-xs text-[#9B2C2C] font-medium">{formError}</p>}

          <LiquidButton type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            <Store className="w-4 h-4" />
            <span>
              {submitting
                ? t(lang, 'جاري الإنشاء...', 'Creating...')
                : t(lang, 'إنشاء المتجر مجاناً الآن', 'Create Free Store Now')}
            </span>
          </LiquidButton>

          <p className="text-center text-xs text-[#5B645F]">
            {t(lang, 'بدون أي رسوم اشتراك أو عمولات إلزامية — كافة المزايا مجانية.', 'Zero subscription fees or mandatory commissions — all core features are free.')}
          </p>
        </form>
      )}
    </Modal>
  );
};
