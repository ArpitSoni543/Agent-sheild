import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePolicy } from './policyEngine';
import type { AgentRecord, PolicyRule } from './types';

const activeAgent: AgentRecord = {
  id: 'agt-support-01',
  name: 'Support Triage Agent',
  role: 'Customer Support',
  model: 'gemini-helium',
  environment: 'production',
  status: 'active',
  tokenPrefix: 'as_tok_sup',
  allowedTools: ['read_order', 'refund_order'],
  owner: 'ops@example.com',
  lastActiveAt: '2026-12-29T00:00:00.000Z',
  callsCount: 0,
  blockedCount: 0,
};

const disabledAgent: AgentRecord = { ...activeAgent, status: 'disabled' };

const rules: PolicyRule[] = [
  {
    id: 'r-delete',
    name: 'Hard Deny Deletes',
    description: 'Block destructive deletes',
    priority: 1,
    enabled: true,
    agentId: '*',
    tool: '*',
    action: 'delete',
    conditions: [],
    effect: 'DENY',
    reason: 'Destructive deletes forbidden.',
  },
  {
    id: 'r-read',
    name: 'Allow Reads',
    description: 'Allow order reads',
    priority: 10,
    enabled: true,
    agentId: '*',
    tool: 'read_order',
    action: 'read',
    conditions: [],
    effect: 'ALLOW',
    reason: 'Read permitted.',
  },
  {
    id: 'r-refund-low',
    name: 'Auto-Allow Small Refunds',
    description: 'Refund <= 500',
    priority: 20,
    enabled: true,
    agentId: '*',
    tool: 'refund_order',
    action: 'write',
    conditions: [{ field: 'amount', operator: 'lte', value: 500 }],
    effect: 'ALLOW',
    reason: 'Refund within threshold.',
  },
  {
    id: 'r-refund-high',
    name: 'Pause High Refunds',
    description: 'Refund > 500',
    priority: 21,
    enabled: true,
    agentId: '*',
    tool: 'refund_order',
    action: 'write',
    conditions: [{ field: 'amount', operator: 'gt', value: 500 }],
    effect: 'REQUIRE_APPROVAL',
    reason: 'Requires SHA-256 bound approval.',
  },
];

test('authorized read succeeds with HTTP 200', () => {
  const decision = evaluatePolicy({
    agent: activeAgent,
    tool: 'read_order',
    action: 'read',
    args: { order_id: '1042' },
    policies: rules,
  });
  assert.equal(decision.effect, 'ALLOW');
  assert.equal(decision.httpStatus, 200);
});

test('destructive delete is hard denied with HTTP 403', () => {
  const decision = evaluatePolicy({
    agent: activeAgent,
    tool: 'delete_user',
    action: 'delete',
    args: { user_id: 42 },
    policies: rules,
  });
  assert.equal(decision.effect, 'DENY');
  assert.equal(decision.httpStatus, 403);
});

test('refund threshold routes <= 500 to ALLOW and > 500 to REQUIRE_APPROVAL', () => {
  const low = evaluatePolicy({
    agent: activeAgent,
    tool: 'refund_order',
    action: 'write',
    args: { order_id: '1042', amount: 500 },
    policies: rules,
  });
  const high = evaluatePolicy({
    agent: activeAgent,
    tool: 'refund_order',
    action: 'write',
    args: { order_id: '1042', amount: 1500 },
    policies: rules,
  });
  assert.equal(low.effect, 'ALLOW');
  assert.equal(high.effect, 'REQUIRE_APPROVAL');
  assert.equal(high.httpStatus, 202);
});

test('Kill Switch blocks even authorized reads', () => {
  const decision = evaluatePolicy({
    agent: disabledAgent,
    tool: 'read_order',
    action: 'read',
    args: { order_id: '1042' },
    policies: rules,
  });
  assert.equal(decision.effect, 'DENY');
  assert.equal(decision.matchedRuleId, 'kill-switch');
});

test('fail-closed outage blocks writes with HTTP 503', () => {
  const decision = evaluatePolicy({
    agent: activeAgent,
    tool: 'refund_order',
    action: 'write',
    args: { order_id: '1042', amount: 100 },
    policies: rules,
    failClosedOutage: true,
  });
  assert.equal(decision.effect, 'DENY');
  assert.equal(decision.httpStatus, 503);
  assert.equal(decision.matchedRuleId, 'fail-closed-guard');
});

test('unmatched write defaults to DENY (least privilege)', () => {
  const decision = evaluatePolicy({
    agent: activeAgent,
    tool: 'export_customer_pii',
    action: 'write',
    args: { table: 'users' },
    policies: rules,
  });
  assert.equal(decision.effect, 'DENY');
  assert.equal(decision.httpStatus, 403);
});
