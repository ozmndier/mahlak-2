import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAPPED_ADMIN_EMAIL,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../firebase/config';
import {
  CartItem,
  Category,
  Language,
  NotificationItem,
  Order,
  OrderItem,
  PaymentMethod,
  PlatformSettings,
  Product,
  Review,
  Store,
  UserProfile,
} from '../types';
import { DEMO_PRODUCTS, DEMO_REVIEWS, DEMO_STORES, INITIAL_CATEGORIES } from '../data/demoData';
import { safeId, slugify, t } from '../utils/helpers';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  route: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;

  // Auth
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isSeller: boolean;
  myStore: Store | null;
  authModalOpen: boolean;
  authModalMode: 'login' | 'seller';
  openAuthModal: (mode?: 'login' | 'seller') => void;
  closeAuthModal: () => void;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  createSellerStore: (input: {
    nameAr: string;
    nameEn: string;
    categoryId: string;
    descAr: string;
    descEn: string;
    phone: string;
    city: string;
    whatsapp?: string;
  }) => Promise<Store | null>;

  // Data
  loadingCatalog: boolean;
  categories: Category[];
  stores: Store[];
  products: Product[];
  reviews: Review[];
  platformSettings: PlatformSettings;
  reloadCatalog: () => Promise<void>;
  seedDemoToFirestore: () => Promise<void>;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, store: Store, quantity?: number, variantLabel?: string, priceDelta?: number) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  clearStoreFromCart: (storeId: string) => void;

  // Favorites
  favoriteProductIds: string[];
  favoriteStoreIds: string[];
  toggleFavorite: (itemType: 'product' | 'store', itemId: string) => Promise<void>;

  // Orders
  guestDemoOrders: Order[];
  createOrderGroup: (payload: {
    storeId: string;
    sellerId: string;
    storeName: string;
    customerName: string;
    phone: string;
    city: string;
    address: string;
    notes: string;
    paymentMethod: PaymentMethod;
    items: OrderItem[];
    totalPrice: number;
    isDemoStore: boolean;
  }) => Promise<Order>;

  // Notifications
  notifications: NotificationItem[];
  unreadNotifications: number;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Messaging shortcut
  openConversationWithSeller: (store: Store, product?: Product) => void;
  pendingChatTarget: { storeId: string; sellerId: string; storeName: string; productId?: string; productTitle?: string } | null;
  clearPendingChatTarget: () => void;

  // Toasts
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const CART_KEY = 'mahlak_cart_v1';
const LANG_KEY = 'mahlak_lang_v1';
const FAV_P_KEY = 'mahlak_fav_products_v1';
const FAV_S_KEY = 'mahlak_fav_stores_v1';
const GUEST_ORDERS_KEY = 'mahlak_guest_orders_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = readStorage<string>(LANG_KEY, 'ar');
    return saved === 'en' ? 'en' : 'ar';
  });

  const [locationState, setLocationState] = useState<{ path: string; search: string }>(() => ({
    path: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdminFlag, setIsAdminFlag] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'seller'>('login');

  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [remoteCategories, setRemoteCategories] = useState<Category[]>([]);
  const [remoteStores, setRemoteStores] = useState<Store[]>([]);
  const [remoteProducts, setRemoteProducts] = useState<Product[]>([]);
  const [remoteReviews, setRemoteReviews] = useState<Review[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    id: 'general',
    supportEmail: 'support@mahlak.app',
    supportWhatsapp: '962790001001',
    announcementAr: 'منصة محلّك مجانية بالكامل للبائعين والمتسوقين — افتح متجرك الآن بدون أي رسوم.',
    announcementEn: 'MAHLAK is completely free for sellers and shoppers — open your store with zero fees.',
  });

  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(CART_KEY, []));
  const [favoriteProductIds, setFavoriteProductIds] = useState<string[]>(() => readStorage<string[]>(FAV_P_KEY, []));
  const [favoriteStoreIds, setFavoriteStoreIds] = useState<string[]>(() => readStorage<string[]>(FAV_S_KEY, []));
  const [guestDemoOrders, setGuestDemoOrders] = useState<Order[]>(() => readStorage<Order[]>(GUEST_ORDERS_KEY, []));
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [pendingChatTarget, setPendingChatTarget] = useState<AppContextValue['pendingChatTarget']>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  // Sync HTML lang/dir/title
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(LANG_KEY, JSON.stringify(lang));
    document.title =
      lang === 'ar'
        ? 'محلّك | MAHLAK – سوق المتاجر المحلية المتعدد'
        : 'MAHLAK | محلّك – Multi-Vendor Local Marketplace';
  }, [lang]);

  const setLang = useCallback((next: Language) => setLangState(next), []);
  const toggleLang = useCallback(() => setLangState((prev) => (prev === 'ar' ? 'en' : 'ar')), []);

  // Persist cart & guest favorites/orders
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(FAV_P_KEY, JSON.stringify(favoriteProductIds));
  }, [favoriteProductIds]);

  useEffect(() => {
    localStorage.setItem(FAV_S_KEY, JSON.stringify(favoriteStoreIds));
  }, [favoriteStoreIds]);

  useEffect(() => {
    localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(guestDemoOrders));
  }, [guestDemoOrders]);

  // History router
  useEffect(() => {
    const onPop = () => {
      setLocationState({ path: window.location.pathname || '/', search: window.location.search || '' });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    const [rawPath, rawSearch] = to.split('?');
    const path = rawPath || '/';
    const search = rawSearch ? `?${rawSearch}` : '';
    if (window.location.pathname !== path || window.location.search !== search) {
      window.history.pushState({}, '', `${path}${search}`);
    }
    setLocationState({ path, search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const searchParams = useMemo(() => new URLSearchParams(locationState.search), [locationState.search]);

  // Startup connection validation
  useEffect(() => {
    testConnection();
  }, []);

  // Load public catalog (categories, active stores, active products, reviews, settings)
  const reloadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [catSnap, storeSnap, prodSnap, revSnap, setSnap] = await Promise.all([
        getDocs(query(collection(db, 'categories'), where('isActive', '==', true), limit(50))),
        getDocs(query(collection(db, 'stores'), where('status', '==', 'active'), limit(60))),
        getDocs(query(collection(db, 'products'), where('status', '==', 'active'), limit(120))),
        getDocs(query(collection(db, 'reviews'), where('rating', '>=', 1), limit(100))),
        getDocs(query(collection(db, 'platformSettings'), limit(5))),
      ]);

      setRemoteCategories(catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) })));
      setRemoteStores(storeSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Store, 'id'>) })));
      setRemoteProducts(prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
      setRemoteReviews(revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) })));

      const general = setSnap.docs.find((d) => d.id === 'general');
      if (general) {
        setPlatformSettings({ id: general.id, ...(general.data() as Omit<PlatformSettings, 'id'>) });
      }
    } catch (err) {
      // Quietly fall back to demo catalog if offline or rules not yet initialized
      console.warn('Catalog load fallback to demo data:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    reloadCatalog();
  }, [reloadCatalog]);

  // Merge remote Firestore data with Demo Data so visitors always experience a full market
  const categories = useMemo(() => {
    const map = new Map<string, Category>();
    INITIAL_CATEGORIES.forEach((c) => map.set(c.id, c));
    remoteCategories.forEach((c) => map.set(c.id, c));
    return Array.from(map.values())
      .filter((c) => c.isActive)
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  }, [remoteCategories]);

  const stores = useMemo(() => {
    const map = new Map<string, Store>();
    DEMO_STORES.forEach((s) => map.set(s.id, s));
    remoteStores.forEach((s) => map.set(s.id, s));
    return Array.from(map.values());
  }, [remoteStores]);

  const products = useMemo(() => {
    const map = new Map<string, Product>();
    DEMO_PRODUCTS.forEach((p) => map.set(p.id, p));
    remoteProducts.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [remoteProducts]);

  const reviews = useMemo(() => {
    const map = new Map<string, Review>();
    DEMO_REVIEWS.forEach((r) => map.set(r.id, r));
    remoteReviews.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [remoteReviews]);

  // Load/Create user profile on Auth change
  const loadOrCreateProfile = useCallback(async (u: User) => {
    const isBootstrapAdmin =
      u.emailVerified && u.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    let adminExists = false;
    try {
      const adminDoc = await getDoc(doc(db, 'admins', u.uid));
      adminExists = adminDoc.exists();
    } catch {
      adminExists = false;
    }
    setIsAdminFlag(isBootstrapAdmin || adminExists);

    const userRef = doc(db, 'users', u.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const newProfile: UserProfile = {
          uid: u.uid,
          displayName: (u.displayName || u.email?.split('@')[0] || 'MAHLAK User').slice(0, 120),
          email: (u.email || '').slice(0, 200),
          photoURL: (u.photoURL || '').slice(0, 600),
          phone: '',
          city: 'عمّان',
          address: '',
          role: isBootstrapAdmin ? 'admin' : 'customer',
          language: lang,
          notificationsEnabled: true,
          isSuspended: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile({ ...newProfile, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${u.uid}`);
    }
  }, [lang]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          await loadOrCreateProfile(u);
        } catch {
          // Error already logged with context
        }
      } else {
        setProfile(null);
        setIsAdminFlag(false);
        setNotifications([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadOrCreateProfile]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (snap.exists()) {
      setProfile(snap.data() as UserProfile);
    }
  }, []);

  // Live notifications listener when authenticated
  useEffect(() => {
    if (!authReady || !user?.uid) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }))
          .sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
            const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
            return tb - ta;
          });
        setNotifications(items);
      },
      (err) => {
        console.warn('Notifications listener error:', err);
      }
    );
    return unsub;
  }, [authReady, user?.uid]);

  // Load user's Firestore favorites once signed in
  useEffect(() => {
    if (!authReady || !user?.uid) return;
    const q = query(collection(db, 'favorites'), where('userId', '==', user.uid), limit(100));
    getDocs(q)
      .then((snap) => {
        const pIds: string[] = [];
        const sIds: string[] = [];
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data.itemType === 'product') pIds.push(data.itemId);
          if (data.itemType === 'store') sIds.push(data.itemId);
        });
        if (pIds.length > 0) setFavoriteProductIds((prev) => Array.from(new Set([...prev, ...pIds])));
        if (sIds.length > 0) setFavoriteStoreIds((prev) => Array.from(new Set([...prev, ...sIds])));
      })
      .catch(() => {});
  }, [authReady, user?.uid]);

  const isAdmin = isAdminFlag || profile?.role === 'admin';
  const myStore = useMemo(
    () => (user ? stores.find((s) => s.ownerId === user.uid) ?? null : null),
    [stores, user]
  );
  const isSeller = Boolean(myStore || profile?.role === 'seller' || isAdmin);

  const openAuthModal = useCallback((mode: 'login' | 'seller' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const loginWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify(t(lang, 'تم تسجيل الدخول بنجاح', 'Signed in successfully'), 'success');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        notify(t(lang, 'تعذر تسجيل الدخول، يرجى المحاولة مرة أخرى.', 'Could not sign in. Please try again.'), 'error');
      }
      return false;
    }
  }, [lang, notify]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdminFlag(false);
    notify(t(lang, 'تم تسجيل الخروج', 'Signed out'), 'info');
    navigate('/');
  }, [lang, navigate, notify]);

  const createSellerStore = useCallback(
    async (input: {
      nameAr: string;
      nameEn: string;
      categoryId: string;
      descAr: string;
      descEn: string;
      phone: string;
      city: string;
      whatsapp?: string;
    }): Promise<Store | null> => {
      if (!auth.currentUser) {
        notify(t(lang, 'يرجى تسجيل الدخول أولاً', 'Please sign in first'), 'error');
        return null;
      }
      const uid = auth.currentUser.uid;
      const storeId = safeId('store');
      const slug = `${slugify(input.nameEn || input.nameAr)}-${storeId.slice(-4)}`;
      const newStore: Store = {
        id: storeId,
        slug,
        ownerId: uid,
        ownerName: (profile?.displayName || auth.currentUser.displayName || 'Seller').slice(0, 120),
        nameAr: input.nameAr.trim().slice(0, 120),
        nameEn: (input.nameEn.trim() || input.nameAr.trim()).slice(0, 120),
        descAr: input.descAr.trim().slice(0, 1000),
        descEn: (input.descEn.trim() || input.descAr.trim()).slice(0, 1000),
        categoryId: input.categoryId,
        logoUrl: '',
        coverUrl: '',
        themeAccent: '#0F4C3A',
        phone: input.phone.trim().slice(0, 40),
        whatsapp: (input.whatsapp || input.phone).replace(/[^\d]/g, '').slice(0, 40),
        city: input.city.trim().slice(0, 80),
        hoursAr: 'يومياً 9:00 صباحاً – 9:00 مساءً',
        hoursEn: 'Daily 9:00 AM – 9:00 PM',
        deliveryAr: 'توصيل لجميع مناطق المدينة خلال 24 ساعة.',
        deliveryEn: 'City-wide delivery within 24 hours.',
        policyAr: 'الاستبدال خلال 7 أيام حسب حالة المنتج.',
        policyEn: 'Exchanges accepted within 7 days in original condition.',
        instagram: '',
        facebook: '',
        isOpen: true,
        status: 'active',
        isFeatured: false,
        isPopular: false,
        isDemo: false,
        ratingAvg: 5,
        ratingCount: 0,
        productCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'stores', storeId), newStore);
        const userRef = doc(db, 'users', uid);
        if (profile && profile.role === 'customer') {
          await updateDoc(userRef, {
            role: 'seller',
            storeId,
            updatedAt: serverTimestamp(),
          });
        }
        await reloadCatalog();
        await refreshProfile();
        notify(t(lang, 'تم إنشاء متجرك المجاني بنجاح!', 'Your free store is live!'), 'success');
        return { ...newStore, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `stores/${storeId}`);
      }
    },
    [lang, notify, profile, refreshProfile, reloadCatalog]
  );

  // Admin explicit demo seeding (bounded, user-triggered)
  const seedDemoToFirestore = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      INITIAL_CATEGORIES.slice(0, 11).forEach((cat) => {
        batch.set(doc(db, 'categories', cat.id), cat, { merge: true });
      });
      await batch.commit();
      await reloadCatalog();
      notify(t(lang, 'تمت مزامنة التصنيفات الافتراضية في قاعدة البيانات.', 'Default categories synced to database.'), 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'categories');
    }
  }, [isAdmin, lang, notify, reloadCatalog]);

  // Cart actions
  const addToCart = useCallback(
    (product: Product, store: Store, quantity = 1, variantLabel?: string, priceDelta = 0) => {
      if (!product.isAvailable || product.stock <= 0) {
        notify(t(lang, 'هذا المنتج غير متوفر حالياً', 'This product is currently unavailable'), 'error');
        return;
      }
      const key = `${product.id}__${variantLabel || 'default'}`;
      const unitPrice = (product.discountPrice ?? product.price) + priceDelta;
      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) => (item.key === key ? { ...item, quantity: nextQty } : item));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            storeId: store.id,
            sellerId: store.ownerId,
            storeNameAr: store.nameAr,
            storeNameEn: store.nameEn,
            storeWhatsapp: store.whatsapp,
            nameAr: product.nameAr,
            nameEn: product.nameEn,
            image: product.images[0] || store.coverUrl || '',
            price: unitPrice,
            originalPrice: product.discountPrice ? product.price + priceDelta : undefined,
            variantLabel,
            quantity: Math.min(product.stock, quantity),
            maxStock: product.stock,
            isAvailable: product.isAvailable,
          },
        ];
      });
      notify(t(lang, 'تمت إضافة المنتج إلى السلة', 'Added to your cart'), 'success');
    },
    [lang, notify]
  );

  const updateCartQty = useCallback((key: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: Math.max(0, Math.min(item.maxStock, quantity)) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);
  const clearStoreFromCart = useCallback((storeId: string) => {
    setCart((prev) => prev.filter((item) => item.storeId !== storeId));
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.quantity, 0), [cart]);

  // Favorites
  const toggleFavorite = useCallback(
    async (itemType: 'product' | 'store', itemId: string) => {
      const list = itemType === 'product' ? favoriteProductIds : favoriteStoreIds;
      const setter = itemType === 'product' ? setFavoriteProductIds : setFavoriteStoreIds;
      const exists = list.includes(itemId);
      const next = exists ? list.filter((id) => id !== itemId) : [...list, itemId];
      setter(next);

      if (auth.currentUser) {
        const favId = `${auth.currentUser.uid}_${itemType}_${itemId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        try {
          if (exists) {
            await deleteDoc(doc(db, 'favorites', favId));
          } else {
            await setDoc(doc(db, 'favorites', favId), {
              id: favId,
              userId: auth.currentUser.uid,
              itemType,
              itemId,
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('Favorite sync error:', err);
        }
      }
      notify(
        exists
          ? t(lang, 'تمت الإزالة من المفضلة', 'Removed from favorites')
          : t(lang, 'تم الحفظ في المفضلة', 'Saved to favorites'),
        'info'
      );
    },
    [favoriteProductIds, favoriteStoreIds, lang, notify]
  );

  // Order creation (Firestore for signed-in users + demo fallback for unauthenticated preview)
  const createOrderGroup = useCallback(
    async (payload: {
      storeId: string;
      sellerId: string;
      storeName: string;
      customerName: string;
      phone: string;
      city: string;
      address: string;
      notes: string;
      paymentMethod: PaymentMethod;
      items: OrderItem[];
      totalPrice: number;
      isDemoStore: boolean;
    }): Promise<Order> => {
      const orderId = safeId('ord');
      const orderNumber = `MHL-${Math.floor(100000 + Math.random() * 899999)}`;

      if (!auth.currentUser) {
        const demoOrder: Order = {
          id: orderId,
          orderNumber,
          customerId: 'guest-demo',
          sellerId: payload.sellerId,
          storeId: payload.storeId,
          storeName: payload.storeName,
          customerName: payload.customerName,
          phone: payload.phone,
          city: payload.city,
          address: payload.address,
          notes: payload.notes,
          paymentMethod: payload.paymentMethod,
          items: payload.items,
          totalPrice: payload.totalPrice,
          status: 'new',
          isDemo: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setGuestDemoOrders((prev) => [demoOrder, ...prev].slice(0, 20));
        clearStoreFromCart(payload.storeId);
        return demoOrder;
      }

      const orderDoc = {
        id: orderId,
        orderNumber,
        customerId: auth.currentUser.uid,
        sellerId: payload.sellerId,
        storeId: payload.storeId,
        storeName: payload.storeName.slice(0, 160),
        customerName: payload.customerName.trim().slice(0, 120),
        phone: payload.phone.trim().slice(0, 40),
        city: payload.city.trim().slice(0, 80),
        address: payload.address.trim().slice(0, 400),
        notes: payload.notes.trim().slice(0, 500),
        paymentMethod: payload.paymentMethod,
        items: payload.items.slice(0, 30),
        totalPrice: Number(payload.totalPrice.toFixed(2)),
        status: 'new' as const,
        isDemo: payload.isDemoStore,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'orders', orderId), orderDoc);
        // Real notification to seller if not a demo placeholder owner
        if (!payload.sellerId.startsWith('demo-owner-')) {
          const notifId = safeId('ntf');
          await setDoc(doc(db, 'notifications', notifId), {
            id: notifId,
            userId: payload.sellerId,
            titleAr: `طلب جديد #${orderNumber}`,
            titleEn: `New Order #${orderNumber}`,
            bodyAr: `من ${payload.customerName} بقيمة ${payload.totalPrice.toFixed(2)} د.أ`,
            bodyEn: `From ${payload.customerName} for ${payload.totalPrice.toFixed(2)} JOD`,
            type: 'order',
            link: '/seller/dashboard',
            isRead: false,
            createdAt: serverTimestamp(),
          });
        }
        clearStoreFromCart(payload.storeId);
        return { ...orderDoc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
      }
    },
    [clearStoreFromCart]
  );

  // Notifications actions
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { isRead: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { isRead: true });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  }, [notifications]);

  const openConversationWithSeller = useCallback(
    (store: Store, product?: Product) => {
      if (!auth.currentUser) {
        openAuthModal('login');
        notify(t(lang, 'سجّل الدخول لمراسلة البائع مباشرة', 'Sign in to message the seller directly'), 'info');
        return;
      }
      setPendingChatTarget({
        storeId: store.id,
        sellerId: store.ownerId,
        storeName: lang === 'ar' ? store.nameAr : store.nameEn,
        productId: product?.id,
        productTitle: product ? (lang === 'ar' ? product.nameAr : product.nameEn) : undefined,
      });
      navigate('/messages');
    },
    [lang, navigate, notify, openAuthModal]
  );

  const clearPendingChatTarget = useCallback(() => setPendingChatTarget(null), []);

  const value: AppContextValue = {
    lang,
    setLang,
    toggleLang,
    route: locationState.path,
    searchParams,
    navigate,
    authReady,
    user,
    profile,
    isAdmin,
    isSeller,
    myStore,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    loginWithGoogle,
    logout,
    refreshProfile,
    createSellerStore,
    loadingCatalog,
    categories,
    stores,
    products,
    reviews,
    platformSettings,
    reloadCatalog,
    seedDemoToFirestore,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    clearStoreFromCart,
    favoriteProductIds,
    favoriteStoreIds,
    toggleFavorite,
    guestDemoOrders,
    createOrderGroup,
    notifications,
    unreadNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    openConversationWithSeller,
    pendingChatTarget,
    clearPendingChatTarget,
    toasts,
    notify,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
