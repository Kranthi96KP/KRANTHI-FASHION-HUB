# KRANTHI FASHION HUB

**Luxury Indian Heritage Couture & Contemporary Fashion E-Commerce Platform**  
Owned & Developed by **Kranthi Kumar** · **Dharamavaram, Andhra Pradesh, India**  
Currency: **INR (₹)** · GitHub: [`Kranthi96KP/kranthi-fashion-hub`](https://github.com/Kranthi96KP)

---

## Key Features

- **Luxury Black, Gold & White Editorial Storefront**: Cinematic intro curtain, 3D perspective product cards, responsive layout, and curated Dharmavaram silk & contemporary fashion lookbooks.
- **Scalable 1,050+ Product Catalogue**: Demo inventory across 16 categories (`Sarees`, `Ethnic Wear`, `Traditional Dresses`, `Kurtis`, `Formal Wear`, `Casual Wear`, `Shirts`, `T-Shirts`, `Jeans`, `Trousers`, `Jackets`, `Hoodies`, `Footwear`, `Watches`, `Bags`, `Accessories`) and all audiences (`Men`, `Women`, `Kids`, `Unisex`), with instant search, multi-faceted filtering, price range slider, sorting, pagination, wishlist, side-by-side comparison, and recently viewed items.
- **AI Fashion Stylist & Concierge (Gemini)**: Server-side `@google/genai` (`gemini-4-hydrogen`) integration for body-measurement outfit curation, color harmony advice, conversational shopping assistant, Virtual Try-On proportion analysis, and AI product description generation.
- **Real-Time Atomic Inventory & Checkout**: Mutex-locked stock validation prevents overselling; cancellations automatically restore inventory. Supports promo coupons (`KRANTHI15`, `DHARAMAVARAM10`, `ATELIER1000`), pan-India shipping rules, GST-ready printable invoices, and Indian payment methods (`UPI`, `Cards`, `NetBanking`) in explicit Test Mode / Razorpay Test API.
- **Complete Admin Command Center**: First-run owner claim or `ADMIN_PASSCODE` authentication, KPI & SVG category analytics, low-stock & out-of-stock alerts, product CRUD, image uploads, bulk CSV export/import (to replace demo inventory), order status management, coupon CRUD, and customer directory.

---

## Project Structure

```text
kranthi-fashion-hub/
├── server.ts                          # Express + Vite full-stack server & REST APIs
├── index.html                         # SEO metadata, OpenGraph, Schema.org JSON-LD
├── .env.example                       # Safe environment variable template
├── supabase/
│   └── schema.sql                     # Production PostgreSQL / Supabase schema & atomic order RPC
├── docs/
│   └── BEGINNER_GUIDE_EN_TE.md        # Step-by-step English & Telugu beginner guide
└── src/
    ├── index.css                      # Tailwind CSS v4 luxury theme & print styles
    ├── types/fashion.ts               # Shared TypeScript interfaces
    ├── lib/api.ts                     # Typed API client with in-memory Bearer auth
    ├── server/
    │   ├── auth.ts                    # scrypt hashing & HMAC-SHA256 session tokens
    │   ├── gemini.ts                  # Server-side @google/genai Stylist, Chat & Try-On
    │   ├── seedCatalog.ts             # 1,050+ SKU demo inventory generator
    │   └── store.ts                   # Persistent atomic transactional store
    └── components/
        ├── ProductCard.tsx            # 3D tilt product card with wishlist & compare
        ├── CatalogExplorer.tsx        # Search, multi-filter, sort & pagination
        ├── ProductDetailModal.tsx     # Contiguous purchase module, smart size guide & reviews
        ├── AIStylistStudio.tsx        # AI Outfit Architect & Shopping Concierge
        ├── VirtualTryOnStudio.tsx     # 3D layered outfit preview & Gemini tailoring audit
        ├── CartCheckoutDrawer.tsx     # Bag, coupons, Indian test payments & GST invoice
        ├── AccountAndTrackingView.tsx # Client auth, saved addresses, order history & tracking
        └── AdminDashboard.tsx         # Owner analytics, stock alerts, CSV & CRUD console
```

---

## Local Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and add your keys (never commit .env)
cp .env.example .env

# 3. Start full-stack development server on port 3000
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
```

---

## Git & GitHub Setup (`Kranthi96KP`)

```bash
git init
git add .
git commit -m "feat: initial KRANTHI FASHION HUB full-stack luxury e-commerce platform"
git branch -M main
git remote add origin https://github.com/Kranthi96KP/kranthi-fashion-hub.git
git push -u origin main
```

> **Security Note**: `.gitignore` excludes `.env`, `node_modules/`, `dist/`, and `.data/`. Never commit API keys or private credentials to GitHub.

---

## Free-Tier Deployment Guide (Vercel / Render + Supabase)

1. **Database**: Create a free Supabase project, open the **SQL Editor**, and run `supabase/schema.sql` to create all relational tables and the `place_order_atomic` stock-safe PostgreSQL function.
2. **Environment Variables**: Configure `GEMINI_API_KEY`, `ADMIN_PASSCODE`, `RAZORPAY_KEY_ID` (`rzp_test_*`), `RAZORPAY_KEY_SECRET`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` in your hosting dashboard's Secret / Environment Variables panel.
3. **Full-Stack Hosting**: Deploy to Render, Railway, Fly.io, or Cloud Run using `npm run build` and `npm run start` (`node server.ts`), or split API routes into Vercel Serverless Functions (`/api/*`).
