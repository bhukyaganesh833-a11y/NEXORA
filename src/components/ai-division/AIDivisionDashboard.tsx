import React, { useState } from 'react';
import { CustomerEnquiry, LeadRecord, ProductItem, ProjectHandover, AIAgentOffering, WebsiteServiceOffering } from '../../types';
import { StorageService } from '../../services/storage';
import { CustomerEnquiries } from './CustomerEnquiries';
import { LeadRecordsCRM } from './LeadRecordsCRM';
import { ProductCatalog } from './ProductCatalog';
import { SalesAssistant } from './SalesAssistant';
import { ProjectHandovers } from './ProjectHandovers';
import { AIAgentsSuite } from './AIAgentsSuite';
import { WebsiteServicesCatalog } from './WebsiteServicesCatalog';
import { 
  Building2, 
  Inbox, 
  Users, 
  Cpu, 
  Sparkles, 
  Workflow, 
  Layers,
  Globe,
  Bot
} from 'lucide-react';

interface AIDivisionDashboardProps {
  enquiries: CustomerEnquiry[];
  leads: LeadRecord[];
  products: ProductItem[];
  handovers: ProjectHandover[];
  onRefreshData: () => void;
  initialTab?: 'enquiries' | 'leads' | 'ai_agents' | 'website_services' | 'products' | 'sales_assist' | 'handovers';
}

export const AIDivisionDashboard: React.FC<AIDivisionDashboardProps> = ({
  enquiries,
  leads,
  products,
  handovers,
  onRefreshData,
  initialTab = 'ai_agents',
}) => {
  const [activeTab, setActiveTab] = useState<'enquiries' | 'leads' | 'ai_agents' | 'website_services' | 'products' | 'sales_assist' | 'handovers'>(initialTab);
  
  // Cross-module states
  const [targetLeadForAssist, setTargetLeadForAssist] = useState<LeadRecord | null>(null);
  const [targetProductForAssist, setTargetProductForAssist] = useState<ProductItem | null>(null);
  const [targetLeadForHandover, setTargetLeadForHandover] = useState<LeadRecord | null>(null);

  const handleConvertToLead = (leadData: Omit<LeadRecord, 'id' | 'createdAt' | 'updatedAt' | 'activities'>) => {
    StorageService.addLead(leadData);
    onRefreshData();
    setActiveTab('leads');
  };

  const handleSelectProductForProposal = (prod: ProductItem) => {
    setTargetProductForAssist(prod);
    setActiveTab('sales_assist');
  };

  const handleSelectAgentForProposal = (agent: AIAgentOffering) => {
    const syntheticProduct: ProductItem = {
      id: agent.id,
      name: agent.name,
      tag: 'Autonomous Agent',
      category: 'Autonomous Agents',
      description: agent.description,
      capabilities: agent.coreCapabilities,
      techStack: agent.primaryTech,
      slaTier: agent.operationalSLA,
      tokenPricing: agent.tokenCost,
      monthlyBasePrice: agent.monthlyBasePrice,
      deploymentMode: 'Cloud VPC'
    };
    setTargetProductForAssist(syntheticProduct);
    setActiveTab('sales_assist');
  };

  const handleSelectWebsiteServiceForProposal = (service: WebsiteServiceOffering) => {
    const syntheticProduct: ProductItem = {
      id: service.id,
      name: service.name,
      tag: service.category,
      category: 'Website Services',
      description: service.description,
      capabilities: service.keyDeliverables,
      techStack: service.techStack,
      slaTier: `${service.estimatedDeliveryDays} Days SLA`,
      tokenPricing: service.aiIntegrationTier,
      monthlyBasePrice: service.startingPrice,
      deploymentMode: 'Managed Web Hosting'
    };
    setTargetProductForAssist(syntheticProduct);
    setActiveTab('sales_assist');
  };

  const handleOpenSalesAssistForLead = (lead: LeadRecord) => {
    setTargetLeadForAssist(lead);
    setActiveTab('sales_assist');
  };

  const handleInitiateHandoverForLead = (lead: LeadRecord) => {
    setTargetLeadForHandover(lead);
    setActiveTab('handovers');
  };

  return (
    <div className="space-y-6">
      {/* Division Sub-Navigation Bar matching reference pill style */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white font-sans whitespace-nowrap">
              Division 1: AI Agents &amp; Website Services
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Autonomous AI agent fleet, specialized website services, commercial CRM &amp; handovers
            </p>
          </div>
        </div>

        {/* Tab Controls (Clean Rounded Pills matching easyticket) */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-850 rounded-full shrink-0 overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveTab('ai_agents')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'ai_agents'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>5 AI Agents</span>
          </button>

          <button
            onClick={() => setActiveTab('website_services')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'website_services'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>7 Website Services</span>
          </button>

          <button
            onClick={() => setActiveTab('enquiries')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'enquiries'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Enquiries</span>
            {enquiries.length > 0 && (
              <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'enquiries' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
              }`}>
                {enquiries.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('leads')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'leads'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Lead Records CRM</span>
            {leads.length > 0 && (
              <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'leads' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
              }`}>
                {leads.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'products'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Cognitive Engines</span>
          </button>

          <button
            onClick={() => setActiveTab('sales_assist')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'sales_assist'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sales Copilot</span>
          </button>

          <button
            onClick={() => setActiveTab('handovers')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'handovers'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            <span>Handovers</span>
            {handovers.length > 0 && (
              <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'handovers' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
              }`}>
                {handovers.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      {activeTab === 'ai_agents' && (
        <AIAgentsSuite
          onSelectAgentForProposal={handleSelectAgentForProposal}
          onRefreshData={onRefreshData}
        />
      )}

      {activeTab === 'website_services' && (
        <WebsiteServicesCatalog
          onSelectServiceForProposal={handleSelectWebsiteServiceForProposal}
          onRefreshData={onRefreshData}
        />
      )}

      {activeTab === 'enquiries' && (
        <CustomerEnquiries
          enquiries={enquiries}
          onRefresh={onRefreshData}
          onConvertToLead={handleConvertToLead}
        />
      )}

      {activeTab === 'leads' && (
        <LeadRecordsCRM
          leads={leads}
          onRefresh={onRefreshData}
          onInitiateHandover={handleInitiateHandoverForLead}
          onOpenSalesAssistForLead={handleOpenSalesAssistForLead}
        />
      )}

      {activeTab === 'products' && (
        <ProductCatalog
          products={products}
          onSelectForProposal={handleSelectProductForProposal}
        />
      )}

      {activeTab === 'sales_assist' && (
        <SalesAssistant
          initialLead={targetLeadForAssist}
          initialProduct={targetProductForAssist}
          onLeadCreatedOrUpdated={onRefreshData}
        />
      )}

      {activeTab === 'handovers' && (
        <ProjectHandovers
          handovers={handovers}
          leads={leads}
          onRefresh={onRefreshData}
          preselectedLead={targetLeadForHandover}
        />
      )}
    </div>
  );
};
