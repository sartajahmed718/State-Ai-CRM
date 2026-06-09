'use client';

import React, { useState, useMemo } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';
import { CRMDatabaseService } from '@/lib/db-service';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  CheckCircle2,
  Calendar,
  Sparkles,
  PhoneCall,
  Clock,
  ChevronRight,
  MessageSquare,
  AlertCircle,
  Bookmark,
  CheckCircle,
  Plus,
  Mail,
  Video,
  Activity,
  FileText,
  X,
  Target
} from 'lucide-react';
import { getStatusColor, getStatusLabel, getPriorityColor } from '@/lib/utils';
import { LeadActivity, TaskStatus, Task, TaskType, Priority } from '@/types';

export function SetterDashboard() {
  const currentUser = useCRMStore((state) => state.currentUser);
  const leads = useCRMStore((state) => state.leads);
  const tasks = useCRMStore((state) => state.tasks);
  const activities = useCRMStore((state) => state.activities);
  const settings = useCRMStore((state) => state.settings);
  
  const toggleTask = useCRMStore((state) => state.toggleTask);
  const updateLead = useCRMStore((state) => state.updateLead);
  const addLeadNote = useCRMStore((state) => state.addLeadNote);
  const addTaskUpdate = useCRMStore((state) => state.addTaskUpdate);
  const setActiveTab = useCRMStore((state) => state.setActiveTab);

  // Quick Lead Update Modal State
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [quickStatus, setQuickStatus] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [showStatusForm, setShowStatusForm] = useState(false);

  // Manual Outreach Logger States
  const [loggerLeadId, setLoggerLeadId] = useState('');
  const [logStatusMessage, setLogStatusMessage] = useState('');

  // 1. Calculate Daily Target Score details
  const dailyTarget = settings.dailyTargetScore || 50;

  const todayScore = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Filter activities logged by this user today
    const todaysActivities = Object.values(activities)
      .flat()
      .filter(act => act.userId === currentUser?.id && new Date(act.createdAt).getTime() >= startOfToday.getTime());

    const calls = todaysActivities.filter(a => a.type === 'call').length;
    const emails = todaysActivities.filter(a => a.type === 'email').length;
    const whatsapp = todaysActivities.filter(a => a.type === 'message' && a.description.toLowerCase().includes('whatsapp')).length;
    const linkedin = todaysActivities.filter(a => a.type === 'message' && a.description.toLowerCase().includes('linkedin')).length;

    // Filter tasks completed today
    const completedTasks = tasks.filter(
      t => t.assignedTo === currentUser?.id && 
           t.status === 'completed' && 
           t.completedAt && 
           new Date(t.completedAt).getTime() >= startOfToday.getTime()
    ).length;

    // Filter meetings created today (booked today)
    const meetingsBooked = tasks.filter(
      t => t.type === 'meeting' && 
           t.assignedTo === currentUser?.id && 
           new Date(t.createdAt).getTime() >= startOfToday.getTime()
    ).length;

    // Weights: WhatsApp (2pt), Call (2pt), Email (1pt), LinkedIn (2pt), Task Completed (3pt), Meeting Booked (10pt)
    return (calls * 2) + (emails * 1) + (whatsapp * 2) + (linkedin * 2) + (completedTasks * 3) + (meetingsBooked * 10);
  }, [activities, tasks, currentUser]);

  const percentage = Math.min(100, Math.round((todayScore / dailyTarget) * 100));
  const strokeDashoffset = 251.2 - (251.2 * percentage) / 100;

  // 2. Filter Lists for Setter Homepage Dashboard View
  const todayTasksList = useMemo(() => {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    
    return tasks.filter(t => 
      t.status !== 'completed' && 
      t.type !== 'follow_up' && 
      t.type !== 'call' && 
      t.type !== 'meeting' && 
      new Date(t.dueDate).getTime() <= endOfToday.getTime()
    );
  }, [tasks]);

  const todayFollowUpsList = useMemo(() => {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    return tasks.filter(t => 
      t.status !== 'completed' && 
      (t.type === 'follow_up' || t.type === 'call') && 
      new Date(t.dueDate).getTime() <= endOfToday.getTime()
    );
  }, [tasks]);

  const todayMeetingsList = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    return tasks.filter(t => 
      t.type === 'meeting' && 
      new Date(t.dueDate).getTime() >= startOfToday.getTime() && 
      new Date(t.dueDate).getTime() <= endOfToday.getTime()
    );
  }, [tasks]);

  const recentLeadActivities = useMemo(() => {
    return Object.values(activities)
      .flat()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [activities]);

  // 3. Quick Action handlers
  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadId) return;

    if (quickStatus) {
      await updateLead(selectedLeadId, { status: quickStatus as any });
    }
    if (quickNote) {
      await addLeadNote(selectedLeadId, currentUser!.id, currentUser!.fullName, quickNote);
    }

    setSelectedLeadId(null);
    setQuickStatus('');
    setQuickNote('');
    setShowStatusForm(false);
  };

  const handleLogOutreach = async (type: 'call' | 'whatsapp' | 'linkedin' | 'email') => {
    if (!loggerLeadId) {
      setLogStatusMessage('Please select a lead first.');
      setTimeout(() => setLogStatusMessage(''), 3000);
      return;
    }

    const lead = leads.find(l => l.id === loggerLeadId);
    if (!lead) return;

    let activityType: 'call' | 'email' | 'message' = 'call';
    let title = '';
    let description = '';

    if (type === 'call') {
      activityType = 'call';
      title = 'Outbound Phone Call';
      description = `Setter completed manual outbound phone call to ${lead.fullName}.`;
    } else if (type === 'email') {
      activityType = 'email';
      title = 'Outbound Email Sent';
      description = `Setter sent manual email to ${lead.fullName} (${lead.email}).`;
    } else if (type === 'whatsapp') {
      activityType = 'message';
      title = 'WhatsApp Outreach Sent';
      description = `Setter logged WhatsApp outreach message to ${lead.fullName}.`;
    } else if (type === 'linkedin') {
      activityType = 'message';
      title = 'LinkedIn Outreach Sent';
      description = `Setter logged LinkedIn message sent to ${lead.fullName}.`;
    }

    // Insert activity (manual logging)
    const newAct: LeadActivity = {
      id: `act-${generateId()}`,
      leadId: loggerLeadId,
      userId: currentUser!.id,
      userName: currentUser!.fullName,
      type: activityType,
      title,
      description,
      isAutoTracked: false, // prepared db structure support
      createdAt: new Date().toISOString()
    };

    await CRMDatabaseService.insertActivity(newAct);
    
    // Update lead's last contacted timestamp & change stage from new to contacted
    await updateLead(loggerLeadId, { 
      lastContacted: new Date().toISOString(), 
      status: lead.status === 'new' ? 'contacted' : lead.status 
    });

    setLoggerLeadId('');
    setLogStatusMessage(`Logged ${type} outreach successfully! (+${type === 'email' ? 1 : 2} pts)`);
    setTimeout(() => setLogStatusMessage(''), 4000);
  };

  const selectedLead = leads.find(l => l.id === selectedLeadId);

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-7xl mx-auto flex flex-col bg-[#F5F7FA] select-none">
      
      {/* Page Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Setter Workspace Node
          </h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">
            Hi, {currentUser?.fullName || 'Setter'}. Operational dashboards consolidated below.
          </p>
        </div>
        
        <button
          onClick={() => setActiveTab('leads')}
          className="flex items-center gap-1.5 px-4 h-9.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] active:scale-95 transition-all cursor-pointer shadow-sm shadow-[#2563EB]/15"
        >
          <span>Leads Directory</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Top Section: Score Progress Wheel & Outreach Logger */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 shrink-0">
        
        {/* Progress Gauge */}
        <div className="lg:col-span-1 p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm flex items-center gap-6 justify-center">
          <div className="relative flex items-center justify-center">
            <svg className="w-24 h-24 transform -rotate-90 select-none">
              <circle
                cx="48"
                cy="48"
                r="40"
                className="stroke-slate-100"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="48"
                cy="48"
                r="40"
                className="stroke-[#2563EB] transition-all duration-500 ease-out"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray="251.2"
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-base font-bold text-[#0F172A] font-mono">{percentage}%</span>
              <span className="text-[8px] text-[#64748B] font-mono font-bold uppercase">{todayScore}/{dailyTarget} pts</span>
            </div>
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Daily Target Progress</h3>
            <p className="text-[10px] text-[#64748B] leading-snug">
              Complete outreaches and tasks to fill your productivity goal for today.
            </p>
            <span className="text-[9px] font-mono font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded block w-max mt-2">
              WhatsApp (2pt) • Call (2pt) • Task (3pt)
            </span>
          </div>
        </div>

        {/* Outreach Logger Panel */}
        <div className="lg:col-span-2 p-6 rounded-[20px] bg-white border border-[#E2E8F0] shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center pb-2">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Manual Outreach Logger</h3>
              <p className="text-[9px] text-[#64748B] font-mono mt-0.5">Quick-log outreach completed outside CRM channels.</p>
            </div>
            {logStatusMessage && (
              <span className="text-[9px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 font-bold animate-pulse">
                {logStatusMessage}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
            <select
              value={loggerLeadId}
              onChange={(e) => setLoggerLeadId(e.target.value)}
              className="w-full sm:flex-1 h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] text-xs focus:outline-none focus:border-[#2563EB]"
            >
              <option value="">Select a prospect to log contact...</option>
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.fullName} ({lead.businessName})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
              <button
                onClick={() => handleLogOutreach('call')}
                className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#2563EB] hover:bg-blue-50/10 text-xs font-bold text-[#0F172A] hover:text-[#2563EB] transition-all cursor-pointer"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Call</span>
              </button>
              <button
                onClick={() => handleLogOutreach('whatsapp')}
                className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#10B981] hover:bg-emerald-50/10 text-xs font-bold text-[#0F172A] hover:text-[#10B981] transition-all cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </button>
              <button
                onClick={() => handleLogOutreach('linkedin')}
                className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0A66C2] hover:bg-blue-50/10 text-xs font-bold text-[#0F172A] hover:text-[#0A66C2] transition-all cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>LinkedIn</span>
              </button>
              <button
                onClick={() => handleLogOutreach('email')}
                className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#EF4444] hover:bg-red-50/10 text-xs font-bold text-[#0F172A] hover:text-[#EF4444] transition-all cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Email</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Main Split Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        
        {/* Column 1: Today's Schedule & Action Lists */}
        <div className="space-y-6 overflow-y-auto pr-1">
          
          {/* Today's Meetings */}
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm space-y-4">
            <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Meetings Today</h3>
                <span className="text-[9px] text-[#94A3B8] font-mono mt-0.5 block">Scheduled demo calls.</span>
              </div>
              <span className="text-[9px] font-mono font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                {todayMeetingsList.length} Active
              </span>
            </div>

            <div className="space-y-3 max-h-[160px] overflow-y-auto scrollbar-thin pr-1">
              {todayMeetingsList.map((mtg) => (
                <div key={mtg.id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/40 hover:bg-white transition-all space-y-2">
                  <div className="flex justify-between items-start gap-1">
                    <span className="font-bold text-[#0F172A] text-[11px] truncate max-w-[130px]">{mtg.title}</span>
                    <span className="text-[9px] font-mono text-[#2563EB] bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                      {new Date(mtg.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {mtg.googleMeetLink && (
                    <a
                      href={mtg.googleMeetLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[9px] font-mono text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      <Video className="h-3 w-3 shrink-0" />
                      <span className="truncate">Google Meet: Join</span>
                    </a>
                  )}
                </div>
              ))}
              {todayMeetingsList.length === 0 && (
                <div className="text-center py-6 text-[#94A3B8] font-mono text-xs flex flex-col items-center justify-center">
                  <Calendar className="h-6 w-6 text-[#CBD5E1] mb-1" />
                  <span>No strategy demos scheduled.</span>
                </div>
              )}
            </div>
          </div>

          {/* Today's Tasks Checklist */}
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm space-y-4">
            <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Today's Tasks</h3>
                <span className="text-[9px] text-[#94A3B8] font-mono mt-0.5 block">General checklists due.</span>
              </div>
              <span className="text-[9px] font-mono font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                {todayTasksList.length} Pending
              </span>
            </div>

            <div className="space-y-3 max-h-[160px] overflow-y-auto scrollbar-thin pr-1">
              {todayTasksList.map((task) => (
                <div key={task.id} className="flex items-start gap-2.5 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/40">
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="p-0.5 rounded hover:bg-[#F1F5F9] text-[#94A3B8] hover:text-[#2563EB] cursor-pointer mt-0.5 shrink-0"
                  >
                    <CheckCircle className="h-4 w-4 text-[#CBD5E1] hover:text-[#2563EB]" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="text-[11px] font-bold text-[#0F172A] block truncate">{task.title}</span>
                    <span className="text-[9px] font-mono text-[#94A3B8] block">{task.leadName || 'Internal'}</span>
                  </div>
                </div>
              ))}
              {todayTasksList.length === 0 && (
                <div className="text-center py-6 text-[#94A3B8] font-mono text-xs flex flex-col items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500 mb-1" />
                  <span className="text-emerald-700 font-bold">Tasks cleared!</span>
                </div>
              )}
            </div>
          </div>

          {/* Today's Follow-ups */}
          <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm space-y-4">
            <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Today's Follow-ups</h3>
                <span className="text-[9px] text-[#94A3B8] font-mono mt-0.5 block">Call back reminders.</span>
              </div>
              <span className="text-[9px] font-mono font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                {todayFollowUpsList.length} Due
              </span>
            </div>

            <div className="space-y-3 max-h-[160px] overflow-y-auto scrollbar-thin pr-1">
              {todayFollowUpsList.map((task) => (
                <div key={task.id} className="flex items-start gap-2.5 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/40">
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="p-0.5 rounded hover:bg-[#F1F5F9] text-[#94A3B8] hover:text-[#2563EB] cursor-pointer mt-0.5 shrink-0"
                  >
                    <CheckCircle className="h-4 w-4 text-[#CBD5E1] hover:text-[#2563EB]" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="text-[11px] font-bold text-[#0F172A] block truncate">{task.title}</span>
                    <span className="text-[9px] font-mono text-[#2563EB] font-bold bg-blue-50 border border-blue-100 px-1.5 py-0.2 rounded block w-max">
                      {task.leadName}
                    </span>
                  </div>
                </div>
              ))}
              {todayFollowUpsList.length === 0 && (
                <div className="text-center py-6 text-[#94A3B8] font-mono text-xs flex flex-col items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500 mb-1" />
                  <span className="text-emerald-700 font-bold">Follow-ups cleared!</span>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Column 2: Assigned Leads Queue */}
        <div className="lg:col-span-1 bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm flex flex-col h-full overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 shrink-0">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">Assigned Prospects</h3>
              <span className="text-[9px] text-[#94A3B8] font-mono mt-0.5 block">Leads exclusively routed to you.</span>
            </div>
            <span className="text-[9px] font-mono font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
              {leads.length} Prospects
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto scrollbar-thin flex-1 mt-4 pr-1">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/40 hover:bg-white hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-3 text-xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-[#0F172A]">{lead.fullName}</span>
                    <span 
                      className="px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-wider border shrink-0"
                      style={{ 
                        backgroundColor: `${getStatusColor(lead.status)}10`, 
                        borderColor: `${getStatusColor(lead.status)}30`, 
                        color: getStatusColor(lead.status) 
                      }}
                    >
                      {getStatusLabel(lead.status)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-mono text-[#64748B]">
                    <span className="truncate max-w-[130px] font-semibold">{lead.businessName}</span>
                    <span className="text-[#2563EB] font-bold">{formatCurrency(lead.dealValue)}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2.5 border-t border-[#E2E8F0]/60 gap-2 shrink-0">
                  <span className="text-[9px] font-mono text-[#94A3B8]">Fit Score: {lead.aiScore}%</span>
                  <button
                    onClick={() => {
                      setSelectedLeadId(lead.id);
                      setQuickStatus(lead.status);
                      setShowStatusForm(true);
                    }}
                    className="h-7 px-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] text-[10px] font-mono text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    Update Stage
                  </button>
                </div>
              </div>
            ))}

            {leads.length === 0 && (
              <div className="text-center py-12 text-[#94A3B8] font-mono text-xs flex flex-col items-center justify-center h-full">
                <Bookmark className="h-7 w-7 text-[#CBD5E1] mb-2" />
                <span>No assigned leads.</span>
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Recent Activity Stream */}
        <div className="lg:col-span-1 bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm flex flex-col h-full overflow-hidden">
          <div className="border-b border-[#E2E8F0] pb-3 shrink-0">
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">My Lead Activities</h3>
            <p className="text-[9px] text-[#94A3B8] font-mono mt-0.5">Timeline of recent client outreaches and comments.</p>
          </div>

          <div className="space-y-4 overflow-y-auto scrollbar-thin flex-1 mt-4 pr-1">
            {recentLeadActivities.map((act) => (
              <div key={act.id} className="flex gap-3 text-xs leading-relaxed border-l-2 border-[#E2E8F0] pl-4 py-1 relative ml-1.5">
                <div className="absolute -left-1.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#2563EB] border-2 border-white" />
                
                <div className="flex-1 space-y-0.5">
                  <div className="flex justify-between items-center text-[10px] font-mono text-[#94A3B8]">
                    <span className="font-bold text-[#0F172A]">{act.title}</span>
                    <span>{formatDate(act.createdAt)}</span>
                  </div>
                  <p className="text-[11px] text-[#64748B]">{act.description}</p>
                  <span className="text-[8px] text-[#94A3B8] font-mono block mt-1 uppercase font-semibold">
                    Agent: {act.userName}
                  </span>
                </div>
              </div>
            ))}

            {recentLeadActivities.length === 0 && (
              <div className="text-center py-10 text-[#94A3B8] font-mono text-xs h-full flex items-center justify-center">
                <span>No activity timeline logs recorded.</span>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Quick Stage Update Modal Dialog */}
      {showStatusForm && selectedLead && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white border border-[#E2E8F0] w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex h-14 items-center justify-between px-6 border-b border-[#E2E8F0] bg-slate-50">
              <span className="font-bold text-[#0F172A] text-sm">
                Quick Update: {selectedLead.fullName}
              </span>
              <button
                onClick={() => {
                  setSelectedLeadId(null);
                  setShowStatusForm(false);
                }}
                className="text-xs text-[#64748B] hover:text-[#0F172A] font-mono font-bold bg-[#F1F5F9] px-2 py-1 rounded cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleQuickSubmit} className="p-6 space-y-4 text-xs text-[#0F172A]">
              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Update Lead Status</label>
                <select
                  value={quickStatus}
                  onChange={(e) => setQuickStatus(e.target.value)}
                  className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="new">New Lead</option>
                  <option value="contacted">Contacted</option>
                  <option value="interested">Interested</option>
                  <option value="demo_scheduled">Demo Scheduled</option>
                  <option value="proposal_sent">Proposal Sent</option>
                  <option value="follow_up">Follow Up Stage</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="closed_won">Closed Won</option>
                  <option value="closed_lost">Closed Lost</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Append Call/Meeting Note</label>
                <textarea
                  placeholder="Record summary details of contact..."
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  rows={3}
                  className="rounded-lg bg-white border border-[#E2E8F0] p-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] resize-none font-sans"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLeadId(null);
                    setShowStatusForm(false);
                  }}
                  className="h-9 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#2563EB]/15"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Update Prospect</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
