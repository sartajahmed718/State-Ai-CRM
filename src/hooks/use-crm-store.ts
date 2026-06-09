import { create } from 'zustand';
import { Lead, LeadNote, LeadActivity, Conversation, Message, Task, User, UserRole, AuditLog, TaskStatus, TaskUpdate } from '@/types';
import { CRMDatabaseService } from '@/lib/db-service';
import { generateId } from '@/lib/utils';

export interface Settings {
  agencyName: string;
  logoText: string;
  accentColor: string;
  systemPrompt: string;
  openAiKey: string;
  anthropicKey: string;
  makeWebhookUrl: string;
  emailAutomation: boolean;
  whatsappAutomation: boolean;
  smsAutomation: boolean;
  dailyTargetScore: number;
}

interface CRMStore {
  activeTab: string;
  sidebarExpanded: boolean;
  currentUser: User | null;
  sessionLoading: boolean;
  dbMode: 'local' | 'supabase';
  leads: Lead[];
  notes: Record<string, LeadNote[]>;
  activities: Record<string, LeadActivity[]>;
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  tasks: Task[];
  team: User[];
  auditLogs: AuditLog[];
  settings: Settings;
  typingState: Record<string, boolean>; // key: conversationId, value: isTyping

  // Auth actions
  login: (email: string, password: string) => Promise<{ success: boolean; error: string | null }>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  syncData: () => Promise<void>;
  logAuditEvent: (action: AuditLog['action'], details: string) => Promise<void>;

  // Navigation actions
  setActiveTab: (tab: string) => void;
  toggleSidebar: () => void;

  // Leads actions
  addLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'updatedAt' | 'aiScore' | 'aiSummary'>) => Promise<void>;
  updateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  addLeadNote: (leadId: string, authorId: string, authorName: string, content: string) => Promise<void>;
  deleteLeadNote: (leadId: string, noteId: string) => Promise<void>;
  addLeadActivity: (leadId: string, userId: string, userName: string, type: LeadActivity['type'], title: string, description: string) => Promise<void>;

  // Tasks actions
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'assignedName' | 'status'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addTaskUpdate: (taskId: string, note: string, nextStatus?: TaskStatus) => Promise<void>;
  adminUpdateTask: (id: string, updates: Partial<Task>) => Promise<void>;

  // Calendar actions
  addMeeting: (meeting: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'type' | 'status' | 'assignedName'>) => Promise<void>;

  // Messaging actions
  sendMessage: (conversationId: string, content: string, senderType: 'user' | 'contact' | 'system', senderId: string, senderName: string) => Promise<void>;
  setTyping: (conversationId: string, isTyping: boolean) => void;
  clearUnreadCount: (conversationId: string) => Promise<void>;

  // Settings actions
  updateSettings: (settings: Partial<Settings>) => Promise<void>;

  // Team actions
  createTeamMember: (user: User, password?: string) => Promise<void>;
  updateTeamMember: (id: string, updates: Partial<User>, password?: string) => Promise<void>;
  deleteTeamMember: (id: string) => Promise<void>;
  updatePassword: (userId: string, newPassword: string) => Promise<void>;
}

