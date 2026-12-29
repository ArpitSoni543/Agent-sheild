import { useState } from 'react';
import { ArrowRight, Play, ShieldCheck, Zap } from 'lucide-react';
import {
  AGENT_DEMO_SCENARIOS,
  type AgentDemoRunResult,
} from '../shared/billing';
import type { AppStateResponse } from '../shared/types';
import { OutcomeLabel } from './StatusText';

interface AgentDemoViewProps {
  state: AppStateResponse;
  onDemoComplete: (nextState: AppStateResponse) => void;
  onNavigate: (tab: string) => void;
}

export function AgentDemoView({
  state,
  onDemoComplete,
  onNavigate,
}: AgentDemoViewProps) {
  const [selectedId, setSelectedId] = useState(AGENT_DEMO_SCENARIOS[0].id);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AgentDemoRunResult | null>(null);
  const [visibleSteps, setVisibleSteps] = useState<number>(0);

  const selectedScenario =
    AGENT_DEMO_SCENARIOS.find((s) => s.id === selectedId) ?? AGENT_DEMO_SCENARIOS[0];

  const handleRunDemo = async (scenarioId = selectedId) => {
    setRunning(true);
    setVisibleSteps(0);
    setResult(null);
    try {
      const res = await fetch('/api/agent/run-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioId }),
      });
      if (!res.ok) return;
      const data = await res.json();
      const demoRes = data.result as AgentDemoRunResult;
      if (data.state) onDemoComplete(data.state as AppStateResponse);
      setResult(demoRes);

      // Smooth progressive reveal so live demos clearly show each step
      demoRes.steps.forEach((_, idx) => {
        window.setTimeout(() => {
          setVisibleSteps(idx + 1);
        }, (idx + 1) * 320);
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            End-to-End Autonomous Workflow · Live Firewall Interception & Efficiency Proof
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Interactive Agent Demo
          </h1>
        </div>
        <button
          type="button"
          onClick={() => handleRunDemo()}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {running ? 'Running Agent…' : 'Run Live Agent Demo'}
        </button>
      </div>

      {/* Scenario Cards */}
      <section aria-label="Choose a live agent demo scenario" className="grid gap-4 md:grid-cols-3">
        {AGENT_DEMO_SCENARIOS.map((sc) => {
          const active = sc.id === selectedId;
          const agent = state.agents.find((a) => a.id === sc.agentId);
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setSelectedId(sc.id);
                setResult(null);
                setVisibleSteps(0);
              }}
              className={`text-left rounded-lg border p-5 transition-colors flex flex-col justify-between ${
                active
                  ? 'border-blue-700 bg-blue-50/40 ring-1 ring-blue-700'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-blue-700">{sc.badge}</span>
                  <span className="font-mono text-slate-500">{sc.steps.length} steps</span>
                </div>
                <h2 className="mt-2 text-sm font-semibold text-slate-900">{sc.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{sc.summary}</p>
              </div>
              <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-mono text-slate-500">
                Agent: {agent?.name ?? sc.agentId} ({agent?.status ?? 'active'})
              </p>
            </button>
          );
        })}
      </section>

      {/* Active Prompt Banner */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">User Task Prompt</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">&ldquo;{selectedScenario.userPrompt}&rdquo;</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('gateway')}
          className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
        >
          Edit Active Policies →
        </button>
      </section>

      {/* Live Execution Trace & Efficiency Metrics */}
      {result ? (
        <div data-testid="agent-demo-result" className="grid gap-6 lg:grid-cols-3 items-start">
          {/* Step-by-step Trace */}
          <section className="lg:col-span-2 rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
            <div className="px-5 py-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Agent Execution Trace · {result.agentName}
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {visibleSteps}/{result.steps.length} steps
              </span>
            </div>

            {result.steps.slice(0, Math.max(visibleSteps, result.steps.length)).map((step) => {
              const revealed = step.stepNumber <= visibleSteps;
              return (
                <div
                  key={step.stepNumber}
                  className={`p-5 space-y-2 transition-opacity duration-200 ${
                    revealed ? 'opacity-100' : 'opacity-30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-slate-500">Step {step.stepNumber}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-slate-900">{step.tool}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <OutcomeLabel
                        outcome={
                          step.outcome as Parameters<typeof OutcomeLabel>[0]['outcome']
                        }
                      />
                    </div>
                    <span className="font-mono text-slate-500 tabular-nums">
                      HTTP {step.httpStatus} · {step.latencyMs.toFixed(2)} ms
                    </span>
                  </div>
                  <p className="text-xs italic text-slate-600">{step.thought}</p>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                    <p className="font-mono text-[11px] text-slate-700 break-all">
                      args: {JSON.stringify(step.args)}
                    </p>
                    <p className="text-slate-800">{step.message}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <span>Rule: {step.matchedRuleName} · Vault injected: {step.credentialInjected ? 'Yes' : 'No'}</span>
                      {step.approvalId && (
                        <button
                          type="button"
                          onClick={() => onNavigate('approvals')}
                          className="font-semibold text-blue-700 hover:underline whitespace-nowrap"
                        >
                          Open {step.approvalId} →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Efficiency Summary Rail */}
          <aside className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">Efficiency Summary</h2>
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-slate-100 py-4">
              <div>
                <p className="text-xs text-slate-500">Total Firewall Time</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {result.efficiency.totalLatencyMs.toFixed(2)} ms
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Manual Time Saved</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {Math.round(result.efficiency.estimatedManualSeconds / 60)} min
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Auto-Completed</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {result.efficiency.autonomousCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Blocked / Paused</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {result.efficiency.blockedCount + result.efficiency.pausedCount}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <p>
                <span className="font-semibold text-slate-900">Guardrail Cost Avoided:</span>{' '}
                <span className="font-mono text-slate-900">
                  ₹{result.efficiency.llmGuardrailCostSavedInr.toFixed(2)}
                </span>{' '}
                per run by evaluating policies in deterministic code instead of a second LLM.
              </p>
              <p>
                Every step above was recorded live into your SHA-256 hash-chained audit ledger.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verify Hash Chain in Audit Ledger
              </button>
              <button
                type="button"
                onClick={() => onNavigate('plans')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                View Plans (From ₹5,000/mo)
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>
      ) : (
        <section className="rounded-lg border border-slate-200 bg-white p-10 text-center space-y-2">
          <Play className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">Ready to run live demo</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &ldquo;Run Live Agent Demo&rdquo; above to watch the agent execute each tool call through the server-side AgentShield gateway with real latency metrics and audit hashing.
          </p>
        </section>
      )}
    </div>
  );
}
