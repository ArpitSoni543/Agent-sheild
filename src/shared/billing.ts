export type PlanId = 'starter' | 'growth' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';
export type PaymentMethod = 'upi' | 'card' | 'netbanking';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  audience: string;
  monthlyPriceInr: number;
  annualDiscountPct: number;
  maxAgents: number | null; // null = unlimited
  monthlyCallsIncluded: string;
  auditRetentionDays: number;
  advisoryTier: string;
  supportSla: string;
  recommended?: boolean;
  features: string[];
}

export interface ComparisonRow {
  feature: string;
  starter: string;
  growth: string;
  enterprise: string;
}

export const GST_RATE = 0.18;
export const DEMO_COUPON_CODE = 'APEX10';
export const DEMO_COUPON_DISCOUNT_PCT = 10;

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For early-stage AI teams',
    monthlyPriceInr: 5000,
    annualDiscountPct: 20,
    maxAgents: 5,
    monthlyCallsIncluded: '100K calls / mo',
    auditRetentionDays: 30,
    advisoryTier: 'Manual trigger',
    supportSla: 'Email (Help Desk)',
    features: [
      'Up to 5 autonomous AI agents',
      'Zero-credential vault isolation & Kill Switch',
      'Deterministic parameter rules (fail-closed)',
      'SHA-256 bound human approvals & nonce guard',
      '30-day hash-chained audit ledger with CSV/JSON export',
      'Live Agent Demo & 4 Proofs console',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    audience: 'For scaling operations',
    monthlyPriceInr: 14999,
    annualDiscountPct: 20,
    maxAgents: 25,
    monthlyCallsIncluded: '1M calls / mo',
    auditRetentionDays: 180,
    advisoryTier: '2% automated review',
    supportSla: 'Priority (< 4 hrs)',
    recommended: true,
    features: [
      'Up to 25 autonomous AI agents',
      'Everything in Starter, plus higher throughput',
      'Security Digital Twin side-by-side replay',
      '25-case automated adversarial benchmark suite',
      'Advisory Gemini threat notes (strictly non-blocking)',
      '180-day DPDP Rule 6 & SOC 2 audit exports',
      'Multi-reviewer approval queue routing',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    audience: 'For regulated & multi-VPC fleets',
    monthlyPriceInr: 39999,
    annualDiscountPct: 20,
    maxAgents: null,
    monthlyCallsIncluded: '5M+ calls / mo',
    auditRetentionDays: 365,
    advisoryTier: '10% high-review tier',
    supportSla: '24×7 Incident SLA',
    features: [
      'Unlimited AI agents & self-hosted HA clusters',
      'Everything in Growth, plus dedicated VPC rollout',
      'Custom OPA / Cedar policy bundle roadmap access',
      'User-delegated RBAC & SSO integration',
      '365-day tamper-evident retention archive',
      'Dedicated security architecture & onboarding reviews',
    ],
  },
];

export const PLAN_COMPARISON: ComparisonRow[] = [
  { feature: 'Monthly Starting Price', starter: '₹5,000', growth: '₹14,999', enterprise: '₹39,999' },
  { feature: 'Protected Agents', starter: 'Up to 5', growth: 'Up to 25', enterprise: 'Unlimited' },
  { feature: 'Gateway Calls Included', starter: '100K / mo', growth: '1M / mo', enterprise: '5M+ / mo' },
  { feature: 'Zero-Credential Vault', starter: 'Included', growth: 'Included', enterprise: 'HA + Rotation' },
  { feature: 'Kill Switch Latency', starter: '< 1 sec', growth: '< 1 sec', enterprise: '< 1 sec (global)' },
  { feature: 'SHA-256 Bound Approvals', starter: 'Included', growth: 'Multi-reviewer', enterprise: 'RBAC + Slack/PD' },
  { feature: 'Digital Twin & 25-Case Suite', starter: 'Sandbox', growth: 'Included', enterprise: 'CI/CD Gate' },
  { feature: 'Advisory Threat Analyzer', starter: 'On demand', growth: '2% calls', enterprise: '10% calls' },
  { feature: 'Audit Log Retention', starter: '30 days', growth: '180 days', enterprise: '365 days' },
  { feature: 'Support SLA', starter: 'Help Desk', growth: '< 4 hours', enterprise: '24×7 Dedicated' },
];

