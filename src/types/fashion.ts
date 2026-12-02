export type Audience = 'Men' | 'Women' | 'Kids' | 'Unisex';

export type Category =
  | 'Shirts'
  | 'T-Shirts'
  | 'Jeans'
  | 'Trousers'
  | 'Jackets'
  | 'Hoodies'
  | 'Formal Wear'
  | 'Casual Wear'
  | 'Ethnic Wear'
  | 'Traditional Dresses'
  | 'Sarees'
  | 'Kurtis'
  | 'Footwear'
  | 'Watches'
  | 'Bags'
  | 'Accessories';

export type CollectionTag =
  | 'Signature'
  | 'New Arrivals'
  | 'Trending'
  | 'Best Sellers'
  | 'Seasonal'
  | 'Exclusive Offers'
  | 'Flash Sale';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductSupplier {
  name: string;
  city: string;
  leadDays: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  audience: Audience;
  category: Category;
  collectionTags: CollectionTag[];
  description: string;
  priceInr: number;
  discountPriceInr: number | null;
  gstRate: number;
  sizes: string[];
  colors: ProductColor[];
  material: string;
  stock: number;
  lowStockThreshold: number;
  supplier: ProductSupplier;
  images: string[];
  rating: number;
  reviewCount: number;
  isDemoInventory: boolean;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Coupon {
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderInr: number;
  maxDiscountInr: number;
  expiresAt: string;
  active: boolean;
  description: string;
}

export interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  orderNumber?: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string;
  addresses: Address[];
  supportTickets: SupportTicket[];
  createdAt: string;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Atelier Tailoring'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking';

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceInr: number;
  gstRate: number;
  lineTotalInr: number;
}

export interface TrackingStep {
  label: string;
  timestamp: string;
  completed: boolean;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  invoiceNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderItem[];
  subtotalInr: number;
  discountInr: number;
  couponCode: string | null;
  shippingInr: number;
  gstAmountInr: number;
  totalInr: number;
  paymentMethod: PaymentMethod;
  paymentMode: 'Test Sandbox' | 'Razorpay Test Mode';
  paymentRef: string;
  status: OrderStatus;
  trackingSteps: TrackingStep[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  size: string;
  color: string;
  quantity: number;
}

export interface StylistProfileInput {
  personality: string;
  preferredColors: string[];
  budgetInr: number;
  audience: Audience;
  occasion: string;
  season: string;
  chestOrBustInches: number;
  waistInches: number;
  heightCm: number;
  fitPreference: 'Slim' | 'Tailored' | 'Relaxed';
}

export interface StylistRecommendation {
  headline: string;
  colorPalette: string[];
  colorRationale: string;
  recommendedSize: string;
  fitNotes: string;
  outfitTips: string[];
  matchedProducts: {
    slot: string;
    reason: string;
    product: Product;
  }[];
  totalBundleInr: number;
}
