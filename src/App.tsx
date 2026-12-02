import { useEffect, useState } from 'react';
import { ArrowRight, Heart, ShoppingBag, Sparkles, X } from 'lucide-react';
import type {
  Audience,
  CartItem,
  Category,
  CollectionTag,
  Order,
  Product,
  UserPublic,
} from './types/fashion';
import { api, formatInr, type CatalogMetaResponse } from './lib/api';
import { CatalogExplorer } from './components/CatalogExplorer';
import { CompareModal, ProductDetailModal } from './components/ProductDetailModal';
import { AIStylistStudio } from './components/AIStylistStudio';
import { VirtualTryOnStudio } from './components/VirtualTryOnStudio';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { AccountAndTrackingView } from './components/AccountAndTrackingView';
import { AdminDashboard } from './components/AdminDashboard';
import { LoginPage } from './components/LoginPage';

const HERO_IMG = '/src/assets/images/hero_editorial_couture_1796220312365.jpg';
const MENS_IMG = '/src/assets/images/collection_mens_tailoring_1796220311761.jpg';
const WOMENS_IMG = '/src/assets/images/collection_womens_dharmavaram_1796220311559.jpg';
const STREET_IMG = '/src/assets/images/collection_streetwear_outerwear_1796220313247.jpg';
const ACC_IMG = '/src/assets/images/collection_footwear_accessories_1796220312887.jpg';
const LOOKBOOK_IMG = '/src/assets/images/stylist_atelier_lookbook_1796220313627.jpg';

const SPOTLIGHT_COLLECTIONS: {
  title: string;
  subtitle: string;
  image: string;
  audience: Audience | 'All';
  category: Category | 'All';
  collection: CollectionTag | 'All';
}[] = [
  {
    title: "Men's Savile & Bandhgala",
    subtitle: 'Formal Wear · Shirts · Blazers',
    image: MENS_IMG,
    audience: 'Men',
    category: 'Formal Wear',
    collection: 'All',
  },
  {
    title: 'Dharamavaram Royal Silks',
    subtitle: 'Handloom Sarees · Kurtis · Ethnic',
    image: WOMENS_IMG,
    audience: 'Women',
    category: 'Sarees',
    collection: 'All',
  },
  {
    title: 'Monolith Streetwear',
    subtitle: 'Jackets · Hoodies · Denim',
    image: STREET_IMG,
    audience: 'All',
    category: 'Jackets',
    collection: 'All',
  },
  {
    title: 'Footwear & Timepieces',
    subtitle: 'Leather Oxfords · Chronographs · Bags',
    image: ACC_IMG,
    audience: 'All',
    category: 'Footwear',
    collection: 'All',
  },
];

