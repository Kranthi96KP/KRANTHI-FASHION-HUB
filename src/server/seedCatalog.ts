import type { Audience, Category, CollectionTag, Product, ProductReview } from '../types/fashion.ts';

export const STORE_IMAGES = {
  hero: '/src/assets/images/hero_editorial_couture_1796220312365.jpg',
  mens: '/src/assets/images/collection_mens_tailoring_1796220311761.jpg',
  womens: '/src/assets/images/collection_womens_dharmavaram_1796220311559.jpg',
  streetwear: '/src/assets/images/collection_streetwear_outerwear_1796220313247.jpg',
  accessories: '/src/assets/images/collection_footwear_accessories_1796220312887.jpg',
  lookbook: '/src/assets/images/stylist_atelier_lookbook_1796220313627.jpg',
} as const;

export const ALL_CATEGORIES: Category[] = [
  'Shirts',
  'T-Shirts',
  'Jeans',
  'Trousers',
  'Jackets',
  'Hoodies',
  'Formal Wear',
  'Casual Wear',
  'Ethnic Wear',
  'Traditional Dresses',
  'Sarees',
  'Kurtis',
  'Footwear',
  'Watches',
  'Bags',
  'Accessories',
];

export const ALL_BRANDS: string[] = [
  'Kranthi Atelier',
  'Dharamavaram Looms',
  'Vastra Noir',
  'Deccan Heritage',
  'Sovereign Studio',
  'Noor & Zari',
  'Aurelia Crafted',
  'Urban Monolith',
];

const CATEGORY_IMAGES: Record<Category, string[]> = {
  'Sarees': [STORE_IMAGES.womens, STORE_IMAGES.hero],
  'Traditional Dresses': [STORE_IMAGES.womens, STORE_IMAGES.lookbook],
  'Ethnic Wear': [STORE_IMAGES.hero, STORE_IMAGES.womens],
  'Kurtis': [STORE_IMAGES.womens, STORE_IMAGES.lookbook],
  'Formal Wear': [STORE_IMAGES.mens, STORE_IMAGES.lookbook],
  'Shirts': [STORE_IMAGES.mens, STORE_IMAGES.lookbook],
  'Trousers': [STORE_IMAGES.mens, STORE_IMAGES.streetwear],
  'Jackets': [STORE_IMAGES.streetwear, STORE_IMAGES.mens],
  'Hoodies': [STORE_IMAGES.streetwear, STORE_IMAGES.lookbook],
  'T-Shirts': [STORE_IMAGES.streetwear, STORE_IMAGES.mens],
  'Jeans': [STORE_IMAGES.streetwear, STORE_IMAGES.mens],
  'Casual Wear': [STORE_IMAGES.lookbook, STORE_IMAGES.streetwear],
  'Footwear': [STORE_IMAGES.accessories, STORE_IMAGES.streetwear],
  'Watches': [STORE_IMAGES.accessories, STORE_IMAGES.mens],
  'Bags': [STORE_IMAGES.accessories, STORE_IMAGES.lookbook],
  'Accessories': [STORE_IMAGES.accessories, STORE_IMAGES.mens],
};

const CATEGORY_SIZES: Record<Category, string[]> = {
  'Sarees': ['Free Size (6.2m)'],
  'Traditional Dresses': ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  'Ethnic Wear': ['S', 'M', 'L', 'XL', 'XXL'],
  'Kurtis': ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  'Formal Wear': ['38', '40', '42', '44', '46'],
  'Shirts': ['S', 'M', 'L', 'XL', 'XXL'],
  'Trousers': ['28', '30', '32', '34', '36', '38'],
  'Jackets': ['S', 'M', 'L', 'XL', 'XXL'],
  'Hoodies': ['S', 'M', 'L', 'XL', 'XXL'],
  'T-Shirts': ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  'Jeans': ['28', '30', '32', '34', '36', '38'],
  'Casual Wear': ['S', 'M', 'L', 'XL'],
  'Footwear': ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
  'Watches': ['38mm', '40mm', '42mm'],
  'Bags': ['One Size'],
  'Accessories': ['One Size'],
};

