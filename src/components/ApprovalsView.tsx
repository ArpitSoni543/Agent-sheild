import { useState } from 'react';
import { CheckCircle2, Lock, RotateCw, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import type { AppStateResponse, ApprovalRecord, ThreatAdvisory } from '../shared/types';
import { formatTimeShort } from './StatusText';

interface ApprovalsViewProps {
  state: AppStateResponse;
  onResolveApproval: (id: string, decision: 'approve' | 'reject') => Promise<{ httpStatus: number; message: string }>;
  onTamperTest: (id: string, amount?: number) => Promise<{ httpStatus: number; expectedHash: string; tamperedHash: string; message: string }>;
  onReplayTest: (id: string) => Promise<{ httpStatus: number; message: string }>;
}

export function ApprovalsView({
  state,
  onResolveApproval,
  onTamperTest,
  onReplayTest,
}: ApprovalsViewProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [feedbackById, setFeedbackById] = useState<
    Record<string, { tone: 'success' | 'error' | 'warn'; title: string; detail: string; extra?: string }>
  >({});
  const [advisoryById, setAdvisoryById] = useState<Record<string, ThreatAdvisory>>({});
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [advisoryErrorById, setAdvisoryErrorById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleApprovals = state.approvals.filter((a) => {
    if (filter === 'pending') return a.status === 'pending';
    if (filter === 'resolved') return a.status !== 'pending';
    return true;
  });

  const handleResolve = async (a: ApprovalRecord, decision: 'approve' | 'reject') => {
    setBusyId(a.id);
    try {
      const res = await onResolveApproval(a.id, decision);
      setFeedbackById((prev) => ({
        ...prev,
        [a.id]: {
          tone: res.httpStatus >= 400 ? 'error' : 'success',
          title: `HTTP ${res.httpStatus} · ${decision === 'approve' ? 'Approval Execution' : 'Approval Rejected'}`,
          detail: res.message,
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  const handleTamper = async (a: ApprovalRecord) => {
    setBusyId(a.id);
    try {
      const res = await onTamperTest(a.id, 50000);
      setFeedbackById((prev) => ({
        ...prev,
        [a.id]: {
          tone: 'error',
          title: 'TOCTOU Tamper Test · HTTP 403 Hash Mismatch',
          detail: res.message,
          extra: `Expected: ${res.expectedHash.slice(0, 24)}…  |  Tampered: ${res.tamperedHash.slice(0, 24)}…`,
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  const handleReplay = async (a: ApprovalRecord) => {
    setBusyId(a.id);
    try {
      const res = await onReplayTest(a.id);
      setFeedbackById((prev) => ({
        ...prev,
        [a.id]: {
          tone: 'warn',
          title: `Replay Test · HTTP ${res.httpStatus}`,
          detail: res.message,
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvisory = async (a: ApprovalRecord) => {
    setAnalyzingId(a.id);
    setAdvisoryErrorById((prev) => {
      const next = { ...prev };
      delete next[a.id];
      return next;
    });
    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentName: a.agentName,
          tool: a.tool,
          action: a.action,
          args: a.args,
          promptContext: a.promptContext ?? a.reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdvisoryErrorById((prev) => ({
          ...prev,
          [a.id]: data.error || `Advisor returned HTTP ${res.status}.`,
        }));
        return;
      }
      setAdvisoryById((prev) => ({ ...prev, [a.id]: data as ThreatAdvisory }));
    } catch (err) {
      setAdvisoryErrorById((prev) => ({
        ...prev,
        [a.id]: err instanceof Error ? err.message : 'Unable to reach advisor service.',
      }));
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            RFC 8785 Canonical JSON + SHA-256 Digest + Single-Use Nonce
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Bound Human Approvals
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 shrink-0">
          {(['all', 'pending', 'resolved'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visibleApprovals.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <Lock className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-slate-900">No approvals in this filter</h2>
          <p className="mt-1 text-xs text-slate-500">
            Trigger a refund over ₹500 from Overview (Proof 04) or the Gateway Tester to create a SHA-256 bound approval request.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleApprovals.map((a) => {
            const feedback = feedbackById[a.id];
            const advisory = advisoryById[a.id];
            const advErr = advisoryErrorById[a.id];
            const isPending = a.status === 'pending';

            return (
              <article
                key={a.id}
                className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-900">{a.id}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`font-semibold ${
                          a.status === 'pending'
                            ? 'text-amber-700'
                            : a.status === 'approved'
                              ? 'text-emerald-700'
                              : 'text-red-700'
                        }`}
                      >
                        {a.status === 'pending'
                          ? 'Awaiting Sign-Off'
                          : a.status === 'approved'
                            ? 'Approved & Executed'
                            : a.status === 'rejected'
                              ? 'Rejected'
                              : 'Expired'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">
                        {a.agentName} · Created {formatTimeShort(a.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                      <span className="font-mono">{a.tool}</span>
                      {typeof a.args.amount === 'number' && (
                        <span className="ml-2 text-slate-700 tabular-nums">
                          ₹{a.args.amount.toLocaleString('en-IN')}
                        </span>
                      )}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">{a.promptContext ?? a.reason}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleResolve(a, 'approve')}
                          disabled={busyId === a.id}
                          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve & Execute
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolve(a, 'reject')}
                          disabled={busyId === a.id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTamper(a)}
                      disabled={busyId === a.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 whitespace-nowrap"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Tamper → ₹50,000
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReplay(a)}
                      disabled={busyId === a.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-60 whitespace-nowrap"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Replay Nonce
                    </button>
                  </div>
                </div>

                {/* Cryptographic Binding Details */}
                <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs lg:grid-cols-3">
                  <div className="lg:col-span-2">
                    <p className="font-medium text-slate-500">RFC 8785 Canonical Bound Payload</p>
                    <pre className="mt-1 whitespace-pre-wrap break-all rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                      {a.canonicalJson}
                    </pre>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="font-medium text-slate-500">SHA-256 Digest</p>
                      <p className="mt-0.5 break-all font-mono text-[11px] text-slate-900">
                        {a.payloadHash}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <p className="text-slate-500">Single-Use Nonce</p>
                        <p className="font-mono text-slate-800">
                          {a.nonce.slice(0, 10)} · {a.nonceUsed ? 'Consumed' : 'Unused'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Expires</p>
                        <p className="font-mono text-slate-800 tabular-nums">
                          {formatTimeShort(a.expiresAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feedback from Resolve / Tamper / Replay */}
                {feedback && (
                  <div
                    role="status"
                    className={`rounded-md border px-4 py-3 text-xs ${
                      feedback.tone === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : feedback.tone === 'warn'
                          ? 'border-amber-200 bg-amber-50 text-amber-900'
                          : 'border-red-200 bg-red-50 text-red-900'
                    }`}
                  >
                    <p className="font-semibold">{feedback.title}</p>
                    <p className="mt-0.5">{feedback.detail}</p>
                    {feedback.extra && <p className="mt-1 font-mono text-[11px] opacity-90">{feedback.extra}</p>}
                  </div>
                )}

                {/* Advisory-Only Gemini Threat Analyzer */}
                <div className="border-t border-slate-100 pt-3 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">
                      Threat Advisor (strictly advisory · cannot override deterministic rules)
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAdvisory(a)}
                      disabled={analyzingId === a.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {analyzingId === a.id ? 'Analyzing…' : 'Request Advisory Note'}
                    </button>
                  </div>

                  {advErr && (
                    <p className="text-xs text-amber-800">{advErr}</p>
                  )}

                  {advisory && (
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold ${
                            advisory.riskLevel === 'Critical' || advisory.riskLevel === 'High'
                              ? 'text-red-700'
                              : advisory.riskLevel === 'Medium'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          Risk Level: {advisory.riskLevel}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-500">{advisory.nonBlockingNotice}</span>
                      </div>
                      <p className="text-slate-800 leading-relaxed">{advisory.summary}</p>
                      {advisory.injectionSignals.length > 0 && (
                        <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                          {advisory.injectionSignals.map((sig, i) => (
                            <li key={i}>{sig}</li>
                          ))}
                        </ul>
                      )}
                      <p className="text-slate-700">
                        <span className="font-semibold">Recommendation: </span>
                        {advisory.recommendedAction}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