export default function App() {
  const [introVisible, setIntroVisible] = useState(true);
  const [promoVisible, setPromoVisible] = useState(true);

  const [meta, setMeta] = useState<CatalogMetaResponse | null>(null);
  const [featuredSample, setFeaturedSample] = useState<Product[]>([]);
  const [catalogAudience, setCatalogAudience] = useState<Audience | 'All'>('All');
  const [catalogCategory, setCatalogCategory] = useState<Category | 'All'>('All');
  const [catalogCollection, setCatalogCollection] = useState<CollectionTag | 'All'>('All');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [pageView, setPageView] = useState<'store' | 'login'>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/login' ? 'login' : 'store'
  );
  const [loginTab, setLoginTab] = useState<'login' | 'register' | 'admin'>('login');

  const [user, setUser] = useState<UserPublic | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);

  const [compareProducts, setCompareProducts] = useState<Product[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [tryOnProducts, setTryOnProducts] = useState<Product[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setPageView(window.location.pathname === '/login' ? 'login' : 'store');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIntroVisible(false), 950);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    api
      .getMeta()
      .then((m) => setMeta(m))
      .catch(() => {});
    api
      .getProducts({ limit: 12, page: 1 })
      .then((res) => {
        setFeaturedSample(res.items);
        setTryOnProducts((prev) => (prev.length ? prev : res.items.slice(0, 3)));
      })
      .catch(() => {});
  }, [refreshTrigger]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  const handleSelectProduct = (product: Product) => {
    setActiveProductId(product.id);
    setRecentlyViewed((prev) => [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 6));
  };

  const handleAddToCart = (product: Product, size?: string, color?: string, quantity = 1) => {
    if (product.stock === 0) {
      showToast(`${product.name} is currently out of stock.`);
      return;
    }
    const chosenSize = size || product.sizes[0] || 'One Size';
    const chosenColor = color || product.colors[0]?.name || 'Obsidian Black';
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.size === chosenSize && i.color === chosenColor
      );
      if (idx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(product.stock, next[idx].quantity + quantity);
        next[idx] = { ...next[idx], quantity: nextQty };
        return next;
      }
      return [...prev, { product, size: chosenSize, color: chosenColor, quantity: Math.min(product.stock, quantity) }];
    });
    showToast(`Added ${product.name} to Shopping Bag.`);
  };

  const handleAddBundleToCart = (products: Product[]) => {
    const available = products.filter((p) => p.stock > 0);
    if (!available.length) {
      showToast('Selected items are currently out of stock.');
      return;
    }
    available.forEach((p) => handleAddToCart(p));
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, size: string, color: string, nextQty: number) => {
    if (nextQty <= 0) {
      handleRemoveCartItem(productId, size, color);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId && i.size === size && i.color === color
          ? { ...i, quantity: Math.min(i.product.stock, nextQty) }
          : i
      )
    );
  };

  const handleRemoveCartItem = (productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.product.id === productId && i.size === size && i.color === color))
    );
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from Wishlist.' : 'Saved to Wishlist.');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleOpenWishlist = async () => {
    setWishlistOpen(true);
    const loaded: Product[] = [];
    for (const id of wishlistIds) {
      const cached = featuredSample.find((p) => p.id === id) || recentlyViewed.find((p) => p.id === id);
      if (cached) {
        loaded.push(cached);
      } else {
        try {
          const detail = await api.getProductDetail(id);
          loaded.push(detail.product);
        } catch {
          // ignore missing
        }
      }
    }
    setWishlistProducts(loaded);
  };

  const handleToggleCompare = (product: Product) => {
    setCompareProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) return prev.filter((p) => p.id !== product.id);
      if (prev.length >= 4) {
        showToast('You can compare up to 4 garments at a time.');
        return prev;
      }
      showToast(`Added ${product.name} to comparison.`);
      return [...prev, product];
    });
  };

  const handleSendToTryOn = (product: Product) => {
    setTryOnProducts((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 3);
    });
    document.getElementById('try-on')?.scrollIntoView({ behavior: 'smooth' });
    showToast(`${product.name} loaded into Virtual Try-On Studio.`);
  };

  const jumpToCollection = (
    audience: Audience | 'All',
    category: Category | 'All',
    collection: CollectionTag | 'All'
  ) => {
    setCatalogAudience(audience);
    setCatalogCategory(category);
    setCatalogCollection(collection);
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOrderSuccess = (_order: Order) => {
    setCart([]);
    setRefreshTrigger((n) => n + 1);
  };

  const totalBagCount = cart.reduce((s, i) => s + i.quantity, 0);

  const openLoginPage = (tab: 'login' | 'register' | 'admin' = 'login') => {
    setLoginTab(tab);
    setPageView('login');
    window.history.pushState({}, '', '/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const returnToStore = (sectionId?: string) => {
    setPageView('store');
    window.history.pushState({}, '', '/');
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (pageView === 'login') {
    return (
      <LoginPage
        initialTab={loginTab}
        currentUser={user}
        onBackToStore={() => returnToStore()}
        onAuthSuccess={(signedInUser, destination) => {
          setUser(signedInUser);
          showToast(`Welcome, ${signedInUser.name}`);
          returnToStore(destination === 'store' ? undefined : destination);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F5F2EB]">
      {/* Cinematic Intro Curtain (brief, non-blocking, 1-click skip) */}
      {introVisible && (
        <div
          onClick={() => setIntroVisible(false)}
          className="fixed inset-0 z-[70] bg-[#0B0B0C] flex flex-col items-center justify-center text-center px-6 cursor-pointer transition-opacity duration-500"
        >
          <p className="text-xs uppercase tracking-[0.38em] text-[#C6A355]">
            Dharamavaram · Andhra Pradesh · Est. by Kranthi Kumar
          </p>
          <h1 className="mt-4 font-editorial text-4xl sm:text-6xl font-semibold tracking-wider text-[#F5F2EB]">
            KRANTHI FASHION HUB
          </h1>
          <div className="mt-5 h-px w-32 bg-[#C6A355]/60" />
        </div>
      )}

      {/* Slim Dismissible Promo Strip (<= 36px) */}
      {promoVisible && (
        <div className="bg-[#141417] border-b border-[#C6A355]/25 px-4 h-9 flex items-center justify-center relative text-[11px] sm:text-xs text-[#E2C785] no-print">
          <span className="truncate pr-6">
            Complimentary Insured Delivery Across India Over ₹2,999 · Code: KRANTHI15
          </span>
          <button
            type="button"
            onClick={() => setPromoVisible(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 text-[#A39E93] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#0B0B0C]/92 backdrop-blur-md border-b border-white/10 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-editorial text-xl sm:text-2xl font-semibold tracking-wider text-[#F5F2EB] whitespace-nowrap shrink-0"
          >
            KRANTHI FASHION HUB
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium tracking-wider uppercase text-[#CFCAC0]">
            <a href="#catalogue" className="hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0">
              Catalogue
            </a>
            <a href="#ai-stylist" className="hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0">
              AI Stylist
            </a>
            <a href="#try-on" className="hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0">
              Try-On
            </a>
            {user ? (
              <a href="#account" className="hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0">
                Account
              </a>
            ) : (
              <button
                type="button"
                onClick={() => openLoginPage('login')}
                className="uppercase hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
            {user?.role === 'admin' ? (
              <a href="#admin" className="hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0">
                Admin
              </a>
            ) : (
              <button
                type="button"
                onClick={() => openLoginPage('admin')}
                className="uppercase hover:text-[#C6A355] transition-colors whitespace-nowrap shrink-0"
              >
                Admin
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Bag ({totalBagCount})
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Storefront Hero Section */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between bg-[#141417] border border-[#C6A355]/25 p-8 sm:p-10">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
                  Dharamavaram, Andhra Pradesh · Kranthi Kumar Atelier
                </p>
                <h1 className="mt-4 font-editorial text-4xl sm:text-5xl font-semibold leading-[1.08] text-[#F5F2EB]">
                  Dharamavaram Heritage Meets Modern Couture
                </h1>
                <p className="mt-5 text-sm text-[#CFCAC0] leading-relaxed">
                  Explore {meta?.totalCatalogProducts?.toLocaleString('en-IN') || '1,050+'} handloom silks, Savile-cut bandhgalas, contemporary streetwear, footwear, and timepieces—curated with Gemini AI styling and real-time Indian inventory.
                </p>
              </div>

              <div className="mt-8 space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => jumpToCollection('All', 'All', 'All')}
                    className="flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] transition-colors whitespace-nowrap"
                  >
                    Explore Collection <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#ai-stylist"
                    className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E2C785] hover:text-[#C6A355] whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Launch AI Stylist
                  </a>
                </div>

                {/* Quick Utility Strip inside Hero (Wishlist & Collection Shortcuts) */}
                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A39E93]">
                  <div className="flex flex-wrap gap-3">
                    {(['New Arrivals', 'Trending', 'Best Sellers', 'Flash Sale'] as CollectionTag[]).map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => jumpToCollection('All', 'All', col)}
                        className="hover:text-[#C6A355] transition-colors"
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openLoginPage(user ? 'login' : 'register')}
                      className="hover:text-[#C6A355] transition-colors whitespace-nowrap"
                    >
                      {user ? `Signed in: ${user.name.split(' ')[0]}` : 'Sign In / Register'}
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenWishlist}
                      className="flex items-center gap-1 text-[#E2C785] hover:text-[#C6A355] whitespace-nowrap"
                    >
                      <Heart className="h-3.5 w-3.5" /> Wishlist ({wishlistIds.length})
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 relative overflow-hidden border border-white/10 min-h-[340px]">
              <img
                src={HERO_IMG}
                alt="KRANTHI FASHION HUB Luxury Black and Gold Couture Editorial"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2C785]">
                    Seasonal Signature Edit
                  </p>
                  <p className="font-editorial text-2xl text-[#F5F2EB]">
                    The Sovereign Noir & Zari Lookbook
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToCollection('All', 'All', 'Signature')}
                  className="px-4 py-2 text-xs font-semibold bg-[#0B0B0C]/85 text-[#F5F2EB] border border-[#C6A355]/50 hover:bg-[#C6A355] hover:text-[#0B0B0C] transition-colors"
                >
                  Shop Signature Edit
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Spotlight Collection Row directly below Hero split */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SPOTLIGHT_COLLECTIONS.map((col) => (
              <button
                key={col.title}
                type="button"
                onClick={() => jumpToCollection(col.audience, col.category, col.collection)}
                className="group text-left bg-[#141417] border border-white/10 hover:border-[#C6A355]/55 transition-colors overflow-hidden"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B0B0C]">
                  <img
                    src={col.image}
                    alt={col.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4">
                  <p className="font-editorial text-xl text-[#F5F2EB] group-hover:text-[#C6A355] transition-colors">
                    {col.title}
                  </p>
                  <p className="mt-1 text-xs text-[#A39E93]">{col.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Full Searchable & Filterable 1,050+ Product Catalogue */}
        <CatalogExplorer
          categories={meta?.categories || []}
          brands={meta?.brands || []}
          initialAudience={catalogAudience}
          initialCategory={catalogCategory}
          initialCollection={catalogCollection}
          wishlistIds={wishlistIds}
          compareIds={compareProducts.map((p) => p.id)}
          recentlyViewed={recentlyViewed}
          onSelectProduct={handleSelectProduct}
          onQuickAdd={(p) => handleAddToCart(p)}
          onToggleWishlist={handleToggleWishlist}
          onToggleCompare={handleToggleCompare}
          onSendToTryOn={handleSendToTryOn}
          onOpenCompare={() => setCompareOpen(true)}
          refreshTrigger={refreshTrigger}
        />

        {/* AI Fashion Stylist & Conversational Concierge */}
        <AIStylistStudio
          onAddBundleToCart={handleAddBundleToCart}
          onSelectProduct={handleSelectProduct}
        />

        {/* Virtual Try-On & 3D Outfit Combination Studio */}
        <VirtualTryOnStudio
          selectedProducts={tryOnProducts}
          catalogSample={featuredSample}
          onAddProductToSlot={(p) =>
            setTryOnProducts((prev) => [p, ...prev.filter((i) => i.id !== p.id)].slice(0, 3))
          }
          onRemoveProduct={(id) =>
            setTryOnProducts((prev) => prev.filter((i) => i.id !== id))
          }
          onAddEnsembleToCart={handleAddBundleToCart}
        />

        {/* Heritage Craftsmanship Story */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 aspect-[3/4] overflow-hidden border border-[#C6A355]/25">
              <img
                src={LOOKBOOK_IMG}
                alt="KRANTHI FASHION HUB Atelier Tailoring"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
                Our Heritage · Dharamavaram, Andhra Pradesh
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
                From Handloom Silk Guilds to Contemporary Global Silhouettes
              </h2>
              <p className="text-sm text-[#CFCAC0] leading-relaxed">
                Founded and engineered by <strong className="text-[#F5F2EB]">Kranthi Kumar</strong> in Dharamavaram—the silk capital of Andhra Pradesh—KRANTHI FASHION HUB unites centuries-old zari handloom artistry with precision Italian-inspired tailoring, real-time inventory governance, and intelligent personal styling.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                <div className="p-4 bg-[#141417] border border-white/10">
                  <p className="font-editorial text-2xl text-[#C6A355] tabular-nums">1,050+</p>
                  <p className="mt-1 text-xs text-[#A39E93]">Catalogued SKUs across 16 Categories</p>
                </div>
                <div className="p-4 bg-[#141417] border border-white/10">
                  <p className="font-editorial text-2xl text-[#C6A355] tabular-nums">100%</p>
                  <p className="mt-1 text-xs text-[#A39E93]">GST-Compliant Invoices & Atomic Stock</p>
                </div>
                <div className="p-4 bg-[#141417] border border-white/10">
                  <p className="font-editorial text-2xl text-[#C6A355] tabular-nums">INR (₹)</p>
                  <p className="mt-1 text-xs text-[#A39E93]">UPI, Cards & NetBanking Test Mode</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Client Account, Saved Addresses & Live Order Tracking */}
        <AccountAndTrackingView
          user={user}
          onUserChange={setUser}
          onInventoryMutated={() => setRefreshTrigger((n) => n + 1)}
        />

        {/* Owner Admin Dashboard */}
        <AdminDashboard
          user={user}
          onUserChange={setUser}
          onCatalogChanged={() => setRefreshTrigger((n) => n + 1)}
        />
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#080809] py-12 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs text-[#A39E93]">
          <div className="space-y-2">
            <p className="font-editorial text-xl text-[#F5F2EB]">KRANTHI FASHION HUB</p>
            <p>Owned & Developed by Kranthi Kumar</p>
            <p>Dharamavaram, Andhra Pradesh, India · Currency: INR (₹)</p>
          </div>
          <div className="space-y-2">
            <p className="uppercase tracking-wider text-[#C6A355]">Client Navigation</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <a href="#catalogue" className="hover:text-[#F5F2EB]">Catalogue</a>
              <a href="#ai-stylist" className="hover:text-[#F5F2EB]">AI Stylist</a>
              <a href="#try-on" className="hover:text-[#F5F2EB]">Virtual Try-On</a>
              <a href="#account" className="hover:text-[#F5F2EB]">Track Order</a>
              <a href="#admin" className="hover:text-[#F5F2EB]">Admin Console</a>
            </div>
          </div>
          <div className="space-y-2 md:text-right">
            <p className="uppercase tracking-wider text-[#C6A355]">Open Source & Portfolio</p>
            <p>GitHub: github.com/Kranthi96KP/kranthi-fashion-hub</p>
            <p>© {new Date().getFullYear()} KRANTHI FASHION HUB. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Wishlist Modal */}
      {wishlistOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="w-full max-w-2xl bg-[#111114] border border-[#C6A355]/30 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-editorial text-2xl">Saved Wishlist ({wishlistIds.length})</h3>
              <button type="button" onClick={() => setWishlistOpen(false)} className="p-2 border border-white/15">
                <X className="h-4 w-4" />
              </button>
            </div>
            {wishlistProducts.length === 0 ? (
              <p className="text-sm text-[#A39E93] py-8 text-center">No garments saved to your wishlist yet.</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {wishlistProducts.map((wp) => (
                  <div key={wp.id} className="flex items-center justify-between gap-4 p-3 bg-[#0B0B0C] border border-white/10 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={wp.images[0]} alt={wp.name} referrerPolicy="no-referrer" className="w-14 h-14 object-cover" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F5F2EB] truncate">{wp.name}</p>
                        <p className="text-[#C6A355] tabular-nums">{formatInr(wp.discountPriceInr ?? wp.priceInr)}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          handleAddToCart(wp);
                          setWishlistOpen(false);
                        }}
                        className="px-3 py-1.5 bg-[#C6A355] text-[#0B0B0C] font-semibold"
                      >
                        Add to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleWishlist(wp.id);
                          setWishlistProducts((prev) => prev.filter((p) => p.id !== wp.id));
                        }}
                        className="px-2.5 py-1.5 border border-white/15 text-rose-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product Detail, Compare, and Cart/Checkout Modals */}
      <ProductDetailModal
        productId={activeProductId}
        wishlistIds={wishlistIds}
        onClose={() => setActiveProductId(null)}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
        onSendToTryOn={handleSendToTryOn}
        onSelectRelated={handleSelectProduct}
      />

      {compareOpen && (
        <CompareModal
          products={compareProducts}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => setCompareProducts((prev) => prev.filter((p) => p.id !== id))}
          onAddToCart={(p) => handleAddToCart(p)}
        />
      )}

      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderSuccess={handleOrderSuccess}
      />

      {/* Non-blocking Feedback Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#141417] border border-[#C6A355] px-4 py-3 text-xs text-[#F5F2EB] shadow-2xl no-print">
          {toast}
        </div>
      )}
    </div>
  );
}