const COLOR_PALETTE = [
  { name: 'Obsidian Black', hex: '#141417' },
  { name: 'Antique Gold', hex: '#C6A355' },
  { name: 'Alabaster Ivory', hex: '#F3EFE6' },
  { name: 'Charcoal Slate', hex: '#34363D' },
  { name: 'Royal Maroon', hex: '#5A1E28' },
  { name: 'Emerald Deep', hex: '#183D32' },
  { name: 'Midnight Navy', hex: '#182438' },
  { name: 'Champagne Mist', hex: '#D8C59B' },
];

const ADJECTIVES = [
  'Sovereign',
  'Imperial',
  'Dharamavaram',
  'Obsidian',
  'Aurelia',
  'Monolith',
  'Heritage',
  'Noir',
  'Regent',
  'Velvet',
  'Artisan',
  'Atelier',
  'Deccan',
  'Couture',
  'Grand',
];

const MATERIALS: Record<Category, string[]> = {
  'Sarees': ['Pure Mulberry Silk & Real Zari', 'Dharamavaram Handloom Kora Silk', 'Tussar Gold-Zari Weave'],
  'Traditional Dresses': ['Banarasi Brocade & Raw Silk', 'Chanderi Silk Cotton', 'Organza with Hand Zardozi'],
  'Ethnic Wear': ['Handspun Raw Silk', 'Jacquard Silk Blend', 'Embroidered Linen Silk'],
  'Kurtis': ['Mercerized Modal Silk', 'Dharamavaram Cotton Silk', 'Breathable Mulmul'],
  'Formal Wear': ['Super 130s Italian Merino Wool', 'Wool-Silk Tailored Blend', 'Structured Barathea Wool'],
  'Shirts': ['2-Ply Giza Egyptian Cotton', 'Belgian Linen Twill', 'Satin-Finish Poplin'],
  'Trousers': ['Stretch Gabardine Wool', 'Fine Cotton Chino Twill', 'Pleated Worsted Wool'],
  'Jackets': ['Full-Grain Nappa Leather & Wool', 'Heavyweight Suede', 'Water-Resistant Technical Melton'],
  'Hoodies': ['480 GSM Loopback French Terry', 'Combed Organic Fleece', 'Brushed Heavyweight Jersey'],
  'T-Shirts': ['260 GSM Supima Cotton', 'Mercerized Interlock Jersey', 'Pima Cotton Knit'],
  'Jeans': ['13.5oz Japanese Selvedge Denim', 'Stretch Raw Indigo Denim', 'Washed Charcoal Twill'],
  'Casual Wear': ['Linen-Cotton Resort Weave', 'Textured Waffle Knit', 'Soft Tencel Blend'],
  'Footwear': ['Hand-Burnished Calfskin Leather', 'Italian Suede & Blake-Stitched Sole', 'Full-Grain Waxed Leather'],
  'Watches': ['316L Brushed Gold PVD Steel & Sapphire', 'Matte Ceramic & Titanium', 'Rose-Gold Plated Alloy & Leather'],
  'Bags': ['Saffiano Full-Grain Leather', 'Pebbled Italian Calfskin', 'Structured Canvas & Bridle Trim'],
  'Accessories': ['Pure Mulberry Silk', 'Brushed Brass & Enamel', 'Full-Grain Vegetable-Tanned Leather'],
};

const SUPPLIERS = [
  { name: 'Sri Lakshmi Handloom Guild', city: 'Dharamavaram, AP', leadDays: 2 },
  { name: 'Deccan Tailoring Works', city: 'Hyderabad, TS', leadDays: 3 },
  { name: 'Kranthi Artisan Collective', city: 'Dharamavaram, AP', leadDays: 1 },
  { name: 'Vastra Mill & Looms', city: 'Bengaluru, KA', leadDays: 4 },
  { name: 'Aurelia Leather Craft', city: 'Chennai, TN', leadDays: 3 },
];

const CATEGORY_PRICE_RANGES: Record<Category, [number, number]> = {
  'Sarees': [6500, 48500],
  'Traditional Dresses': [4200, 28900],
  'Ethnic Wear': [3500, 24500],
  'Kurtis': [1499, 5999],
  'Formal Wear': [6999, 34999],
  'Shirts': [1699, 5499],
  'Trousers': [2199, 6999],
  'Jackets': [4499, 22999],
  'Hoodies': [1999, 5499],
  'T-Shirts': [899, 2999],
  'Jeans': [2299, 6499],
  'Casual Wear': [1599, 4999],
  'Footwear': [3499, 14999],
  'Watches': [4999, 29999],
  'Bags': [3299, 18999],
  'Accessories': [799, 4999],
};

