'use client';

import React, { useState } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { getInitials, formatCurrency, generateId } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Phone,
  Network,
  UserPlus,
  Edit2,
  Key,
  Trash2,
  X,
  UserCheck,
  Shield,
  UserX
} from 'lucide-react';
import { User, UserRole } from '@/types';

export function TeamView() {
  const team = useCRMStore((state) => state.team);
  const leads = useCRMStore((state) => state.leads);
  const currentUser = useCRMStore((state) => state.currentUser);
  
  const createTeamMember = useCRMStore((state) => state.createTeamMember);
  const updateTeamMember = useCRMStore((state) => state.updateTeamMember);
  const deleteTeamMember = useCRMStore((state) => state.deleteTeamMember);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  // Modal States
  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [modalType, setModalType] = useState<'add' | 'edit' | 'password' | 'delete' | null>(null);

  // Form States
  const [formFields, setFormFields] = useState({
    fullName: '',
    email: '',
    role: 'setter' as UserRole,
    phone: '',
    password: '',
    status: 'active' as 'active' | 'deactivated'
  });
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Derive performance metrics for each team member
  const teamStats = React.useMemo(() => {
    return team.map((member) => {
      const memberLeads = leads.filter((l) => l.assignedTo === member.id);
      const activeLeads = memberLeads.filter(
        (l) => l.status !== 'closed_won' && l.status !== 'closed_lost'
      );
      const wonDeals = memberLeads.filter((l) => l.status === 'closed_won');
      const closedRevenue = wonDeals.reduce((sum, l) => sum + l.dealValue, 0);

      return {
        ...member,
        totalLeadsAssigned: memberLeads.length,
        activeLeadsCount: activeLeads.length,
        wonCount: wonDeals.length,
        closedRevenue,
      };
    });
  }, [team, leads]);

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Agency Owner / Admin';
      case 'manager': return 'Sales Director / Manager';
      case 'setter': return 'AI Appointment Setter';
      case 'closer': return 'Enterprise Closer';
      case 'member': return 'Implementation Engineer';
      default: return 'Team Member';
    }
  };

  const handleOpenAddModal = () => {
    setFormFields({
      fullName: '',
      email: '',
      role: 'setter',
      phone: '',
      password: 'password123',
      status: 'active'
    });
    setErrorMsg('');
    setModalType('add');
  };

  const handleOpenEditModal = (member: User) => {
    setSelectedMember(member);
    setFormFields({
      fullName: member.fullName,
      email: member.email,
      role: member.role,
      phone: member.phone || '',
      password: '',
      status: member.status || 'active'
    });
    setErrorMsg('');
    setModalType('edit');
  };

  const handleOpenPasswordModal = (member: User) => {
    setSelectedMember(member);
    setNewPassword('');
    setErrorMsg('');
    setModalType('password');
  };

  const handleOpenDeleteModal = (member: User) => {
    setSelectedMember(member);
    setModalType('delete');
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormFields(prev => ({ ...prev, [name]: value }));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFields.fullName || !formFields.email || !formFields.password) {
      setErrorMsg('Full name, email, and password are required.');
      return;
    }
    
    // Check if email already exists
    if (team.some(m => m.email.toLowerCase() === formFields.email.toLowerCase())) {
      setErrorMsg('A team member with this email already exists.');
      return;
    }

    const newMember: User = {
      id: `user-${generateId()}`,
      fullName: formFields.fullName,
      email: formFields.email,
      role: formFields.role,
      phone: formFields.phone,
      avatarUrl: '',
      isOnline: false,
      status: 'active'
    };

    await createTeamMember(newMember, formFields.password);
    setModalType(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    if (!formFields.fullName || !formFields.email) {
      setErrorMsg('Full name and email are required.');
      return;
    }

    const updates: Partial<User> = {
      fullName: formFields.fullName,
      email: formFields.email,
      role: formFields.role,
      phone: formFields.phone,
      status: formFields.status
    };

    await updateTeamMember(selectedMember.id, updates);
    setModalType(null);
    setSelectedMember(null);
  };

  const handlePasswordResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !newPassword) {
      setErrorMsg('Please enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Password should be at least 6 characters.');
      return;
    }

    await updateTeamMember(selectedMember.id, {}, newPassword);
    setModalType(null);
    setSelectedMember(null);
    alert(`Password reset successfully for ${selectedMember.fullName}`);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedMember) return;
    await deleteTeamMember(selectedMember.id);
    setModalType(null);
    setSelectedMember(null);
  };

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-7xl mx-auto flex flex-col bg-[#F5F7FA]">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-none shrink-0">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">Team Org Directory</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">Assigned roles and sales metrics synchronization.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white font-mono text-[10px] text-[#64748B] shadow-sm">
            <Network className="h-4 w-4 text-[#94A3B8]" />
            <span>Active Users: {team.length} nodes connected</span>
          </div>

          {isAdmin && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-4 h-9.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] active:scale-95 transition-all cursor-pointer shadow-sm shadow-[#2563EB]/15"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Employee</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid of Team Member Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 select-none">
        {teamStats.map((member) => (
          <motion.div
            key={member.id}
            layoutId={`team-${member.id}`}
            className={cn(
              "rounded-[20px] border p-5 space-y-5 transition-all duration-350 flex flex-col justify-between relative overflow-hidden",
              member.status === 'deactivated' 
                ? "border-red-100 bg-red-50/20 opacity-75 hover:opacity-100" 
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)]"
            )}
          >
            {/* Header info */}
            <div className="flex justify-between items-start gap-4">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold font-mono text-sm border shadow-sm",
                  member.status === 'deactivated'
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-slate-100 text-[#0F172A] border-[#E2E8F0]"
                )}>
                  {getInitials(member.fullName)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[#0F172A] leading-none">{member.fullName}</h3>
                    {member.status === 'deactivated' && (
                      <span className="text-[8px] bg-red-100 text-red-700 px-1 py-0.2 rounded font-mono font-bold uppercase">Deactivated</span>
                    )}
                  </div>
                  <span className="text-[10px] text-[#64748B] font-mono mt-1.5 block leading-none">
                    {getRoleLabel(member.role)}
                  </span>
                </div>
              </div>

              {/* Online/Offline/Deactivated status badge */}
              <span className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[9px] font-mono font-bold uppercase",
                member.status === 'deactivated'
                  ? "bg-red-50 border-red-100 text-red-700"
                  : member.isOnline
                    ? "bg-emerald-50 border-emerald-100 text-emerald-700"
                    : "bg-slate-50 border-[#E2E8F0] text-[#64748B]"
              )}>
                <div className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  member.status === 'deactivated'
                    ? "bg-red-500"
                    : member.isOnline 
                      ? "bg-emerald-500 animate-pulse" 
                      : "bg-slate-400"
                )} />
                {member.status === 'deactivated' ? 'Deactivated' : member.isOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            {/* Email & Phone connection logs */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#94A3B8] shrink-0" />
                <span className="truncate">{member.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#94A3B8] shrink-0" />
                <span>{member.phone || 'No phone recorded'}</span>
              </div>
            </div>

            {/* Stats Dashboard metrics inside card */}
            <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-[#E2E8F0] text-xs font-mono select-none">
              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                <span className="text-[#64748B] text-[8px] uppercase block">Load</span>
                <span className="text-[#0F172A] font-bold mt-1 block">{member.activeLeadsCount}</span>
                <span className="text-[7px] text-[#94A3B8] mt-0.5 block">Active Leads</span>
              </div>
              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                <span className="text-[#64748B] text-[8px] uppercase block">Closed</span>
                <span className="text-[#0F172A] font-bold mt-1 block">{member.wonCount}</span>
                <span className="text-[7px] text-[#94A3B8] mt-0.5 block">Won deals</span>
              </div>
              <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-center">
                <span className="text-[#64748B] text-[8px] uppercase block">Value</span>
                <span className="text-emerald-600 font-bold mt-1 block truncate">
                  {formatCurrency(member.closedRevenue)}
                </span>
                <span className="text-[7px] text-[#94A3B8] mt-0.5 block">Closed ARR</span>
              </div>
            </div>

            {/* Administrative Management Tools */}
            {isAdmin && member.id !== currentUser.id && (
              <div className="flex gap-2 pt-3 border-t border-[#E2E8F0] justify-end">
                <button
                  onClick={() => handleOpenEditModal(member)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] hover:border-slate-350 hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] transition-all cursor-pointer"
                  title="Edit Profile Details"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleOpenPasswordModal(member)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] hover:border-slate-350 hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] transition-all cursor-pointer"
                  title="Reset Passwords Credentials"
                >
                  <Key className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleOpenDeleteModal(member)}
                  className="p-1.5 rounded-lg border border-red-100 hover:border-red-200 hover:bg-red-50 text-red-650 hover:text-red-700 transition-all cursor-pointer"
                  title="Delete Account"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* OVERLAY MODALS FOR USER CRUD */}
      <AnimatePresence>
        {modalType && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white border border-[#E2E8F0] w-full max-w-md rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex h-14 items-center justify-between px-5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <span className="font-bold text-[#0F172A] text-xs uppercase font-mono tracking-wider">
                  {modalType === 'add' && 'Add New Employee'}
                  {modalType === 'edit' && 'Edit Employee Profile'}
                  {modalType === 'password' && 'Reset Employee Password'}
                  {modalType === 'delete' && 'Delete Employee Account'}
                </span>
                <button
                  onClick={() => setModalType(null)}
                  className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-all cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form Areas */}
              {modalType === 'add' && (
                <form onSubmit={handleAddSubmit} className="p-6 space-y-4 text-xs text-[#0F172A]">
                  {errorMsg && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 font-medium">
                      {errorMsg}
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Full Employee Name</label>
                    <input
                      type="text"
                      name="fullName"
                      placeholder="e.g. Liam Sterling"
                      value={formFields.fullName}
                      onChange={handleFormChange}
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Login Email Address</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="employee@stateai.com"
                      value={formFields.email}
                      onChange={handleFormChange}
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Role Permission</label>
                      <select
                        name="role"
                        value={formFields.role}
                        onChange={handleFormChange}
                        className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      >
                        <option value="setter">Appointment Setter</option>
                        <option value="member">Implementation Engineer</option>
                        <option value="closer">Enterprise Closer</option>
                        <option value="manager">Sales Manager</option>
                        <option value="admin">Agency Admin</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Phone Number</label>
                      <input
                        type="text"
                        name="phone"
                        placeholder="+1 555-0199"
                        value={formFields.phone}
                        onChange={handleFormChange}
                        className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Initial Account Password</label>
                    <input
                      type="password"
                      name="password"
                      placeholder="e.g. password123"
                      value={formFields.password}
                      onChange={handleFormChange}
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => setModalType(null)}
                      className="h-9.5 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-9.5 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer"
                    >
                      Create Account
                    </button>
                  </div>
                </form>
              )}

              {modalType === 'edit' && selectedMember && (
                <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs text-[#0F172A]">
                  {errorMsg && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 font-medium">
                      {errorMsg}
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Employee Name</label>
                    <input
                      type="text"
                      name="fullName"
                      value={formFields.fullName}
                      onChange={handleFormChange}
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formFields.email}
                      onChange={handleFormChange}
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Role Type</label>
                      <select
                        name="role"
                        value={formFields.role}
                        onChange={handleFormChange}
                        className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      >
                        <option value="setter">Appointment Setter</option>
                        <option value="member">Implementation Engineer</option>
                        <option value="closer">Enterprise Closer</option>
                        <option value="manager">Sales Manager</option>
                        <option value="admin">Agency Admin</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Phone</label>
                      <input
                        type="text"
                        name="phone"
                        value={formFields.phone}
                        onChange={handleFormChange}
                        className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Account Access State</label>
                    <select
                      name="status"
                      value={formFields.status}
                      onChange={handleFormChange}
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-2.5 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    >
                      <option value="active">Active Access Granted</option>
                      <option value="deactivated">Deactivated (Block Login)</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => setModalType(null)}
                      className="h-9.5 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-9.5 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}

              {modalType === 'password' && selectedMember && (
                <form onSubmit={handlePasswordResetSubmit} className="p-6 space-y-4 text-xs text-[#0F172A]">
                  {errorMsg && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 font-medium">
                      {errorMsg}
                    </div>
                  )}

                  <div className="p-3 bg-slate-50 rounded-lg border border-[#E2E8F0] select-none text-[11px] leading-relaxed text-[#64748B]">
                    Forcing password credentials update for employee <span className="font-bold text-[#0F172A]">{selectedMember.fullName}</span>.
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => setModalType(null)}
                      className="h-9.5 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-9.5 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Shield className="h-4 w-4" />
                      <span>Set Password</span>
                    </button>
                  </div>
                </form>
              )}

              {modalType === 'delete' && selectedMember && (
                <div className="p-6 space-y-4 text-xs text-[#0F172A]">
                  <div className="p-4.5 bg-red-50 border border-red-100 rounded-xl text-red-700 space-y-2">
                    <div className="flex items-center gap-2">
                      <UserX className="h-5 w-5 shrink-0" />
                      <span className="font-bold text-sm leading-none">Confirm Account Deletion</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      You are about to delete employee <span className="font-bold">{selectedMember.fullName}</span> ({selectedMember.email}) from the CRM database. This action is irreversible and blocks logins.
                    </p>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => setModalType(null)}
                      className="h-9.5 px-4 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteConfirm}
                      className="h-9.5 px-5 rounded-lg bg-red-650 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Permanently Delete
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
