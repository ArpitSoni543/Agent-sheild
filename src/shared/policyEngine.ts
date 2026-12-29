import type {
  AgentRecord,
  PolicyCondition,
  PolicyDecision,
  PolicyRule,
} from './types';

export interface PolicyEvaluationInput {
  agent: AgentRecord | null;
  tool: string;
  action: 'read' | 'write' | 'delete';
  args: Record<string, unknown>;
  policies: PolicyRule[];
  failClosedOutage?: boolean;
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function evaluateCondition(
  condition: PolicyCondition,
  args: Record<string, unknown>
): boolean {
  const actual = getNestedValue(args, condition.field);
  if (actual === undefined || actual === null) {
    return false;
  }

  const target = condition.value;
  switch (condition.operator) {
    case 'eq':
      return actual === target;
    case 'neq':
      return actual !== target;
    case 'gt':
      return typeof actual === 'number' && typeof target === 'number' && actual > target;
    case 'gte':
      return typeof actual === 'number' && typeof target === 'number' && actual >= target;
    case 'lt':
      return typeof actual === 'number' && typeof target === 'number' && actual < target;
    case 'lte':
      return typeof actual === 'number' && typeof target === 'number' && actual <= target;
    case 'contains':
      return (
        typeof actual === 'string' &&
        typeof target === 'string' &&
        actual.toLowerCase().includes(target.toLowerCase())
      );
    default:
      return false;
  }
}

/**
 * Pure deterministic Policy Enforcement Point (PEP) evaluator.
 * Strictly zero LLM calls in the hot path. Always fails closed on missing agent,
 * disabled Kill Switch state, simulated store outage, or unmatched write/delete actions.
 */
export function evaluatePolicy(input: PolicyEvaluationInput): PolicyDecision {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const elapsed = () => {
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return Math.max(0.2, Math.round((end - start) * 100) / 100);
  };

  if (!input.agent) {
    return {
      effect: 'DENY',
      httpStatus: 401,
      matchedRuleId: null,
      matchedRuleName: 'Agent Authentication Guard',
      reason: 'Unknown or unverified agent identity token. Request rejected.',
      evaluationMs: elapsed(),
    };
  }

  if (input.agent.status === 'disabled') {
    return {
      effect: 'DENY',
      httpStatus: 403,
      matchedRuleId: 'kill-switch',
      matchedRuleName: 'Synchronous Kill Switch',
      reason: `Agent "${input.agent.name}" is revoked via Kill Switch. All reads and writes are halted immediately.`,
      evaluationMs: elapsed(),
    };
  }

  if (input.failClosedOutage && input.action !== 'read') {
    return {
      effect: 'DENY',
      httpStatus: 503,
      matchedRuleId: 'fail-closed-guard',
      matchedRuleName: 'Fail-Closed Outage Guard',
      reason: 'Audit store unavailable during write/delete action. Gateway failed closed to prevent unaudited mutation.',
      evaluationMs: elapsed(),
    };
  }

  const ordered = [...input.policies]
    .filter((p) => p.enabled)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of ordered) {
    const agentMatches = rule.agentId === '*' || rule.agentId === input.agent.id;
    const toolMatches = rule.tool === '*' || rule.tool === input.tool;
    const actionMatches = rule.action === '*' || rule.action === input.action;

    if (!agentMatches || !toolMatches || !actionMatches) {
      continue;
    }

    const conditionsMatch = rule.conditions.every((cond) => evaluateCondition(cond, input.args));
    if (!conditionsMatch) {
      continue;
    }

    return {
      effect: rule.effect,
      httpStatus: rule.effect === 'ALLOW' ? 200 : rule.effect === 'REQUIRE_APPROVAL' ? 202 : 403,
      matchedRuleId: rule.id,
      matchedRuleName: rule.name,
      reason: rule.reason,
      evaluationMs: elapsed(),
    };
  }

  // Default deny for unmatched write/delete actions (least privilege / fail-closed)
  if (input.action === 'write' || input.action === 'delete') {
    return {
      effect: 'DENY',
      httpStatus: 403,
      matchedRuleId: 'default-deny-mutation',
      matchedRuleName: 'Default Deny (Unmatched Mutation)',
      reason: `No explicit ALLOW or APPROVAL rule covers ${input.action} on tool "${input.tool}".`,
      evaluationMs: elapsed(),
    };
  }

  return {
    effect: 'DENY',
    httpStatus: 403,
    matchedRuleId: 'default-deny',
    matchedRuleName: 'Default Deny (Least Privilege)',
    reason: `No active rule permits ${input.action} on "${input.tool}".`,
    evaluationMs: elapsed(),
  };
}

export function formatCondition(cond: PolicyCondition): string {
  const opLabels: Record<PolicyCondition['operator'], string> = {
    eq: '=',
    neq: '≠',
    gt: '>',
    gte: '≥',
    lt: '<',
    lte: '≤',
    contains: 'contains',
  };
  return `${cond.field} ${opLabels[cond.operator]} ${String(cond.value)}`;
}