const CATEGORY_AUDIENCE: Record<Category, Audience[]> = {
  'Sarees': ['Women'],
  'Traditional Dresses': ['Women', 'Kids'],
  'Ethnic Wear': ['Men', 'Women', 'Kids'],
  'Kurtis': ['Women', 'Kids'],
  'Formal Wear': ['Men', 'Women'],
  'Shirts': ['Men', 'Kids'],
  'Trousers': ['Men', 'Women'],
  'Jackets': ['Men', 'Women', 'Kids', 'Unisex'],
  'Hoodies': ['Men', 'Women', 'Kids', 'Unisex'],
  'T-Shirts': ['Men', 'Women', 'Kids', 'Unisex'],
  'Jeans': ['Men', 'Women', 'Kids'],
  'Casual Wear': ['Men', 'Women', 'Kids', 'Unisex'],
  'Footwear': ['Men', 'Women', 'Kids', 'Unisex'],
  'Watches': ['Men', 'Women', 'Unisex'],
  'Bags': ['Men', 'Women', 'Unisex'],
  'Accessories': ['Men', 'Women', 'Unisex'],
};

const COLLECTION_POOLS: CollectionTag[][] = [
  ['Signature', 'Best Sellers'],
  ['New Arrivals', 'Trending'],
  ['Trending'],
  ['Seasonal', 'New Arrivals'],
  ['Exclusive Offers', 'Best Sellers'],
  ['Flash Sale', 'Exclusive Offers'],
  ['Signature'],
  ['Seasonal'],
];

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const FLAGSHIP_PRODUCTS: Product[] = [
  {
    id: 'kfh-0001',
    sku: 'KFH-SAR-0001',
    name: 'Dharamavaram Obsidian Royal Zari Silk Saree',
    brand: 'Dharamavaram Looms',
    audience: 'Women',
    category: 'Sarees',
    collectionTags: ['Signature', 'Best Sellers'],
    description:
      'Handwoven in Dharamavaram over 180 artisan hours using pure mulberry silk and antique gold-dipped zari temple motifs. Finished with a grand pallu and matching unstitched silk blouse.',
    priceInr: 38500,
    discountPriceInr: 32900,
    gstRate: 5,
    sizes: ['Free Size (6.2m)'],
    colors: [
      { name: 'Obsidian Black', hex: '#141417' },
      { name: 'Antique Gold', hex: '#C6A355' },
    ],
    material: 'Pure Mulberry Silk & Real Zari',
    stock: 14,
    lowStockThreshold: 5,
    supplier: { name: 'Sri Lakshmi Handloom Guild', city: 'Dharamavaram, AP', leadDays: 2 },
    images: [STORE_IMAGES.womens, STORE_IMAGES.hero],
    rating: 4.9,
    reviewCount: 84,
    isDemoInventory: true,
    createdAt: '2026-11-10T09:00:00.000Z',
  },
  {
    id: 'kfh-0002',
    sku: 'KFH-ETH-0002',
    name: 'Noor Zardozi Tailored Bandhgala Sherwani',
    brand: 'Kranthi Atelier',
    audience: 'Men',
    category: 'Ethnic Wear',
    collectionTags: ['Signature', 'Trending'],
    description:
      'Architectural jet-black silk bandhgala featuring hand-embroidered antique gold zardozi collar and cuffs, paired with precision-cut tailored trousers.',
    priceInr: 29999,
    discountPriceInr: 25499,
    gstRate: 12,
    sizes: ['38', '40', '42', '44', '46'],
    colors: [
      { name: 'Obsidian Black', hex: '#141417' },
      { name: 'Midnight Navy', hex: '#182438' },
    ],
    material: 'Handspun Raw Silk & Zardozi',
    stock: 9,
    lowStockThreshold: 5,
    supplier: { name: 'Kranthi Artisan Collective', city: 'Dharamavaram, AP', leadDays: 2 },
    images: [STORE_IMAGES.hero, STORE_IMAGES.mens],
    rating: 4.9,
    reviewCount: 62,
    isDemoInventory: true,
    createdAt: '2026-11-12T09:00:00.000Z',
  },
  {
    id: 'kfh-0003',
    sku: 'KFH-FRM-0003',
    name: 'Sovereign Ivory Double-Breasted Wool Suit',
    brand: 'Sovereign Studio',
    audience: 'Men',
    category: 'Formal Wear',
    collectionTags: ['New Arrivals', 'Signature'],
    description:
      'Crisp alabaster ivory Super 130s wool-silk double-breasted blazer and pleated trousers accented with brushed gold monogram buttons.',
    priceInr: 24999,
    discountPriceInr: 21499,
    gstRate: 12,
    sizes: ['38', '40', '42', '44', '46'],
    colors: [
      { name: 'Alabaster Ivory', hex: '#F3EFE6' },
      { name: 'Obsidian Black', hex: '#141417' },
    ],
    material: 'Super 130s Italian Merino Wool',
    stock: 18,
    lowStockThreshold: 5,
    supplier: { name: 'Deccan Tailoring Works', city: 'Hyderabad, TS', leadDays: 3 },
    images: [STORE_IMAGES.lookbook, STORE_IMAGES.mens],
    rating: 4.8,
    reviewCount: 41,
    isDemoInventory: true,
    createdAt: '2026-11-14T09:00:00.000Z',
  },
  {
    id: 'kfh-0004',
    sku: 'KFH-FRM-0004',
    name: 'Atelier Jet-Black Wool Blazer & Giza Shirt Set',
    brand: 'Kranthi Atelier',
    audience: 'Men',
    category: 'Formal Wear',
    collectionTags: ['Best Sellers', 'Signature'],
    description:
      'Two-button structured evening blazer crafted from Italian wool-silk, styled with a 2-ply Giza Egyptian cotton shirt and antique gold cufflinks.',
    priceInr: 18999,
    discountPriceInr: 16499,
    gstRate: 12,
    sizes: ['38', '40', '42', '44', '46'],
    colors: [
      { name: 'Obsidian Black', hex: '#141417' },
      { name: 'Charcoal Slate', hex: '#34363D' },
    ],
    material: 'Wool-Silk Tailored Blend',
    stock: 4,
    lowStockThreshold: 5,
    supplier: { name: 'Deccan Tailoring Works', city: 'Hyderabad, TS', leadDays: 3 },
    images: [STORE_IMAGES.mens, STORE_IMAGES.lookbook],
    rating: 4.9,
    reviewCount: 53,
    isDemoInventory: true,
    createdAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'kfh-0005',
    sku: 'KFH-JAC-0005',
    name: 'Monolith Leather-Trimmed Heavyweight Bomber',
    brand: 'Urban Monolith',
    audience: 'Unisex',
    category: 'Jackets',
    collectionTags: ['Trending', 'New Arrivals'],
    description:
      'Contemporary architectural bomber jacket cut from heavyweight melton wool with full-grain Nappa leather collar, sleeve panels, and brushed gold zipper hardware.',
    priceInr: 12999,
    discountPriceInr: 10499,
    gstRate: 12,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: [
      { name: 'Obsidian Black', hex: '#141417' },
      { name: 'Charcoal Slate', hex: '#34363D' },
    ],
    material: 'Full-Grain Nappa Leather & Wool',
    stock: 22,
    lowStockThreshold: 5,
    supplier: { name: 'Vastra Mill & Looms', city: 'Bengaluru, KA', leadDays: 3 },
    images: [STORE_IMAGES.streetwear, STORE_IMAGES.lookbook],
    rating: 4.8,
    reviewCount: 37,
    isDemoInventory: true,
    createdAt: '2026-11-18T09:00:00.000Z',
  },
  {
    id: 'kfh-0006',
    sku: 'KFH-FTW-0006',
    name: 'Aurelia Hand-Burnished Calfskin Oxford Shoes',
    brand: 'Aurelia Crafted',
    audience: 'Men',
    category: 'Footwear',
    collectionTags: ['Best Sellers', 'Signature'],
    description:
      'Blake-stitched cap-toe Oxford dress shoes sculpted from full-grain black calfskin with leather-stacked heel and gold-stamped footbed.',
    priceInr: 9999,
    discountPriceInr: 8499,
    gstRate: 12,
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    colors: [{ name: 'Obsidian Black', hex: '#141417' }],
    material: 'Hand-Burnished Calfskin Leather',
    stock: 16,
    lowStockThreshold: 5,
    supplier: { name: 'Aurelia Leather Craft', city: 'Chennai, TN', leadDays: 3 },
    images: [STORE_IMAGES.accessories, STORE_IMAGES.mens],
    rating: 4.9,
    reviewCount: 49,
    isDemoInventory: true,
    createdAt: '2026-11-19T09:00:00.000Z',
  },
  {
    id: 'kfh-0007',
    sku: 'KFH-WAT-0007',
    name: 'Sovereign Chronograph Gold-Bezel Timepiece',
    brand: 'Sovereign Studio',
    audience: 'Unisex',
    category: 'Watches',
    collectionTags: ['Signature', 'Exclusive Offers'],
    description:
      'Minimalist sunray-black chronograph dial framed in brushed 18k gold PVD 316L stainless steel, sapphire crystal glass, and saddle-stitched leather strap.',
    priceInr: 18500,
    discountPriceInr: 14999,
    gstRate: 18,
    sizes: ['40mm', '42mm'],
    colors: [
      { name: 'Antique Gold', hex: '#C6A355' },
      { name: 'Obsidian Black', hex: '#141417' },
    ],
    material: '316L Brushed Gold PVD Steel & Sapphire',
    stock: 3,
    lowStockThreshold: 5,
    supplier: { name: 'Aurelia Leather Craft', city: 'Chennai, TN', leadDays: 2 },
    images: [STORE_IMAGES.accessories, STORE_IMAGES.lookbook],
    rating: 4.9,
    reviewCount: 31,
    isDemoInventory: true,
    createdAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'kfh-0008',
    sku: 'KFH-BAG-0008',
    name: 'Kranthi Executive Saffiano Leather Brief Tote',
    brand: 'Kranthi Atelier',
    audience: 'Unisex',
    category: 'Bags',
    collectionTags: ['New Arrivals', 'Trending'],
    description:
      'Structured architectural leather tote with 16-inch padded laptop sleeve, solid brass-gold zippers, and detachable shoulder strap.',
    priceInr: 11999,
    discountPriceInr: 9799,
    gstRate: 18,
    sizes: ['One Size'],
    colors: [{ name: 'Obsidian Black', hex: '#141417' }],
    material: 'Saffiano Full-Grain Leather',
    stock: 0,
    lowStockThreshold: 4,
    supplier: { name: 'Aurelia Leather Craft', city: 'Chennai, TN', leadDays: 3 },
    images: [STORE_IMAGES.accessories, STORE_IMAGES.hero],
    rating: 4.8,
    reviewCount: 28,
    isDemoInventory: true,
    createdAt: '2026-11-21T09:00:00.000Z',
  },
];

