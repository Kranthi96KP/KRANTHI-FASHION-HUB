import { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, User, UserPlus } from 'lucide-react';
import type { UserPublic } from '../types/fashion';
import { api, setAuthToken } from '../lib/api';

interface LoginPageProps {
  initialTab?: 'login' | 'register' | 'admin';
  currentUser: UserPublic | null;
  onAuthSuccess: (user: UserPublic, destination: 'store' | 'account' | 'admin') => void;
  onBackToStore: () => void;
}

const LOOKBOOK_IMG = '/src/assets/images/stylist_atelier_lookbook_1796220313627.jpg';

export function LoginPage({
  initialTab = 'login',
  currentUser,
  onAuthSuccess,
  onBackToStore,
}: LoginPageProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'admin'>(initialTab);
  const [showPassword, setShowPassword] = useState(false);

  // Customer Login / Register fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Admin fields
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminStatus, setAdminStatus] = useState<{
    needsFirstRunSetup: boolean;
    hasEnvPasscode: boolean;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setError(null);
  }, [initialTab]);

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => setAdminStatus(res))
      .catch(() => {});
  }, []);

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        tab === 'login'
          ? await api.login({ email: email.trim(), password })
          : await api.register({
              name: name.trim(),
              email: email.trim(),
              phone: phone.trim(),
              password,
            });
      setAuthToken(res.token);
      setPassword('');
      onAuthSuccess(res.user, 'account');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = adminStatus?.needsFirstRunSetup
        ? await api.setupAdmin(adminPasscode)
        : await api.loginAdmin(adminPasscode);
      setAuthToken(res.token);
      setAdminPasscode('');
      onAuthSuccess(res.user, 'admin');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Administrator sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F5F2EB] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Atelier Visual */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-white/10">
        <img
          src={LOOKBOOK_IMG}
          alt="KRANTHI FASHION HUB Atelier Couture Portrait"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-[#0B0B0C]/45 to-transparent" />
        <div className="absolute inset-x-10 bottom-10 space-y-3">
          <p className="text-xs uppercase tracking-[0.24em] text-[#C6A355]">
            Dharamavaram, Andhra Pradesh · Kranthi Kumar Atelier
          </p>
          <h2 className="font-editorial text-4xl font-semibold text-[#F5F2EB] leading-tight">
            Private Client & Atelier Access
          </h2>
          <p className="text-sm text-[#CFCAC0] max-w-md leading-relaxed">
            Sign in to manage saved Indian delivery addresses, download GST tax invoices, track live dispatches, or access the Owner Inventory Console.
          </p>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 lg:px-16 py-8">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#CFCAC0] hover:text-[#C6A355] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Storefront
          </button>
          <span className="font-editorial text-lg tracking-wider text-[#C6A355] whitespace-nowrap">
            KRANTHI FASHION HUB
          </span>
        </div>

        <div className="my-auto py-8 w-full max-w-md mx-auto space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#C6A355]">
              Secure Authentication
            </p>
            <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
              {tab === 'login'
                ? 'Welcome Back'
                : tab === 'register'
                  ? 'Create Client Account'
                  : adminStatus?.needsFirstRunSetup
                    ? 'Claim Owner Admin Access'
                    : 'Administrator Sign In'}
            </h1>
            {currentUser && (
              <p className="mt-2 text-xs text-emerald-300">
                Currently signed in as {currentUser.name} ({currentUser.role}).
              </p>
            )}
          </div>

          {/* Mode Segmented Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#141417] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'login' ? 'bg-[#C6A355] text-[#0B0B0C]' : 'text-[#CFCAC0] hover:text-white'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'register' ? 'bg-[#C6A355] text-[#0B0B0C]' : 'text-[#CFCAC0] hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('admin');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'admin' ? 'bg-[#C6A355] text-[#0B0B0C]' : 'text-[#CFCAC0] hover:text-white'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Admin
            </button>
          </div>

          {/* Customer Sign In / Register Form */}
          {tab !== 'admin' ? (
            <form onSubmit={handleCustomerSubmit} className="space-y-4">
              {tab === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs text-[#A39E93] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Kranthi Kumar"
                      className="w-full bg-[#141417] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-phone" className="block text-xs text-[#A39E93] mb-1.5">
                      Mobile Number (+91)
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98480 00000"
                      className="w-full bg-[#141417] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs text-[#A39E93] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.in"
                  className="w-full bg-[#141417] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs text-[#A39E93] mb-1.5">
                  Password * {tab === 'register' && '(minimum 6 characters)'}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={tab === 'register' ? 6 : 1}
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-[#141417] border border-white/15 px-3.5 py-2.5 pr-11 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A39E93] hover:text-[#F5F2EB]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 p-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:opacity-50 transition-colors"
              >
                {loading
                  ? 'Authenticating...'
                  : tab === 'login'
                    ? 'Sign In to KRANTHI FASHION HUB'
                    : 'Create Client Account'}
              </button>
            </form>
          ) : (
            /* Admin Login / First-Run Claim Form */
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="p-3.5 bg-[#141417] border border-[#C6A355]/25 text-xs text-[#CFCAC0] leading-relaxed">
                {adminStatus?.needsFirstRunSetup
                  ? 'First-run owner setup: choose an 8+ character administrator passcode to lock and manage live inventory, orders, and analytics.'
                  : 'Enter your administrator passcode to unlock SKU management, CSV imports, and revenue analytics.'}
              </div>

              <div>
                <label htmlFor="admin-passcode" className="block text-xs text-[#A39E93] mb-1.5">
                  Administrator Passcode *
                </label>
                <div className="relative">
                  <input
                    id="admin-passcode"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={adminStatus?.needsFirstRunSetup ? 8 : 1}
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    placeholder={
                      adminStatus?.needsFirstRunSetup
                        ? 'Create Admin Passcode (min 8 characters)'
                        : 'Enter Admin Passcode'
                    }
                    className="w-full bg-[#141417] border border-white/15 px-3.5 py-2.5 pr-11 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#C6A355]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A39E93] hover:text-[#F5F2EB]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 p-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 text-xs font-semibold uppercase tracking-wider bg-[#C6A355] text-[#0B0B0C] hover:bg-[#E2C785] disabled:opacity-50 transition-colors"
              >
                {loading
                  ? 'Verifying...'
                  : adminStatus?.needsFirstRunSetup
                    ? 'Claim Owner Admin Access'
                    : 'Unlock Admin Dashboard'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-[#A39E93]">
            <ShieldCheck className="h-4 w-4 text-[#C6A355] shrink-0" />
            <span>
              Passwords are salted and hashed with scrypt on the server. Session tokens stay in memory only.
            </span>
          </div>
        </div>

        <p className="text-[11px] text-[#7D786E] text-center lg:text-left">
          KRANTHI FASHION HUB · Dharamavaram, Andhra Pradesh, India
        </p>
      </div>
    </div>
  );
}
