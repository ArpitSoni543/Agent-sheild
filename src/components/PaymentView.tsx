import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, CreditCard, Download, Landmark, Printer, Smartphone } from 'lucide-react';
import {
  calculateInvoice,
  DEMO_COUPON_CODE,
  formatInr,
  SUBSCRIPTION_PLANS,
  type BillingCycle,
  type PaymentMethod,
  type PlanId,
  type SubscriptionRecord,
} from '../shared/billing';
import type { AppStateResponse } from '../shared/types';

interface PaymentViewProps {
  state: AppStateResponse;
  selectedPlanId: PlanId;
  billingCycle: BillingCycle;
  onChangePlan: (planId: PlanId) => void;
  onChangeCycle: (cycle: BillingCycle) => void;
  onCheckoutSuccess: (nextState: AppStateResponse, subscription: SubscriptionRecord) => void;
  onNavigate: (tab: string) => void;
}

export function PaymentView({
  state,
  selectedPlanId,
  billingCycle,
  onChangePlan,
  onChangeCycle,
  onCheckoutSuccess,
  onNavigate,
}: PaymentViewProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');

  // Non-sensitive demo payment reference fields (never submit CVV or full card numbers to server)
  const [upiId, setUpiId] = useState('');
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubscriptionRecord | null>(null);

  const invoice = calculateInvoice(selectedPlanId, billingCycle, appliedCoupon);

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setAppliedCoupon('');
      setCouponMessage(null);
      return;
    }
    if (clean === DEMO_COUPON_CODE) {
      setAppliedCoupon(clean);
      setCouponMessage('Coupon APEX10 applied (10% demo discount).');
    } else {
      setAppliedCoupon('');
      setCouponMessage(`Invalid coupon code "${clean}". Try ${DEMO_COUPON_CODE}.`);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim() || !customerEmail.trim() || !companyName.trim()) {
      setError('Please enter your full name, work email, and company name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (gstin.trim() && !/^[0-9A-Za-z]{15}$/.test(gstin.trim())) {
      setError('GSTIN must be 15 alphanumeric characters (or leave blank).');
      return;
    }

    const paymentRef =
      paymentMethod === 'upi'
        ? upiId.trim() || 'founder@upi'
        : paymentMethod === 'netbanking'
          ? selectedBank
          : cardLast4.replace(/\D/g, '').slice(-4) || '4242';

    setSubmitting(true);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlanId,
          billingCycle,
          paymentMethod,
          paymentRef,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          companyName: companyName.trim(),
          gstin: gstin.trim() || undefined,
          couponCode: appliedCoupon || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Checkout failed (HTTP ${res.status}).`);
        return;
      }

      const sub = data.subscription as SubscriptionRecord;
      setReceipt(sub);
      if (data.state) {
        onCheckoutSuccess(data.state as AppStateResponse, sub);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error completing demo checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadInvoiceJson = (sub: SubscriptionRecord) => {
    const blob = new Blob([JSON.stringify(sub, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sub.invoiceId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (receipt) {
    return (
      <div className="space-y-6">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-bold text-emerald-950">
                Subscription Activated (Demo Mode)
              </h1>
              <p className="mt-0.5 text-xs text-emerald-800">
                {receipt.planName} ({receipt.billingCycle}) is now active and logged in your hash-chained audit ledger. No real money was charged.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('agent-demo')}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
          >
            Launch Agent Demo
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Tax Invoice Receipt (Sandbox Demo)</p>
              <h2 className="mt-0.5 font-mono text-xl font-bold text-slate-900">{receipt.invoiceId}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadInvoiceJson(receipt)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print
              </button>
            </div>
          </div>

          <div className="grid gap-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-slate-500">Billed To</p>
              <p className="mt-1 font-semibold text-slate-900">{receipt.customerName}</p>
              <p className="text-slate-600">{receipt.companyName}</p>
              <p className="text-slate-600">{receipt.customerEmail}</p>
              {receipt.gstin && <p className="font-mono text-slate-600 mt-0.5">GSTIN: {receipt.gstin}</p>}
            </div>
            <div>
              <p className="text-slate-500">Payment Method</p>
              <p className="mt-1 font-semibold text-slate-900">{receipt.paymentSummary}</p>
              <p className="text-slate-500 mt-0.5">Mode: Sandbox Demo Checkout</p>
            </div>
            <div>
              <p className="text-slate-500">Subscription Term</p>
              <p className="mt-1 font-semibold text-slate-900">
                {receipt.planName} · {receipt.billingCycle === 'annual' ? '12 Months' : '1 Month'}
              </p>
              <p className="text-slate-500 mt-0.5 font-mono">
                Renews {new Date(receipt.renewsAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 max-w-md ml-auto space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Plan Subtotal</span>
              <span className="font-mono tabular-nums">{formatInr(receipt.invoice.baseSubtotalInr)}</span>
            </div>
            {receipt.invoice.annualDiscountInr > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Annual Discount (20%)</span>
                <span className="font-mono tabular-nums">−{formatInr(receipt.invoice.annualDiscountInr)}</span>
              </div>
            )}
            {receipt.invoice.couponDiscountInr > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon ({receipt.invoice.couponCode})</span>
                <span className="font-mono tabular-nums">−{formatInr(receipt.invoice.couponDiscountInr)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">GST (18%)</span>
              <span className="font-mono tabular-nums">{formatInr(receipt.invoice.gstInr)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">{formatInr(receipt.invoice.totalInr)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Change or Upgrade Plan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              View Payment Entry in Audit Ledger →
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Sandbox Demo Checkout · No real charge is processed · Do not enter live card numbers
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Complete Subscription
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-5 items-start">
        {/* Checkout Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-3 rounded-lg border border-slate-200 bg-white p-6 space-y-6">
          {/* Plan & Cycle Selection */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              Selected Plan
              <select
                value={selectedPlanId}
                onChange={(e) => onChangePlan(e.target.value as PlanId)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {SUBSCRIPTION_PLANS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatInr(p.monthlyPriceInr)}/mo
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Billing Cycle
              <select
                value={billingCycle}
                onChange={(e) => onChangeCycle(e.target.value as BillingCycle)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="monthly">Monthly Billing</option>
                <option value="annual">Annual Billing (20% Discount)</option>
              </select>
            </label>
          </div>

          {/* Billing Details */}
          <div className="space-y-4 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">Billing Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-700">
                Full Name
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Harshit Sharma"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Work Email
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="founder@company.in"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Company / Team Name
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Apex Syndicate Labs"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                GSTIN (optional)
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  maxLength={15}
                  placeholder="22AAAAA0000A1Z5"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                />
              </label>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-4 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">Payment Method (Sandbox Demo)</h2>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'upi', label: 'UPI', icon: Smartphone },
                { id: 'card', label: 'Card (Demo)', icon: CreditCard },
                { id: 'netbanking', label: 'Net Banking', icon: Landmark },
              ] as const).map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'upi' && (
              <label className="block text-xs font-medium text-slate-700">
                Demo UPI ID
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@okhdfcbank"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                />
              </label>
            )}

            {paymentMethod === 'card' && (
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                  Name on Demo Card
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Demo Cardholder"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Demo Last 4 Digits
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Expiry (MM/YY)
                  <input
                    type="text"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="09/29"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                  />
                </label>
                <p className="sm:col-span-2 self-end text-[11px] text-slate-500 pb-2">
                  Full card numbers and CVVs are intentionally not collected in sandbox mode.
                </p>
              </div>
            )}

            {paymentMethod === 'netbanking' && (
              <label className="block text-xs font-medium text-slate-700">
                Select Bank
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                  <option>Kotak Mahindra Bank</option>
                </select>
              </label>
            )}
          </div>

          {error && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting
              ? 'Processing Demo Order…'
              : `Activate ${invoice.planName} Plan · ${formatInr(invoice.totalInr)}`}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Order Summary</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {invoice.planName} ({invoice.monthsBilled} {invoice.monthsBilled === 1 ? 'month' : 'months'})
                </span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatInr(invoice.baseSubtotalInr)}
                </span>
              </div>
              {invoice.annualDiscountInr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Annual Savings (20%)</span>
                  <span className="font-mono tabular-nums">−{formatInr(invoice.annualDiscountInr)}</span>
                </div>
              )}
              {invoice.couponDiscountInr > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo ({invoice.couponCode})</span>
                  <span className="font-mono tabular-nums">−{formatInr(invoice.couponDiscountInr)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-600">Taxable Amount</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatInr(invoice.taxableAmountInr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">GST (18%)</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatInr(invoice.gstInr)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatInr(invoice.totalInr)}</span>
              </div>
            </div>

            {/* Demo Promo Code */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <p className="text-xs font-medium text-slate-700">Promo Code (try APEX10)</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="APEX10"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs uppercase text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Apply
                </button>
              </div>
              {couponMessage && (
                <p className={`text-[11px] ${appliedCoupon ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {couponMessage}
                </p>
              )}
            </div>
          </div>

          {state.subscriptionHistory.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Recent Demo Invoices</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {state.subscriptionHistory.slice(0, 5).map((sub) => (
                  <div key={sub.invoiceId} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-semibold text-slate-900">{sub.invoiceId}</p>
                      <p className="text-slate-500">{sub.planName} · {sub.billingCycle}</p>
                    </div>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatInr(sub.invoice.totalInr)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
