'use client';

import React from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { formatCurrency } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Award,
  Zap,
  Target,
  Clock
} from 'lucide-react';

const funnelStagesData = [
  { stage: '1. Ingested', leads: 10, conversion: 100 },
  { stage: '2. Contacted', leads: 8, conversion: 80 },
  { stage: '3. Demo Done', leads: 6, conversion: 60 },
  { stage: '4. Proposal Out', leads: 4, conversion: 40 },
  { stage: '5. Negotiating', leads: 3, conversion: 30 },
  { stage: '6. Won Deals', leads: 2, conversion: 20 },
];

const revenueForecastData = [
  { month: 'Jun', minExpected: 46800, maxExpected: 46800 },
  { month: 'Jul', minExpected: 52000, maxExpected: 58000 },
  { month: 'Aug', minExpected: 58000, maxExpected: 67000 },
  { month: 'Sep', minExpected: 68000, maxExpected: 79000 },
  { month: 'Oct', minExpected: 75000, maxExpected: 92000 },
  { month: 'Nov', minExpected: 89000, maxExpected: 110000 },
];

const aiAutomationStats = [
  { date: '05/22', avgLatency: 1.4, calls: 420 },
  { date: '05/23', avgLatency: 1.3, calls: 510 },
  { date: '05/24', avgLatency: 1.2, calls: 490 },
  { date: '05/25', avgLatency: 1.1, calls: 620 },
  { date: '05/26', avgLatency: 1.1, calls: 580 },
  { date: '05/27', avgLatency: 1.1, calls: 710 },
  { date: '05/28', avgLatency: 1.0, calls: 890 },
];

const COLORS = ['#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE', '#CBD5E1'];

export function AnalyticsView() {
  const leads = useCRMStore((state) => state.leads);

  // Calculate active leads vs won leads count
  const totalLeads = leads.length;
  const wonCount = leads.filter(l => l.status === 'closed_won').length;
  const lostCount = leads.filter(l => l.status === 'closed_lost').length;
  
  // Pipeline Conversion Rate
  const conversionRate = totalLeads > 0 
    ? Math.round((wonCount / (wonCount + lostCount || 1)) * 100) 
    : 0;

  // Active Deals Contract Value sum
  const activeContractValue = leads
    .filter(l => l.status !== 'closed_won' && l.status !== 'closed_lost')
    .reduce((sum, l) => sum + l.dealValue, 0);

  // Lead Source breakdown for Pie Chart
  const sourceCounts: Record<string, number> = {};
  leads.forEach((l) => {
    sourceCounts[l.leadSource] = (sourceCounts[l.leadSource] || 0) + 1;
  });
  const sourceChartData = Object.entries(sourceCounts).map(([name, value]) => ({
    name: name.replace('_', ' ').toUpperCase(),
    value,
  }));

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-7xl mx-auto flex flex-col select-none bg-[#F5F7FA]">
      
      {/* Title Header */}
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">Performance Reports</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">Aggregate performance graphs and AI metric monitoring.</p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white font-mono text-[10px] text-[#64748B] shadow-sm">
          <Clock className="h-4 w-4 text-[#94A3B8]" />
          <span>Last updated: just now</span>
        </div>
      </div>

      {/* Stats summary banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex items-center gap-2 text-[#64748B]">
            <Target className="h-4 w-4 text-[#2563EB]" />
            <span className="text-[9px] font-mono uppercase tracking-wider font-bold">Conversion Rate</span>
          </div>
          <span className="text-2xl font-bold text-[#0F172A] mt-2 block font-mono leading-none">{conversionRate}%</span>
          <span className="text-[9px] text-[#94A3B8] block font-mono mt-2 font-medium">Won vs Closed deals</span>
        </div>

        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex items-center gap-2 text-[#64748B]">
            <TrendingUp className="h-4 w-4 text-[#2563EB]" />
            <span className="text-[9px] font-mono uppercase tracking-wider font-bold">Forecast ARR (Q2)</span>
          </div>
          <span className="text-2xl font-bold text-[#0F172A] mt-2 block font-mono leading-none">{formatCurrency(activeContractValue * 1.8)}</span>
          <span className="text-[9px] text-emerald-600 block font-mono mt-2 font-bold">+15% expected upside</span>
        </div>

        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex items-center gap-2 text-[#64748B]">
            <Zap className="h-4 w-4 text-[#2563EB]" />
            <span className="text-[9px] font-mono uppercase tracking-wider font-bold">AI Task Success</span>
          </div>
          <span className="text-2xl font-bold text-[#0F172A] mt-2 block font-mono leading-none">92.4%</span>
          <span className="text-[9px] text-[#94A3B8] block font-mono mt-2 font-medium">Autonomous resolution rate</span>
        </div>

        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex items-center gap-2 text-[#64748B]">
            <Award className="h-4 w-4 text-[#2563EB]" />
            <span className="text-[9px] font-mono uppercase tracking-wider font-bold">Win Value</span>
          </div>
          <span className="text-2xl font-bold text-[#0F172A] mt-2 block font-mono leading-none">
            {formatCurrency(leads.filter(l => l.status === 'closed_won').reduce((sum, l) => sum + l.dealValue, 0))}
          </span>
          <span className="text-[9px] text-[#94A3B8] block font-mono mt-2 font-medium">Current closed ARR contracts</span>
        </div>
      </div>

      {/* Detailed Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. Funnel Conversion Bar Chart */}
        <div className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.04)] space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Pipeline Funnel Drop-off</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Stages conversion volume and efficiency rates.</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelStagesData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="stage" stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#E2E8F0', color: '#0F172A', fontSize: 10, fontFamily: 'monospace', borderRadius: 8, boxShadow: '0 4px 12px rgba(15,23,42,0.05)' }} 
                />
                <Bar dataKey="leads" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Expected Revenue Forecast Area Chart */}
        <div className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.04)] space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Revenue Projection Forecast</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Monthly ramp projections showing min/max contract weights.</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueForecastData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMaxForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#E2E8F0', color: '#0F172A', fontSize: 10, fontFamily: 'monospace', borderRadius: 8, boxShadow: '0 4px 12px rgba(15,23,42,0.05)' }} 
                />
                <Area type="monotone" dataKey="maxExpected" stroke="#2563EB" fillOpacity={1} fill="url(#colorMaxForecast)" strokeWidth={2} />
                <Area type="monotone" dataKey="minExpected" stroke="#94A3B8" strokeDasharray="4 4" fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. AI Automation Efficiency (Calls vs Latency) */}
        <div className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.04)] space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">AI Agent Latency & Capacity</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Average execution latency vs number of automated agent responses.</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={aiAutomationStats} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCallsForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#E2E8F0', color: '#0F172A', fontSize: 10, fontFamily: 'monospace', borderRadius: 8, boxShadow: '0 4px 12px rgba(15,23,42,0.05)' }} 
                />
                <Area type="monotone" dataKey="calls" stroke="#2563EB" fillOpacity={1} fill="url(#colorCallsForecast)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Pie Chart: Lead Acquisition Source Distribution */}
        <div className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.04)] space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Lead Sourcing Acquisition</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Sourcing ratios across inbound channels.</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sourceChartData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sourceChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#E2E8F0', color: '#0F172A', fontSize: 10, fontFamily: 'monospace', borderRadius: 8, boxShadow: '0 4px 12px rgba(15,23,42,0.05)' }} 
                />
                <Legend 
                  layout="horizontal" 
                  align="center" 
                  verticalAlign="bottom" 
                  wrapperStyle={{ fontSize: 9, fontFamily: 'monospace', color: '#64748B' }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
}
