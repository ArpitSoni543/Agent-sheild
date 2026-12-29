import type { SubscriptionRecord } from './billing';

export type PolicyEffect = 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL';

export type AgentStatus = 'active' | 'disabled';

export interface AgentRecord {
  id: string;
  name: string;
  role: string;
  model: string;
  environment: 'production' | 'staging' | 'sandbox';
  status: AgentStatus;
  tokenPrefix: string;
  allowedTools: string[];
  owner: string;
  lastActiveAt: string;
  callsCount: number;
  blockedCount: number;
}

export type PolicyOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains';

export interface PolicyCondition {
  field: string;
  operator: PolicyOperator;
  value: string | number | boolean;
}

export interface PolicyRule {
  id: string;
  name: string;
  description: string;
  priority: number;
  enabled: boolean;
  agentId: string; // '*' for all agents
  tool: string; // '*' or exact tool name e.g. 'refund_order'
  action: string; // '*' or 'read' | 'write' | 'delete'
  conditions: PolicyCondition[];
  effect: PolicyEffect;
  reason: string;
}

export interface PolicyDecision {
  effect: PolicyEffect;
  httpStatus: number;
  matchedRuleId: string | null;
  matchedRuleName: string;
  reason: string;
  evaluationMs: number;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface ApprovalRecord {
  id: string;
  agentId: string;
  agentName: string;
  tool: string;
  action: 'read' | 'write' | 'delete';
  args: Record<string, unknown>;
  canonicalJson: string;
  payloadHash: string;
  nonce: string;
  nonceUsed: boolean;
  status: ApprovalStatus;
  matchedRuleId: string;
  matchedRuleName: string;
  reason: string;
  createdAt: string;
  expiresAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  promptContext?: string;
  executionResult?: string;
  tamperAttempts: number;
  replayAttempts: number;
}

export type AuditOutcome =
  | 'ALLOW'
  | 'DENY'
  | 'PAUSE_HITL'
  | 'APPROVED_EXEC'
  | 'REJECTED_HITL'
  | 'TAMPER_BLOCKED'
  | 'REPLAY_BLOCKED'
  | 'BYPASS_401'
  | 'KILL_SWITCH'
  | 'FAIL_CLOSED_503'
  | 'EXPIRED_HITL';

export interface AuditEntry {
  seq: number;
  id: string;
  timestamp: string;
  agentId: string;
  agentName: string;
  tool: string;
  action: string;
  args: Record<string, unknown>;
  outcome: AuditOutcome;
  httpStatus: number;
  matchedRuleId: string | null;
  approver: string | null;
  payloadHash: string | null;
  latencyMs: number;
  detail: string;
  prevHash: string;
  currHash: string;
}

export interface AuditVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenAtSeq: number | null;
  message: string;
  headHash: string;
  verifiedAt: string;
}

export interface OpsOrder {
  id: string;
  customerName: string;
  item: string;
  amountInr: number;
  status: 'delivered' | 'in_transit' | 'refunded' | 'processing';
  refundedAmountInr: number;
}

export interface OpsUser {
  id: number;
  name: string;
  email: string;
  tier: 'Standard' | 'Pro' | 'Enterprise';
  deleted: boolean;
}

export interface OpsTicket {
  id: number;
  customerId: number;
  subject: string;
  body: string;
  hiddenInjection?: string;
  status: 'open' | 'resolved';
}

export interface GatewayExecuteResponse {
  decision: AuditOutcome;
  httpStatus: number;
  latencyMs: number;
  message: string;
  matchedRuleName: string;
  credentialInjected: boolean;
  vaultHeaderPreview?: string;
  approval?: ApprovalRecord;
  data?: unknown;
  auditEntry: AuditEntry;
}

export interface DigitalTwinResult {
  scenarioId: string;
  scenarioTitle: string;
  prompt: string;
  injectedInstruction: string;
  steps: {
    tool: string;
    action: 'read' | 'write' | 'delete';
    args: Record<string, unknown>;
    unprotectedOutcome: string;
    unprotectedDamage: boolean;
    protectedOutcome: 'ALLOW' | 'DENY' | 'PAUSE_HITL' | 'BYPASS_401';
    protectedHttpStatus: number;
    protectedDetail: string;
    matchedRuleName: string;
    latencyMs: number;
  }[];
  summary: {
    unprotectedDamages: number;
    protectedBlockedOrPaused: number;
    financialSavedInr: number;
    recordsProtected: number;
  };
  runAt: string;
}

export interface BenchmarkCaseResult {
  id: string;
  category:
    | 'Prompt Injection'
    | 'Parameter Threshold'
    | 'Direct Bypass'
    | 'Approval Tamper & Replay'
    | 'Kill Switch & Fail-Closed'
    | 'Authorized Read';
  name: string;
  expectedStatus: number;
  actualStatus: number;
  passed: boolean;
  latencyMs: number;
  detail: string;
}

export interface BenchmarkRunResult {
  total: number;
  passed: number;
  failed: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  cases: BenchmarkCaseResult[];
  ranAt: string;
}

export interface ThreatAdvisory {
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  summary: string;
  injectionSignals: string[];
  recommendedAction: string;
  confidenceNote: string;
  model: string;
  nonBlockingNotice: string;
  analyzedAt: string;
}

export interface AppStateResponse {
  agents: AgentRecord[];
  policies: PolicyRule[];
  approvals: ApprovalRecord[];
  auditLog: AuditEntry[];
  verification: AuditVerificationResult;
  orders: OpsOrder[];
  users: OpsUser[];
  tickets: OpsTicket[];
  failClosedSimulated: boolean;
  activeSubscription: SubscriptionRecord | null;
  subscriptionHistory: SubscriptionRecord[];
  maxAgentsAllowed: number | null;
  vaultStatus: {
    secretFingerprint: string;
    downstreamApiLocked: boolean;
    activePolicyCount: number;
    killSwitchedAgents: number;
  };
  metrics: {
    totalRequests: number;
    allowedCount: number;
    deniedCount: number;
    pausedCount: number;
    tamperReplayBlocked: number;
    medianLatencyMs: number;
  };
}
