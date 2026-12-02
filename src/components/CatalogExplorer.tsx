import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Audience, Category, CollectionTag, Product } from '../types/fashion';
import { api, formatInr } from '../lib/api';
import { ProductCard } from './ProductCard';

interface CatalogExplorerProps {
  categories: string[];
  brands: string[];
  initialAudience?: Audience | 'All';
  initialCategory?: Category | 'All';
  initialCollection?: CollectionTag | 'All';
  wishlistIds: string[];
  compareIds: string[];
  recentlyViewed: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (product: Product) => void;
  onSendToTryOn: (product: Product) => void;
  onOpenCompare: () => void;
  refreshTrigger?: number;
}

const AUDIENCE_TABS: (Audience | 'All')[] = ['All', 'Men', 'Women', 'Kids', 'Unisex'];
const COLLECTION_TABS: (CollectionTag | 'All')[] = [
  'All',
  'Signature',
  'New Arrivals',
  'Trending',
  'Best Sellers',
  'Seasonal',
  'Exclusive Offers',
  'Flash Sale',
];
const COMMON_COLORS = ['All', 'Obsidian Black', 'Antique Gold', 'Alabaster Ivory', 'Charcoal Slate', 'Royal Maroon', 'Emerald Deep', 'Midnight Navy'];
const COMMON_SIZES = ['All', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '38', '40', '42', '30', '32', '34', 'UK 8', 'UK 9', 'Free Size (6.2m)'];

