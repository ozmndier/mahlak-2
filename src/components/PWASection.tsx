import React, { useState } from 'react';
import { Smartphone, Download, Share, PlusSquare, CheckCircle2, Info } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../context/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { LiquidButton } from './UI';
import { Modal } from './Modal';
import { t } from '../utils/helpers';

export const PWASection: React.FC = () => {
  const { lang, platformSettings } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState<'android' | 'ios' | null>(null);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mahlak.app';

  const handleAndroidClick = async () => {
    if (platformSettings.androidAppUrl) {
      window.open(platformSettings.androidAppUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (isInstallable) {
      await install();
      return;
    }
    setGuideOpen('android');
  };

  const handleIOSClick = () => {
    if (platformSettings.iosAppUrl) {
      window.open(platformSettings.iosAppUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setGuideOpen('ios');
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
      <div className="glass-panel rounded-[32px] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs font-semibold text-[#8B6F3E]">
            {t(lang, 'تطبيق الويب التقدمي · يعمل بدون متجر تطبيقات', 'Progressive Web App · Instant Mobile Install')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1A1E1C] text-balance leading-tight">
            {t(lang, 'محلّك معك أينما كنت', 'MAHLAK, Wherever You Go.')}
          </h2>
          <p className="text-sm sm:text-base text-[#5B645F] max-w-xl leading-relaxed">
            {t(
              lang,
              'ثبّت منصة محلّك مباشرة على الشاشة الرئيسية لهاتفك للحصول على تجربة تسوق سريعة، إشعارات فورية لطلباتك، ودعم التصفح حتى عند ضعف الاتصال.',
              'Install MAHLAK straight onto your phone home screen for a fast standalone shopping experience, instant order updates, and offline fallback support.'
            )}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            {isInstalled ? (
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F4C3A]">
                <CheckCircle2 className="w-5 h-5" />
                <span>{t(lang, 'التطبيق مثبّت بالفعل على هذا الجهاز', 'MAHLAK is already installed on this device')}</span>
              </div>
            ) : (
              <>
                <LiquidButton variant="primary" size="md" onClick={handleAndroidClick}>
                  <Download className="w-4 h-4" />
                  <span>{t(lang, 'تثبيت لأندرويد', 'Install for Android')}</span>
                </LiquidButton>
                <LiquidButton variant="glass" size="md" onClick={handleIOSClick}>
                  <Smartphone className="w-4 h-4" />
                  <span>{t(lang, 'تثبيت لآيفون (iOS)', 'Install for iPhone')}</span>
                </LiquidButton>
              </>
            )}
          </div>

          <p className="text-xs text-[#5B645F] flex items-start gap-2 pt-1 max-w-xl leading-relaxed">
            <Info className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
            <span>
              {t(
                lang,
                'التطبيق يعمل حالياً كـ PWA قابل للتثبيت مجاناً على أندرويد وآيفون. روابط Google Play و App Store الرسمية ستضاف فور نشر النسخ الأصلية.',
                'MAHLAK currently runs as a free installable PWA on Android and iOS. Official Google Play and App Store links will be connected once native releases are published.'
              )}
            </span>
          </p>
        </div>

        {/* Real scannable QR + sleek phone preview */}
        <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-row items-center justify-center gap-6">
          <div className="glass-panel-strong rounded-3xl p-4 flex flex-col items-center text-center w-[196px]">
            <div className="bg-white p-2.5 rounded-2xl border border-[#0F4C3A]/10 mb-3">
              <QRCodeSVG value={appUrl} size={136} fgColor="#0F4C3A" bgColor="#FFFFFF" level="M" />
            </div>
            <span className="text-xs font-semibold text-[#1A1E1C]">
              {t(lang, 'امسح لفتح السوق على هاتفك', 'Scan to open on phone')}
            </span>
            <span className="text-[11px] text-[#5B645F] mt-0.5 font-mono truncate max-w-full">
              {isIOS ? 'iOS · Safari' : 'PWA · HTTPS'}
            </span>
          </div>

          {/* Minimalist mobile mockup frame (pure UI preview) */}
          <div className="hidden sm:flex flex-col w-[180px] rounded-[28px] border-[5px] border-[#1A1E1C] bg-[#F7F6F2] p-3 shadow-[0_24px_50px_-20px_rgba(15,76,58,0.28)]">
            <div className="w-12 h-1.5 rounded-full bg-[#1A1E1C]/15 mx-auto mb-3" />
            <div className="rounded-xl bg-[#0F4C3A] text-white p-3 mb-2.5">
              <div className="text-[10px] opacity-80">{t(lang, 'سوق محلّك', 'MAHLAK')}</div>
              <div className="text-xs font-bold mt-0.5 leading-snug">
                {t(lang, 'تسوق محلي بسهولة', 'Local shopping simplified')}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2.5">
              <div className="h-14 rounded-xl bg-[#EFECE4]" />
              <div className="h-14 rounded-xl bg-[#EAF2EF]" />
            </div>
            <div className="space-y-1.5">
              <div className="h-2.5 rounded bg-[#E0DBD0] w-3/4" />
              <div className="h-2.5 rounded bg-[#EAE6DC] w-1/2" />
            </div>
            <div className="mt-4 pt-2 border-t border-[#0F4C3A]/10 flex justify-around text-[#0F4C3A]/60">
              <span className="w-3 h-3 rounded bg-current" />
              <span className="w-3 h-3 rounded-full bg-current" />
              <span className="w-3 h-3 rounded bg-current" />
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={guideOpen !== null}
        onClose={() => setGuideOpen(null)}
        title={
          guideOpen === 'ios'
            ? t(lang, 'تثبيت محلّك على آيفون / آيباد', 'Install MAHLAK on iPhone / iPad')
            : t(lang, 'تثبيت محلّك على أندرويد', 'Install MAHLAK on Android')
        }
      >
        {guideOpen === 'ios' ? (
          <ol className="space-y-4 text-sm text-[#1A1E1C] leading-relaxed">
            <li className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#EAF2EF] text-[#0F4C3A] font-semibold flex items-center justify-center shrink-0 tabular-nums">1</span>
              <span>{t(lang, 'افتح موقع محلّك باستخدام متصفح Safari.', 'Open MAHLAK in the Safari browser.')}</span>
            </li>
            <li className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#EAF2EF] text-[#0F4C3A] font-semibold flex items-center justify-center shrink-0 tabular-nums">2</span>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {t(lang, 'اضغط على أيقونة المشاركة', 'Tap the Share icon')}
                <Share className="w-4 h-4 text-[#0F4C3A]" />
                {t(lang, 'في شريط المتصفح السفلي.', 'in Safari’s toolbar.')}
              </span>
            </li>
            <li className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#EAF2EF] text-[#0F4C3A] font-semibold flex items-center justify-center shrink-0 tabular-nums">3</span>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {t(lang, 'مرّر للأسفل واختر "إضافة إلى الشاشة الرئيسية"', 'Scroll down and tap "Add to Home Screen"')}
                <PlusSquare className="w-4 h-4 text-[#0F4C3A]" />
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-4 text-sm text-[#1A1E1C] leading-relaxed">
            <li className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#EAF2EF] text-[#0F4C3A] font-semibold flex items-center justify-center shrink-0 tabular-nums">1</span>
              <span>{t(lang, 'افتح موقع محلّك باستخدام متصفح Chrome على أندرويد.', 'Open MAHLAK using Google Chrome on Android.')}</span>
            </li>
            <li className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#EAF2EF] text-[#0F4C3A] font-semibold flex items-center justify-center shrink-0 tabular-nums">2</span>
              <span>{t(lang, 'اضغط على قائمة المتصفح (النقاط الثلاث أعلى الشاشة).', 'Tap the browser menu (three dots in the corner).')}</span>
            </li>
            <li className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#EAF2EF] text-[#0F4C3A] font-semibold flex items-center justify-center shrink-0 tabular-nums">3</span>
              <span>{t(lang, 'اختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية".', 'Select "Install app" or "Add to Home screen".')}</span>
            </li>
          </ol>
        )}
      </Modal>
    </section>
  );
};
