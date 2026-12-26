export type Language = 'ar' | 'en';
export type UserRole = 'customer' | 'seller' | 'admin';
export type OrderStatus = 'new' | 'confirmed' | 'preparing' | 'shipped' | 'completed' | 'cancelled';
export type PaymentMethod = 'cod' | 'whatsapp' | 'direct';
export type StoreAccent = '#0F4C3A' | '#1E4D5C' | '#5C3D2E' | '#4A3A5A' | '#2C3E35' | '#8B6F3E';

export const ALLOWED_STORE_ACCENTS: { value: StoreAccent; labelAr: string; labelEn: string }[] = [
  { value: '#0F4C3A', labelAr: 'أخضر زمردي', labelEn: 'Deep Emerald' },
  { value: '#1E4D5C', labelAr: 'أزرق بترولي', labelEn: 'Slate Teal' },
  { value: '#5C3D2E', labelAr: 'بني إسبريسو', labelEn: 'Warm Espresso' },
  { value: '#4A3A5A', labelAr: 'برقوقي هادئ', labelEn: 'Muted Plum' },
  { value: '#2C3E35', labelAr: 'أخضر زيتوني داكن', labelEn: 'Dark Olive' },
  { value: '#8B6F3E', labelAr: 'ذهبي معتّق', labelEn: 'Muted Gold' },
];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  phone?: string;
  city?: string;
  address?: string;
  role: UserRole;
  storeId?: string;
  language: Language;
  notificationsEnabled?: boolean;
  isSuspended?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  descAr?: string;
  descEn?: string;
  iconName?: string;
  sortOrder?: number;
  isActive: boolean;
}

export interface Store {
  id: string;
  slug: string;
  ownerId: string;
  ownerName?: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  categoryId: string;
  logoUrl?: string;
  coverUrl?: string;
  themeAccent?: StoreAccent;
  phone?: string;
  whatsapp?: string;
  city?: string;
  hoursAr?: string;
  hoursEn?: string;
  deliveryAr?: string;
  deliveryEn?: string;
  policyAr?: string;
  policyEn?: string;
  instagram?: string;
  facebook?: string;
  isOpen: boolean;
  status: 'active' | 'suspended';
  isFeatured?: boolean;
  isPopular?: boolean;
  isDemo?: boolean;
  ratingAvg: number;
  ratingCount: number;
  productCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductVariant {
  id: string;
  labelAr: string;
  labelEn: string;
  type: 'size' | 'color' | 'option';
  priceDelta?: number;
}

export interface Product {
  id: string;
  storeId: string;
  ownerId: string;
  categoryId: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  price: number;
  discountPrice?: number;
  stock: number;
  isAvailable: boolean;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isDemo?: boolean;
  images: string[];
  variants?: ProductVariant[];
  viewsCount?: number;
  soldCount?: number;
  ratingAvg: number;
  ratingCount: number;
  status: 'active' | 'hidden';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string; // productId + variantId
  productId: string;
  storeId: string;
  sellerId: string;
  storeNameAr: string;
  storeNameEn: string;
  storeWhatsapp?: string;
  nameAr: string;
  nameEn: string;
  image: string;
  price: number;
  originalPrice?: number;
  variantLabel?: string;
  quantity: number;
  maxStock: number;
  isAvailable: boolean;
}

export interface OrderItem {
  productId: string;
  nameAr: string;
  nameEn: string;
  image: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  sellerId: string;
  storeId: string;
  storeName?: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  customerId: string;
  customerName?: string;
  sellerId: string;
  storeId: string;
  storeName?: string;
  productId?: string;
  productTitle?: string;
  lastMessage?: string;
  unreadCustomer?: number;
  unreadSeller?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Message {
  id: string;
  senderId: string;
  senderName?: string;
  text: string;
  productRefId?: string;
  productRefName?: string;
  createdAt?: unknown;
}

export interface Review {
  id: string;
  targetType: 'product' | 'store';
  targetId: string;
  storeId: string;
  authorId: string;
  authorName?: string;
  orderId?: string;
  rating: number;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Favorite {
  id: string;
  userId: string;
  itemType: 'product' | 'store';
  itemId: string;
  createdAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  titleAr: string;
  titleEn: string;
  bodyAr?: string;
  bodyEn?: string;
  type: 'order' | 'status' | 'message' | 'system';
  link?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName?: string;
  targetType: 'store' | 'product' | 'review' | 'user';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

export interface PlatformSettings {
  id: string;
  supportEmail?: string;
  supportWhatsapp?: string;
  announcementAr?: string;
  announcementEn?: string;
  androidAppUrl?: string;
  iosAppUrl?: string;
  freePlatformNoteAr?: string;
  freePlatformNoteEn?: string;
  updatedAt?: unknown;
}
