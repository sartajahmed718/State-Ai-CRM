'use client';

import React, { useEffect, useState } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { getInitials } from '@/lib/utils';
import { 
  Search, 
  Bell, 
  Sparkles, 
  Cpu, 
  Globe, 
  LogOut, 
  User as UserIcon, 
  Settings as SettingsIcon 
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Header() {
  const activeTab = useCRMStore((state) => state.activeTab);
  const setActiveTab = useCRMStore((state) => state.setActiveTab);
  const leads = useCRMStore((state) => state.leads);
  const currentUser = useCRMStore((state) => state.currentUser);
  const logout = useCRMStore((state) => state.logout);
  
  const [time, setTime] = useState('');
  
  useEffect(() => {
    const updateTime = () => {
      const date = new Date();
      setTime(
        date.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!currentUser) return null;

  const getPageTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard':
        return currentUser.role === 'setter' ? 'Setter Portal Overview' : 'Agency Dashboard';
      case 'leads':
        return 'Leads Directory';
      case 'pipeline':
        return 'Pipeline & Deals Board';
      case 'clients':
        return 'Clients Directory';
      case 'conversations':
        return 'AI Messaging Hub';
      case 'calendar':
        return 'Calendar & Meetings';
      case 'tasks':
        return 'Tasks & Reminders';
      case 'team':
        return 'Team Directory';
      case 'analytics':
        return 'Performance Reports';
      case 'settings':
        return 'System & Agent Settings';
      default:
        return 'STATE AI CRM';
    }
  };

  const activeLeadsCount = leads.filter(l => l.status !== 'closed_won' && l.status !== 'closed_lost').length;

  return (
    <header className="flex h-16 items-center justify-between px-6 border-b border-[#E2E8F0] bg-white z-10 shrink-0 select-none">
      {/* Page Title & Status */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-bold text-[#0F172A] tracking-tight">
          {getPageTitle(activeTab)}
        </h1>
        <div className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F5F7FA] border border-[#E2E8F0]">
          <div className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
          <span className="text-[9px] font-mono text-[#64748B]">
            {activeLeadsCount} {currentUser.role === 'setter' ? 'Assigned Leads' : 'Pipeline Nodes'}
          </span>
        </div>
      </div>

      {/* Center Command Shortcut */}
      <div className="hidden lg:flex items-center max-w-xs w-64 relative">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
        <input
          type="text"
          placeholder="Search workspace... (⌘K)"
          className="w-full h-8.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] pl-8.5 pr-10 text-[11px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-all"
          readOnly
          onClick={() => alert("Search Menu: Navigating between tabs is fully interactive. Use the sidebar!")}
        />
        <kbd className="absolute right-2.5 top-2 px-1 py-0.2 text-[8px] font-mono text-[#64748B] bg-white border border-[#E2E8F0] rounded">
          ⌘K
        </kbd>
      </div>

      {/* Right Side: Statuses, Time, Actions */}
      <div className="flex items-center gap-4 text-xs">
        {/* Clock */}
        <div className="hidden sm:flex items-center gap-2 text-[#64748B] font-mono text-[10px] border-r border-[#E2E8F0] pr-4">
          <Globe className="h-3.5 w-3.5 text-[#94A3B8]" />
          <span>EST: {time || '17:48:30'}</span>
        </div>

        {/* AI Agents Sync Status */}
        <div className="hidden md:flex items-center gap-2 border-r border-[#E2E8F0] pr-4 text-[#64748B] text-[10px]">
          <Cpu className="h-3.5 w-3.5 text-[#94A3B8]" />
          <span>AI Engine: </span>
          <span className="text-[#2563EB] font-bold flex items-center gap-0.5">
            Syncing <Sparkles className="h-3 w-3 text-[#2563EB] fill-[#2563EB] animate-pulse" />
          </span>
        </div>

        {/* Notifications Icon */}
        <button 
          className="relative p-1.5 rounded-md hover:bg-[#F5F7FA] text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
          onClick={() => alert("No notifications. System nodes operating at 100% efficiency.")}
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
        </button>

        {/* User Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 p-1 rounded-full hover:bg-[#F5F7FA] transition-colors text-left cursor-pointer group border-none bg-transparent outline-none">
            <div className="flex h-7.5 w-7.5 items-center justify-center rounded-full bg-[#0B0B0C] text-white text-[10px] font-bold font-mono">
              {getInitials(currentUser.fullName)}
            </div>
            <div className="hidden sm:flex flex-col pr-1">
              <span className="text-[11px] font-bold text-[#0F172A] group-hover:text-[#2563EB] leading-none">
                {currentUser.fullName}
              </span>
              <span className="text-[9px] text-[#64748B] font-mono mt-0.5 capitalize leading-none">
                {currentUser.role}
              </span>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 bg-white border border-[#E2E8F0] text-[#0F172A] shadow-lg">
            <DropdownMenuLabel className="font-bold text-[#0F172A] text-xs">My Account</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-[#E2E8F0]" />
            {currentUser.role !== 'setter' && (
              <>
                <DropdownMenuItem 
                  onClick={() => setActiveTab('settings')}
                  className="hover:bg-[#F5F7FA] hover:text-[#2563EB] cursor-pointer text-xs focus:bg-[#F5F7FA] focus:text-[#2563EB]"
                >
                  <UserIcon className="mr-2 h-3.5 w-3.5" />
                  <span>Profile Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => setActiveTab('settings')}
                  className="hover:bg-[#F5F7FA] hover:text-[#2563EB] cursor-pointer text-xs focus:bg-[#F5F7FA] focus:text-[#2563EB]"
                >
                  <SettingsIcon className="mr-2 h-3.5 w-3.5" />
                  <span>CRM Integrations</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#E2E8F0]" />
              </>
            )}
            <DropdownMenuItem 
              onClick={() => logout()}
              className="text-red-650 hover:bg-red-50 hover:text-red-600 cursor-pointer text-xs focus:bg-red-50 focus:text-red-600"
            >
              <LogOut className="mr-2 h-3.5 w-3.5" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
