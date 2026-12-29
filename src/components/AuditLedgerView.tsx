import { useState } from 'react';
import { Download, Search, ShieldCheck } from 'lucide-react';
import type { AppStateResponse, AuditOutcome, AuditVerificationResult } from '../shared/types';
import { formatTimeShort, OutcomeLabel, truncateHash } from './StatusText';

interface AuditLedgerViewProps {
  state: AppStateResponse;
  onVerifyChain: () => Promise<AuditVerificationResult>;
}

const OUTCOME_FILTERS: Array<{ value: 'ALL' | AuditOutcome; label: string }> = [
  { value: 'ALL', label: 'All Events' },
  { value: 'ALLOW', label: 'Allowed' },
  { value: 'DENY', label: 'Denied' },
  { value: 'PAUSE_HITL', label: 'Paused' },
  { value: 'TAMPER_BLOCKED', label: 'Tamper' },
  { value: 'REPLAY_BLOCKED', label: 'Replay' },
  { value: 'BYPASS_401', label: 'Bypass 401' },
];

export function AuditLedgerView({ state, onVerifyChain }: AuditLedgerViewProps) {
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | AuditOutcome>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [lastVerification, setLastVerification] = useState<AuditVerificationResult>(state.verification);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const result = await onVerifyChain();
      setLastVerification(result);
    } finally {
      setVerifying(false);
    }
  };

  const filtered = state.auditLog.filter((entry) => {
    if (outcomeFilter !== 'ALL' && entry.outcome !== outcomeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      entry.tool.toLowerCase().includes(q) ||
      entry.agentName.toLowerCase().includes(q) ||
      entry.detail.toLowerCase().includes(q) ||
      entry.currHash.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Append-Only SHA-256 Hash Chain · DPDP Rule 6 & SOC 2 Ready
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Audit Ledger
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {verifying ? 'Verifying…' : 'Verify Hash Chain'}
          </button>
          <a
            href="/api/audit/export?format=csv"
            download="agentshield-audit-ledger.csv"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </a>
          <a
            href="/api/audit/export?format=json"
            download="agentshield-audit-ledger.json"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </a>
        </div>
      </div>

      {/* Verification banner */}
      <div
        role="status"
        className={`rounded-lg border px-4 py-3 text-xs flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between ${
          lastVerification.valid
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-red-200 bg-red-50 text-red-900'
        }`}
      >
        <p className="font-semibold">
          {lastVerification.valid ? 'Chain Integrity Verified' : 'Integrity Warning'} · {lastVerification.message}
        </p>
        <p className="font-mono text-[11px] opacity-85 whitespace-nowrap">
          Head: {truncateHash(lastVerification.headHash, 16)}
        </p>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-sm w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search audit ledger"
            placeholder="Search tool, agent, detail, or hash…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {OUTCOME_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setOutcomeFilter(f.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                outcomeFilter === f.value
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <section aria-label="Hash-chained audit entries" className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No audit entries match your current filter.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-4 py-2.5 font-medium">Seq</th>
                <th className="px-3 py-2.5 font-medium">Time</th>
                <th className="px-3 py-2.5 font-medium">Agent</th>
                <th className="px-3 py-2.5 font-medium">Tool</th>
                <th className="px-3 py-2.5 font-medium">Outcome</th>
                <th className="px-3 py-2.5 font-medium text-right">Status</th>
                <th className="px-3 py-2.5 font-medium text-right">Latency</th>
                <th className="px-4 py-2.5 font-medium text-right">Chain Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((entry) => {
                const isExpanded = expandedId === entry.id;
                return (
                  <tr
                    key={entry.id}
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td colSpan={8} className="p-0">
                      <div className="grid grid-cols-[52px_92px_1fr_140px_150px_64px_76px_118px] items-center min-w-[820px]">
                        <div className="px-4 py-3 font-mono text-slate-500 tabular-nums">#{entry.seq}</div>
                        <div className="px-3 py-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {formatTimeShort(entry.timestamp)}
                        </div>
                        <div className="px-3 py-3 text-slate-900 truncate">{entry.agentName}</div>
                        <div className="px-3 py-3 font-mono text-slate-900 truncate">{entry.tool}</div>
                        <div className="px-3 py-3"><OutcomeLabel outcome={entry.outcome} /></div>
                        <div className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums">{entry.httpStatus}</div>
                        <div className="px-3 py-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {entry.latencyMs.toFixed(1)} ms
                        </div>
                        <div className="px-4 py-3 text-right font-mono text-slate-500 whitespace-nowrap">
                          {truncateHash(entry.currHash, 10)}
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3.5 text-xs space-y-2">
                          <p className="text-slate-800">{entry.detail}</p>
                          <div className="grid gap-2 font-mono text-[11px] text-slate-600 sm:grid-cols-2">
                            <div className="break-all">
                              <span className="text-slate-400">prevHash: </span>
                              {entry.prevHash}
                            </div>
                            <div className="break-all">
                              <span className="text-slate-400">currHash: </span>
                              {entry.currHash}
                            </div>
                          </div>
                          <div className="font-mono text-[11px] text-slate-600">
                            <span className="text-slate-400">args: </span>
                            {JSON.stringify(entry.args)}
                            {entry.approver && (
                              <span className="ml-4 text-slate-700">
                                approver: {entry.approver}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
