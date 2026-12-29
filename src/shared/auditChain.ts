import { canonicalizeJson } from './canonical';
import type { AuditEntry, AuditOutcome, AuditVerificationResult } from './types';

export const GENESIS_HASH = '0'.repeat(64);

export type HashFn = (input: string) => string;

export interface AppendAuditInput {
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
}

export function computeEntryHash(
  entry: Omit<AuditEntry, 'currHash'>,
  hashFn: HashFn
): string {
  const canonical = canonicalizeJson({
    seq: entry.seq,
    id: entry.id,
    timestamp: entry.timestamp,
    agentId: entry.agentId,
    agentName: entry.agentName,
    tool: entry.tool,
    action: entry.action,
    args: entry.args,
    outcome: entry.outcome,
    httpStatus: entry.httpStatus,
    matchedRuleId: entry.matchedRuleId,
    approver: entry.approver,
    payloadHash: entry.payloadHash,
    latencyMs: entry.latencyMs,
    detail: entry.detail,
    prevHash: entry.prevHash,
  });
  return hashFn(canonical);
}

export function appendAuditEntry(
  chain: AuditEntry[],
  input: AppendAuditInput,
  hashFn: HashFn
): AuditEntry {
  const prevHash = chain.length > 0 ? chain[chain.length - 1].currHash : GENESIS_HASH;
  const seq = chain.length + 1;
  const partial: Omit<AuditEntry, 'currHash'> = {
    seq,
    ...input,
    prevHash,
  };
  const currHash = computeEntryHash(partial, hashFn);
  const entry: AuditEntry = { ...partial, currHash };
  chain.push(entry);
  return entry;
}

export function verifyAuditChain(
  chain: AuditEntry[],
  hashFn: HashFn
): AuditVerificationResult {
  let expectedPrev = GENESIS_HASH;

  for (let i = 0; i < chain.length; i++) {
    const entry = chain[i];
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenAtSeq: entry.seq,
        message: `Chain linkage broken at entry #${entry.seq}: prevHash does not match prior entry digest.`,
        headHash: chain.length > 0 ? chain[chain.length - 1].currHash : GENESIS_HASH,
        verifiedAt: new Date().toISOString(),
      };
    }

    const { currHash, ...rest } = entry;
    const recomputed = computeEntryHash(rest, hashFn);
    if (recomputed !== currHash) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenAtSeq: entry.seq,
        message: `Digest mismatch at entry #${entry.seq}: entry content appears modified after append.`,
        headHash: chain.length > 0 ? chain[chain.length - 1].currHash : GENESIS_HASH,
        verifiedAt: new Date().toISOString(),
      };
    }

    expectedPrev = currHash;
  }

  return {
    valid: true,
    checkedCount: chain.length,
    brokenAtSeq: null,
    message:
      chain.length === 0
        ? 'Audit chain initialized at genesis hash (0 entries).'
        : `Verified ${chain.length} sequential hash-chained entries with zero breaks.`,
    headHash: chain.length > 0 ? chain[chain.length - 1].currHash : GENESIS_HASH,
    verifiedAt: new Date().toISOString(),
  };
}

export function csvEscape(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function auditToCsv(entries: AuditEntry[]): string {
  const headers = [
    'Seq',
    'Timestamp',
    'Agent ID',
    'Agent Name',
    'Tool',
    'Action',
    'Arguments JSON',
    'Outcome',
    'HTTP Status',
    'Matched Rule',
    'Approver',
    'Payload Hash',
    'Latency (ms)',
    'Detail',
    'Prev Hash',
    'Curr Hash',
  ];

  const rows = entries.map((e) =>
    [
      e.seq,
      e.timestamp,
      e.agentId,
      e.agentName,
      e.tool,
      e.action,
      JSON.stringify(e.args),
      e.outcome,
      e.httpStatus,
      e.matchedRuleId ?? '',
      e.approver ?? '',
      e.payloadHash ?? '',
      e.latencyMs.toFixed(2),
      e.detail,
      e.prevHash,
      e.currHash,
    ]
      .map(csvEscape)
      .join(',')
  );

  return [headers.map(csvEscape).join(','), ...rows].join('\n');
}
