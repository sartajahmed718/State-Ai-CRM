'use client';

import React from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { cn, getInitials } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users2,
  Columns4,
  Building2,
  MessageSquareCode,
  CalendarDays,
  ListTodo,
  Users,
  TrendingUp,
  Settings,
  ChevronLeft,
  ChevronRight,
  Database,
  LogOut,
  Award
} from 'lucide-react';

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
}

const sidebarItems: SidebarItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads Management', icon: Users2 },
  { id: 'pipeline', label: 'Pipeline Board', icon: Columns4 },
  { id: 'clients', label: 'Clients Directory', icon: Building2 },
  { id: 'conversations', label: 'AI Conversations', icon: MessageSquareCode },
  { id: 'calendar', label: 'Calendar & Meets', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks & Reminders', icon: ListTodo },
  { id: 'team', label: 'Team Management', icon: Users },
  { id: 'performance', label: 'Team Performance', icon: Award },
  { id: 'analytics', label: 'Reports & Analytics', icon: TrendingUp },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

export function Sidebar() {
  const activeTab = useCRMStore((state) => state.activeTab);
  const setActiveTab = useCRMStore((state) => state.setActiveTab);
  const sidebarExpanded = useCRMStore((state) => state.sidebarExpanded);
  const toggleSidebar = useCRMStore((state) => state.toggleSidebar);
  const conversations = useCRMStore((state) => state.conversations);
  const tasks = useCRMStore((state) => state.tasks);
  const currentUser = useCRMStore((state) => state.currentUser);
  const logout = useCRMStore((state) => state.logout);
  const dbMode = useCRMStore((state) => state.dbMode);

  const totalUnreadMessages = conversations.reduce((acc, c) => acc + c.unreadCount, 0);
  const pendingTasksCount = tasks.filter((t) => t.status === 'pending').length;

  // Role Filtering: Setters only see Dashboard, Leads, Conversations, Calendar, Tasks
  const filteredSidebarItems = sidebarItems.filter(item => {
    if (currentUser?.role === 'setter') {
      return ['dashboard', 'leads', 'conversations', 'calendar', 'tasks'].includes(item.id);
    }
    return true;
  });

  const getRoleLabel = (role: string) => {
    if (role === 'admin') return 'Admin';
    if (role === 'setter') return 'Setter';
    return 'User';
  };

  return (
    <motion.aside
      animate={{ width: sidebarExpanded ? 240 : 72 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "relative flex flex-col h-screen shrink-0 bg-[#0B0B0C] border-r border-zinc-900",
        "z-20 select-none"
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-zinc-900/60">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <img 
            src="/logo.png" 
            className="h-6 w-auto object-contain invert shrink-0 select-none" 
            alt="STATE AI Logo" 
          />
          {sidebarExpanded && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col select-none"
            >
              <span className="font-bold text-white tracking-tight leading-none text-[11px]">STATE AI</span>
              <span className="text-[8px] text-zinc-500 font-mono mt-0.5 tracking-wider uppercase">CRM SYSTEM</span>
            </motion.div>
          )}
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 space-y-1 px-2.5 py-4 overflow-y-auto scrollbar-thin">
        {filteredSidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          let badgeCount = 0;
          if (item.id === 'conversations') badgeCount = totalUnreadMessages;
          if (item.id === 'tasks') badgeCount = pendingTasksCount;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all duration-200 group relative cursor-pointer",
                isActive 
                  ? "bg-zinc-900 text-white font-semibold" 
                  : "text-zinc-500 hover:text-zinc-200 hover:bg-zinc-950/40"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={cn(
                  "h-4 w-4 shrink-0 transition-transform duration-200",
                  isActive ? "text-[#2563EB]" : "text-zinc-500 group-hover:text-zinc-300"
                )} />
                {sidebarExpanded && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="truncate text-left"
                  >
                    {item.label}
                  </motion.span>
                )}
              </div>

              {/* Notification Badges */}
              {badgeCount > 0 && (
                <div className={cn(
                  "flex items-center justify-center text-[9px] font-bold rounded-full font-mono",
                  isActive
                    ? "bg-[#2563EB] text-white shrink-0 px-1 py-0.5 min-w-[16px] h-4"
                    : "bg-zinc-850 text-zinc-400 shrink-0 px-1 py-0.5 min-w-[16px] h-4",
                  !sidebarExpanded && "absolute top-1 right-1 border border-[#0B0B0C]"
                )}>
                  {badgeCount}
                </div>
              )}

              {/* Active Tab Glow Bar */}
              {isActive && (
                <motion.div
                  layoutId="activeGlowBar"
                  className="absolute left-0 w-[2.5px] h-[50%] bg-[#2563EB] rounded-r-md top-[25%]"
                  transition={{ type: "spring", stiffness: 350, damping: 35 }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Database Connection Status Indicator */}
      <div className="px-2.5 py-2 border-t border-zinc-900/60 bg-[#0B0B0C]/40">
        <div className={cn(
          "flex items-center gap-2 p-2 rounded-lg bg-zinc-950/30 border border-zinc-900/40",
          !sidebarExpanded && "justify-center"
        )}>
          <Database className={cn("h-4 w-4 shrink-0", dbMode === 'supabase' ? 'text-emerald-500' : 'text-zinc-600')} />
          {sidebarExpanded && (
            <div className="flex flex-col min-w-0 font-mono text-[8px] leading-none">
              <span className="text-zinc-500 uppercase tracking-wider font-semibold">DB Pipeline</span>
              <span className={cn("mt-1 font-bold", dbMode === 'supabase' ? 'text-emerald-600' : 'text-zinc-550')}>
                {dbMode === 'supabase' ? 'Supabase Online' : 'Local Sandbox'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Authenticated User Info Footer */}
      {currentUser && (
        <div className="p-3 border-t border-zinc-900/60 bg-[#0B0B0C]/80">
          <div className={cn(
            "flex items-center justify-between p-1.5 rounded-lg",
            !sidebarExpanded && "justify-center"
          )}>
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 border border-zinc-800 text-white font-bold font-mono text-xs select-none shadow-inner">
                {getInitials(currentUser.fullName)}
              </div>
              {sidebarExpanded && (
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold text-white leading-tight truncate">{currentUser.fullName}</span>
                  <span className="text-[8px] text-zinc-500 font-mono mt-0.5 truncate uppercase">
                    {getRoleLabel(currentUser.role)}
                  </span>
                </div>
              )}
            </div>

            {sidebarExpanded && (
              <button
                onClick={() => logout()}
                className="p-1 rounded hover:bg-zinc-900 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                title="Disconnect Node"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toggle Expand Button */}
      <button
        onClick={toggleSidebar}
        className={cn(
          "absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-900 bg-[#0B0B0C] text-zinc-500 hover:text-white transition-all cursor-pointer z-30 shadow shadow-black/40"
        )}
      >
        {sidebarExpanded ? <ChevronLeft className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
      </button>
    </motion.aside>
  );
}
