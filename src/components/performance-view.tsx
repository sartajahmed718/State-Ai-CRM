'use client';

import React, { useState, useMemo } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { AuditLog, User, LeadActivity } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  Users,
  Award,
  TrendingUp,
  Activity,
  Clock,
  ShieldCheck,
  Mail,
  Phone,
  MessageSquare,
  Calendar,
  ChevronRight,
  SlidersHorizontal,
  Search,
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';

export function PerformanceView() {
  const team = useCRMStore((state) => state.team);
  const leads = useCRMStore((state) => state.leads);
  const tasks = useCRMStore((state) => state.tasks);
  const activities = useCRMStore((state) => state.activities);
  const auditLogs = useCRMStore((state) => state.auditLogs);
  const settings = useCRMStore((state) => state.settings);

  // Active View Tab: 'leaderboard' | 'audits' | 'analytics'
  const [activeSubTab, setActiveSubTab] = useState<'leaderboard' | 'audits' | 'analytics'>('leaderboard');

  // Filters State
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [timePeriod, setTimePeriod] = useState<'today' | 'week' | 'month' | 'all'>('all');
  const [searchAuditQuery, setSearchAuditQuery] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('all');

  const dailyTarget = settings.dailyTargetScore || 50;

  // Helper to check if a date falls within the selected time period
  const isWithinPeriod = (dateString: string) => {
    if (timePeriod === 'all') return true;
    const date = new Date(dateString);
    const now = new Date();
    
    // Reset hours to compare calendar days
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (timePeriod === 'today') {
      return date.getTime() >= startOfToday.getTime();
    }
    
    if (timePeriod === 'week') {
      // Last 7 days
      const sevenDaysAgo = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);
      return date.getTime() >= sevenDaysAgo.getTime();
    }
    
    if (timePeriod === 'month') {
      // Last 30 days
      const thirtyDaysAgo = new Date(startOfToday.getTime() - 30 * 24 * 60 * 60 * 1000);
      return date.getTime() >= thirtyDaysAgo.getTime();
    }
    
    return true;
  };

  // 1. Calculate stats per employee dynamically from database logs
  const employeePerformanceList = useMemo(() => {
    // Filter employees if selected
    const filteredTeam = team.filter(m => {
      const matchesEmployee = selectedEmployeeId === 'all' || m.id === selectedEmployeeId;
      const matchesRole = selectedRole === 'all' || m.role === selectedRole;
      return matchesEmployee && matchesRole;
    });

    return filteredTeam.map((member) => {
      // Core assigned leads
      const memberLeads = leads.filter(l => l.assignedTo === member.id);
      const leadsAssigned = memberLeads.length;

      // Filter all activities for this user
      const memberActivities = Object.values(activities)
        .flat()
        .filter(act => act.userId === member.id && isWithinPeriod(act.createdAt));

      // Calculate outreach counts
      const calls = memberActivities.filter(a => a.type === 'call').length;
      const emails = memberActivities.filter(a => a.type === 'email').length;
      const whatsapp = memberActivities.filter(a => a.type === 'message' && a.description.toLowerCase().includes('whatsapp')).length;
      const linkedin = memberActivities.filter(a => a.type === 'message' && a.description.toLowerCase().includes('linkedin')).length;
      const otherMessages = memberActivities.filter(a => a.type === 'message' && !a.description.toLowerCase().includes('whatsapp') && !a.description.toLowerCase().includes('linkedin')).length;
      
      const totalMessages = whatsapp + linkedin + emails + otherMessages;

      // Leads contacted: unique leads with at least one outreach activity
      const uniqueLeadsContacted = new Set(memberActivities.filter(a => ['call', 'email', 'message'].includes(a.type)).map(a => a.leadId));
      const leadsContacted = uniqueLeadsContacted.size;
      const contactRate = leadsAssigned > 0 ? Math.round((leadsContacted / leadsAssigned) * 100) : 0;

      // Meetings Booked
      const memberMeetings = tasks.filter(t => t.type === 'meeting' && t.assignedTo === member.id);
      const meetingsBooked = memberMeetings.filter(t => isWithinPeriod(t.createdAt)).length;

      // Show up rate calculation: outcome != 'No Show' out of completed/missed meetings
      const finishedMeetings = memberMeetings.filter(t => t.status === 'completed' || t.meetingOutcome);
      const noShowMeetings = finishedMeetings.filter(t => t.meetingOutcome === 'No Show').length;
      const showUpRate = finishedMeetings.length > 0 
        ? Math.round(((finishedMeetings.length - noShowMeetings) / finishedMeetings.length) * 100)
        : 100; // default to 100 if no meetings yet

      // Closed Won
      const closedWon = memberLeads.filter(l => l.status === 'closed_won').length;
      const closeRate = leadsAssigned > 0 ? Math.round((closedWon / leadsAssigned) * 100) : 0;

      // Completed Tasks
      const completedTasks = tasks.filter(t => t.assignedTo === member.id && t.status === 'completed' && isWithinPeriod(t.completedAt || t.updatedAt)).length;
      const pendingTasks = tasks.filter(t => t.assignedTo === member.id && t.status !== 'completed').length;

      // Calculate Productivity Score: 
      // Calls (2pt), Emails (1pt), Whatsapp (2pt), LinkedIn (2pt), TaskCompleted (3pt), MeetingsBooked (10pt)
      const productivityScore = (calls * 2) + (emails * 1) + (whatsapp * 2) + (linkedin * 2) + (completedTasks * 3) + (meetingsBooked * 10);

      return {
        ...member,
        leadsAssigned,
        leadsContacted,
        contactRate,
        meetingsBooked,
        showUpRate,
        closeRate,
        calls,
        emails,
        whatsapp,
        linkedin,
        completedTasks,
        pendingTasks,
        productivityScore
      };
    }).sort((a, b) => b.productivityScore - a.productivityScore);
  }, [team, leads, tasks, activities, timePeriod, selectedEmployeeId, selectedRole]);

  // Derive Team Metrics Summaries
  const teamSummaries = useMemo(() => {
    const totalAssigned = employeePerformanceList.reduce((acc, e) => acc + e.leadsAssigned, 0);
    const totalContacted = employeePerformanceList.reduce((acc, e) => acc + e.leadsContacted, 0);
    const totalBooked = employeePerformanceList.reduce((acc, e) => acc + e.meetingsBooked, 0);
    
    const avgContactRate = employeePerformanceList.length > 0 
      ? Math.round(employeePerformanceList.reduce((acc, e) => acc + e.contactRate, 0) / employeePerformanceList.length)
      : 0;
    
    const avgShowUpRate = employeePerformanceList.length > 0
      ? Math.round(employeePerformanceList.reduce((acc, e) => acc + e.showUpRate, 0) / employeePerformanceList.length)
      : 0;

    const avgProductivityScore = employeePerformanceList.length > 0
      ? Math.round(employeePerformanceList.reduce((acc, e) => acc + e.productivityScore, 0) / employeePerformanceList.length)
      : 0;

    const topPerformer = employeePerformanceList.length > 0 ? employeePerformanceList[0] : null;

    return {
      totalAssigned,
      totalContacted,
      totalBooked,
      avgContactRate,
      avgShowUpRate,
      avgProductivityScore,
      topPerformer
    };
  }, [employeePerformanceList]);

  // Aggregate Outreach Data for Charts
  const outreachChartData = useMemo(() => {
    let calls = 0, emails = 0, whatsapp = 0, linkedin = 0;
    employeePerformanceList.forEach(e => {
      calls += e.calls;
      emails += e.emails;
      whatsapp += e.whatsapp;
      linkedin += e.linkedin;
    });

    return [
      { name: 'Phone Calls', value: calls, color: '#2563EB' },
      { name: 'WhatsApp', value: whatsapp, color: '#10B981' },
      { name: 'LinkedIn', value: linkedin, color: '#0A66C2' },
      { name: 'Email', value: emails, color: '#EF4444' }
    ].filter(d => d.value > 0);
  }, [employeePerformanceList]);

  const leaderboardBarChartData = useMemo(() => {
    return employeePerformanceList.slice(0, 5).map(e => ({
      name: e.fullName.split(' ')[0],
      score: e.productivityScore,
      meetings: e.meetingsBooked
    }));
  }, [employeePerformanceList]);

  // 2. Chronological Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesSearch = 
        log.userName.toLowerCase().includes(searchAuditQuery.toLowerCase()) ||
        log.details.toLowerCase().includes(searchAuditQuery.toLowerCase());
      
      const matchesEmployee = selectedEmployeeId === 'all' || log.userId === selectedEmployeeId;
      const matchesAction = auditActionFilter === 'all' || log.action === auditActionFilter;
      const matchesPeriod = isWithinPeriod(log.createdAt);

      return matchesSearch && matchesEmployee && matchesAction && matchesPeriod;
    });
  }, [auditLogs, searchAuditQuery, selectedEmployeeId, auditActionFilter, timePeriod]);

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-7xl mx-auto flex flex-col bg-[#F5F7FA] select-none">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">Sales Team & Performance Tracking</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">
            Real-time daily metrics, leaderboards, productivity scorecards, and audit logs.
          </p>
        </div>

        {/* Dynamic Navigation Tabs */}
        <div className="flex bg-[#F1F5F9] p-1 rounded-xl border border-[#E2E8F0] self-start sm:self-auto">
          <button
            onClick={() => setActiveSubTab('leaderboard')}
            className={cn(
              "px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all",
              activeSubTab === 'leaderboard' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Team Leaderboard
          </button>
          <button
            onClick={() => setActiveSubTab('analytics')}
            className={cn(
              "px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all",
              activeSubTab === 'analytics' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Outreach Channels
          </button>
          <button
            onClick={() => setActiveSubTab('audits')}
            className={cn(
              "px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all",
              activeSubTab === 'audits' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Audit Trail Logs
          </button>
        </div>
      </div>

      {/* Global Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-sm shrink-0">
        <SlidersHorizontal className="h-4 w-4 text-[#94A3B8] shrink-0" />
        
        {/* Employee Filter */}
        <div className="flex flex-col gap-1">
          <select
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 h-9 text-[11px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
          >
            <option value="all">All Employees</option>
            {team.map(member => (
              <option key={member.id} value={member.id}>{member.fullName}</option>
            ))}
          </select>
        </div>

        {/* Team/Role Filter */}
        <div className="flex flex-col gap-1">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 h-9 text-[11px] text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
          >
            <option value="all">All Teams</option>
            <option value="setter">Appointment Setters</option>
            <option value="closer">Sales Closers</option>
            <option value="admin">Administrators</option>
          </select>
        </div>

        {/* Date Filter */}
        <div className="flex bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0] h-9 items-center">
          <button
            onClick={() => setTimePeriod('today')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              timePeriod === 'today' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Today
          </button>
          <button
            onClick={() => setTimePeriod('week')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              timePeriod === 'week' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Weekly
          </button>
          <button
            onClick={() => setTimePeriod('month')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              timePeriod === 'month' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setTimePeriod('all')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              timePeriod === 'all' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Overview Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 shrink-0">
        
        {/* Top Performer Card */}
        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm flex flex-col justify-between h-28 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Top Performer (Week)</span>
            <Award className="h-4 w-4 text-amber-500 fill-amber-100" />
          </div>
          <div>
            <span className="text-sm font-bold text-[#0F172A] block truncate">
              {teamSummaries.topPerformer ? teamSummaries.topPerformer.fullName : 'None'}
            </span>
            <span className="text-[9px] text-[#94A3B8] font-mono mt-1 block">
              Score: {teamSummaries.topPerformer ? teamSummaries.topPerformer.productivityScore : 0} points
            </span>
          </div>
        </div>

        {/* Total Leads Contacted */}
        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm flex flex-col justify-between h-28 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Leads Contacted</span>
            <Users className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">
              {teamSummaries.totalContacted}
            </span>
            <span className="text-[9px] text-[#94A3B8] font-mono mt-1.5 block">
              Out of {teamSummaries.totalAssigned} assigned ({teamSummaries.avgContactRate}% Rate)
            </span>
          </div>
        </div>

        {/* Meetings Booked */}
        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm flex flex-col justify-between h-28 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Meetings Booked</span>
            <Calendar className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">
              {teamSummaries.totalBooked}
            </span>
            <span className="text-[9px] text-emerald-600 font-mono mt-1.5 block font-bold">
              Avg. Show-Up: {teamSummaries.avgShowUpRate}%
            </span>
          </div>
        </div>

        {/* Productivity Average */}
        <div className="p-5 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm flex flex-col justify-between h-28 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start text-[#64748B]">
            <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Avg Team Productivity</span>
            <Activity className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#0F172A] font-mono leading-none block">
              {teamSummaries.avgProductivityScore}
            </span>
            <span className="text-[9px] text-[#94A3B8] font-mono mt-1.5 block">
              Points per setter
            </span>
          </div>
        </div>
      </div>

      {/* Main Tab content */}
      <div className="flex-1 min-h-0">
        
        {/* LEADERBOARD TAB */}
        {activeSubTab === 'leaderboard' && (
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] shadow-sm flex flex-col h-full overflow-hidden">
            {/* Table Header */}
            <div className="px-6 py-4 border-b border-[#E2E8F0] bg-slate-50 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Sales Team Scoreboard</h3>
                <span className="text-[9px] text-[#94A3B8] font-mono mt-0.5 block">Dynamic stats, conversion rates, and activity scores.</span>
              </div>
              <span className="text-[9px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase">
                Active Leaderboard
              </span>
            </div>

            {/* Table Spreadsheet */}
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left text-xs border-collapse relative">
                <thead>
                  <tr className="sticky top-0 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[9px] font-mono uppercase tracking-wider text-[#64748B] select-none z-10">
                    <th className="py-3 px-6">Rank</th>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4 text-center">Leads Assigned</th>
                    <th className="py-3 px-4 text-center">Leads Contacted</th>
                    <th className="py-3 px-4 text-center">Contact Rate</th>
                    <th className="py-3 px-4 text-center">Meetings Booked</th>
                    <th className="py-3 px-4 text-center">Show-Up Rate</th>
                    <th className="py-3 px-4 text-center">Close Rate</th>
                    <th className="py-3 px-4 text-center">Completed Tasks</th>
                    <th className="py-3 px-6 text-right">Productivity Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#0F172A] font-medium">
                  {employeePerformanceList.map((emp, index) => {
                    const progressPercent = Math.min(100, Math.round((emp.productivityScore / dailyTarget) * 100));

                    return (
                      <tr 
                        key={emp.id}
                        className={cn(
                          "hover:bg-[#F8FAFC]/50 transition-colors group",
                          emp.id === useCRMStore.getState().currentUser?.id ? "bg-blue-50/15" : ""
                        )}
                      >
                        <td className="py-4.5 px-6 font-mono text-[10px] text-[#64748B]">
                          {index + 1}
                        </td>
                        <td className="py-4.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono text-[9px] font-bold">
                              {emp.fullName.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2)}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">{emp.fullName}</span>
                              <span className="text-[9px] text-[#64748B] font-mono capitalize">{emp.role}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4.5 px-4 text-center font-mono">{emp.leadsAssigned}</td>
                        <td className="py-4.5 px-4 text-center font-mono">{emp.leadsContacted}</td>
                        <td className="py-4.5 px-4 text-center">
                          <span className={cn(
                            "text-[10px] font-mono px-2 py-0.5 rounded font-bold border",
                            emp.contactRate >= 80 
                              ? "bg-emerald-50 border-emerald-100 text-emerald-700" 
                              : emp.contactRate >= 50
                                ? "bg-blue-50 border-blue-100 text-[#2563EB]"
                                : "bg-red-50 border-red-100 text-red-650"
                          )}>
                            {emp.contactRate}%
                          </span>
                        </td>
                        <td className="py-4.5 px-4 text-center font-mono">{emp.meetingsBooked}</td>
                        <td className="py-4.5 px-4 text-center font-mono text-[10px] font-bold">
                          {emp.showUpRate}%
                        </td>
                        <td className="py-4.5 px-4 text-center font-mono text-[10px] font-bold text-[#2563EB]">
                          {emp.closeRate}%
                        </td>
                        <td className="py-4.5 px-4 text-center font-mono text-[#64748B]">{emp.completedTasks} completed</td>
                        <td className="py-4.5 px-6 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <span className="font-mono text-sm font-bold text-[#0F172A]">{emp.productivityScore} pts</span>
                            {/* Score progress bar */}
                            <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div 
                                style={{ width: `${progressPercent}%` }}
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  progressPercent >= 100 ? "bg-emerald-500" : "bg-[#2563EB]"
                                )}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {employeePerformanceList.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-[#94A3B8] font-mono text-xs">
                        No team member profiles matching current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* OUTREACH ANALYTICS TAB */}
        {activeSubTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            {/* Outreach distribution bar chart */}
            <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono mb-1">Productivity Index (Top 5 Performers)</h3>
                <p className="text-[9px] text-[#94A3B8] font-mono">Scores aggregated dynamically from tasks and lead actions.</p>
              </div>

              <div className="h-64 mt-6">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leaderboardBarChartData}>
                    <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                    <Tooltip cursor={{ fill: '#F1F5F9' }} />
                    <Bar dataKey="score" fill="#2563EB" radius={[4, 4, 0, 0]} name="Productivity Score" />
                    <Bar dataKey="meetings" fill="#10B981" radius={[4, 4, 0, 0]} name="Meetings Booked" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Channels pie chart */}
            <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono mb-1">Outreach Volume Distribution</h3>
                <p className="text-[9px] text-[#94A3B8] font-mono">Channels utilised for setter leads contact today.</p>
              </div>

              <div className="h-48 mt-6">
                {outreachChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={outreachChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {outreachChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-[#94A3B8] font-mono text-xs">
                    No outreach activities logged.
                  </div>
                )}
              </div>

              <div className="space-y-2 mt-4">
                {outreachChartData.map((data, index) => (
                  <div key={index} className="flex justify-between items-center text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: data.color }} />
                      <span className="text-[#64748B]">{data.name}</span>
                    </div>
                    <span className="font-mono text-[#0F172A]">{data.value} outreach logged</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AUDIT TRAILS TAB */}
        {activeSubTab === 'audits' && (
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] shadow-sm flex flex-col h-full overflow-hidden">
            {/* Search toolbar */}
            <div className="px-6 py-4 border-b border-[#E2E8F0] bg-slate-50 flex flex-wrap items-center justify-between gap-4 shrink-0">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">System Audit Trail</h3>
                <span className="text-[9px] text-[#94A3B8] font-mono mt-0.5 block">Chronological audit stream of CRM modifications.</span>
              </div>

              <div className="flex items-center gap-3">
                {/* Action Filter */}
                <select
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                  className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 h-8 text-[10px] text-[#64748B] focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="all">All Actions</option>
                  <option value="login">Logins</option>
                  <option value="logout">Logouts</option>
                  <option value="create_lead">Lead Creations</option>
                  <option value="edit_lead">Lead Reassignments</option>
                  <option value="update_status">Lead Status Updates</option>
                  <option value="complete_task">Task updates</option>
                  <option value="book_meeting">Meeting Bookings</option>
                  <option value="import_leads">CSV Imports</option>
                  <option value="reset_password">Password Updates</option>
                  <option value="settings_change">System Tweaks</option>
                </select>

                {/* Audit Search bar */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.2 h-3.5 w-3.5 text-[#94A3B8]" />
                  <input
                    type="text"
                    placeholder="Search logs details..."
                    value={searchAuditQuery}
                    onChange={(e) => setSearchAuditQuery(e.target.value)}
                    className="w-48 h-8 pl-8 pr-3 text-[10px] text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            </div>

            {/* Audit Logs Trail Spreadsheet */}
            <div className="flex-1 overflow-auto max-h-[500px]">
              <table className="w-full text-left text-xs border-collapse relative">
                <thead>
                  <tr className="sticky top-0 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[9px] font-mono uppercase tracking-wider text-[#64748B] select-none z-10">
                    <th className="py-3 px-6">Timestamp</th>
                    <th className="py-3 px-4">Operator</th>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-6">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#64748B] font-medium font-mono text-[10px]">
                  {filteredAuditLogs.map((log) => {
                    return (
                      <tr key={log.id} className="hover:bg-[#F8FAFC]/40 transition-colors">
                        <td className="py-3.5 px-6 font-bold text-[#0F172A] whitespace-nowrap">
                          {formatDate(log.createdAt)} {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#0F172A]">
                          {log.userName}
                        </td>
                        <td className="py-3.5 px-4 capitalize font-semibold">
                          {log.userRole}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest border",
                            log.action === 'login' && "bg-emerald-50 border-emerald-100 text-emerald-700",
                            log.action === 'logout' && "bg-slate-50 border-slate-200 text-slate-700",
                            log.action === 'create_lead' && "bg-blue-50 border-blue-100 text-[#2563EB]",
                            log.action === 'delete_lead' && "bg-red-50 border-red-100 text-red-650",
                            log.action === 'book_meeting' && "bg-purple-50 border-purple-100 text-purple-700",
                            log.action === 'reset_password' && "bg-amber-50 border-amber-100 text-amber-700"
                          )}>
                            {log.action.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-[#0F172A] font-sans font-normal text-xs">
                          {log.details}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredAuditLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-[#94A3B8] font-mono text-xs">
                        No system audit log events recorded matching current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
