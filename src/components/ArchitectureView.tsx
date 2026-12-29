import {
  COMPETITOR_MATRIX,
  INDUSTRY_STATS,
  JUDGE_QA,
  MODULE_STATUS_MATRIX,
  ROADMAP_PHASES,
  TCO_BENCHMARKS,
} from '../shared/domainData';

export function ArchitectureView() {
  const maxTco = Math.max(...TCO_BENCHMARKS.map((t) => t.monthlyInr));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Team APEX SYNDICATE · Technical Architecture, Market Position & Transparency
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Architecture & Strategy
        </h1>
      </div>

      {/* Industry Risk Data */}
      <section aria-label="Industry risk benchmarks" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {INDUSTRY_STATS.map((item) => (
          <div key={item.label} className="p-5">
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">{item.metric}</p>
            <p className="mt-1 text-xs font-semibold text-slate-800">{item.label}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{item.context}</p>
          </div>
        ))}
      </section>

      {/* Zero-Credential 3-Zone SVG Diagram */}
      <section aria-labelledby="zone-heading" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div>
          <h2 id="zone-heading" className="text-sm font-semibold text-slate-900">
            Zero-Credential 3-Zone Trust Boundary
          </h2>
          <p className="text-xs text-slate-500">
            Even if an AI agent is 100% prompt-injected at runtime, it holds zero downstream API secrets and has no direct network path to protected APIs.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3 items-stretch">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="font-mono text-xs text-slate-500">01 · Untrusted Zone</p>
            <h3 className="text-sm font-semibold text-slate-900">AI Agent Container</h3>
            <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
              <li>Holds opaque AgentShield token only.</li>
              <li>Zero downstream DB or API keys.</li>
              <li>Assumed 100% prompt-injectable.</li>
              <li className="font-medium text-red-700">Direct curl to OpsAPI → HTTP 401.</li>
            </ul>
          </div>

          <div className="rounded-md border border-slate-900 bg-slate-900 p-4 text-white space-y-2">
            <p className="font-mono text-xs text-slate-300">02 · Trust Boundary</p>
            <h3 className="text-sm font-semibold text-white">AgentShield Gateway</h3>
            <ul className="space-y-1 text-xs text-slate-200 leading-relaxed">
              <li>Token check + synchronous &lt;1s Kill Switch.</li>
              <li>Deterministic parameter policy (fail-closed).</li>
              <li>SHA-256 RFC 8785 bound approvals & nonce.</li>
              <li>Credential Broker injects vault secret on ALLOW.</li>
              <li>Append-only hash-chained audit ledger.</li>
            </ul>
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="font-mono text-xs text-slate-500">03 · Protected Zone</p>
            <h3 className="text-sm font-semibold text-slate-900">Private APIs & MCP Tools</h3>
            <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
              <li>Accepts gateway vault signature only.</li>
              <li>Private REST, databases & custom MCPs.</li>
              <li>Receives verified agent & approver attribution.</li>
              <li className="font-medium text-emerald-700">Zero direct untrusted traffic.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Honest Module Status Matrix */}
      <section aria-labelledby="honesty-heading" className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 id="honesty-heading" className="text-sm font-semibold text-slate-900">
            Engineering Honesty — Live in This App vs. Production Deployment Target
          </h2>
          <p className="text-xs text-slate-500">
            Every enforcement control in this console runs against the live Node/Express server backend—zero browser-only mock decisions.
          </p>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500">
              <th className="px-5 py-2.5 font-medium">Module</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 font-medium">This Interactive Build</th>
              <th className="px-5 py-2.5 font-medium">Production VPC Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {MODULE_STATUS_MATRIX.map((row) => (
              <tr key={row.module} className="align-top">
                <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">{row.module}</td>
                <td className={`px-3 py-3 font-semibold whitespace-nowrap ${
                  row.status === 'Live Enforcement'
                    ? 'text-emerald-700'
                    : row.status === 'Advisory Only'
                      ? 'text-amber-700'
                      : 'text-slate-500'
                }`}>
                  {row.status}
                </td>
                <td className="px-3 py-3 text-slate-700 leading-relaxed">{row.thisBuild}</td>
                <td className="px-5 py-3 text-slate-500 leading-relaxed">{row.productionTarget}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Named Competitors */}
      <section aria-labelledby="competitor-heading" className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 id="competitor-heading" className="text-sm font-semibold text-slate-900">
            Named Competitive Landscape & Focused Wedge
          </h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500">
              <th className="px-5 py-2.5 font-medium">Category</th>
              <th className="px-3 py-2.5 font-medium">Named Players</th>
              <th className="px-3 py-2.5 font-medium">Core Strength</th>
              <th className="px-5 py-2.5 font-medium">Gap Filled by AgentShield</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {COMPETITOR_MATRIX.map((row) => (
              <tr key={row.category} className={row.isAgentShield ? 'bg-blue-50/50' : ''}>
                <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">{row.category}</td>
                <td className="px-3 py-3 text-slate-700">{row.players}</td>
                <td className="px-3 py-3 text-slate-600">{row.strength}</td>
                <td className={`px-5 py-3 ${row.isAgentShield ? 'font-semibold text-blue-900' : 'text-slate-600'}`}>
                  {row.gap}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Monthly INR TCO Chart + Roadmap */}
      <div className="grid gap-6 lg:grid-cols-2 items-stretch">
        <section aria-labelledby="tco-heading" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 id="tco-heading" className="text-sm font-semibold text-slate-900">
              100-Agent Monthly TCO Benchmark (1.5M Calls/Mo)
            </h2>
            <p className="text-xs text-slate-500">
              Deterministic filtering cuts recurring governance spend by 62%–87% vs. enterprise IAM suites.
            </p>
          </div>
          <div className="space-y-4 pt-2">
            {TCO_BENCHMARKS.map((item) => {
              const pct = Math.max(8, Math.round((item.monthlyInr / maxTco) * 100));
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-900">{item.label}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.displayRange}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded ${item.isOurs ? 'bg-blue-700' : 'bg-slate-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{item.note}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="roadmap-heading" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <h2 id="roadmap-heading" className="text-sm font-semibold text-slate-900">
            8-Week Phased Execution Roadmap
          </h2>
          <div className="divide-y divide-slate-100">
            {ROADMAP_PHASES.map((phase) => (
              <div key={phase.timeline} className="py-3 first:pt-0 last:pb-0">
                <p className="text-xs font-semibold text-slate-900">
                  <span className="font-mono text-blue-700">{phase.timeline}</span> · {phase.phase}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{phase.deliverables}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Exit: {phase.exitCriterion}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Technical Q&A */}
      <section aria-labelledby="qa-heading" className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
        <h2 id="qa-heading" className="text-sm font-semibold text-slate-900">
          Security Architecture Q&A
        </h2>
        <div className="divide-y divide-slate-100">
          {JUDGE_QA.map((item) => (
            <div key={item.q} className="py-3 first:pt-0 last:pb-0">
              <h3 className="text-xs font-semibold text-slate-900">{item.q}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
