import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildCanonicalBinding, canonicalizeJson } from './canonical';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

test('canonicalizeJson sorts object keys deterministically regardless of insertion order', () => {
  const a = { z: 1, a: { d: 2, b: 3 }, m: 'hello' };
  const b = { m: 'hello', a: { b: 3, d: 2 }, z: 1 };
  assert.equal(canonicalizeJson(a), canonicalizeJson(b));
  assert.equal(canonicalizeJson(a), '{"a":{"b":3,"d":2},"m":"hello","z":1}');
});

test('canonicalizeJson normalizes -0 and rejects NaN / Infinity', () => {
  assert.equal(canonicalizeJson(-0), '0');
  assert.throws(() => canonicalizeJson(Number.NaN));
  assert.throws(() => canonicalizeJson(Number.POSITIVE_INFINITY));
});

test('bound payload SHA-256 hash detects parameter tampering (500 -> 50000)', () => {
  const base = buildCanonicalBinding({
    agentId: 'agt-support-01',
    tool: 'refund_order',
    action: 'write',
    args: { order_id: '1042', amount: 500 },
    nonce: 'nonce-abc',
    expiresAt: '2026-12-29T10:00:00.000Z',
  });
  const reordered = buildCanonicalBinding({
    agentId: 'agt-support-01',
    tool: 'refund_order',
    action: 'write',
    args: { amount: 500, order_id: '1042' },
    nonce: 'nonce-abc',
    expiresAt: '2026-12-29T10:00:00.000Z',
  });
  const tampered = buildCanonicalBinding({
    agentId: 'agt-support-01',
    tool: 'refund_order',
    action: 'write',
    args: { order_id: '1042', amount: 50000 },
    nonce: 'nonce-abc',
    expiresAt: '2026-12-29T10:00:00.000Z',
  });

  assert.equal(sha256(base), sha256(reordered));
  assert.notEqual(sha256(base), sha256(tampered));
});
