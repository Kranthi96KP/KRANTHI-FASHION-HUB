import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import type {
  Audience,
  Category,
  CollectionTag,
  Coupon,
  OrderStatus,
  Product,
} from './src/types/fashion.ts';
import {
  cancelOrderTransactional,
  loadStore,
  placeOrderTransactional,
  queryProducts,
  updateOrderTrackingSteps,
  validateCouponForSubtotal,
  withWriteLock,
} from './src/server/store.ts';
import {
  getAdminAuthStatus,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signAuthToken,
  verifyAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import {
  analyzeVirtualTryOn,
  generateProductCopy,
  generateStylistLook,
  runShoppingAssistantChat,
} from './src/server/gemini.ts';
import { STORE_IMAGES } from './src/server/seedCatalog.ts';

dotenv.config();

const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), '.data', 'uploads');

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function parseCsvLines(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell);
        if (row.some((c) => c.trim().length > 0)) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim().length > 0)) rows.push(row);
  }
  return rows;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Ensure initial store & uploads dir exist
  loadStore();
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Health
  app.get('/api/health', (_req, res) => {
    const store = loadStore();
    res.json({
      ok: true,
      brand: 'KRANTHI FASHION HUB',
      productCount: store.products.length,
    });
  });

  // Catalog metadata
  app.get('/api/meta', (_req, res) => {
    const store = loadStore();
    const activeCoupons = store.coupons.filter((c) => c.active);
    res.json({
      categories: store.categories,
      brands: store.brands,
      audiences: ['Men', 'Women', 'Kids', 'Unisex'],
      collections: [
        'Signature',
        'New Arrivals',
        'Trending',
        'Best Sellers',
        'Seasonal',
        'Exclusive Offers',
        'Flash Sale',
      ],
      coupons: activeCoupons,
      totalCatalogProducts: store.products.length,
    });
  });

  // Product catalog search, filter, sort, pagination
  app.get('/api/products', (req, res) => {
    const q = req.query;
    const result = queryProducts({
      search: typeof q.search === 'string' ? q.search : undefined,
      audience: typeof q.audience === 'string' ? (q.audience as Audience | 'All') : undefined,
      category: typeof q.category === 'string' ? (q.category as Category | 'All') : undefined,
      collectionTag:
        typeof q.collectionTag === 'string' ? (q.collectionTag as CollectionTag | 'All') : undefined,
      brand: typeof q.brand === 'string' ? q.brand : undefined,
      size: typeof q.size === 'string' ? q.size : undefined,
      color: typeof q.color === 'string' ? q.color : undefined,
      minPrice: q.minPrice !== undefined ? Number(q.minPrice) : undefined,
      maxPrice: q.maxPrice !== undefined ? Number(q.maxPrice) : undefined,
      inStockOnly: q.inStockOnly === 'true',
      sort: typeof q.sort === 'string' ? (q.sort as 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest') : 'featured',
      page: q.page !== undefined ? Number(q.page) : 1,
      limit: q.limit !== undefined ? Number(q.limit) : 24,
    });
    res.json(result);
  });

  app.get('/api/products/:id', (req, res) => {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id || p.sku === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const reviews = store.reviews.filter((r) => r.productId === product.id);
    const related = store.products
      .filter((p) => p.id !== product.id && (p.category === product.category || p.brand === product.brand))
      .slice(0, 4);
    res.json({ product, reviews, related });
  });

  app.post('/api/products/:id/reviews', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { rating, comment, userName } = req.body as {
        rating?: number;
        comment?: string;
        userName?: string;
      };
      if (!comment || comment.trim().length < 5) {
        res.status(400).json({ error: 'Please write at least 5 characters for your review.' });
        return;
      }
      const numRating = Math.min(5, Math.max(1, Number(rating || 5)));

      const result = await withWriteLock((state) => {
        const product = state.products.find((p) => p.id === req.params.id);
        if (!product) throw new Error('Product not found.');

        const review = {
          id: `rev-${crypto.randomUUID().slice(0, 8)}`,
          productId: product.id,
          userName: (req.authUser?.name || userName || 'Verified Shopper').trim().slice(0, 60),
          rating: numRating,
          comment: comment.trim().slice(0, 500),
          verifiedPurchase: Boolean(req.authUser),
          createdAt: new Date().toISOString(),
        };
        state.reviews.unshift(review);

        const totalScore = product.rating * product.reviewCount + numRating;
        product.reviewCount += 1;
        product.rating = Number((totalScore / product.reviewCount).toFixed(1));

        return { review, product };
      });
      res.status(201).json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to post review.';
      res.status(400).json({ error: msg });
    }
  });

  // Customer Registration & Login
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, phone, password } = req.body as {
        name?: string;
        email?: string;
        phone?: string;
        password?: string;
      };
      if (!name || !email || !password || password.length < 6) {
        res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
        return;
      }
      const normalizedEmail = email.trim().toLowerCase();

      const created = await withWriteLock((state) => {
        if (state.users.some((u) => u.email === normalizedEmail)) {
          throw new Error('An account with this email already exists.');
        }
        const user = {
          id: `usr-${crypto.randomUUID().slice(0, 8)}`,
          name: name.trim(),
          email: normalizedEmail,
          phone: (phone || '').trim(),
          role: 'customer' as const,
          passwordHash: hashPassword(password),
          addresses: [],
          supportTickets: [],
          createdAt: new Date().toISOString(),
        };
        state.users.push(user);
        return user;
      });

      const token = signAuthToken({
        sub: created.id,
        email: created.email,
        name: created.name,
        role: 'customer',
      });
      const { passwordHash: _ph, ...publicUser } = created;
      res.status(201).json({ token, user: publicUser });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const state = loadStore();
    const user = state.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    const { passwordHash: _ph, ...publicUser } = user;
    res.json({ token, user: publicUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.authUser?.role === 'admin') {
      res.json({
        user: {
          id: req.authUser.sub,
          name: req.authUser.name,
          email: req.authUser.email,
          role: 'admin',
          phone: '+91 98480 00096',
          addresses: [],
          supportTickets: [],
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }
    const state = loadStore();
    const user = state.users.find((u) => u.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { passwordHash: _ph, ...publicUser } = user;
    res.json({ user: publicUser });
  });

  // Admin Authentication (First-run claim + ENV override)
  app.get('/api/auth/admin-status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/auth/admin-setup', async (req, res) => {
    try {
      const { passcode } = req.body as { passcode?: string };
      if (!passcode || passcode.trim().length < 8) {
        res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
        return;
      }
      const status = getAdminAuthStatus();
      if (!status.needsFirstRunSetup) {
        res.status(403).json({ error: 'Admin access is already configured.' });
        return;
      }
      await withWriteLock((state) => {
        if (state.adminPasswordHash) {
          throw new Error('Admin access has already been claimed.');
        }
        state.adminPasswordHash = hashPassword(passcode.trim());
      });
      const token = signAuthToken({
        sub: 'admin-kranthi',
        email: 'karanamkranthi96@gmail.com',
        name: 'Kranthi Kumar (Owner)',
        role: 'admin',
      });
      res.status(201).json({
        token,
        user: {
          id: 'admin-kranthi',
          name: 'Kranthi Kumar (Owner)',
          email: 'karanamkranthi96@gmail.com',
          role: 'admin',
          phone: '+91 98480 00096',
          addresses: [],
          supportTickets: [],
          createdAt: new Date().toISOString(),
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize admin.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const { passcode } = req.body as { passcode?: string };
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    if (!verifyAdminPasscode(passcode.trim())) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const token = signAuthToken({
      sub: 'admin-kranthi',
      email: 'karanamkranthi96@gmail.com',
      name: 'Kranthi Kumar (Owner)',
      role: 'admin',
    });
    res.json({
      token,
      user: {
        id: 'admin-kranthi',
        name: 'Kranthi Kumar (Owner)',
        email: 'karanamkranthi96@gmail.com',
        role: 'admin',
        phone: '+91 98480 00096',
        addresses: [],
        supportTickets: [],
        createdAt: new Date().toISOString(),
      },
    });
  });

  // Saved addresses & customer support
  app.put('/api/profile/addresses', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { addresses } = req.body as { addresses: StoredAddressInput[] };
      if (!Array.isArray(addresses)) {
        res.status(400).json({ error: 'Invalid addresses payload.' });
        return;
      }
      const updated = await withWriteLock((state) => {
        const user = state.users.find((u) => u.id === req.authUser?.sub);
        if (!user) throw new Error('Customer account not found.');
        user.addresses = addresses.slice(0, 6).map((a) => ({
          id: a.id || `addr-${crypto.randomUUID().slice(0, 6)}`,
          label: a.label || 'Home',
          recipientName: a.recipientName,
          phone: a.phone,
          line1: a.line1,
          line2: a.line2 || '',
          city: a.city,
          state: a.state,
          pincode: a.pincode,
          isDefault: Boolean(a.isDefault),
        }));
        return user.addresses;
      });
      res.json({ addresses: updated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save address.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/support', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { subject, message, orderNumber } = req.body as {
        subject?: string;
        message?: string;
        orderNumber?: string;
      };
      if (!subject || !message) {
        res.status(400).json({ error: 'Subject and message are required.' });
        return;
      }
      const ticket = {
        id: `TKT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        subject: subject.trim(),
        message: message.trim(),
        orderNumber: orderNumber?.trim(),
        status: 'Open' as const,
        createdAt: new Date().toISOString(),
      };
      if (req.authUser?.role === 'customer') {
        await withWriteLock((state) => {
          const user = state.users.find((u) => u.id === req.authUser?.sub);
          if (user) {
            user.supportTickets.unshift(ticket);
          }
        });
      }
      res.status(201).json({ ticket });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to create support ticket.';
      res.status(400).json({ error: msg });
    }
  });

  // Coupon validation
  app.post('/api/coupons/validate', (req, res) => {
    const { code, subtotalInr } = req.body as { code?: string; subtotalInr?: number };
    if (!code) {
      res.status(400).json({ valid: false, discountInr: 0, error: 'Please enter a coupon code.' });
      return;
    }
    const result = validateCouponForSubtotal(code, Number(subtotalInr || 0));
    res.json(result);
  });

  // Indian Payment Gateway Session (Razorpay Test Mode when keys configured, otherwise explicit Test Sandbox)
  app.post('/api/payments/create-session', async (req, res) => {
    const { amountInr, method } = req.body as { amountInr?: number; method?: string };
    const totalPaise = Math.max(100, Math.round(Number(amountInr || 0) * 100));
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (keyId && keySecret && keyId.startsWith('rzp_test_')) {
      try {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${auth}`,
          },
          body: JSON.stringify({
            amount: totalPaise,
            currency: 'INR',
            receipt: `kfh_${Date.now()}`,
            notes: { store: 'KRANTHI FASHION HUB', method: method || 'UPI' },
          }),
        });
        if (rzRes.ok) {
          const rzData = (await rzRes.json()) as { id: string };
          res.json({
            mode: 'Razorpay Test Mode',
            keyId,
            razorpayOrderId: rzData.id,
            amountPaise: totalPaise,
            currency: 'INR',
          });
          return;
        }
      } catch (err) {
        console.warn('Razorpay test API fallback to explicit Test Sandbox:', err);
      }
    }

    res.json({
      mode: 'Test Sandbox',
      sessionId: `TEST-${(method || 'UPI').toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      amountPaise: totalPaise,
      currency: 'INR',
      notice:
        'Test Mode verification active. Configure RAZORPAY_KEY_ID (rzp_test_*) & RAZORPAY_KEY_SECRET in Settings > Secrets for live Razorpay Test API checkout.',
    });
  });

  // Orders: Place, My Orders, Track, Cancel
  app.post('/api/orders', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const body = req.body as {
        customerName?: string;
        customerEmail?: string;
        customerPhone?: string;
        shippingAddress?: {
          line1?: string;
          line2?: string;
          city?: string;
          state?: string;
          pincode?: string;
        };
        items?: { productId: string; size: string; color: string; quantity: number }[];
        couponCode?: string | null;
        paymentMethod?: 'UPI' | 'Card' | 'NetBanking';
        paymentMode?: 'Test Sandbox' | 'Razorpay Test Mode';
        paymentRef?: string;
      };

      if (
        !body.customerName?.trim() ||
        !body.customerEmail?.trim() ||
        !body.customerPhone?.trim() ||
        !body.shippingAddress?.line1?.trim() ||
        !body.shippingAddress?.city?.trim() ||
        !body.shippingAddress?.state?.trim() ||
        !/^\d{6}$/.test(body.shippingAddress?.pincode?.trim() || '')
      ) {
        res.status(400).json({
          error: 'Please complete all customer contact fields and a valid 6-digit Indian PIN code.',
        });
        return;
      }

      if (!body.paymentRef?.trim()) {
        res.status(400).json({ error: 'Payment test verification reference is required.' });
        return;
      }

      const order = await placeOrderTransactional({
        userId: req.authUser?.role === 'customer' ? req.authUser.sub : null,
        customerName: body.customerName,
        customerEmail: body.customerEmail,
        customerPhone: body.customerPhone,
        shippingAddress: {
          line1: body.shippingAddress.line1.trim(),
          line2: body.shippingAddress.line2?.trim(),
          city: body.shippingAddress.city.trim(),
          state: body.shippingAddress.state.trim(),
          pincode: (body.shippingAddress.pincode || '').trim(),
        },
        items: body.items || [],
        couponCode: body.couponCode,
        paymentMethod: body.paymentMethod || 'UPI',
        paymentMode: body.paymentMode || 'Test Sandbox',
        paymentRef: body.paymentRef.trim(),
      });

      res.status(201).json({ order });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to place order.';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/api/orders/my', requireAuth, (req: AuthenticatedRequest, res) => {
    const state = loadStore();
    const myOrders = state.orders.filter(
      (o) =>
        o.userId === req.authUser?.sub ||
        o.customerEmail.toLowerCase() === req.authUser?.email.toLowerCase()
    );
    res.json({ orders: myOrders });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const state = loadStore();
    const queryNum = req.params.orderNumber.trim().toUpperCase();
    const order = state.orders.find(
      (o) => o.orderNumber.toUpperCase() === queryNum || o.id === req.params.orderNumber
    );
    if (!order) {
      res.status(404).json({ error: `No order found matching "${req.params.orderNumber}".` });
      return;
    }
    res.json({ order });
  });

  app.post('/api/orders/:id/cancel', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const isAdmin = req.authUser?.role === 'admin';
      const order = await cancelOrderTransactional(
        req.params.id,
        req.authUser?.sub || null,
        isAdmin
      );
      res.json({ order });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to cancel order.';
      res.status(400).json({ error: msg });
    }
  });

  // AI Fashion Features (Server-side Gemini)
  app.post('/api/ai/stylist', async (req, res) => {
    try {
      const result = await generateStylistLook(req.body);
      res.json(result);
    } catch (err: unknown) {
      console.error('AI Stylist error:', err);
      const msg = err instanceof Error ? err.message : 'AI Stylist could not generate an outfit.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages } = req.body as { messages: { role: 'user' | 'assistant'; text: string }[] };
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }
      const result = await runShoppingAssistantChat(messages);
      res.json(result);
    } catch (err: unknown) {
      console.error('AI Chat error:', err);
      const msg = err instanceof Error ? err.message : 'AI Concierge encountered an issue.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/try-on-analysis', async (req, res) => {
    try {
      const result = await analyzeVirtualTryOn(req.body);
      res.json(result);
    } catch (err: unknown) {
      console.error('AI Try-On error:', err);
      const msg = err instanceof Error ? err.message : 'Virtual Try-On analysis failed.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/product-copy', requireAdmin, async (req, res) => {
    try {
      const result = await generateProductCopy(req.body);
      res.json(result);
    } catch (err: unknown) {
      console.error('AI Product Copy error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to generate product copy.';
      res.status(500).json({ error: msg });
    }
  });

  // Admin Dashboard APIs
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const state = loadStore();
    const totalProducts = state.products.length;
    const totalStockUnits = state.products.reduce((s, p) => s + p.stock, 0);
    const lowStockProducts = state.products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);
    const outOfStockProducts = state.products.filter((p) => p.stock === 0);

    const validOrders = state.orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenueInr = validOrders.reduce((s, o) => s + o.totalInr, 0);
    const totalGstCollectedInr = validOrders.reduce((s, o) => s + o.gstAmountInr, 0);

    // Category performance aggregation
    const categoryStatsMap = new Map<string, { category: string; count: number; stock: number; avgPrice: number }>();
    for (const p of state.products) {
      const cur = categoryStatsMap.get(p.category) || {
        category: p.category,
        count: 0,
        stock: 0,
        avgPrice: 0,
      };
      cur.count += 1;
      cur.stock += p.stock;
      cur.avgPrice += p.discountPriceInr ?? p.priceInr;
      categoryStatsMap.set(p.category, cur);
    }
    const categoryStats = Array.from(categoryStatsMap.values()).map((c) => ({
      ...c,
      avgPrice: Math.round(c.avgPrice / Math.max(1, c.count)),
    }));

    const topProducts = [...state.products]
      .sort((a, b) => b.rating * b.reviewCount - a.rating * a.reviewCount)
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        priceInr: p.discountPriceInr ?? p.priceInr,
        stock: p.stock,
        rating: p.rating,
        reviewCount: p.reviewCount,
      }));

    res.json({
      kpis: {
        totalProducts,
        totalStockUnits,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalOrders: state.orders.length,
        activeOrders: validOrders.length,
        totalRevenueInr,
        totalGstCollectedInr,
        totalCustomers: state.users.length,
      },
      lowStockAlerts: lowStockProducts.slice(0, 25),
      outOfStockAlerts: outOfStockProducts.slice(0, 25),
      categoryStats,
      topProducts,
      categories: state.categories,
      brands: state.brands,
    });
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    try {
      const body = req.body as Partial<Product>;
      if (!body.name?.trim() || !body.category || !body.priceInr) {
        res.status(400).json({ error: 'Product name, category, and INR price are required.' });
        return;
      }

      const product = await withWriteLock((state) => {
        const nextNum = String(state.products.length + 1).padStart(4, '0');
        const created: Product = {
          id: `kfh-${crypto.randomUUID().slice(0, 6)}`,
          sku: body.sku?.trim() || `KFH-CUS-${nextNum}`,
          name: body.name!.trim(),
          brand: body.brand?.trim() || 'Kranthi Atelier',
          audience: (body.audience as Audience) || 'Unisex',
          category: body.category as Category,
          collectionTags: body.collectionTags?.length ? body.collectionTags : ['New Arrivals'],
          description:
            body.description?.trim() ||
            'Crafted for KRANTHI FASHION HUB with precision finishing and luxury textiles.',
          priceInr: Math.max(199, Number(body.priceInr)),
          discountPriceInr: body.discountPriceInr ? Number(body.discountPriceInr) : null,
          gstRate: Number(body.gstRate || (Number(body.priceInr) > 1000 ? 12 : 5)),
          sizes: body.sizes?.length ? body.sizes : ['S', 'M', 'L', 'XL'],
          colors: body.colors?.length ? body.colors : [{ name: 'Obsidian Black', hex: '#141417' }],
          material: body.material?.trim() || 'Pure Cotton Silk Blend',
          stock: Math.max(0, Number(body.stock ?? 10)),
          lowStockThreshold: Math.max(1, Number(body.lowStockThreshold ?? 5)),
          supplier: body.supplier || {
            name: 'Kranthi Artisan Collective',
            city: 'Dharamavaram, AP',
            leadDays: 2,
          },
          images: body.images?.length ? body.images : [STORE_IMAGES.lookbook],
          rating: 5.0,
          reviewCount: 0,
          isDemoInventory: false,
          createdAt: new Date().toISOString(),
        };
        if (!state.categories.includes(created.category)) {
          state.categories.push(created.category);
        }
        if (!state.brands.includes(created.brand)) {
          state.brands.push(created.brand);
        }
        state.products.unshift(created);
        return created;
      });
      res.status(201).json({ product });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to create product.';
      res.status(400).json({ error: msg });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const body = req.body as Partial<Product>;
      const updated = await withWriteLock((state) => {
        const idx = state.products.findIndex((p) => p.id === req.params.id);
        if (idx === -1) throw new Error('Product not found.');
        const current = state.products[idx];
        const next: Product = {
          ...current,
          ...body,
          id: current.id,
          priceInr: body.priceInr !== undefined ? Math.max(1, Number(body.priceInr)) : current.priceInr,
          stock: body.stock !== undefined ? Math.max(0, Number(body.stock)) : current.stock,
          isDemoInventory: body.isDemoInventory ?? false,
        };
        state.products[idx] = next;
        return next;
      });
      res.json({ product: updated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update product.';
      res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/admin/products/:id/stock', requireAdmin, async (req, res) => {
    try {
      const { stock } = req.body as { stock?: number };
      const nextStock = Math.max(0, Math.floor(Number(stock ?? 0)));
      const product = await withWriteLock((state) => {
        const p = state.products.find((item) => item.id === req.params.id);
        if (!p) throw new Error('Product not found.');
        p.stock = nextStock;
        return p;
      });
      res.json({ product });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update stock.';
      res.status(400).json({ error: msg });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      await withWriteLock((state) => {
        const idx = state.products.findIndex((p) => p.id === req.params.id);
        if (idx === -1) throw new Error('Product not found.');
        state.products.splice(idx, 1);
      });
      res.json({ deleted: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to delete product.';
      res.status(400).json({ error: msg });
    }
  });

  // Admin Image Upload (base64 validated with strict path confinement)
  app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
    try {
      const { dataUrl, filename } = req.body as { dataUrl?: string; filename?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Image dataUrl is required.' });
        return;
      }
      const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Only PNG, JPEG, or WEBP images are supported.' });
        return;
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Image file size must be under 2 MB.' });
        return;
      }
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const safeStem = (filename || 'garment')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 24) || 'garment';
      const targetName = `${safeStem}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const resolvedPath = path.resolve(UPLOADS_DIR, targetName);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }
      fs.writeFileSync(resolvedPath, buf);
      res.status(201).json({ url: `/uploads/${targetName}` });
    } catch {
      res.status(500).json({ error: 'Failed to store uploaded image.' });
    }
  });

  // Bulk CSV Export & Import
  app.get('/api/admin/products/export', requireAdmin, (_req, res) => {
    const state = loadStore();
    const header = [
      'sku',
      'name',
      'brand',
      'audience',
      'category',
      'priceInr',
      'discountPriceInr',
      'gstRate',
      'stock',
      'material',
      'sizes',
      'supplierName',
      'supplierCity',
      'isDemoInventory',
    ].join(',');
    const lines = state.products.map((p) =>
      [
        p.sku,
        p.name,
        p.brand,
        p.audience,
        p.category,
        p.priceInr,
        p.discountPriceInr ?? '',
        p.gstRate,
        p.stock,
        p.material,
        p.sizes.join('|'),
        p.supplier.name,
        p.supplier.city,
        p.isDemoInventory,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="kranthi-fashion-hub-catalog.csv"');
    res.send([header, ...lines].join('\n'));
  });

  app.post('/api/admin/products/import', requireAdmin, async (req, res) => {
    try {
      const { csvText, replaceDemo } = req.body as { csvText?: string; replaceDemo?: boolean };
      if (!csvText || !csvText.trim()) {
        res.status(400).json({ error: 'CSV content is empty.' });
        return;
      }
      const rows = parseCsvLines(csvText);
      if (rows.length < 2) {
        res.status(400).json({ error: 'CSV must include header row and at least 1 product row.' });
        return;
      }

      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const idx = (name: string) => headers.indexOf(name.toLowerCase());
      const nameCol = idx('name');
      const catCol = idx('category');
      const priceCol = idx('priceInr');
      if (nameCol === -1 || catCol === -1 || priceCol === -1) {
        res.status(400).json({ error: 'CSV requires at least name, category, and priceInr columns.' });
        return;
      }

      const summary = await withWriteLock((state) => {
        if (replaceDemo) {
          state.products = state.products.filter((p) => !p.isDemoInventory);
        }
        let imported = 0;
        let updated = 0;
        for (let r = 1; r < rows.length; r++) {
          const cols = rows[r];
          const pName = cols[nameCol]?.trim();
          const pCat = (cols[catCol]?.trim() || 'Casual Wear') as Category;
          const pPrice = Number(cols[priceCol]);
          if (!pName || Number.isNaN(pPrice) || pPrice <= 0) continue;

          const pSku = cols[idx('sku')]?.trim() || `KFH-IMP-${String(state.products.length + 1).padStart(4, '0')}`;
          const existing = state.products.find((p) => p.sku === pSku);
          const discountVal = cols[idx('discountPriceInr')]?.trim();
          const pDiscount = discountVal ? Number(discountVal) : null;
          const pStock = Math.max(0, Number(cols[idx('stock')] ?? 15));
          const pBrand = cols[idx('brand')]?.trim() || 'Kranthi Atelier';
          const pAudience = (cols[idx('audience')]?.trim() || 'Unisex') as Audience;
          const pMaterial = cols[idx('material')]?.trim() || 'Artisan Silk Cotton';
          const pSizes = cols[idx('sizes')]?.trim()
            ? cols[idx('sizes')].split('|').map((s) => s.trim())
            : ['S', 'M', 'L', 'XL'];

          if (existing) {
            existing.name = pName;
            existing.category = pCat;
            existing.priceInr = pPrice;
            existing.discountPriceInr = pDiscount;
            existing.stock = pStock;
            existing.brand = pBrand;
            existing.isDemoInventory = false;
            updated++;
          } else {
            state.products.unshift({
              id: `kfh-${crypto.randomUUID().slice(0, 6)}`,
              sku: pSku,
              name: pName,
              brand: pBrand,
              audience: pAudience,
              category: pCat,
              collectionTags: ['New Arrivals'],
              description: `${pName} curated for KRANTHI FASHION HUB.`,
              priceInr: pPrice,
              discountPriceInr: pDiscount,
              gstRate: pPrice > 1000 ? 12 : 5,
              sizes: pSizes,
              colors: [{ name: 'Obsidian Black', hex: '#141417' }],
              material: pMaterial,
              stock: pStock,
              lowStockThreshold: 5,
              supplier: {
                name: cols[idx('supplierName')]?.trim() || 'Kranthi Artisan Collective',
                city: cols[idx('supplierCity')]?.trim() || 'Dharamavaram, AP',
                leadDays: 2,
              },
              images: [STORE_IMAGES.lookbook],
              rating: 4.8,
              reviewCount: 0,
              isDemoInventory: false,
              createdAt: new Date().toISOString(),
            });
            imported++;
          }
        }
        return { imported, updated, totalCatalog: state.products.length };
      });
      res.json(summary);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to parse CSV import.';
      res.status(400).json({ error: msg });
    }
  });

  // Admin Orders, Coupons, Customers, Categories & Brands
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const state = loadStore();
    res.json({ orders: state.orders });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
    try {
      const { status } = req.body as { status?: OrderStatus };
      if (!status) {
        res.status(400).json({ error: 'Order status is required.' });
        return;
      }
      if (status === 'Cancelled') {
        const order = await cancelOrderTransactional(req.params.id, null, true);
        res.json({ order });
        return;
      }
      const order = await withWriteLock((state) => {
        const found = state.orders.find((o) => o.id === req.params.id);
        if (!found) throw new Error('Order not found.');
        updateOrderTrackingSteps(found, status);
        return found;
      });
      res.json({ order });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update order status.';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    const state = loadStore();
    res.json({ coupons: state.coupons });
  });

  app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
    try {
      const body = req.body as Partial<Coupon>;
      if (!body.code?.trim() || !body.value) {
        res.status(400).json({ error: 'Coupon code and value are required.' });
        return;
      }
      const coupon = await withWriteLock((state) => {
        const code = body.code!.trim().toUpperCase();
        const next: Coupon = {
          code,
          discountType: body.discountType === 'flat' ? 'flat' : 'percent',
          value: Math.max(1, Number(body.value)),
          minOrderInr: Math.max(0, Number(body.minOrderInr || 0)),
          maxDiscountInr: Math.max(0, Number(body.maxDiscountInr || 5000)),
          expiresAt: body.expiresAt || '2027-12-31T23:59:59.000Z',
          active: body.active !== false,
          description: body.description?.trim() || `${code} promotional offer`,
        };
        const idx = state.coupons.findIndex((c) => c.code === code);
        if (idx >= 0) state.coupons[idx] = next;
        else state.coupons.unshift(next);
        return next;
      });
      res.status(201).json({ coupon });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save coupon.';
      res.status(400).json({ error: msg });
    }
  });

  app.delete('/api/admin/coupons/:code', requireAdmin, async (req, res) => {
    await withWriteLock((state) => {
      state.coupons = state.coupons.filter((c) => c.code !== req.params.code.toUpperCase());
    });
    res.json({ deleted: true });
  });

  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    const state = loadStore();
    const customers = state.users.map(({ passwordHash: _ph, ...rest }) => rest);
    res.json({ customers });
  });

  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    const { name } = req.body as { name?: string };
    if (!name?.trim()) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const categories = await withWriteLock((state) => {
      const clean = name.trim();
      if (!state.categories.includes(clean)) state.categories.push(clean);
      return state.categories;
    });
    res.status(201).json({ categories });
  });

  app.post('/api/admin/brands', requireAdmin, async (req, res) => {
    const { name } = req.body as { name?: string };
    if (!name?.trim()) {
      res.status(400).json({ error: 'Brand name is required.' });
      return;
    }
    const brands = await withWriteLock((state) => {
      const clean = name.trim();
      if (!state.brands.includes(clean)) state.brands.push(clean);
      return state.brands;
    });
    res.status(201).json({ brands });
  });

  // Vite Dev Middleware or Static Production Build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KRANTHI FASHION HUB server running on http://localhost:${PORT}`);
  });
}

interface StoredAddressInput {
  id?: string;
  label?: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
