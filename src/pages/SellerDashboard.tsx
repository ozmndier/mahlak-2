import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Package, ShoppingCart, Settings, BarChart3,
  Plus, Pencil, Trash2, Store as StoreIcon, ExternalLink, MessageSquare,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useApp } from '../context/AppContext';
import { ALLOWED_STORE_ACCENTS, Order, OrderStatus, Product, StoreAccent } from '../types';
import { EmptyState, GlassImage, LiquidButton } from '../components/UI';
import { Modal } from '../components/Modal';
import {
  IMG_HOME_STYLE, IMG_ROSE_BOUTIQUE, IMG_SWEET_HOUSE, IMG_TECH_CORNER, IMG_URBAN_WEAR,
} from '../data/demoData';
import {
  JORDAN_CITIES, ORDER_STATUS_LABELS, formatDate, formatPriceJOD, isValidImageUrl, safeId, slugify, t,
} from '../utils/helpers';

const SAMPLE_IMAGES = [IMG_SWEET_HOUSE, IMG_URBAN_WEAR, IMG_TECH_CORNER, IMG_ROSE_BOUTIQUE, IMG_HOME_STYLE];

export const SellerDashboard: React.FC = () => {
  const {
    lang, user, myStore, categories, products, reloadCatalog, openAuthModal, navigate, notify,
  } = useApp();

  const [section, setSection] = useState<'overview' | 'products' | 'orders' | 'settings' | 'analytics'>('overview');
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [pNameAr, setPNameAr] = useState('');
  const [pNameEn, setPNameEn] = useState('');
  const [pDescAr, setPDescAr] = useState('');
  const [pCatId, setPCatId] = useState('fashion');
  const [pPrice, setPPrice] = useState('25');
  const [pDiscount, setPDiscount] = useState('');
  const [pStock, setPStock] = useState('10');
  const [pImage, setPImage] = useState(SAMPLE_IMAGES[0]);
  const [pAvailable, setPAvailable] = useState(true);
  const [pTrending, setPTrending] = useState(false);
  const [pVariantInput, setPVariantInput] = useState('');
  const [busy, setBusy] = useState(false);

  // Store settings state
  const [sNameAr, setSNameAr] = useState('');
  const [sNameEn, setSNameEn] = useState('');
  const [sDescAr, setSDescAr] = useState('');
  const [sDescEn, setSDescEn] = useState('');
  const [sLogo, setSLogo] = useState('');
  const [sCover, setSCover] = useState('');
  const [sAccent, setSAccent] = useState<StoreAccent>('#0F4C3A');
  const [sPhone, setSPhone] = useState('');
  const [sWhatsapp, setSWhatsapp] = useState('');
  const [sCity, setSCity] = useState('عمّان');
  const [sHoursAr, setSHoursAr] = useState('');
  const [sDeliveryAr, setSDeliveryAr] = useState('');
  const [sPolicyAr, setSPolicyAr] = useState('');
  const [sInstagram, setSInstagram] = useState('');
  const [sOpen, setSOpen] = useState(true);

  useEffect(() => {
    if (myStore) {
      setSNameAr(myStore.nameAr);
      setSNameEn(myStore.nameEn);
      setSDescAr(myStore.descAr);
      setSDescEn(myStore.descEn);
      setSLogo(myStore.logoUrl || '');
      setSCover(myStore.coverUrl || '');
      setSAccent(myStore.themeAccent || '#0F4C3A');
      setSPhone(myStore.phone || '');
      setSWhatsapp(myStore.whatsapp || '');
      setSCity(myStore.city || 'عمّان');
      setSHoursAr(myStore.hoursAr || '');
      setSDeliveryAr(myStore.deliveryAr || '');
      setSPolicyAr(myStore.policyAr || '');
      setSInstagram(myStore.instagram || '');
      setSOpen(myStore.isOpen);
    }
  }, [myStore]);

  const loadOrders = async () => {
    if (!user?.uid) return;
    setLoadingOrders(true);
    try {
      const q = query(collection(db, 'orders'), where('sellerId', '==', user.uid), limit(80));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
      list.sort((a, b) => {
        const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return tb - ta;
      });
      setSellerOrders(list);
    } catch {
      setSellerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (myStore) loadOrders();
  }, [myStore?.id, user?.uid]);

  const storeProducts = useMemo(
    () => (myStore ? products.filter((p) => p.storeId === myStore.id) : []),
    [myStore, products]
  );

  // Metrics clearly distinguishing Actual Recorded Sales vs Estimated Revenue
  const metrics = useMemo(() => {
    const completed = sellerOrders.filter((o) => o.status === 'completed');
    const pending = sellerOrders.filter((o) => ['new', 'confirmed', 'preparing', 'shipped'].includes(o.status));
    const recordedSales = completed.reduce((s, o) => s + o.totalPrice, 0);
    const estimatedRevenue = pending.reduce((s, o) => s + o.totalPrice, 0);
    return {
      totalOrders: sellerOrders.length,
      pendingOrders: pending.length,
      completedOrders: completed.length,
      totalProducts: storeProducts.length,
      activeProducts: storeProducts.filter((p) => p.isAvailable && p.status === 'active').length,
      recordedSales,
      estimatedRevenue,
    };
  }, [sellerOrders, storeProducts]);

  const chartData = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      new: 0, confirmed: 0, preparing: 0, shipped: 0, completed: 0, cancelled: 0,
    };
    sellerOrders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return (Object.keys(counts) as OrderStatus[]).map((st) => ({
      name: lang === 'ar' ? ORDER_STATUS_LABELS[st].ar : ORDER_STATUS_LABELS[st].en,
      orders: counts[st],
    }));
  }, [sellerOrders, lang]);

  if (!user) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<StoreIcon className="w-7 h-7" />}
          title={t(lang, 'لوحة تحكم البائع', 'Seller Dashboard')}
          description={t(lang, 'سجّل الدخول بحساب Google للوصول إلى لوحة إدارة متجرك المجاني.', 'Sign in with Google to access your free store management dashboard.')}
          action={<LiquidButton variant="primary" size="lg" onClick={() => openAuthModal('seller')}>{t(lang, 'تسجيل الدخول / افتح متجرك', 'Sign In / Open Store')}</LiquidButton>}
        />
      </div>
    );
  }

  if (!myStore) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<StoreIcon className="w-7 h-7" />}
          title={t(lang, 'ليس لديك متجر بعد', 'You do not have a store yet')}
          description={t(lang, 'افتح متجرك المجاني الآن واستمتع بكافة أدوات إدارة المنتجات والطلبات والمحادثات دون أي رسوم.', 'Launch your free storefront in under a minute with full product, order, and messaging tools.')}
          action={<LiquidButton variant="primary" size="lg" onClick={() => openAuthModal('seller')}>{t(lang, 'إنشاء متجري المجاني', 'Create My Free Store')}</LiquidButton>}
        />
      </div>
    );
  }

  const openAddProduct = () => {
    setEditingProd(null);
    setPNameAr('');
    setPNameEn('');
    setPDescAr('');
    setPCatId(myStore.categoryId || 'fashion');
    setPPrice('20');
    setPDiscount('');
    setPStock('10');
    setPImage(SAMPLE_IMAGES[0]);
    setPAvailable(true);
    setPTrending(false);
    setPVariantInput('');
    setProdModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProd(p);
    setPNameAr(p.nameAr);
    setPNameEn(p.nameEn);
    setPDescAr(p.descAr);
    setPCatId(p.categoryId);
    setPPrice(String(p.price));
    setPDiscount(p.discountPrice ? String(p.discountPrice) : '');
    setPStock(String(p.stock));
    setPImage(p.images[0] || SAMPLE_IMAGES[0]);
    setPAvailable(p.isAvailable);
    setPTrending(Boolean(p.isTrending));
    setPVariantInput((p.variants || []).map((v) => v.labelAr).join(', '));
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(pPrice);
    const discNum = pDiscount.trim() ? Number(pDiscount) : undefined;
    const stockNum = Math.max(0, Math.floor(Number(pStock)));
    if (Number.isNaN(priceNum) || priceNum < 0) return;
    if (discNum !== undefined && (Number.isNaN(discNum) || discNum > priceNum)) {
      notify(t(lang, 'سعر الخصم يجب أن يكون أقل من السعر الأصلي', 'Discount price must be below original price'), 'error');
      return;
    }
    const cleanImg = isValidImageUrl(pImage.trim()) ? pImage.trim() : SAMPLE_IMAGES[0];
    const variants = pVariantInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12)
      .map((lbl, idx) => ({ id: `v-${idx}`, labelAr: lbl, labelEn: lbl, type: 'option' as const }));

    setBusy(true);
    try {
      const prodId = editingProd ? editingProd.id : safeId('prod');
      const payload: Record<string, unknown> = {
        categoryId: pCatId,
        nameAr: pNameAr.trim().slice(0, 160),
        nameEn: (pNameEn.trim() || pNameAr.trim()).slice(0, 160),
        descAr: pDescAr.trim().slice(0, 2000),
        descEn: pDescAr.trim().slice(0, 2000),
        price: priceNum,
        stock: stockNum,
        isAvailable: pAvailable && stockNum > 0,
        isTrending: pTrending,
        images: [cleanImg],
        variants,
        status: 'active',
        updatedAt: serverTimestamp(),
      };
      if (discNum !== undefined && discNum >= 0 && discNum < priceNum) {
        payload.discountPrice = discNum;
      }

      if (editingProd) {
        await updateDoc(doc(db, 'products', prodId), payload);
      } else {
        await setDoc(doc(db, 'products', prodId), {
          ...payload,
          id: prodId,
          storeId: myStore.id,
          ownerId: user.uid,
          isBestSeller: false,
          isDemo: false,
          viewsCount: 0,
          soldCount: 0,
          ratingAvg: 5,
          ratingCount: 0,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'stores', myStore.id), {
          productCount: storeProducts.length + 1,
          updatedAt: serverTimestamp(),
        });
      }
      setProdModalOpen(false);
      await reloadCatalog();
      notify(t(lang, 'تم حفظ المنتج بنجاح', 'Product saved successfully'), 'success');
    } catch {
      notify(t(lang, 'تعذر حفظ المنتج', 'Could not save product'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    try {
      await deleteDoc(doc(db, 'products', p.id));
      await updateDoc(doc(db, 'stores', myStore.id), {
        productCount: Math.max(0, storeProducts.length - 1),
        updatedAt: serverTimestamp(),
      });
      await reloadCatalog();
      notify(t(lang, 'تم حذف المنتج', 'Product deleted'), 'info');
    } catch {
      notify(t(lang, 'تعذر حذف المنتج', 'Could not delete product'), 'error');
    }
  };

  const handleUpdateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      // Notify customer
      if (order.customerId && order.customerId !== 'guest-demo') {
        const nid = safeId('ntf');
        await setDoc(doc(db, 'notifications', nid), {
          id: nid,
          userId: order.customerId,
          titleAr: `تحديث حالة الطلب ${order.orderNumber}`,
          titleEn: `Order ${order.orderNumber} Updated`,
          bodyAr: `الحالة الجديدة: ${ORDER_STATUS_LABELS[nextStatus].ar}`,
          bodyEn: `New status: ${ORDER_STATUS_LABELS[nextStatus].en}`,
          type: 'status',
          link: '/account',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
      await loadOrders();
      notify(t(lang, 'تم تحديث حالة الطلب وإشعار العميل', 'Order status updated'), 'success');
    } catch {
      notify(t(lang, 'تعذر تحديث الحالة (قد يكون الطلب مكتملاً أو ملغياً)', 'Could not update status'), 'error');
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateDoc(doc(db, 'stores', myStore.id), {
        slug: slugify(sNameEn || sNameAr) + '-' + myStore.id.slice(-4),
        nameAr: sNameAr.trim().slice(0, 120),
        nameEn: (sNameEn.trim() || sNameAr.trim()).slice(0, 120),
        descAr: sDescAr.trim().slice(0, 1000),
        descEn: (sDescEn.trim() || sDescAr.trim()).slice(0, 1000),
        logoUrl: isValidImageUrl(sLogo.trim()) ? sLogo.trim() : '',
        coverUrl: isValidImageUrl(sCover.trim()) ? sCover.trim() : '',
        themeAccent: sAccent,
        phone: sPhone.trim().slice(0, 40),
        whatsapp: sWhatsapp.replace(/[^\d]/g, '').slice(0, 40),
        city: sCity.trim().slice(0, 80),
        hoursAr: sHoursAr.trim().slice(0, 200),
        deliveryAr: sDeliveryAr.trim().slice(0, 300),
        policyAr: sPolicyAr.trim().slice(0, 500),
        instagram: sInstagram.trim().slice(0, 200),
        isOpen: sOpen,
        updatedAt: serverTimestamp(),
      });
      await reloadCatalog();
      notify(t(lang, 'تم حفظ إعدادات المتجر', 'Store settings saved'), 'success');
    } catch {
      notify(t(lang, 'تعذر حفظ الإعدادات', 'Could not save settings'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const sidebarItems = [
    { id: 'overview' as const, label: t(lang, 'نظرة عامة', 'Overview'), icon: LayoutDashboard },
    { id: 'products' as const, label: t(lang, 'المنتجات', 'Products'), icon: Package },
    { id: 'orders' as const, label: t(lang, 'الطلبات', 'Orders'), icon: ShoppingCart },
    { id: 'analytics' as const, label: t(lang, 'التحليلات', 'Analytics'), icon: BarChart3 },
    { id: 'settings' as const, label: t(lang, 'إعدادات المتجر', 'Store Settings'), icon: Settings },
  ];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 glass-panel-strong rounded-3xl p-4 lg:sticky lg:top-24 space-y-4">
          <div className="px-2 pb-3 border-b border-[#0F4C3A]/10">
            <h1 className="text-base font-bold text-[#1A1E1C] truncate">
              {lang === 'ar' ? myStore.nameAr : myStore.nameEn}
            </h1>
            <p className="text-xs text-[#5B645F] mt-0.5">
              {myStore.isOpen ? t(lang, 'متجر مفتوح · خطة مجانية', 'Open · Free Plan') : t(lang, 'متجر مغلق مؤقتاً', 'Temporarily closed')}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'bg-[#0F4C3A] text-white' : 'text-[#5B645F] hover:bg-[#0F4C3A]/6 hover:text-[#1A1E1C]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex flex-col gap-2 pt-3 border-t border-[#0F4C3A]/10">
            <LiquidButton variant="glass" size="sm" onClick={() => navigate(`/store/${myStore.slug}`)}>
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t(lang, 'عرض صفحة المتجر', 'View Public Store')}</span>
            </LiquidButton>
            <LiquidButton variant="ghost" size="sm" onClick={() => navigate('/messages')}>
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t(lang, 'رسائل العملاء', 'Messages')}</span>
            </LiquidButton>
          </div>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {section === 'overview' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: t(lang, 'إجمالي الطلبات', 'Total Orders'), val: String(metrics.totalOrders) },
                  { label: t(lang, 'طلبات قيد التنفيذ', 'Pending Orders'), val: String(metrics.pendingOrders) },
                  { label: t(lang, 'المنتجات النشطة', 'Active Products'), val: `${metrics.activeProducts}/${metrics.totalProducts}` },
                  { label: t(lang, 'المبيعات المسجلة فعلياً', 'Recorded Sales'), val: formatPriceJOD(metrics.recordedSales, lang) },
                ].map((kpi, i) => (
                  <div key={i} className="glass-panel rounded-2xl p-5">
                    <div className="text-xs text-[#5B645F] mb-1.5">{kpi.label}</div>
                    <div className="text-xl font-bold text-[#0F4C3A] tabular-nums">{kpi.val}</div>
                  </div>
                ))}
              </div>

              <div className="glass-panel rounded-3xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#1A1E1C]">{t(lang, 'ملخص الإيرادات (الفعلي مقابل التقديري)', 'Revenue Clarity (Recorded vs Estimated)')}</h2>
                    <p className="text-xs text-[#5B645F] mt-0.5">
                      {t(
                        lang,
                        `مبيعات مكتملة ومؤكدة: ${formatPriceJOD(metrics.recordedSales, lang)} · إيرادات تقديرية لطلبات قيد التنفيذ: ${formatPriceJOD(metrics.estimatedRevenue, lang)}`,
                        `Completed recorded sales: ${formatPriceJOD(metrics.recordedSales, lang)} · Pending estimated revenue: ${formatPriceJOD(metrics.estimatedRevenue, lang)}`
                      )}
                    </p>
                  </div>
                  <LiquidButton variant="primary" size="sm" onClick={openAddProduct}>
                    <Plus className="w-4 h-4" />
                    <span>{t(lang, 'إضافة منتج', 'Add Product')}</span>
                  </LiquidButton>
                </div>

                <div className="h-[240px] w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,76,58,0.08)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5B645F' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B645F' }} />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#0F4C3A" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {section === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#1A1E1C]">
                  {t(lang, 'إدارة المنتجات', 'Manage Products')} ({storeProducts.length})
                </h2>
                <LiquidButton variant="primary" size="sm" onClick={openAddProduct}>
                  <Plus className="w-4 h-4" />
                  <span>{t(lang, 'منتج جديد', 'New Product')}</span>
                </LiquidButton>
              </div>

              {storeProducts.length === 0 ? (
                <EmptyState
                  icon={<Package className="w-7 h-7" />}
                  title={t(lang, 'لا توجد منتجات في متجرك بعد', 'No products listed yet')}
                  description={t(lang, 'أضف أول منتج ليظهر مباشرة في السوق وصفحة متجرك.', 'Add your first product so shoppers can discover and order it.')}
                  action={<LiquidButton variant="primary" onClick={openAddProduct}>{t(lang, 'إضافة أول منتج', 'Add First Product')}</LiquidButton>}
                />
              ) : (
                <div className="glass-panel rounded-3xl overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F0ECE1]/70 text-xs text-[#5B645F]">
                      <tr>
                        <th className="text-start px-4 py-3 font-semibold">{t(lang, 'المنتج', 'Product')}</th>
                        <th className="text-start px-4 py-3 font-semibold">{t(lang, 'السعر', 'Price')}</th>
                        <th className="text-start px-4 py-3 font-semibold">{t(lang, 'المخزون', 'Stock')}</th>
                        <th className="text-start px-4 py-3 font-semibold">{t(lang, 'الحالة', 'Status')}</th>
                        <th className="text-end px-4 py-3 font-semibold">{t(lang, 'إجراءات', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0F4C3A]/8">
                      {storeProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F7F6F2]/60">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#EFECE4] shrink-0">
                                <GlassImage src={p.images[0]} alt={p.nameAr} className="w-full h-full object-cover" />
                              </div>
                              <span className="font-medium text-[#1A1E1C] truncate max-w-[180px]">
                                {lang === 'ar' ? p.nameAr : p.nameEn}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 tabular-nums font-semibold text-[#0F4C3A]">
                            {formatPriceJOD(p.discountPrice ?? p.price, lang)}
                          </td>
                          <td className="px-4 py-3 tabular-nums">{p.stock}</td>
                          <td className="px-4 py-3 text-xs">
                            <span className={p.isAvailable ? 'text-[#0F4C3A] font-semibold' : 'text-[#9B2C2C] font-semibold'}>
                              {p.isAvailable ? t(lang, 'متاح', 'Available') : t(lang, 'غير متاح', 'Unavailable')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-end">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                className="p-2 rounded-lg hover:bg-[#EAF2EF] text-[#0F4C3A] cursor-pointer"
                                aria-label="Edit"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p)}
                                className="p-2 rounded-lg hover:bg-[#FDECEC] text-[#9B2C2C] cursor-pointer"
                                aria-label="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {section === 'orders' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#1A1E1C]">
                {t(lang, 'طلبات المتجر', 'Store Orders')} ({sellerOrders.length})
              </h2>
              {loadingOrders ? (
                <div className="glass-panel rounded-3xl p-8 text-center text-sm text-[#5B645F]">{t(lang, 'جاري التحميل...', 'Loading...')}</div>
              ) : sellerOrders.length === 0 ? (
                <EmptyState
                  icon={<ShoppingCart className="w-7 h-7" />}
                  title={t(lang, 'لا توجد طلبات واردة بعد', 'No incoming orders yet')}
                  description={t(lang, 'عند قيام عميل بالطلب من متجرك سيظهر هنا لتحديث حالته والتواصل معه.', 'Customer orders for your store will appear here for confirmation and fulfillment.')}
                />
              ) : (
                <div className="space-y-4">
                  {sellerOrders.map((ord) => (
                    <div key={ord.id} className="glass-panel rounded-3xl p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono text-sm font-bold text-[#0F4C3A]">{ord.orderNumber}</span>
                          <span className="text-xs text-[#5B645F] ms-2">{formatDate(ord.createdAt, lang)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-sm tabular-nums">{formatPriceJOD(ord.totalPrice, lang)}</span>
                          <select
                            value={ord.status}
                            disabled={ord.status === 'completed' || ord.status === 'cancelled'}
                            onChange={(e) => handleUpdateOrderStatus(ord, e.target.value as OrderStatus)}
                            className="glass-input rounded-xl px-3 py-1.5 text-xs font-semibold"
                          >
                            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                              <option key={st} value={st}>{lang === 'ar' ? ORDER_STATUS_LABELS[st].ar : ORDER_STATUS_LABELS[st].en}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <p className="text-xs text-[#5B645F]">
                        <strong className="text-[#1A1E1C]">{ord.customerName}</strong> · {ord.phone} · {ord.city} — {ord.address}
                      </p>
                      <div className="text-xs text-[#1A1E1C] space-y-1">
                        {ord.items.map((item, i) => (
                          <div key={i}>{item.quantity}× {lang === 'ar' ? item.nameAr : item.nameEn}</div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'analytics' && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-[#1A1E1C]">{t(lang, 'تحليلات الأداء', 'Performance Analytics')}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="glass-panel rounded-3xl p-6">
                  <div className="text-xs text-[#5B645F]">{t(lang, 'المبيعات المسجلة فعلياً (طلبات مكتملة)', 'Actual Recorded Sales (Completed)')}</div>
                  <div className="text-2xl font-bold text-[#0F4C3A] mt-2 tabular-nums">{formatPriceJOD(metrics.recordedSales, lang)}</div>
                </div>
                <div className="glass-panel rounded-3xl p-6">
                  <div className="text-xs text-[#5B645F]">{t(lang, 'الإيرادات التقديرية (طلبات قيد المعالجة)', 'Estimated Revenue (In Progress)')}</div>
                  <div className="text-2xl font-bold text-[#8B6F3E] mt-2 tabular-nums">{formatPriceJOD(metrics.estimatedRevenue, lang)}</div>
                </div>
              </div>
              <div className="glass-panel rounded-3xl p-6">
                <h3 className="text-sm font-semibold text-[#1A1E1C] mb-4">{t(lang, 'توزيع الطلبات حسب الحالة', 'Orders by Status')}</h3>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,76,58,0.08)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#B59454" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {section === 'settings' && (
            <form onSubmit={handleSaveStoreSettings} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#1A1E1C]">{t(lang, 'إعدادات المتجر والتصميم', 'Store Settings & Branding')}</h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={sOpen} onChange={(e) => setSOpen(e.target.checked)} className="accent-[#0F4C3A] w-4 h-4" />
                  <span>{sOpen ? t(lang, 'مفتوح الآن', 'Open Now') : t(lang, 'مغلق', 'Closed')}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'اسم المتجر (عربي)', 'Store Name (AR)')}</label>
                  <input value={sNameAr} onChange={(e) => setSNameAr(e.target.value)} maxLength={120} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'اسم المتجر (إنجليزي)', 'Store Name (EN)')}</label>
                  <input value={sNameEn} onChange={(e) => setSNameEn(e.target.value)} maxLength={120} dir="ltr" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'رابط صورة الغلاف (HTTPS)', 'Cover Image URL')}</label>
                  <input value={sCover} onChange={(e) => setSCover(e.target.value)} dir="ltr" placeholder="https://..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'رابط الشعار (HTTPS)', 'Logo URL')}</label>
                  <input value={sLogo} onChange={(e) => setSLogo(e.target.value)} dir="ltr" placeholder="https://..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-2">{t(lang, 'لون هوية المتجر', 'Safe Theme Accent')}</label>
                <div className="flex flex-wrap gap-2">
                  {ALLOWED_STORE_ACCENTS.map((acc) => (
                    <button
                      key={acc.value}
                      type="button"
                      onClick={() => setSAccent(acc.value)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 border cursor-pointer ${
                        sAccent === acc.value ? 'border-[#1A1E1C] bg-white shadow-sm' : 'border-transparent bg-[#F0ECE1]/70'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full" style={{ backgroundColor: acc.value }} />
                      <span>{lang === 'ar' ? acc.labelAr : acc.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{t(lang, 'وصف المتجر', 'Store Description')}</label>
                <textarea rows={3} value={sDescAr} onChange={(e) => setSDescAr(e.target.value)} maxLength={1000} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'المدينة', 'City')}</label>
                  <select value={sCity} onChange={(e) => setSCity(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm">
                    {JORDAN_CITIES.map((c) => <option key={c.en} value={lang === 'ar' ? c.ar : c.en}>{lang === 'ar' ? c.ar : c.en}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'الهاتف', 'Phone')}</label>
                  <input value={sPhone} onChange={(e) => setSPhone(e.target.value)} dir="ltr" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'واتساب (أرقام دولية)', 'WhatsApp Digits')}</label>
                  <input value={sWhatsapp} onChange={(e) => setSWhatsapp(e.target.value)} dir="ltr" placeholder="96279..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'ساعات العمل', 'Opening Hours')}</label>
                  <input value={sHoursAr} onChange={(e) => setSHoursAr(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t(lang, 'رابط إنستغرام', 'Instagram URL')}</label>
                  <input value={sInstagram} onChange={(e) => setSInstagram(e.target.value)} dir="ltr" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{t(lang, 'معلومات التوصيل', 'Delivery Information')}</label>
                <input value={sDeliveryAr} onChange={(e) => setSDeliveryAr(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{t(lang, 'سياسة الاستبدال والإرجاع', 'Store Policy')}</label>
                <textarea rows={2} value={sPolicyAr} onChange={(e) => setSPolicyAr(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
              </div>

              <LiquidButton type="submit" variant="primary" disabled={busy}>
                {busy ? t(lang, 'جاري الحفظ...', 'Saving...') : t(lang, 'حفظ إعدادات المتجر', 'Save Store Settings')}
              </LiquidButton>
            </form>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProd ? t(lang, 'تعديل المنتج', 'Edit Product') : t(lang, 'إضافة منتج جديد', 'Add New Product')}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'اسم المنتج (عربي) *', 'Product Name (AR) *')}</label>
              <input required value={pNameAr} onChange={(e) => setPNameAr(e.target.value)} maxLength={160} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'اسم المنتج (إنجليزي)', 'Product Name (EN)')}</label>
              <input value={pNameEn} onChange={(e) => setPNameEn(e.target.value)} maxLength={160} dir="ltr" className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'وصف المنتج', 'Description')}</label>
            <textarea rows={2} value={pDescAr} onChange={(e) => setPDescAr(e.target.value)} maxLength={2000} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium mb-1">{t(lang, 'التصنيف', 'Category')}</label>
              <select value={pCatId} onChange={(e) => setPCatId(e.target.value)} className="w-full glass-input rounded-xl px-2.5 py-2 text-xs">
                {categories.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameEn}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'السعر (د.أ)', 'Price (JOD)')}</label>
              <input type="number" step="0.01" min="0" required value={pPrice} onChange={(e) => setPPrice(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'بعد الخصم', 'Discount')}</label>
              <input type="number" step="0.01" min="0" value={pDiscount} onChange={(e) => setPDiscount(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t(lang, 'الكمية', 'Stock')}</label>
              <input type="number" min="0" required value={pStock} onChange={(e) => setPStock(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'رابط صورة المنتج', 'Product Image URL')}</label>
            <input value={pImage} onChange={(e) => setPImage(e.target.value)} dir="ltr" className="w-full glass-input rounded-xl px-3 py-2 text-sm mb-2" />
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {SAMPLE_IMAGES.map((img, i) => (
                <button key={i} type="button" onClick={() => setPImage(img)} className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${pImage === img ? 'border-[#0F4C3A]' : 'border-transparent'}`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">{t(lang, 'الخيارات / المقاسات (مفصولة بفاصلة)', 'Variants (comma-separated)')}</label>
            <input value={pVariantInput} onChange={(e) => setPVariantInput(e.target.value)} placeholder={t(lang, 'مثال: صغير, وسط, كبير', 'e.g. Small, Medium, Large')} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pAvailable} onChange={(e) => setPAvailable(e.target.checked)} className="accent-[#0F4C3A]" />
              <span>{t(lang, 'متاح للبيع', 'Available for sale')}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pTrending} onChange={(e) => setPTrending(e.target.checked)} className="accent-[#0F4C3A]" />
              <span>{t(lang, 'تمييز في الرائج', 'Feature as trending')}</span>
            </label>
          </div>

          <LiquidButton type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? t(lang, 'جاري الحفظ...', 'Saving...') : t(lang, 'حفظ المنتج', 'Save Product')}
          </LiquidButton>
        </form>
      </Modal>
    </div>
  );
};
