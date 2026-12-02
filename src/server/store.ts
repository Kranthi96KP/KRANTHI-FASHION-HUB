import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Audience,
  Category,
  CollectionTag,
  Coupon,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  SupportTicket,
} from '../types/fashion.ts';
import { ALL_BRANDS, ALL_CATEGORIES, STORE_IMAGES, generateInitialCatalog } from './seedCatalog.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  passwordHash: string;
  addresses: {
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
  }[];
  supportTickets: SupportTicket[];
  createdAt: string;
}

interface StoreState {
  products: Product[];
  reviews: ProductReview[];
  coupons: Coupon[];
  orders: Order[];
  users: StoredUser[];
  categories: string[];
  brands: string[];
  adminPasswordHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'kranthi-hub-db.json');

let stateCache: StoreState | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

function createInitialState(): StoreState {
  const { products, reviews } = generateInitialCatalog(1050);

  const coupons: Coupon[] = [
    {
      code: 'KRANTHI15',
      discountType: 'percent',
      value: 15,
      minOrderInr: 2500,
      maxDiscountInr: 5000,
      expiresAt: '2027-12-31T23:59:59.000Z',
      active: true,
      description: '15% Atelier Welcome Privilege on orders above ₹2,500 (max ₹5,000)',
    },
    {
      code: 'DHARAMAVARAM10',
      discountType: 'percent',
      value: 10,
      minOrderInr: 1500,
      maxDiscountInr: 3500,
      expiresAt: '2027-12-31T23:59:59.000Z',
      active: true,
      description: '10% Heritage Silk & Craft Offer on orders above ₹1,500',
    },
    {
      code: 'ATELIER1000',
      discountType: 'flat',
      value: 1000,
      minOrderInr: 7999,
      maxDiscountInr: 1000,
      expiresAt: '2027-12-31T23:59:59.000Z',
      active: true,
      description: 'Flat ₹1,000 off on luxury couture orders above ₹7,999',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-sample-1001',
      orderNumber: 'KFH-2026-1001',
      invoiceNumber: 'GST-KFH-2026-1001',
      userId: null,
      customerName: 'Srinivasulu Naidu',
      customerEmail: 'srinivas.naidu@example.in',
      customerPhone: '+91 98480 12345',
      shippingAddress: {
        line1: '14-2-88, Silk Bazaar Road',
        line2: 'Near Clock Tower',
        city: 'Dharamavaram',
        state: 'Andhra Pradesh',
        pincode: '515671',
      },
      items: [
        {
          productId: 'kfh-0001',
          sku: 'KFH-SAR-0001',
          name: 'Dharamavaram Obsidian Royal Zari Silk Saree',
          image: STORE_IMAGES.womens,
          size: 'Free Size (6.2m)',
          color: 'Obsidian Black',
          quantity: 1,
          unitPriceInr: 32900,
          gstRate: 5,
          lineTotalInr: 32900,
        },
      ],
      subtotalInr: 32900,
      discountInr: 3290,
      couponCode: 'DHARAMAVARAM10',
      shippingInr: 0,
      gstAmountInr: 1481,
      totalInr: 31091,
      paymentMethod: 'UPI',
      paymentMode: 'Test Sandbox',
      paymentRef: 'TEST-UPI-994821',
      status: 'Dispatched',
      trackingSteps: [
        { label: 'Order Confirmed', timestamp: '2026-11-28T09:10:00.000Z', completed: true, note: 'Payment verified in test mode & stock reserved.' },
        { label: 'Atelier Tailoring & QC', timestamp: '2026-11-29T12:45:00.000Z', completed: true, note: 'Inspected at Dharamavaram Flagship Atelier.' },
        { label: 'Dispatched', timestamp: '2026-11-30T16:20:00.000Z', completed: true, note: 'Handed to BlueDart Air Express.' },
        { label: 'Out for Delivery', timestamp: '', completed: false, note: 'Pending arrival at destination hub.' },
        { label: 'Delivered', timestamp: '', completed: false, note: 'Awaiting signature confirmation.' },
      ],
      createdAt: '2026-11-28T09:10:00.000Z',
      updatedAt: '2026-11-30T16:20:00.000Z',
    },
  ];

  return {
    products,
    reviews,
    coupons,
    orders,
    users: [],
    categories: [...ALL_CATEGORIES],
    brands: [...ALL_BRANDS],
    adminPasswordHash: null,
  };
}

export function loadStore(): StoreState {
  if (stateCache) return stateCache;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        stateCache = parsed;
        return stateCache;
      }
    }
  } catch (err) {
    console.error('Failed to load persisted store, creating fresh catalog:', err);
  }
  stateCache = createInitialState();
  persistStore(stateCache);
  return stateCache;
}