export function generateInitialCatalog(targetCount = 1050): {
  products: Product[];
  reviews: ProductReview[];
} {
  const products: Product[] = [...FLAGSHIP_PRODUCTS];
  const reviews: ProductReview[] = [
    {
      id: 'rev-1',
      productId: 'kfh-0001',
      userName: 'Ananya Reddy',
      rating: 5,
      comment: 'Authentic Dharamavaram silk sheen and heavy zari border. Draped effortlessly for my sister’s reception.',
      verifiedPurchase: true,
      createdAt: '2026-11-22T10:15:00.000Z',
    },
    {
      id: 'rev-2',
      productId: 'kfh-0002',
      userName: 'Vikramaditya Rao',
      rating: 5,
      comment: 'The tailoring and gold zardozi collar look truly bespoke. Delivered to Hyderabad within 48 hours.',
      verifiedPurchase: true,
      createdAt: '2026-11-24T14:30:00.000Z',
    },
    {
      id: 'rev-3',
      productId: 'kfh-0005',
      userName: 'Rohan Kulkarni',
      rating: 5,
      comment: 'Heavy melton feel and clean gold zip hardware. Fits true to size.',
      verifiedPurchase: true,
      createdAt: '2026-11-25T18:05:00.000Z',
    },
  ];

  const categoryPrefixes: Record<Category, string> = {
    'Shirts': 'SHR',
    'T-Shirts': 'TSH',
    'Jeans': 'JNS',
    'Trousers': 'TRS',
    'Jackets': 'JAC',
    'Hoodies': 'HOD',
    'Formal Wear': 'FRM',
    'Casual Wear': 'CAS',
    'Ethnic Wear': 'ETH',
    'Traditional Dresses': 'TRD',
    'Sarees': 'SAR',
    'Kurtis': 'KRT',
    'Footwear': 'FTW',
    'Watches': 'WAT',
    'Bags': 'BAG',
    'Accessories': 'ACC',
  };

  for (let i = FLAGSHIP_PRODUCTS.length + 1; i <= targetCount; i++) {
    const r1 = deterministicRand(i * 3 + 1);
    const r2 = deterministicRand(i * 7 + 2);
    const r3 = deterministicRand(i * 11 + 3);
    const r4 = deterministicRand(i * 13 + 5);

    const category = ALL_CATEGORIES[(i - 1) % ALL_CATEGORIES.length];
    const audiences = CATEGORY_AUDIENCE[category];
    const audience = audiences[Math.floor(r1 * audiences.length)];
    const brand = ALL_BRANDS[Math.floor(r2 * ALL_BRANDS.length)];
    const adj = ADJECTIVES[Math.floor(r3 * ADJECTIVES.length)];
    const adj2 = ADJECTIVES[Math.floor(r4 * ADJECTIVES.length)];
    const materialList = MATERIALS[category];
    const material = materialList[Math.floor(r1 * materialList.length)];
    const supplier = SUPPLIERS[Math.floor(r2 * SUPPLIERS.length)];

    const [minP, maxP] = CATEGORY_PRICE_RANGES[category];
    const rawPrice = Math.round((minP + r3 * (maxP - minP)) / 100) * 100 - 1;
    const priceInr = Math.max(799, rawPrice);
    const hasDiscount = r4 > 0.35;
    const discountPct = 0.1 + Math.floor(r2 * 3) * 0.05;
    const discountPriceInr = hasDiscount
      ? Math.round((priceInr * (1 - discountPct)) / 50) * 50 - 1
      : null;

    const effectivePrice = discountPriceInr ?? priceInr;
    const gstRate =
      category === 'Watches' || category === 'Bags' || category === 'Accessories'
        ? 18
        : effectivePrice > 1000
          ? 12
          : 5;

    const colorA = COLOR_PALETTE[Math.floor(r1 * COLOR_PALETTE.length)];
    const colorB = COLOR_PALETTE[(Math.floor(r2 * COLOR_PALETTE.length) + 1) % COLOR_PALETTE.length];
    const colors = colorA.name === colorB.name ? [colorA] : [colorA, colorB];

    // Intentional realistic stock mix: ~5% out-of-stock, ~10% low-stock, ~85% healthy stock
    let stock = 8 + Math.floor(r4 * 45);
    if (i % 23 === 0) stock = 0;
    else if (i % 11 === 0) stock = 1 + Math.floor(r1 * 4);

    const collectionTags = COLLECTION_POOLS[i % COLLECTION_POOLS.length];
    const skuNum = String(i).padStart(4, '0');
    const sku = `KFH-${categoryPrefixes[category]}-${skuNum}`;
    const singularCat = category.endsWith('s') && category !== 'Sarees' && category !== 'Jeans' && category !== 'Trousers'
      ? category.slice(0, -1)
      : category;

    const editionLabel = adj === adj2 ? `${adj} Edition` : `${adj} ${adj2}`;
    const name = `${editionLabel} ${audience === 'Unisex' ? '' : `${audience}'s `}${singularCat}`.replace(/\s+/g, ' ').trim();

    const daysAgo = i % 30;
    const createdAt = new Date(Date.UTC(2026, 10, 1 + (29 - daysAgo), 10, 0, 0)).toISOString();

    products.push({
      id: `kfh-${skuNum}`,
      sku,
      name,
      brand,
      audience,
      category,
      collectionTags,
      description: `Crafted for KRANTHI FASHION HUB by ${brand}. Constructed in ${material.toLowerCase()} with precision finishing, balanced proportions, and signature Dharamavaram quality control.`,
      priceInr,
      discountPriceInr,
      gstRate,
      sizes: CATEGORY_SIZES[category],
      colors,
      material,
      stock,
      lowStockThreshold: 5,
      supplier,
      images: CATEGORY_IMAGES[category],
      rating: Number((4.3 + r1 * 0.7).toFixed(1)),
      reviewCount: 4 + Math.floor(r2 * 70),
      isDemoInventory: true,
      createdAt,
    });
  }

  return { products, reviews };
}
