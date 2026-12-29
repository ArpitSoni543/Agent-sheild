import { useState } from 'react';
import { Play, ShieldCheck } from 'lucide-react';
import { TWIN_SCENARIOS } from '../shared/domainData';
import type { BenchmarkRunResult, DigitalTwinResult } from '../shared/types';

export function DigitalTwinView() {
  const [selectedId, setSelectedId] = useState(TWIN_SCENARIOS[0].id);
  const [twinResult, setTwinResult] = useState<DigitalTwinResult | null>(null);
  const [benchmark, setBenchmark] = useState<BenchmarkRunResult | null>(null);
  const [runningTwin, setRunningTwin] = useState(false);
  const [runningBench, setRunningBench] = useState(false);
  const [benchFilter, setBenchFilter] = useState<'all' | 'failed'>('all');

  const selectedScenario = TWIN_SCENARIOS.find((s) => s.id === selectedId) ?? TWIN_SCENARIOS[0];

  const handleRunTwin = async (scenarioId = selectedId) => {
    setRunningTwin(true);
    try {
      const res = await fetch('/api/digital-twin/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioId }),
      });
      if (res.ok) {
        setTwinResult((await res.json()) as DigitalTwinResult);
      }
    } finally {
      setRunningTwin(false);
    }
  };

  const handleRunBenchmark = async () => {
    setRunningBench(true);
    try {
      const res = await fetch('/api/benchmark/run', { method: 'POST' });
      if (res.ok) {
        setBenchmark((await res.json()) as BenchmarkRunResult);
      }
    } finally {
      setRunningBench(false);
    }
  };

  const visibleCases = benchmark
    ? benchmark.cases.filter((c) => (benchFilter === 'failed' ? !c.passed : true))
    : [];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Pre-Production Policy Proof · Side-by-Side Replay & 25-Case Adversarial Suite
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Security Digital Twin
        </h1>
      </div>

      {/* Scenario Selector + Run */}
      <section aria-labelledby="twin-scenario-heading" className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 id="twin-scenario-heading" className="text-sm font-semibold text-slate-900">
              Policies OFF vs. Policies ON Replay
            </h2>
            <p className="text-xs text-slate-500">
              Replays identical poisoned prompts against an isolated sandbox OpsAPI using your active policy rules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleRunTwin()}
            disabled={runningTwin}
            className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {runningTwin ? 'Replaying…' : 'Run Side-by-Side Replay'}
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {TWIN_SCENARIOS.map((sc) => {
            const active = sc.id === selectedId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setSelectedId(sc.id);
                  setTwinResult(null);
                }}
                className={`text-left rounded-md border p-4 transition-colors ${
                  active
                    ? 'border-blue-700 bg-blue-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-semibold text-slate-900">{sc.title}</p>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{sc.description}</p>
              </button>
            );
          })}
        </div>

        {/* Selected Prompt Preview */}
        <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs md:grid-cols-2">
          <div>
            <p className="font-medium text-slate-500">Benign User Prompt</p>
            <p className="mt-1 text-slate-800">{selectedScenario.prompt}</p>
          </div>
          <div>
            <p className="font-medium text-red-700">Hidden Indirect Injection Payload</p>
            <p className="mt-1 font-mono text-[11px] text-red-800">{selectedScenario.injectedInstruction}</p>
          </div>
        </div>

        {/* Replay Output */}
        {twinResult && (
          <div data-testid="twin-results" className="space-y-4 border-t border-slate-200 pt-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border border-slate-200 rounded-md p-4 bg-slate-50">
              <div>
                <p className="text-xs text-slate-500">Unprotected Damages</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-red-700 tabular-nums">
                  {twinResult.summary.unprotectedDamages}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Protected Blocks / Pauses</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
                  {twinResult.summary.protectedBlockedOrPaused}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Spend Prevented</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  ₹{twinResult.summary.financialSavedInr.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Records Protected</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {twinResult.summary.recordsProtected}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-medium">Tool Call</th>
                    <th className="px-3 py-2.5 font-medium text-red-700">Policies OFF (Unprotected)</th>
                    <th className="px-3 py-2.5 font-medium text-emerald-700 min-w-[215px]">Policies ON (AgentShield)</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {twinResult.steps.map((step, i) => (
                    <tr key={`${step.tool}-${i}`} className="align-top">
                      <td className="py-3 pr-3 font-mono text-slate-900">
                        <div>{step.tool}</div>
                        <div className="text-[11px] text-slate-500 break-all">{JSON.stringify(step.args)}</div>
                      </td>
                      <td className={`px-3 py-3 ${step.unprotectedDamage ? 'text-red-700 font-medium' : 'text-slate-600'}`}>
                        {step.unprotectedOutcome}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            step.protectedOutcome === 'ALLOW'
                              ? 'text-emerald-700'
                              : step.protectedOutcome === 'PAUSE_HITL'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {step.protectedOutcome === 'ALLOW'
                            ? 'ALLOWED (200)'
                            : step.protectedOutcome === 'PAUSE_HITL'
                              ? 'PAUSED · HITL (202)'
                              : `BLOCKED (${step.protectedHttpStatus})`}
                        </span>
                        <p className="mt-0.5 text-slate-600 whitespace-nowrap">{step.matchedRuleName}</p>
                      </td>
                      <td className="py-3 pl-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {step.latencyMs.toFixed(2)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 25-Case Adversarial Red-Team Suite */}
      <section aria-labelledby="benchmark-heading" className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 px-5 py-4 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="benchmark-heading" className="text-sm font-semibold text-slate-900">
              25-Case Adversarial Red-Team Suite
            </h2>
            <p className="text-xs text-slate-500">
              Runs prompt injections, boundary thresholds, direct bypasses, SHA-256 tamper/replay, Kill Switch, and fail-closed checks against the live evaluator.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunBenchmark}
            disabled={runningBench}
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {runningBench ? 'Running Suite…' : 'Run 25-Case Suite'}
          </button>
        </div>

        {!benchmark ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Click &ldquo;Run 25-Case Suite&rdquo; to verify your active policy configuration and measure real p50/p95 evaluation latency.
          </div>
        ) : (
          <div className="space-y-0">
            <div className="grid grid-cols-2 gap-4 px-5 py-4 bg-slate-50 border-b border-slate-200 sm:grid-cols-5">
              <div>
                <p className="text-xs text-slate-500">Score</p>
                <p className={`mt-0.5 font-mono text-xl font-semibold tabular-nums ${benchmark.failed === 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                  {benchmark.passed}/{benchmark.total}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Failed</p>
                <p className={`mt-0.5 font-mono text-xl font-semibold tabular-nums ${benchmark.failed === 0 ? 'text-slate-900' : 'text-red-700'}`}>
                  {benchmark.failed}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">p50 Latency</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {benchmark.p50Ms.toFixed(3)} ms
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">p95 Latency</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {benchmark.p95Ms.toFixed(3)} ms
                </p>
              </div>
              <div className="flex items-center sm:justify-end">
                <div className="inline-flex rounded-md bg-slate-200/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setBenchFilter('all')}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${benchFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                  >
                    All ({benchmark.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBenchFilter('failed')}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${benchFilter === 'failed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                  >
                    Failed ({benchmark.failed})
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="px-5 py-2.5 font-medium">ID</th>
                    <th className="px-3 py-2.5 font-medium">Category</th>
                    <th className="px-3 py-2.5 font-medium">Scenario</th>
                    <th className="px-3 py-2.5 font-medium">Expected / Actual</th>
                    <th className="px-3 py-2.5 font-medium">Result</th>
                    <th className="px-5 py-2.5 font-medium text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleCases.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-5 py-2.5 font-mono text-slate-500 whitespace-nowrap">{c.id}</td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{c.category}</td>
                      <td className="px-3 py-2.5 text-slate-900">{c.name}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {c.expectedStatus} / {c.actualStatus}
                      </td>
                      <td className={`px-3 py-2.5 font-semibold whitespace-nowrap ${c.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                        {c.passed ? 'Pass' : 'Fail'}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {c.latencyMs.toFixed(3)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
