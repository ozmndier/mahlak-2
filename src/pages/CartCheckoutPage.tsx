import React, { useMemo, useState } from 'react';
import {
  ShoppingBag, Trash2, Minus, Plus, Store as StoreIcon, CheckCircle2,
  Phone, ArrowLeft, ArrowRight, Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CartItem, Order, PaymentMethod } from '../types';
import { EmptyState, GlassImage, LiquidButton } from '../components/UI';
import { JORDAN_CITIES, buildWhatsappUrl, formatPriceJOD, t } from '../utils/helpers';

export const CartPage: React.FC = () => {
  const { lang, cart, cartSubtotal, updateCartQty, removeFromCart, navigate } = useApp();
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const grouped = useMemo(() => {
    const map = new Map<string, { storeId: string; storeName: string; items: CartItem[]; subtotal: number }>();
    cart.forEach((item) => {
      const existing = map.get(item.storeId);
      const name = lang === 'ar' ? item.storeNameAr : item.storeNameEn;
      if (existing) {
        existing.items.push(item);
        existing.subtotal += item.price * item.quantity;
      } else {
        map.set(item.storeId, { storeId: item.storeId, storeName: name, items: [item], subtotal: item.price * item.quantity });
      }
    });
    return Array.from(map.values());
  }, [cart, lang]);

  if (cart.length === 0) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<ShoppingBag className="w-7 h-7" />}
          title={t(lang, 'سلة التسوق فارغة', 'Your shopping cart is empty')}
          description={t(lang, 'استكشف المتاجر المحلية وأضف منتجاتك المفضلة للبدء.', 'Explore local storefronts and add products to begin.')}
          action={
            <LiquidButton variant="primary" onClick={() => navigate('/stores')}>
              {t(lang, 'تصفح المتاجر', 'Explore Stores')}
            </LiquidButton>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] mb-2">
        {t(lang, 'سلة التسوق', 'Shopping Cart')}
      </h1>
      <p className="text-sm text-[#5B645F] mb-8">
        {t(
          lang,
          'عند إتمام الطلب يتم فصل الطلبات تلقائياً لكل متجر لسهولة التأكيد والتوصيل.',
          'During checkout, items are separated by seller for straightforward confirmation and delivery.'
        )}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {grouped.map((group) => (
            <div key={group.storeId} className="glass-panel rounded-3xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#F0ECE1]/70 border-b border-[#0F4C3A]/10 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#1A1E1C]">
                  <StoreIcon className="w-4 h-4 text-[#0F4C3A]" />
                  {group.storeName}
                </span>
                <span className="text-xs font-semibold text-[#0F4C3A] tabular-nums">
                  {formatPriceJOD(group.subtotal, lang)}
                </span>
              </div>

              <div className="divide-y divide-[#0F4C3A]/8">
                {group.items.map((item) => (
                  <div key={item.key} className="p-4 sm:p-5 flex gap-4 items-center">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#EFECE4] shrink-0">
                      <GlassImage src={item.image} alt={lang === 'ar' ? item.nameAr : item.nameEn} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-[#1A1E1C] truncate">
                        {lang === 'ar' ? item.nameAr : item.nameEn}
                      </h3>
                      {item.variantLabel && (
                        <p className="text-xs text-[#5B645F] mt-0.5">{item.variantLabel}</p>
                      )}
                      {!item.isAvailable && (
                        <p className="text-xs text-[#9B2C2C] mt-0.5">{t(lang, 'غير متوفر حالياً', 'Unavailable')}</p>
                      )}
                      <p className="text-sm font-bold text-[#0F4C3A] mt-1.5 tabular-nums">
                        {formatPriceJOD(item.price, lang)}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
                      <div className="inline-flex items-center rounded-xl bg-[#F0ECE1] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white cursor-pointer"
                          aria-label="Decrease"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white cursor-pointer"
                          aria-label="Increase"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B645F] hover:text-[#9B2C2C] hover:bg-[#FDECEC] cursor-pointer"
                        aria-label={t(lang, 'حذف', 'Remove')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 glass-panel-strong rounded-3xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-[#1A1E1C]">{t(lang, 'ملخص الطلب', 'Order Summary')}</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#5B645F]">
              <span>{t(lang, 'عدد المتاجر', 'Stores')}</span>
              <span className="tabular-nums">{grouped.length}</span>
            </div>
            <div className="flex justify-between text-[#5B645F]">
              <span>{t(lang, 'المجموع الفرعي', 'Subtotal')}</span>
              <span className="tabular-nums font-medium text-[#1A1E1C]">{formatPriceJOD(cartSubtotal, lang)}</span>
            </div>
            <div className="flex justify-between text-[#5B645F]">
              <span>{t(lang, 'التوصيل', 'Delivery')}</span>
              <span className="text-xs">{t(lang, 'يُؤكد مع كل متجر', 'Confirmed per store')}</span>
            </div>
          </div>
          <div className="pt-4 border-t border-[#0F4C3A]/10 flex justify-between items-baseline">
            <span className="font-semibold text-[#1A1E1C]">{t(lang, 'الإجمالي التقديري', 'Estimated Total')}</span>
            <span className="text-xl font-bold text-[#0F4C3A] tabular-nums">{formatPriceJOD(cartSubtotal, lang)}</span>
          </div>
          <LiquidButton variant="primary" size="lg" className="w-full" onClick={() => navigate('/checkout')}>
            <span>{t(lang, 'متابعة لإتمام الطلب', 'Proceed to Checkout')}</span>
            <Arrow className="w-4 h-4" />
          </LiquidButton>
          <p className="text-[11px] text-[#5B645F] text-center leading-relaxed">
            {t(lang, 'لا يتم خصم أي مبلغ إلكترونياً — الدفع عند الاستلام أو بالاتفاق المباشر مع البائع.', 'No online payment is charged — pay Cash on Delivery or confirm directly with each seller.')}
          </p>
        </aside>
      </div>
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const { lang, cart, profile, user, stores, navigate, createOrderGroup, notify } = useApp();
  const [customerName, setCustomerName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || 'عمّان');
  const [address, setAddress] = useState(profile?.address || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);

  const grouped = useMemo(() => {
    const map = new Map<string, CartItem[]>();
    cart.forEach((item) => {
      const list = map.get(item.storeId) || [];
      list.push(item);
      map.set(item.storeId, list);
    });
    return Array.from(map.entries()).map(([storeId, items]) => {
      const store = stores.find((s) => s.id === storeId);
      return {
        storeId,
        store,
        items,
        totalPrice: items.reduce((s, i) => s + i.price * i.quantity, 0),
      };
    });
  }, [cart, stores]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (grouped.length === 0) return;
    if (customerName.trim().length < 2 || phone.trim().length < 7 || address.trim().length < 5) {
      notify(t(lang, 'يرجى تعبئة الاسم ورقم الهاتف والعنوان بشكل كامل', 'Please fill in your name, phone, and address'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created: Order[] = [];
      for (const g of grouped) {
        const ord = await createOrderGroup({
          storeId: g.storeId,
          sellerId: g.store?.ownerId || g.items[0].sellerId,
          storeName: lang === 'ar' ? g.items[0].storeNameAr : g.items[0].storeNameEn,
          customerName,
          phone,
          city,
          address,
          notes,
          paymentMethod,
          items: g.items.map((i) => ({
            productId: i.productId,
            nameAr: i.nameAr,
            nameEn: i.nameEn,
            image: i.image,
            variantLabel: i.variantLabel,
            quantity: i.quantity,
            unitPrice: i.price,
          })),
          totalPrice: g.totalPrice,
          isDemoStore: Boolean(g.store?.isDemo),
        });
        created.push(ord);
      }
      setCompletedOrders(created);
      notify(t(lang, 'تم تسجيل طلبك بنجاح!', 'Order placed successfully!'), 'success');
    } catch {
      notify(t(lang, 'حدث خطأ أثناء إرسال الطلب', 'Could not place order. Please try again.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrders.length > 0) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-12 page-enter space-y-6">
        <div className="glass-panel-strong rounded-[32px] p-8 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EAF2EF] text-[#0F4C3A] flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-[#1A1E1C]">
            {t(lang, 'تم استلام طلبك بنجاح', 'Your Order Has Been Placed')}
          </h1>
          <p className="text-sm text-[#5B645F] max-w-md mx-auto leading-relaxed">
            {user
              ? t(lang, 'تم حفظ كل طلب بشكل منفصل لدى المتجر المعني. لم يتم إجراء أي دفع إلكتروني — يتم التأكيد عند الاستلام أو التواصل المباشر.', 'Each order is recorded separately per store. No online payment was processed — confirmation happens on delivery or direct contact.')
              : t(lang, 'تم تسجيل هذا الطلب كطلب تجريبي محلي على جهازك لأنك غير مسجل الدخول. سجّل دخولك عبر Google لحفظ الطلبات الحقيقية.', 'Saved locally as a demo preview order because you are not signed in. Sign in with Google for persistent cloud orders.')}
          </p>
        </div>

        <div className="space-y-4">
          {completedOrders.map((ord) => {
            const store = stores.find((s) => s.id === ord.storeId);
            const waMsg = t(
              lang,
              `مرحباً ${ord.storeName}، أؤكد طلبي رقم ${ord.orderNumber} بقيمة ${ord.totalPrice.toFixed(2)} د.أ عبر منصة محلّك.`,
              `Hello ${ord.storeName}, confirming my order ${ord.orderNumber} totaling ${ord.totalPrice.toFixed(2)} JOD via MAHLAK.`
            );
            return (
              <div key={ord.id} className="glass-panel rounded-3xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold text-[#0F4C3A]">{ord.orderNumber}</span>
                    <span className="text-xs text-[#5B645F] ms-2">{ord.storeName}</span>
                  </div>
                  <span className="text-sm font-bold text-[#1A1E1C] tabular-nums">
                    {formatPriceJOD(ord.totalPrice, lang)}
                  </span>
                </div>
                <p className="text-xs text-[#5B645F]">
                  {ord.customerName} · {ord.phone} · {ord.city} — {ord.address}
                </p>
                {store?.whatsapp && (
                  <a
                    href={buildWhatsappUrl(store.whatsapp, waMsg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F4C3A] text-white text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t(lang, 'تأكيد الطلب عبر واتساب', 'Confirm via WhatsApp')}</span>
                  </a>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <LiquidButton variant="primary" onClick={() => navigate('/account')}>
            {t(lang, 'تتبع طلباتي', 'Track My Orders')}
          </LiquidButton>
          <LiquidButton variant="glass" onClick={() => navigate('/')}>
            {t(lang, 'العودة للتسوق', 'Continue Shopping')}
          </LiquidButton>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 text-center">
        <EmptyState
          icon={<ShoppingBag className="w-7 h-7" />}
          title={t(lang, 'لا توجد منتجات لإتمام الطلب', 'Nothing to checkout')}
          description={t(lang, 'أضف منتجات إلى سلتك أولاً.', 'Add products to your cart first.')}
          action={<LiquidButton variant="primary" onClick={() => navigate('/stores')}>{t(lang, 'تصفح المتاجر', 'Browse Stores')}</LiquidButton>}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] mb-2">
        {t(lang, 'إتمام الطلب', 'Checkout')}
      </h1>
      {!user && (
        <div className="glass-panel rounded-2xl p-4 mb-6 text-xs text-[#5B645F] flex gap-2.5 items-start">
          <Info className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
          <span>
            {t(
              lang,
              'تتصفح حالياً كزائر: يمكنك تجربة إتمام الطلب وسيتسجّل كطلب تجريبي محلي، أو سجّل الدخول عبر Google لحفظ طلباتك الحقيقية.',
              'Browsing as guest: checkout will save a local demo order. Sign in with Google for persistent real orders.'
            )}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
          <h2 className="text-lg font-semibold text-[#1A1E1C]">{t(lang, 'بيانات التوصيل', 'Delivery Details')}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#1A1E1C] mb-1">{t(lang, 'الاسم الكامل *', 'Full Name *')}</label>
              <input
                type="text"
                required
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1E1C] mb-1">{t(lang, 'رقم الهاتف *', 'Phone Number *')}</label>
              <input
                type="tel"
                required
                maxLength={40}
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+962 79 000 0000"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1E1C] mb-1">{t(lang, 'المدينة *', 'City *')}</label>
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

          <div>
            <label className="block text-xs font-medium text-[#1A1E1C] mb-1">{t(lang, 'عنوان التوصيل بالتفصيل *', 'Delivery Address *')}</label>
            <input
              type="text"
              required
              maxLength={400}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t(lang, 'المنطقة، الشارع، رقم البناية والطابق...', 'Area, street, building & floor...')}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1E1C] mb-1">{t(lang, 'ملاحظات إضافية (اختياري)', 'Additional Notes (optional)')}</label>
            <textarea
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm resize-none"
            />
          </div>

          <div className="space-y-2.5 pt-2">
            <h3 className="text-sm font-semibold text-[#1A1E1C]">{t(lang, 'طريقة التأكيد والدفع', 'Confirmation & Payment Method')}</h3>
            {[
              { id: 'cod' as const, ar: 'الدفع عند الاستلام (نقداً)', en: 'Cash on Delivery (COD)' },
              { id: 'whatsapp' as const, ar: 'تأكيد الطلب عبر واتساب', en: 'WhatsApp Order Confirmation' },
              { id: 'direct' as const, ar: 'تواصل مباشر مع البائع', en: 'Direct Seller Communication' },
            ].map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                  paymentMethod === opt.id ? 'bg-[#EAF2EF] border-[#0F4C3A]' : 'bg-white/70 border-[#0F4C3A]/12'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === opt.id}
                  onChange={() => setPaymentMethod(opt.id)}
                  className="accent-[#0F4C3A]"
                />
                <span className="text-sm font-medium text-[#1A1E1C]">{t(lang, opt.ar, opt.en)}</span>
              </label>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-5 space-y-4">
          <div className="glass-panel-strong rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#1A1E1C]">
              {t(lang, `الطلبات المنفصلة (${grouped.length})`, `Orders Split by Store (${grouped.length})`)}
            </h2>
            {grouped.map((g) => (
              <div key={g.storeId} className="py-3 border-b border-[#0F4C3A]/10 last:border-b-0 space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-[#1A1E1C]">
                  <span>{lang === 'ar' ? g.items[0].storeNameAr : g.items[0].storeNameEn}</span>
                  <span className="text-[#0F4C3A] tabular-nums">{formatPriceJOD(g.totalPrice, lang)}</span>
                </div>
                {g.items.map((i) => (
                  <div key={i.key} className="flex justify-between text-xs text-[#5B645F]">
                    <span className="truncate pe-2">
                      {i.quantity}× {lang === 'ar' ? i.nameAr : i.nameEn}
                    </span>
                    <span className="tabular-nums shrink-0">{formatPriceJOD(i.price * i.quantity, lang)}</span>
                  </div>
                ))}
              </div>
            ))}
            <LiquidButton type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
              {submitting ? t(lang, 'جاري إرسال الطلب...', 'Submitting...') : t(lang, 'تأكيد وإرسال الطلب', 'Confirm & Place Order')}
            </LiquidButton>
            <p className="text-[11px] text-[#5B645F] text-center">
              {t(lang, 'لن يُطلب منك أي دفع إلكتروني. التأكيد مباشر مع البائع.', 'No online card charge occurs. Confirmation is handled directly with the seller.')}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
};
