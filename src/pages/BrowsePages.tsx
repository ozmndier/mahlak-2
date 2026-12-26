import React, { useMemo, useState } from 'react';
import { Search, Store, SlidersHorizontal, CheckCircle2, ShieldCheck, HeartHandshake } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProductCard, StoreCard } from '../components/MarketplaceCards';
import { CategoryIcon, EmptyState, LiquidButton } from '../components/UI';
import { t } from '../utils/helpers';

export const StoresDirectoryPage: React.FC = () => {
  const { lang, stores, categories } = useApp();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [onlyOpen, setOnlyOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stores.filter((s) => {
      if (s.status !== 'active') return false;
      if (catFilter !== 'all' && s.categoryId !== catFilter) return false;
      if (onlyOpen && !s.isOpen) return false;
      if (!q) return true;
      return (
        s.nameAr.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.descAr.toLowerCase().includes(q) ||
        s.descEn.toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q)
      );
    });
  }, [stores, query, catFilter, onlyOpen]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] mb-2">
          {t(lang, 'استكشف المتاجر', 'Explore Stores')}
        </h1>
        <p className="text-sm text-[#5B645F]">
          {t(lang, 'تصفح جميع المتاجر المحلية النشطة وابحث حسب التصنيف أو المدينة.', 'Browse all active local storefronts by category or city.')}
        </p>
      </div>

      <div className="glass-panel rounded-3xl p-4 mb-8 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5B645F] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'ابحث باسم المتجر أو المدينة...', 'Search store name or city...')}
            className="w-full glass-input rounded-xl ps-10 pe-4 py-2.5 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="glass-input rounded-xl px-3.5 py-2.5 text-sm min-w-[180px]"
        >
          <option value="all">{t(lang, 'جميع التصنيفات', 'All categories')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameEn}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setOnlyOpen((v) => !v)}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
            onlyOpen
              ? 'bg-[#0F4C3A] text-white border-[#0F4C3A]'
              : 'bg-white/80 text-[#1A1E1C] border-[#0F4C3A]/15'
          }`}
        >
          {t(lang, 'مفتوح الآن فقط', 'Open now only')}
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Store className="w-7 h-7" />}
          title={t(lang, 'لم نجد متاجر مطابقة', 'No matching stores found')}
          description={t(lang, 'جرّب تغيير كلمة البحث أو اختيار تصنيف مختلف.', 'Try adjusting your search or selecting a different category.')}
          action={
            <LiquidButton variant="secondary" onClick={() => { setQuery(''); setCatFilter('all'); setOnlyOpen(false); }}>
              {t(lang, 'إعادة تعيين الفلاتر', 'Reset filters')}
            </LiquidButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((s) => <StoreCard key={s.id} store={s} />)}
        </div>
      )}
    </div>
  );
};

export const CategoriesPage: React.FC<{ activeSlug?: string }> = ({ activeSlug }) => {
  const { lang, categories, products, stores, navigate } = useApp();
  const [sort, setSort] = useState<'popular' | 'price-asc' | 'price-desc' | 'newest'>('popular');

  const selectedCategory = activeSlug ? categories.find((c) => c.slug === activeSlug || c.id === activeSlug) : undefined;

  const filteredProducts = useMemo(() => {
    const base = selectedCategory
      ? products.filter((p) => p.categoryId === selectedCategory.id && p.status === 'active')
      : products.filter((p) => p.status === 'active');
    return [...base].sort((a, b) => {
      const pa = a.discountPrice ?? a.price;
      const pb = b.discountPrice ?? b.price;
      if (sort === 'price-asc') return pa - pb;
      if (sort === 'price-desc') return pb - pa;
      if (sort === 'popular') return (b.soldCount ?? 0) - (a.soldCount ?? 0);
      return 0;
    });
  }, [products, selectedCategory, sort]);

  const catStores = selectedCategory
    ? stores.filter((s) => s.categoryId === selectedCategory.id && s.status === 'active')
    : [];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] mb-2">
          {selectedCategory
            ? lang === 'ar' ? selectedCategory.nameAr : selectedCategory.nameEn
            : t(lang, 'تصنيفات السوق', 'Marketplace Categories')}
        </h1>
        <p className="text-sm text-[#5B645F]">
          {selectedCategory
            ? lang === 'ar' ? selectedCategory.descAr : selectedCategory.descEn
            : t(lang, 'اختر التصنيف لاستعراض المتاجر والمنتجات المتاحة.', 'Select a category to browse matching stores and products.')}
        </p>
      </div>

      {/* Category grid / segmented switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-10">
        {categories.map((cat) => {
          const active = selectedCategory?.id === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/categories/${cat.slug}`)}
              className={`rounded-2xl p-4 flex flex-col items-center text-center gap-2 transition-all cursor-pointer border ${
                active
                  ? 'bg-[#0F4C3A] text-white border-[#0F4C3A] shadow-md'
                  : 'glass-card text-[#1A1E1C] border-transparent'
              }`}
            >
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-white/15' : 'bg-[#EAF2EF] text-[#0F4C3A]'}`}>
                <CategoryIcon name={cat.iconName} className="w-5 h-5" />
              </span>
              <span className="text-xs font-semibold">{lang === 'ar' ? cat.nameAr : cat.nameEn}</span>
            </button>
          );
        })}
      </div>

      {catStores.length > 0 && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold text-[#1A1E1C] mb-4">
            {t(lang, 'متاجر في هذا التصنيف', 'Stores in this category')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {catStores.map((s) => <StoreCard key={s.id} store={s} />)}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 mb-5">
        <h2 className="text-lg font-semibold text-[#1A1E1C]">
          {t(lang, 'المنتجات', 'Products')} ({filteredProducts.length})
        </h2>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="glass-input rounded-xl px-3 py-2 text-xs font-medium"
        >
          <option value="popular">{t(lang, 'الأكثر طلباً', 'Most Popular')}</option>
          <option value="price-asc">{t(lang, 'السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
          <option value="price-desc">{t(lang, 'السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
          <option value="newest">{t(lang, 'الأحدث', 'Newest')}</option>
        </select>
      </div>

      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={<Search className="w-7 h-7" />}
          title={t(lang, 'لا توجد منتجات في هذا التصنيف بعد', 'No products in this category yet')}
          description={t(lang, 'يمكنك استعراض التصنيفات الأخرى أو فتح متجرك وإضافة أول منتج.', 'Browse other categories or open your store to list the first product.')}
          action={
            <LiquidButton variant="secondary" onClick={() => navigate('/categories')}>
              {t(lang, 'عرض كل المنتجات', 'View all products')}
            </LiquidButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
};

export const OffersPage: React.FC = () => {
  const { lang, products } = useApp();
  const discounted = products.filter((p) => p.discountPrice && p.discountPrice < p.price && p.status === 'active');

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] mb-2">
          {t(lang, 'العروض والخصومات', 'Special Offers')}
        </h1>
        <p className="text-sm text-[#5B645F]">
          {t(lang, 'منتجات مختارة بأسعار مخفضة مباشرة من متاجرها.', 'Selected products with direct discounts from their storefronts.')}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {discounted.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
};

export const SearchPage: React.FC = () => {
  const { lang, searchParams, products, stores, categories } = useApp();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [catId, setCatId] = useState('all');
  const [storeId, setStoreId] = useState('all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sort, setSort] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');

  const queryLower = q.trim().toLowerCase();

  const matchedStores = useMemo(() => {
    if (!queryLower && catId === 'all') return [];
    return stores.filter((s) => {
      if (s.status !== 'active') return false;
      if (catId !== 'all' && s.categoryId !== catId) return false;
      if (!queryLower) return true;
      return (
        s.nameAr.toLowerCase().includes(queryLower) ||
        s.nameEn.toLowerCase().includes(queryLower) ||
        s.descAr.toLowerCase().includes(queryLower) ||
        s.descEn.toLowerCase().includes(queryLower) ||
        (s.ownerName || '').toLowerCase().includes(queryLower)
      );
    });
  }, [stores, queryLower, catId]);

  const matchedProducts = useMemo(() => {
    const cap = maxPrice ? Number(maxPrice) : Infinity;
    return products
      .filter((p) => {
        if (p.status !== 'active') return false;
        if (catId !== 'all' && p.categoryId !== catId) return false;
        if (storeId !== 'all' && p.storeId !== storeId) return false;
        const effective = p.discountPrice ?? p.price;
        if (effective > cap) return false;
        if (!queryLower) return true;
        return (
          p.nameAr.toLowerCase().includes(queryLower) ||
          p.nameEn.toLowerCase().includes(queryLower) ||
          p.descAr.toLowerCase().includes(queryLower) ||
          p.descEn.toLowerCase().includes(queryLower)
        );
      })
      .sort((a, b) => {
        const pa = a.discountPrice ?? a.price;
        const pb = b.discountPrice ?? b.price;
        if (sort === 'price-asc') return pa - pb;
        if (sort === 'price-desc') return pb - pa;
        return (b.soldCount ?? 0) - (a.soldCount ?? 0);
      });
  }, [products, queryLower, catId, storeId, maxPrice, sort]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] mb-2">
          {t(lang, 'البحث الشامل', 'Global Search')}
        </h1>
        <p className="text-sm text-[#5B645F]">
          {t(lang, 'ابحث في المنتجات والمتاجر والتصنيفات مع تصفية حسب السعر.', 'Search products, stores, and categories with instant filters.')}
        </p>
      </div>

      <div className="glass-panel rounded-3xl p-4 sm:p-5 mb-8 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5B645F] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t(lang, 'مثال: سماعات، بقلاوة، بليزر كتان، سويت هاوس...', 'e.g. headphones, baklava, linen blazer, Sweet House...')}
            className="w-full glass-input rounded-2xl ps-10 pe-4 py-3 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <select value={catId} onChange={(e) => setCatId(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs">
            <option value="all">{t(lang, 'كل التصنيفات', 'All categories')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameEn}</option>
            ))}
          </select>
          <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs">
            <option value="all">{t(lang, 'كل المتاجر', 'All stores')}</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>{lang === 'ar' ? s.nameAr : s.nameEn}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={t(lang, 'أعلى سعر (د.أ)', 'Max price (JOD)')}
            className="glass-input rounded-xl px-3 py-2 text-xs tabular-nums"
          />
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="glass-input rounded-xl px-3 py-2 text-xs">
            <option value="popular">{t(lang, 'الأكثر شعبية', 'Most popular')}</option>
            <option value="price-asc">{t(lang, 'الأقل سعراً', 'Lowest price')}</option>
            <option value="price-desc">{t(lang, 'الأعلى سعراً', 'Highest price')}</option>
          </select>
        </div>
      </div>

      {matchedStores.length > 0 && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold text-[#1A1E1C] mb-4">
            {t(lang, 'متاجر مطابقة', 'Matching Stores')} ({matchedStores.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {matchedStores.map((s) => <StoreCard key={s.id} store={s} />)}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-[#1A1E1C]">
          {t(lang, 'المنتجات', 'Products')} ({matchedProducts.length})
        </h2>
        <span className="text-xs text-[#5B645F] inline-flex items-center gap-1">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {t(lang, 'نتائج فورية', 'Live results')}
        </span>
      </div>

      {matchedProducts.length === 0 ? (
        <EmptyState
          icon={<Search className="w-7 h-7" />}
          title={t(lang, 'لا توجد نتائج مطابقة', 'No results found')}
          description={t(lang, 'جرّب كلمات بحث مختلفة أو إزالة الفلاتر.', 'Try different keywords or clear your filters.')}
          action={
            <LiquidButton variant="secondary" onClick={() => { setQ(''); setCatId('all'); setStoreId('all'); setMaxPrice(''); }}>
              {t(lang, 'مسح الفلاتر', 'Clear filters')}
            </LiquidButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
};

export const AboutPage: React.FC = () => {
  const { lang, openAuthModal, navigate } = useApp();

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 page-enter space-y-10">
      <div className="glass-panel-strong rounded-[32px] p-8 sm:p-12 space-y-5">
        <p className="text-xs font-semibold text-[#8B6F3E]">{t(lang, 'عن منصة محلّك', 'About MAHLAK')}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1A1E1C] leading-tight text-balance">
          {t(lang, 'سوق رقمي بروح السوق الحقيقي — مجاني بالكامل.', 'A Digital Marketplace Built Like a Real Market — Free Forever.')}
        </h1>
        <p className="text-base text-[#5B645F] leading-relaxed">
          {t(
            lang,
            'صُمّمت منصة محلّك لتمكين أصحاب المتاجر الصغيرة والحرفيين ورواد الأعمال المحليين من إطلاق متجر إلكتروني مستقل خلال دقائق، دون أي رسوم اشتراك شهرية أو عمولات إلزامية أو بوابات دفع معقدة.',
            'MAHLAK empowers small businesses, local makers, and independent sellers to launch their own online storefront in minutes—with zero monthly subscriptions, no forced commissions, and no credit card barriers.'
          )}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <LiquidButton variant="primary" onClick={() => openAuthModal('seller')}>
            {t(lang, 'افتح متجرك المجاني', 'Open Your Free Store')}
          </LiquidButton>
          <LiquidButton variant="glass" onClick={() => navigate('/stores')}>
            {t(lang, 'استكشف المتاجر', 'Explore Stores')}
          </LiquidButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            icon: <CheckCircle2 className="w-6 h-6" />,
            titleAr: 'مجاني 100% دائماً',
            titleEn: 'Always Free Core',
            descAr: 'جميع مزايا إنشاء المتجر وإدارة المنتجات والطلبات والرسائل مجانية لكل بائع.',
            descEn: 'Storefront creation, product catalog, order tracking, and chat are free for every seller.',
          },
          {
            icon: <HeartHandshake className="w-6 h-6" />,
            titleAr: 'تواصل مباشر وثقة',
            titleEn: 'Direct Trust & COD',
            descAr: 'دعم الدفع عند الاستلام والتأكيد عبر المحادثة الداخلية أو واتساب بدون وسطاء دفع.',
            descEn: 'Cash on delivery and direct seller confirmation via in-app messaging or WhatsApp.',
          },
          {
            icon: <ShieldCheck className="w-6 h-6" />,
            titleAr: 'حماية وصلاحيات واضحة',
            titleEn: 'Secure Role Controls',
            descAr: 'عزل كامل لبيانات المتاجر والطلبات والمحادثات الخاصة لكل مستخدم وبائع.',
            descEn: 'Strict privacy isolating every seller’s store data, customer orders, and private threads.',
          },
        ].map((item, idx) => (
          <div key={idx} className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EAF2EF] text-[#0F4C3A] flex items-center justify-center">
              {item.icon}
            </div>
            <h2 className="font-semibold text-[#1A1E1C]">{t(lang, item.titleAr, item.titleEn)}</h2>
            <p className="text-sm text-[#5B645F] leading-relaxed">{t(lang, item.descAr, item.descEn)}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
