import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Landmark, Printer, ShieldCheck, Smartphone, Tag, Trash2, X } from 'lucide-react';
import type { CartItem, Order, PaymentMethod, UserPublic } from '../types/fashion';
import { api, formatInr } from '../lib/api';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  user: UserPublic | null;
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, color: string, nextQty: number) => void;
  onRemoveItem: (productId: string, size: string, color: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export function CartCheckoutDrawer({
  open,
  items,
  user,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountInr: number } | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('Dharamavaram');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [pincode, setPincode] = useState('515671');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
      if (!customerPhone) setCustomerPhone(user.phone);
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      if (def && !line1) {
        setLine1(def.line1);
        setLine2(def.line2 || '');
        setCity(def.city);
        setStateName(def.state);
        setPincode(def.pincode);
      }
    }
  }, [user, customerName, customerEmail, customerPhone, line1]);

  if (!open) return null;

  const subtotalInr = items.reduce(
    (s, i) => s + (i.product.discountPriceInr ?? i.product.priceInr) * i.quantity,
    0
  );
  const discountInr = appliedCoupon ? Math.min(appliedCoupon.discountInr, subtotalInr) : 0;
  const taxableInr = Math.max(0, subtotalInr - discountInr);
  const rawGst = items.reduce((s, i) => {
    const unit = i.product.discountPriceInr ?? i.product.priceInr;
    return s + Math.round((unit * i.quantity * i.product.gstRate) / 100);
  }, 0);
  const gstInr = subtotalInr > 0 ? Math.round(rawGst * (taxableInr / subtotalInr)) : 0;
  const shippingInr = items.length === 0 ? 0 : taxableInr >= 2999 ? 0 : 149;
  const totalInr = taxableInr + gstInr + shippingInr;

  const handleApplyCoupon = async () => {
    setCouponMessage(null);
    if (!couponInput.trim()) return;
    try {
      const res = await api.validateCoupon(couponInput.trim(), subtotalInr);
      if (res.valid && res.coupon) {
        setAppliedCoupon({ code: res.coupon.code, discountInr: res.discountInr });
        setCouponMessage(`Applied ${res.coupon.code} (-${formatInr(res.discountInr)})`);
      } else {
        setAppliedCoupon(null);
        setCouponMessage(res.error || 'Invalid coupon.');
      }
    } catch (err: unknown) {
      setCouponMessage(err instanceof Error ? err.message : 'Unable to verify coupon.');
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(pincode.trim())) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (paymentMethod === 'UPI' && upiId.trim() && !upiId.includes('@')) {
      setError('Please enter a valid UPI ID (e.g. name@oksbi) or leave blank for Test QR.');
      return;
    }
    setSubmitting(true);
    try {
      const paymentSession = await api.createPaymentSession(totalInr, paymentMethod);
      const paymentRef =
        paymentSession.razorpayOrderId || paymentSession.sessionId || `TEST-${Date.now()}`;

      const res = await api.placeOrder({
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: { line1, line2, city, state: stateName, pincode },
        items: items.map((i) => ({
          productId: i.product.id,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        })),
        couponCode: appliedCoupon?.code || null,
        paymentMethod,
        paymentMode: paymentSession.mode,
        paymentRef,
      });

      setConfirmedOrder(res.order);
      setStep('confirmed');
      setAppliedCoupon(null);
      onOrderSuccess(res.order);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Order could not be completed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag and Checkout">
      <div className="w-full max-w-xl bg-[#111114] border-l border-[#C6A355]/30 h-full flex flex-col text-[#F5F2EB]">
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between no-print">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A355]">
              KRANTHI FASHION HUB
            </p>
            <h2 className="font-editorial text-2xl">
              {step === 'bag' ? `Shopping Bag (${items.reduce((s, i) => s + i.quantity, 0)})` : step === 'checkout' ? 'Checkout & Indian Payment' : 'Order & GST Invoice'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              if (step === 'confirmed') setStep('bag');
              onClose();
            }}
            className="h-9 w-9 flex items-center justify-center border border-white/15 hover:border-[#C6A355]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === 'bag' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-editorial text-2xl text-[#F5F2EB]">Your Bag is Empty</p>
                  <p className="mt-2 text-sm text-[#A39E93]">
                    Explore our 1,050+ Dharmavaram silks, tailored suits, and contemporary streetwear.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {items.map((item) => {
                      const unit = item.product.discountPriceInr ?? item.product.priceInr;
                      return (
                        <div
                          key={`${item.product.id}-${item.size}-${item.color}`}
                          className="flex gap-4 p-3.5 bg-[#0B0B0C] border border-white/10"
                        >
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{item.product.name}</p>
                            <p className="text-xs text-[#A39E93] mt-0.5">
                              {item.size} · {item.color}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <div className="flex items-center border border-white/15">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQty(item.product.id, item.size, item.color, item.quantity - 1)
                                  }
                                  className="px-2.5 py-1 text-xs hover:bg-white/5"
                                >
                                  −
                                </button>
                                <span className="px-3 py-1 text-xs tabular-nums">{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQty(
                                      item.product.id,
                                      item.size,
                                      item.color,
                                      Math.min(item.product.stock, item.quantity + 1)
                                    )
                                  }
                                  className="px-2.5 py-1 text-xs hover:bg-white/5"
                                >
                                  +
                                </button>
                              </div>
                              <span className="text-sm font-semibold text-[#C6A355] tabular-nums">
                                {formatInr(unit * item.quantity)}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.product.id, item.size, item.color)}
                            aria-label="Remove item"
                            className="text-[#A39E93] hover:text-rose-400 self-start"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Coupon Box */}
                  <div className="p-4 bg-[#0B0B0C] border border-white/10 space-y-2">
                    <label className="flex items-center gap-1.5 text-xs text-[#C6A355]">
                      <Tag className="h-3.5 w-3.5" /> Promo Code (Try: KRANTHI15, DHARAMAVARAM10, ATELIER1000)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        className="flex-1 bg-[#141417] border border-white/15 px-3 py-2 text-xs uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 text-xs font-semibold bg-[#F5F2EB] text-[#0B0B0C] hover:bg-[#C6A355]"
                      >
                        Apply
                      </button>
                    </div>
                    {couponMessage && <p className="text-xs text-[#E2C785]">{couponMessage}</p>}
                  </div>

                  {/* Cost Summary */}
                  <div className="p-4 bg-[#0B0B0C] border border-white/10 space-y-2 text-xs tabular-nums">
                    <div className="flex justify-between text-[#CFCAC0]">
                      <span>Subtotal</span>
                      <span>{formatInr(subtotalInr)}</span>
                    </div>
                    {discountInr > 0 && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Coupon Discount ({appliedCoupon?.code})</span>
                        <span>−{formatInr(discountInr)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#CFCAC0]">
                      <span>Estimated GST (5%–18%)</span>
                      <span>{formatInr(gstInr)}</span>
                    </div>
                    <div className="flex justify-between text-[#CFCAC0]">
                      <span>Pan-India Insured Shipping</span>
                      <span>{shippingInr === 0 ? 'FREE' : formatInr(shippingInr)}</span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex justify-between text-base font-semibold text-[#F5F2EB]">
                      <span>Total Payable</span>
                      <span className="text-[#C6A355]">{formatInr(totalInr)}</span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="p-3 bg-[#C6A355]/10 border border-[#C6A355]/30 text-xs text-[#E2C785] flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Test Mode Checkout: Uses Razorpay Test API when test keys are set, or explicit Test Sandbox verification. Never stores card numbers or charges live funds.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A39E93] mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39E93] mb-1">Phone (+91) *</label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98480 00000"
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A39E93] mb-1">Email for GST Invoice *</label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A39E93] mb-1">Address Line 1 *</label>
                <input
                  required
                  type="text"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House / Flat No., Street"
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#A39E93] mb-1">City *</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39E93] mb-1">State *</label>
                  <input
                    required
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39E93] mb-1">PIN Code *</label>
                  <input
                    required
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Indian Payment Method Selector */}
              <div className="pt-2 space-y-2">
                <label className="block text-xs uppercase tracking-wider text-[#A39E93]">
                  Indian Payment Method (Test Mode)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI' as const, label: 'UPI / GPay / PhonePe', icon: Smartphone },
                    { id: 'Card' as const, label: 'RuPay / Visa / MC', icon: CreditCard },
                    { id: 'NetBanking' as const, label: 'Net Banking', icon: Landmark },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`p-3 border text-left text-xs transition-colors ${
                          paymentMethod === pm.id
                            ? 'border-[#C6A355] bg-[#C6A355]/15 text-[#F5F2EB]'
                            : 'border-white/15 bg-[#0B0B0C] text-[#A39E93]'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-[#C6A355] mb-1.5" />
                        <span className="block font-medium">{pm.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === 'UPI' && (
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="Optional Test UPI ID (e.g. kranthi@okicici)"
                    className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                )}
              </div>

              {error && (
                <p className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 p-3">
                  {error}
                </p>
              )}
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-5">
              <div className="p-4 bg-emerald-950/30 border border-emerald-500/40 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-200">
                    Order {confirmedOrder.orderNumber} Confirmed
                  </p>
                  <p className="text-xs text-[#CFCAC0] mt-1">
                    Verified via {confirmedOrder.paymentMode} ({confirmedOrder.paymentMethod}) · Ref:{' '}
                    <span className="font-mono">{confirmedOrder.paymentRef}</span>
                  </p>
                </div>
              </div>

              {/* GST-Ready Printable Invoice */}
              <div className="p-5 bg-white text-[#0B0B0C] space-y-4 text-xs">
                <div className="flex items-start justify-between border-b border-black/15 pb-3">
                  <div>
                    <h3 className="font-editorial text-xl font-bold tracking-wide">
                      KRANTHI FASHION HUB
                    </h3>
                    <p className="text-[11px] text-neutral-600">
                      Dharamavaram, Andhra Pradesh, India · GSTIN: 37AABCK9601K1Z5
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-semibold">TAX INVOICE</p>
                    <p>{confirmedOrder.invoiceNumber}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="font-semibold">Billed To:</p>
                    <p>{confirmedOrder.customerName}</p>
                    <p>{confirmedOrder.shippingAddress.line1}</p>
                    <p>
                      {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state} -{' '}
                      {confirmedOrder.shippingAddress.pincode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">Order: {confirmedOrder.orderNumber}</p>
                    <p>Date: {new Date(confirmedOrder.createdAt).toLocaleDateString('en-IN')}</p>
                    <p>Payment: {confirmedOrder.paymentMethod} ({confirmedOrder.paymentMode})</p>
                  </div>
                </div>

                <table className="w-full border-t border-b border-black/15">
                  <thead>
                    <tr className="border-b border-black/10 text-left">
                      <th className="py-2">Item (SKU)</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">GST</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {confirmedOrder.items.map((it, i) => (
                      <tr key={i}>
                        <td className="py-2">
                          {it.name} ({it.size})
                          <span className="block text-[10px] text-neutral-500 font-mono">{it.sku}</span>
                        </td>
                        <td className="py-2 text-right tabular-nums">{it.quantity}</td>
                        <td className="py-2 text-right tabular-nums">{it.gstRate}%</td>
                        <td className="py-2 text-right tabular-nums">{formatInr(it.lineTotalInr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="space-y-1 text-right tabular-nums">
                  <p>Subtotal: {formatInr(confirmedOrder.subtotalInr)}</p>
                  {confirmedOrder.discountInr > 0 && (
                    <p>Discount ({confirmedOrder.couponCode}): −{formatInr(confirmedOrder.discountInr)}</p>
                  )}
                  <p>CGST + SGST Total: {formatInr(confirmedOrder.gstAmountInr)}</p>
                  <p>Shipping: {confirmedOrder.shippingInr === 0 ? 'FREE' : formatInr(confirmedOrder.shippingInr)}</p>
                  <p className="text-sm font-bold pt-1 border-t border-black/15">
                    Grand Total: {formatInr(confirmedOrder.totalInr)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="no-print w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold border border-[#C6A355] text-[#C6A355] hover:bg-[#C6A355] hover:text-[#0B0B0C]"
              >
                <Printer className="h-4 w-4" />
                Print / Save GST Tax Invoice
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="p-5 border-t border-white/10 bg-[#0B0B0C] flex items-center gap-3 no-print">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="px-4 py-3 text-xs border border-white/20 text-[#CFCAC0]"
              >
                Back
              </button>
            )}
            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="flex-1 py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785]"
              >
                Proceed to Checkout ({formatInr(totalInr)})
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="flex-1 py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:opacity-50"
              >
                {submitting ? 'Verifying & Placing Order...' : `Verify & Place Order (${formatInr(totalInr)})`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
