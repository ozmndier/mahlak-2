import React, { useMemo, useState } from 'react';
import {
  Heart, ShoppingBag, Star, MessageSquare, ArrowRight, ArrowLeft,
  Minus, Plus, Store as StoreIcon, ShieldAlert, CheckCircle2,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { useApp } from '../context/AppContext';
import { ProductCard } from '../components/MarketplaceCards';
import { EmptyState, GlassImage, LiquidButton } from '../components/UI';
import { calcDiscountPercent, formatDate, formatPriceJOD, safeId, t } from '../utils/helpers';

export const ProductPage: React.FC<{ productId: string }> = ({ productId }) => {
  const {
    lang,
    products,
    stores,
    reviews,
    navigate,
    addToCart,
    favoriteProductIds,
    toggleFavorite,
    openConversationWithSeller,
    reloadCatalog,
    notify,
    openAuthModal,
  } = useApp();

  const product = useMemo(() => products.find((p) => p.id === productId), [products, productId]);
  const store = useMemo(
    () => (product ? stores.find((s) => s.id === product.storeId) : undefined),
    [product, stores]
  );

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  if (!product || !store) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<ShieldAlert className="w-7 h-7" />}
          title={t(lang, 'المنتج غير متوفر', 'Product not found')}
          description={t(lang, 'لم نتمكن من العثور على هذا المنتج في السوق.', 'We could not find this product in the marketplace.')}
          action={
            <LiquidButton variant="primary" onClick={() => navigate('/')}>
              {t(lang, 'العودة للرئيسية', 'Back to Home')}
            </LiquidButton>
          }
        />
      </div>
    );
  }

  const name = lang === 'ar' ? product.nameAr : product.nameEn;
  const desc = lang === 'ar' ? product.descAr : product.descEn;
  const storeName = lang === 'ar' ? store.nameAr : store.nameEn;
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const isFav = favoriteProductIds.includes(product.id);
  const variants = product.variants || [];
  const activeVariant = variants.find((v) => v.id === selectedVariantId) || variants[0];
  const priceDelta = activeVariant?.priceDelta ?? 0;
  const finalPrice = (product.discountPrice ?? product.price) + priceDelta;
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const images = product.images.length > 0 ? product.images : [store.coverUrl || ''];

  const productReviews = reviews.filter((r) => r.targetType === 'product' && r.targetId === product.id);
  const related = products.filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.storeId === store.id)).slice(0, 3);

  const handleAdd = () => {
    const vLabel = activeVariant ? (lang === 'ar' ? activeVariant.labelAr : activeVariant.labelEn) : undefined;
    addToCart(product, store, qty, vLabel, priceDelta);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      openAuthModal('login');
      return;
    }
    if (reviewText.trim().length < 4) return;
    setReviewBusy(true);
    try {
      const reviewId = safeId('rev');
      await setDoc(doc(db, 'reviews', reviewId), {
        id: reviewId,
        targetType: 'product',
        targetId: product.id,
        storeId: store.id,
        authorId: auth.currentUser.uid,
        authorName: (auth.currentUser.displayName || 'Customer').slice(0, 120),
        rating: reviewRating,
        comment: reviewText.trim().slice(0, 1000),
        verifiedPurchase: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReviewText('');
      await reloadCatalog();
      notify(t(lang, 'شكراً لمشاركتك تقييمك', 'Thank you for sharing your review'), 'success');
    } catch {
      notify(t(lang, 'تعذر حفظ التقييم حالياً', 'Could not submit review right now'), 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 page-enter space-y-12">
      <button
        type="button"
        onClick={() => navigate(`/store/${store.slug}`)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5B645F] hover:text-[#0F4C3A] cursor-pointer"
      >
        <BackArrow className="w-4 h-4" />
        <span>{storeName}</span>
      </button>

      {/* Main PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="glass-panel rounded-[28px] overflow-hidden aspect-[4/3] bg-[#EFECE4]">
            <GlassImage
              src={images[selectedImage] || images[0]}
              alt={name}
              fallbackTitle={name}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    i === selectedImage ? 'border-[#0F4C3A]' : 'border-transparent opacity-75'
                  }`}
                >
                  <GlassImage src={img} alt={`${name} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-5 glass-panel-strong rounded-[28px] p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between text-xs text-[#5B645F]">
            <button
              type="button"
              onClick={() => navigate(`/store/${store.slug}`)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0F4C3A] hover:underline cursor-pointer"
            >
              <StoreIcon className="w-3.5 h-3.5" />
              <span>{storeName}</span>
            </button>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#B59454] text-[#B59454]" />
              {product.ratingAvg.toFixed(1)} ({product.ratingCount})
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] leading-snug">{name}</h1>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-[#0F4C3A] tabular-nums">
              {formatPriceJOD(finalPrice, lang)}
            </span>
            {product.discountPrice && product.discountPrice < product.price && (
              <>
                <span className="text-sm text-[#5B645F] line-through tabular-nums">
                  {formatPriceJOD(product.price + priceDelta, lang)}
                </span>
                <span className="text-xs font-semibold text-[#8B6F3E] tabular-nums">-{discountPct}%</span>
              </>
            )}
          </div>

          <p className="text-sm text-[#5B645F] leading-relaxed">{desc}</p>

          {/* Availability */}
          <div className="text-xs font-medium">
            {product.isAvailable && product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-[#0F4C3A]">
                <CheckCircle2 className="w-4 h-4" />
                {t(lang, `متوفر (${product.stock} قطعة في المخزون)`, `In stock (${product.stock} available)`)}
              </span>
            ) : (
              <span className="text-[#9B2C2C]">{t(lang, 'غير متوفر حالياً', 'Currently out of stock')}</span>
            )}
          </div>

          {/* Variants */}
          {variants.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#1A1E1C]">{t(lang, 'اختر الخيار المناسب', 'Select option')}</div>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const active = activeVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#0F4C3A] text-white border-[#0F4C3A]'
                          : 'bg-white/80 text-[#1A1E1C] border-[#0F4C3A]/15 hover:border-[#0F4C3A]/40'
                      }`}
                    >
                      {lang === 'ar' ? v.labelAr : v.labelEn}
                      {v.priceDelta ? ` (+${v.priceDelta.toFixed(2)})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-2xl bg-[#F0ECE1] p-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white cursor-pointer"
                aria-label="Decrease"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white cursor-pointer"
                aria-label="Increase"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <LiquidButton
              variant="primary"
              size="lg"
              className="flex-1"
              disabled={!product.isAvailable || product.stock <= 0}
              onClick={handleAdd}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t(lang, 'أضف إلى السلة', 'Add to Cart')}</span>
            </LiquidButton>

            <button
              type="button"
              onClick={() => toggleFavorite('product', product.id)}
              aria-label={t(lang, 'حفظ في المفضلة', 'Save to favorites')}
              className="w-12 h-12 rounded-2xl glass-panel flex items-center justify-center hover:bg-white cursor-pointer shrink-0"
            >
              <Heart className={`w-5 h-5 ${isFav ? 'fill-[#9B2C2C] text-[#9B2C2C]' : 'text-[#5B645F]'}`} />
            </button>
          </div>

          <LiquidButton
            variant="glass"
            className="w-full"
            onClick={() => openConversationWithSeller(store, product)}
          >
            <MessageSquare className="w-4 h-4 text-[#0F4C3A]" />
            <span>{t(lang, 'اسأل البائع عن هذا المنتج', 'Ask seller about this product')}</span>
          </LiquidButton>

          <p className="text-[11px] text-[#5B645F] text-center">
            {t(lang, 'الدفع عند الاستلام · تأكيد مباشر من البائع دون رسوم خفية', 'Cash on Delivery · Direct confirmation with zero hidden fees')}
          </p>
        </div>
      </div>

      {/* Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold text-[#1A1E1C]">
            {t(lang, 'تقييمات العملاء', 'Customer Reviews')} ({productReviews.length})
          </h2>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#5B645F] glass-panel rounded-2xl p-6">
              {t(lang, 'لا توجد تقييمات لهذا المنتج بعد. كن أول من يشارك تجربته.', 'No reviews yet for this product. Be the first to share your thoughts.')}
            </p>
          ) : (
            <div className="space-y-3">
              {productReviews.map((rev) => (
                <div key={rev.id} className="glass-panel rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1A1E1C]">{rev.authorName || t(lang, 'عميل', 'Customer')}</span>
                    <span className="inline-flex items-center gap-1 text-[#8B6F3E] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#B59454] text-[#B59454]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-[#1A1E1C] leading-relaxed">{rev.comment}</p>
                  <div className="text-[11px] text-[#5B645F]">
                    {rev.verifiedPurchase && <span>{t(lang, 'شراء موثق · ', 'Verified purchase · ')}</span>}
                    <span>{formatDate(rev.createdAt, lang)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <h3 className="font-semibold text-[#1A1E1C]">{t(lang, 'أضف تقييمك', 'Write a Review')}</h3>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setReviewRating(star)}
                className="p-1 cursor-pointer"
                aria-label={`${star} stars`}
              >
                <Star className={`w-6 h-6 ${star <= reviewRating ? 'fill-[#B59454] text-[#B59454]' : 'text-[#D5D1C7]'}`} />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            required
            maxLength={1000}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder={t(lang, 'شارك تجربتك مع المنتج...', 'Share your honest thoughts about this product...')}
            className="w-full glass-input rounded-xl p-3 text-sm"
          />
          <LiquidButton type="submit" variant="primary" className="w-full" disabled={reviewBusy}>
            {reviewBusy ? t(lang, 'جاري النشر...', 'Publishing...') : t(lang, 'نشر التقييم', 'Submit Review')}
          </LiquidButton>
        </form>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-bold text-[#1A1E1C]">
            {t(lang, 'منتجات قد تعجبك', 'Related Products')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
};
