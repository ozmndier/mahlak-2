import React from 'react';
import { Heart, ShoppingBag, Star, ArrowLeft, ArrowRight } from 'lucide-react';
import { Product, Store } from '../types';
import { useApp } from '../context/AppContext';
import { GlassImage } from './UI';
import { calcDiscountPercent, formatPriceJOD, t } from '../utils/helpers';

export const StoreCard: React.FC<{ store: Store; className?: string }> = ({ store, className = '' }) => {
  const { lang, navigate, categories } = useApp();
  const cat = categories.find((c) => c.id === store.categoryId);
  const name = lang === 'ar' ? store.nameAr : store.nameEn;
  const desc = lang === 'ar' ? store.descAr : store.descEn;
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <article
      onClick={() => navigate(`/store/${store.slug}`)}
      className={`glass-card rounded-3xl flex flex-col cursor-pointer group ${className}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE4]">
        <GlassImage
          src={store.coverUrl || store.logoUrl}
          alt={name}
          fallbackTitle={name}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-white text-xs font-medium">
          <span>{store.isOpen ? t(lang, 'مفتوح الآن', 'Open Now') : t(lang, 'مغلق حالياً', 'Closed')}</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#E5C67E] text-[#E5C67E]" />
            {store.ratingAvg.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="text-xs text-[#5B645F] flex items-center gap-1.5 mb-1.5">
          <span>{cat ? (lang === 'ar' ? cat.nameAr : cat.nameEn) : t(lang, 'متجر', 'Store')}</span>
          {store.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span>{t(lang, 'تجريبي', 'Demo')}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {store.productCount} {t(lang, 'منتجات', 'items')}
          </span>
        </div>

        <h3 className="text-base font-semibold text-[#1A1E1C] mb-1.5 truncate">{name}</h3>
        <p className="text-sm text-[#5B645F] line-clamp-2 leading-relaxed flex-1 mb-4">{desc}</p>

        <div className="flex items-center justify-between pt-3 border-t border-[#0F4C3A]/8 text-xs font-semibold text-[#0F4C3A]">
          <span>{t(lang, 'زيارة المتجر', 'Visit Store')}</span>
          <Arrow className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </div>
      </div>
    </article>
  );
};

export const ProductCard: React.FC<{ product: Product; store?: Store; className?: string }> = ({
  product,
  store,
  className = '',
}) => {
  const { lang, navigate, stores, addToCart, favoriteProductIds, toggleFavorite } = useApp();
  const resolvedStore = store || stores.find((s) => s.id === product.storeId);
  const name = lang === 'ar' ? product.nameAr : product.nameEn;
  const storeName = resolvedStore ? (lang === 'ar' ? resolvedStore.nameAr : resolvedStore.nameEn) : '';
  const isFav = favoriteProductIds.includes(product.id);
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const currentPrice = product.discountPrice ?? product.price;

  return (
    <article className={`glass-card rounded-3xl flex flex-col group ${className}`}>
      <div
        onClick={() => navigate(`/product/${product.id}`)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE4] cursor-pointer"
      >
        <GlassImage
          src={product.images[0] || resolvedStore?.coverUrl}
          alt={name}
          fallbackTitle={name}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite('product', product.id);
          }}
          aria-label={isFav ? t(lang, 'إزالة من المفضلة', 'Remove from favorites') : t(lang, 'إضافة إلى المفضلة', 'Save to favorites')}
          className="absolute top-3 end-3 w-9 h-9 rounded-full bg-white/85 backdrop-blur-md flex items-center justify-center text-[#1A1E1C] hover:bg-white shadow-sm transition-transform active:scale-90 cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-[#9B2C2C] text-[#9B2C2C]' : 'text-[#5B645F]'}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="text-xs text-[#5B645F] flex items-center gap-1.5 mb-1 truncate">
          <span className="truncate">{storeName}</span>
          {discountPct > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#8B6F3E] font-semibold tabular-nums">-{discountPct}%</span>
            </>
          )}
          {!product.isAvailable && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#9B2C2C] font-medium">{t(lang, 'نفدت الكمية', 'Out of stock')}</span>
            </>
          )}
        </div>

        <h3
          onClick={() => navigate(`/product/${product.id}`)}
          className="text-[15px] font-semibold text-[#1A1E1C] line-clamp-1 mb-3 cursor-pointer hover:text-[#0F4C3A] transition-colors"
        >
          {name}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[#0F4C3A]/8">
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold text-[#0F4C3A] tabular-nums">
              {formatPriceJOD(currentPrice, lang)}
            </span>
            {product.discountPrice && product.discountPrice < product.price && (
              <span className="text-[11px] text-[#5B645F] line-through tabular-nums">
                {formatPriceJOD(product.price, lang)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.isAvailable || !resolvedStore || product.stock <= 0}
            onClick={() => resolvedStore && addToCart(product, resolvedStore, 1)}
            aria-label={t(lang, 'إضافة للسلة', 'Add to cart')}
            className="liquid-btn h-9 px-3 rounded-xl bg-[#0F4C3A] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#0B3B2D] disabled:bg-[#D5D1C7] disabled:text-[#5B645F] disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t(lang, 'أضف', 'Add')}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
