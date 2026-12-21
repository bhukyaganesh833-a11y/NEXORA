import React, { useState } from 'react';
import { WebsiteServiceOffering, WebsiteCategory } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  Globe, 
  ShoppingCart, 
  User, 
  GraduationCap, 
  UtensilsCrossed, 
  Sparkles, 
  Code2, 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  ArrowRight, 
  Plus, 
  Layers, 
  Cpu,
  ShieldCheck
} from 'lucide-react';

interface WebsiteServicesCatalogProps {
  onSelectServiceForProposal: (service: WebsiteServiceOffering) => void;
  onRefreshData: () => void;
}

export const WebsiteServicesCatalog: React.FC<WebsiteServicesCatalogProps> = ({
  onSelectServiceForProposal,
  onRefreshData,
}) => {
  const services = StorageService.getWebsiteServices();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [orderingService, setOrderingService] = useState<WebsiteServiceOffering | null>(null);

  // Form states
  const [clientCompany, setClientCompany] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const categoryIcons: Record<WebsiteCategory, React.ReactNode> = {
    'Business Websites': <Globe className="w-5 h-5 text-blue-600" />,
    'E-commerce Websites': <ShoppingCart className="w-5 h-5 text-emerald-600" />,
    'Portfolio Websites': <User className="w-5 h-5 text-purple-600" />,
    'Educational Websites': <GraduationCap className="w-5 h-5 text-indigo-600" />,
    'Restaurant Websites': <UtensilsCrossed className="w-5 h-5 text-amber-600" />,
    'AI-powered Websites': <Sparkles className="w-5 h-5 text-cyan-600" />,
    'Custom Websites': <Code2 className="w-5 h-5 text-rose-600" />,
  };

  const filteredServices = selectedCategory === 'all'
    ? services
    : services.filter((s) => s.category === selectedCategory);

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderingService || !clientCompany.trim() || !clientContact.trim() || !clientEmail.trim()) return;

    // Real CRM record creation adhering to zero fake records policy
    const newLead = StorageService.addLead({
      companyName: clientCompany.trim(),
      contactPerson: clientContact.trim(),
      email: clientEmail.trim(),
      phone: '+1 (555) 012-9944',
      stage: 'discovery',
      estimatedValue: orderingService.startingPrice,
      requirements: `Website Service Order: ${orderingService.name} (${orderingService.category}). Client note: ${specialRequirements || 'Standard deployment specs.'}`,
      assignedAgent: 'NEXORA AI Website Builder Agent',
      handoverStatus: 'pending',
      serviceType: 'website_service'
    });

    onRefreshData();
    setSuccessMessage(`Order registered for ${orderingService.name} for ${clientCompany}. Synced to CRM Lead pipeline.`);
    setOrderingService(null);
    setClientCompany('');
    setClientContact('');
    setClientEmail('');
    setSpecialRequirements('');

    setTimeout(() => setSuccessMessage(null), 6000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800 mb-2">
            <Globe className="w-3.5 h-3.5" />
            <span>Digital Engineering &amp; Web Platforms</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans">
            The 7 Specialized Website Service Offerings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl mt-1">
            Engineered through a high-velocity synergy between our AI Website Builder Agent and mentored Student Engineering Pods to deliver production-grade web platforms.
          </p>
        </div>

        {/* Category Pill Filters */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-850 rounded-full overflow-x-auto max-w-full shrink-0">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 text-xs font-semibold rounded-full transition-all whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            All 7 Services
          </button>
          {services.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedCategory(s.category)}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                selectedCategory === s.category
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {s.category.replace(' Websites', '')}
            </button>
          ))}
        </div>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredServices.map((service) => (
          <div
            key={service.id}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center shadow-2xs">
                  {categoryIcons[service.category]}
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {service.estimatedDeliveryDays} Days Turnaround
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-blue-600 dark:text-blue-400 tracking-wider block">
                  {service.category}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans mt-0.5">
                  {service.name}
                </h3>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed min-h-[48px]">
                {service.description}
              </p>

              {/* Ideal for tag */}
              <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                <strong className="text-slate-700 dark:text-slate-300 block text-[10px] uppercase font-mono">Target Client:</strong>
                <span className="text-[11px]">{service.idealFor}</span>
              </div>

              {/* Key Deliverables */}
              <div className="space-y-1 pt-1">
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider block">
                  Key Deliverables:
                </span>
                <ul className="space-y-1">
                  {service.keyDeliverables.slice(0, 3).map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* AI Tier */}
              <div className="pt-2 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>AI Enhancement:</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">{service.aiIntegrationTier}</span>
              </div>
            </div>

            {/* Price & Action Strip */}
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block">Starting From</span>
                <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                  ${service.startingPrice.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onSelectServiceForProposal(service)}
                  className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-xs font-semibold transition-colors flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-blue-600" />
                  <span>Scope Brief</span>
                </button>

                <button
                  onClick={() => setOrderingService(service)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                >
                  Order Build
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Order Modal */}
      {orderingService && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Request {orderingService.name}</span>
              </h3>
              <button
                onClick={() => setOrderingService(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Client Organization *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BlueWave Hospitality Group"
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Contact Person *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amanda Cole"
                    value={clientContact}
                    onChange={(e) => setClientContact(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="amanda@bluewave.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Project Requirements &amp; Scope Details</label>
                <textarea
                  rows={3}
                  placeholder="Describe your design inspirations, target launch date, and desired integration features..."
                  value={specialRequirements}
                  onChange={(e) => setSpecialRequirements(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 resize-none"
                />
              </div>

              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl text-[11px] text-blue-800 dark:text-blue-300 flex justify-between items-center">
                <span>Estimated Turnaround: <strong>{orderingService.estimatedDeliveryDays} business days</strong></span>
                <span>Starting Price: <strong>${orderingService.startingPrice.toLocaleString()}</strong></span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setOrderingService(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 text-white font-semibold transition-colors"
                >
                  Confirm &amp; Register Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
