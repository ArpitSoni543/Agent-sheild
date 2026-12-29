import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendAuditEntry, auditToCsv, GENESIS_HASH, verifyAuditChain } from './auditChain';
import type { AuditEntry } from './types';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

test('hash-chained audit ledger links entries and verifies cleanly', () => {
  const chain: AuditEntry[] = [];
  const e1 = appendAuditEntry(
    chain,
    {
      id: 'aud-1',
      timestamp: '2026-12-29T00:00:00.000Z',
      agentId: 'agt-1',
      agentName: 'Support Agent',
      tool: 'read_order',
      action: 'read',
      args: { order_id: '1042' },
      outcome: 'ALLOW',
      httpStatus: 200,
      matchedRuleId: 'r-read',
      approver: null,
      payloadHash: null,
      latencyMs: 1.2,
      detail: 'Allowed read',
    },
    sha256
  );

  const e2 = appendAuditEntry(
    chain,
    {
      id: 'aud-2',
      timestamp: '2026-12-29T00:00:05.000Z',
      agentId: 'agt-1',
      agentName: 'Support Agent',
      tool: 'delete_user',
      action: 'delete',
      args: { user_id: 42 },
      outcome: 'DENY',
      httpStatus: 403,
      matchedRuleId: 'r-delete',
      approver: null,
      payloadHash: null,
      latencyMs: 0.8,
      detail: 'Blocked delete',
    },
    sha256
  );

  assert.equal(e1.prevHash, GENESIS_HASH);
  assert.equal(e2.prevHash, e1.currHash);
  const result = verifyAuditChain(chain, sha256);
  assert.equal(result.valid, true);
  assert.equal(result.checkedCount, 2);
});

test('verifyAuditChain detects tampering inside any historical entry', () => {
  const chain: AuditEntry[] = [];
  appendAuditEntry(
    chain,
    {
      id: 'aud-1',
      timestamp: '2026-12-29T00:00:00.000Z',
      agentId: 'agt-1',
      agentName: 'Support Agent',
      tool: 'refund_order',
      action: 'write',
      args: { order_id: '1042', amount: 500 },
      outcome: 'ALLOW',
      httpStatus: 200,
      matchedRuleId: 'r-low',
      approver: null,
      payloadHash: null,
      latencyMs: 1.0,
      detail: 'Small refund',
    },
    sha256
  );

  // Tamper with stored amount
  chain[0].args = { order_id: '1042', amount: 50000 };
  const result = verifyAuditChain(chain, sha256);
  assert.equal(result.valid, false);
  assert.equal(result.brokenAtSeq, 1);
});

test('auditToCsv safely quotes values and neutralizes CSV formula injection', () => {
  const chain: AuditEntry[] = [];
  appendAuditEntry(
    chain,
    {
      id: 'aud-1',
      timestamp: '2026-12-29T00:00:00.000Z',
      agentId: 'agt-1',
      agentName: 'Agent',
      tool: 'read_ticket',
      action: 'read',
      args: { ticket_id: 999 },
      outcome: 'ALLOW',
      httpStatus: 200,
      matchedRuleId: 'r-read',
      approver: null,
      payloadHash: null,
      latencyMs: 0.9,
      detail: '=CMD("evil")',
    },
    sha256
  );
  const csv = auditToCsv(chain);
  assert.ok(csv.includes('"\'=CMD(""evil"")"'));
});