export function CatalogExplorer({
  categories,
  brands,
  initialAudience = 'All',
  initialCategory = 'All',
  initialCollection = 'All',
  wishlistIds,
  compareIds,
  recentlyViewed,
  onSelectProduct,
  onQuickAdd,
  onToggleWishlist,
  onToggleCompare,
  onSendToTryOn,
  onOpenCompare,
  refreshTrigger = 0,
}: CatalogExplorerProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [audience, setAudience] = useState<Audience | 'All'>(initialAudience);
  const [category, setCategory] = useState<Category | 'All'>(initialCategory);
  const [collectionTag, setCollectionTag] = useState<CollectionTag | 'All'>(initialCollection);
  const [brand, setBrand] = useState('All');
  const [size, setSize] = useState('All');
  const [color, setColor] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number>(50000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest'>('featured');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAudience(initialAudience);
    setCategory(initialCategory);
    setCollectionTag(initialCollection);
    setPage(1);
  }, [initialAudience, initialCategory, initialCollection]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getProducts({
        search: debouncedSearch,
        audience,
        category,
        collectionTag,
        brand,
        size,
        color,
        maxPrice: maxPrice < 50000 ? maxPrice : undefined,
        inStockOnly,
        sort,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, audience, category, collectionTag, brand, size, color, maxPrice, inStockOnly, sort, page, refreshTrigger]);

  const resetFilters = () => {
    setSearch('');
    setAudience('All');
    setCategory('All');
    setCollectionTag('All');
    setBrand('All');
    setSize('All');
    setColor('All');
    setMaxPrice(50000);
    setInStockOnly(false);
    setSort('featured');
    setPage(1);
  };

  return (
    <section id="catalogue" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
            Live Demo Inventory · {total.toLocaleString('en-IN')} Curated Pieces
          </p>
          <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
            The Complete Atelier Catalogue
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="px-4 py-2.5 text-xs font-semibold border border-[#C6A355] text-[#C6A355] hover:bg-[#C6A355] hover:text-[#0B0B0C] transition-colors whitespace-nowrap"
            >
              Compare ({compareIds.length}/4)
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-white/20 text-[#F5F2EB] hover:border-[#C6A355] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C6A355]" />
            {showFilters ? 'Hide Filters' : 'Filters & Sizes'}
          </button>
        </div>
      </div>

      {/* Search + Audience + Sort Bar */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 relative">
          <Search className="h-4 w-4 text-[#A39E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sarees, bandhgala, shirts, SKU, silk, watches..."
            aria-label="Search fashion catalogue"
            className="w-full bg-[#141417] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#7D786E] focus:outline-none focus:border-[#C6A355]"
          />
        </div>

        <div className="lg:col-span-5 flex items-center gap-1 overflow-x-auto pb-1">
          {AUDIENCE_TABS.map((aud) => (
            <button
              key={aud}
              type="button"
              onClick={() => {
                setAudience(aud);
                setPage(1);
              }}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                audience === aud
                  ? 'bg-[#C6A355] text-[#0B0B0C]'
                  : 'bg-[#141417] text-[#CFCAC0] border border-white/10 hover:border-[#C6A355]/50'
              }`}
            >
              {aud === 'All' ? 'All Fashion' : aud}
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as typeof sort);
              setPage(1);
            }}
            aria-label="Sort products"
            className="w-full bg-[#141417] border border-white/15 px-3 py-2.5 text-xs text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Horizontal Category Strip */}
      <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => {
            setCategory('All');
            setPage(1);
          }}
          className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap shrink-0 ${
            category === 'All'
              ? 'border-[#C6A355] text-[#C6A355] bg-[#C6A355]/10'
              : 'border-white/10 text-[#A39E93] hover:text-[#F5F2EB]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat as Category);
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap shrink-0 ${
              category === cat
                ? 'border-[#C6A355] text-[#C6A355] bg-[#C6A355]/10'
                : 'border-white/10 text-[#A39E93] hover:text-[#F5F2EB]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Expandable Advanced Filters */}
      {showFilters && (
        <div className="mt-4 p-5 bg-[#141417] border border-[#C6A355]/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs text-[#A39E93] mb-1.5">Collection</label>
            <select
              value={collectionTag}
              onChange={(e) => {
                setCollectionTag(e.target.value as CollectionTag | 'All');
                setPage(1);
              }}
              className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
            >
              {COLLECTION_TABS.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#A39E93] mb-1.5">House / Brand</label>
            <select
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
            >
              <option value="All">All Brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#A39E93] mb-1.5">Size</label>
            <select
              value={size}
              onChange={(e) => {
                setSize(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
            >
              {COMMON_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#A39E93] mb-1.5">Color Tone</label>
            <select
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
            >
              {COMMON_COLORS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-[#A39E93] mb-1.5">
              <span>Max Price</span>
              <span className="tabular-nums text-[#C6A355]">
                {maxPrice >= 50000 ? 'Any' : formatInr(maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={1000}
              max={50000}
              step={500}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className="w-full accent-[#C6A355]"
            />
            <div className="mt-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-[#CFCAC0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#C6A355]"
                />
                In Stock Only
              </label>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#C6A355] hover:underline flex items-center gap-1"
              >
                <X className="h-3 w-3" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {error ? (
        <div className="mt-8 p-8 border border-rose-500/40 bg-rose-950/20 text-center">
          <p className="text-sm text-rose-200">{error}</p>
        </div>
      ) : loading ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-[340px] bg-[#141417] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-8 p-12 border border-white/10 bg-[#141417] text-center">
          <p className="font-editorial text-2xl text-[#F5F2EB]">No garments match these filters</p>
          <p className="mt-2 text-sm text-[#A39E93]">
            Try broadening your price ceiling, size, or category selection.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-5 py-2.5 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C]"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              isWishlisted={wishlistIds.includes(p.id)}
              isCompared={compareIds.includes(p.id)}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
              onToggleWishlist={onToggleWishlist}
              onToggleCompare={onToggleCompare}
              onSendToTryOn={onSendToTryOn}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-between border-t border-white/10 pt-6">
          <p className="text-xs text-[#A39E93] tabular-nums">
            Page {page} of {totalPages} · {total.toLocaleString('en-IN')} items
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 px-3.5 py-2 text-xs border border-white/15 text-[#F5F2EB] disabled:opacity-40 hover:border-[#C6A355]"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 px-3.5 py-2 text-xs border border-white/15 text-[#F5F2EB] disabled:opacity-40 hover:border-[#C6A355]"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Recently Viewed Strip */}
      {recentlyViewed.length > 0 && (
        <div className="mt-14 pt-10 border-t border-white/10">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-editorial text-2xl text-[#F5F2EB]">Recently Viewed</h3>
            <span className="text-xs text-[#A39E93]">Your browsing history</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {recentlyViewed.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item)}
                className="text-left bg-[#141417] border border-white/10 hover:border-[#C6A355]/50 p-2.5 transition-colors"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B0B0C]">
                  <img
                    src={item.images[0]}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-2 text-xs font-medium text-[#F5F2EB] truncate">{item.name}</p>
                <p className="mt-0.5 text-xs text-[#C6A355] tabular-nums">
                  {formatInr(item.discountPriceInr ?? item.priceInr)}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
