import React, { useState } from 'react';
import { ProductItem } from '../../types';
import { 
  Bot, 
  Cpu, 
  ShieldCheck, 
  Layers, 
  Search, 
  CheckCircle2, 
  ArrowRight, 
  Zap,
  Server,
  X
} from 'lucide-react';

interface ProductCatalogProps {
  products: ProductItem[];
  onSelectForProposal: (product: ProductItem) => void;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  onSelectForProposal,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeModalProduct, setActiveModalProduct] = useState<ProductItem | null>(null);

  const categories = ['All', 'Autonomous Agents', 'Cognitive Engines', 'Enterprise Infrastructure', 'API & Gateway'];

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.capabilities.some((c) => c.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: ProductItem['category']) => {
    switch (category) {
      case 'Autonomous Agents':
        return <Bot className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'Cognitive Engines':
        return <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      case 'Enterprise Infrastructure':
        return <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'API & Gateway':
        return <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Autonomous AI Product &amp; Architecture Catalog</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Production-grade autonomous agents, cognitive synthesis pipelines, and security guardrail specifications.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by agent name, capability, or tech stack..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* Categories Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Cards Grid matching reference cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((prod) => (
          <div
            key={prod.id}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-blue-400/80 rounded-2xl p-6 flex flex-col justify-between transition-all space-y-5 shadow-xs hover:shadow-md"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-full bg-slate-100 dark:bg-slate-800">
                    {getCategoryIcon(prod.category)}
                  </div>
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                      {prod.category}
                    </span>
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-bold">
                      {prod.tag}
                    </span>
                  </div>
                </div>

                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold">
                  {prod.deploymentMode}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-sans">{prod.name}</h3>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{prod.description}</p>

              {/* Capabilities Checklist */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                  Core Architectural Capabilities:
                </span>
                {prod.capabilities.map((cap, i) => (
                  <div key={i} className="flex items-start gap-2 text-slate-700 dark:text-slate-300 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </div>
                ))}
              </div>

              {/* Architecture Badges (Rendered as clean unboxed text) */}
              <div className="pt-2 text-[11px] text-slate-400 flex items-center flex-wrap gap-1">
                <span className="font-mono text-slate-500">Tech Stack:</span>
                {prod.techStack.map((tech, idx) => (
                  <React.Fragment key={tech}>
                    <span className="text-slate-700 dark:text-slate-300">{tech}</span>
                    {idx < prod.techStack.length - 1 && <span aria-hidden="true" className="text-slate-400">·</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Bottom Meta & Action */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Monthly Base Tier</span>
                  <span className="text-slate-900 dark:text-white font-bold tabular-nums text-sm">
                    ${prod.monthlyBasePrice.toLocaleString()}<span className="text-xs font-normal text-slate-400">/mo</span>
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[10px]">SLA Guarantee</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                    {prod.slaTier.split('/')[0]}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveModalProduct(prod)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  Blueprint Specs
                </button>

                <button
                  onClick={() => onSelectForProposal(prod)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <span>Build Proposal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Blueprint Detail Modal */}
      {activeModalProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                  Product Blueprint: {activeModalProduct.id}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{activeModalProduct.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{activeModalProduct.category} · {activeModalProduct.deploymentMode}</p>
              </div>
              <button
                onClick={() => setActiveModalProduct(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block font-mono">System Description</span>
                <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">{activeModalProduct.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-400 text-[11px] block font-mono">SLA Guarantee</span>
                  <p className="text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">{activeModalProduct.slaTier}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-400 text-[11px] block font-mono">Token Unit Economics</span>
                  <p className="text-blue-600 dark:text-blue-400 mt-1 font-mono text-[11px] font-semibold">{activeModalProduct.tokenPricing}</p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block font-mono mb-2">Capabilities Validation</span>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  {activeModalProduct.capabilities.map((c, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setActiveModalProduct(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const p = activeModalProduct;
                  setActiveModalProduct(null);
                  onSelectForProposal(p);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <span>Draft AI Sales Proposal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
