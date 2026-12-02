import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Product, StylistProfileInput, StylistRecommendation } from '../types/fashion.ts';
import { loadStore } from './store.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function selectStylistCandidates(input: StylistProfileInput): Product[] {
  const state = loadStore();
  const inStock = state.products.filter((p) => p.stock > 0);
  const audienceFiltered = inStock.filter(
    (p) => p.audience === input.audience || p.audience === 'Unisex'
  );
  const pool = audienceFiltered.length >= 20 ? audienceFiltered : inStock;

  // Diversify across complementary garment categories within budget
  const targetCategories =
    input.audience === 'Women'
      ? ['Sarees', 'Traditional Dresses', 'Kurtis', 'Shirts', 'Trousers', 'Jackets', 'Footwear', 'Bags', 'Watches', 'Accessories']
      : ['Shirts', 'T-Shirts', 'Formal Wear', 'Ethnic Wear', 'Trousers', 'Jeans', 'Jackets', 'Footwear', 'Watches', 'Bags', 'Accessories'];

  const picked: Product[] = [];
  for (const cat of targetCategories) {
    const matches = pool
      .filter((p) => p.category === cat && (p.discountPriceInr ?? p.priceInr) <= input.budgetInr)
      .slice(0, 3);
    picked.push(...matches);
  }
  return picked.slice(0, 28);
}

export async function generateStylistLook(
  input: StylistProfileInput
): Promise<StylistRecommendation> {
  const ai = getGeminiClient();
  const candidates = selectStylistCandidates(input);
  const compactCatalog = candidates.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    brand: p.brand,
    priceInr: p.discountPriceInr ?? p.priceInr,
    colors: p.colors.map((c) => c.name),
    sizes: p.sizes,
    material: p.material,
  }));

  const prompt = `You are the Chief Couture Stylist for KRANTHI FASHION HUB (founded by Kranthi Kumar in Dharamavaram, Andhra Pradesh, India).
Design a cohesive, luxury outfit recommendation for this client:
- Personality: ${input.personality}
- Preferred Colors: ${input.preferredColors.join(', ') || 'Black, Gold, Ivory'}
- Total Outfit Budget: ₹${input.budgetInr.toLocaleString('en-IN')}
- Audience: ${input.audience}
- Occasion: ${input.occasion}
- Season: ${input.season}
- Body Measurements: Chest/Bust ${input.chestOrBustInches}", Waist ${input.waistInches}", Height ${input.heightCm} cm
- Fit Preference: ${input.fitPreference}

Select 3 to 4 complementary products ONLY from this live in-stock catalog JSON so their combined price stays close to or within budget (combine e.g. Primary Garment/Top + Bottom/Layer + Footwear or Watch/Bag):
${JSON.stringify(compactCatalog)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Respond strictly in JSON matching the requested schema. Pick real product IDs from the provided catalog only. Use refined, practical fashion advice.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          colorPalette: { type: Type.ARRAY, items: { type: Type.STRING } },
          colorRationale: { type: Type.STRING },
          recommendedSize: { type: Type.STRING },
          fitNotes: { type: Type.STRING },
          outfitTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          selections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productId: { type: Type.STRING },
                slot: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['productId', 'slot', 'reason'],
            },
          },
        },
        required: [
          'headline',
          'colorPalette',
          'colorRationale',
          'recommendedSize',
          'fitNotes',
          'outfitTips',
          'selections',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    headline: string;
    colorPalette: string[];
    colorRationale: string;
    recommendedSize: string;
    fitNotes: string;
    outfitTips: string[];
    selections: { productId: string; slot: string; reason: string }[];
  };

  const state = loadStore();
  const matchedProducts: StylistRecommendation['matchedProducts'] = [];
  for (const sel of parsed.selections || []) {
    const found = state.products.find((p) => p.id === sel.productId && p.stock > 0);
    if (found && !matchedProducts.some((m) => m.product.id === found.id)) {
      matchedProducts.push({
        slot: sel.slot,
        reason: sel.reason,
        product: found,
      });
    }
  }

  // Ensure at least 3 valid products if model returned an ID mismatch
  if (matchedProducts.length === 0) {
    for (const fallback of candidates.slice(0, 3)) {
      matchedProducts.push({
        slot: fallback.category,
        reason: `Selected for ${input.occasion} in ${input.season} within your ₹${input.budgetInr.toLocaleString('en-IN')} look budget.`,
        product: fallback,
      });
    }
  }

  const totalBundleInr = matchedProducts.reduce(
    (sum, m) => sum + (m.product.discountPriceInr ?? m.product.priceInr),
    0
  );

  return {
    headline: parsed.headline || `${input.occasion} Atelier Edit`,
    colorPalette: parsed.colorPalette?.length ? parsed.colorPalette : ['Obsidian Black', 'Antique Gold', 'Alabaster Ivory'],
    colorRationale: parsed.colorRationale || 'High-contrast obsidian and gold highlights flatter warm Indian undertones.',
    recommendedSize: parsed.recommendedSize || 'M / 40',
    fitNotes: parsed.fitNotes || `Tailored to ${input.chestOrBustInches}" chest and ${input.waistInches}" waist.`,
    outfitTips: parsed.outfitTips?.length ? parsed.outfitTips : ['Pair matte fabrics with brushed gold hardware for balanced evening sheen.'],
    matchedProducts,
    totalBundleInr,
  };
}

export async function runShoppingAssistantChat(
  messages: { role: 'user' | 'assistant'; text: string }[]
): Promise<{ reply: string; suggestedProducts: Product[] }> {
  const ai = getGeminiClient();
  const state = loadStore();
  const featuredSnapshot = state.products.slice(0, 18).map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    category: p.category,
    audience: p.audience,
    priceInr: p.discountPriceInr ?? p.priceInr,
    stock: p.stock,
  }));

  const transcript = messages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Customer' : 'Atelier Concierge'}: ${m.text}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${transcript}\n\nRespond to the customer's latest message concisely and helpfully. Return JSON with "reply" and optional "suggestedProductIds" (up to 3 IDs from the catalog snapshot).Catalog snapshot:\n${JSON.stringify(featuredSnapshot)}`,
    config: {
      systemInstruction:
        'You are the KRANTHI FASHION HUB Personal Shopping Concierge in Dharamavaram, Andhra Pradesh. Currency is INR (₹). Active promo codes: KRANTHI15 (15% off above ₹2,500), DHARAMAVARAM10 (10% off above ₹1,500), ATELIER1000 (₹1,000 off above ₹7,999). Free insured shipping above ₹2,999.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          suggestedProductIds: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['reply'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    reply: string;
    suggestedProductIds?: string[];
  };

  const suggestedProducts = (parsed.suggestedProductIds || [])
    .map((id) => state.products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  return {
    reply: parsed.reply || 'Welcome to KRANTHI FASHION HUB. Tell me your occasion, preferred category, or budget in ₹ and I will curate pieces for you.',
    suggestedProducts,
  };
}

