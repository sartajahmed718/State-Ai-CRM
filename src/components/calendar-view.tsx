'use client';

import React, { useState, useMemo } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { Task } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  Clock,
  Plus,
  User,
  X,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Sparkles
} from 'lucide-react';

export function CalendarView() {
  const currentUser = useCRMStore((state) => state.currentUser);
  const tasks = useCRMStore((state) => state.tasks);
  const leads = useCRMStore((state) => state.leads);
  const team = useCRMStore((state) => state.team);
  const addMeeting = useCRMStore((state) => state.addMeeting);
  const updateTask = useCRMStore((state) => state.updateTask);
  const updateLead = useCRMStore((state) => state.updateLead);
  
  // Set current month to May 2026 (based on local time)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(4); // May (0-indexed)

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Selected Day for meeting display & scheduling
  const [selectedDay, setSelectedDay] = useState<number | null>(28); // Default to today: 28th
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  // Outcome Modal State
  const [selectedMeetingForOutcome, setSelectedMeetingForOutcome] = useState<Task | null>(null);
  
  // Outcome Form state
  const [outcomeForm, setOutcomeForm] = useState({
    meetingType: 'discovery' as 'demo' | 'discovery' | 'consultation' | 'follow_up',
    meetingOutcome: 'pending' as 'Interested' | 'Follow-up Required' | 'Proposal Sent' | 'Not Interested' | 'No Show' | 'Closed Won' | 'Closed Lost' | 'pending',
    googleMeetLink: '',
    meetingNotes: ''
  });

  // New Meeting Form
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    description: '',
    time: '10:00',
    leadId: '',
    assignedTo: 'user-2', // Default: Sarah Chen
    meetingType: 'discovery' as 'demo' | 'discovery' | 'consultation' | 'follow_up'
  });

  React.useEffect(() => {
    if (selectedMeetingForOutcome) {
      setOutcomeForm({
        meetingType: selectedMeetingForOutcome.meetingType || 'discovery',
        meetingOutcome: selectedMeetingForOutcome.meetingOutcome || 'pending',
        googleMeetLink: selectedMeetingForOutcome.googleMeetLink || '',
        meetingNotes: selectedMeetingForOutcome.meetingNotes || ''
      });
    }
  }, [selectedMeetingForOutcome]);

  const handleOutcomeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeetingForOutcome) return;

    const outcome = outcomeForm.meetingOutcome;
    
    // Complete the task if outcome is NOT pending
    const isFinished = outcome !== 'pending';
    const status = isFinished ? 'completed' : 'pending';
    const completedAt = isFinished ? new Date().toISOString() : undefined;

    await updateTask(selectedMeetingForOutcome.id, {
      meetingType: outcomeForm.meetingType,
      meetingOutcome: outcome,
      googleMeetLink: outcomeForm.googleMeetLink,
      meetingNotes: outcomeForm.meetingNotes,
      status,
      completedAt
    });

    // If meeting is associated with a lead, sync the lead status based on the outcome
    if (selectedMeetingForOutcome.leadId) {
      let nextLeadStatus = '';
      if (outcome === 'Closed Won') nextLeadStatus = 'closed_won';
      else if (outcome === 'Closed Lost') nextLeadStatus = 'closed_lost';
      else if (outcome === 'Proposal Sent') nextLeadStatus = 'proposal_sent';
      else if (outcome === 'Interested') nextLeadStatus = 'interested';
      else if (outcome === 'Follow-up Required') nextLeadStatus = 'follow_up';
      else if (outcome === 'No Show') nextLeadStatus = 'contacted';

      if (nextLeadStatus) {
        await updateLead(selectedMeetingForOutcome.leadId, {
          status: nextLeadStatus as any,
          googleMeetLink: outcomeForm.googleMeetLink,
          meetingNotes: outcomeForm.meetingNotes,
          meetingStatus: outcome === 'No Show' ? 'cancelled' : (outcome === 'pending' ? 'pending' : 'completed')
        });
      }
    }

    setSelectedMeetingForOutcome(null);
  };

  // Generate calendar days for current month
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    const days = [];
    
    // Add empty slots for days before the 1st of the month
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null, date: null });
    }
    
    // Add month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        day: d,
        date: dateString
      });
    }
    
    return days;
  }, [currentYear, currentMonth]);

  // Filter meetings (tasks of type 'meeting') in this month
  const monthMeetings = useMemo(() => {
    return tasks.filter((t) => {
      if (t.type !== 'meeting') return false;
      const date = new Date(t.dueDate);
      return date.getFullYear() === currentYear && date.getMonth() === currentMonth;
    });
  }, [tasks, currentYear, currentMonth]);

  // Group meetings by day number
  const meetingsByDay = useMemo(() => {
    const grouped: Record<number, Task[]> = {};
    monthMeetings.forEach((meeting) => {
      const date = new Date(meeting.dueDate);
      const d = date.getDate();
      if (!grouped[d]) grouped[d] = [];
      grouped[d].push(meeting);
    });
    return grouped;
  }, [monthMeetings]);

  const selectedDateMeetings = useMemo(() => {
    if (selectedDay === null) return [];
    return meetingsByDay[selectedDay] || [];
  }, [selectedDay, meetingsByDay]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
    setSelectedDay(null);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingForm.title || !selectedDay) return;

    const lead = leads.find(l => l.id === meetingForm.leadId);
    
    // Assemble the ISO date
    const isoDateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}T${meetingForm.time}:00.000Z`;

    addMeeting({
      title: meetingForm.title,
      description: meetingForm.description,
      dueDate: isoDateString,
      leadId: meetingForm.leadId || undefined,
      leadName: lead?.fullName || undefined,
      assignedTo: meetingForm.assignedTo,
      priority: 'high',
      createdBy: currentUser?.id || 'user-1',
      meetingType: meetingForm.meetingType,
      meetingOutcome: 'pending'
    });

    // Reset Form & close
    setMeetingForm({
      title: '',
      description: '',
      time: '10:00',
      leadId: '',
      assignedTo: 'user-2',
      meetingType: 'discovery'
    });
    setIsScheduleOpen(false);
  };

  return (
    <div className="flex h-full w-full overflow-hidden select-none bg-[#F5F7FA]">
      
      {/* Calendar Grid Section */}
      <div className="flex-1 flex flex-col p-8 overflow-hidden">
        {/* Month Header toggle controls */}
        <div className="flex justify-between items-center mb-6 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">Calendar Directory</h2>
            <p className="text-[10px] text-[#64748B] font-mono mt-1">Strategy sessions scheduled for client accounts.</p>
          </div>

          <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-[#E2E8F0] shadow-sm">
            <button
              onClick={handlePrevMonth}
              className="p-1 rounded hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] transition-all cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-[#0F172A] tracking-tight w-28 text-center font-mono select-none">
              {monthNames[currentMonth]} {currentYear}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1 rounded hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] transition-all cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Calendar Monthly Grid */}
        <div className="flex-1 border border-[#E2E8F0] bg-white rounded-[20px] shadow-[0_10px_30px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col min-h-[300px]">
          {/* Days of the Week Header */}
          <div className="grid grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC] text-center font-mono text-[9px] text-[#64748B] uppercase tracking-widest py-3 shrink-0">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 flex-1 divide-x divide-y divide-[#E2E8F0] bg-transparent">
            {calendarDays.map((slot, index) => {
              const hasMeetings = slot.day ? !!meetingsByDay[slot.day] : false;
              const isSelected = slot.day === selectedDay;
              const dayMeetings = slot.day ? meetingsByDay[slot.day] || [] : [];
              
              // Highlight today (May 28, 2026)
              const isToday = currentYear === 2026 && currentMonth === 4 && slot.day === 28;

              return (
                <div
                  key={index}
                  onClick={() => slot.day && setSelectedDay(slot.day)}
                  className={cn(
                    "p-3 transition-all flex flex-col justify-between cursor-pointer min-h-[60px] relative overflow-hidden",
                    slot.day ? "hover:bg-[#F8FAFC]" : "bg-[#F8FAFC]/40 cursor-default",
                    isSelected ? "bg-blue-50/40" : ""
                  )}
                >
                  <div className="flex justify-between items-center select-none">
                    {slot.day && (
                      <span className={cn(
                        "text-xs font-mono font-bold leading-none w-6 h-6 flex items-center justify-center rounded-full transition-all",
                        isToday 
                          ? "bg-[#2563EB] text-white font-extrabold shadow-sm shadow-[#2563EB]/25" 
                          : isSelected 
                            ? "bg-blue-100 text-[#2563EB]" 
                            : "text-[#64748B]"
                      )}>
                        {slot.day}
                      </span>
                    )}

                    {/* Blue dot indicator for meetings */}
                    {hasMeetings && !isSelected && (
                      <div className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-pulse shrink-0" />
                    )}
                  </div>

                  {/* List tiny meeting blocks if space permits */}
                  {slot.day && dayMeetings.length > 0 && (
                    <div className="mt-3 space-y-1 hidden md:block">
                      {dayMeetings.slice(0, 2).map((mtg) => (
                        <div
                          key={mtg.id}
                          className="px-2 py-0.5 rounded bg-slate-55 border border-[#E2E8F0] text-[9px] font-mono text-[#0F172A] truncate max-w-full font-semibold"
                        >
                          {mtg.title}
                        </div>
                      ))}
                      {dayMeetings.length > 2 && (
                        <div className="text-[8px] font-mono text-[#94A3B8] pl-1 font-semibold">
                          +{dayMeetings.length - 2} more
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detail & Scheduling Sidebar panel */}
      <div className="w-80 border-l border-[#E2E8F0] bg-white flex flex-col shrink-0 overflow-y-auto p-6 space-y-6 scrollbar-thin select-none">
        {selectedDay ? (
          <>
            {/* Header */}
            <div className="border-b border-[#E2E8F0] pb-4 flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase font-mono tracking-wider">
                  Agenda
                </h3>
                <span className="text-[10px] text-[#64748B] font-mono mt-1 block">
                  {monthNames[currentMonth]} {selectedDay}, {currentYear}
                </span>
              </div>
              <button
                onClick={() => setIsScheduleOpen(true)}
                className="p-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-[#3B82F6] transition-colors cursor-pointer shadow-sm shadow-[#2563EB]/15"
                title="Book Meeting"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Selected Date Meetings lists */}
            <div className="space-y-4 flex-1 overflow-y-auto scrollbar-thin">
              {selectedDateMeetings.map((mtg) => (
                <div
                  key={mtg.id}
                  className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all duration-200 space-y-3"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-[#0F172A] text-xs leading-snug">{mtg.title}</span>
                    <span className="text-[9px] font-mono text-[#64748B] shrink-0 bg-[#F1F5F9] px-1.5 py-0.5 rounded">
                      {new Date(mtg.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  
                  {mtg.description && (
                    <p className="text-[11px] text-[#64748B] leading-relaxed font-normal">{mtg.description}</p>
                  )}

                  <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5 text-[10px] font-mono text-[#64748B]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
                      <span>Duration: 30 mins discovery</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-[#94A3B8]" />
                      <span>Host: {mtg.assignedName}</span>
                    </div>
                    {mtg.leadName && (
                      <div className="flex items-center gap-1.5">
                        <Bookmark className="h-3.5 w-3.5 text-[#94A3B8]" />
                        <span className="text-[#2563EB] font-medium">Prospect: {mtg.leadName}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider font-mono border",
                      mtg.meetingOutcome === 'Closed Won' && "bg-emerald-50 border-emerald-100 text-emerald-700",
                      mtg.meetingOutcome === 'Closed Lost' && "bg-red-50 border-red-100 text-red-700",
                      mtg.meetingOutcome === 'No Show' && "bg-amber-50 border-amber-100 text-amber-700",
                      (mtg.meetingOutcome === 'pending' || !mtg.meetingOutcome) ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-blue-50 border-blue-100 text-[#2563EB]"
                    )}>
                      Outcome: {mtg.meetingOutcome || 'pending'}
                    </span>
                    <button
                      onClick={() => setSelectedMeetingForOutcome(mtg)}
                      className="px-2 h-6 rounded bg-slate-100 hover:bg-slate-250 text-[#0F172A] text-[9px] font-bold font-mono transition-colors cursor-pointer border border-[#E2E8F0]"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}

              {selectedDateMeetings.length === 0 && (
                <div className="text-center py-16 text-[#94A3B8] font-mono text-xs flex flex-col items-center justify-center">
                  <CalendarDays className="h-8 w-8 text-[#CBD5E1] mb-2" />
                  <span>No meetings today.</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-[#94A3B8] font-mono text-xs">
            <CalendarDays className="h-8 w-8 text-[#CBD5E1] mb-2" />
            <span>Select a day to view agenda or schedule a session.</span>
          </div>
        )}
      </div>

      {/* Schedule Meeting Modal Drawer Dialog */}
      <AnimatePresence>
        {isScheduleOpen && selectedDay && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white border border-[#E2E8F0] w-full max-w-md rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex h-14 items-center justify-between px-6 border-b border-[#E2E8F0] bg-slate-50">
                <span className="font-bold text-[#0F172A] text-sm">
                  Schedule Demo Session (Day {selectedDay})
                </span>
                <button
                  onClick={() => setIsScheduleOpen(false)}
                  className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleScheduleSubmit} className="p-6 space-y-4 text-xs text-[#0F172A]">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Meeting Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Discovery call / Technical architect demo"
                    value={meetingForm.title}
                    onChange={(e) => setMeetingForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Agenda Description</label>
                  <textarea
                    placeholder="Provide details on what will be covered..."
                    value={meetingForm.description}
                    onChange={(e) => setMeetingForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="rounded-lg bg-white border border-[#E2E8F0] p-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Start Time</label>
                    <input
                      type="time"
                      value={meetingForm.time}
                      onChange={(e) => setMeetingForm(prev => ({ ...prev, time: e.target.value }))}
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                    />
                  </div>
                  
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Assign Host</label>
                    <select
                      value={meetingForm.assignedTo}
                      onChange={(e) => setMeetingForm(prev => ({ ...prev, assignedTo: e.target.value }))}
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                    >
                      {team.map(member => (
                        <option key={member.id} value={member.id}>{member.fullName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Meeting Type</label>
                  <select
                    value={meetingForm.meetingType}
                    onChange={(e) => setMeetingForm(prev => ({ ...prev, meetingType: e.target.value as any }))}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  >
                    <option value="discovery">Discovery Call</option>
                    <option value="demo">Demo Session</option>
                    <option value="consultation">Consultation</option>
                    <option value="follow_up">Follow-Up Call</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Associate Lead/Client</label>
                  <select
                    value={meetingForm.leadId}
                    onChange={(e) => setMeetingForm(prev => ({ ...prev, leadId: e.target.value }))}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  >
                    <option value="">No linked lead (General meeting)</option>
                    {leads.map(lead => (
                      <option key={lead.id} value={lead.id}>
                        {lead.businessName} ({lead.fullName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setIsScheduleOpen(false)}
                    className="h-9 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#2563EB]/15"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Book Session</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Log Outcome Modal Dialog */}
      <AnimatePresence>
        {selectedMeetingForOutcome && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white border border-[#E2E8F0] w-full max-w-md rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex h-14 items-center justify-between px-6 border-b border-[#E2E8F0] bg-slate-50">
                <span className="font-bold text-[#0F172A] text-sm">
                  Log Meeting Outcome
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMeetingForOutcome(null)}
                  className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleOutcomeSubmit} className="p-6 space-y-4 text-xs text-[#0F172A]">
                <div className="p-3 bg-slate-50 border border-[#E2E8F0] rounded-lg">
                  <h4 className="font-bold text-[#0F172A] text-[11px] truncate">{selectedMeetingForOutcome.title}</h4>
                  <p className="text-[9px] text-[#64748B] font-mono mt-1">
                    Client: {selectedMeetingForOutcome.leadName || 'General meeting'}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Meeting Type</label>
                  <select
                    value={outcomeForm.meetingType}
                    onChange={(e) => setOutcomeForm(prev => ({ ...prev, meetingType: e.target.value as any }))}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="discovery">Discovery Call</option>
                    <option value="demo">Demo Session</option>
                    <option value="consultation">Consultation</option>
                    <option value="follow_up">Follow-Up Call</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Structured Outcome</label>
                  <select
                    value={outcomeForm.meetingOutcome}
                    onChange={(e) => setOutcomeForm(prev => ({ ...prev, meetingOutcome: e.target.value as any }))}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="pending">Pending</option>
                    <option value="Interested">Interested</option>
                    <option value="Follow-up Required">Follow-up Required</option>
                    <option value="Proposal Sent">Proposal Sent</option>
                    <option value="Not Interested">Not Interested</option>
                    <option value="No Show">No Show</option>
                    <option value="Closed Won">Closed Won</option>
                    <option value="Closed Lost">Closed Lost</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Google Meet Link</label>
                  <input
                    type="url"
                    placeholder="https://meet.google.com/abc-defg-hij"
                    value={outcomeForm.googleMeetLink}
                    onChange={(e) => setOutcomeForm(prev => ({ ...prev, googleMeetLink: e.target.value }))}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Discussion / Outcome Notes</label>
                  <textarea
                    placeholder="Record notes from discussion..."
                    value={outcomeForm.meetingNotes}
                    onChange={(e) => setOutcomeForm(prev => ({ ...prev, meetingNotes: e.target.value }))}
                    rows={3}
                    className="rounded-lg bg-white border border-[#E2E8F0] p-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setSelectedMeetingForOutcome(null)}
                    className="h-9 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#2563EB]/15"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Save Outcome</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