function persistStore(state: StoreState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function withWriteLock<T>(fn: (state: StoreState) => T | Promise<T>): Promise<T> {
  const run = writeQueue.then(async () => {
    const state = loadStore();
    const result = await fn(state);
    persistStore(state);
    return result;
  });
  writeQueue = run.catch(() => {});
  return run;
}

export interface ProductFilterQuery {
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

export function queryProducts(q: ProductFilterQuery) {
  const state = loadStore();
  let items = state.products;

  if (q.audience && q.audience !== 'All') {
    items = items.filter((p) => p.audience === q.audience || p.audience === 'Unisex');
  }
  if (q.category && q.category !== 'All') {
    items = items.filter((p) => p.category === q.category);
  }
  if (q.collectionTag && q.collectionTag !== 'All') {
    items = items.filter((p) => p.collectionTags.includes(q.collectionTag as CollectionTag));
  }
  if (q.brand && q.brand !== 'All') {
    items = items.filter((p) => p.brand === q.brand);
  }
  if (q.size && q.size !== 'All') {
    items = items.filter((p) => p.sizes.includes(q.size as string));
  }
  if (q.color && q.color !== 'All') {
    const cLower = q.color.toLowerCase();
    items = items.filter((p) => p.colors.some((c) => c.name.toLowerCase().includes(cLower)));
  }
  if (typeof q.minPrice === 'number' && !Number.isNaN(q.minPrice)) {
    items = items.filter((p) => (p.discountPriceInr ?? p.priceInr) >= (q.minPrice as number));
  }
  if (typeof q.maxPrice === 'number' && !Number.isNaN(q.maxPrice)) {
    items = items.filter((p) => (p.discountPriceInr ?? p.priceInr) <= (q.maxPrice as number));
  }
  if (q.inStockOnly) {
    items = items.filter((p) => p.stock > 0);
  }
  if (q.search && q.search.trim()) {
    const terms = q.search.trim().toLowerCase().split(/\s+/);
    items = items.filter((p) => {
      const hay = `${p.name} ${p.sku} ${p.brand} ${p.category} ${p.audience} ${p.material} ${p.description}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }

  const sorted = [...items];
  switch (q.sort) {
    case 'price_asc':
      sorted.sort((a, b) => (a.discountPriceInr ?? a.priceInr) - (b.discountPriceInr ?? b.priceInr));
      break;
    case 'price_desc':
      sorted.sort((a, b) => (b.discountPriceInr ?? b.priceInr) - (a.discountPriceInr ?? a.priceInr));
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    default:
      break;
  }

  const page = Math.max(1, Number(q.page || 1));
  const limit = Math.min(100, Math.max(1, Number(q.limit || 24)));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: sorted.slice(start, start + limit),
    total,
    page: safePage,
    limit,
    totalPages,
  };
}

export function validateCouponForSubtotal(code: string, subtotalInr: number): {
  valid: boolean;
  discountInr: number;
  coupon?: Coupon;
  error?: string;
} {
  const state = loadStore();
  const normalized = code.trim().toUpperCase();
  const coupon = state.coupons.find((c) => c.code === normalized);
  if (!coupon) {
    return { valid: false, discountInr: 0, error: 'Coupon code not recognized.' };
  }
  if (!coupon.active) {
    return { valid: false, discountInr: 0, error: 'This coupon is currently inactive.' };
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discountInr: 0, error: 'This coupon has expired.' };
  }
  if (subtotalInr < coupon.minOrderInr) {
    return {
      valid: false,
      discountInr: 0,
      error: `Minimum order value of ₹${coupon.minOrderInr.toLocaleString('en-IN')} required for ${coupon.code}.`,
    };
  }
  let discountInr =
    coupon.discountType === 'percent'
      ? Math.round((subtotalInr * coupon.value) / 100)
      : coupon.value;
  if (coupon.maxDiscountInr > 0) {
    discountInr = Math.min(discountInr, coupon.maxDiscountInr);
  }
  discountInr = Math.min(discountInr, subtotalInr);
  return { valid: true, discountInr, coupon };
}

export interface CreateOrderInput {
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
  items: {
    productId: string;
    size: string;
    color: string;
    quantity: number;
  }[];
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
  paymentMode: 'Test Sandbox' | 'Razorpay Test Mode';
  paymentRef: string;
}

export async function placeOrderTransactional(input: CreateOrderInput): Promise<Order> {
  return withWriteLock((state) => {
    if (!input.items.length) {
      throw new Error('Order must contain at least one item.');
    }

    // Aggregate quantities per productId to enforce strict stock guard across variants
    const requiredByProduct = new Map<string, number>();
    for (const item of input.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new Error('Item quantity must be a positive whole number.');
      }
      requiredByProduct.set(item.productId, (requiredByProduct.get(item.productId) ?? 0) + item.quantity);
    }

    // Verify stock availability first before mutating
    const resolvedProducts = new Map<string, Product>();
    for (const [productId, neededQty] of requiredByProduct.entries()) {
      const product = state.products.find((p) => p.id === productId);
      if (!product) {
        throw new Error(`Product ${productId} is no longer available.`);
      }
      if (product.stock < neededQty) {
        throw new Error(
          product.stock === 0
            ? `${product.name} is currently out of stock.`
            : `Only ${product.stock} unit(s) remaining for ${product.name}.`
        );
      }
      resolvedProducts.set(productId, product);
    }

    // Deduct stock atomically
    for (const [productId, neededQty] of requiredByProduct.entries()) {
      const product = resolvedProducts.get(productId)!;
      product.stock -= neededQty;
    }

    let subtotalInr = 0;
    let gstAmountInr = 0;
    const orderItems = input.items.map((item) => {
      const product = resolvedProducts.get(item.productId)!;
      const unitPriceInr = product.discountPriceInr ?? product.priceInr;
      const lineTotalInr = unitPriceInr * item.quantity;
      subtotalInr += lineTotalInr;
      gstAmountInr += Math.round((lineTotalInr * product.gstRate) / 100);
      return {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        image: product.images[0] || STORE_IMAGES.hero,
        size: item.size || product.sizes[0] || 'One Size',
        color: item.color || product.colors[0]?.name || 'Obsidian Black',
        quantity: item.quantity,
        unitPriceInr,
        gstRate: product.gstRate,
        lineTotalInr,
      };
    });

    let discountInr = 0;
    let appliedCoupon: string | null = null;
    if (input.couponCode && input.couponCode.trim()) {
      const check = validateCouponForSubtotal(input.couponCode, subtotalInr);
      if (!check.valid) {
        throw new Error(check.error || 'Invalid coupon code.');
      }
      discountInr = check.discountInr;
      appliedCoupon = check.coupon?.code ?? null;
    }

    const taxableAmount = Math.max(0, subtotalInr - discountInr);
    if (discountInr > 0 && subtotalInr > 0) {
      gstAmountInr = Math.round(gstAmountInr * (taxableAmount / subtotalInr));
    }

    // Free insured luxury courier above ₹2,999; otherwise ₹149 flat Pan-India
    const shippingInr = taxableAmount >= 2999 ? 0 : 149;
    const totalInr = taxableAmount + gstAmountInr + shippingInr;

    const seq = 1001 + state.orders.length;
    const now = new Date().toISOString();
    const orderNumber = `KFH-2026-${seq}`;
    const invoiceNumber = `GST-KFH-2026-${seq}`;

    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      invoiceNumber,
      userId: input.userId,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      customerPhone: input.customerPhone.trim(),
      shippingAddress: input.shippingAddress,
      items: orderItems,
      subtotalInr,
      discountInr,
      couponCode: appliedCoupon,
      shippingInr,
      gstAmountInr,
      totalInr,
      paymentMethod: input.paymentMethod,
      paymentMode: input.paymentMode,
      paymentRef: input.paymentRef,
      status: 'Confirmed',
      trackingSteps: [
        {
          label: 'Order Confirmed',
          timestamp: now,
          completed: true,
          note: `Payment verified (${input.paymentMode}) and stock reserved in real time.`,
        },
        { label: 'Atelier Tailoring & QC', timestamp: '', completed: false, note: 'Scheduled at Dharamavaram Flagship Atelier.' },
        { label: 'Dispatched', timestamp: '', completed: false, note: 'Awaiting courier handoff.' },
        { label: 'Out for Delivery', timestamp: '', completed: false, note: 'Local courier dispatch.' },
        { label: 'Delivered', timestamp: '', completed: false, note: 'Handover to recipient.' },
      ],
      createdAt: now,
      updatedAt: now,
    };

    state.orders.unshift(order);
    return order;
  });
}

export async function cancelOrderTransactional(
  orderId: string,
  requesterUserId: string | null,
  isAdmin: boolean
): Promise<Order> {
  return withWriteLock((state) => {
    const order = state.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) {
      throw new Error('Order not found.');
    }
    if (!isAdmin && order.userId && order.userId !== requesterUserId) {
      throw new Error('You are not authorized to cancel this order.');
    }
    if (order.status === 'Cancelled') {
      throw new Error('This order has already been cancelled.');
    }
    if (order.status === 'Delivered') {
      throw new Error('Delivered orders must go through a return request rather than cancellation.');
    }

    // Restore stock atomically
    for (const item of order.items) {
      const product = state.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock += item.quantity;
      }
    }

    const now = new Date().toISOString();
    order.status = 'Cancelled';
    order.updatedAt = now;
    order.trackingSteps.push({
      label: 'Order Cancelled',
      timestamp: now,
      completed: true,
      note: 'Order cancelled and reserved inventory restored automatically.',
    });

    return order;
  });
}

export function updateOrderTrackingSteps(order: Order, nextStatus: OrderStatus): void {
  const now = new Date().toISOString();
  const stageIndexMap: Record<OrderStatus, number> = {
    'Confirmed': 0,
    'Atelier Tailoring': 1,
    'Dispatched': 2,
    'Out for Delivery': 3,
    'Delivered': 4,
    'Cancelled': -1,
  };
  const targetIdx = stageIndexMap[nextStatus];
  if (targetIdx >= 0) {
    order.trackingSteps = order.trackingSteps.slice(0, 5).map((step, idx) => ({
      ...step,
      completed: idx <= targetIdx,
      timestamp: idx <= targetIdx ? step.timestamp || now : '',
    }));
  }
  order.status = nextStatus;
  order.updatedAt = now;
}