export async function analyzeVirtualTryOn(input: {
  productIds: string[];
  heightCm: number;
  chestOrBustInches: number;
  waistInches: number;
  skinUndertone: string;
  occasion: string;
}) {
  const ai = getGeminiClient();
  const state = loadStore();
  const selected = input.productIds
    .map((id) => state.products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  if (!selected.length) {
    throw new Error('Select at least one garment to run Virtual Try-On analysis.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Evaluate this Virtual Try-On ensemble for a client (Height: ${input.heightCm} cm, Chest/Bust: ${input.chestOrBustInches}", Waist: ${input.waistInches}", Undertone: ${input.skinUndertone}, Occasion: ${input.occasion}):
${JSON.stringify(
  selected.map((p) => ({
    name: p.name,
    category: p.category,
    material: p.material,
    colors: p.colors.map((c) => c.name),
    sizes: p.sizes,
  }))
)}`,
    config: {
      systemInstruction:
        'You are a bespoke master tailor at KRANTHI FASHION HUB. Evaluate drape, silhouette proportion, color harmony with skin undertone, recommended size per piece, and any tailoring/styling adjustments in JSON.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallVerdict: { type: Type.STRING },
          silhouetteBalance: { type: Type.STRING },
          colorHarmony: { type: Type.STRING },
          recommendedSizes: { type: Type.ARRAY, items: { type: Type.STRING } },
          tailoringTips: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'overallVerdict',
          'silhouetteBalance',
          'colorHarmony',
          'recommendedSizes',
          'tailoringTips',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as {
    overallVerdict: string;
    silhouetteBalance: string;
    colorHarmony: string;
    recommendedSizes: string[];
    tailoringTips: string[];
  };
}

export async function generateProductCopy(input: {
  name: string;
  category: string;
  brand: string;
  material: string;
  audience: string;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Write a crisp, luxury 2-sentence editorial product description and fabric care note for:
Name: ${input.name}
Category: ${input.category}
Brand: ${input.brand}
Material: ${input.material}
Audience: ${input.audience}`,
    config: {
      systemInstruction: 'Return JSON with description and careNote.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          careNote: { type: Type.STRING },
        },
        required: ['description', 'careNote'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as {
    description: string;
    careNote: string;
  };
}
