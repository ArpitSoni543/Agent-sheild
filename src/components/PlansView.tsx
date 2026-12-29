import { Check } from 'lucide-react';
import {
  formatInr,
  PLAN_COMPARISON,
  SUBSCRIPTION_PLANS,
  type BillingCycle,
  type PlanId,
  type SubscriptionRecord,
} from '../shared/billing';

interface PlansViewProps {
  billingCycle: BillingCycle;
  onChangeCycle: (cycle: BillingCycle) => void;
  activeSubscription: SubscriptionRecord | null;
  onSelectPlan: (planId: PlanId, cycle: BillingCycle) => void;
}

export function PlansView({
  billingCycle,
  onChangeCycle,
  activeSubscription,
  onSelectPlan,
}: PlansViewProps) {
  return (
    <div className="space-y-8">
      {/* Header + Billing Cycle Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Transparent INR Pricing · Plans start at ₹5,000 / month · 18% GST extra
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Subscription Plans
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 shrink-0" role="group" aria-label="Billing cycle">
          <button
            type="button"
            onClick={() => onChangeCycle('monthly')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              billingCycle === 'monthly'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => onChangeCycle('annual')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              billingCycle === 'annual'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Annual (Save 20%)
          </button>
        </div>
      </div>

      {/* Active Subscription Banner */}
      {activeSubscription && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-xs text-emerald-900 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-semibold">Active Plan (Demo): {activeSubscription.planName}</span>
            <span className="mx-2 text-emerald-400" aria-hidden="true">·</span>
            <span>
              {activeSubscription.billingCycle === 'annual' ? 'Annual' : 'Monthly'} · Invoice {activeSubscription.invoiceId}
            </span>
          </p>
          <p className="font-mono text-[11px]">
            Paid {formatInr(activeSubscription.invoice.totalInr)} (incl. GST)
          </p>
        </div>
      )}

      {/* Pricing Cards */}
      <section aria-label="Subscription tiers" className="grid gap-6 lg:grid-cols-3 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const discountedMonthly = Math.round(
            plan.monthlyPriceInr * (1 - plan.annualDiscountPct / 100)
          );
          const displayMonthly =
            billingCycle === 'annual' ? discountedMonthly : plan.monthlyPriceInr;
          const isCurrent = activeSubscription?.planId === plan.id;

          return (
            <article
              key={plan.id}
              className={`flex flex-col justify-between rounded-lg border bg-white p-6 ${
                plan.recommended ? 'border-blue-700 ring-1 ring-blue-700' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                  {plan.recommended ? (
                    <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
                      Recommended
                    </span>
                  ) : isCurrent ? (
                    <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      Current Plan
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">{plan.audience}</p>

                <div className="mt-5 pb-5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                      {formatInr(displayMonthly)}
                    </span>
                    <span className="text-xs text-slate-500">/ month</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {billingCycle === 'annual'
                      ? `Billed annually at ${formatInr(displayMonthly * 12)} / yr (20% off ${formatInr(plan.monthlyPriceInr * 12)})`
                      : `Or ${formatInr(discountedMonthly)} / mo when billed annually`}
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                      <span className="leading-relaxed">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.id, billingCycle)}
                className={`mt-6 w-full rounded-md px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  plan.recommended
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent ? `Renew ${plan.name} Plan` : `Continue with ${plan.name}`}
              </button>
            </article>
          );
        })}
      </section>

      {/* Comparison Matrix */}
      <section aria-labelledby="compare-heading" className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 id="compare-heading" className="text-sm font-semibold text-slate-900">
            Plan Limits & Feature Comparison
          </h2>
          <p className="text-xs text-slate-500">
            All plans include fail-closed deterministic enforcement and zero-credential vault isolation. Promo code <span className="font-mono font-semibold text-slate-700">APEX10</span> gives 10% off during checkout.
          </p>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500">
              <th className="px-5 py-2.5 font-medium">Capability</th>
              <th className="px-4 py-2.5 font-medium">Starter</th>
              <th className="px-4 py-2.5 font-medium text-blue-800">Growth</th>
              <th className="px-5 py-2.5 font-medium">Enterprise</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PLAN_COMPARISON.map((row) => (
              <tr key={row.feature} className="hover:bg-slate-50">
                <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{row.feature}</td>
                <td className="px-4 py-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">{row.starter}</td>
                <td className="px-4 py-3 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">{row.growth}</td>
                <td className="px-5 py-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">{row.enterprise}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
