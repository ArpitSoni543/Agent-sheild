/**
 * Deterministic RFC 8785 (JCS-compatible) JSON canonicalizer.
 * Sorts object keys lexicographically by UTF-16 code units, removes all
 * insignificant whitespace, normalizes -0 to 0, and rejects non-finite numbers.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`RFC 8785 canonicalization forbids non-finite number: ${value}`);
    }
    if (Object.is(value, -0)) {
      return '0';
    }
    return JSON.stringify(value);
  }

  if (typeof value === 'string') {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => (item === undefined ? 'null' : canonicalizeJson(item)));
    return `[${items.join(',')}]`;
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((k) => record[k] !== undefined && typeof record[k] !== 'function')
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

    const entries = keys.map((k) => `${JSON.stringify(k)}:${canonicalizeJson(record[k])}`);
    return `{${entries.join(',')}}`;
  }

  throw new Error(`Unsupported value type in canonicalizeJson: ${typeof value}`);
}

export interface BoundPayloadInput {
  agentId: string;
  tool: string;
  action: 'read' | 'write' | 'delete';
  args: Record<string, unknown>;
  nonce: string;
  expiresAt: string;
}

export function buildCanonicalBinding(input: BoundPayloadInput): string {
  return canonicalizeJson({
    agent_id: input.agentId,
    tool: input.tool,
    action: input.action,
    args: input.args,
    nonce: input.nonce,
    expires_at: input.expiresAt,
  });
}
