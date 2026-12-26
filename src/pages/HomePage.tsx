import React, { useState } from 'react';
import { Search, ArrowLeft, ArrowRight, Store, Tag, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_MARKET_IMAGE } from '../data/demoData';
import { StoreCard, ProductCard } from '../components/MarketplaceCards';
import { CategoryIcon, LiquidButton, SkeletonCard } from '../components/UI';
import { PWASection } from '../components/PWASection';
import { t } from '../utils/helpers';

export const HomePage: React.FC = () => {
  const {
    lang,
    navigate,
    categories,
    stores,
    products,
    loadingCatalog,
    openAuthModal,
    user,
    isSeller,
  } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const featuredStores = stores.filter((s) => s.isFeatured && s.status === 'active');
  const popularStores = stores.filter((s) => s.isPopular && s.status === 'active');
  const trendingProducts = products.filter((p) => p.isTrending && p.status === 'active').slice(0, 6);
  const offerProducts = products.filter((p) => p.discountPrice && p.discountPrice < p.price && p.status === 'active').slice(0, 4);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="page-enter">
      {/* Hero Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 pb-10">
        <div className="relative rounded-[32px] overflow-hidden glass-panel-strong grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[470px]">
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center gap-6 bg-gradient-to-br from-white/95 via-[#FAF9F5]/92 to-[#F0ECE1]/85">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[#8B6F3E]">
                {t(lang, 'سوق محلّك · مجاني بالكامل للبائعين والمتسوقين', 'MAHLAK Marketplace · Free for Sellers & Shoppers')}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold text-[#1A1E1C] leading-[1.18] tracking-tight text-balance">
                {t(lang, 'كل ما تبحث عنه، في محلّك.', 'Everything You Need, All in One Place.')}
              </h1>
              <p className="text-sm sm:text-base text-[#5B645F] max-w-lg leading-relaxed">
                {t(
                  lang,
                  'اكتشف المتاجر المحلية، تصفح المنتجات، وتسوق بسهولة عبر تجربة منظمة تجمع البائعين المستقلين في مكان واحد.',
                  'Discover local stores, browse curated products, and shop effortlessly in an organized digital market built for independent sellers.'
                )}
              </p>
            </div>

            {/* Glass Search Bar */}
            <form onSubmit={handleHeroSearch} className="relative max-w-lg">
              <Search className="w-5 h-5 text-[#5B645F] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'ابحث عن متجر، منتج، أو تصنيف...', 'Search stores, products, or categories...')}
                className="w-full glass-input rounded-2xl ps-12 pe-28 py-3.5 text-sm text-[#1A1E1C]"
              />
              <button
                type="submit"
                className="liquid-btn absolute top-1/2 -translate-y-1/2 end-1.5 h-10 px-5 rounded-xl bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#0B3B2D] cursor-pointer"
              >
                {t(lang, 'بحث', 'Search')}
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="flex flex-wrap gap-3 pt-1">
              <LiquidButton variant="primary" size="md" onClick={() => navigate('/stores')}>
                <span>{t(lang, 'استكشف المتاجر', 'Explore Stores')}</span>
                <Arrow className="w-4 h-4" />
              </LiquidButton>
              <LiquidButton
                variant="glass"
                size="md"
                onClick={() => (user && isSeller ? navigate('/seller/dashboard') : openAuthModal('seller'))}
              >
                <Store className="w-4 h-4 text-[#0F4C3A]" />
                <span>
                  {user && isSeller
                    ? t(lang, 'إدارة متجري', 'My Store Dashboard')
                    : t(lang, 'افتح متجرك مجاناً', 'Open Your Store Free')}
                </span>
              </LiquidButton>
            </div>

            <p className="text-xs text-[#5B645F]">
              {t(
                lang,
                'متاجر ومنتجات تجريبية معروضة للاستكشاف الفوري · الأسعار بالدينار الأردني (د.أ)',
                'Demo stores and products available for instant exploration · Prices in JOD'
              )}
            </p>
          </div>

          <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-full overflow-hidden">
            <img
              src={HERO_MARKET_IMAGE}
              alt={t(lang, 'سوق محلّك الحديث', 'MAHLAK Modern Marketplace Gallery')}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F4C3A]/35 via-transparent to-transparent" />
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A1E1C]">
              {t(lang, 'تصفّح حسب التصنيف', 'Browse by Category')}
            </h2>
            <p className="text-sm text-[#5B645F] mt-1">
              {t(lang, 'أقسام منظمة تسهل عليك الوصول للمتجر المناسب', 'Organized aisles to reach the right local store faster')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t(lang, 'كل التصنيفات', 'All categories')}</span>
            <Arrow className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex lg:grid lg:grid-cols-6 gap-3 overflow-x-auto no-scrollbar pb-2">
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/categories/${cat.slug}`)}
              className="glass-card rounded-2xl p-4 min-w-[140px] lg:min-w-0 flex flex-col items-center text-center gap-2.5 cursor-pointer shrink-0"
            >
              <span className="w-11 h-11 rounded-2xl bg-[#EAF2EF] text-[#0F4C3A] flex items-center justify-center">
                <CategoryIcon name={cat.iconName} className="w-5 h-5" />
              </span>
              <span className="text-xs font-semibold text-[#1A1E1C] whitespace-nowrap">
                {lang === 'ar' ? cat.nameAr : cat.nameEn}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Stores */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A1E1C]">
              {t(lang, 'متاجر مميزة', 'Featured Stores')}
            </h2>
            <p className="text-sm text-[#5B645F] mt-1">
              {t(lang, 'استكشف متاجر مستقلة مختارة بعناية · محتوى تجريبي', 'Explore curated independent storefronts · Demo showcase')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/stores')}
            className="text-xs font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t(lang, 'عرض الكل', 'View all')}</span>
            <Arrow className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-5 overflow-x-auto no-scrollbar pb-2">
            {featuredStores.slice(0, 4).map((store) => (
              <StoreCard key={store.id} store={store} className="min-w-[275px] md:min-w-0 shrink-0" />
            ))}
          </div>
        )}
      </section>

      {/* Trending Products */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A1E1C] inline-flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#B59454]" />
              <span>{t(lang, 'منتجات رائجة والأكثر طلباً', 'Trending & Popular Products')}</span>
            </h2>
            <p className="text-sm text-[#5B645F] mt-1">
              {t(lang, 'مختارات يفضّلها المتسوقون اليوم عبر متاجر محلّك', 'Shopper favorites discovered across MAHLAK storefronts')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="text-xs font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t(lang, 'تصفح المنتجات', 'Browse all')}</span>
            <Arrow className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trendingProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Special Offers */}
      {offerProducts.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1A1E1C] inline-flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#8B6F3E]" />
                <span>{t(lang, 'عروض وخصومات حالية', 'Current Offers')}</span>
              </h2>
              <p className="text-sm text-[#5B645F] mt-1">
                {t(lang, 'أسعار مخفضة مباشرة من البائعين لفترة محدودة', 'Direct markdowns offered by independent stores')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/offers')}
              className="text-xs font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t(lang, 'جميع العروض', 'All offers')}</span>
              <Arrow className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {offerProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Stores Strip */}
      {popularStores.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A1E1C]">
              {t(lang, 'متاجر مفضلة لدى المتسوقين', 'Recommended & Popular Stores')}
            </h2>
          </div>
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-5 overflow-x-auto no-scrollbar pb-2">
            {popularStores.slice(0, 4).map((store) => (
              <StoreCard key={store.id} store={store} className="min-w-[275px] md:min-w-0 shrink-0" />
            ))}
          </div>
        </section>
      )}

      {/* Mobile App & PWA Section */}
      <PWASection />
    </div>
  );
};
