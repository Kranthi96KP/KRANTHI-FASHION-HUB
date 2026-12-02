import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, LogOut, MapPin, Package, Search, User } from 'lucide-react';
import type { Address, Order, UserPublic } from '../types/fashion';
import { api, formatInr, setAuthToken } from '../lib/api';

interface AccountAndTrackingViewProps {
  user: UserPublic | null;
  onUserChange: (user: UserPublic | null) => void;
  onInventoryMutated: () => void;
}

export function AccountAndTrackingView({
  user,
  onUserChange,
  onInventoryMutated,
}: AccountAndTrackingViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [trackQuery, setTrackQuery] = useState('KFH-2026-1001');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('Dharamavaram');
  const [addrState, setAddrState] = useState('Andhra Pradesh');
  const [addrPin, setAddrPin] = useState('515671');

  const [supportSubject, setSupportSubject] = useState('');
  const [supportOrder, setSupportOrder] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportNotice, setSupportNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user && user.role === 'customer') {
      api
        .getMyOrders()
        .then((res) => setMyOrders(res.orders))
        .catch(() => {});
    } else {
      setMyOrders([]);
    }
  }, [user]);

  useEffect(() => {
    api
      .trackOrder('KFH-2026-1001')
      .then((res) => setTrackedOrder(res.order))
      .catch(() => {});
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res =
        authMode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, phone, password });
      setAuthToken(res.token);
      onUserChange(res.user);
      setPassword('');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    try {
      const res = await api.trackOrder(trackQuery.trim());
      setTrackedOrder(res.order);
    } catch (err: unknown) {
      setTrackedOrder(null);
      setTrackError(err instanceof Error ? err.message : 'Order not found.');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const res = await api.cancelOrder(orderId);
      setMyOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      if (trackedOrder?.id === res.order.id) setTrackedOrder(res.order);
      onInventoryMutated();
    } catch (err: unknown) {
      setTrackError(err instanceof Error ? err.message : 'Could not cancel order.');
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const nextAddress: Address = {
      id: `addr-${Date.now()}`,
      label: addrLabel,
      recipientName: user.name,
      phone: user.phone || '+91 98480 00000',
      line1: addrLine1,
      city: addrCity,
      state: addrState,
      pincode: addrPin,
      isDefault: user.addresses.length === 0,
    };
    const res = await api.saveAddresses([...user.addresses, nextAddress]);
    onUserChange({ ...user, addresses: res.addresses });
    setAddrLine1('');
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupportNotice(null);
    try {
      const res = await api.createSupportTicket({
        subject: supportSubject,
        orderNumber: supportOrder,
        message: supportMessage,
      });
      setSupportNotice(`Ticket ${res.ticket.id} logged. Our Dharamavaram client team will respond shortly.`);
      setSupportSubject('');
      setSupportMessage('');
    } catch (err: unknown) {
      setSupportNotice(err instanceof Error ? err.message : 'Could not submit request.');
    }
  };

  return (
    <section id="account" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10 space-y-12">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
          Client Services · Order Tracking · Policies
        </p>
        <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
          Client Account & Live Order Tracking
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Customer Account Column */}
        <div className="lg:col-span-6 bg-[#141417] border border-white/10 p-6 space-y-6">
          {!user || user.role !== 'customer' ? (
            <>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-editorial text-2xl flex items-center gap-2">
                  <User className="h-5 w-5 text-[#C6A355]" />
                  {authMode === 'login' ? 'Client Sign In' : 'Create Client Account'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
                    setAuthError(null);
                  }}
                  className="text-xs text-[#C6A355] hover:underline"
                >
                  {authMode === 'login' ? 'New here? Register' : 'Already registered? Sign In'}
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {authMode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name"
                      className="bg-[#0B0B0C] border border-white/15 px-3 py-2.5 text-xs"
                    />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone (+91)"
                      className="bg-[#0B0B0C] border border-white/15 px-3 py-2.5 text-xs"
                    />
                  </div>
                )}
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2.5 text-xs"
                />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2.5 text-xs"
                />
                {authError && <p className="text-xs text-rose-300">{authError}</p>}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785]"
                >
                  {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Register Account'}
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-xs text-[#C6A355]">Signed In Client</p>
                  <h3 className="font-editorial text-2xl">{user.name}</h3>
                  <p className="text-xs text-[#A39E93]">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthToken(null);
                    onUserChange(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-white/20 hover:border-[#C6A355]"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>

              {/* Saved Addresses */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-[#C6A355] flex items-center gap-1.5 mb-2">
                  <MapPin className="h-3.5 w-3.5" /> Saved Delivery Addresses ({user.addresses.length})
                </h4>
                <div className="space-y-2 mb-3">
                  {user.addresses.map((a) => (
                    <div key={a.id} className="p-2.5 bg-[#0B0B0C] border border-white/10 text-xs">
                      <span className="font-semibold text-[#F5F2EB]">{a.label}:</span> {a.line1}, {a.city}, {a.state} - {a.pincode}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSaveAddress} className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="text"
                    value={addrLine1}
                    onChange={(e) => setAddrLine1(e.target.value)}
                    placeholder="Street / Door No."
                    className="col-span-2 bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="text"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="text"
                    maxLength={6}
                    value={addrPin}
                    onChange={(e) => setAddrPin(e.target.value)}
                    placeholder="PIN Code"
                    className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="col-span-2 py-2 text-xs font-semibold border border-[#C6A355] text-[#C6A355] hover:bg-[#C6A355] hover:text-[#0B0B0C]"
                  >
                    + Save Address ({addrLabel})
                  </button>
                </form>
              </div>

              {/* Order History */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-[#C6A355] mb-2">
                  Your Order History ({myOrders.length})
                </h4>
                {myOrders.length === 0 ? (
                  <p className="text-xs text-[#A39E93]">No orders placed yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {myOrders.map((ord) => (
                      <div key={ord.id} className="p-3 bg-[#0B0B0C] border border-white/10 text-xs flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono font-semibold text-[#F5F2EB]">{ord.orderNumber}</p>
                          <p className="text-[#A39E93]">
                            {ord.status} · {formatInr(ord.totalInr)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setTrackedOrder(ord)}
                            className="px-2.5 py-1 border border-white/20 hover:border-[#C6A355]"
                          >
                            Track
                          </button>
                          {ord.status !== 'Cancelled' && ord.status !== 'Delivered' && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(ord.id)}
                              className="px-2.5 py-1 border border-rose-500/40 text-rose-300 hover:bg-rose-950/40"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Public Order Tracking & Support */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#141417] border border-white/10 p-6 space-y-4">
            <h3 className="font-editorial text-2xl flex items-center gap-2">
              <Package className="h-5 w-5 text-[#C6A355]" /> Track Your Shipment
            </h3>
            <form onSubmit={handleTrackSubmit} className="flex gap-2">
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Order Number (e.g. KFH-2026-1001)"
                className="flex-1 bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs font-mono"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F5F2EB] text-[#0B0B0C] hover:bg-[#C6A355]"
              >
                <Search className="h-3.5 w-3.5" /> Track
              </button>
            </form>
            {trackError && <p className="text-xs text-rose-300">{trackError}</p>}

            {trackedOrder && (
              <div className="p-4 bg-[#0B0B0C] border border-white/10 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-mono font-semibold text-[#C6A355]">
                    {trackedOrder.orderNumber}
                  </span>
                  <span className="text-[#F5F2EB] font-medium">Status: {trackedOrder.status}</span>
                </div>
                <div className="space-y-2.5">
                  {trackedOrder.trackingSteps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          step.completed ? 'text-[#C6A355]' : 'text-white/20'
                        }`}
                      />
                      <div>
                        <p className={step.completed ? 'text-[#F5F2EB] font-medium' : 'text-[#7D786E]'}>
                          {step.label}
                        </p>
                        <p className="text-[11px] text-[#A39E93]">{step.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Client Support & Policies */}
          <div className="bg-[#141417] border border-white/10 p-6 space-y-4">
            <h3 className="font-editorial text-2xl flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#C6A355]" /> Atelier Concierge & Policies
            </h3>
            <div className="text-xs text-[#A39E93] space-y-1.5 border-b border-white/10 pb-4">
              <p><strong className="text-[#F5F2EB]">Shipping:</strong> Free insured air express across India on orders ≥ ₹2,999 (₹149 below). Dispatched from Dharamavaram within 24–48 hrs.</p>
              <p><strong className="text-[#F5F2EB]">Returns & Refunds:</strong> 14-day hassle-free exchange or refund on unworn garments with intact tags. Cancellations before dispatch restore inventory immediately.</p>
            </div>
            <form onSubmit={handleSupportSubmit} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="text"
                  value={supportSubject}
                  onChange={(e) => setSupportSubject(e.target.value)}
                  placeholder="Subject (e.g. Sizing / Return)"
                  className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={supportOrder}
                  onChange={(e) => setSupportOrder(e.target.value)}
                  placeholder="Order # (Optional)"
                  className="bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs font-mono"
                />
              </div>
              <textarea
                required
                rows={2}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="How can our Dharamavaram support desk help you?"
                className="w-full bg-[#0B0B0C] border border-white/15 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785]"
              >
                Send Support Request
              </button>
              {supportNotice && <p className="text-xs text-emerald-300">{supportNotice}</p>}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
