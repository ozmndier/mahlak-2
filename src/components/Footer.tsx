import React from 'react';
import { useApp } from '../context/AppContext';
import { MahlakLogo } from './UI';
import { t } from '../utils/helpers';

export const Footer: React.FC = () => {
  const { lang, navigate, openAuthModal } = useApp();

  return (
    <footer className="mt-16 border-t border-[#0F4C3A]/10 bg-[#F0ECE1]/55 pb-24 md:pb-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-3">
          <MahlakLogo lang={lang} />
          <p className="text-sm text-[#5B645F] max-w-sm leading-relaxed">
            {t(
              lang,
              'سوق رقمي متعدد المتاجر يجمع أصحاب المشاريع المحلية والمتسوقين في تجربة واضحة، منظمة، ومجانية بالكامل.',
              'A multi-vendor marketplace uniting local businesses and shoppers in one calm, organized, and completely free experience.'
            )}
          </p>
          <p className="text-xs text-[#8B6F3E] font-medium">
            {t(lang, 'بعض المتاجر والمنتجات المعروضة هي محتوى تجريبي للعرض.', 'Some showcased stores and products are demo content for exploration.')}
          </p>
        </div>

        <div className="md:col-span-2 space-y-2.5 text-sm">
          <h3 className="font-semibold text-[#1A1E1C] mb-3">{t(lang, 'استكشف', 'Explore')}</h3>
          {[
            { path: '/stores', ar: 'المتاجر', en: 'Stores' },
            { path: '/categories', ar: 'التصنيفات', en: 'Categories' },
            { path: '/offers', ar: 'العروض', en: 'Offers' },
            { path: '/search', ar: 'البحث الشامل', en: 'Search' },
          ].map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
            >
              {t(lang, item.ar, item.en)}
            </button>
          ))}
        </div>

        <div className="md:col-span-2 space-y-2.5 text-sm">
          <h3 className="font-semibold text-[#1A1E1C] mb-3">{t(lang, 'للبائعين', 'For Sellers')}</h3>
          <button
            type="button"
            onClick={() => openAuthModal('seller')}
            className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
          >
            {t(lang, 'افتح متجرك مجاناً', 'Open Free Store')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/seller/dashboard')}
            className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
          >
            {t(lang, 'لوحة تحكم البائع', 'Seller Dashboard')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/about')}
            className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
          >
            {t(lang, 'السياسة المجانية', 'Free Forever Model')}
          </button>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <h3 className="font-semibold text-[#1A1E1C] mb-3">{t(lang, 'حسابي والدعم', 'Account')}</h3>
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
          >
            {t(lang, 'طلباتي والمفضلة', 'Orders & Favorites')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/messages')}
            className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
          >
            {t(lang, 'المحادثات', 'Messages')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="block text-[#5B645F] hover:text-[#0F4C3A] transition-colors cursor-pointer"
          >
            {t(lang, 'سلة التسوق', 'Shopping Cart')}
          </button>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 border-t border-[#0F4C3A]/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5B645F]">
        <span>© {new Date().getFullYear()} محلّك | MAHLAK. {t(lang, 'جميع الحقوق محفوظة.', 'All rights reserved.')}</span>
        <span>{t(lang, 'الدفع عند الاستلام والتواصل المباشر مع البائع.', 'Cash on Delivery & direct seller confirmation.')}</span>
      </div>
    </footer>
  );
};
