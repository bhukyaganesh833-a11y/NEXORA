import React, { useRef } from 'react';
import { StorageService } from '../../services/storage';
import { Bot, Download, Upload, Shield, CheckCircle2 } from 'lucide-react';

interface FooterProps {
  onRefreshData: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onRefreshData }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = React.useState<string | null>(null);

  const handleExport = () => {
    const json = StorageService.exportFullSnapshot();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexora-ai-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = StorageService.importSnapshot(content);
      if (success) {
        setImportMessage('Platform state restored successfully.');
        onRefreshData();
      } else {
        setImportMessage('Failed to import backup file.');
      }
      setTimeout(() => setImportMessage(null), 4000);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs py-8 transition-colors mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-slate-900 dark:text-white text-sm">nexora.ai</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              We transform business ideas into practical digital solutions. Specializing in AI-powered software, intelligent AI agents, web &amp; Android apps, custom solutions, and automation.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-purple-600 dark:text-purple-400 font-medium">
              <Shield className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Building Smarter Digital Solutions. 🚀</span>
            </div>
          </div>

          {/* AI Agent Division Links */}
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs mb-3 uppercase tracking-wider font-mono">
              AI Agent Division
            </h4>
            <ul className="space-y-2 text-xs">
              <li>Inbound Customer Enquiries &amp; Triage</li>
              <li>Enterprise CRM &amp; Lead Pipeline</li>
              <li>Autonomous Agent Architecture Catalog</li>
              <li>AI Sales Assistance &amp; Copilot</li>
              <li>Technical Project Handovers &amp; SLAs</li>
            </ul>
          </div>

          {/* Student Internship Division Links */}
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs mb-3 uppercase tracking-wider font-mono">
              Student Internship Division
            </h4>
            <ul className="space-y-2 text-xs">
              <li>Specialized Apprenticeship Tracks</li>
              <li>Autonomous Ops &amp; Vector Pods</li>
              <li>Staff AI Mentorship &amp; Office Hours</li>
              <li>Sprint Milestones &amp; Capstone Tasks</li>
              <li>Code Reviews &amp; Calibrated Rubrics</li>
            </ul>
          </div>

          {/* Data Controls & Backup */}
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-xs mb-3 uppercase tracking-wider font-mono">
              Data Management &amp; Backup
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
              Export real enquiries, CRM leads, student applications, and feedback evaluations to local JSON.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExport}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-medium shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Export JSON</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-medium shadow-2xs"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Restore JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
            {importMessage && (
              <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {importMessage}
              </p>
            )}
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()} NEXORA AI Inc. All rights reserved. Zero synthetic records policy enforced.</p>
          <div className="flex items-center gap-4">
            <span>Enterprise Security</span>
            <span aria-hidden="true">·</span>
            <span>Gemini 2.5 Flash Proxy</span>
            <span aria-hidden="true">·</span>
            <span>TypeScript Certified</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
