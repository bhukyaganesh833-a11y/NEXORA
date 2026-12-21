import React, { useState } from 'react';
import { DivisionId } from '../../types';
import { 
  SlidersHorizontal, 
  RotateCcw, 
  Check, 
  Activity, 
  Cpu, 
  ShieldCheck, 
  Clock, 
  Workflow
} from 'lucide-react';

interface FilterSidebarProps {
  activeDivision: DivisionId;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  selectedCapabilities: string[];
  onToggleCapability: (cap: string) => void;
  onResetFilters: () => void;
  onApplyFilters: () => void;
  budgetRangeMax: number;
  onBudgetRangeChange: (val: number) => void;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  activeDivision,
  selectedStatus,
  onStatusChange,
  selectedCapabilities,
  onToggleCapability,
  onResetFilters,
  onApplyFilters,
  budgetRangeMax,
  onBudgetRangeChange,
}) => {
  // Histogram bar sample heights matching reference chart
  const histogramBars = [25, 40, 35, 60, 45, 80, 100, 75, 90, 65, 85, 55, 30, 45, 50, 70, 85, 40, 20];

  const agentCapabilities = [
    'Autonomous Multi-Turn Triage',
    'Dedicated VPC Peering Subnet',
    'SOC-2 Type II Signed Audit',
    'KMS Client Keys (CMEK)',
    'Sub-450ms p95 Latency SLA',
    'Live Vector Retrieval Ingestion',
  ];

  const internshipFacilities = [
    'Weekly 1-on-1 Mentor Office Hours',
    'Active Learning Pod Assignment',
    'Production Tool Calling Sandboxing',
    'Automated Rubric Evaluation Harness',
    'Capstone Certificate of Completion',
  ];

  const currentFacilities = activeDivision === 'internship' ? internshipFacilities : agentCapabilities;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-6 transition-colors">
      {/* Header: Filters + Reset */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Filters</span>
        </h3>
        <button
          onClick={onResetFilters}
          className="text-xs text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Section 1: Valuation / Points Range with Histogram (Matches reference chart) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {activeDivision === 'internship' ? 'Task Points Weight' : 'Contract Scale ($ USD)'}
          </span>
          <span className="font-mono text-blue-600 dark:text-blue-400 font-bold tabular-nums">
            {activeDivision === 'internship' ? `Up to ${budgetRangeMax} pts` : `Up to $${budgetRangeMax.toLocaleString()}`}
          </span>
        </div>

        {/* Distribution Histogram Visualization */}
        <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
          <div className="flex items-end justify-between gap-1 h-12 px-1 pb-1">
            {histogramBars.map((h, i) => (
              <div
                key={i}
                className="w-1.5 rounded-t-xs bg-blue-300 dark:bg-blue-700/60 hover:bg-blue-600 transition-colors"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <input
            type="range"
            min={activeDivision === 'internship' ? 20 : 10000}
            max={activeDivision === 'internship' ? 150 : 150000}
            step={activeDivision === 'internship' ? 10 : 5000}
            value={budgetRangeMax}
            onChange={(e) => onBudgetRangeChange(Number(e.target.value))}
            className="w-full accent-blue-600 mt-2 cursor-pointer"
          />
        </div>
      </div>

      {/* Section 2: Pipeline / Review Stage */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
          Operating State
        </label>
        <select
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600 cursor-pointer"
        >
          <option value="all">All Records &amp; Stages</option>
          <option value="active">Active In-Progress</option>
          <option value="qualified">Qualified / Under Review</option>
          <option value="completed">Completed / Signed Off</option>
        </select>
      </div>

      {/* Section 3: Facilities / Capabilities Checkboxes (Matches reference) */}
      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
          {activeDivision === 'internship' ? 'Curriculum Features' : 'Architecture Specifications'}
        </label>

        <div className="space-y-2">
          {currentFacilities.map((cap) => {
            const isChecked = selectedCapabilities.includes(cap);
            return (
              <label
                key={cap}
                onClick={() => onToggleCapability(cap)}
                className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none transition-colors"
              >
                <div
                  className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                    isChecked
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850'
                  }`}
                >
                  {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <span className="truncate">{cap}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Bottom Action: Apply Filters (Dark pill button like reference image) */}
      <div className="pt-2">
        <button
          onClick={onApplyFilters}
          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-xs"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );
};
