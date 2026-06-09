'use client';

import React from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { Lead, LeadStatus } from '@/types';
import { PIPELINE_STAGES } from '@/types/pipeline';
import { getPriorityColor, formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { 
  Plus, 
  Sparkles, 
  DollarSign, 
  ArrowRight,
  TrendingUp,
  Cpu,
  Layers,
  ChevronRight,
  ArrowLeftRight
} from 'lucide-react';

export function PipelineView() {
  const leads = useCRMStore((state) => state.leads);
  const updateLead = useCRMStore((state) => state.updateLead);

  // Group leads by status
  const leadsByStage = React.useMemo(() => {
    const grouped: Record<string, Lead[]> = {};
    PIPELINE_STAGES.forEach((stage) => {
      grouped[stage.id] = [];
    });
    leads.forEach((lead) => {
      if (grouped[lead.status]) {
        grouped[lead.status].push(lead);
      }
    });
    return grouped;
  }, [leads]);

  // Calculate sum counts and total values
  const columnSummaries = React.useMemo(() => {
    return PIPELINE_STAGES.map((stage) => {
      const stageLeads = leadsByStage[stage.id] || [];
      const count = stageLeads.length;
      const totalValue = stageLeads.reduce((sum, lead) => sum + lead.dealValue, 0);
      return {
        ...stage,
        count,
        totalValue,
      };
    });
  }, [leadsByStage]);

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, stageId: LeadStatus) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain');
    if (leadId) {
      updateLead(leadId, { status: stageId });
    }
  };

  const totalPipelineValue = leads.reduce((sum, l) => sum + l.dealValue, 0);
  const activePipelineValue = leads
    .filter(l => l.status !== 'closed_won' && l.status !== 'closed_lost')
    .reduce((sum, l) => sum + l.dealValue, 0);

  return (
    <div className="flex flex-col h-full w-full p-8 overflow-hidden">
      
      {/* Board Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 shrink-0 select-none text-xs">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">Deals Pipeline</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-0.5">Drag and drop leads to advance stages. Changes synchronize in real-time.</p>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#64748B] font-mono bg-white p-3 rounded-xl border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-[#2563EB]" />
            <span>Active deals:</span>
            <span className="text-[#0F172A] font-bold">{formatCurrency(activePipelineValue)}</span>
          </div>
          <div className="h-3 w-[1px] bg-[#E2E8F0]" />
          <div className="flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-[#64748B]" />
            <span>Total Logged Volume:</span>
            <span className="text-[#0F172A] font-medium">{formatCurrency(totalPipelineValue)}</span>
          </div>
        </div>
      </div>

      {/* Kanban Board Columns Horizontal Scrolling Container */}
      <div className="flex-1 flex gap-4 overflow-x-auto pb-4 scrollbar-thin select-none">
        {columnSummaries.map((stage) => {
          const stageLeads = leadsByStage[stage.id] || [];

          return (
            <div
              key={stage.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage.id)}
              className={cn(
                "w-72 shrink-0 flex flex-col rounded-2xl bg-[#F8FAFC]/60 border border-[#E2E8F0] p-4",
                "hover:bg-[#F8FAFC] hover:shadow-sm transition-all duration-300"
              )}
            >
              {/* Column Title and summaries */}
              <div className="flex justify-between items-center mb-4 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: stage.color }}
                  />
                  <span className="font-bold text-[#0F172A] truncate max-w-[130px]">
                    {stage.label}
                  </span>
                  <span className="px-1.5 py-0.2 text-[8px] font-mono rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] font-bold shrink-0">
                    {stage.count}
                  </span>
                </div>
                <span className="font-mono text-[#64748B] font-bold shrink-0">
                  {formatCurrency(stage.totalValue)}
                </span>
              </div>

              {/* Cards Container */}
              <div className="flex-1 space-y-3 overflow-y-auto pr-1 scrollbar-thin min-h-[250px]">
                {stageLeads.map((lead) => (
                  <motion.div
                    key={lead.id}
                    layoutId={`deal-${lead.id}`}
                    draggable
                    onDragStart={(e: any) => handleDragStart(e, lead.id)}
                    className={cn(
                      "p-4 rounded-xl bg-white border border-[#E2E8F0] cursor-grab active:cursor-grabbing",
                      "hover:border-zinc-350 hover:shadow-[0_8px_20px_rgba(15,23,42,0.04)] transition-all duration-200 group"
                    )}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-[#0F172A] text-xs group-hover:underline truncate max-w-[170px]">
                        {lead.businessName}
                      </span>
                      
                      {/* Priority badge */}
                      <span
                        style={{ color: getPriorityColor(lead.priority) }}
                        className="text-[9px] font-mono capitalize tracking-wider font-bold"
                      >
                        {lead.priority}
                      </span>
                    </div>

                    <p className="text-[10px] text-[#64748B] font-medium truncate mt-1">
                      {lead.fullName}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#E2E8F0]/80 flex justify-between items-center text-[10px] font-mono">
                      <span className="text-[#0F172A] font-bold text-xs">
                        {formatCurrency(lead.dealValue)}
                      </span>

                      {/* AI fit score */}
                      <div className="flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[#F5F7FA] border border-[#E2E8F0] text-[9px] text-[#0F172A]">
                        <Sparkles className="h-2.5 w-2.5 text-amber-500 fill-amber-500" />
                        <span>{lead.aiScore}%</span>
                      </div>
                    </div>

                    {/* Move stage helpers (for accessibility / mobile where drag is hard) */}
                    <div className="hidden group-hover:flex items-center justify-between border-t border-[#E2E8F0] mt-3 pt-2 text-[9px] text-[#64748B] select-none">
                      <span>Quick move:</span>
                      <div className="flex gap-1.5">
                        {PIPELINE_STAGES.findIndex(s => s.id === lead.status) > 0 && (
                          <button
                            onClick={() => {
                              const currIdx = PIPELINE_STAGES.findIndex(s => s.id === lead.status);
                              updateLead(lead.id, { status: PIPELINE_STAGES[currIdx - 1].id });
                            }}
                            className="px-1.5 py-0.2 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] border border-[#E2E8F0] cursor-pointer"
                          >
                            Prev
                          </button>
                        )}
                        {PIPELINE_STAGES.findIndex(s => s.id === lead.status) < PIPELINE_STAGES.length - 1 && (
                          <button
                            onClick={() => {
                              const currIdx = PIPELINE_STAGES.findIndex(s => s.id === lead.status);
                              updateLead(lead.id, { status: PIPELINE_STAGES[currIdx + 1].id });
                            }}
                            className="px-1.5 py-0.2 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] border border-[#E2E8F0] cursor-pointer"
                          >
                            Next
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}

                {stageLeads.length === 0 && (
                  <div className="h-full flex items-center justify-center border border-dashed border-[#E2E8F0] rounded-xl p-8 py-12 text-center text-[10px] font-mono text-[#94A3B8]">
                    Drop deals here
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
