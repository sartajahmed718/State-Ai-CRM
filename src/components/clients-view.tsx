'use client';

import React, { useState } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { Lead } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Building,
  DollarSign,
  Calendar,
  Layers,
  CheckSquare,
  MessageSquare,
  Sparkles,
  ExternalLink,
  ChevronDown,
  TrendingUp,
  Cpu,
  Clock,
  Check
} from 'lucide-react';

export function ClientsView() {
  const leads = useCRMStore((state) => state.leads);
  const notes = useCRMStore((state) => state.notes);
  const activities = useCRMStore((state) => state.activities);

  // Filter leads that are closed_won (which represents Clients)
  const clients = React.useMemo(() => {
    return leads.filter((l) => l.status === 'closed_won');
  }, [leads]);

  // Selected client for details drawer/view
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    clients.length > 0 ? clients[0].id : null
  );

  const selectedClient = React.useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || null;
  }, [clients, selectedClientId]);

  // Project milestones mock data (client-specific checklist)
  const clientMilestones: Record<string, { label: string; checked: boolean }[]> = {
    'lead-8': [
      { label: 'EHR Database Schemas Sync', checked: true },
      { label: 'OpenAI Enterprise Key Ingestion', checked: true },
      { label: 'Agent Core System Prompt Fine-tuning', checked: true },
      { label: 'Custom Middleware SAP Webhook Integration', checked: false },
      { label: 'Staff Testing & Onboarding Discovery', checked: false },
      { label: 'Production Launch & DNS Mapping', checked: false },
    ],
    'lead-9': [
      { label: 'WooCommerce Store API integration', checked: true },
      { label: 'Product catalog indexing & vector embedding', checked: true },
      { label: 'Recommender Widget styling customization', checked: true },
      { label: 'Deployment on staging environment', checked: true },
      { label: 'Production Go-Live and metrics dashboard link', checked: true },
    ]
  };

  const currentMilestones = selectedClient ? (clientMilestones[selectedClient.id] || [
    { label: 'Client Discovery & Ingestion Checklist', checked: true },
    { label: 'API Keys Ingestion and Webhook Setup', checked: false },
    { label: 'System Architecture Mapping', checked: false },
    { label: 'AI Agent Prompt Setup', checked: false },
    { label: 'Go-Live Deployment', checked: false },
  ]) : [];

  const completedMilestones = currentMilestones.filter(m => m.checked).length;
  const progressPercent = currentMilestones.length > 0
    ? Math.round((completedMilestones / currentMilestones.length) * 100)
    : 0;

  const totalMRR = clients.reduce((sum, c) => sum + c.dealValue, 0);

  return (
    <div className="flex h-full w-full overflow-hidden select-none bg-white">
      
      {/* Sidebar List of Clients */}
      <div className="w-80 border-r border-[#E2E8F0] bg-[#F8FAFC]/60 flex flex-col shrink-0 overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex justify-between items-center bg-white">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase font-mono tracking-wider">Active Clients</h3>
            <p className="text-[9px] text-[#64748B] font-mono mt-0.5">Total: {clients.length} SLA Nodes</p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-[#2563EB] font-mono">{formatCurrency(totalMRR)}/mo</span>
            <span className="text-[8px] text-[#94A3B8] block font-mono mt-0.5 uppercase tracking-wider font-bold">MRR</span>
          </div>
        </div>

        {/* Client Rows list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
          {clients.map((client) => {
            const isSelected = selectedClientId === client.id;
            return (
              <button
                key={client.id}
                onClick={() => setSelectedClientId(client.id)}
                className={cn(
                  "w-full p-3.5 rounded-xl text-left transition-all border flex flex-col gap-1.5",
                  isSelected
                    ? "bg-white border-[#2563EB]/40 shadow-sm text-[#0F172A]"
                    : "bg-transparent border-transparent text-[#64748B] hover:text-[#0F172A] hover:bg-white"
                )}
              >
                <div className="flex justify-between items-start">
                  <span className="font-bold text-xs truncate max-w-[170px]">{client.businessName}</span>
                  <span className="text-[8px] font-mono font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full uppercase tracking-wider">
                    SLA Active
                  </span>
                </div>
                <p className="text-[10px] text-[#94A3B8] truncate">{client.fullName}</p>
                <div className="mt-2.5 flex justify-between items-center text-[10px] font-mono">
                  <span className="font-bold text-[#0F172A]">{formatCurrency(client.dealValue)}/mo</span>
                  <span className="text-[#94A3B8] font-semibold">{client.industry}</span>
                </div>
              </button>
            );
          })}
          {clients.length === 0 && (
            <div className="text-center py-12 text-[#94A3B8] font-mono text-xs">
              No clients closed. Ingest leads via closed_won status.
            </div>
          )}
        </div>
      </div>

      {/* Main Details Panel */}
      <div className="flex-1 flex flex-col overflow-y-auto p-8 bg-[#F5F7FA] scrollbar-thin">
        {selectedClient ? (
          <motion.div
            key={selectedClient.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 max-w-4xl mx-auto w-full"
          >
            {/* Header info */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#E2E8F0] pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <Building className="h-4.5 w-4.5 text-[#2563EB]" />
                  <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">{selectedClient.businessName}</h2>
                </div>
                <p className="text-[11px] text-[#64748B] mt-1 font-semibold">
                  Primary Contact: <span className="text-[#0f172a]">{selectedClient.fullName}</span> • {selectedClient.email}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 font-mono text-[9px] font-bold uppercase tracking-wider">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  SLA Monitoring Active
                </span>
                {selectedClient.website && (
                  <a
                    href={selectedClient.website}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:border-zinc-350 transition-colors shadow-sm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Invoices, MRR & SLA metrics cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm">
                <span className="text-[#94A3B8] font-mono text-[8px] uppercase block font-bold tracking-wider">Contract MRR</span>
                <span className="text-xl font-bold text-[#0F172A] font-mono mt-1.5 block">{formatCurrency(selectedClient.dealValue)}</span>
                <span className="text-[9px] text-[#94A3B8] block font-mono mt-0.5">Recurring billing node</span>
              </div>
              <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm">
                <span className="text-[#94A3B8] font-mono text-[8px] uppercase block font-bold tracking-wider">Invoice status</span>
                <span className="text-xl font-bold text-[#2563EB] flex items-center gap-1.5 mt-1.5">
                  Paid <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <span className="text-[9px] text-[#94A3B8] block font-mono mt-0.5">Next invoice: {formatDate('2026-06-25')}</span>
              </div>
              <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm">
                <span className="text-[#94A3B8] font-mono text-[8px] uppercase block font-bold tracking-wider">Active Instances</span>
                <span className="text-xl font-bold text-[#0F172A] font-mono mt-1.5 block">
                  {selectedClient.id === 'lead-8' ? '3 AI Agents' : '1 AI Agent'}
                </span>
                <span className="text-[9px] text-[#2563EB] block font-mono mt-0.5 font-bold">100% SLA Availability</span>
              </div>
            </div>

            {/* Milestones checklist & Deployment stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Project milestones progress */}
              <div className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-[#E2E8F0] pb-2">
                  <div className="flex items-center gap-1.5">
                    <CheckSquare className="h-4.5 w-4.5 text-[#2563EB]" />
                    <span className="text-xs font-bold text-[#0F172A] uppercase font-mono tracking-wider">Milestones checklist</span>
                  </div>
                  <span className="text-[10px] font-bold font-mono text-[#64748B]">{progressPercent}%</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-[#F1F5F9] h-1 rounded-full overflow-hidden">
                  <div 
                    style={{ width: `${progressPercent}%` }} 
                    className="bg-[#2563EB] h-full transition-all duration-500" 
                  />
                </div>

                {/* Checkbox item rows */}
                <div className="space-y-3 pt-2 text-xs">
                  {currentMilestones.map((milestone, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className={cn(
                        "h-4 w-4 rounded border flex items-center justify-center transition-colors shrink-0",
                        milestone.checked 
                          ? "bg-[#2563EB] border-[#2563EB] text-white" 
                          : "bg-white border-[#E2E8F0] text-transparent"
                      )}>
                        {milestone.checked && <Check className="h-2.5 w-2.5 shrink-0 stroke-[3]" />}
                      </div>
                      <span className={cn(
                        "font-semibold text-xs",
                        milestone.checked ? "text-[#94A3B8] line-through" : "text-[#0F172A]"
                      )}>
                        {milestone.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Running Agent performance Diagnostics */}
              <div className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm space-y-4">
                <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
                  <Cpu className="h-4.5 w-4.5 text-[#2563EB]" />
                  <span className="text-xs font-bold text-[#0F172A] uppercase font-mono tracking-wider">AI Operations Diagnostic</span>
                </div>

                <div className="space-y-3.5 text-[11px] font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-[#64748B]">API Invocations (24h):</span>
                    <span className="text-[#0F172A] font-bold">{selectedClient.id === 'lead-8' ? '12,492 calls' : '1,920 calls'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#64748B]">Monthly Token Weight:</span>
                    <span className="text-[#0F172A]">1.8M tokens</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#64748B]">Model Latency Avg:</span>
                    <span className="text-[#0F172A]">1.2 seconds</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#64748B]">Resolve Success Rate:</span>
                    <span className="text-emerald-600 font-bold">99.98%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#64748B]">CRM Webhook Scenarios:</span>
                    <span className="text-[#2563EB] font-bold">Connected</span>
                  </div>
                </div>

                <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-[9px] text-[#64748B] italic font-mono leading-relaxed mt-2">
                  Model diagnosis: Memory vector caches warm. Zero API queue backlog.
                </div>
              </div>
            </div>

            {/* Communication log summary */}
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
                <MessageSquare className="h-4.5 w-4.5 text-[#64748B]" />
                <span className="text-xs font-bold text-[#0F172A] uppercase font-mono tracking-wider">Clients Timeline Logs</span>
              </div>

              <div className="space-y-4 pt-1.5 text-xs text-[#64748B]">
                {(activities[selectedClient.id] || []).slice(0, 3).map((act) => (
                  <div key={act.id} className="flex gap-3 leading-relaxed">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white border border-[#E2E8F0] text-[9px] font-mono text-[#64748B] font-bold">
                      S
                    </div>
                    <div>
                      <div className="flex gap-1.5 font-medium">
                        <span className="font-bold text-[#0F172A]">{act.title}</span>
                        <span className="text-[#94A3B8]">by {act.userName}</span>
                      </div>
                      <p className="text-[#64748B] mt-0.5">{act.description}</p>
                      <span className="text-[9px] font-mono text-[#94A3B8] mt-1 block">
                        {formatDate(act.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
                {(activities[selectedClient.id] || []).length === 0 && (
                  <div className="text-center py-4 text-[#94A3B8] font-mono text-[10px]">
                    No activity logs recorded.
                  </div>
                )}
              </div>
            </div>

          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center text-[#94A3B8] font-mono text-xs">
            <Building className="h-8 w-8 text-[#E2E8F0] mb-2" />
            <span>Select active client nodes from sidebar list.</span>
          </div>
        )}
      </div>

    </div>
  );
}
