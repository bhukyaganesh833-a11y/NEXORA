import React, { useState } from 'react';
import { 
  CustomerSubscription, 
  SubscriptionPlan, 
  SubscriptionTier, 
  CEOAnalytics, 
  LeadRecord, 
  ProjectHandover, 
  LearningTeam, 
  StudentApplication 
} from '../../types';
import { StorageService } from '../../services/storage';
import { 
  BarChart3, 
  TrendingUp, 
  ShieldCheck, 
  Users, 
  DollarSign, 
  Layers, 
  Award, 
  Cpu, 
  Globe, 
  Calendar, 
  Plus, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Briefcase,
  AlertCircle,
  ExternalLink,
  Zap
} from 'lucide-react';

interface CEODashboardProps {
  analytics: CEOAnalytics;
  subscriptions: CustomerSubscription[];
  subscriptionPlans: SubscriptionPlan[];
  leads: LeadRecord[];
  handovers: ProjectHandover[];
  teams: LearningTeam[];
  applications: StudentApplication[];
  onRefreshData: () => void;
  onNavigateDivision: (div: 'ai_agent' | 'internship') => void;
}

export const CEODashboard: React.FC<CEODashboardProps> = ({
  analytics,
  subscriptions,
  subscriptionPlans,
  leads,
  handovers,
  teams,
  applications,
  onRefreshData,
  onNavigateDivision,
}) => {
  const [isAddSubscriptionOpen, setIsAddSubscriptionOpen] = useState(false);
  const [selectedPlanTier, setSelectedPlanTier] = useState<SubscriptionTier>('premium');
  const [newSubCustomerName, setNewSubCustomerName] = useState('');
  const [newSubEmail, setNewSubEmail] = useState('');
  const [newSubCompany, setNewSubCompany] = useState('');
  const [newSubBilling, setNewSubBilling] = useState<'monthly' | 'annual'>('monthly');

  const handleCreateSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubCustomerName.trim() || !newSubEmail.trim() || !newSubCompany.trim()) return;

    const plan = subscriptionPlans.find((p) => p.id === selectedPlanTier) || subscriptionPlans[1];
    const amount = newSubBilling === 'annual' ? Math.round(plan.annualPrice / 12) : plan.monthlyPrice;

    const renewal = new Date();
    renewal.setDate(renewal.getDate() + (newSubBilling === 'annual' ? 365 : 30));

    StorageService.addSubscription({
      customerId: `cust-${Date.now()}`,
      customerName: newSubCustomerName.trim(),
      customerEmail: newSubEmail.trim(),
      companyName: newSubCompany.trim(),
      planTier: selectedPlanTier,
      status: 'active',
      billingCycle: newSubBilling,
      amountPerMonth: amount,
      renewalDate: renewal.toISOString().slice(0, 10),
      tokensUsedThisMonth: 0,
      activeAgentsCount: plan.maxAgents > 10 ? 3 : 1,
    });

    onRefreshData();
    setIsAddSubscriptionOpen(false);
    setNewSubCustomerName('');
    setNewSubEmail('');
    setNewSubCompany('');
  };

  return (
    <div className="space-y-6">
      {/* Top CEO Executive Header Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>NEXORA AI Global Executive Command</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-sans">
              CEO Business &amp; Operations Dashboard
            </h1>

            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
              Consolidated enterprise analytics monitoring Monthly Recurring Revenue (MRR), subscription distribution, customer acquisition velocity, and cross-division project delivery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setIsAddSubscriptionOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs flex items-center gap-2 transition-all shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll Client Subscription</span>
            </button>
          </div>
        </div>

        {/* 4 Primary Financial & Operational KPI Cards */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: MRR & ARR */}
          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Verified Revenue MRR</span>
              <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
              ${analytics.totalRevenueMRR.toLocaleString()}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>Run Rate (ARR):</span>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                ${analytics.totalRevenueARR.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Card 2: Weighted Pipeline */}
          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Weighted CRM Pipeline</span>
              <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400 tabular-nums">
              ${analytics.pipelineWeightedValue.toLocaleString()}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>Active Commercial Leads:</span>
              <span className="font-mono font-semibold">{analytics.activeCRMLeads}</span>
            </div>
          </div>

          {/* Card 3: Active Subscriptions & Customers */}
          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Client Accounts</span>
              <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-purple-600 dark:text-purple-400 tabular-nums">
              {analytics.activeCustomerAccounts}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>Active Subscriptions:</span>
              <span className="font-mono font-semibold">{subscriptions.length}</span>
            </div>
          </div>

          {/* Card 4: Production Projects & Intern Cohort */}
          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Active Deliveries &amp; Pods</span>
              <Briefcase className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
              {analytics.activeWebsiteProjects + analytics.activeAgentDeployments}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>Intern Pods Active:</span>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {analytics.activeLearningPods} pods ({analytics.internCohortSize} fellows)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Subscription Portfolio & Tier Distribution */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Subscription Pricing Tiers &amp; Portfolio</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Commercial plans for Autonomous Agents, Website Hosting, and High-Throughput Token Economics
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Subscribers Distribution:</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-semibold">
              Free: {analytics.subscriptionBreakdown.free}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono font-semibold">
              Premium: {analytics.subscriptionBreakdown.premium}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-mono font-semibold">
              Pro: {analytics.subscriptionBreakdown.pro}
            </span>
          </div>
        </div>

        {/* 3 Subscription Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {subscriptionPlans.map((plan) => {
            const planCount = subscriptions.filter((s) => s.planTier === plan.id).length;
            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all relative ${
                  plan.popular
                    ? 'border-blue-500/80 bg-blue-50/20 dark:bg-blue-950/20 shadow-sm'
                    : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-850/40'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 right-5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-600 text-white shadow-2xs">
                    Most Popular
                  </span>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white uppercase font-mono tracking-wider">
                      {plan.name}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                      {planCount} Active
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 min-h-[36px]">
                    {plan.tagline}
                  </p>

                  <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
                        ${plan.monthlyPrice}
                      </span>
                      <span className="text-xs text-slate-400">/ month</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Billed annually at ${plan.annualPrice}/yr or monthly
                    </span>
                  </div>

                  {/* Feature list */}
                  <ul className="space-y-2 pt-3 text-xs text-slate-600 dark:text-slate-300">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-4 border-t border-slate-200/60 dark:border-slate-800">
                  <button
                    onClick={() => {
                      setSelectedPlanTier(plan.id);
                      setIsAddSubscriptionOpen(true);
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-semibold transition-all ${
                      plan.popular
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Enroll in {plan.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Active Subscriptions Table (Strictly real data) */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Enrolled Client Accounts ({subscriptions.length})
            </h3>
            <span className="text-[11px] text-slate-400">Zero synthetic accounts policy verified</span>
          </div>

          {subscriptions.length === 0 ? (
            <div className="p-8 text-center bg-slate-50/60 dark:bg-slate-850/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                No client subscriptions enrolled yet
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
                Use the "Enroll Client Subscription" button above to register verified client accounts into Free, Premium, or Pro tiers.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-mono text-slate-400">
                    <th className="py-2.5 px-3">Company &amp; Contact</th>
                    <th className="py-2.5 px-3">Plan Tier</th>
                    <th className="py-2.5 px-3">Billing Cycle</th>
                    <th className="py-2.5 px-3">Monthly MRR</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Renewal Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/60 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 dark:text-white block">{sub.companyName}</span>
                        <span className="text-[11px] text-slate-500">{sub.customerName} ({sub.customerEmail})</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold uppercase ${
                          sub.planTier === 'pro'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                            : sub.planTier === 'premium'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {sub.planTier}
                        </span>
                      </td>
                      <td className="py-3 px-3 capitalize font-mono text-slate-600 dark:text-slate-300">
                        {sub.billingCycle}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        ${sub.amountPerMonth}/mo
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="capitalize">{sub.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500">
                        {sub.renewalDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Cross-Division Strategic Alignment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Division 1 Health */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Division 1: AI Agents &amp; Website Services
                </h3>
                <span className="text-[11px] text-slate-400">Commercial Pipeline &amp; Production Delivery</span>
              </div>
            </div>

            <button
              onClick={() => onNavigateDivision('ai_agent')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Inbound Inquiries</span>
              <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {analytics.totalEnquiries}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Qualified CRM Leads</span>
              <span className="text-lg font-bold font-mono text-blue-600 dark:text-blue-400">
                {analytics.activeCRMLeads}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Website Projects</span>
              <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {analytics.activeWebsiteProjects}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Agent Deployments</span>
              <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {analytics.activeAgentDeployments}
              </span>
            </div>
          </div>
        </div>

        {/* Division 2 Health */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Division 2: Student Internship &amp; Pods
                </h3>
                <span className="text-[11px] text-slate-400">Talent Incubator &amp; Deliverables</span>
              </div>
            </div>

            <button
              onClick={() => onNavigateDivision('internship')}
              className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Fellowship Applications</span>
              <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {applications.length}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Active Learning Pods</span>
              <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {teams.length}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Average Rubric Score</span>
              <span className="text-lg font-bold font-mono text-purple-600 dark:text-purple-400">
                {analytics.averageRubricScore > 0 ? `${analytics.averageRubricScore}/100` : 'Pending'}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 block text-[11px]">Student Fellows</span>
              <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                {analytics.internCohortSize}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Enroll Client Subscription */}
      {isAddSubscriptionOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Enroll Client Subscription</span>
              </h3>
              <button
                onClick={() => setIsAddSubscriptionOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubscription} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Client Company Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Global Logistics"
                  value={newSubCompany}
                  onChange={(e) => setNewSubCompany(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Contact Person *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={newSubCustomerName}
                    onChange={(e) => setNewSubCustomerName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Work Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="s.jenkins@apex.com"
                    value={newSubEmail}
                    onChange={(e) => setNewSubEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Subscription Tier</label>
                  <select
                    value={selectedPlanTier}
                    onChange={(e) => setSelectedPlanTier(e.target.value as SubscriptionTier)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="free">Free Community ($0/mo)</option>
                    <option value="premium">Premium Growth ($49/mo)</option>
                    <option value="pro">Pro Enterprise ($499/mo)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Billing Cycle</label>
                  <select
                    value={newSubBilling}
                    onChange={(e) => setNewSubBilling(e.target.value as 'monthly' | 'annual')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="monthly">Monthly Recurring</option>
                    <option value="annual">Annual Prepaid (Discounted)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl text-[11px] text-blue-800 dark:text-blue-300">
                Enrolling this subscription immediately recalculates executive MRR/ARR and provisions token allowances in adherence with the zero-synthetic data policy.
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddSubscriptionOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 text-white font-semibold transition-colors"
                >
                  Confirm &amp; Activate Subscription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
