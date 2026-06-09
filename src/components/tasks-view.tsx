'use client';

import React, { useState, useMemo } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { TaskType, Priority, TaskStatus } from '@/types';
import { getPriorityColor, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ListTodo,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  User,
  Users,
  SlidersHorizontal,
  X,
  Sparkles,
  CalendarDays,
  Clock,
  MessageSquare,
  FileText
} from 'lucide-react';
import { TASK_TYPE_OPTIONS, PRIORITY_OPTIONS } from '@/lib/constants';

export function TasksView() {
  const currentUser = useCRMStore((state) => state.currentUser);
  const tasks = useCRMStore((state) => state.tasks);
  const team = useCRMStore((state) => state.team);
  const leads = useCRMStore((state) => state.leads);
  const addTask = useCRMStore((state) => state.addTask);
  const toggleTask = useCRMStore((state) => state.toggleTask);
  const deleteTask = useCRMStore((state) => state.deleteTask);
  const addTaskUpdate = useCRMStore((state) => state.addTaskUpdate);
  const adminUpdateTask = useCRMStore((state) => state.adminUpdateTask);

  // Filters State
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [assignedFilter, setAssignedFilter] = useState<string>('all');

  // Task Details Drawer States
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [nextTaskStatus, setNextTaskStatus] = useState<TaskStatus | ''>('');

  // Admin edit fields
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState<TaskType>('follow_up');
  const [editPriority, setEditPriority] = useState<Priority>('medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [editAssignedTo, setEditAssignedTo] = useState('');
  const [editLeadId, setEditLeadId] = useState('');

  const selectedTask = useMemo(() => tasks.find(t => t.id === selectedTaskId), [tasks, selectedTaskId]);

  React.useEffect(() => {
    if (selectedTask) {
      setEditTitle(selectedTask.title);
      setEditDescription(selectedTask.description || '');
      setEditType(selectedTask.type);
      setEditPriority(selectedTask.priority);
      setEditDueDate(selectedTask.dueDate ? selectedTask.dueDate.substring(0, 16) : '');
      setEditAssignedTo(selectedTask.assignedTo || '');
      setEditLeadId(selectedTask.leadId || '');
      setNewNoteText('');
      setNextTaskStatus('');
    }
  }, [selectedTask]);

  const handleAdminSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId || !selectedTask) return;
    
    const lead = leads.find(l => l.id === editLeadId);
    
    await adminUpdateTask(selectedTaskId, {
      title: editTitle,
      description: editDescription,
      type: editType,
      priority: editPriority,
      dueDate: new Date(editDueDate).toISOString(),
      assignedTo: editAssignedTo,
      leadId: editLeadId || undefined,
      leadName: lead ? lead.fullName : undefined
    });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId || !newNoteText) return;
    
    await addTaskUpdate(
      selectedTaskId, 
      newNoteText, 
      nextTaskStatus ? (nextTaskStatus as TaskStatus) : undefined
    );
    setNewNoteText('');
    setNextTaskStatus('');
  };

  // Quick Add Form States
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    type: 'follow_up' as TaskType,
    priority: 'medium' as Priority,
    dueDate: '2026-05-29T12:00:00.000Z',
    leadId: '',
    assignedTo: 'user-1', // Default: Admin
  });

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewTask((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return;

    const lead = leads.find((l) => l.id === newTask.leadId);

    addTask({
      title: newTask.title,
      description: newTask.description,
      type: newTask.type,
      priority: newTask.priority,
      dueDate: new Date(newTask.dueDate).toISOString(),
      leadId: newTask.leadId || undefined,
      leadName: lead?.fullName || undefined,
      assignedTo: newTask.assignedTo,
      createdBy: currentUser?.id || 'user-1'
    });

    // Reset Form & Close
    setNewTask({
      title: '',
      description: '',
      type: 'follow_up',
      priority: 'medium',
      dueDate: '2026-05-29T12:00:00.000Z',
      leadId: '',
      assignedTo: 'user-1',
    });
    setIsQuickAddOpen(false);
  };

  // Filtered tasks lists
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesStatus = 
        statusFilter === 'all' || 
        (statusFilter === 'pending' && t.status !== 'completed') || 
        (statusFilter === 'completed' && t.status === 'completed');

      const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
      const matchesType = typeFilter === 'all' || t.type === typeFilter;
      const matchesAssigned = assignedFilter === 'all' || t.assignedTo === assignedFilter;

      return matchesStatus && matchesPriority && matchesType && matchesAssigned;
    });
  }, [tasks, statusFilter, priorityFilter, typeFilter, assignedFilter]);

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'follow_up': return 'Follow-Up';
      case 'call': return 'Call';
      case 'meeting': return 'Meeting';
      case 'email': return 'Email';
      case 'demo': return 'Demo Session';
      case 'proposal': return 'Proposal Review';
      default: return 'Task';
    }
  };

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-5xl mx-auto flex flex-col bg-[#F5F7FA]">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 select-none">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">System Checklist</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">Actions scheduled for customer and pipeline updates.</p>
        </div>

        <button
          onClick={() => setIsQuickAddOpen(prev => !prev)}
          className="flex items-center gap-1.5 px-4 h-9.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-all select-none cursor-pointer self-start md:self-auto shadow-sm shadow-[#2563EB]/15"
        >
          <Plus className="h-4 w-4" />
          <span>Add Task Node</span>
        </button>
      </div>

      {/* Quick Add Form Drawer */}
      <AnimatePresence>
        {isQuickAddOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-white rounded-[20px] border border-[#E2E8F0] text-xs text-[#0F172A] shrink-0 shadow-sm"
          >
            <form onSubmit={handleSubmitTask} className="p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-[#E2E8F0] pb-3">
                <span className="font-bold text-[#0F172A] text-sm">Schedule Action Node</span>
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Task Title</label>
                  <input
                    type="text"
                    name="title"
                    placeholder="e.g. Call Rajesh to confirm GHL integration"
                    value={newTask.title}
                    onChange={handleFormChange}
                    required
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Description / Instruction</label>
                  <input
                    type="text"
                    name="description"
                    placeholder="Provide clear steps for follow-up"
                    value={newTask.description}
                    onChange={handleFormChange}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Action Type</label>
                  <select
                    name="type"
                    value={newTask.type}
                    onChange={handleFormChange}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  >
                    {TASK_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Priority</label>
                  <select
                    name="priority"
                    value={newTask.priority}
                    onChange={handleFormChange}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Due Date & Time</label>
                  <input
                    type="datetime-local"
                    name="dueDate"
                    value={newTask.dueDate.substring(0, 16)} // slice to match datetime-local format
                    onChange={(e) => setNewTask(prev => ({ ...prev, dueDate: new Date(e.target.value).toISOString() }))}
                    required
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Assignee</label>
                  <select
                    name="assignedTo"
                    value={newTask.assignedTo}
                    onChange={handleFormChange}
                    className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                  >
                    {team.map((member) => (
                      <option key={member.id} value={member.id}>{member.fullName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Associate Lead/Client (Optional)</label>
                <select
                  name="leadId"
                  value={newTask.leadId}
                  onChange={handleFormChange}
                  className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/25"
                >
                  <option value="">No linked lead (General agency internal task)</option>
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
                  onClick={() => setIsQuickAddOpen(false)}
                  className="h-9 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#2563EB]/15"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Book Task</span>
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm select-none shrink-0">
        <SlidersHorizontal className="h-4 w-4 text-[#94A3B8] shrink-0" />
        
        {/* Status filters */}
        <div className="flex bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0]">
          <button
            onClick={() => setStatusFilter('all')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              statusFilter === 'all' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter('pending')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              statusFilter === 'pending' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Pending
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={cn(
              "px-3 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors",
              statusFilter === 'completed' ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            Completed
          </button>
        </div>

        {/* Priority select */}
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-1.5 text-[#64748B] text-[11px] focus:outline-none focus:border-[#2563EB] h-9"
        >
          <option value="all">All Priorities</option>
          {PRIORITY_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Type select */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-1.5 text-[#64748B] text-[11px] focus:outline-none focus:border-[#2563EB] h-9"
        >
          <option value="all">All Types</option>
          {TASK_TYPE_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Assignee select */}
        <select
          value={assignedFilter}
          onChange={(e) => setAssignedFilter(e.target.value)}
          className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-1.5 text-[#64748B] text-[11px] focus:outline-none focus:border-[#2563EB] h-9"
        >
          <option value="all">All Owners</option>
          {team.map(m => (
            <option key={m.id} value={m.id}>{m.fullName}</option>
          ))}
        </select>
      </div>

      {/* Task Checklist cards lists */}
      <div className="flex-1 space-y-4 select-none">
        {filteredTasks.map((task) => {
          const isCompleted = task.status === 'completed';
          return (
            <motion.div
              key={task.id}
              layoutId={`task-${task.id}`}
              className={cn(
                "p-4 rounded-[20px] border flex items-center justify-between gap-4 transition-all relative group shadow-sm",
                isCompleted 
                  ? "border-[#E2E8F0] bg-[#F8FAFC]/40 opacity-60 shadow-none" 
                  : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]/40"
              )}
            >
              <div className="flex items-center gap-4 min-w-0">
                {/* Complete checkbox trigger button */}
                <button
                  onClick={() => toggleTask(task.id)}
                  className="p-1 rounded hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#2563EB] transition-colors cursor-pointer shrink-0"
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 text-[#2563EB]" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#94A3B8]" />
                  )}
                </button>

                <div 
                  onClick={() => setSelectedTaskId(task.id)}
                  className="flex flex-col min-w-0 cursor-pointer flex-1"
                >
                  <h4 className={cn(
                    "text-xs font-bold truncate max-w-sm sm:max-w-xl",
                    isCompleted ? "text-[#94A3B8] line-through" : "text-[#0F172A]"
                  )}>
                    {task.title}
                  </h4>
                  {task.description && (
                    <p className={cn(
                      "text-[10px] mt-1 leading-normal font-normal",
                      isCompleted ? "text-[#CBD5E1] line-through" : "text-[#64748B]"
                    )}>
                      {task.description}
                    </p>
                  )}

                  {/* Badges metadata info */}
                  <div className="flex flex-wrap gap-2.5 items-center mt-3 text-[9px] font-mono text-[#94A3B8]">
                    <span 
                      style={{ color: getPriorityColor(task.priority) }}
                      className="font-semibold flex items-center gap-1 capitalize"
                    >
                      <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: getPriorityColor(task.priority) }} />
                      {task.priority}
                    </span>
                    <span className="h-3 w-[1px] bg-[#E2E8F0]" />
                    <span className="bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-0.5 rounded text-[#64748B] font-semibold">
                      {getTypeLabel(task.type)}
                    </span>
                    <span className="h-3 w-[1px] bg-[#E2E8F0]" />
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3 text-[#94A3B8]" />
                      <span>{task.assignedName}</span>
                    </span>
                    {task.leadName && (
                      <>
                        <span className="h-3 w-[1px] bg-[#E2E8F0]" />
                        <span className="text-[#2563EB] font-bold bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                          Link: {task.leadName}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Due Date & Action delete */}
              <div className="flex items-center gap-5 text-right font-mono text-[10px] shrink-0">
                <div className="flex flex-col">
                  <span className={cn(
                    "font-bold",
                    isCompleted ? "text-[#CBD5E1]" : "text-[#0F172A]"
                  )}>
                    {formatDate(task.dueDate)}
                  </span>
                  <span className="text-[9px] text-[#94A3B8] mt-0.5">Due Date</span>
                </div>

                <button
                  onClick={() => deleteTask(task.id)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#94A3B8] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                  title="Delete Task"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="text-center py-20 text-[#94A3B8] font-mono text-xs flex flex-col items-center justify-center bg-white rounded-[20px] border border-[#E2E8F0] shadow-sm">
            <ListTodo className="h-8 w-8 text-[#CBD5E1] mb-2" />
            <span>No checklist nodes. Click "Add Task Node" or change filters.</span>
          </div>
        )}
      </div>

      {/* Task Details Drawer */}
      <AnimatePresence>
        {selectedTask && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 z-40 h-screen w-full sm:w-[480px] bg-white border-l border-[#E2E8F0] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex h-14 items-center justify-between px-6 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <div>
                <span className="font-bold text-[#0F172A] text-xs uppercase font-mono tracking-wider">
                  Task Action Workspace
                </span>
                <span className="text-[9px] text-[#94A3B8] font-mono block uppercase font-bold mt-0.5">
                  ID: {selectedTask.id}
                </span>
              </div>
              <button
                onClick={() => setSelectedTaskId(null)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A] hover:border-zinc-300 transition-all cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Content Container */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin text-xs text-[#0F172A]">
              
              {/* Task Title & Status Banner */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                <div>
                  <span className="text-[8px] font-mono font-bold text-[#64748B] uppercase tracking-wider block">Task Title</span>
                  <h3 className="text-sm font-bold text-[#0F172A] leading-snug mt-1">{selectedTask.title}</h3>
                </div>
                {selectedTask.description && (
                  <div>
                    <span className="text-[8px] font-mono font-bold text-[#64748B] uppercase tracking-wider block">Description / Action Plan</span>
                    <p className="text-[11px] text-[#64748B] leading-relaxed mt-1">{selectedTask.description}</p>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0] text-[10px] font-mono text-[#64748B]">
                  <div>
                    <span className="text-[8px] font-bold text-[#94A3B8] uppercase block">Current Status</span>
                    <span className="font-bold uppercase text-[9px] tracking-wider mt-1 block" style={{ color: getPriorityColor(selectedTask.priority) }}>
                      {selectedTask.status}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-bold text-[#94A3B8] uppercase block">Due Date</span>
                    <span className="text-[#0F172A] font-bold mt-1 block">
                      {formatDate(selectedTask.dueDate)} {new Date(selectedTask.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Edit Task Section for Admins or View details for Setters */}
              {(currentUser?.role === 'admin' || currentUser?.role === 'super_admin' || currentUser?.role === 'manager') ? (
                <form onSubmit={handleAdminSave} className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
                  <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
                    <Sparkles className="h-4 w-4 text-[#2563EB] fill-[#2563EB]/15" />
                    <span className="font-bold text-[#0F172A] text-[9px] uppercase font-mono tracking-wider">Admin Override Controls</span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Edit Title</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      required
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Edit Description</label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={2}
                      className="rounded-lg bg-white border border-[#E2E8F0] p-2 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Type</label>
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as TaskType)}
                        className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB]"
                      >
                        {TASK_TYPE_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Priority</label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as Priority)}
                        className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB]"
                      >
                        {PRIORITY_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Due Date & Time</label>
                      <input
                        type="datetime-local"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        required
                        className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Reassign Owner</label>
                      <select
                        value={editAssignedTo}
                        onChange={(e) => setEditAssignedTo(e.target.value)}
                        className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB]"
                      >
                        {team.map(member => (
                          <option key={member.id} value={member.id}>{member.fullName}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Associated Lead</label>
                    <select
                      value={editLeadId}
                      onChange={(e) => setEditLeadId(e.target.value)}
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] text-[11px] focus:outline-none focus:border-[#2563EB]"
                    >
                      <option value="">No linked lead (General)</option>
                      {leads.map(lead => (
                        <option key={lead.id} value={lead.id}>{lead.fullName} ({lead.businessName})</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-8.5 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-sm shadow-[#2563EB]/15"
                  >
                    <span>Override Task Parameters</span>
                  </button>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm space-y-3">
                  <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
                    <Users className="h-4 w-4 text-[#64748B]" />
                    <span className="font-bold text-[#0F172A] text-[9px] uppercase font-mono tracking-wider">Task Metadata</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-[11px]">
                    <div>
                      <span className="text-[#94A3B8] font-mono text-[8px] block uppercase font-bold">Action Type</span>
                      <p className="mt-1 font-bold text-[#0F172A]">{getTypeLabel(selectedTask.type)}</p>
                    </div>
                    <div>
                      <span className="text-[#94A3B8] font-mono text-[8px] block uppercase font-bold">Assigned Owner</span>
                      <p className="mt-1 font-bold text-[#0F172A]">{selectedTask.assignedName}</p>
                    </div>
                    {selectedTask.leadName && (
                      <div className="col-span-2">
                        <span className="text-[#94A3B8] font-mono text-[8px] block uppercase font-bold">Associated Lead</span>
                        <p className="mt-1 font-bold text-[#2563EB]">{selectedTask.leadName}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Updates & Comments log section */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-1.5 select-none">
                  <MessageSquare className="h-4 w-4 text-[#64748B]" />
                  <span className="text-[9px] font-bold text-[#0F172A] uppercase font-mono tracking-wider">Activity Updates / Notes</span>
                </div>

                {/* Log timeline */}
                <div className="space-y-3.5">
                  {selectedTask.updates && selectedTask.updates.map((up, idx) => (
                    <div key={idx} className="flex gap-2.5 text-[11px] leading-relaxed">
                      <div className="mt-1 h-1.5 w-1.5 rounded-full bg-[#2563EB] shrink-0" />
                      <div className="flex-1">
                        <div className="flex gap-1 flex-wrap font-medium justify-between text-[10px] font-mono text-[#94A3B8]">
                          <span className="font-bold text-[#0F172A]">{up.authorName}</span>
                          <span>{formatDate(up.timestamp)} {new Date(up.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-[#64748B] mt-0.5 font-sans">{up.note}</p>
                        {up.statusChange && (
                          <span className="text-[9px] font-mono text-emerald-600 font-bold mt-0.5 block">{up.statusChange}</span>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!selectedTask.updates || selectedTask.updates.length === 0) && (
                    <div className="text-center py-4 text-[#94A3B8] font-mono text-[10px]">
                      No update logs logged on this task node.
                    </div>
                  )}
                </div>
              </div>

              {/* Logger Form */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-1.5 select-none">
                  <FileText className="h-4 w-4 text-[#64748B]" />
                  <span className="text-[9px] font-bold text-[#0F172A] uppercase font-mono tracking-wider">Log Action Update</span>
                </div>

                <form onSubmit={handleAddComment} className="space-y-3.5">
                  <textarea
                    placeholder="Describe progress or follow up notes..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    required
                    rows={3}
                    className="w-full rounded-lg bg-white border border-[#E2E8F0] p-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] resize-none"
                  />

                  <div className="flex items-center gap-4 justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[#94A3B8] font-mono text-[9px] uppercase font-bold">Move Status:</span>
                      <select
                        value={nextTaskStatus}
                        onChange={(e) => setNextTaskStatus(e.target.value as any)}
                        className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] text-[10px] focus:outline-none focus:border-[#2563EB]"
                      >
                        <option value="">Keep current status</option>
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="overdue">Overdue</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="h-8 px-4 rounded-lg bg-[#0B0B0C] text-xs font-bold text-white hover:bg-black transition-all select-none cursor-pointer"
                    >
                      Log Update
                    </button>
                  </div>
                </form>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
