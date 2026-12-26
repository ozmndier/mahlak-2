import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState, LiquidButton } from '../components/UI';
import { formatDate, t } from '../utils/helpers';

export const NotificationsPage: React.FC = () => {
  const {
    lang, user, notifications, unreadNotifications, markNotificationRead, markAllNotificationsRead,
    navigate, openAuthModal,
  } = useApp();

  if (!user) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<Bell className="w-7 h-7" />}
          title={t(lang, 'الإشعارات', 'Notifications')}
          description={t(lang, 'سجّل الدخول لتلقي إشعارات الطلبات وتحديثات الحالة والرسائل الجديدة.', 'Sign in to receive real order, status, and messaging notifications.')}
          action={<LiquidButton variant="primary" onClick={() => openAuthModal('login')}>{t(lang, 'تسجيل الدخول', 'Sign In')}</LiquidButton>}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-8 page-enter space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1E1C]">{t(lang, 'الإشعارات', 'Notifications')}</h1>
          <p className="text-xs text-[#5B645F] mt-0.5 tabular-nums">
            {unreadNotifications} {t(lang, 'غير مقروء', 'unread')}
          </p>
        </div>
        {unreadNotifications > 0 && (
          <LiquidButton variant="glass" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="w-4 h-4" />
            <span>{t(lang, 'تحديد الكل كمقروء', 'Mark all read')}</span>
          </LiquidButton>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-7 h-7" />}
          title={t(lang, 'لا توجد إشعارات حالياً', 'All caught up')}
          description={t(lang, 'عند وصول طلب جديد أو تحديث حالة أو رسالة ستظهر لك هنا.', 'New orders, status changes, and messages will appear here in real time.')}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={async () => {
                if (!n.isRead) await markNotificationRead(n.id);
                if (n.link) navigate(n.link);
              }}
              className={`w-full text-start glass-panel rounded-2xl p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                n.isRead ? 'opacity-75' : 'border-[#0F4C3A]/30 bg-white/95'
              }`}
            >
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#1A1E1C]">{lang === 'ar' ? n.titleAr : n.titleEn}</h3>
                {(n.bodyAr || n.bodyEn) && (
                  <p className="text-xs text-[#5B645F] leading-relaxed">{lang === 'ar' ? n.bodyAr : n.bodyEn}</p>
                )}
                <p className="text-[11px] text-[#5B645F]">{formatDate(n.createdAt, lang)}</p>
              </div>
              {!n.isRead && <span className="text-[11px] font-semibold text-[#0F4C3A] shrink-0">{t(lang, 'جديد', 'New')}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
