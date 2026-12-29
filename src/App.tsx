import { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  FileText,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Lock,
  Menu,
  Play,
  Shield,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import type { BillingCycle, PlanId } from './shared/billing';
import type {
  AppStateResponse,
  AuditVerificationResult,
  GatewayExecuteResponse,
  PolicyEffect,
  PolicyOperator,
} from './shared/types';
import { OverviewView } from './components/OverviewView';
import { AgentDemoView } from './components/AgentDemoView';
import { GatewayRulesView } from './components/GatewayRulesView';
import { ApprovalsView } from './components/ApprovalsView';
import { DigitalTwinView } from './components/DigitalTwinView';
import { AuditLedgerView } from './components/AuditLedgerView';
import { PlansView } from './components/PlansView';
import { PaymentView } from './components/PaymentView';
import { ArchitectureView } from './components/ArchitectureView';
import { HelpDeskView } from './components/HelpDeskView';

type NavTab =
  | 'overview'
  | 'agent-demo'
  | 'gateway'
  | 'approvals'
  | 'digital-twin'
  | 'audit'
  | 'plans'
  | 'payment'
  | 'architecture'
  | 'help-desk';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'agent-demo', label: 'Agent Demo', icon: Play },
  { id: 'gateway', label: 'Gateway & Rules', icon: SlidersHorizontal },
  { id: 'approvals', label: 'Approvals', icon: Lock },
  { id: 'digital-twin', label: 'Digital Twin', icon: FlaskConical },
  { id: 'audit', label: 'Audit Ledger', icon: FileText },
  { id: 'plans', label: 'Plans', icon: Tag },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'help-desk', label: 'Help Desk', icon: HelpCircle },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [state, setState] = useState<AppStateResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>('starter');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as AppStateResponse;
      setState(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach AgentShield gateway.');
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const handleExecuteCall = async (payload: {
    agentId: string;
    tool: string;
    action: 'read' | 'write' | 'delete';
    args: Record<string, unknown>;
    promptContext?: string;
  }): Promise<GatewayExecuteResponse> => {
    const res = await fetch('/api/gateway/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
    return data as GatewayExecuteResponse;
  };

  const handleDirectBypass = async (): Promise<GatewayExecuteResponse> => {
    const res = await fetch('/api/gateway/direct-bypass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: state?.agents[0]?.id ?? 'agt-support-01',
        tool: 'delete_user',
        args: { user_id: 42 },
      }),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
    return data as GatewayExecuteResponse;
  };

  const handleToggleAgent = async (agentId: string) => {
    const res = await fetch(`/api/agents/${encodeURIComponent(agentId)}/toggle`, { method: 'POST' });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
  };

  const handleCreateAgent = async (payload: {
    name: string;
    role: string;
    environment: 'production' | 'staging' | 'sandbox';
    owner: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const res = await fetch('/api/agents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
    if (!res.ok) {
      return { ok: false, error: (data.error as string) ?? (data.message as string) ?? `HTTP ${res.status}` };
    }
    return { ok: true };
  };

  const handleCreatePolicy = async (payload: {
    name: string;
    description: string;
    priority: number;
    agentId: string;
    tool: string;
    action: string;
    effect: PolicyEffect;
    reason: string;
    conditions: Array<{ field: string; operator: PolicyOperator; value: string | number | boolean }>;
  }) => {
    const res = await fetch('/api/policies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
  };

  const handleTogglePolicy = async (id: string, enabled: boolean) => {
    const res = await fetch(`/api/policies/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
  };

  const handleDeletePolicy = async (id: string) => {
    const res = await fetch(`/api/policies/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
  };

  const handleToggleFailClosed = async (enabled: boolean) => {
    const res = await fetch('/api/simulation/fail-closed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
  };

  const handleResolveApproval = async (id: string, decision: 'approve' | 'reject') => {
    const res = await fetch(`/api/approvals/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, approver: 'Harshit (Security Admin)' }),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
    return { httpStatus: res.status, message: data.message as string };
  };

  const handleTamperTest = async (id: string, amount = 50000) => {
    const res = await fetch(`/api/approvals/${encodeURIComponent(id)}/tamper-test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
    return {
      httpStatus: res.status,
      expectedHash: data.expectedHash as string,
      tamperedHash: data.tamperedHash as string,
      message: data.message as string,
    };
  };

  const handleReplayTest = async (id: string) => {
    const res = await fetch(`/api/approvals/${encodeURIComponent(id)}/replay-test`, {
      method: 'POST',
    });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
    return { httpStatus: res.status, message: data.message as string };
  };

  const handleVerifyChain = async (): Promise<AuditVerificationResult> => {
    const res = await fetch('/api/audit/verify', { method: 'POST' });
    const data = (await res.json()) as AuditVerificationResult;
    setState((prev) => (prev ? { ...prev, verification: data } : prev));
    return data;
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/demo/reset', { method: 'POST' });
    const data = await res.json();
    if (data.state) setState(data.state as AppStateResponse);
  };

  const navigate = (tab: string) => {
    setActiveTab(tab as NavTab);
    setMobileMenuOpen(false);
  };

  const activeLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Overview';
  const pendingCount = state?.metrics.pausedCount ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800">
        <div className="flex items-center gap-2.5 px-6 h-16 border-b border-slate-800">
          <Shield className="h-5 w-5 text-blue-400 shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            AgentShield
          </span>
        </div>

        <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'approvals' && pendingCount > 0 && (
                  <span className="font-mono text-xs text-amber-300 tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-6 py-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <p className="font-medium text-slate-200 truncate">
            {state?.activeSubscription ? `${state.activeSubscription.planName} Plan` : 'Preview (Starter cap)'}
          </p>
          <p>Team APEX SYNDICATE</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-64 max-w-[80vw] flex-col bg-slate-900 text-slate-100 h-full shadow-xl">
            <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800">
              <span className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <Shield className="h-5 w-5 text-blue-400" aria-hidden="true" />
                AgentShield
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded p-1.5 text-slate-300 hover:bg-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center justify-between gap-3 rounded-md px-3 py-3 text-sm font-medium ${
                      active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'approvals' && pendingCount > 0 && (
                      <span className="font-mono text-xs text-amber-300 tabular-nums">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 h-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="hidden sm:inline text-slate-500">AgentShield</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate(activeTab === 'help-desk' ? 'overview' : 'help-desk')}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {activeTab === 'help-desk' ? 'Overview' : 'Help Desk'}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {loadError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-900 space-y-3">
              <p className="font-semibold">Unable to connect to the AgentShield gateway server.</p>
              <p className="text-xs">{loadError}</p>
              <button
                type="button"
                onClick={fetchState}
                className="rounded-md bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Retry Connection
              </button>
            </div>
          ) : !state ? (
            <div className="space-y-4">
              <div className="h-8 w-64 rounded bg-slate-200 animate-pulse" />
              <div className="h-24 w-full rounded-lg bg-slate-200 animate-pulse" />
              <div className="grid gap-4 md:grid-cols-4">
                <div className="h-44 rounded-lg bg-slate-200 animate-pulse" />
                <div className="h-44 rounded-lg bg-slate-200 animate-pulse" />
                <div className="h-44 rounded-lg bg-slate-200 animate-pulse" />
                <div className="h-44 rounded-lg bg-slate-200 animate-pulse" />
              </div>
            </div>
          ) : activeTab === 'overview' ? (
            <OverviewView
              state={state}
              onExecuteCall={handleExecuteCall}
              onDirectBypass={handleDirectBypass}
              onToggleAgent={handleToggleAgent}
              onResetDemo={handleResetDemo}
              onNavigate={navigate}
            />
          ) : activeTab === 'agent-demo' ? (
            <AgentDemoView
              state={state}
              onDemoComplete={(nextState) => setState(nextState)}
              onNavigate={navigate}
            />
          ) : activeTab === 'gateway' ? (
            <GatewayRulesView
              state={state}
              onExecuteCall={handleExecuteCall}
              onCreatePolicy={handleCreatePolicy}
              onTogglePolicy={handleTogglePolicy}
              onDeletePolicy={handleDeletePolicy}
              onCreateAgent={handleCreateAgent}
              onToggleAgent={handleToggleAgent}
              onToggleFailClosed={handleToggleFailClosed}
              onNavigate={navigate}
            />
          ) : activeTab === 'approvals' ? (
            <ApprovalsView
              state={state}
              onResolveApproval={handleResolveApproval}
              onTamperTest={handleTamperTest}
              onReplayTest={handleReplayTest}
            />
          ) : activeTab === 'digital-twin' ? (
            <DigitalTwinView />
          ) : activeTab === 'audit' ? (
            <AuditLedgerView state={state} onVerifyChain={handleVerifyChain} />
          ) : activeTab === 'plans' ? (
            <PlansView
              billingCycle={billingCycle}
              onChangeCycle={setBillingCycle}
              activeSubscription={state.activeSubscription}
              onSelectPlan={(planId, cycle) => {
                setSelectedPlanId(planId);
                setBillingCycle(cycle);
                navigate('payment');
              }}
            />
          ) : activeTab === 'payment' ? (
            <PaymentView
              state={state}
              selectedPlanId={selectedPlanId}
              billingCycle={billingCycle}
              onChangePlan={setSelectedPlanId}
              onChangeCycle={setBillingCycle}
              onCheckoutSuccess={(nextState) => setState(nextState)}
              onNavigate={navigate}
            />
          ) : activeTab === 'architecture' ? (
            <ArchitectureView />
          ) : (
            <HelpDeskView />
          )}
        </main>
      </div>
    </div>
  );
}