export const useCRMStore = create<CRMStore>((set, get) => ({
  activeTab: 'dashboard',
  sidebarExpanded: true,
  currentUser: null,
  sessionLoading: true,
  dbMode: CRMDatabaseService.isSupabaseEnabled() ? 'supabase' : 'local',
  leads: [],
  notes: {},
  activities: {},
  conversations: [],
  messages: {},
  tasks: [],
  team: [],
  auditLogs: [],
  typingState: {},
  settings: {
    agencyName: 'STATE AI',
    logoText: 'STATE.AI',
    accentColor: '#FFFFFF',
    systemPrompt: `You are the lead intelligence agent for STATE AI. Your objective is to follow up with leads, answer their technical queries about custom AI integrations (RAG workflows, custom LLM fine-tuning, voice setters, API agents), qualify their budget and timeline, and seamlessly guide them towards scheduling a demo.\n\nBe professional, highly technical yet accessible, concise, and focused on business value (ROI, cost reductions, operational scaling).`,
    openAiKey: 'sk-proj-••••••••••••••••••••••••••••••••U9a1',
    anthropicKey: 'sk-ant-••••••••••••••••••••••••••••••••Zp2b',
    makeWebhookUrl: 'https://hook.us1.make.com/ag3p9x21s...',
    emailAutomation: true,
    whatsappAutomation: true,
    smsAutomation: false,
    dailyTargetScore: 50,
  },

  login: async (email, password) => {
    set({ sessionLoading: true });
    const { user, error } = await CRMDatabaseService.login(email, password);
    if (user) {
      set({ currentUser: user, sessionLoading: false });
      await get().syncData();
      await get().logAuditEvent('login', `${user.fullName} logged in successfully.`);
      return { success: true, error: null };
    }
    set({ sessionLoading: false });
    return { success: false, error };
  },

  logout: async () => {
    const user = get().currentUser;
    if (user) {
      await get().logAuditEvent('logout', `${user.fullName} logged out.`);
    }
    await CRMDatabaseService.logout();
    set({ currentUser: null, leads: [], tasks: [], conversations: [], notes: {}, activities: {}, messages: {}, auditLogs: [] });
  },

  restoreSession: async () => {
    set({ sessionLoading: true });
    const user = CRMDatabaseService.getCurrentUser();
    if (user) {
      set({ currentUser: user });
      await get().syncData();
    }
    set({ sessionLoading: false });
  },

  syncData: async () => {
    const user = get().currentUser;
    if (!user) return;

    try {
      const team = await CRMDatabaseService.getTeamMembers();
      const settings = await CRMDatabaseService.getSettings();
      let rawLeads = await CRMDatabaseService.getLeads();
      let rawTasks = await CRMDatabaseService.getTasks();
      let rawConvs = await CRMDatabaseService.getConversations();

      // Role filter constraints: Appointment Setters only access assigned records
      if (user.role === 'setter') {
        rawLeads = rawLeads.filter(l => l.assignedTo === user.id);
        rawTasks = rawTasks.filter(t => t.assignedTo === user.id);
        rawConvs = rawConvs.filter(c => c.assignedTo === user.id);
      }

      let auditLogs: AuditLog[] = [];
      if (user.role === 'admin' || user.role === 'super_admin' || user.role === 'manager') {
        auditLogs = await CRMDatabaseService.getAuditLogs();
      }

      const notes: Record<string, LeadNote[]> = {};
      const activities: Record<string, LeadActivity[]> = {};

      for (const lead of rawLeads) {
        const leadNotes = await CRMDatabaseService.getNotes(lead.id);
        const leadActivities = await CRMDatabaseService.getActivities(lead.id);
        notes[lead.id] = leadNotes;
        activities[lead.id] = leadActivities;
      }

      const messages: Record<string, Message[]> = {};
      for (const conv of rawConvs) {
        const convMessages = await CRMDatabaseService.getMessages(conv.id);
        messages[conv.id] = convMessages;
      }

      set({
        leads: rawLeads,
        tasks: rawTasks,
        conversations: rawConvs,
        team,
        settings: settings || get().settings,
        notes,
        activities,
        messages,
        auditLogs
      });
    } catch (e) {
      console.error('Database synchronization failed:', e);
    }
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  toggleSidebar: () => set((state) => ({ sidebarExpanded: !state.sidebarExpanded })),

  logAuditEvent: async (action, details) => {
    const user = get().currentUser;
    if (!user) return;
    const now = new Date().toISOString();
    const newLog: AuditLog = {
      id: `audit-${generateId()}`,
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      action,
      details,
      createdAt: now
    };
    await CRMDatabaseService.insertAuditLog(newLog);
    // Keep local state in sync
    const currentLogs = get().auditLogs;
    set({ auditLogs: [newLog, ...currentLogs] });
  },

  // Leads
  addLead: async (newLeadData) => {
    const id = `lead-${generateId()}`;
    const now = new Date().toISOString();
    
    const dealVal = Number(newLeadData.dealValue) || 5000;
    let aiScore = Math.floor(Math.random() * 30) + 60; // 60-90
    if (newLeadData.priority === 'urgent' || newLeadData.priority === 'high') aiScore += 10;
    if (dealVal > 15000) aiScore += 8;
    aiScore = Math.min(100, Math.max(0, aiScore));

    const aiSummary = `AI Agent analyzed lead profile. High fit for ${newLeadData.interestedService || 'custom automation'}. Main pain points around ${newLeadData.painPoints || 'general inefficiencies'}. Recommended next step: Schedule discovery call immediately.`;

    const newLead: Lead = {
      ...newLeadData,
      id,
      aiScore,
      aiSummary,
      createdAt: now,
      updatedAt: now,
    };

    await CRMDatabaseService.upsertLead(newLead);

    const activity: LeadActivity = {
      id: `act-${generateId()}`,
      leadId: id,
      userId: get().currentUser?.id || 'system',
      userName: get().currentUser?.fullName || 'AI System',
      type: 'created',
      title: 'Lead Created',
      description: `Lead added manually in system by ${get().currentUser?.fullName || 'admin'}. Assigned to ${get().team.find(t => t.id === newLeadData.assignedTo)?.fullName || 'Unassigned'}.`,
      createdAt: now
    };
    await CRMDatabaseService.insertActivity(activity);
    await get().logAuditEvent('create_lead', `Created lead "${newLead.fullName}" of business "${newLead.businessName}".`);

    // Auto-create a conversation channel if they have whatsapp or phone
    const hasConversations = get().conversations.some(c => c.leadId === id);

    if (!hasConversations && (newLead.whatsapp || newLead.phone)) {
      const convId = `conv-${generateId()}`;
      const assUser = get().team.find(t => t.id === newLead.assignedTo);
      
      const newConv: Conversation = {
        id: convId,
        leadId: id,
        leadName: newLead.fullName,
        leadAvatar: '',
        leadCompany: newLead.businessName,
        channel: newLead.whatsapp ? 'whatsapp' : 'sms',
        assignedTo: newLead.assignedTo,
        assignedName: assUser?.fullName || 'Sarah Chen',
        status: 'open',
        lastMessage: 'Lead added to CRM system.',
        lastMessageAt: now,
        unreadCount: 0,
        isOnline: true,
        phone: newLead.whatsapp || newLead.phone
      };
      
      await CRMDatabaseService.upsertConversation(newConv);

      const sysMsg: Message = {
        id: `msg-${generateId()}`,
        conversationId: convId,
        senderType: 'system',
        senderId: 'system',
        senderName: 'CRM Bot',
        content: 'Conversation channel initialized. Lead is ready for contact.',
        messageType: 'template',
        isRead: true,
        createdAt: now
      };
      await CRMDatabaseService.insertMessage(sysMsg);
    }

    await get().syncData();
  },

  updateLead: async (id, updates) => {
    const now = new Date().toISOString();
    const leads = get().leads;
    const currentLead = leads.find((l) => l.id === id);
    if (!currentLead) return;

    let assignmentHistory = currentLead.assignmentHistory || [];
    if (updates.assignedTo !== undefined && updates.assignedTo !== currentLead.assignedTo) {
      const prevId = currentLead.assignedTo || 'unassigned';
      const prevUser = get().team.find(m => m.id === prevId);
      const prevName = prevUser ? prevUser.fullName : 'Unassigned';

      const newId = updates.assignedTo || 'unassigned';
      const newUser = get().team.find(m => m.id === newId);
      const newName = newUser ? newUser.fullName : 'Unassigned';

      const reassignmentLog = {
        leadId: id,
        previousOwnerId: prevId,
        previousOwnerName: prevName,
        newOwnerId: newId,
        newOwnerName: newName,
        changedById: get().currentUser?.id || 'system',
        changedByName: get().currentUser?.fullName || 'System',
        timestamp: now
      };
      assignmentHistory = [...assignmentHistory, reassignmentLog];

      // Insert lead activity log
      const reassignmentAct: LeadActivity = {
        id: `act-${generateId()}`,
        leadId: id,
        userId: get().currentUser?.id || 'system',
        userName: get().currentUser?.fullName || 'AI System',
        type: 'assigned',
        title: 'Lead Owner Reassigned',
        description: `Owner reassigned from ${prevName} to ${newName}.`,
        createdAt: now
      };
      await CRMDatabaseService.insertActivity(reassignmentAct);
      await get().logAuditEvent('edit_lead', `Reassigned lead "${currentLead.fullName}" from ${prevName} to ${newName}.`);
    }

    const updatedLead: Lead = {
      ...currentLead,
      ...updates,
      assignmentHistory,
      updatedAt: now
    };

    await CRMDatabaseService.upsertLead(updatedLead);

    if (updates.status && updates.status !== currentLead.status) {
      const activity: LeadActivity = {
        id: `act-${generateId()}`,
        leadId: id,
        userId: get().currentUser?.id || 'system',
        userName: get().currentUser?.fullName || 'AI System',
        type: 'status_change',
        title: 'Lead Stage Updated',
        description: `Stage moved from ${currentLead.status} to ${updates.status}.`,
        createdAt: now
      };
      await CRMDatabaseService.insertActivity(activity);
      await get().logAuditEvent('update_status', `Updated status of lead "${currentLead.fullName}" to ${updates.status}.`);
    }

    // Handle demo meeting task sync
    if (
      updates.demoDate !== undefined ||
      updates.demoTime !== undefined ||
      updates.googleMeetLink !== undefined ||
      updates.meetingStatus !== undefined ||
      updates.meetingNotes !== undefined
    ) {
      const existingMeeting = get().tasks.find(t => t.leadId === id && t.type === 'meeting');
      const title = `Demo Call with ${updatedLead.fullName}`;
      const dueDate = updatedLead.demoDate 
        ? `${updatedLead.demoDate}T${updatedLead.demoTime || '12:00'}:00.000Z`
        : new Date().toISOString();
      const meetPart = updatedLead.googleMeetLink ? `Google Meet: ${updatedLead.googleMeetLink}\n\n` : '';
      const notesPart = updatedLead.meetingNotes ? `Notes: ${updatedLead.meetingNotes}` : '';
      const description = `${meetPart}${notesPart}`.trim();
      const status = updatedLead.meetingStatus === 'completed' ? 'completed' : 'pending';
      const completedAt = status === 'completed' ? now : undefined;

      const assignedTo = updatedLead.assignedTo || get().currentUser?.id || '';
      const assignedUser = get().team.find(m => m.id === assignedTo);
      const assignedName = assignedUser ? assignedUser.fullName : (get().currentUser?.fullName || 'Unassigned');

      if (existingMeeting) {
        await CRMDatabaseService.upsertTask({
          ...existingMeeting,
          title,
          dueDate,
          description,
          status,
          completedAt,
          assignedTo,
          assignedName
        });
      } else if (updatedLead.demoDate) {
        await CRMDatabaseService.upsertTask({
          id: `task-${generateId()}`,
          title,
          description,
          type: 'meeting',
          priority: 'high',
          status,
          dueDate,
          leadId: id,
          leadName: updatedLead.fullName,
          assignedTo,
          assignedName,
          createdBy: get().currentUser?.id || 'system',
          completedAt,
          createdAt: now,
          updatedAt: now
        });

        // Log Activity for demo scheduled
        const scheduleAct: LeadActivity = {
          id: `act-${generateId()}`,
          leadId: id,
          userId: get().currentUser?.id || 'system',
          userName: get().currentUser?.fullName || 'AI System',
          type: 'meeting',
          title: 'Demo Meeting Scheduled',
          description: `Demo scheduled for ${updatedLead.demoDate} at ${updatedLead.demoTime || '12:00'} (Google Meet Link: ${updatedLead.googleMeetLink || 'None'}).`,
          createdAt: now
        };
        await CRMDatabaseService.insertActivity(scheduleAct);
      }
    }

    await get().syncData();
  },

  deleteLead: async (id) => {
    const lead = get().leads.find(l => l.id === id);
    await CRMDatabaseService.deleteLead(id);
    if (lead) {
      await get().logAuditEvent('delete_lead', `Deleted lead "${lead.fullName}".`);
    }
    await get().syncData();
  },

  addLeadNote: async (leadId, authorId, authorName, content) => {
    const id = `note-${generateId()}`;
    const now = new Date().toISOString();
    
    const newNote: LeadNote = {
      id,
      leadId,
      authorId,
      authorName,
      content,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    };

    await CRMDatabaseService.upsertNote(newNote);

    const activity: LeadActivity = {
      id: `act-${generateId()}`,
      leadId,
      userId: authorId,
      userName: authorName,
      type: 'note_added',
      title: 'New Note Appended',
      description: content.length > 60 ? `${content.substring(0, 57)}...` : content,
      createdAt: now
    };
    await CRMDatabaseService.insertActivity(activity);

    await get().syncData();
  },

  deleteLeadNote: async (leadId, noteId) => {
    await CRMDatabaseService.deleteNote(leadId, noteId);
    await get().syncData();
  },

  addLeadActivity: async (leadId, userId, userName, type, title, description) => {
    const activity: LeadActivity = {
      id: `act-${generateId()}`,
      leadId,
      userId,
      userName,
      type,
      title,
      description,
      createdAt: new Date().toISOString()
    };
    await CRMDatabaseService.insertActivity(activity);
    await get().syncData();
  },

  // Tasks
  addTask: async (taskData) => {
    const id = `task-${generateId()}`;
    const now = new Date().toISOString();
    const assignedUser = get().team.find((u) => u.id === taskData.assignedTo);
    
    const newTask: Task = {
      ...taskData,
      id,
      status: 'pending',
      assignedName: assignedUser?.fullName || 'Unassigned',
      createdAt: now,
      updatedAt: now,
      updates: []
    };

    await CRMDatabaseService.upsertTask(newTask);

    if (taskData.leadId) {
      const activity: LeadActivity = {
        id: `act-${generateId()}`,
        leadId: taskData.leadId,
        userId: taskData.createdBy,
        userName: get().currentUser?.fullName || 'System',
        type: 'meeting',
        title: `Task Scheduled: ${taskData.title}`,
        description: `Task due by ${new Date(taskData.dueDate).toLocaleDateString()}. Assigned to ${newTask.assignedName}.`,
        createdAt: now
      };
      await CRMDatabaseService.insertActivity(activity);
    }

    await get().logAuditEvent('complete_task', `Created task "${newTask.title}" assigned to ${newTask.assignedName}.`);
    await get().syncData();
  },

  updateTask: async (id, updates) => {
    const currentTask = get().tasks.find(t => t.id === id);
    if (!currentTask) return;

    const updatedTask: Task = {
      ...currentTask,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await CRMDatabaseService.upsertTask(updatedTask);
    await get().logAuditEvent('complete_task', `Updated task details for "${currentTask.title}".`);
    await get().syncData();
  },

  toggleTask: async (id) => {
    const currentTask = get().tasks.find(t => t.id === id);
    if (!currentTask) return;

    const now = new Date().toISOString();
    const nextStatus = currentTask.status === 'completed' ? 'pending' : 'completed';
    const completedAt = nextStatus === 'completed' ? now : undefined;

    const updatedTask: Task = {
      ...currentTask,
      status: nextStatus,
      completedAt,
      updatedAt: now
    };

    await CRMDatabaseService.upsertTask(updatedTask);

    if (currentTask.leadId) {
      const activity: LeadActivity = {
        id: `act-${generateId()}`,
        leadId: currentTask.leadId,
        userId: currentTask.assignedTo,
        userName: currentTask.assignedName,
        type: 'status_change',
        title: nextStatus === 'completed' ? 'Task Completed' : 'Task Reopened',
        description: `Completed task: "${currentTask.title}"`,
        createdAt: now
      };
      await CRMDatabaseService.insertActivity(activity);
    }

    await get().logAuditEvent('complete_task', `Task "${currentTask.title}" marked as ${nextStatus}.`);
    await get().syncData();
  },

  deleteTask: async (id) => {
    const currentTask = get().tasks.find(t => t.id === id);
    await CRMDatabaseService.deleteTask(id);
    if (currentTask) {
      await get().logAuditEvent('complete_task', `Deleted task "${currentTask.title}".`);
    }
    await get().syncData();
  },

  addTaskUpdate: async (taskId, note, nextStatus) => {
    const currentTask = get().tasks.find(t => t.id === taskId);
    if (!currentTask) return;

    const now = new Date().toISOString();
    const user = get().currentUser;
    const authorName = user ? user.fullName : 'System';

    const newUpdate: TaskUpdate = {
      authorName,
      note,
      timestamp: now,
      statusChange: nextStatus ? `Status changed to ${nextStatus}` : undefined
    };

    const updatedTask: Task = {
      ...currentTask,
      updates: [...(currentTask.updates || []), newUpdate],
      status: nextStatus || currentTask.status,
      completedAt: nextStatus === 'completed' ? now : currentTask.completedAt,
      updatedAt: now
    };

    await CRMDatabaseService.upsertTask(updatedTask);

    if (currentTask.leadId) {
      const activity: LeadActivity = {
        id: `act-${generateId()}`,
        leadId: currentTask.leadId,
        userId: user?.id || 'system',
        userName: authorName,
        type: 'note_added',
        title: 'Task Action Update',
        description: `Task "${currentTask.title}": ${note}` + (nextStatus ? ` (Status: ${nextStatus})` : ''),
        createdAt: now
      };
      await CRMDatabaseService.insertActivity(activity);
    }

    await get().logAuditEvent('complete_task', `Updated task "${currentTask.title}"` + (nextStatus ? ` (Status: ${nextStatus})` : ''));
    await get().syncData();
  },

  adminUpdateTask: async (id, updates) => {
    const currentTask = get().tasks.find(t => t.id === id);
    if (!currentTask) return;

    const assignedUser = updates.assignedTo 
      ? get().team.find(m => m.id === updates.assignedTo)
      : null;
    const assignedName = assignedUser ? assignedUser.fullName : currentTask.assignedName;

    const updatedTask: Task = {
      ...currentTask,
      ...updates,
      assignedName,
      updatedAt: new Date().toISOString()
    };

    await CRMDatabaseService.upsertTask(updatedTask);
    await get().logAuditEvent('settings_change', `Admin updated task details for "${currentTask.title}".`);
    await get().syncData();
  },

  // Calendar Meetings
  addMeeting: async (meetingData) => {
    const id = `task-${generateId()}`;
    const now = new Date().toISOString();
    const assignedUser = get().team.find((u) => u.id === meetingData.assignedTo);

    const newMeeting: Task = {
      ...meetingData,
      id,
      type: 'meeting',
      status: 'pending',
      assignedName: assignedUser?.fullName || 'Unassigned',
      createdAt: now,
      updatedAt: now,
    };

    await CRMDatabaseService.upsertTask(newMeeting);

    if (meetingData.leadId) {
      const activity: LeadActivity = {
        id: `act-${generateId()}`,
        leadId: meetingData.leadId,
        userId: meetingData.createdBy,
        userName: get().currentUser?.fullName || 'System',
        type: 'meeting',
        title: `Meeting Booked`,
        description: `Scheduled discovery demo at ${new Date(meetingData.dueDate).toLocaleString()}.`,
        createdAt: now
      };
      await CRMDatabaseService.insertActivity(activity);

      const lead = get().leads.find(l => l.id === meetingData.leadId);
      if (lead && (lead.status === 'new' || lead.status === 'contacted' || lead.status === 'interested')) {
        await get().updateLead(lead.id, { status: 'demo_scheduled' });
      }
    }

    await get().logAuditEvent('book_meeting', `Booked meeting "${newMeeting.title}" with client ${newMeeting.leadName || 'Internal'}.`);
    await get().syncData();
  },

  // Conversations & Interactive Simulated Bot replies
  sendMessage: async (conversationId, content, senderType, senderId, senderName) => {
    const now = new Date().toISOString();
    const messageId = `msg-${generateId()}`;
    
    const newMessage: Message = {
      id: messageId,
      conversationId,
      senderType,
      senderId,
      senderName,
      content,
      messageType: 'text',
      isRead: senderType === 'user' || senderType === 'system',
      createdAt: now,
    };

    await CRMDatabaseService.insertMessage(newMessage);

    const conv = get().conversations.find((c) => c.id === conversationId);
    if (conv) {
      const updatedConv: Conversation = {
        ...conv,
        lastMessage: content,
        lastMessageAt: now,
        unreadCount: senderType === 'contact' ? conv.unreadCount + 1 : 0
      };
      await CRMDatabaseService.upsertConversation(updatedConv);
    }

    set((state) => {
      const activeMsgs = state.messages[conversationId] || [];
      const updatedConvs = state.conversations.map((c) => {
        if (c.id === conversationId) {
          return {
            ...c,
            lastMessage: content,
            lastMessageAt: now,
            unreadCount: senderType === 'contact' ? c.unreadCount + 1 : 0
          };
        }
        return c;
      });

      return {
        messages: {
          ...state.messages,
          [conversationId]: [...activeMsgs, newMessage]
        },
        conversations: updatedConvs
      };
    });

    if (senderType === 'user') {
      const conversation = get().conversations.find(c => c.id === conversationId);
      const lead = get().leads.find(l => l.id === conversation?.leadId);
      if (!conversation || !lead) return;

      setTimeout(() => {
        set((state) => ({
          typingState: { ...state.typingState, [conversationId]: true }
        }));
      }, 600);

      setTimeout(async () => {
        const leadName = lead.fullName;
        const businessName = lead.businessName;
        const interest = lead.interestedService;
        const budget = lead.budget;
        const painPoints = lead.painPoints;

        let reply = '';
        const input = content.toLowerCase();
        
        if (input.includes('price') || input.includes('cost') || input.includes('budget') || input.includes('much')) {
          reply = `Thanks for the details. Our budget is around ${budget}. We can definitely allocate that if we see proof of concept. Do you have flexible onboarding fees or is it all flat-rate?`;
        } else if (input.includes('demo') || input.includes('call') || input.includes('zoom') || input.includes('meet') || input.includes('schedule')) {
          reply = `That sounds perfect. How about next Tuesday at 11 AM EST? Or let me know if you can send a Calendly link. I'll make sure our lead tech architect joins as well.`;
        } else if (input.includes('security') || input.includes('hipaa') || input.includes('gdpr') || input.includes('data')) {
          reply = `Data security is critical for us at ${businessName}, especially since we handle sensitive database fields. Where are your servers hosted, and do you sign custom NDAs or BAAs?`;
        } else if (input.includes('how') || input.includes('workflow') || input.includes('custom') || input.includes('integrate')) {
          reply = `We currently run on ${lead.currentSoftware}. Your implementation of "${interest}" would need to pull records automatically. Do you provide a staging sandbox for testing before push to production?`;
        } else {
          const responses = [
            `That makes a lot of sense. Our biggest hurdle is resolving "${painPoints}". Can we structure a 30-day pilot to test out the AI agent's accuracy?`,
            `Appreciate the follow-up, Sarah. I spoke with our VP of Operations and they are very interested in the "${interest}" concept. What are the typical timeline steps to go live?`,
            `Let's schedule some time to discuss this further. I'd like to see a custom mockup mapping our customer support routing logs to your model. Is that possible?`
          ];
          reply = responses[Math.floor(Math.random() * responses.length)];
        }

        const replyId = `msg-${generateId()}`;
        const replyMsg: Message = {
          id: replyId,
          conversationId,
          senderType: 'contact',
          senderId: lead.id,
          senderName: leadName,
          content: reply,
          messageType: 'text',
          isRead: get().activeTab === 'conversations',
          createdAt: new Date().toISOString()
        };

        await CRMDatabaseService.insertMessage(replyMsg);
        
        const updatedConv: Conversation = {
          ...conversation,
          lastMessage: reply,
          lastMessageAt: replyMsg.createdAt,
          unreadCount: get().activeTab === 'conversations' ? 0 : conversation.unreadCount + 1
        };
        await CRMDatabaseService.upsertConversation(updatedConv);

        set((state) => {
          const currentMsgs = state.messages[conversationId] || [];
          const updatedConvs = state.conversations.map((c) => {
            if (c.id === conversationId) {
              return {
                ...c,
                lastMessage: reply,
                lastMessageAt: replyMsg.createdAt,
                unreadCount: state.activeTab === 'conversations' ? 0 : c.unreadCount + 1
              };
            }
            return c;
          });

          const updatedTyping = { ...state.typingState };
          delete updatedTyping[conversationId];

          return {
            messages: {
              ...state.messages,
              [conversationId]: [...currentMsgs, replyMsg]
            },
            conversations: updatedConvs,
            typingState: updatedTyping
          };
        });

        const activity: LeadActivity = {
          id: `act-${generateId()}`,
          leadId: lead.id,
          userId: lead.id,
          userName: leadName,
          type: 'message',
          title: 'Inbound Message Received',
          description: `WhatsApp/SMS: "${reply.substring(0, 60)}..."`,
          createdAt: new Date().toISOString()
        };
        await CRMDatabaseService.insertActivity(activity);

      }, 2500);
    }
  },

  setTyping: (conversationId, isTyping) => set((state) => {
    const updatedTyping = { ...state.typingState };
    if (isTyping) {
      updatedTyping[conversationId] = true;
    } else {
      delete updatedTyping[conversationId];
    }
    return { typingState: updatedTyping };
  }),

  clearUnreadCount: async (conversationId) => {
    const conv = get().conversations.find(c => c.id === conversationId);
    if (conv && conv.unreadCount > 0) {
      const updatedConv: Conversation = { ...conv, unreadCount: 0 };
      await CRMDatabaseService.upsertConversation(updatedConv);
    }
    set((state) => ({
      conversations: state.conversations.map((c) => 
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      )
    }));
  },

  // Settings
  updateSettings: async (newSettings) => {
    const updated = { ...get().settings, ...newSettings };
    await CRMDatabaseService.updateSettings(updated);
    set({ settings: updated });
    await get().logAuditEvent('settings_change', 'Updated global settings configuration.');
  },

  // Team Actions
  createTeamMember: async (user, password) => {
    await CRMDatabaseService.createTeamMember(user, password);
    await get().syncData();
    await get().logAuditEvent('reset_password', `Created team member profile for "${user.fullName}" (${user.email}).`);
  },

  updateTeamMember: async (id, updates, password) => {
    await CRMDatabaseService.updateTeamMember(id, updates, password);
    await get().syncData();
    const member = get().team.find(m => m.id === id);
    await get().logAuditEvent('reset_password', `Updated team member profile details for "${member?.fullName || id}".`);
  },

  deleteTeamMember: async (id) => {
    const member = get().team.find(m => m.id === id);
    await CRMDatabaseService.deleteTeamMember(id);
    await get().syncData();
    await get().logAuditEvent('reset_password', `Deleted team member profile for "${member?.fullName || id}".`);
  },

  updatePassword: async (userId, newPassword) => {
    await CRMDatabaseService.updatePassword(userId, newPassword);
    const member = get().team.find(m => m.id === userId);
    await get().logAuditEvent('reset_password', `Updated password credentials for "${member?.fullName || get().currentUser?.fullName}".`);
  }
}));