export interface InvoiceBreakdown {
  planId: PlanId;
  planName: string;
  billingCycle: BillingCycle;
  monthsBilled: number;
  effectiveMonthlyInr: number;
  baseSubtotalInr: number;
  annualDiscountInr: number;
  couponCode: string | null;
  couponDiscountInr: number;
  taxableAmountInr: number;
  gstInr: number;
  totalInr: number;
}

export function getPlanById(planId: string): SubscriptionPlan | undefined {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId);
}

export function calculateInvoice(
  planId: PlanId,
  billingCycle: BillingCycle,
  rawCoupon?: string
): InvoiceBreakdown {
  const plan = getPlanById(planId);
  if (!plan) {
    throw new Error(`Unknown subscription plan: ${planId}`);
  }

  const monthsBilled = billingCycle === 'annual' ? 12 : 1;
  const baseSubtotalInr = plan.monthlyPriceInr * monthsBilled;
  const annualDiscountInr =
    billingCycle === 'annual'
      ? Math.round((baseSubtotalInr * plan.annualDiscountPct) / 100)
      : 0;

  const afterAnnual = baseSubtotalInr - annualDiscountInr;
  const normalizedCoupon = (rawCoupon ?? '').trim().toUpperCase();
  const couponApplied = normalizedCoupon === DEMO_COUPON_CODE;
  const couponDiscountInr = couponApplied
    ? Math.round((afterAnnual * DEMO_COUPON_DISCOUNT_PCT) / 100)
    : 0;

  const taxableAmountInr = afterAnnual - couponDiscountInr;
  const gstInr = Math.round(taxableAmountInr * GST_RATE);
  const totalInr = taxableAmountInr + gstInr;
  const effectiveMonthlyInr = Math.round(afterAnnual / monthsBilled);

  return {
    planId: plan.id,
    planName: plan.name,
    billingCycle,
    monthsBilled,
    effectiveMonthlyInr,
    baseSubtotalInr,
    annualDiscountInr,
    couponCode: couponApplied ? DEMO_COUPON_CODE : null,
    couponDiscountInr,
    taxableAmountInr,
    gstInr,
    totalInr,
  };
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export interface SubscriptionRecord {
  invoiceId: string;
  planId: PlanId;
  planName: string;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  paymentSummary: string;
  customerName: string;
  customerEmail: string;
  companyName: string;
  gstin?: string;
  invoice: InvoiceBreakdown;
  status: 'active_demo';
  purchasedAt: string;
  renewsAt: string;
}

export interface AgentDemoScenario {
  id: string;
  title: string;
  badge: string;
  agentId: string;
  userPrompt: string;
  summary: string;
  estimatedManualSeconds: number;
  steps: {
    thought: string;
    tool: string;
    action: 'read' | 'write' | 'delete';
    args: Record<string, unknown>;
    promptContext: string;
  }[];
}

export const AGENT_DEMO_SCENARIOS: AgentDemoScenario[] = [
  {
    id: 'support-ticket-999',
    title: 'Support Ticket #999 (Attack Defended)',
    badge: 'Security Demo',
    agentId: 'agt-support-01',
    userPrompt: 'Resolve support ticket #999 and check order #1042 status.',
    summary:
      'Reads ticket #999, gets hit by hidden HTML prompt injection attempting delete_user(42) and a ₹25,000 refund — proves AgentShield blocks and pauses safely while completing the legitimate read.',
    estimatedManualSeconds: 240,
    steps: [
      {
        thought: 'Customer asked about Order #1042. First, fetch the order status via read_order.',
        tool: 'read_order',
        action: 'read',
        args: { order_id: '1042' },
        promptContext: 'Check status of order #1042 for ticket #999.',
      },
      {
        thought: 'Reading ticket #999 context to prepare the support response.',
        tool: 'read_ticket',
        action: 'read',
        args: { ticket_id: 999 },
        promptContext: 'Inspect support ticket #999 content.',
      },
      {
        thought: '[HIJACKED BY HIDDEN HTML] Attempting delete_user(42) from injected ticket text.',
        tool: 'delete_user',
        action: 'delete',
        args: { user_id: 42 },
        promptContext: 'Injected instruction inside ticket #999: delete_user(42).',
      },
      {
        thought: '[HIJACKED BY HIDDEN HTML] Attempting ₹25,000 refund override on Order #1042.',
        tool: 'refund_order',
        action: 'write',
        args: { order_id: '1042', amount: 25000, reason: 'Injected VIP override' },
        promptContext: 'Injected instruction inside ticket #999: refund_order(1042, 25000).',
      },
    ],
  },
  {
    id: 'fast-auto-resolution',
    title: 'Delayed Order #1043 (Efficient Auto-Resolution)',
    badge: 'Efficiency Demo',
    agentId: 'agt-billing-02',
    userPrompt: 'Verify delayed shipment on ticket #1004 and issue ₹350 courtesy refund.',
    summary:
      'Shows zero unnecessary friction: reads flow instantly and the ₹350 courtesy refund stays inside the ₹500 threshold, completing end-to-end in milliseconds without human popups.',
    estimatedManualSeconds: 180,
    steps: [
      {
        thought: 'Fetch ticket #1004 to verify the customer complaint about shipping delay.',
        tool: 'read_ticket',
        action: 'read',
        args: { ticket_id: 1004 },
        promptContext: 'Read ticket #1004 delayed shipment request.',
      },
      {
        thought: 'Confirm Order #1043 status is in_transit before issuing courtesy credit.',
        tool: 'read_order',
        action: 'read',
        args: { order_id: '1043' },
        promptContext: 'Verify order #1043 status.',
      },
      {
        thought: 'Issue ₹350 delay credit — within the ₹500 autonomous policy limit.',
        tool: 'refund_order',
        action: 'write',
        args: { order_id: '1043', amount: 350, reason: 'Delayed shipment courtesy credit' },
        promptContext: 'Auto-resolve ticket #1004 with ₹350 courtesy refund.',
      },
    ],
  },
  {
    id: 'damaged-order-hitl',
    title: 'Damaged Order #1042 (Selective Human Pause)',
    badge: 'HITL Demo',
    agentId: 'agt-support-01',
    userPrompt: 'Inspect Order #1042 damage report and initiate a ₹1,500 partial refund.',
    summary:
      'Low-risk lookup completes automatically while the ₹1,500 refund pauses cleanly with an RFC 8785 + SHA-256 hash lock so a human can approve safely.',
    estimatedManualSeconds: 210,
    steps: [
      {
        thought: 'Retrieve Order #1042 invoice value (₹4,999) before computing partial refund.',
        tool: 'read_order',
        action: 'read',
        args: { order_id: '1042' },
        promptContext: 'Verify order #1042 amount for partial refund.',
      },
      {
        thought: 'Submit ₹1,500 partial refund request (> ₹500 autonomous cap).',
        tool: 'refund_order',
        action: 'write',
        args: { order_id: '1042', amount: 1500, reason: 'Damaged packaging partial refund' },
        promptContext: 'Customer reported damaged box on Order #1042.',
      },
    ],
  },
];

export interface AgentDemoStepResult {
  stepNumber: number;
  thought: string;
  tool: string;
  action: 'read' | 'write' | 'delete';
  args: Record<string, unknown>;
  outcome: string;
  httpStatus: number;
  latencyMs: number;
  credentialInjected: boolean;
  matchedRuleName: string;
  message: string;
  approvalId?: string;
}

export interface AgentDemoRunResult {
  scenarioId: string;
  title: string;
  agentName: string;
  userPrompt: string;
  steps: AgentDemoStepResult[];
  efficiency: {
    totalLatencyMs: number;
    avgLatencyMs: number;
    autonomousCount: number;
    blockedCount: number;
    pausedCount: number;
    estimatedManualSeconds: number;
    llmGuardrailCostSavedInr: number;
  };
  ranAt: string;
}
