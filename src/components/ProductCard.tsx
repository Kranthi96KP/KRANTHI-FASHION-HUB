import { useState } from 'react';
import { Heart, Scale, ShoppingBag, Sparkles, Star } from 'lucide-react';
import type { Product } from '../types/fashion';
import { formatInr } from '../lib/api';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  isCompared: boolean;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (product: Product) => void;
  onSendToTryOn: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  isCompared,
  onSelect,
  onQuickAdd,
  onToggleWishlist,
  onToggleCompare,
  onSendToTryOn,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const effectivePrice = product.discountPriceInr ?? product.priceInr;
  const discountPct =
    product.discountPriceInr && product.discountPriceInr < product.priceInr
      ? Math.round(((product.priceInr - product.discountPriceInr) / product.priceInr) * 100)
      : 0;

  const stockLabel =
    product.stock === 0
      ? 'Out of Stock'
      : product.stock <= product.lowStockThreshold
        ? `Only ${product.stock} left`
        : 'In Stock';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 5, ry: x * 5 });
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="group flex flex-col bg-[#141417] border border-[#C6A355]/20 hover:border-[#C6A355]/55 transition-colors"
    >
      {/* Image Stage: 4:3 consistent aspect ratio */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E0E11]">
        {!imgError && product.images[0] ? (
          <img
            src={product.images[0]}
            alt={`${product.name} by ${product.brand}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
            onClick={() => onSelect(product)}
            className="h-full w-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            onClick={() => onSelect(product)}
            className="h-full w-full cursor-pointer flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#19191E] via-[#121215] to-[#0B0B0C]"
          >
            <span className="font-editorial text-2xl text-[#C6A355] tracking-wide">
              {product.brand}
            </span>
            <span className="mt-2 text-xs text-[#A39E93]">{product.category}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/75 via-transparent to-transparent" />

        {/* Single clean top-left text tag (no pill badge spam) */}
        <div className="absolute top-3 left-3 text-[11px] font-medium tracking-wider uppercase text-[#E2C785] bg-[#0B0B0C]/80 px-2.5 py-1 border border-[#C6A355]/30">
          {product.collectionTags[0] || product.category}
        </div>

        {/* Action affordances */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`h-9 w-9 flex items-center justify-center border transition-colors ${
              isWishlisted
                ? 'bg-[#C6A355] text-[#0B0B0C] border-[#C6A355]'
                : 'bg-[#0B0B0C]/80 text-[#F5F2EB] border-white/15 hover:border-[#C6A355]'
            }`}
          >
            <Heart className="h-4 w-4" fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-label={isCompared ? 'Remove from comparison' : 'Compare product'}
            className={`h-9 w-9 flex items-center justify-center border transition-colors ${
              isCompared
                ? 'bg-[#F5F2EB] text-[#0B0B0C] border-[#F5F2EB]'
                : 'bg-[#0B0B0C]/80 text-[#F5F2EB] border-white/15 hover:border-[#C6A355]'
            }`}
          >
            <Scale className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom quick-try-on button */}
        <button
          type="button"
          onClick={() => onSendToTryOn(product)}
          className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-[#F5F2EB] bg-[#0B0B0C]/85 hover:bg-[#C6A355] hover:text-[#0B0B0C] px-2.5 py-1.5 border border-white/15 transition-colors whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Try-On
        </button>
      </div>

      {/* Product Metadata & CTA */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#A39E93]">
            <span className="uppercase tracking-wider truncate">{product.brand}</span>
            <span className="flex items-center gap-1 tabular-nums shrink-0 text-[#E2C785]">
              <Star className="h-3 w-3 fill-current" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="mt-1.5 text-left text-base font-semibold text-[#F5F2EB] hover:text-[#C6A355] transition-colors line-clamp-2 leading-snug"
          >
            {product.name}
          </button>

          <div className="mt-1.5 flex items-center gap-2 text-xs text-[#A39E93]">
            <span>{product.audience}</span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className={product.stock === 0 ? 'text-rose-400' : product.stock <= product.lowStockThreshold ? 'text-amber-300' : 'text-emerald-300'}>
              {stockLabel}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-[#F5F2EB]">
              {formatInr(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <>
                <span className="text-xs text-[#8D887E] line-through">
                  {formatInr(product.priceInr)}
                </span>
                <span className="text-xs font-medium text-[#C6A355]">-{discountPct}%</span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock === 0}
            onClick={() => onQuickAdd(product)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:bg-white/10 disabled:text-white/40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {product.stock === 0 ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
