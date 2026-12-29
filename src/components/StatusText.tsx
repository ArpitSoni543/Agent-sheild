import type { AuditOutcome, PolicyEffect } from '../shared/types';

export function OutcomeLabel({ outcome }: { outcome: AuditOutcome }) {
  const styles: Record<AuditOutcome, { text: string; label: string }> = {
    ALLOW: { text: 'text-emerald-700', label: 'Allowed' },
    APPROVED_EXEC: { text: 'text-emerald-700', label: 'Approved & Executed' },
    PAUSE_HITL: { text: 'text-amber-700', label: 'Paused · HITL' },
    DENY: { text: 'text-red-700', label: 'Denied (403)' },
    REJECTED_HITL: { text: 'text-red-700', label: 'Rejected' },
    TAMPER_BLOCKED: { text: 'text-red-700', label: 'Tamper Blocked (403)' },
    REPLAY_BLOCKED: { text: 'text-red-700', label: 'Replay Blocked (409)' },
    BYPASS_401: { text: 'text-red-700', label: 'Bypass Rejected (401)' },
    KILL_SWITCH: { text: 'text-red-700', label: 'Kill Switch Active' },
    FAIL_CLOSED_503: { text: 'text-amber-700', label: 'Fail-Closed (503)' },
    EXPIRED_HITL: { text: 'text-slate-600', label: 'Expired' },
  };
  const cfg = styles[outcome] ?? { text: 'text-slate-700', label: outcome };
  return <span className={`text-xs font-semibold whitespace-nowrap ${cfg.text}`}>{cfg.label}</span>;
}

export function EffectLabel({ effect }: { effect: PolicyEffect }) {
  if (effect === 'ALLOW') {
    return <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">Allow</span>;
  }
  if (effect === 'REQUIRE_APPROVAL') {
    return <span className="text-xs font-semibold text-amber-700 whitespace-nowrap">Pause (HITL)</span>;
  }
  return <span className="text-xs font-semibold text-red-700 whitespace-nowrap">Deny</span>;
}

export function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function truncateHash(hash: string | null, len = 12): string {
  if (!hash) return '—';
  return `${hash.slice(0, len)}…`;
}
