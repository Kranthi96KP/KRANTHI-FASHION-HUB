import type {
  Address,
  Audience,
  Category,
  CollectionTag,
  Coupon,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  StylistProfileInput,
  StylistRecommendation,
  SupportTicket,
  UserPublic,
} from '../types/fashion';

// Stored strictly in memory (never localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const res = await fetch(url, { ...init, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export interface CatalogMetaResponse {
  categories: string[];
  brands: string[];
  audiences: Audience[];
  collections: CollectionTag[];
  coupons: Coupon[];
  totalCatalogProducts: number;
}

export interface ProductQueryParams {
  search?: string;
  audience?: Audience | 'All';
  category?: Category | 'All';
  collectionTag?: CollectionTag | 'All';
  brand?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest';
  page?: number;
  limit?: number;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const formatInr = (amount: number): string =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`;

export const api = {
  getMeta: () => apiFetch<CatalogMetaResponse>('/api/meta'),

  getProducts: (params: ProductQueryParams) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'All') {
        qs.set(k, String(v));
      }
    });
    return apiFetch<ProductListResponse>(`/api/products?${qs.toString()}`);
  },

  getProductDetail: (id: string) =>
    apiFetch<{ product: Product; reviews: ProductReview[]; related: Product[] }>(
      `/api/products/${encodeURIComponent(id)}`
    ),

  addReview: (id: string, body: { rating: number; comment: string; userName?: string }) =>
    apiFetch<{ review: ProductReview; product: Product }>(
      `/api/products/${encodeURIComponent(id)}/reviews`,
      { method: 'POST', body: JSON.stringify(body) }
    ),

  register: (body: { name: string; email: string; phone: string; password: string }) =>
    apiFetch<{ token: string; user: UserPublic }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    apiFetch<{ token: string; user: UserPublic }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMe: () => apiFetch<{ user: UserPublic }>('/api/auth/me'),

  getAdminStatus: () =>
    apiFetch<{ hasEnvPasscode: boolean; hasClaimedPassword: boolean; needsFirstRunSetup: boolean }>(
      '/api/auth/admin-status'
    ),

  setupAdmin: (passcode: string) =>
    apiFetch<{ token: string; user: UserPublic }>('/api/auth/admin-setup', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdmin: (passcode: string) =>
    apiFetch<{ token: string; user: UserPublic }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  saveAddresses: (addresses: Address[]) =>
    apiFetch<{ addresses: Address[] }>('/api/profile/addresses', {
      method: 'PUT',
      body: JSON.stringify({ addresses }),
    }),

  createSupportTicket: (body: { subject: string; message: string; orderNumber?: string }) =>
    apiFetch<{ ticket: SupportTicket }>('/api/support', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  validateCoupon: (code: string, subtotalInr: number) =>
    apiFetch<{ valid: boolean; discountInr: number; coupon?: Coupon; error?: string }>(
      '/api/coupons/validate',
      { method: 'POST', body: JSON.stringify({ code, subtotalInr }) }
    ),

  createPaymentSession: (amountInr: number, method: PaymentMethod) =>
    apiFetch<{
      mode: 'Test Sandbox' | 'Razorpay Test Mode';
      sessionId?: string;
      razorpayOrderId?: string;
      keyId?: string;
      amountPaise: number;
      notice?: string;
    }>('/api/payments/create-session', {
      method: 'POST',
      body: JSON.stringify({ amountInr, method }),
    }),

  placeOrder: (body: {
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
    items: { productId: string; size: string; color: string; quantity: number }[];
    couponCode?: string | null;
    paymentMethod: PaymentMethod;
    paymentMode: 'Test Sandbox' | 'Razorpay Test Mode';
    paymentRef: string;
  }) =>
    apiFetch<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMyOrders: () => apiFetch<{ orders: Order[] }>('/api/orders/my'),

  trackOrder: (orderNumber: string) =>
    apiFetch<{ order: Order }>(`/api/orders/track/${encodeURIComponent(orderNumber)}`),

  cancelOrder: (id: string) =>
    apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),

  runStylist: (input: StylistProfileInput) =>
    apiFetch<StylistRecommendation>('/api/ai/stylist', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  runChat: (messages: { role: 'user' | 'assistant'; text: string }[]) =>
    apiFetch<{ reply: string; suggestedProducts: Product[] }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    }),

  runTryOnAnalysis: (body: {
    productIds: string[];
    heightCm: number;
    chestOrBustInches: number;
    waistInches: number;
    skinUndertone: string;
    occasion: string;
  }) =>
    apiFetch<{
      overallVerdict: string;
      silhouetteBalance: string;
      colorHarmony: string;
      recommendedSizes: string[];
      tailoringTips: string[];
    }>('/api/ai/try-on-analysis', { method: 'POST', body: JSON.stringify(body) }),

  generateProductCopy: (body: {
    name: string;
    category: string;
    brand: string;
    material: string;
    audience: string;
  }) =>
    apiFetch<{ description: string; careNote: string }>('/api/ai/product-copy', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Admin endpoints
  getAdminOverview: () =>
    apiFetch<{
      kpis: {
        totalProducts: number;
        totalStockUnits: number;
        lowStockCount: number;
        outOfStockCount: number;
        totalOrders: number;
        activeOrders: number;
        totalRevenueInr: number;
        totalGstCollectedInr: number;
        totalCustomers: number;
      };
      lowStockAlerts: Product[];
      outOfStockAlerts: Product[];
      categoryStats: { category: string; count: number; stock: number; avgPrice: number }[];
      topProducts: {
        id: string;
        sku: string;
        name: string;
        category: string;
        priceInr: number;
        stock: number;
        rating: number;
        reviewCount: number;
      }[];
      categories: string[];
      brands: string[];
    }>('/api/admin/overview'),

  createProduct: (product: Partial<Product>) =>
    apiFetch<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }),

  updateProduct: (id: string, product: Partial<Product>) =>
    apiFetch<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),

  updateProductStock: (id: string, stock: number) =>
    apiFetch<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    }),

  deleteProduct: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  uploadImage: (dataUrl: string, filename: string) =>
    apiFetch<{ url: string }>('/api/admin/upload-image', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, filename }),
    }),

  exportProductsCsv: async () => {
    const headers = new Headers();
    if (inMemoryToken) headers.set('Authorization', `Bearer ${inMemoryToken}`);
    const res = await fetch('/api/admin/products/export', { headers });
    if (!res.ok) throw new Error('Failed to export CSV catalog.');
    return res.text();
  },

  importProductsCsv: (csvText: string, replaceDemo: boolean) =>
    apiFetch<{ imported: number; updated: number; totalCatalog: number }>(
      '/api/admin/products/import',
      { method: 'POST', body: JSON.stringify({ csvText, replaceDemo }) }
    ),

  getAdminOrders: () => apiFetch<{ orders: Order[] }>('/api/admin/orders'),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    apiFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getAdminCoupons: () => apiFetch<{ coupons: Coupon[] }>('/api/admin/coupons'),

  saveCoupon: (coupon: Partial<Coupon>) =>
    apiFetch<{ coupon: Coupon }>('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(coupon),
    }),

  deleteCoupon: (code: string) =>
    apiFetch<{ deleted: boolean }>(`/api/admin/coupons/${encodeURIComponent(code)}`, {
      method: 'DELETE',
    }),

  getAdminCustomers: () => apiFetch<{ customers: UserPublic[] }>('/api/admin/customers'),

  addCategory: (name: string) =>
    apiFetch<{ categories: string[] }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  addBrand: (name: string) =>
    apiFetch<{ brands: string[] }>('/api/admin/brands', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
};
