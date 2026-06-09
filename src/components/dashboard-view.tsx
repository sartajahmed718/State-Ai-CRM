'use client';

import React, { useMemo } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { motion, Variants } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  Users,
  DollarSign,
  Cpu,
  Smile,
  Calendar,
  ArrowUpRight,
  Clock,
  Sparkles,
  ChevronRight,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { getStatusColor, getStatusLabel, getPriorityColor } from '@/lib/utils';

const mockRevenueHistory = [
  { month: 'Jan', revenue: 12000, automationRate: 45 },
  { month: 'Feb', revenue: 18500, automationRate: 52 },
  { month: 'Mar', revenue: 24000, automationRate: 68 },
  { month: 'Apr', revenue: 31000, automationRate: 75 },
  { month: 'May', revenue: 46800, automationRate: 84 },
];

export function DashboardView() {
  const leads = useCRMStore((state) => state.leads);
  const tasks = useCRMStore((state) => state.tasks);
  const activities = useCRMStore((state) => state.activities);
  const setActiveTab = useCRMStore((state) => state.setActiveTab);
  const team = useCRMStore((state) => state.team);
  const settings = useCRMStore((state) => state.settings);

  // 1. Calculate KPI Metrics dynamically from Zustand state
  const totalLeads = leads.length;
  
  const closedWonLeads = leads.filter((l) => l.status === 'closed_won');
  const totalRevenue = closedWonLeads.reduce((acc, l) => acc + l.dealValue, 0);

  const closedLostLeads = leads.filter((l) => l.status === 'closed_lost');
  const totalClosed = closedWonLeads.length + closedLostLeads.length;
  const conversionRate = totalClosed > 0 
    ? Math.round((closedWonLeads.length / totalClosed) * 100) 
    : 0;

  const activeAgents = leads.filter((l) => l.status !== 'closed_won' && l.status !== 'closed_lost' && l.aiScore > 70).length;

  // 2. Aggregate Lead Sources
  const sourceCounts: Record<string, number> = {};
  leads.forEach((l) => {
    const src = l.leadSource || 'other';
    sourceCounts[src] = (sourceCounts[src] || 0) + 1;
  });
  
  const sourceChartData = Object.entries(sourceCounts).map(([name, value]) => ({
    name: name.replace('_', ' ').toUpperCase(),
    value,
  })).sort((a, b) => b.value - a.value);

  // Premium Blue/Slate Palette for Inbound Channels
  const COLORS = ['#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE', '#E2E8F0'];

  // 3. Get Recent Activities from all leads
  const allActivities = Object.values(activities)
    .flat()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  // 4. Get Upcoming Meetings
  const upcomingMeetings = tasks
    .filter((t) => t.type === 'meeting' && t.status === 'pending')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 3);

  // 5. Calculate Sales Setter Leaderboard details for TODAY
  const dailyTarget = settings.dailyTargetScore || 50;

  const setterLeaderboard = useMemo(() => {
    // Filter only setters and closers
    const salesTeam = team.filter(m => m.role === 'setter' || m.role === 'closer');
    
    // Calculate start of today in local time
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return salesTeam.map(member => {
      // Filter activities for this user today
      const memberActivities = Object.values(activities)
        .flat()
        .filter(act => act.userId === member.id && new Date(act.createdAt).getTime() >= startOfToday.getTime());

      const calls = memberActivities.filter(a => a.type === 'call').length;
      const emails = memberActivities.filter(a => a.type === 'email').length;
      const whatsapp = memberActivities.filter(a => a.type === 'message' && a.description.toLowerCase().includes('whatsapp')).length;
      const linkedin = memberActivities.filter(a => a.type === 'message' && a.description.toLowerCase().includes('linkedin')).length;

      const memberMeetings = tasks.filter(t => t.type === 'meeting' && t.assignedTo === member.id);
      const meetingsBooked = memberMeetings.filter(t => new Date(t.createdAt).getTime() >= startOfToday.getTime()).length;

      const completedTasks = tasks.filter(t => t.assignedTo === member.id && t.status === 'completed' && t.completedAt && new Date(t.completedAt).getTime() >= startOfToday.getTime()).length;

      // Score: WhatsApp (2pt), Call (2pt), Email (1pt), LinkedIn (2pt), Task Completed (3pt), Meetings Booked (10pt)
      const score = (calls * 2) + (emails * 1) + (whatsapp * 2) + (linkedin * 2) + (completedTasks * 3) + (meetingsBooked * 10);

      // Contacted
      const uniqueContacted = new Set(memberActivities.filter(a => ['call', 'email', 'message'].includes(a.type)).map(a => a.leadId));
      const contactedCount = uniqueContacted.size;
      const assignedCount = leads.filter(l => l.assignedTo === member.id).length;
      const contactRate = assignedCount > 0 ? Math.round((contactedCount / assignedCount) * 100) : 0;

      return {
        ...member,
        score,
        contactRate,
        meetingsBooked,
        completedTasks
      };
    }).sort((a, b) => b.score - a.score);
  }, [team, activities, tasks, leads]);

  // Animation variants
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.04,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 120, damping: 18 } },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-7xl mx-auto"
    >
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-none">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">Workspace Overview</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">Operational nodes online. Agent latency: 12ms.</p>
        </div>
        <button
          onClick={() => setActiveTab('leads')}
          className="flex items-center gap-1.5 px-4 h-9.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] active:scale-95 transition-all select-none cursor-pointer shadow-sm shadow-[#2563EB]/15"
        >
          <span>Ingest New Lead</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {/* Total Leads */}
        <motion.div variants={itemVariants} className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] flex flex-col justify-between h-28 hover:shadow-[0_20px_40px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Total Leads</span>
            <Users className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">{totalLeads}</span>
            <span className="text-[9px] text-[#94A3B8] font-mono mt-1.5 block">Active database nodes</span>
          </div>
        </motion.div>

        {/* Total Revenue */}
        <motion.div variants={itemVariants} className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] flex flex-col justify-between h-28 hover:shadow-[0_20px_40px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">ARR Contracted</span>
            <DollarSign className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">{formatCurrency(totalRevenue)}</span>
            <span className="text-[9px] text-emerald-600 font-mono mt-1.5 block font-bold">+24.5% Monthly Lift</span>
          </div>
        </motion.div>

        {/* Conversion Rate */}
        <motion.div variants={itemVariants} className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] flex flex-col justify-between h-28 hover:shadow-[0_20px_40px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Conversion</span>
            <TrendingUp className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">{conversionRate}%</span>
            <span className="text-[9px] text-[#94A3B8] font-mono mt-1.5 block">Closed-won ratio</span>
          </div>
        </motion.div>

        {/* Active AI Agents */}
        <motion.div variants={itemVariants} className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] flex flex-col justify-between h-28 hover:shadow-[0_20px_40px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">AI Setter Load</span>
            <Cpu className="h-4 w-4 text-[#2563EB] animate-pulse" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">{activeAgents}</span>
            <span className="text-[9px] text-[#64748B] font-mono mt-1.5 block font-medium">Monitoring chats</span>
          </div>
        </motion.div>

        {/* Client Satisfaction */}
        <motion.div variants={itemVariants} className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] flex flex-col justify-between h-28 hover:shadow-[0_20px_40px_rgba(15,23,42,0.06)] hover:border-zinc-300 transition-all duration-300">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Client CSAT</span>
            <Smile className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">98.4%</span>
            <span className="text-[9px] text-emerald-600 font-mono mt-1.5 block font-bold">Stable Sentiment</span>
          </div>
        </motion.div>
      </div>

      {/* Main Charts & Inbound distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Performance Area Chart */}
        <motion.div
          variants={itemVariants}
          className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.06)] lg:col-span-2 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Revenue Pipeline Growth</h3>
              <p className="text-[10px] text-[#64748B] font-medium mt-0.5">Closed Contract ARR history values.</p>
            </div>
            <div className="flex items-center gap-3 text-[9px] font-mono">
              <div className="flex items-center gap-1">
                <div className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                <span className="text-[#64748B]">ARR Contracts</span>
              </div>
            </div>
          </div>

          <div className="h-60 w-full select-none">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockRevenueHistory} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis 
                  dataKey="month" 
                  stroke="#94A3B8" 
                  fontSize={9} 
                  fontFamily="monospace"
                  tickLine={false} 
                />
                <YAxis 
                  stroke="#94A3B8" 
                  fontSize={9} 
                  fontFamily="monospace"
                  tickLine={false} 
                  axisLine={false}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#E2E8F0', color: '#0F172A', fontSize: 10, fontFamily: 'monospace', borderRadius: 8, boxShadow: '0 4px 12px rgba(15,23,42,0.05)' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#2563EB" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Lead Source Analytics Bar Chart */}
        <motion.div
          variants={itemVariants}
          className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.06)] flex flex-col justify-between"
        >
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Lead Acquisition channels</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-0.5">Top performing customer acquisition paths.</p>
          </div>

          <div className="h-60 w-full mt-4 flex items-center justify-center select-none">
            {sourceChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceChartData} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                  <XAxis type="number" stroke="#94A3B8" fontSize={9} fontFamily="monospace" tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#64748B" fontSize={8} fontFamily="monospace" width={80} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#E2E8F0', color: '#0F172A', fontSize: 9, fontFamily: 'monospace', borderRadius: 8 }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={10}>
                    {sourceChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-[#94A3B8] text-xs font-mono">No data logged.</div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Splits Row: High-scoring prospects & Setter Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CRM Leads Visibility Section - Table Summary */}
        <motion.div
          variants={itemVariants}
          className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.06)]"
        >
          <div className="flex justify-between items-center mb-5 select-none">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Top High-scoring Prospects</h3>
              <p className="text-[10px] text-[#64748B] mt-0.5 font-medium">Pipeline leads with high intent AI scores.</p>
            </div>
            <button
              onClick={() => setActiveTab('leads')}
              className="text-[10px] font-mono text-[#2563EB] hover:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View Leads Directory</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[9px] uppercase font-mono tracking-wider text-[#64748B]">
                  <th className="py-2.5 pb-2 font-semibold">Lead Info</th>
                  <th className="py-2.5 pb-2 font-semibold">Company</th>
                  <th className="py-2.5 pb-2 font-semibold">Stage Status</th>
                  <th className="py-2.5 pb-2 font-semibold">Contract</th>
                  <th className="py-2.5 pb-2 text-center font-semibold">AI Fit Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/40">
                {leads.slice(0, 4).map((lead) => (
                  <tr 
                    key={lead.id}
                    onClick={() => { setActiveTab('leads'); }}
                    className="hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                  >
                    <td className="py-3 font-semibold text-[#0F172A] group-hover:text-[#2563EB]">
                      {lead.fullName}
                      <span className="text-[9px] text-[#94A3B8] font-mono font-medium block">{lead.email}</span>
                    </td>
                    <td className="py-3 text-[#64748B] font-medium">{lead.businessName}</td>
                    <td className="py-3">
                      <span
                        style={{ borderColor: `${getStatusColor(lead.status)}33`, color: getStatusColor(lead.status) }}
                        className="px-2 py-0.5 rounded-full border bg-white font-mono text-[9px] uppercase font-semibold inline-block"
                      >
                        {getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="py-3 font-mono font-bold text-[#0F172A]">{formatCurrency(lead.dealValue)}</td>
                    <td className="py-3 text-center">
                      <div className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-[#F5F7FA] border border-[#E2E8F0] text-[9px] font-mono text-[#0F172A]">
                        <Sparkles className="h-2.5 w-2.5 text-amber-500 fill-amber-500" />
                        <span>{lead.aiScore}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Sales Setter Leaderboard Card */}
        <motion.div
          variants={itemVariants}
          className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.06)] flex flex-col justify-between"
        >
          <div className="flex justify-between items-center mb-5 select-none">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Setter Performance</h3>
              <p className="text-[10px] text-[#64748B] mt-0.5 font-medium">Daily productivity leaderboard for sales team.</p>
            </div>
            <button
              onClick={() => setActiveTab('performance')}
              className="text-[10px] font-mono text-[#2563EB] hover:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Detailed Report</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[220px] scrollbar-thin pr-1 flex-1">
            {setterLeaderboard.slice(0, 3).map((emp: any, index: number) => {
              const progressPercent = Math.min(100, Math.round((emp.score / dailyTarget) * 100));

              return (
                <div key={emp.id} className="flex items-center justify-between p-3.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC]/50 transition-colors text-xs font-medium text-[#0F172A]">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#64748B]">#{index + 1}</span>
                    <div className="h-7 w-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono text-[9px] font-bold">
                      {emp.fullName.split(' ').map((n: string)=>n[0]).join('').toUpperCase().substring(0, 2)}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-[#0F172A] text-xs">{emp.fullName}</span>
                      <span className="text-[9px] text-[#64748B] font-mono">Contact Rate: {emp.contactRate}% • Booked: {emp.meetingsBooked}</span>
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end gap-1 font-mono">
                    <span className="text-xs font-bold text-[#0F172A]">{emp.score} pts</span>
                    <div className="w-16 h-1 rounded-full bg-slate-100 overflow-hidden">
                      <div 
                        style={{ width: `${progressPercent}%` }} 
                        className={cn(
                          "h-full transition-all",
                          progressPercent >= 100 ? "bg-emerald-500" : "bg-[#2563EB]"
                        )}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            {setterLeaderboard.length === 0 && (
              <div className="text-center py-12 text-[#94A3B8] font-mono text-xs">
                No active sales profiles.
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Activities & Upcoming Meetings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent System Activity log */}
        <motion.div
          variants={itemVariants}
          className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.06)] flex flex-col justify-between"
        >
          <div className="flex justify-between items-center mb-5 select-none">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Recent Activities</h3>
              <p className="text-[10px] text-[#64748B] font-medium mt-0.5">Audit log of human-agent and system actions.</p>
            </div>
          </div>

          <div className="space-y-4 flex-1">
            {allActivities.map((act) => (
              <div key={act.id} className="flex gap-3 text-xs">
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#F5F7FA] border border-[#E2E8F0] text-[9px] font-mono text-[#64748B] font-bold">
                  {act.type === 'created' ? 'N' : act.type === 'status_change' ? 'S' : act.type === 'note_added' ? 'NT' : 'M'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#0F172A] truncate max-w-[200px]">{act.title}</span>
                    <span className="text-[9px] text-[#94A3B8] font-mono">
                      {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[#64748B] text-[10px] leading-relaxed mt-0.5">{act.description}</p>
                  <span className="text-[9px] font-mono text-[#94A3B8] mt-1 block">Trigger: {act.userName}</span>
                </div>
              </div>
            ))}
            {allActivities.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="h-6 w-6 text-[#94A3B8]" />
                <span className="text-xs text-[#94A3B8] font-mono mt-2">No activity records.</span>
              </div>
            )}
          </div>
        </motion.div>

        {/* Upcoming Meetings Grid */}
        <motion.div
          variants={itemVariants}
          className="p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-[0_10px_30px_rgba(15,23,42,0.06)] flex flex-col justify-between"
        >
          <div className="flex justify-between items-center mb-5 select-none">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Upcoming meetings</h3>
              <p className="text-[10px] text-[#64748B] font-medium mt-0.5">Pre-scheduled demo events and strategy calls.</p>
            </div>
            <button
              onClick={() => setActiveTab('calendar')}
              className="text-[10px] font-mono text-[#2563EB] hover:text-[#3B82F6] hover:underline cursor-pointer"
            >
              Open Calendar
            </button>
          </div>

          <div className="space-y-3 flex-1 justify-center flex flex-col">
            {upcomingMeetings.map((mtg) => (
              <div
                key={mtg.id}
                className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-zinc-300 hover:shadow-sm transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-[#E2E8F0] text-[#64748B]">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#0F172A]">{mtg.title}</h4>
                    <p className="text-[9px] text-[#64748B] mt-0.5">Host: {mtg.assignedName}</p>
                    {mtg.leadName && (
                      <span className="inline-block text-[8px] font-mono bg-white border border-[#E2E8F0] text-[#64748B] px-1.5 py-0.2 rounded mt-1">
                        Client: {mtg.leadName}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right flex flex-col justify-center shrink-0">
                  <span className="text-[10px] font-mono text-[#0F172A] font-bold">
                    {new Date(mtg.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                  <span className="text-[9px] font-mono text-[#64748B] mt-0.5">
                    {new Date(mtg.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            
            {upcomingMeetings.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Sparkles className="h-6 w-6 text-[#94A3B8] animate-pulse" />
                <span className="text-xs text-[#94A3B8] font-mono mt-2">Zero upcoming meetings scheduled.</span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
