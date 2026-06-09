'use client';

import React, { useEffect } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { Sidebar } from '@/components/sidebar';
import { Header } from '@/components/header';
import { DashboardView } from '@/components/dashboard-view';
import { LeadsView } from '@/components/leads-view';
import { PipelineView } from '@/components/pipeline-view';
import { ClientsView } from '@/components/clients-view';
import { ConversationsView } from '@/components/conversations-view';
import { CalendarView } from '@/components/calendar-view';
import { TasksView } from '@/components/tasks-view';
import { TeamView } from '@/components/team-view';
import { AnalyticsView } from '@/components/analytics-view';
import { SettingsView } from '@/components/settings-view';
import { SetterDashboard } from '@/components/setter-dashboard';
import { PerformanceView } from '@/components/performance-view';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

export default function AppHome() {
  const router = useRouter();
  const activeTab = useCRMStore((state) => state.activeTab);
  const currentUser = useCRMStore((state) => state.currentUser);
  const sessionLoading = useCRMStore((state) => state.sessionLoading);
  const restoreSession = useCRMStore((state) => state.restoreSession);

  // Restore session on mount
  useEffect(() => {
    restoreSession();
  }, []);

  // Redirect if not logged in after session loading completes
  useEffect(() => {
    if (!sessionLoading && !currentUser) {
      router.push('/login');
    }
  }, [currentUser, sessionLoading]);

  const renderActiveView = () => {
    // If appointment setter, restrict certain tabs and render setter dashboard
    if (currentUser?.role === 'setter') {
      switch (activeTab) {
        case 'dashboard':
          return <SetterDashboard />;
        case 'leads':
          return <LeadsView />;
        case 'conversations':
          return <ConversationsView />;
        case 'calendar':
          return <CalendarView />;
        case 'tasks':
          return <TasksView />;
        default:
          return <SetterDashboard />;
      }
    }

    // Default full CRM access for admins
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'leads':
        return <LeadsView />;
      case 'pipeline':
        return <PipelineView />;
      case 'clients':
        return <ClientsView />;
      case 'conversations':
        return <ConversationsView />;
      case 'calendar':
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'team':
        return <TeamView />;
      case 'performance':
        return <PerformanceView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  if (sessionLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#F5F7FA] select-none">
        <div className="flex flex-col items-center gap-4">
          <img src="/logo.png" className="h-10 w-auto object-contain animate-pulse" alt="STATE AI Logo" />
          <div className="flex flex-col items-center gap-1.5">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            <span className="font-mono text-[9px] text-[#64748B] mt-2">Restoring secure session...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return null; // let router push handle it
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F5F7FA] text-[#0F172A] font-sans antialiased">
      {/* Collapsible Animated Sidebar Menu */}
      <Sidebar />

      {/* Main Workspace Frame container */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Dynamic Global Header bar */}
        <Header />

        {/* Dynamic Panel with page transitions */}
        <main className="flex-1 overflow-hidden relative bg-[#F5F7FA]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full"
            >
              {renderActiveView()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
