import { useState } from 'react';
import { Layers, ShoppingBag, Sparkles, X } from 'lucide-react';
import type { Product } from '../types/fashion';
import { api, formatInr } from '../lib/api';

interface VirtualTryOnStudioProps {
  selectedProducts: Product[];
  catalogSample: Product[];
  onAddProductToSlot: (product: Product) => void;
  onRemoveProduct: (productId: string) => void;
  onAddEnsembleToCart: (products: Product[]) => void;
}

export function VirtualTryOnStudio({
  selectedProducts,
  catalogSample,
  onAddProductToSlot,
  onRemoveProduct,
  onAddEnsembleToCart,
}: VirtualTryOnStudioProps) {
  const [heightCm, setHeightCm] = useState(174);
  const [chestOrBustInches, setChestOrBustInches] = useState(39);
  const [waistInches, setWaistInches] = useState(32);
  const [skinUndertone, setSkinUndertone] = useState('Warm Golden');
  const [occasion, setOccasion] = useState('Evening Gala & Reception');
  const [mannequinRotate, setMannequinRotate] = useState(0);

  const [analysis, setAnalysis] = useState<{
    overallVerdict: string;
    silhouetteBalance: string;
    colorHarmony: string;
    recommendedSizes: string[];
    tailoringTips: string[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeItems = selectedProducts.length > 0 ? selectedProducts : catalogSample.slice(0, 3);
  const totalInr = activeItems.reduce((s, p) => s + (p.discountPriceInr ?? p.priceInr), 0);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.runTryOnAnalysis({
        productIds: activeItems.map((p) => p.id),
        heightCm,
        chestOrBustInches,
        waistInches,
        skinUndertone,
        occasion,
      });
      setAnalysis(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate Virtual Try-On look.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="try-on" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
            3D Silhouette & Outfit Combination Lab
          </p>
          <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
            Virtual Try-On & Proportion Studio
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onAddEnsembleToCart(activeItems)}
          className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] whitespace-nowrap self-start"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Add Ensemble ({formatInr(totalInr)})
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Interactive 3D Layered Look Preview */}
        <div className="lg:col-span-5 bg-[#141417] border border-[#C6A355]/25 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#A39E93] mb-4">
              <span className="flex items-center gap-1.5 text-[#C6A355]">
                <Layers className="h-3.5 w-3.5" /> Interactive 3D Look Stack
              </span>
              <span className="tabular-nums">{heightCm} cm · {chestOrBustInches}" / {waistInches}"</span>
            </div>

            <div className="relative h-80 flex items-center justify-center perspective-1200 overflow-hidden bg-[#0B0B0C] border border-white/10 p-4">
              <div
                style={{
                  transform: `rotateY(${mannequinRotate}deg)`,
                  transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="flex items-center justify-center gap-3 preserve-3d"
              >
                {activeItems.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      transform: `translateZ(${(activeItems.length - idx) * 18}px)`,
                    }}
                    className="relative w-32 sm:w-36 bg-[#141417] border border-[#C6A355]/40 p-2 shadow-2xl"
                  >
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[3/4] object-cover"
                    />
                    <p className="mt-1.5 text-[11px] font-medium text-[#F5F2EB] truncate">
                      {item.category}
                    </p>
                    <p className="text-[10px] text-[#C6A355] tabular-nums">
                      {formatInr(item.discountPriceInr ?? item.priceInr)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-[#A39E93] mb-1">
                <span>3D Look Rotation Angle</span>
                <span className="tabular-nums">{mannequinRotate}°</span>
              </div>
              <input
                type="range"
                min={-28}
                max={28}
                value={mannequinRotate}
                onChange={(e) => setMannequinRotate(Number(e.target.value))}
                className="w-full accent-[#C6A355]"
              />
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
            <p className="text-xs text-[#A39E93]">Selected Ensemble Pieces (max 3):</p>
            <div className="flex flex-wrap gap-2">
              {activeItems.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#0B0B0C] border border-white/15"
                >
                  <span className="truncate max-w-[150px]">{item.name}</span>
                  {selectedProducts.some((s) => s.id === item.id) && (
                    <button
                      type="button"
                      onClick={() => onRemoveProduct(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#A39E93] hover:text-rose-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <label className="block text-xs text-[#A39E93] mb-1">Swap or Add Piece from Featured Atelier:</label>
              <select
                value=""
                onChange={(e) => {
                  const found = catalogSample.find((p) => p.id === e.target.value);
                  if (found) onAddProductToSlot(found);
                }}
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
              >
                <option value="">+ Add garment or accessory to Try-On...</option>
                {catalogSample.slice(0, 12).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatInr(p.discountPriceInr ?? p.priceInr)})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Body Proportions & Gemini Tailoring Assessment */}
        <div className="lg:col-span-7 bg-[#141417] border border-white/10 p-6 flex flex-col justify-between space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#A39E93] mb-1">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A39E93] mb-1">Chest/Bust (in)</label>
              <input
                type="number"
                value={chestOrBustInches}
                onChange={(e) => setChestOrBustInches(Number(e.target.value))}
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A39E93] mb-1">Waist (in)</label>
              <input
                type="number"
                value={waistInches}
                onChange={(e) => setWaistInches(Number(e.target.value))}
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A39E93] mb-1">Undertone</label>
              <select
                value={skinUndertone}
                onChange={(e) => setSkinUndertone(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-white/15 px-2.5 py-2 text-xs"
              >
                <option value="Warm Golden">Warm Golden</option>
                <option value="Olive Neutral">Olive Neutral</option>
                <option value="Deep Rich">Deep Rich</option>
                <option value="Cool Fair">Cool Fair</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-xs text-[#A39E93] mb-1">Target Occasion</label>
              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleAnalyze}
              className="flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#F5F2EB] text-[#0B0B0C] hover:bg-[#C6A355] disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {loading ? 'Analyzing Drape...' : 'Run AI Try-On Fit Audit'}
            </button>
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 p-3">{error}</p>
          )}

          {analysis ? (
            <div className="space-y-4 border-t border-white/10 pt-5">
              <p className="text-sm font-medium text-[#E2C785]">{analysis.overallVerdict}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-[#0B0B0C] border border-white/10">
                  <span className="text-[#C6A355] uppercase tracking-wider block mb-1">
                    Silhouette & Proportion
                  </span>
                  <p className="text-[#CFCAC0] leading-relaxed">{analysis.silhouetteBalance}</p>
                </div>
                <div className="p-3.5 bg-[#0B0B0C] border border-white/10">
                  <span className="text-[#C6A355] uppercase tracking-wider block mb-1">
                    Undertone Color Harmony
                  </span>
                  <p className="text-[#CFCAC0] leading-relaxed">{analysis.colorHarmony}</p>
                </div>
              </div>
              <div className="p-3.5 bg-[#0B0B0C] border border-white/10 text-xs space-y-1.5">
                <span className="text-[#C6A355] uppercase tracking-wider block">
                  Tailor Recommendations & Sizes
                </span>
                <p className="text-[#F5F2EB]">Sizes: {analysis.recommendedSizes.join(' · ')}</p>
                <ul className="list-disc list-inside text-[#A39E93] space-y-1">
                  {analysis.tailoringTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="p-5 bg-[#0B0B0C] border border-white/10 text-xs text-[#A39E93] leading-relaxed">
              Click <strong className="text-[#F5F2EB]">Run AI Try-On Fit Audit</strong> to receive an instant Gemini master-tailor evaluation covering fabric drape, proportion balance for {heightCm} cm height, undertone color harmony, and recommended sizes across your stacked outfit.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
