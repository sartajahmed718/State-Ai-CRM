'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { Lead, LeadStatus, Priority, LeadSource } from '@/types';
import { getStatusColor, getStatusLabel, getPriorityColor, formatCurrency, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  Plus,
  X,
  Sparkles,
  ChevronRight,
  TrendingUp,
  User,
  Users,
  Activity,
  FileText,
  Trash2,
  ExternalLink,
  Mail,
  Phone,
  Bookmark,
  CheckCircle,
  Clock,
  Sparkle,
  Upload,
  Download,
  Edit2,
  Video,
  CalendarDays,
  FileSpreadsheet
} from 'lucide-react';
import { LEAD_STATUS_OPTIONS, LEAD_SOURCE_OPTIONS, PRIORITY_OPTIONS } from '@/lib/constants';

export function LeadsView() {
  const currentUser = useCRMStore((state) => state.currentUser);
  const leads = useCRMStore((state) => state.leads);
  const notes = useCRMStore((state) => state.notes);
  const activities = useCRMStore((state) => state.activities);
  const team = useCRMStore((state) => state.team);
  const addLead = useCRMStore((state) => state.addLead);
  const updateLead = useCRMStore((state) => state.updateLead);
  const deleteLead = useCRMStore((state) => state.deleteLead);
  const addLeadNote = useCRMStore((state) => state.addLeadNote);
  const deleteLeadNote = useCRMStore((state) => state.deleteLeadNote);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  // Selected Lead for Drawer
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  
  // Add/Edit Lead Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // New Note State
  const [newNoteText, setNewNoteText] = useState('');

  // CSV file input ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Selected Lead details derived from store
  const selectedLead = useMemo(() => {
    return leads.find(l => l.id === selectedLeadId) || null;
  }, [leads, selectedLeadId]);

  // Lead Notes derived from store
  const leadNotes = useMemo(() => {
    if (!selectedLeadId) return [];
    return notes[selectedLeadId] || [];
  }, [notes, selectedLeadId]);

  // Lead Activities derived from store
  const leadActivities = useMemo(() => {
    if (!selectedLeadId) return [];
    return activities[selectedLeadId] || [];
  }, [activities, selectedLeadId]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const matchesSearch = 
        l.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.interestedService.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || l.priority === priorityFilter;
      const matchesSource = sourceFilter === 'all' || l.leadSource === sourceFilter;

      return matchesSearch && matchesStatus && matchesPriority && matchesSource;
    });
  }, [leads, searchTerm, statusFilter, priorityFilter, sourceFilter]);

  // New Lead / Edit Lead Form State
  const [formData, setFormData] = useState({
    fullName: '',
    businessName: '',
    email: '',
    phone: '',
    whatsapp: '',
    website: '',
    industry: 'AI & Machine Learning',
    country: 'United States',
    city: '',
    linkedin: '',
    instagram: '',
    leadSource: 'website' as LeadSource,
    employeeCount: '10-50',
    monthlyRevenue: '$100K',
    currentSoftware: '',
    interestedService: '',
    painPoints: '',
    budget: '$5,000/mo',
    status: 'new' as LeadStatus,
    priority: 'medium' as Priority,
    dealValue: 5000,
    assignedTo: 'user-2',
    tags: [] as string[],
    lastContacted: '',
    nextFollowUp: '',
  });

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'dealValue' ? Number(value) : value
    }));
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const tagsArr = e.target.value.split(',').map(tag => tag.trim()).filter(Boolean);
    setFormData(prev => ({
      ...prev,
      tags: tagsArr
    }));
  };

  const handleOpenAddModal = () => {
    setFormData({
      fullName: '',
      businessName: '',
      email: '',
      phone: '',
      whatsapp: '',
      website: '',
      industry: 'AI & Machine Learning',
      country: 'United States',
      city: '',
      linkedin: '',
      instagram: '',
      leadSource: 'website',
      employeeCount: '10-50',
      monthlyRevenue: '$100K',
      currentSoftware: '',
      interestedService: '',
      painPoints: '',
      budget: '$5,000/mo',
      status: 'new',
      priority: 'medium',
      dealValue: 5000,
      assignedTo: team[0]?.id || 'user-2',
      tags: [],
      lastContacted: '',
      nextFollowUp: '',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (lead: Lead) => {
    setFormData({
      fullName: lead.fullName,
      businessName: lead.businessName,
      email: lead.email,
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      website: lead.website,
      industry: lead.industry,
      country: lead.country,
      city: lead.city,
      linkedin: lead.linkedin,
      instagram: lead.instagram,
      leadSource: lead.leadSource,
      employeeCount: lead.employeeCount,
      monthlyRevenue: lead.monthlyRevenue,
      currentSoftware: lead.currentSoftware,
      interestedService: lead.interestedService,
      painPoints: lead.painPoints,
      budget: lead.budget,
      status: lead.status,
      priority: lead.priority,
      dealValue: lead.dealValue,
      assignedTo: lead.assignedTo,
      tags: lead.tags,
      lastContacted: lead.lastContacted,
      nextFollowUp: lead.nextFollowUp,
    });
    setIsEditModalOpen(true);
  };

  const handleSubmitLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.businessName || !formData.email) {
      alert("Name, Business Name, and Email are required.");
      return;
    }
    addLead(formData);
    setIsAddModalOpen(false);
  };

  const handleSaveEditLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadId) return;
    if (!formData.fullName || !formData.businessName || !formData.email) {
      alert("Name, Business Name, and Email are required.");
      return;
    }
    updateLead(selectedLeadId, formData);
    setIsEditModalOpen(false);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim() || !selectedLeadId) return;
    addLeadNote(selectedLeadId, currentUser?.id || 'user-1', currentUser?.fullName || 'Sartaj Ahmed', newNoteText.trim());
    setNewNoteText('');
  };

  const handleDeleteLead = (id: string) => {
    if (confirm("Are you sure you want to delete this lead? This will also remove associated logs.")) {
      deleteLead(id);
      setSelectedLeadId(null);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // CSV Import Logic
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
      if (lines.length <= 1) {
        alert("No valid leads found in CSV. Make sure it has a header row.");
        return;
      }

      const parseCSVLine = (line: string) => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim());
        return result;
      };

      const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/["\s_]/g, ''));
      let importCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]).map(v => v.replace(/^"|"$/g, '').trim());
        if (values.length === 0 || !values[0]) continue;

        const getVal = (colNames: string[], defaultVal = '') => {
          const idx = headers.findIndex(h => colNames.some(c => h.includes(c)));
          return idx !== -1 && values[idx] !== undefined ? values[idx] : defaultVal;
        };

        const fullName = getVal(['name', 'fullname', 'contactname', 'leadname'], values[0]);
        const businessName = getVal(['business', 'company', 'entity'], values[1] || 'Unknown Entity');
        const email = getVal(['email', 'mail', 'node'], values[2] || '');
        const phone = getVal(['phone', 'mobile', 'tel'], values[3] || '');
        const budget = getVal(['budget', 'capital'], '$5,000/mo');
        const service = getVal(['service', 'interested', 'solution'], 'Custom AI Agent');
        const painPoints = getVal(['pain', 'problem', 'difficulty'], '');
        const dealValue = Number(getVal(['deal', 'value', 'revenue', 'arr']).replace(/[^0-9]/g, '')) || 5000;
        const priorityVal = getVal(['priority', 'importance'], 'medium').toLowerCase();
        const priority: Priority = ['low', 'medium', 'high', 'urgent'].includes(priorityVal)
          ? priorityVal as Priority
          : 'medium';

        await addLead({
          fullName,
          businessName,
          email,
          phone,
          whatsapp: phone,
          website: '',
          industry: 'AI & Machine Learning',
          country: 'United States',
          city: '',
          linkedin: '',
          instagram: '',
          leadSource: 'website',
          employeeCount: '10-50',
          monthlyRevenue: '$100K',
          currentSoftware: '',
          interestedService: service,
          painPoints,
          budget,
          status: 'new',
          priority,
          dealValue,
          assignedTo: currentUser?.id || 'user-2',
          tags: ['CSV Import'],
          lastContacted: '',
          nextFollowUp: '',
        });
        importCount++;
      }

      alert(`Successfully imported ${importCount} leads!`);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  // CSV Export Logic
  const handleExportCSV = () => {
    const csvHeaders = [
      'ID', 'Full Name', 'Business Name', 'Email', 'Phone', 'WhatsApp', 
      'Lead Source', 'Deal Value', 'Status', 'Priority', 'Interested Service', 
      'Budget', 'Demo Date', 'Demo Time', 'Google Meet Link', 'Meeting Status',
      'Meeting Notes', 'Follow Up Status', 'Created At'
    ];

    const escape = (val: any) => {
      if (val === undefined || val === null) return '""';
      const str = String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvRows = filteredLeads.map(l => [
      escape(l.id),
      escape(l.fullName),
      escape(l.businessName),
      escape(l.email),
      escape(l.phone),
      escape(l.whatsapp),
      escape(l.leadSource),
      l.dealValue,
      escape(l.status),
      escape(l.priority),
      escape(l.interestedService),
      escape(l.budget),
      escape(l.demoDate),
      escape(l.demoTime),
      escape(l.googleMeetLink),
      escape(l.meetingStatus),
      escape(l.meetingNotes),
      escape(l.followUpStatus),
      escape(l.createdAt)
    ].join(','));

    const csvContent = [csvHeaders.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `state_ai_leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex h-full w-full overflow-hidden relative select-none">
      {/* Main Table Panel */}
      <div className="flex-1 flex flex-col p-8 overflow-hidden min-w-0">
        
        {/* Table Toolbar controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 shrink-0">
          <div className="flex items-center gap-3 relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search leads by name, email, company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 rounded-lg bg-white border border-[#E2E8F0] pl-9 pr-4 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] transition-all shadow-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-end lg:self-auto text-xs">
            {/* Filters */}
            <div className="flex items-center gap-2 px-3 h-9.5 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] shadow-sm">
              <Filter className="h-3.5 w-3.5 text-[#94A3B8]" />
              <span className="font-medium">Filter:</span>
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-[#0F172A] border-none focus:ring-0 cursor-pointer font-bold ml-1 outline-none"
              >
                <option value="all">Stages</option>
                {LEAD_STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <select 
                value={priorityFilter} 
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-transparent text-[#0F172A] border-none focus:ring-0 cursor-pointer font-bold ml-1 outline-none"
              >
                <option value="all">Priorities</option>
                {PRIORITY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <select 
                value={sourceFilter} 
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-transparent text-[#0F172A] border-none focus:ring-0 cursor-pointer font-bold ml-1 outline-none"
              >
                <option value="all">Sources</option>
                {LEAD_SOURCE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* CSV Import */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 h-9.5 px-3 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer shadow-sm"
              title="Import Leads from CSV"
            >
              <Upload className="h-3.5 w-3.5 text-[#94A3B8]" />
              <span>Import</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              accept=".csv"
              onChange={handleImportCSV}
              className="hidden"
            />

            {/* CSV Export */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 h-9.5 px-3 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer shadow-sm"
              title="Export Leads to CSV"
            >
              <Download className="h-3.5 w-3.5 text-[#94A3B8]" />
              <span>Export</span>
            </button>

            {/* Create Lead CTA */}
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 h-9.5 px-4 rounded-lg bg-[#2563EB] text-white font-bold hover:bg-[#3B82F6] active:scale-95 transition-all cursor-pointer shadow-sm shadow-[#2563EB]/15"
            >
              <Plus className="h-4 w-4" />
              <span>Create Lead</span>
            </button>
          </div>
        </div>

        {/* Lead Grid Table (Redesigned for Premium Scannability) */}
        <div className="flex-1 overflow-y-auto border border-[#E2E8F0] rounded-[20px] bg-white shadow-[0_10px_30px_rgba(15,23,42,0.04)] scrollbar-thin min-h-0">
          <table className="w-full text-left border-collapse table-fixed">
            <thead className="sticky top-0 bg-[#F8FAFC] border-b border-[#E2E8F0] z-10">
              <tr className="text-[9px] uppercase font-mono tracking-wider text-[#64748B] select-none">
                <th className="py-3 px-5 font-bold w-1/4">Lead Information</th>
                <th className="py-3 px-4 font-bold w-1/5">Entity / Sector</th>
                <th className="py-3 px-4 font-bold w-1/6">Pipeline Stage</th>
                <th className="py-3 px-4 font-bold w-1/8">Priority</th>
                <th className="py-3 px-4 font-bold w-1/8">Contract Est.</th>
                <th className="py-3 px-4 font-bold w-1/10 text-center">AI Fit</th>
                <th className="py-3 px-5 font-bold w-1/6">Assigned Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/40 text-xs">
              {filteredLeads.map((lead) => (
                <tr
                  key={lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  className={cn(
                    "hover:bg-[#F8FAFC] transition-all cursor-pointer group",
                    selectedLeadId === lead.id ? "bg-[#F1F5F9]" : ""
                  )}
                >
                  <td className="py-2.5 px-5 truncate">
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-[#0F172A] group-hover:text-[#2563EB] text-xs transition-colors">
                        {lead.fullName}
                      </span>
                      <span className="text-[#94A3B8] font-mono text-[9px] mt-0.5">{lead.email}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 truncate">
                    <div className="flex flex-col min-w-0">
                      <span className="text-[#0F172A] font-semibold">{lead.businessName}</span>
                      <span className="text-[9px] text-[#64748B] mt-0.5">{lead.industry}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      style={{ borderColor: `${getStatusColor(lead.status)}33`, color: getStatusColor(lead.status) }}
                      className="px-2 py-0.5 rounded-full border bg-white font-mono text-[9px] uppercase font-bold inline-block"
                    >
                      {getStatusLabel(lead.status)}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <span 
                      style={{ color: getPriorityColor(lead.priority) }}
                      className="font-bold capitalize flex items-center gap-1.5 font-mono text-[10px]"
                    >
                      <div className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: getPriorityColor(lead.priority) }} />
                      {lead.priority}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold text-[#0F172A]">
                    {formatCurrency(lead.dealValue)}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <div className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-[#F5F7FA] border border-[#E2E8F0] text-[9px] font-mono text-[#0F172A]">
                      <Sparkles className="h-2.5 w-2.5 text-amber-500 fill-amber-500" />
                      <span>{lead.aiScore}%</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-[#0B0B0C] text-white text-[8px] font-mono font-bold">
                        {getInitials(team.find(t => t.id === lead.assignedTo)?.fullName || 'Sarah Chen')}
                      </div>
                      <span className="text-[#64748B] font-semibold truncate">
                        {team.find(t => t.id === lead.assignedTo)?.fullName || 'Sarah Chen'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#94A3B8] font-mono">
                    No lead nodes matched filtering rules.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-out Drawer Panel */}
      <AnimatePresence>
        {selectedLead && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 260 }}
            className="w-[450px] md:w-[500px] h-screen bg-white border-l border-[#E2E8F0] shadow-[0_0_50px_rgba(15,23,42,0.08)] flex flex-col z-30 overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="flex h-16 items-center justify-between px-5 border-b border-[#E2E8F0] shrink-0">
              <div className="flex items-center gap-2 select-none">
                <Sparkle className="h-4 w-4 text-[#2563EB] fill-[#2563EB]" />
                <span className="font-bold text-[#0F172A] tracking-tight text-xs uppercase font-mono">Intelligence Profile</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEditModal(selectedLead)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#2563EB] hover:border-blue-200 hover:bg-blue-50 transition-all cursor-pointer"
                  title="Edit Lead Details"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteLead(selectedLead.id)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#94A3B8] hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer"
                  title="Delete Lead"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setSelectedLeadId(null)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A] hover:border-zinc-300 transition-all cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin text-xs text-[#0F172A]">
              
              {/* Profile Card */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A] leading-tight">{selectedLead.fullName}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5 font-medium">{selectedLead.businessName}</p>
                    <span className="text-[9px] text-[#94A3B8] font-mono mt-1 block uppercase font-bold tracking-wider">
                      {selectedLead.industry} • {selectedLead.country}
                    </span>
                  </div>
                  <div className="text-right select-none">
                    <span className="text-base font-bold text-emerald-600 font-mono leading-none block">
                      {formatCurrency(selectedLead.dealValue)}
                    </span>
                    <span className="text-[8px] text-[#94A3B8] block font-mono mt-0.5 uppercase tracking-wider font-bold">EST. VALUE</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#E2E8F0] text-[11px]">
                  <div className="flex items-center gap-2 text-[#64748B]">
                    <Mail className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                    <span className="truncate">{selectedLead.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#64748B]">
                    <Phone className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                    <span>{selectedLead.phone || 'Not recorded'}</span>
                  </div>
                  {selectedLead.website && (
                    <div className="flex items-center gap-2 text-[#64748B] col-span-2">
                      <ExternalLink className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                      <a href={selectedLead.website} target="_blank" rel="noreferrer" className="hover:underline text-[#2563EB] truncate font-medium">
                        {selectedLead.website}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Update Selectors */}
              <div className="grid grid-cols-2 gap-4 select-none">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[#94A3B8] font-mono text-[8px] uppercase tracking-wider font-bold">Lead Stage</span>
                  <select
                    value={selectedLead.status}
                    onChange={(e) => updateLead(selectedLead.id, { status: e.target.value as LeadStatus })}
                    className="w-full h-8.5 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] px-2.5 focus:outline-none focus:border-[#2563EB] font-medium"
                  >
                    {LEAD_STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[#94A3B8] font-mono text-[8px] uppercase tracking-wider font-bold">Assigned Owner</span>
                  <select
                    value={selectedLead.assignedTo}
                    onChange={(e) => updateLead(selectedLead.id, { assignedTo: e.target.value })}
                    className="w-full h-8.5 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] px-2.5 focus:outline-none focus:border-[#2563EB] font-medium"
                  >
                    {team.map(member => (
                      <option key={member.id} value={member.id}>{member.fullName}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Demo Scheduling & Follow-Up Panel */}
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
                <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
                  <CalendarDays className="h-4 w-4 text-[#2563EB]" />
                  <span className="font-bold text-[#0F172A] text-[10px] uppercase font-mono tracking-wider">Demo Scheduling & Meetings</span>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Demo Date</label>
                    <input
                      type="date"
                      value={selectedLead.demoDate || ''}
                      onChange={(e) => updateLead(selectedLead.id, { demoDate: e.target.value })}
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] text-[11px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Demo Time</label>
                    <input
                      type="time"
                      value={selectedLead.demoTime || ''}
                      onChange={(e) => updateLead(selectedLead.id, { demoTime: e.target.value })}
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] text-[11px]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Google Meet Link</label>
                  <div className="relative">
                    <Video className="absolute left-2.5 top-2 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="url"
                      placeholder="https://meet.google.com/abc-defg-hij"
                      value={selectedLead.googleMeetLink || ''}
                      onChange={(e) => updateLead(selectedLead.id, { googleMeetLink: e.target.value })}
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] pl-8 pr-2.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] w-full text-[11px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Meeting Status</label>
                    <select
                      value={selectedLead.meetingStatus || ''}
                      onChange={(e) => updateLead(selectedLead.id, { meetingStatus: e.target.value as any })}
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2 text-[#0F172A] focus:outline-none focus:border-[#2563EB] text-[11px]"
                    >
                      <option value="">No Scheduled Meeting</option>
                      <option value="pending">Pending Discovery Call</option>
                      <option value="completed">Demo Call Completed</option>
                      <option value="cancelled">Demo Call Cancelled</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Follow-Up State</label>
                    <input
                      type="text"
                      placeholder="e.g. Awaiting budget signoff"
                      value={selectedLead.followUpStatus || ''}
                      onChange={(e) => updateLead(selectedLead.id, { followUpStatus: e.target.value })}
                      className="h-8 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] text-[11px]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold">Call / Demo Discussion Notes</label>
                  <textarea
                    placeholder="Enter discussion notes from call..."
                    value={selectedLead.meetingNotes || ''}
                    onChange={(e) => updateLead(selectedLead.id, { meetingNotes: e.target.value })}
                    rows={3}
                    className="rounded-lg bg-white border border-[#E2E8F0] p-2.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] resize-none text-[11px]"
                  />
                </div>
              </div>

              {/* AI Analysis Card */}
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 h-10 w-12 bg-[#F8FAFC] border-l border-b border-[#E2E8F0] rounded-bl-xl flex items-center justify-center font-bold font-mono text-[#2563EB] text-xs">
                  {selectedLead.aiScore}%
                </div>
                <div className="flex items-center gap-1.5 mb-3 select-none">
                  <Sparkles className="h-4 w-4 text-[#2563EB] fill-[#2563EB]/15" />
                  <span className="text-[10px] font-bold text-[#0F172A] uppercase font-mono tracking-wider">AI Lead Diagnostics</span>
                </div>
                <div className="space-y-3.5 text-[11px]">
                  <div>
                    <span className="text-[#94A3B8] font-mono text-[8px] block uppercase font-bold tracking-wider">Pain Points</span>
                    <p className="mt-1 text-[#64748B] leading-relaxed">{selectedLead.painPoints || 'None specified'}</p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] font-mono text-[8px] block uppercase font-bold tracking-wider">Interested Service</span>
                    <p className="mt-1 font-bold text-[#0F172A]">{selectedLead.interestedService || 'Custom automation'}</p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] font-mono text-[8px] block uppercase font-bold tracking-wider">Executive Lead Summary</span>
                    <p className="mt-1 text-[#64748B] leading-relaxed italic bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">{selectedLead.aiSummary}</p>
                  </div>
                </div>
              </div>

              {/* Lead Ownership History */}
              {selectedLead.assignmentHistory && selectedLead.assignmentHistory.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-1.5 select-none">
                    <Users className="h-4 w-4 text-[#64748B]" />
                    <span className="text-[9px] font-bold text-[#0F172A] uppercase font-mono tracking-wider">Lead Ownership History</span>
                  </div>
                  <div className="space-y-2 font-mono text-[10px]">
                    {selectedLead.assignmentHistory.map((hist, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-[#0F172A]">Reassigned</span>
                          <span>{formatDate(hist.timestamp)} {new Date(hist.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-[11px] text-[#64748B]">
                          From <span className="font-semibold text-[#0F172A]">{hist.previousOwnerName}</span> to <span className="font-semibold text-[#0F172A]">{hist.newOwnerName}</span>
                        </p>
                        <span className="text-[9px] text-[#94A3B8] block mt-1">Changed by: {hist.changedByName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Log / Activity Feed */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-1.5 select-none">
                  <Activity className="h-4 w-4 text-[#64748B]" />
                  <span className="text-[9px] font-bold text-[#0F172A] uppercase font-mono tracking-wider">Audit Log Timeline</span>
                </div>
                <div className="space-y-3.5">
                  {leadActivities.map((act) => (
                    <div key={act.id} className="flex gap-2.5 text-[11px] leading-relaxed">
                      <div className="mt-1 h-1.5 w-1.5 rounded-full bg-[#2563EB] shrink-0" />
                      <div>
                        <div className="flex gap-1 flex-wrap font-medium">
                          <span className="font-bold text-[#0F172A]">{act.title}</span>
                          <span className="text-[#94A3B8]">by {act.userName}</span>
                        </div>
                        <p className="text-[#64748B] mt-0.5">{act.description}</p>
                        <span className="text-[8px] font-mono text-[#94A3B8] block mt-0.5">
                          {formatDate(act.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                  {leadActivities.length === 0 && (
                    <div className="text-center py-4 text-[#94A3B8] font-mono text-[10px]">
                      No audit history logged.
                    </div>
                  )}
                </div>
              </div>

              {/* Notes Logger */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-1.5 select-none">
                  <FileText className="h-4 w-4 text-[#64748B]" />
                  <span className="text-[9px] font-bold text-[#0F172A] uppercase font-mono tracking-wider">Analyst Notes</span>
                </div>

                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Append new system note..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="flex-1 h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="submit"
                    className="h-8.5 px-3.5 rounded-lg bg-[#0B0B0C] text-xs font-bold text-white hover:bg-black transition-all select-none cursor-pointer"
                  >
                    Log
                  </button>
                </form>

                <div className="space-y-3">
                  {leadNotes.map((note) => (
                    <div key={note.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] relative group">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-[#0F172A] text-[10px] uppercase font-mono tracking-wider">{note.authorName}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] font-mono text-[#94A3B8]">{formatDate(note.createdAt)}</span>
                          <button
                            onClick={() => deleteLeadNote(selectedLead.id, note.id)}
                            className="text-[#94A3B8] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[#64748B] text-[11px] leading-relaxed mt-2 whitespace-pre-wrap">{note.content}</p>
                    </div>
                  ))}
                  {leadNotes.length === 0 && (
                    <div className="text-center py-4 text-[#94A3B8] font-mono text-[10px]">
                      No analyst notes filed.
                    </div>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE LEAD MODAL / EDIT LEAD MODAL */}
      <AnimatePresence>
        {(isAddModalOpen || isEditModalOpen) && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white border border-[#E2E8F0] w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex h-14 items-center justify-between px-5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <span className="font-bold text-[#0F172A] text-xs uppercase font-mono tracking-wider select-none">
                  {isAddModalOpen ? 'Lead Ingestion Portal' : 'Edit Lead Details'}
                </span>
                <button
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                  }}
                  className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-all cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={isAddModalOpen ? handleSubmitLead : handleSaveEditLead} className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[75vh] scrollbar-thin text-xs text-[#0F172A]">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Full Contact Name</label>
                    <input
                      type="text"
                      name="fullName"
                      placeholder="e.g. Richard Hendricks"
                      value={formData.fullName}
                      onChange={handleFormChange}
                      required
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Business Entity Name</label>
                    <input
                      type="text"
                      name="businessName"
                      placeholder="e.g. Pied Piper Inc"
                      value={formData.businessName}
                      onChange={handleFormChange}
                      required
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Email Node</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="richard@piedpiper.com"
                      value={formData.email}
                      onChange={handleFormChange}
                      required
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Phone Connection</label>
                    <input
                      type="text"
                      name="phone"
                      placeholder="+1 555-0182"
                      value={formData.phone}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">WhatsApp Connection</label>
                    <input
                      type="text"
                      name="whatsapp"
                      placeholder="+1 555-0182"
                      value={formData.whatsapp}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Inbound Source</label>
                    <select
                      name="leadSource"
                      value={formData.leadSource}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    >
                      {LEAD_SOURCE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Priority Weight</label>
                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    >
                      {PRIORITY_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Assigned Owner</label>
                    <select
                      name="assignedTo"
                      value={formData.assignedTo}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    >
                      {team.map(member => (
                        <option key={member.id} value={member.id}>{member.fullName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Contract Value ($)</label>
                    <input
                      type="number"
                      name="dealValue"
                      placeholder="5000"
                      value={formData.dealValue}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Company Size</label>
                    <input
                      type="text"
                      name="employeeCount"
                      placeholder="50-100"
                      value={formData.employeeCount}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Inbound Budget</label>
                    <input
                      type="text"
                      name="budget"
                      placeholder="$8,000/mo"
                      value={formData.budget}
                      onChange={handleFormChange}
                      className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Interested AI Integration Service</label>
                  <input
                    type="text"
                    name="interestedService"
                    placeholder="e.g. Autonomous Customer Support Agent workflows"
                    value={formData.interestedService}
                    onChange={handleFormChange}
                    className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Pain Points</label>
                  <textarea
                    name="painPoints"
                    placeholder="Provide details on user problems..."
                    value={formData.painPoints}
                    onChange={handleFormChange}
                    rows={2}
                    className="rounded-lg bg-white border border-[#E2E8F0] p-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] resize-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Tags (comma separated)</label>
                  <input
                    type="text"
                    placeholder="HIPAA Compliant, SaaS, GHL Webhook"
                    value={formData.tags.join(', ')}
                    onChange={handleTagsChange}
                    className="h-8.5 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="flex justify-end gap-3.5 pt-4 border-t border-[#E2E8F0] select-none">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setIsEditModalOpen(false);
                    }}
                    className="h-9 px-4 rounded-lg bg-white border border-[#E2E8F0] hover:border-zinc-355 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer"
                  >
                    {isAddModalOpen ? 'Ingest Lead' : 'Save Details'}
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
