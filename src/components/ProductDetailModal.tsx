import { useEffect, useState } from 'react';
import { Check, Heart, Ruler, Scale, ShoppingBag, Sparkles, Star, X } from 'lucide-react';
import type { Product, ProductReview } from '../types/fashion';
import { api, formatInr } from '../lib/api';

interface ProductDetailModalProps {
  productId: string | null;
  wishlistIds: string[];
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onSendToTryOn: (product: Product) => void;
  onSelectRelated: (product: Product) => void;
}

export function ProductDetailModal({
  productId,
  wishlistIds,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onSendToTryOn,
  onSelectRelated,
}: ProductDetailModalProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [chestInput, setChestInput] = useState(40);

  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getProductDetail(productId)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setReviews(res.reviews);
        setRelated(res.related);
        setSelectedImage(0);
        setSelectedSize(res.product.sizes[0] || 'One Size');
        setSelectedColor(res.product.colors[0]?.name || 'Obsidian Black');
        setQty(1);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  if (!productId) return null;

  const smartSizeRecommendation =
    chestInput <= 36 ? 'S / 36' : chestInput <= 38 ? 'M / 38' : chestInput <= 40 ? 'L / 40' : chestInput <= 42 ? 'XL / 42' : 'XXL / 44';

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !reviewComment.trim()) return;
    setReviewSubmitting(true);
    try {
      const res = await api.addReview(product.id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
        userName: reviewName.trim() || undefined,
      });
      setReviews((prev) => [res.review, ...prev]);
      setProduct(res.product);
      setReviewComment('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-4 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Product details"
    >
      <div className="relative w-full max-w-5xl bg-[#111114] border border-[#C6A355]/30 text-[#F5F2EB] my-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 h-10 w-10 flex items-center justify-center bg-[#0B0B0C] border border-white/15 hover:border-[#C6A355]"
        >
          <X className="h-4 w-4" />
        </button>

        {loading ? (
          <div className="p-16 text-center text-sm text-[#A39E93]">Loading garment details...</div>
        ) : error || !product ? (
          <div className="p-12 text-center text-sm text-rose-300">{error || 'Product unavailable.'}</div>
        ) : (
          <div className="p-6 sm:p-8 space-y-10">
            {/* Contiguous Purchase Module */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Gallery */}
              <div className="lg:col-span-6 space-y-3">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B0B0C] border border-white/10">
                  <img
                    src={product.images[selectedImage] || product.images[0]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                {product.images.length > 1 && (
                  <div className="flex gap-3">
                    {product.images.map((img, i) => (
                      <button
                        key={img + i}
                        type="button"
                        onClick={() => setSelectedImage(i)}
                        className={`w-20 aspect-[4/3] overflow-hidden border ${
                          selectedImage === i ? 'border-[#C6A355]' : 'border-white/15 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Purchase Controls */}
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A39E93]">
                    <span className="uppercase tracking-wider text-[#C6A355]">{product.brand}</span>
                    <span>·</span>
                    <span className="font-mono">{product.sku}</span>
                    {product.isDemoInventory && (
                      <>
                        <span>·</span>
                        <span>Demo Inventory</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#F5F2EB]">
                    {product.name}
                  </h2>
                  <div className="mt-2 flex items-center gap-3 text-xs text-[#CFCAC0]">
                    <span className="flex items-center gap-1 text-[#E2C785] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {product.rating.toFixed(1)} ({product.reviewCount} reviews)
                    </span>
                    <span>·</span>
                    <span>{product.audience}</span>
                    <span>·</span>
                    <span>{product.category}</span>
                  </div>
                </div>

                <div className="flex items-baseline gap-3 tabular-nums">
                  <span className="text-2xl font-semibold text-[#F5F2EB]">
                    {formatInr(product.discountPriceInr ?? product.priceInr)}
                  </span>
                  {product.discountPriceInr && (
                    <span className="text-sm text-[#8D887E] line-through">
                      {formatInr(product.priceInr)}
                    </span>
                  )}
                  <span className="text-xs text-[#A39E93]">
                    (+ {product.gstRate}% GST at checkout)
                  </span>
                </div>

                <p className="text-sm text-[#CFCAC0] leading-relaxed">{product.description}</p>

                <div className="text-xs text-[#A39E93] space-y-1 border-y border-white/10 py-3">
                  <p>
                    Material: <span className="text-[#F5F2EB]">{product.material}</span>
                  </p>
                  <p>
                    Supplier: <span className="text-[#F5F2EB]">{product.supplier.name}</span> ({product.supplier.city})
                  </p>
                  <p>
                    Availability:{' '}
                    <span className={product.stock > 0 ? 'text-emerald-300' : 'text-rose-400'}>
                      {product.stock > 0 ? `${product.stock} units ready to ship` : 'Currently Out of Stock'}
                    </span>
                  </p>
                </div>

                {/* Color Selection */}
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#A39E93] mb-2">
                    Color: <span className="text-[#F5F2EB]">{selectedColor}</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        className={`flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors ${
                          selectedColor === c.name
                            ? 'border-[#C6A355] bg-[#C6A355]/10 text-[#F5F2EB]'
                            : 'border-white/15 text-[#A39E93]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/30"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size Selection & Smart Size Guide */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs uppercase tracking-wider text-[#A39E93]">
                      Size: <span className="text-[#F5F2EB]">{selectedSize}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide((v) => !v)}
                      className="flex items-center gap-1 text-xs text-[#C6A355] hover:underline"
                    >
                      <Ruler className="h-3.5 w-3.5" /> Smart Size Guide
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                          selectedSize === s
                            ? 'bg-[#C6A355] text-[#0B0B0C] border-[#C6A355]'
                            : 'border-white/15 text-[#CFCAC0] hover:border-[#C6A355]/60'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {showSizeGuide && (
                    <div className="mt-3 p-4 bg-[#0B0B0C] border border-[#C6A355]/30 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[#E2C785] font-medium">Enter Chest / Bust (inches):</span>
                        <input
                          type="number"
                          min={30}
                          max={52}
                          value={chestInput}
                          onChange={(e) => setChestInput(Number(e.target.value))}
                          className="w-20 bg-[#141417] border border-white/20 px-2 py-1 text-right tabular-nums"
                        />
                      </div>
                      <p className="text-[#CFCAC0]">
                        Smart Fit Recommendation: <strong className="text-[#C6A355]">{smartSizeRecommendation}</strong> (Indian luxury tailored standard).
                      </p>
                    </div>
                  )}
                </div>

                {/* Quantity & Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="flex items-center border border-white/20">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-2.5 text-sm hover:bg-white/5"
                    >
                      −
                    </button>
                    <span className="px-4 py-2.5 text-sm tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                      className="px-3 py-2.5 text-sm hover:bg-white/5"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={product.stock === 0}
                    onClick={() => {
                      onAddToCart(product, selectedSize, selectedColor, qty);
                      onClose();
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:bg-white/10 disabled:text-white/40"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {product.stock === 0 ? 'Out of Stock' : 'Add to Shopping Bag'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    className={`p-3 border ${
                      wishlistIds.includes(product.id)
                        ? 'border-[#C6A355] text-[#C6A355]'
                        : 'border-white/20 text-[#CFCAC0]'
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart className="h-4 w-4" fill={wishlistIds.includes(product.id) ? 'currentColor' : 'none'} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSendToTryOn(product);
                      onClose();
                    }}
                    className="p-3 border border-white/20 text-[#CFCAC0] hover:border-[#C6A355] hover:text-[#C6A355]"
                    title="Open in Virtual Try-On Studio"
                  >
                    <Sparkles className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Customer Reviews */}
            <div className="pt-8 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5">
                <h3 className="font-editorial text-2xl text-[#F5F2EB]">Write a Client Review</h3>
                <form onSubmit={handleSubmitReview} className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-sm text-[#F5F2EB]"
                  />
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-sm text-[#F5F2EB]"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share fabric feel, fit, and finish..."
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-sm text-[#F5F2EB]"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-5 py-2.5 text-xs font-semibold bg-[#F5F2EB] text-[#0B0B0C] hover:bg-[#C6A355]"
                  >
                    {reviewSubmitting ? 'Publishing...' : 'Submit Review'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-editorial text-2xl text-[#F5F2EB]">
                  Verified Impressions ({reviews.length})
                </h3>
                {reviews.length === 0 ? (
                  <p className="text-sm text-[#A39E93]">Be the first client to review this piece.</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="p-4 bg-[#0B0B0C] border border-white/10">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#F5F2EB] flex items-center gap-1.5">
                          {rev.userName}
                          {rev.verifiedPurchase && (
                            <span className="text-[#C6A355] flex items-center gap-0.5">
                              <Check className="h-3 w-3" /> Verified
                            </span>
                          )}
                        </span>
                        <span className="text-[#E2C785] tabular-nums">{rev.rating} / 5</span>
                      </div>
                      <p className="mt-2 text-sm text-[#CFCAC0]">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Related Products */}
            {related.length > 0 && (
              <div className="pt-8 border-t border-white/10">
                <h3 className="font-editorial text-2xl text-[#F5F2EB] mb-4">Complementary Pieces</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {related.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectRelated(rel)}
                      className="text-left bg-[#0B0B0C] border border-white/10 hover:border-[#C6A355]/50 p-3"
                    >
                      <div className="aspect-[4/3] overflow-hidden mb-2">
                        <img src={rel.images[0]} alt={rel.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      </div>
                      <p className="text-xs font-medium text-[#F5F2EB] truncate">{rel.name}</p>
                      <p className="text-xs text-[#C6A355] tabular-nums mt-1">
                        {formatInr(rel.discountPriceInr ?? rel.priceInr)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface CompareModalProps {
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

export function CompareModal({ products, onClose, onRemove, onAddToCart }: CompareModalProps) {
  if (products.length === 0) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto flex items-center justify-center">
      <div className="w-full max-w-5xl bg-[#111114] border border-[#C6A355]/30 p-6 text-[#F5F2EB]">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#C6A355]" />
            <h3 className="font-editorial text-2xl">Side-by-Side Garment Comparison</h3>
          </div>
          <button type="button" onClick={onClose} className="p-2 border border-white/15">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10">
                <th className="py-3 pr-4 text-[#A39E93] font-medium">Attribute</th>
                {products.map((p) => (
                  <th key={p.id} className="py-3 px-4 min-w-[200px]">
                    <div className="aspect-[4/3] mb-2 overflow-hidden bg-[#0B0B0C]">
                      <img src={p.images[0]} alt={p.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    </div>
                    <p className="text-sm font-semibold text-[#F5F2EB]">{p.name}</p>
                    <button
                      type="button"
                      onClick={() => onRemove(p.id)}
                      className="mt-1 text-[11px] text-rose-400 hover:underline"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              <tr>
                <td className="py-3 pr-4 text-[#A39E93]">Price</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-semibold text-[#C6A355] tabular-nums">
                    {formatInr(p.discountPriceInr ?? p.priceInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-[#A39E93]">Brand</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.brand}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-[#A39E93]">Material</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.material}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-[#A39E93]">Available Sizes</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.sizes.join(', ')}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-[#A39E93]">Rating</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 tabular-nums">{p.rating.toFixed(1)} / 5 ({p.reviewCount})</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-[#A39E93]">Action</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4">
                    <button
                      type="button"
                      disabled={p.stock === 0}
                      onClick={() => onAddToCart(p)}
                      className="px-4 py-2 bg-[#C6A355] text-[#0B0B0C] font-semibold disabled:opacity-40"
                    >
                      Add to Bag
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
