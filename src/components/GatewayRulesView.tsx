import { useState, type FormEvent } from 'react';
import { Plus, Power, Trash2, Zap } from 'lucide-react';
import { formatCondition } from '../shared/policyEngine';
import type {
  AppStateResponse,
  GatewayExecuteResponse,
  PolicyEffect,
  PolicyOperator,
} from '../shared/types';
import { EffectLabel, OutcomeLabel } from './StatusText';

interface GatewayRulesViewProps {
  state: AppStateResponse;
  onExecuteCall: (payload: {
    agentId: string;
    tool: string;
    action: 'read' | 'write' | 'delete';
    args: Record<string, unknown>;
    promptContext?: string;
  }) => Promise<GatewayExecuteResponse>;
  onCreatePolicy: (payload: {
    name: string;
    description: string;
    priority: number;
    agentId: string;
    tool: string;
    action: string;
    effect: PolicyEffect;
    reason: string;
    conditions: Array<{ field: string; operator: PolicyOperator; value: string | number | boolean }>;
  }) => Promise<void>;
  onTogglePolicy: (id: string, enabled: boolean) => Promise<void>;
  onDeletePolicy: (id: string) => Promise<void>;
  onCreateAgent: (payload: {
    name: string;
    role: string;
    environment: 'production' | 'staging' | 'sandbox';
    owner: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onToggleAgent: (agentId: string) => Promise<void>;
  onToggleFailClosed: (enabled: boolean) => Promise<void>;
  onNavigate?: (tab: string) => void;
}

export function GatewayRulesView({
  state,
  onExecuteCall,
  onCreatePolicy,
  onTogglePolicy,
  onDeletePolicy,
  onCreateAgent,
  onToggleAgent,
  onToggleFailClosed,
  onNavigate,
}: GatewayRulesViewProps) {
  // Custom Gateway Tester state
  const [testAgentId, setTestAgentId] = useState(state.agents[0]?.id ?? 'agt-support-01');
  const [testTool, setTestTool] = useState('refund_order');
  const [testAction, setTestAction] = useState<'read' | 'write' | 'delete'>('write');
  const [testArgsJson, setTestArgsJson] = useState('{\n  "order_id": "1042",\n  "amount": 450\n}');
  const [testError, setTestError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<GatewayExecuteResponse | null>(null);
  const [testing, setTesting] = useState(false);

  // Add Policy form state
  const [showPolicyForm, setShowPolicyForm] = useState(false);
  const [polName, setPolName] = useState('');
  const [polTool, setPolTool] = useState('refund_order');
  const [polAction, setPolAction] = useState('write');
  const [polEffect, setPolEffect] = useState<PolicyEffect>('REQUIRE_APPROVAL');
  const [polPriority, setPolPriority] = useState(15);
  const [polField, setPolField] = useState('amount');
  const [polOperator, setPolOperator] = useState<PolicyOperator>('gt');
  const [polValue, setPolValue] = useState('1000');
  const [polReason, setPolReason] = useState('');

  // Add Agent form state
  const [showAgentForm, setShowAgentForm] = useState(false);
  const [agtName, setAgtName] = useState('');
  const [agtRole, setAgtRole] = useState('');
  const [agtEnv, setAgtEnv] = useState<'production' | 'staging' | 'sandbox'>('staging');
  const [agtOwner, setAgtOwner] = useState('');
  const [agtError, setAgtError] = useState<string | null>(null);
  const [quickTests, setQuickTests] = useState<
    Record<string, { busy?: boolean; outcome?: string; httpStatus?: number; latencyMs?: number }>
  >({});

  const handleTestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTestError(null);
    let parsedArgs: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(testArgsJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setTestError('Arguments must be a JSON object.');
        return;
      }
      parsedArgs = parsed as Record<string, unknown>;
    } catch {
      setTestError('Invalid JSON syntax in tool arguments.');
      return;
    }

    setTesting(true);
    try {
      const res = await onExecuteCall({
        agentId: testAgentId,
        tool: testTool.trim(),
        action: testAction,
        args: parsedArgs,
      });
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  const handlePolicySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!polName.trim()) return;
    const numericVal = Number(polValue);
    const condValue = polValue.trim() !== '' && Number.isFinite(numericVal) ? numericVal : polValue.trim();
    await onCreatePolicy({
      name: polName.trim(),
      description: `Custom deterministic rule for ${polTool}`,
      priority: Number(polPriority) || 25,
      agentId: '*',
      tool: polTool.trim() || '*',
      action: polAction,
      effect: polEffect,
      reason: polReason.trim() || `Enforced by ${polName.trim()}`,
      conditions: polField.trim() && polValue.trim() !== ''
        ? [{ field: polField.trim(), operator: polOperator, value: condValue }]
        : [],
    });
    setPolName('');
    setPolReason('');
    setShowPolicyForm(false);
  };

  const handleAgentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agtName.trim()) return;
    setAgtError(null);
    const result = await onCreateAgent({
      name: agtName.trim(),
      role: agtRole.trim() || 'Autonomous Worker',
      environment: agtEnv,
      owner: agtOwner.trim() || 'Platform Engineering',
    });
    if (!result.ok) {
      setAgtError(result.error ?? 'Could not register agent.');
      return;
    }
    setAgtName('');
    setAgtRole('');
    setAgtOwner('');
    setShowAgentForm(false);
  };

  const handleQuickTest = async (agentId: string) => {
    setQuickTests((prev) => ({ ...prev, [agentId]: { busy: true } }));
    try {
      const res = await onExecuteCall({
        agentId,
        tool: 'read_order',
        action: 'read',
        args: { order_id: '1042' },
        promptContext: 'Quick health test from Agent Token Registry.',
      });
      setQuickTests((prev) => ({
        ...prev,
        [agentId]: {
          busy: false,
          outcome: res.decision,
          httpStatus: res.httpStatus,
          latencyMs: res.latencyMs,
        },
      }));
    } catch {
      setQuickTests((prev) => ({
        ...prev,
        [agentId]: { busy: false, outcome: 'ERROR' },
      }));
    }
  };

  const maxAgents = state.maxAgentsAllowed;
  const atAgentCap = maxAgents !== null && state.agents.length >= maxAgents;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Zero LLM in Hot Path · Deterministic Parameter Evaluation
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Gateway, Policies & Agent Registry
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onToggleFailClosed(!state.failClosedSimulated)}
          className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            state.failClosedSimulated
              ? 'border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {state.failClosedSimulated
            ? 'Fail-Closed Outage: ON (Writes → 503)'
            : 'Simulate Audit Store Outage'}
        </button>
      </div>

      {/* Deterministic Policy Engine */}
      <section aria-labelledby="policies-heading" className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="policies-heading" className="text-sm font-semibold text-slate-900">
              Deterministic Policy Rules
            </h2>
            <p className="text-xs text-slate-500">
              Evaluated strictly in priority order. Unmatched writes and deletes default to Deny.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPolicyForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showPolicyForm ? 'Close Form' : 'Add Rule'}
          </button>
        </div>

        {showPolicyForm && (
          <form onSubmit={handlePolicySubmit} className="grid gap-4 p-5 border-b border-slate-200 bg-slate-50 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-slate-700">
              Rule Name
              <input
                type="text"
                required
                value={polName}
                onChange={(e) => setPolName(e.target.value)}
                placeholder="Cap Refunds at ₹2,000"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Tool Name
              <input
                type="text"
                value={polTool}
                onChange={(e) => setPolTool(e.target.value)}
                placeholder="refund_order or *"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Action
              <select
                value={polAction}
                onChange={(e) => setPolAction(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="*">Any (*)</option>
                <option value="read">read</option>
                <option value="write">write</option>
                <option value="delete">delete</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Effect
              <select
                value={polEffect}
                onChange={(e) => setPolEffect(e.target.value as PolicyEffect)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="ALLOW">ALLOW</option>
                <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
                <option value="DENY">DENY</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Condition Field (optional)
              <input
                type="text"
                value={polField}
                onChange={(e) => setPolField(e.target.value)}
                placeholder="amount"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Operator
              <select
                value={polOperator}
                onChange={(e) => setPolOperator(e.target.value as PolicyOperator)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="lte">≤ (lte)</option>
                <option value="gt">&gt; (gt)</option>
                <option value="gte">≥ (gte)</option>
                <option value="lt">&lt; (lt)</option>
                <option value="eq">= (eq)</option>
                <option value="contains">contains</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Value
              <input
                type="text"
                value={polValue}
                onChange={(e) => setPolValue(e.target.value)}
                placeholder="1000"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Priority (lower runs first)
              <input
                type="number"
                value={polPriority}
                onChange={(e) => setPolPriority(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2 lg:col-span-3">
              Enforcement Reason
              <input
                type="text"
                value={polReason}
                onChange={(e) => setPolReason(e.target.value)}
                placeholder="Explained in gateway responses and hash-chained audit logs."
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                Save Rule
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="px-5 py-2.5 font-medium">Priority</th>
                <th className="px-3 py-2.5 font-medium">Rule</th>
                <th className="px-3 py-2.5 font-medium">Match</th>
                <th className="px-3 py-2.5 font-medium">Condition</th>
                <th className="px-3 py-2.5 font-medium">Effect</th>
                <th className="px-5 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.policies.map((rule) => (
                <tr key={rule.id} className={rule.enabled ? 'hover:bg-slate-50' : 'opacity-55 hover:bg-slate-50'}>
                  <td className="px-5 py-3 font-mono text-slate-600 tabular-nums">{rule.priority}</td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-900">{rule.name}</p>
                    <p className="text-slate-500">{rule.reason}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-700 whitespace-nowrap">
                    {rule.tool} / {rule.action}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-700 whitespace-nowrap">
                    {rule.conditions.length > 0 ? rule.conditions.map(formatCondition).join(' & ') : 'Any args'}
                  </td>
                  <td className="px-3 py-3">
                    <EffectLabel effect={rule.effect} />
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onTogglePolicy(rule.id, !rule.enabled)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {rule.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePolicy(rule.id)}
                        aria-label={`Delete rule ${rule.name}`}
                        className="rounded border border-slate-200 p-1 text-slate-500 hover:border-red-200 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Split: Custom Tool Call Tester + Agent Registry */}
      <div className="grid gap-6 lg:grid-cols-2 items-stretch">
        <section aria-labelledby="tester-heading" className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 id="tester-heading" className="text-sm font-semibold text-slate-900">
            Live Tool Call Tester
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Send any tool payload through the server-side Policy Enforcement Point.
          </p>
          <form onSubmit={handleTestSubmit} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-700">
                Agent
                <select
                  value={testAgentId}
                  onChange={(e) => setTestAgentId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {state.agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.status})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Action Type
                <select
                  value={testAction}
                  onChange={(e) => setTestAction(e.target.value as 'read' | 'write' | 'delete')}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  <option value="read">read</option>
                  <option value="write">write</option>
                  <option value="delete">delete</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-medium text-slate-700">
              Tool Name
              <input
                type="text"
                value={testTool}
                onChange={(e) => setTestTool(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Arguments (JSON)
              <textarea
                rows={4}
                value={testArgsJson}
                onChange={(e) => setTestArgsJson(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </label>
            {testError && <p className="text-xs font-medium text-red-700">{testError}</p>}
            <button
              type="submit"
              disabled={testing}
              className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {testing ? 'Evaluating…' : 'Send Through Gateway'}
            </button>
          </form>

          {testResult && (
            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <OutcomeLabel outcome={testResult.decision} />
                <span className="font-mono text-slate-600 tabular-nums">
                  HTTP {testResult.httpStatus} · {testResult.latencyMs.toFixed(2)} ms
                </span>
              </div>
              <p className="text-slate-700">{testResult.message}</p>
            </div>
          )}
        </section>

        <section aria-labelledby="registry-heading" className="rounded-lg border border-slate-200 bg-white flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
            <div>
              <h2 id="registry-heading" className="text-sm font-semibold text-slate-900">
                Agent Token Registry
              </h2>
              <p className="text-xs text-slate-500">Agents hold opaque gateway tokens only—zero downstream secrets.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAgtError(null);
                setShowAgentForm((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Register
            </button>
          </div>

          <div
            data-testid="agent-entitlement-bar"
            className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/70 text-xs"
          >
            <div className="text-slate-600">
              <span>Plan Capacity: </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {state.agents.length} / {maxAgents ?? 'Unlimited'}
              </span>
              <span className="text-slate-500">
                {' '}agents ({state.activeSubscription?.planName ?? 'Preview Starter cap'})
              </span>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('plans')}
                className="font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                {atAgentCap ? 'Upgrade to Add More' : 'View Plans'}
              </button>
            )}
          </div>

          {showAgentForm && (
            <form onSubmit={handleAgentSubmit} className="grid gap-3 p-4 border-b border-slate-200 bg-slate-50 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Agent name"
                value={agtName}
                onChange={(e) => setAgtName(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Role / scope"
                value={agtRole}
                onChange={(e) => setAgtRole(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <select
                value={agtEnv}
                onChange={(e) => setAgtEnv(e.target.value as 'production' | 'staging' | 'sandbox')}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="production">production</option>
                <option value="staging">staging</option>
                <option value="sandbox">sandbox</option>
              </select>
              <input
                type="text"
                placeholder="Owning team"
                value={agtOwner}
                onChange={(e) => setAgtOwner(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              {agtError && (
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  <span>{agtError}</span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('plans')}
                      className="font-semibold text-red-900 underline whitespace-nowrap"
                    >
                      Upgrade Plan
                    </button>
                  )}
                </div>
              )}
              <button
                type="submit"
                className="sm:col-span-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Issue Scoped Agent Token
              </button>
            </form>
          )}

          <div className="divide-y divide-slate-100 flex-1">
            {state.agents.map((agent) => {
              const disabled = agent.status === 'disabled';
              const qt = quickTests[agent.id];
              return (
                <div key={agent.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{agent.name}</p>
                    <p className="text-xs text-slate-500">
                      {agent.role} · {agent.environment} ·{' '}
                      <span className="font-mono">{agent.tokenPrefix}…</span>
                    </p>
                    {qt && !qt.busy && qt.outcome && (
                      <p
                        data-testid={`quick-test-${agent.id}`}
                        className={`mt-1 font-mono text-[11px] tabular-nums ${
                          qt.httpStatus === 200 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        Quick Test: {qt.outcome} {qt.httpStatus ? `(${qt.httpStatus})` : ''}
                        {typeof qt.latencyMs === 'number' ? ` · ${qt.latencyMs.toFixed(2)} ms` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(qt?.busy)}
                      onClick={() => handleQuickTest(agent.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      {qt?.busy ? 'Testing…' : 'Quick Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleAgent(agent.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        disabled
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-red-200 bg-white text-red-700 hover:bg-red-50'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      {disabled ? 'Restore' : 'Disable'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
