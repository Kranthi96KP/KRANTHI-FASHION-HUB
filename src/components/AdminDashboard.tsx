import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Download,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Category, Coupon, Order, OrderStatus, Product, UserPublic } from '../types/fashion';
import { api, formatInr, setAuthToken } from '../lib/api';

interface AdminDashboardProps {
  user: UserPublic | null;
  onUserChange: (user: UserPublic | null) => void;
  onCatalogChanged: () => void;
}

export function AdminDashboard({
  user,
  onUserChange,
  onCatalogChanged,
}: AdminDashboardProps) {
  const [adminStatus, setAdminStatus] = useState<{
    needsFirstRunSetup: boolean;
    hasEnvPasscode: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<'analytics' | 'inventory' | 'orders' | 'coupons' | 'customers'>('analytics');
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof api.getAdminOverview>> | null>(null);
  const [invSearch, setInvSearch] = useState('');
  const [invProducts, setInvProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [customers, setCustomers] = useState<UserPublic[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // New / Edit Product form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBrand, setPBrand] = useState('Kranthi Atelier');
  const [pAudience, setPAudience] = useState<'Men' | 'Women' | 'Kids' | 'Unisex'>('Women');
  const [pCategory, setPCategory] = useState<Category>('Sarees');
  const [pPrice, setPPrice] = useState(14999);
  const [pDiscount, setPDiscount] = useState<string>('12999');
  const [pStock, setPStock] = useState(15);
  const [pMaterial, setPMaterial] = useState('Pure Mulberry Silk');
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [aiCopyLoading, setAiCopyLoading] = useState(false);

  // Coupon form
  const [cCode, setCCode] = useState('');
  const [cValue, setCValue] = useState(10);
  const [cType, setCType] = useState<'percent' | 'flat'>('percent');
  const [cMin, setCMin] = useState(2000);

  // Category/Brand quick add
  const [newCat, setNewCat] = useState('');
  const [newBrand, setNewBrand] = useState('');

  // CSV Import state
  const [replaceDemoOnImport, setReplaceDemoOnImport] = useState(false);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => setAdminStatus(res))
      .catch(() => {});
  }, []);

  const loadAdminData = async () => {
    try {
      const [ov, prods, ords, coups, custs] = await Promise.all([
        api.getAdminOverview(),
        api.getProducts({ search: invSearch, limit: 25, page: 1 }),
        api.getAdminOrders(),
        api.getAdminCoupons(),
        api.getAdminCustomers(),
      ]);
      setOverview(ov);
      setInvProducts(prods.items);
      setOrders(ords.orders);
      setCoupons(coups.coupons);
      setCustomers(custs.customers);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Unable to load admin metrics.');
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, invSearch]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = adminStatus?.needsFirstRunSetup
        ? await api.setupAdmin(passcode)
        : await api.loginAdmin(passcode);
      setAuthToken(res.token);
      onUserChange(res.user);
      setPasscode('');
      const nextStatus = await api.getAdminStatus();
      setAdminStatus(nextStatus);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGenerateAiCopy = async () => {
    if (!pName.trim()) return;
    setAiCopyLoading(true);
    try {
      const res = await api.generateProductCopy({
        name: pName,
        category: pCategory,
        brand: pBrand,
        material: pMaterial,
        audience: pAudience,
      });
      setPDesc(`${res.description} Care: ${res.careNote}`);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'AI copy error.');
    } finally {
      setAiCopyLoading(false);
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.uploadImage(String(reader.result), file.name.replace(/\.[^.]+$/, ''));
        setPImageUrl(res.url);
        setNotice(`Uploaded image saved to ${res.url}`);
      } catch (err: unknown) {
        setNotice(err instanceof Error ? err.message : 'Image upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Partial<Product> = {
        name: pName,
        sku: pSku || undefined,
        brand: pBrand,
        audience: pAudience,
        category: pCategory,
        priceInr: Number(pPrice),
        discountPriceInr: pDiscount ? Number(pDiscount) : null,
        stock: Number(pStock),
        material: pMaterial,
        description: pDesc || undefined,
        images: pImageUrl ? [pImageUrl] : undefined,
        isDemoInventory: false,
      };
      if (editingId) {
        await api.updateProduct(editingId, payload);
        setNotice(`Updated product ${pName}`);
      } else {
        await api.createProduct(payload);
        setNotice(`Created new product ${pName}`);
      }
      setEditingId(null);
      setPName('');
      setPSku('');
      setPDesc('');
      setPImageUrl('');
      await loadAdminData();
      onCatalogChanged();
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const handleQuickStock = async (id: string, stock: number) => {
    await api.updateProductStock(id, stock);
    await loadAdminData();
    onCatalogChanged();
  };

  const handleDeleteProduct = async (id: string) => {
    await api.deleteProduct(id);
    setNotice('Product deleted from catalogue.');
    await loadAdminData();
    onCatalogChanged();
  };

  const handleExportCsv = async () => {
    const csv = await api.exportProductsCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kranthi-fashion-hub-catalog.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const res = await api.importProductsCsv(text, replaceDemoOnImport);
      setNotice(`CSV Import complete: ${res.imported} added, ${res.updated} updated (${res.totalCatalog} total).`);
      await loadAdminData();
      onCatalogChanged();
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'CSV import error.');
    }
  };

  if (!isAdmin) {
    return (
      <section id="admin" className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
        <div className="bg-[#141417] border border-[#C6A355]/30 p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#C6A355]">
            <Lock className="h-5 w-5" />
            <span className="text-xs uppercase tracking-[0.2em]">Administrator Vault</span>
          </div>
          <h2 className="font-editorial text-3xl text-[#F5F2EB]">
            {adminStatus?.needsFirstRunSetup
              ? 'First-Run Owner Admin Claim'
              : 'Kranthi Fashion Hub Admin Sign In'}
          </h2>
          <p className="text-sm text-[#A39E93]">
            {adminStatus?.needsFirstRunSetup
              ? 'Set your private administrator passcode (8+ characters) to claim ownership of the live inventory, analytics, and order console. You can also configure ADMIN_PASSCODE in Settings > Secrets.'
              : 'Enter the administrator passcode to manage 1,050+ SKUs, bulk CSV imports, stock alerts, orders, and revenue reports.'}
          </p>

          <form onSubmit={handleAdminAuth} className="space-y-3">
            <input
              required
              type="password"
              minLength={adminStatus?.needsFirstRunSetup ? 8 : 1}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={
                adminStatus?.needsFirstRunSetup
                  ? 'Create Admin Passcode (min 8 characters)'
                  : 'Enter Admin Passcode'
              }
              className="w-full bg-[#0B0B0C] border border-white/15 px-4 py-3 text-sm text-[#F5F2EB]"
            />
            {authError && <p className="text-xs text-rose-300">{authError}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="px-6 py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785]"
            >
              {authBusy
                ? 'Verifying...'
                : adminStatus?.needsFirstRunSetup
                  ? 'Claim Admin Access'
                  : 'Unlock Admin Dashboard'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const maxCatCount = Math.max(1, ...(overview?.categoryStats.map((c) => c.count) || [1]));

  return (
    <section id="admin" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
            Owner Operations · Kranthi Kumar · Dharamavaram
          </p>
          <h2 className="mt-1 font-editorial text-3xl sm:text-4xl text-[#F5F2EB]">
            Atelier Admin & Inventory Command
          </h2>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#141417] border border-white/10">
          {(['analytics', 'inventory', 'orders', 'coupons', 'customers'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 text-xs font-semibold capitalize whitespace-nowrap ${
                tab === t ? 'bg-[#C6A355] text-[#0B0B0C]' : 'text-[#CFCAC0] hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-[#C6A355]/15 border border-[#C6A355]/40 text-xs text-[#E2C785] flex justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline">Dismiss</button>
        </div>
      )}

      {tab === 'analytics' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total SKUs', value: overview.kpis.totalProducts.toLocaleString('en-IN') },
              { label: 'Live Stock Units', value: overview.kpis.totalStockUnits.toLocaleString('en-IN') },
              { label: 'Low / Out of Stock', value: `${overview.kpis.lowStockCount} / ${overview.kpis.outOfStockCount}` },
              { label: 'Revenue (Incl. GST)', value: formatInr(overview.kpis.totalRevenueInr) },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5 bg-[#141417] border border-white/10">
                <p className="text-xs text-[#A39E93]">{kpi.label}</p>
                <p className="mt-2 font-editorial text-3xl text-[#C6A355] tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* SVG Category Performance Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[#141417] border border-white/10 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-editorial text-2xl flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[#C6A355]" /> Catalogue Distribution by Category
                </h3>
                <span className="text-xs text-[#A39E93] tabular-nums">
                  GST Collected: {formatInr(overview.kpis.totalGstCollectedInr)}
                </span>
              </div>
              <div className="space-y-2.5">
                {overview.categoryStats.map((cat) => (
                  <div key={cat.category} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-4 truncate text-[#CFCAC0]">{cat.category}</span>
                    <div className="col-span-6 h-3 bg-[#0B0B0C] overflow-hidden">
                      <div
                        className="h-full bg-[#C6A355]"
                        style={{ width: `${Math.round((cat.count / maxCatCount) * 100)}%` }}
                      />
                    </div>
                    <span className="col-span-2 text-right font-mono tabular-nums text-[#A39E93]">
                      {cat.count} · {cat.stock}u
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Low-Stock & Out-of-Stock Alerts */}
            <div className="lg:col-span-5 bg-[#141417] border border-white/10 p-6 space-y-4">
              <h3 className="font-editorial text-2xl flex items-center gap-2 text-amber-300">
                <AlertTriangle className="h-5 w-5" /> Stock Alerts
              </h3>
              <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
                {overview.outOfStockAlerts.slice(0, 6).map((p) => (
                  <div key={p.id} className="p-2.5 bg-rose-950/30 border border-rose-500/30 flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-rose-200 truncate">{p.name}</p>
                      <p className="text-[11px] font-mono text-rose-300">{p.sku} · OUT OF STOCK</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickStock(p.id, 20)}
                      className="px-2.5 py-1 bg-[#F5F2EB] text-[#0B0B0C] font-semibold shrink-0"
                    >
                      Restock +20
                    </button>
                  </div>
                ))}
                {overview.lowStockAlerts.slice(0, 6).map((p) => (
                  <div key={p.id} className="p-2.5 bg-amber-950/20 border border-amber-500/30 flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-amber-100 truncate">{p.name}</p>
                      <p className="text-[11px] font-mono text-amber-300">{p.sku} · {p.stock} left</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickStock(p.id, p.stock + 15)}
                      className="px-2.5 py-1 bg-[#C6A355] text-[#0B0B0C] font-semibold shrink-0"
                    >
                      +15
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-8">
          {/* Bulk CSV & Category/Brand Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-[#141417] border border-white/10 p-5 space-y-3">
              <h3 className="font-editorial text-xl">Bulk CSV Export & Replace Demo Inventory</h3>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-[#C6A355] text-[#C6A355] hover:bg-[#C6A355] hover:text-[#0B0B0C]"
                >
                  <Download className="h-3.5 w-3.5" /> Export All SKUs (CSV)
                </button>
                <label className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F5F2EB] text-[#0B0B0C] cursor-pointer hover:bg-[#C6A355]">
                  <Upload className="h-3.5 w-3.5" /> Import CSV Catalog
                  <input type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#A39E93] cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceDemoOnImport}
                  onChange={(e) => setReplaceDemoOnImport(e.target.checked)}
                  className="accent-[#C6A355]"
                />
                Replace all demo inventory items on CSV import
              </label>
            </div>

            <div className="lg:col-span-6 bg-[#141417] border border-white/10 p-5 space-y-3">
              <h3 className="font-editorial text-xl">Add Category or House Brand</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    placeholder="New Category"
                    className="flex-1 bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newCat.trim()) return;
                      await api.addCategory(newCat);
                      setNewCat('');
                      loadAdminData();
                      onCatalogChanged();
                    }}
                    className="px-3 py-2 text-xs bg-[#C6A355] text-[#0B0B0C] font-semibold"
                  >
                    Add
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    placeholder="New Brand"
                    className="flex-1 bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newBrand.trim()) return;
                      await api.addBrand(newBrand);
                      setNewBrand('');
                      loadAdminData();
                      onCatalogChanged();
                    }}
                    className="px-3 py-2 text-xs bg-[#C6A355] text-[#0B0B0C] font-semibold"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Create / Edit Product Form */}
          <form onSubmit={handleSaveProduct} className="bg-[#141417] border border-[#C6A355]/25 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl flex items-center gap-2">
                <Plus className="h-5 w-5 text-[#C6A355]" />
                {editingId ? 'Edit Product SKU' : 'Create New Product'}
              </h3>
              <button
                type="button"
                disabled={aiCopyLoading || !pName.trim()}
                onClick={handleGenerateAiCopy}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#C6A355] text-[#C6A355] hover:bg-[#C6A355] hover:text-[#0B0B0C] disabled:opacity-40"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiCopyLoading ? 'Generating...' : 'AI Write Description'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Product Name *"
                className="sm:col-span-2 bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                placeholder="SKU (auto if blank)"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
                placeholder="Brand"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              />
              <select
                value={pAudience}
                onChange={(e) => setPAudience(e.target.value as typeof pAudience)}
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              >
                <option value="Men">Men</option>
                <option value="Women">Women</option>
                <option value="Kids">Kids</option>
                <option value="Unisex">Unisex</option>
              </select>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value as Category)}
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              >
                {(overview?.categories || ['Sarees', 'Shirts', 'Formal Wear', 'Jackets']).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                required
                type="number"
                value={pPrice}
                onChange={(e) => setPPrice(Number(e.target.value))}
                placeholder="Price ₹"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                value={pDiscount}
                onChange={(e) => setPDiscount(e.target.value)}
                placeholder="Offer Price ₹"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
              <input
                required
                type="number"
                value={pStock}
                onChange={(e) => setPStock(Number(e.target.value))}
                placeholder="Stock Qty"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="text"
                value={pMaterial}
                onChange={(e) => setPMaterial(e.target.value)}
                placeholder="Material"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              />
              <label className="sm:col-span-2 flex items-center justify-between bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs cursor-pointer">
                <span className="truncate text-[#A39E93]">{pImageUrl || 'Upload Product Image (PNG/JPG)'}</span>
                <span className="text-[#C6A355] font-semibold ml-2">Browse</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFileChange} className="hidden" />
              </label>
            </div>

            <textarea
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Product editorial description..."
              className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
            />

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785]"
              >
                {editingId ? 'Save Changes' : 'Publish Product to Live Store'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setPName('');
                  }}
                  className="px-4 py-2.5 text-xs border border-white/20"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          {/* SKU Inventory Table */}
          <div className="bg-[#141417] border border-white/10 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-editorial text-2xl">SKU Inventory Ledger</h3>
              <input
                type="search"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Filter by SKU or product name..."
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs w-full sm:w-72"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A39E93]">
                  <tr>
                    <th className="py-2.5 pr-3">SKU</th>
                    <th className="py-2.5 pr-3">Product</th>
                    <th className="py-2.5 pr-3">Category</th>
                    <th className="py-2.5 pr-3 text-right">Price</th>
                    <th className="py-2.5 pr-3 text-right">Stock</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {invProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 font-mono text-[#C6A355]">{p.sku}</td>
                      <td className="py-2.5 pr-3 max-w-[240px] truncate">{p.name}</td>
                      <td className="py-2.5 pr-3 text-[#A39E93]">{p.category}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">
                        {formatInr(p.discountPriceInr ?? p.priceInr)}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">
                        <input
                          type="number"
                          min={0}
                          defaultValue={p.stock}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== p.stock) handleQuickStock(p.id, val);
                          }}
                          className="w-16 bg-[#0B0B0C] border border-white/15 px-2 py-1 text-right font-mono"
                        />
                      </td>
                      <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p.id);
                            setPName(p.name);
                            setPSku(p.sku);
                            setPBrand(p.brand);
                            setPAudience(p.audience);
                            setPCategory(p.category);
                            setPPrice(p.priceInr);
                            setPDiscount(p.discountPriceInr ? String(p.discountPriceInr) : '');
                            setPStock(p.stock);
                            setPMaterial(p.material);
                            setPDesc(p.description);
                          }}
                          className="text-[#C6A355] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-rose-400 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-[#141417] border border-white/10 p-6 space-y-4">
          <h3 className="font-editorial text-2xl">Order Fulfillment & Real-Time Stock Sync</h3>
          <div className="space-y-3">
            {orders.map((ord) => (
              <div key={ord.id} className="p-4 bg-[#0B0B0C] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-mono font-semibold text-[#C6A355]">
                    {ord.orderNumber} · {ord.invoiceNumber}
                  </p>
                  <p className="text-[#F5F2EB] mt-1">
                    {ord.customerName} ({ord.customerEmail}) · {ord.shippingAddress.city}, {ord.shippingAddress.pincode}
                  </p>
                  <p className="text-[#A39E93] mt-0.5 tabular-nums">
                    {ord.items.length} item(s) · Total {formatInr(ord.totalInr)} · {ord.paymentMethod} ({ord.paymentMode})
                  </p>
                </div>
                <select
                  value={ord.status}
                  onChange={async (e) => {
                    await api.updateOrderStatus(ord.id, e.target.value as OrderStatus);
                    await loadAdminData();
                    onCatalogChanged();
                  }}
                  className="bg-[#141417] border border-[#C6A355]/40 px-3 py-2 text-xs text-[#F5F2EB]"
                >
                  {['Confirmed', 'Atelier Tailoring', 'Dispatched', 'Out for Delivery', 'Delivered', 'Cancelled'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.saveCoupon({
                code: cCode,
                discountType: cType,
                value: cValue,
                minOrderInr: cMin,
              });
              setCCode('');
              loadAdminData();
            }}
            className="lg:col-span-5 bg-[#141417] border border-white/10 p-6 space-y-3"
          >
            <h3 className="font-editorial text-2xl">Create Promotional Coupon</h3>
            <input
              required
              type="text"
              value={cCode}
              onChange={(e) => setCCode(e.target.value)}
              placeholder="Code (e.g. DIWALI20)"
              className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs uppercase font-mono"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={cType}
                onChange={(e) => setCType(e.target.value as 'percent' | 'flat')}
                className="bg-[#0B0B0C] border border-white/15 px-2 py-2 text-xs"
              >
                <option value="percent">% Off</option>
                <option value="flat">Flat ₹</option>
              </select>
              <input
                type="number"
                value={cValue}
                onChange={(e) => setCValue(Number(e.target.value))}
                placeholder="Value"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                value={cMin}
                onChange={(e) => setCMin(Number(e.target.value))}
                placeholder="Min ₹"
                className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C]"
            >
              Save Coupon
            </button>
          </form>

          <div className="lg:col-span-7 bg-[#141417] border border-white/10 p-6 space-y-3">
            <h3 className="font-editorial text-2xl">Active Storefront Coupons</h3>
            {coupons.map((c) => (
              <div key={c.code} className="p-3.5 bg-[#0B0B0C] border border-white/10 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-semibold text-[#C6A355]">{c.code}</span>
                  <p className="text-[#A39E93] mt-0.5">{c.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteCoupon(c.code);
                    loadAdminData();
                  }}
                  className="text-rose-400 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="bg-[#141417] border border-white/10 p-6 space-y-4">
          <h3 className="font-editorial text-2xl">Registered Clients ({customers.length})</h3>
          {customers.length === 0 ? (
            <p className="text-xs text-[#A39E93]">Registered customer accounts will appear here once clients sign up.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {customers.map((c) => (
                <div key={c.id} className="p-3 bg-[#0B0B0C] border border-white/10 flex justify-between">
                  <div>
                    <span className="font-semibold text-[#F5F2EB]">{c.name}</span> · {c.email}
                  </div>
                  <span className="text-[#A39E93]">{c.addresses.length} saved address(es)</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
