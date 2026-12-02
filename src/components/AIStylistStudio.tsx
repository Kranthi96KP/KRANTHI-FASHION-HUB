import { useState } from 'react';
import { MessageSquare, Send, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import type { Audience, Product, StylistProfileInput, StylistRecommendation } from '../types/fashion';
import { api, formatInr } from '../lib/api';

interface AIStylistStudioProps {
  onAddBundleToCart: (products: Product[]) => void;
  onSelectProduct: (product: Product) => void;
}

const COLOR_OPTIONS = ['Obsidian Black', 'Antique Gold', 'Alabaster Ivory', 'Royal Maroon', 'Emerald Deep', 'Midnight Navy'];

export function AIStylistStudio({ onAddBundleToCart, onSelectProduct }: AIStylistStudioProps) {
  const [tab, setTab] = useState<'stylist' | 'assistant'>('stylist');

  const [form, setForm] = useState<StylistProfileInput>({
    personality: 'Bold, refined, and timeless with an appreciation for Indian craftsmanship',
    preferredColors: ['Obsidian Black', 'Antique Gold'],
    budgetInr: 35000,
    audience: 'Men',
    occasion: 'Evening Wedding Reception',
    season: 'Winter Festive',
    chestOrBustInches: 40,
    waistInches: 32,
    heightCm: 176,
    fitPreference: 'Tailored',
  });

  const [recommendation, setRecommendation] = useState<StylistRecommendation | null>(null);
  const [stylistLoading, setStylistLoading] = useState(false);
  const [stylistError, setStylistError] = useState<string | null>(null);

  // Conversational AI Shopping Assistant state
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; suggestedProducts?: Product[] }[]>([
    {
      role: 'assistant',
      text: 'Namaskaram! I am your KRANTHI FASHION HUB Personal Atelier Concierge. Tell me the occasion, preferred colors, or budget in ₹ and I will recommend garments from our Dharamavaram & contemporary collections.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const toggleColor = (color: string) => {
    setForm((prev) => {
      const exists = prev.preferredColors.includes(color);
      return {
        ...prev,
        preferredColors: exists
          ? prev.preferredColors.filter((c) => c !== color)
          : [...prev.preferredColors, color].slice(0, 4),
      };
    });
  };

  const handleGenerateLook = async (e: React.FormEvent) => {
    e.preventDefault();
    setStylistLoading(true);
    setStylistError(null);
    try {
      const res = await api.runStylist(form);
      setRecommendation(res);
    } catch (err: unknown) {
      setStylistError(err instanceof Error ? err.message : 'Unable to reach AI Stylist.');
    } finally {
      setStylistLoading(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = { role: 'user' as const, text: chatInput.trim() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await api.runChat(nextHistory.map((m) => ({ role: m.role, text: m.text })));
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, suggestedProducts: res.suggestedProducts },
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Concierge is temporarily unavailable.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <section id="ai-stylist" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
            Bespoke Gemini Styling Intelligence
          </p>
          <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
            AI Fashion Stylist & Shopping Concierge
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#141417] border border-white/10">
          <button
            type="button"
            onClick={() => setTab('stylist')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'stylist' ? 'bg-[#C6A355] text-[#0B0B0C]' : 'text-[#CFCAC0] hover:text-white'
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            Outfit Architect
          </button>
          <button
            type="button"
            onClick={() => setTab('assistant')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'assistant' ? 'bg-[#C6A355] text-[#0B0B0C]' : 'text-[#CFCAC0] hover:text-white'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Shopping Assistant
          </button>
        </div>
      </div>

      {tab === 'stylist' ? (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Client Measurement & Personality Form */}
          <form
            onSubmit={handleGenerateLook}
            className="lg:col-span-5 bg-[#141417] border border-[#C6A355]/25 p-6 space-y-5"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#A39E93] mb-1.5">Audience</label>
                <select
                  value={form.audience}
                  onChange={(e) => setForm({ ...form, audience: e.target.value as Audience })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
                >
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                  <option value="Kids">Kids</option>
                  <option value="Unisex">Unisex</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A39E93] mb-1.5">Budget (₹ INR)</label>
                <input
                  type="number"
                  min={1500}
                  max={150000}
                  step={500}
                  value={form.budgetInr}
                  onChange={(e) => setForm({ ...form, budgetInr: Number(e.target.value) })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#A39E93] mb-1.5">Occasion</label>
                <input
                  type="text"
                  value={form.occasion}
                  onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A39E93] mb-1.5">Season</label>
                <select
                  value={form.season}
                  onChange={(e) => setForm({ ...form, season: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
                >
                  <option value="Winter Festive">Winter Festive</option>
                  <option value="Summer Linen">Summer Linen</option>
                  <option value="Monsoon Contemporary">Monsoon Contemporary</option>
                  <option value="All-Season Evening">All-Season Evening</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A39E93] mb-1.5">Personality & Style Vibe</label>
              <textarea
                rows={2}
                value={form.personality}
                onChange={(e) => setForm({ ...form, personality: e.target.value })}
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A39E93] mb-2">Preferred Colors</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((c) => {
                  const active = form.preferredColors.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleColor(c)}
                      className={`px-2.5 py-1 text-xs border transition-colors ${
                        active
                          ? 'border-[#C6A355] bg-[#C6A355]/15 text-[#E2C785]'
                          : 'border-white/15 text-[#A39E93]'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#A39E93] mb-1">Chest/Bust (in)</label>
                <input
                  type="number"
                  min={24}
                  max={56}
                  value={form.chestOrBustInches}
                  onChange={(e) => setForm({ ...form, chestOrBustInches: Number(e.target.value) })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-2.5 py-2 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A39E93] mb-1">Waist (in)</label>
                <input
                  type="number"
                  min={22}
                  max={50}
                  value={form.waistInches}
                  onChange={(e) => setForm({ ...form, waistInches: Number(e.target.value) })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-2.5 py-2 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A39E93] mb-1">Height (cm)</label>
                <input
                  type="number"
                  min={110}
                  max={210}
                  value={form.heightCm}
                  onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-2.5 py-2 text-xs tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={stylistLoading}
              className="w-full flex items-center justify-center gap-2 py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {stylistLoading ? 'Curating Your Look...' : 'Curate Personalized Outfit'}
            </button>

            {stylistError && (
              <p className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 p-3">
                {stylistError}
              </p>
            )}
          </form>

          {/* AI Curated Output */}
          <div className="lg:col-span-7 bg-[#141417] border border-white/10 p-6 min-h-[420px]">
            {!recommendation ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <Sparkles className="h-8 w-8 text-[#C6A355] mb-3" />
                <h3 className="font-editorial text-2xl text-[#F5F2EB]">
                  Your Personalized Lookbook Awaits
                </h3>
                <p className="mt-2 max-w-md text-sm text-[#A39E93]">
                  Enter your measurements, occasion, and budget on the left. Our Gemini-powered Atelier Stylist selects matching garments, footwear, and accessories directly from live stock.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#C6A355]">
                      Recommended Size: {recommendation.recommendedSize}
                    </p>
                    <h3 className="font-editorial text-2xl text-[#F5F2EB] mt-1">
                      {recommendation.headline}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAddBundleToCart(recommendation.matchedProducts.map((m) => m.product))
                    }
                    className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] whitespace-nowrap"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add Complete Look ({formatInr(recommendation.totalBundleInr)})
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-[#0B0B0C] border border-white/10">
                    <span className="text-[#C6A355] uppercase tracking-wider block mb-1">
                      Color Harmony
                    </span>
                    <p className="text-[#CFCAC0] leading-relaxed">{recommendation.colorRationale}</p>
                  </div>
                  <div className="p-3.5 bg-[#0B0B0C] border border-white/10">
                    <span className="text-[#C6A355] uppercase tracking-wider block mb-1">
                      Fit & Proportion Notes
                    </span>
                    <p className="text-[#CFCAC0] leading-relaxed">{recommendation.fitNotes}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {recommendation.matchedProducts.map(({ slot, reason, product }) => (
                    <div
                      key={product.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 bg-[#0B0B0C] border border-white/10 hover:border-[#C6A355]/50"
                    >
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        onClick={() => onSelectProduct(product)}
                        className="w-24 aspect-[4/3] object-cover cursor-pointer shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-[#C6A355] uppercase tracking-wider">
                          <span>{slot}</span>
                          <span>·</span>
                          <span className="font-mono text-[#A39E93]">{product.sku}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-sm font-semibold text-[#F5F2EB] hover:text-[#C6A355] text-left truncate block w-full"
                        >
                          {product.name}
                        </button>
                        <p className="mt-1 text-xs text-[#A39E93]">{reason}</p>
                      </div>
                      <span className="text-sm font-semibold text-[#F5F2EB] tabular-nums shrink-0">
                        {formatInr(product.discountPriceInr ?? product.priceInr)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Conversational Shopping Assistant */
        <div className="mt-8 bg-[#141417] border border-[#C6A355]/25 flex flex-col h-[520px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#C6A355] text-[#0B0B0C] font-medium'
                      : 'bg-[#0B0B0C] border border-white/10 text-[#F5F2EB]'
                  }`}
                >
                  {m.text}
                </div>
                {m.suggestedProducts && m.suggestedProducts.length > 0 && (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl w-full">
                    {m.suggestedProducts.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => onSelectProduct(sp)}
                        className="text-left p-2.5 bg-[#0B0B0C] border border-[#C6A355]/30 hover:border-[#C6A355]"
                      >
                        <img
                          src={sp.images[0]}
                          alt={sp.name}
                          referrerPolicy="no-referrer"
                          className="w-full aspect-[4/3] object-cover mb-2"
                        />
                        <p className="text-xs font-semibold text-[#F5F2EB] truncate">{sp.name}</p>
                        <p className="text-xs text-[#C6A355] tabular-nums mt-0.5">
                          {formatInr(sp.discountPriceInr ?? sp.priceInr)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {chatLoading && (
              <p className="text-xs text-[#C6A355] animate-pulse">Atelier Concierge is composing...</p>
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-4 border-t border-white/10 flex gap-3 bg-[#0B0B0C]">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask e.g. 'Suggest a black & gold wedding outfit under ₹35,000'..."
              className="flex-1 bg-[#141417] border border-white/15 px-4 py-2.5 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
