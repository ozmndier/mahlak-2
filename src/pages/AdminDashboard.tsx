import React, { useEffect, useState } from 'react';
import {
  ShieldCheck, Store as StoreIcon, Users, Package, Flag, FolderTree,
  Settings, Trash2, CheckCircle2, Ban, RefreshCw, Plus,
} from 'lucide-react';
import {
  collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useApp } from '../context/AppContext';
import { Category, Order, Product, ReportItem, Review, Store, UserProfile } from '../types';
import { EmptyState, LiquidButton } from '../components/UI';
import { formatDate, formatPriceJOD, slugify, t } from '../utils/helpers';

export const AdminDashboard: React.FC = () => {
  const {
    lang, isAdmin, user, navigate, categories, reloadCatalog, seedDemoToFirestore, notify, platformSettings,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'stores' | 'categories' | 'users' | 'reviews' | 'reports' | 'settings'>('overview');
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allStores, setAllStores] = useState<Store[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [allReports, setAllReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Add category state
  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');

  // Platform settings
  const [annAr, setAnnAr] = useState(platformSettings.announcementAr || '');
  const [annEn, setAnnEn] = useState(platformSettings.announcementEn || '');
  const [androidUrl, setAndroidUrl] = useState(platformSettings.androidAppUrl || '');
  const [iosUrl, setIosUrl] = useState(platformSettings.iosAppUrl || '');
  const [supportEmail, setSupportEmail] = useState(platformSettings.supportEmail || '');

  const loadAll = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [uSnap, sSnap, pSnap, oSnap, rSnap, rpSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'stores'), limit(100))),
        getDocs(query(collection(db, 'products'), limit(150))),
        getDocs(query(collection(db, 'orders'), limit(100))),
        getDocs(query(collection(db, 'reviews'), limit(100))),
        getDocs(query(collection(db, 'reports'), limit(80))),
      ]);
      setAllUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      setAllStores(sSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Store, 'id'>) })));
      setAllProducts(pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
      setAllOrders(oSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })));
      setAllReviews(rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) })));
      setAllReports(rpSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) })));
    } catch (err) {
      console.warn('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<ShieldCheck className="w-7 h-7" />}
          title={t(lang, 'منطقة محمية للإدارة فقط', 'Administrator Access Required')}
          description={t(lang, 'لا تملك صلاحية الوصول إلى لوحة إدارة منصة محلّك.', 'You do not have permission to access the MAHLAK administrator dashboard.')}
          action={<LiquidButton variant="primary" onClick={() => navigate('/')}>{t(lang, 'العودة للرئيسية', 'Back Home')}</LiquidButton>}
        />
      </div>
    );
  }

  const toggleStoreStatus = async (store: Store) => {
    const next = store.status === 'active' ? 'suspended' : 'active';
    await updateDoc(doc(db, 'stores', store.id), { status: next, updatedAt: serverTimestamp() });
    await loadAll();
    await reloadCatalog();
    notify(
      next === 'suspended' ? t(lang, 'تم إيقاف المتجر', 'Store suspended') : t(lang, 'تم إعادة تفعيل المتجر', 'Store restored'),
      'info'
    );
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameAr.trim()) return;
    const slug = slugify(catNameEn || catNameAr);
    const id = slug.slice(0, 60);
    const cat: Category = {
      id,
      slug,
      nameAr: catNameAr.trim().slice(0, 100),
      nameEn: (catNameEn.trim() || catNameAr.trim()).slice(0, 100),
      iconName: 'LayoutGrid',
      sortOrder: categories.length + 1,
      isActive: true,
    };
    await setDoc(doc(db, 'categories', id), cat);
    setCatNameAr('');
    setCatNameEn('');
    await reloadCatalog();
    notify(t(lang, 'تم إضافة التصنيف', 'Category added'), 'success');
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteDoc(doc(db, 'categories', id));
    await reloadCatalog();
    notify(t(lang, 'تم حذف التصنيف', 'Category removed'), 'info');
  };

  const handleDeleteReview = async (id: string) => {
    await deleteDoc(doc(db, 'reviews', id));
    await loadAll();
    await reloadCatalog();
    notify(t(lang, 'تم حذف التقييم', 'Review deleted'), 'info');
  };

  const handleResolveReport = async (id: string) => {
    await updateDoc(doc(db, 'reports', id), { status: 'resolved' });
    await loadAll();
    notify(t(lang, 'تم إغلاق البلاغ', 'Report resolved'), 'success');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDoc(doc(db, 'platformSettings', 'general'), {
      id: 'general',
      announcementAr: annAr.trim().slice(0, 300),
      announcementEn: annEn.trim().slice(0, 300),
      androidAppUrl: androidUrl.trim().slice(0, 400),
      iosAppUrl: iosUrl.trim().slice(0, 400),
      supportEmail: supportEmail.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
    await reloadCatalog();
    notify(t(lang, 'تم حفظ إعدادات المنصة', 'Platform settings updated'), 'success');
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 page-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1E1C] inline-flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#8B6F3E]" />
            <span>{t(lang, 'لوحة إدارة محلّك', 'MAHLAK Admin Dashboard')}</span>
          </h1>
          <p className="text-xs text-[#5B645F] mt-1">{t(lang, 'صلاحية إشراف كاملة على المتاجر، التصنيفات، المراجعات، والبلاغات.', 'Protected oversight of stores, categories, reviews, and reports.')}</p>
        </div>
        <div className="flex gap-2">
          <LiquidButton variant="secondary" size="sm" onClick={seedDemoToFirestore}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t(lang, 'مزامنة التصنيفات الافتراضية', 'Sync Default Categories')}</span>
          </LiquidButton>
          <LiquidButton variant="glass" size="sm" onClick={loadAll} disabled={loading}>
            {t(lang, 'تحديث', 'Refresh')}
          </LiquidButton>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'overview' as const, label: t(lang, 'الإحصائيات', 'Overview'), icon: ShieldCheck },
          { id: 'stores' as const, label: t(lang, 'المتاجر', 'Stores'), icon: StoreIcon },
          { id: 'categories' as const, label: t(lang, 'التصنيفات', 'Categories'), icon: FolderTree },
          { id: 'users' as const, label: t(lang, 'المستخدمون', 'Users'), icon: Users },
          { id: 'reviews' as const, label: t(lang, 'التقييمات', 'Reviews'), icon: Package },
          { id: 'reports' as const, label: t(lang, 'البلاغات', 'Reports'), icon: Flag },
          { id: 'settings' as const, label: t(lang, 'إعدادات المنصة', 'Settings'), icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-[#0F4C3A] text-white' : 'glass-panel text-[#5B645F] hover:text-[#1A1E1C]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: t(lang, 'المستخدمون', 'Users'), val: allUsers.length },
            { label: t(lang, 'البائعون', 'Sellers'), val: allUsers.filter((u) => u.role === 'seller').length },
            { label: t(lang, 'المتاجر الحقيقية', 'Live Stores'), val: allStores.length },
            { label: t(lang, 'المنتجات الحقيقية', 'Live Products'), val: allProducts.length },
            { label: t(lang, 'الطلبات', 'Orders'), val: allOrders.length },
            { label: t(lang, 'بلاغات مفتوحة', 'Open Reports'), val: allReports.filter((r) => r.status === 'open').length },
          ].map((k, i) => (
            <div key={i} className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-[#5B645F]">{k.label}</div>
              <div className="text-2xl font-bold text-[#0F4C3A] mt-1 tabular-nums">{k.val}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'stores' && (
        <div className="glass-panel rounded-3xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F0ECE1]/70 text-xs text-[#5B645F]">
              <tr>
                <th className="text-start px-4 py-3">{t(lang, 'المتجر', 'Store')}</th>
                <th className="text-start px-4 py-3">{t(lang, 'المدينة', 'City')}</th>
                <th className="text-start px-4 py-3">{t(lang, 'الحالة', 'Status')}</th>
                <th className="text-end px-4 py-3">{t(lang, 'إجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F4C3A]/8">
              {allStores.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-xs text-[#5B645F]">{t(lang, 'لا توجد متاجر مسجلة في قاعدة البيانات بعد.', 'No database stores registered yet.')}</td></tr>
              ) : (
                allStores.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium">{lang === 'ar' ? s.nameAr : s.nameEn}</td>
                    <td className="px-4 py-3 text-xs text-[#5B645F]">{s.city}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span className={s.status === 'active' ? 'text-[#0F4C3A]' : 'text-[#9B2C2C]'}>
                        {s.status === 'active' ? t(lang, 'نشط', 'Active') : t(lang, 'موقوف', 'Suspended')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => toggleStoreStatus(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F0ECE1] hover:bg-[#E7E1D2] cursor-pointer"
                      >
                        {s.status === 'active' ? <Ban className="w-3.5 h-3.5 text-[#9B2C2C]" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C3A]" />}
                        <span>{s.status === 'active' ? t(lang, 'إيقاف', 'Suspend') : t(lang, 'تفعيل', 'Restore')}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-4">
          <form onSubmit={handleAddCategory} className="glass-panel rounded-3xl p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium mb-1">{t(lang, 'اسم التصنيف (عربي)', 'Category Name (AR)')}</label>
              <input value={catNameAr} onChange={(e) => setCatNameAr(e.target.value)} required className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium mb-1">{t(lang, 'اسم التصنيف (إنجليزي)', 'Category Name (EN)')}</label>
              <input value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} dir="ltr" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </div>
            <LiquidButton type="submit" variant="primary" size="md">
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'إضافة', 'Add')}</span>
            </LiquidButton>
          </form>

          <div className="glass-panel rounded-3xl overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-[#0F4C3A]/8">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium">{c.nameAr}</td>
                    <td className="px-4 py-3 text-xs text-[#5B645F]">{c.nameEn}</td>
                    <td className="px-4 py-3 text-end">
                      <button type="button" onClick={() => handleDeleteCategory(c.id)} className="p-2 text-[#9B2C2C] hover:bg-[#FDECEC] rounded-lg cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="glass-panel rounded-3xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F0ECE1]/70 text-xs text-[#5B645F]">
              <tr>
                <th className="text-start px-4 py-3">{t(lang, 'الاسم', 'Name')}</th>
                <th className="text-start px-4 py-3">{t(lang, 'البريد الإلكتروني', 'Email')}</th>
                <th className="text-start px-4 py-3">{t(lang, 'الدور', 'Role')}</th>
                <th className="text-start px-4 py-3">{t(lang, 'التاريخ', 'Joined')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F4C3A]/8">
              {allUsers.map((u) => (
                <tr key={u.uid}>
                  <td className="px-4 py-3 font-medium">{u.displayName}</td>
                  <td className="px-4 py-3 text-xs text-[#5B645F]" dir="ltr">{u.email}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#0F4C3A]">{u.role}</td>
                  <td className="px-4 py-3 text-xs text-[#5B645F]">{formatDate(u.createdAt, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {allReviews.length === 0 ? (
            <p className="glass-panel rounded-2xl p-6 text-sm text-[#5B645F]">{t(lang, 'لا توجد تقييمات في قاعدة البيانات بعد.', 'No database reviews yet.')}</p>
          ) : (
            allReviews.map((r) => (
              <div key={r.id} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#5B645F]">{r.authorName} · {r.rating}/5 · {formatDate(r.createdAt, lang)}</div>
                  <p className="text-sm text-[#1A1E1C] mt-1">{r.comment}</p>
                </div>
                <button type="button" onClick={() => handleDeleteReview(r.id)} className="p-2 text-[#9B2C2C] hover:bg-[#FDECEC] rounded-xl cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          {allReports.length === 0 ? (
            <p className="glass-panel rounded-2xl p-6 text-sm text-[#5B645F]">{t(lang, 'لا توجد بلاغات حالياً.', 'No reports right now.')}</p>
          ) : (
            allReports.map((rp) => (
              <div key={rp.id} className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#5B645F]">{rp.reporterName} · {rp.targetType}: {rp.targetId} · {rp.status}</div>
                  <p className="text-sm text-[#1A1E1C] mt-1">{rp.reason}</p>
                </div>
                {rp.status !== 'resolved' && (
                  <LiquidButton variant="primary" size="sm" onClick={() => handleResolveReport(rp.id)}>
                    {t(lang, 'إغلاق البلاغ', 'Resolve')}
                  </LiquidButton>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="glass-panel rounded-3xl p-6 sm:p-8 max-w-2xl space-y-4">
          <h2 className="text-lg font-semibold text-[#1A1E1C]">{t(lang, 'إعدادات المنصة العامة', 'Global Platform Settings')}</h2>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'بريد الدعم الفني', 'Support Email')}</label>
            <input value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} dir="ltr" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'رسالة الإعلان (عربي)', 'Announcement (AR)')}</label>
            <input value={annAr} onChange={(e) => setAnnAr(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'رسالة الإعلان (إنجليزي)', 'Announcement (EN)')}</label>
            <input value={annEn} onChange={(e) => setAnnEn(e.target.value)} dir="ltr" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'رابط Google Play الرسمي (لاحقاً)', 'Future Google Play URL')}</label>
            <input value={androidUrl} onChange={(e) => setAndroidUrl(e.target.value)} dir="ltr" placeholder="https://play.google.com/..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'رابط App Store الرسمي (لاحقاً)', 'Future App Store URL')}</label>
            <input value={iosUrl} onChange={(e) => setIosUrl(e.target.value)} dir="ltr" placeholder="https://apps.apple.com/..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <LiquidButton type="submit" variant="primary">{t(lang, 'حفظ الإعدادات', 'Save Settings')}</LiquidButton>
        </form>
      )}

      {allOrders.length > 0 && tab === 'overview' && (
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-[#1A1E1C]">{t(lang, 'أحدث الطلبات على المنصة', 'Recent Platform Orders')}</h3>
          <div className="divide-y divide-[#0F4C3A]/8">
            {allOrders.slice(0, 6).map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-[#0F4C3A]">{o.orderNumber}</span>
                <span className="text-[#5B645F]">{o.storeName}</span>
                <span className="tabular-nums font-semibold">{formatPriceJOD(o.totalPrice, lang)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
