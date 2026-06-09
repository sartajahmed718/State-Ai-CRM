import { supabase } from './supabase';
import Cookies from 'js-cookie';
import { Lead, LeadNote, LeadActivity, Conversation, Message, Task, User, UserRole, AuditLog } from '@/types';
import { mockLeads } from '@/data/mock-leads';
import { mockTeam } from '@/data/mock-team';
import { generateId } from './utils';

const SESSION_COOKIE_NAME = 'crm_session';

// Helper: Translate DB snake_case object to camelCase Lead object
function mapDbLead(dbLead: any): Lead {
  return {
    id: dbLead.id,
    fullName: dbLead.full_name,
    businessName: dbLead.business_name || '',
    email: dbLead.email || '',
    phone: dbLead.phone || '',
    whatsapp: dbLead.phone || '', // Map phone to whatsapp for consistency
    website: dbLead.website || '',
    industry: dbLead.industry || '',
    country: dbLead.country || '',
    city: dbLead.city || '',
    linkedin: dbLead.linkedin || '',
    instagram: dbLead.instagram || '',
    leadSource: dbLead.lead_source || 'website',
    employeeCount: dbLead.employee_count || '1-10',
    monthlyRevenue: dbLead.monthly_revenue || '$0',
    currentSoftware: dbLead.current_software || '',
    interestedService: dbLead.interested_service || '',
    painPoints: dbLead.pain_points || '',
    budget: dbLead.budget || '$0',
    status: dbLead.status || 'new',
    priority: dbLead.priority || 'medium',
    dealValue: Number(dbLead.deal_value) || 0,
    assignedTo: dbLead.assigned_to || '',
    tags: Array.isArray(dbLead.tags) ? dbLead.tags : [],
    aiScore: Number(dbLead.ai_score) || 0,
    aiSummary: dbLead.ai_summary || '',
    lastContacted: dbLead.last_contacted || '',
    nextFollowUp: dbLead.next_follow_up || '',
    createdAt: dbLead.created_at,
    updatedAt: dbLead.updated_at,
    demoDate: dbLead.demo_date || '',
    demoTime: dbLead.demo_time || '',
    googleMeetLink: dbLead.google_meet_link || '',
    meetingStatus: dbLead.meeting_status || '',
    meetingNotes: dbLead.meeting_notes || '',
    followUpStatus: dbLead.follow_up_status || '',
    assignmentHistory: dbLead.assignment_history
      ? (typeof dbLead.assignment_history === 'string'
          ? JSON.parse(dbLead.assignment_history)
          : dbLead.assignment_history)
      : [],
  };
}

// Helper: Translate camelCase Lead object to DB snake_case object
function mapLeadToDb(lead: Partial<Lead>): any {
  const dbObj: any = {};
  if (lead.id !== undefined) dbObj.id = lead.id;
  if (lead.fullName !== undefined) dbObj.full_name = lead.fullName;
  if (lead.businessName !== undefined) dbObj.business_name = lead.businessName;
  if (lead.email !== undefined) dbObj.email = lead.email;
  if (lead.phone !== undefined) dbObj.phone = lead.phone;
  if (lead.website !== undefined) dbObj.website = lead.website;
  if (lead.industry !== undefined) dbObj.industry = lead.industry;
  if (lead.country !== undefined) dbObj.country = lead.country;
  if (lead.city !== undefined) dbObj.city = lead.city;
  if (lead.linkedin !== undefined) dbObj.linkedin = lead.linkedin;
  if (lead.instagram !== undefined) dbObj.instagram = lead.instagram;
  if (lead.leadSource !== undefined) dbObj.lead_source = lead.leadSource;
  if (lead.employeeCount !== undefined) dbObj.employee_count = lead.employeeCount;
  if (lead.monthlyRevenue !== undefined) dbObj.monthly_revenue = lead.monthlyRevenue;
  if (lead.currentSoftware !== undefined) dbObj.current_software = lead.currentSoftware;
  if (lead.interestedService !== undefined) dbObj.interested_service = lead.interestedService;
  if (lead.painPoints !== undefined) dbObj.pain_points = lead.painPoints;
  if (lead.budget !== undefined) dbObj.budget = lead.budget;
  if (lead.status !== undefined) dbObj.status = lead.status;
  if (lead.priority !== undefined) dbObj.priority = lead.priority;
  if (lead.dealValue !== undefined) dbObj.deal_value = lead.dealValue;
  if (lead.assignedTo !== undefined) dbObj.assigned_to = lead.assignedTo || null;
  if (lead.tags !== undefined) dbObj.tags = lead.tags;
  if (lead.aiScore !== undefined) dbObj.ai_score = lead.aiScore;
  if (lead.aiSummary !== undefined) dbObj.ai_summary = lead.aiSummary;
  if (lead.lastContacted !== undefined) dbObj.last_contacted = lead.lastContacted;
  if (lead.nextFollowUp !== undefined) dbObj.next_follow_up = lead.nextFollowUp;
  if (lead.demoDate !== undefined) dbObj.demo_date = lead.demoDate;
  if (lead.demoTime !== undefined) dbObj.demo_time = lead.demoTime;
  if (lead.googleMeetLink !== undefined) dbObj.google_meet_link = lead.googleMeetLink;
  if (lead.meetingStatus !== undefined) dbObj.meeting_status = lead.meetingStatus;
  if (lead.meetingNotes !== undefined) dbObj.meeting_notes = lead.meetingNotes;
  if (lead.followUpStatus !== undefined) dbObj.follow_up_status = lead.followUpStatus;
  if (lead.assignmentHistory !== undefined) dbObj.assignment_history = lead.assignmentHistory;
  return dbObj;
}

// Helper: Translate DB snake_case Task
function mapDbTask(dbTask: any): Task {
  return {
    id: dbTask.id,
    title: dbTask.title,
    description: dbTask.description || '',
    type: dbTask.type || 'follow_up',
    priority: dbTask.priority || 'medium',
    status: dbTask.status || 'pending',
    dueDate: dbTask.due_date,
    leadId: dbTask.lead_id || undefined,
    leadName: dbTask.lead_name || undefined,
    assignedTo: dbTask.assigned_to || '',
    assignedName: dbTask.profiles?.full_name || 'Unassigned',
    createdBy: dbTask.created_by || '',
    completedAt: dbTask.completed_at || undefined,
    createdAt: dbTask.created_at,
    updatedAt: dbTask.updated_at,
    meetingType: dbTask.meeting_type || 'follow_up',
    meetingOutcome: dbTask.meeting_outcome || 'pending',
    googleMeetLink: dbTask.google_meet_link || '',
    meetingNotes: dbTask.meeting_notes || '',
    updates: dbTask.updates
      ? (typeof dbTask.updates === 'string'
          ? JSON.parse(dbTask.updates)
          : dbTask.updates)
      : [],
  };
}

// Helper: Translate Task to DB snake_case
function mapTaskToDb(task: Partial<Task>): any {
  const dbObj: any = {};
  if (task.id !== undefined) dbObj.id = task.id;
  if (task.title !== undefined) dbObj.title = task.title;
  if (task.description !== undefined) dbObj.description = task.description;
  if (task.type !== undefined) dbObj.type = task.type;
  if (task.priority !== undefined) dbObj.priority = task.priority;
  if (task.status !== undefined) dbObj.status = task.status;
  if (task.dueDate !== undefined) dbObj.due_date = task.dueDate;
  if (task.leadId !== undefined) dbObj.lead_id = task.leadId || null;
  if (task.leadName !== undefined) dbObj.lead_name = task.leadName;
  if (task.assignedTo !== undefined) dbObj.assigned_to = task.assignedTo || null;
  if (task.createdBy !== undefined) dbObj.created_by = task.createdBy || null;
  if (task.completedAt !== undefined) dbObj.completed_at = task.completedAt || null;
  if (task.meetingType !== undefined) dbObj.meeting_type = task.meetingType;
  if (task.meetingOutcome !== undefined) dbObj.meeting_outcome = task.meetingOutcome;
  if (task.googleMeetLink !== undefined) dbObj.google_meet_link = task.googleMeetLink;
  if (task.meetingNotes !== undefined) dbObj.meeting_notes = task.meetingNotes;
  if (task.updates !== undefined) dbObj.updates = task.updates;
  return dbObj;
}

// ====================================================================
// LOCALSTORAGE MOCK IMPLEMENTATION (Adapter Fallback)
// ====================================================================
class LocalStorageClient {
  private isInitialized = false;

  private init() {
    if (this.isInitialized || typeof window === 'undefined') return;

    const checkAndSeed = (key: string, dummy: any) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(dummy));
      }
    };

    checkAndSeed('crm_leads', mockLeads);
    checkAndSeed('crm_team', mockTeam);
    checkAndSeed('crm_tasks', [
      {
        id: 'task-1',
        title: 'Call David Sterling (Demo)',
        description: 'Present custom Care AI chatbot.',
        type: 'demo',
        priority: 'high',
        status: 'pending',
        dueDate: '2026-05-29T14:00:00.000Z',
        leadId: 'lead-1',
        leadName: 'David Sterling',
        assignedTo: 'user-2',
        createdBy: 'user-1',
        createdAt: '2026-05-27T14:30:00.000Z',
        updatedAt: '2026-05-27T14:30:00.000Z'
      },
      {
        id: 'task-2',
        title: 'Finalize Proposal Review',
        description: 'Draft the pricing parameters.',
        type: 'proposal',
        priority: 'urgent',
        status: 'completed',
        dueDate: '2026-05-28T10:00:00.000Z',
        completedAt: '2026-05-28T09:10:00.000Z',
        leadId: 'lead-3',
        leadName: 'Marcus Vance',
        assignedTo: 'user-1',
        createdBy: 'user-1',
        createdAt: '2026-05-27T11:00:00.000Z',
        updatedAt: '2026-05-28T09:10:00.000Z'
      }
    ]);
    checkAndSeed('crm_conversations', [
      {
        id: 'conv-1',
        leadId: 'lead-1',
        leadName: 'David Sterling',
        leadCompany: 'Apex Health Systems',
        channel: 'whatsapp',
        assignedTo: 'user-2',
        assignedName: 'Sarah Chen',
        status: 'open',
        lastMessage: 'Sure, does tomorrow at 2 PM work?',
        lastMessageAt: '2026-05-28T16:20:00.000Z',
        unreadCount: 1,
        phone: '+1 555-0182'
      }
    ]);
    checkAndSeed('crm_messages', {
      'conv-1': [
        {
          id: 'm1-1',
          conversationId: 'conv-1',
          senderType: 'user',
          senderId: 'user-2',
          senderName: 'Sarah Chen',
          content: 'Hi David, let schedule a discovery call.',
          messageType: 'text',
          isRead: true,
          createdAt: '2026-05-28T16:05:00.000Z',
        },
        {
          id: 'm1-2',
          conversationId: 'conv-1',
          senderType: 'contact',
          senderId: 'lead-1',
          senderName: 'David Sterling',
          content: 'Sure, does tomorrow at 2 PM work?',
          messageType: 'text',
          isRead: false,
          createdAt: '2026-05-28T16:20:00.000Z',
        }
      ]
    });
    checkAndSeed('crm_activities', {
      'lead-1': [
        {
          id: 'act-1-1',
          leadId: 'lead-1',
          userId: 'system',
          userName: 'AI System',
          type: 'created',
          title: 'Lead Inbound',
          description: 'Lead submitted via main contact form.',
          createdAt: '2026-05-20T08:15:00.000Z'
        }
      ]
    });
    checkAndSeed('crm_notes', {
      'lead-1': [
        {
          id: 'note-1-1',
          leadId: 'lead-1',
          authorId: 'user-2',
          authorName: 'Sarah Chen',
          content: 'Discovery call request received. Customer wants integration.',
          isPinned: true,
          createdAt: '2026-05-20T10:15:00.000Z',
          updatedAt: '2026-05-20T10:15:00.000Z'
        }
      ]
    });
    checkAndSeed('crm_settings', {
      agencyName: 'STATE AI',
      logoText: 'STATE.AI',
      accentColor: '#FFFFFF',
      systemPrompt: 'You are the lead intelligence agent for STATE AI.',
      openAiKey: 'sk-proj-••••••••••••••••••••••••••••••••U9a1',
      anthropicKey: 'sk-ant-••••••••••••••••••••••••••••••••Zp2b',
      makeWebhookUrl: 'https://hook.us1.make.com/ag3p9x21s...',
      emailAutomation: true,
      whatsappAutomation: true,
      smsAutomation: false,
      dailyTargetScore: 50,
    });
    checkAndSeed('crm_audit_logs', []);

    this.isInitialized = true;
  }

  getData<T>(key: string): T {
    this.init();
    const data = localStorage.getItem(key);
    return (data ? JSON.parse(data) : null) as any;
  }

  setData(key: string, data: any) {
    this.init();
    localStorage.setItem(key, JSON.stringify(data));
  }
}

const localDb = new LocalStorageClient();

// ====================================================================
// CORE SERVICE PORT
// ====================================================================
export const CRMDatabaseService = {
  isSupabaseEnabled(): boolean {
    return !!supabase;
  },

  // Auth Operations
  async login(email: string, password: string): Promise<{ user: User | null; error: string | null }> {
    if (this.isSupabaseEnabled()) {
      try {
        const { data: authData, error: authError } = await supabase!.auth.signInWithPassword({
          email,
          password
        });
        
        if (authError || !authData.user) {
          return { user: null, error: authError?.message || 'Login failed.' };
        }

        // Fetch User profile from Profiles
        const { data: profile, error: profileError } = await supabase!
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();

        if (profileError || !profile) {
          // Fallback profile if profile not synced
          const fallbackUser: User = {
            id: authData.user.id,
            email: authData.user.email!,
            fullName: authData.user.email!.split('@')[0],
            role: 'setter',
            avatarUrl: '',
            isOnline: true
          };
          Cookies.set(SESSION_COOKIE_NAME, JSON.stringify(fallbackUser), { expires: 7 });
          return { user: fallbackUser, error: null };
        }

        const loggedUser: User = {
          id: profile.id,
          email: profile.email,
          fullName: profile.full_name || profile.email.split('@')[0],
          role: profile.role as UserRole,
          avatarUrl: '',
          phone: profile.phone,
          isOnline: true
        };

        // Persist session inside client-side cookie
        Cookies.set(SESSION_COOKIE_NAME, JSON.stringify(loggedUser), { expires: 7 });
        
        // Mark user online
        await supabase!.from('profiles').update({ is_online: true }).eq('id', profile.id);

        return { user: loggedUser, error: null };
      } catch (err: any) {
        return { user: null, error: err.message || 'System connectivity issue.' };
      }
    } else {
      // Mock Auth Fallback
      const team = localDb.getData<User[]>('crm_team') || [];
      
      let matchedMember = team.find(m => m.email.toLowerCase() === email.toLowerCase());
      
      // Seed fallback accounts if missing from team list
      if (!matchedMember) {
        if (email === 'admin@stateai.com' || email === 'sartaj@stateai.com') {
          matchedMember = {
            id: 'user-1',
            fullName: 'Sartaj Ahmed',
            email: 'sartaj@stateai.com',
            role: 'admin',
            avatarUrl: '',
            isOnline: true,
            status: 'active'
          };
        } else if (email === 'rahees@stateai.com') {
          matchedMember = {
            id: 'user-7',
            fullName: 'Rahees Amin',
            email: 'rahees@stateai.com',
            role: 'admin',
            avatarUrl: '',
            isOnline: true,
            status: 'active'
          };
        } else if (email === 'setter@stateai.com') {
          matchedMember = {
            id: 'user-2',
            fullName: 'Sarah Chen',
            email: 'setter@stateai.com',
            role: 'setter',
            avatarUrl: '',
            isOnline: true,
            status: 'active'
          };
        }
      }

      if (matchedMember) {
        // Check deactivation status
        if (matchedMember.status === 'deactivated') {
          return { user: null, error: 'Your employee account has been deactivated. Contact Sartaj Ahmed.' };
        }

        const passwords = localDb.getData<Record<string, string>>('crm_team_passwords') || {};
        const expectedPassword = passwords[matchedMember.id] || 'password123';

        if (password === expectedPassword) {
          const loggedUser: User = {
            ...matchedMember,
            isOnline: true
          };
          Cookies.set(SESSION_COOKIE_NAME, JSON.stringify(loggedUser), { expires: 7 });
          
          // Update online status in team array
          const updatedTeam = team.some(t => t.id === loggedUser.id)
            ? team.map(m => m.id === loggedUser.id ? { ...m, isOnline: true } : m)
            : [...team, matchedMember].map(m => m.id === loggedUser.id ? { ...m, isOnline: true } : m);
          localDb.setData('crm_team', updatedTeam);

          return { user: loggedUser, error: null };
        }
      }

      return { user: null, error: 'Invalid credentials. Check your email or password.' };
    }
  },

  async logout(): Promise<void> {
    const userJson = Cookies.get(SESSION_COOKIE_NAME);
    Cookies.remove(SESSION_COOKIE_NAME);

    if (userJson) {
      const user = JSON.parse(userJson) as User;
      if (this.isSupabaseEnabled()) {
        try {
          await supabase!.from('profiles').update({ is_online: false }).eq('id', user.id);
          await supabase!.auth.signOut();
        } catch (e) {
          console.error(e);
        }
      } else {
        const team = localDb.getData<User[]>('crm_team') || [];
        const updatedTeam = team.map(m => m.id === user.id ? { ...m, isOnline: false } : m);
        localDb.setData('crm_team', updatedTeam);
      }
    }
  },

  getCurrentUser(): User | null {
    const userJson = Cookies.get(SESSION_COOKIE_NAME);
    if (!userJson) return null;
    try {
      return JSON.parse(userJson) as User;
    } catch {
      return null;
    }
  },

  // DB Syncs
  async getLeads(): Promise<Lead[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error(error);
        return [];
      }
      return data.map(mapDbLead);
    } else {
      return localDb.getData<Lead[]>('crm_leads') || [];
    }
  },

  async upsertLead(lead: Lead): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbLead = mapLeadToDb(lead);
      const { error } = await supabase!.from('leads').upsert(dbLead);
      if (error) throw error;
    } else {
      const leads = localDb.getData<Lead[]>('crm_leads') || [];
      const exists = leads.some(l => l.id === lead.id);
      const updated = exists 
        ? leads.map(l => l.id === lead.id ? lead : l) 
        : [lead, ...leads];
      localDb.setData('crm_leads', updated);
    }
  },

  async deleteLead(id: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const { error } = await supabase!.from('leads').delete().eq('id', id);
      if (error) throw error;
    } else {
      const leads = localDb.getData<Lead[]>('crm_leads') || [];
      localDb.setData('crm_leads', leads.filter(l => l.id !== id));
      
      const convs = localDb.getData<Conversation[]>('crm_conversations') || [];
      localDb.setData('crm_conversations', convs.filter(c => c.leadId !== id));
    }
  },

  async getTasks(): Promise<Task[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('tasks')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error(error);
        return [];
      }
      return data.map(mapDbTask);
    } else {
      const tasks = localDb.getData<Task[]>('crm_tasks') || [];
      const team = localDb.getData<User[]>('crm_team') || [];
      
      return tasks.map(t => {
        const member = team.find(m => m.id === t.assignedTo);
        return {
          ...t,
          assignedName: member?.fullName || 'Sarah Chen'
        };
      });
    }
  },

  async upsertTask(task: Task): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbTask = mapTaskToDb(task);
      const { error } = await supabase!.from('tasks').upsert(dbTask);
      if (error) throw error;
    } else {
      const tasks = localDb.getData<Task[]>('crm_tasks') || [];
      const exists = tasks.some(t => t.id === task.id);
      const updated = exists 
        ? tasks.map(t => t.id === task.id ? task : t) 
        : [task, ...tasks];
      localDb.setData('crm_tasks', updated);
    }
  },

  async deleteTask(id: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const { error } = await supabase!.from('tasks').delete().eq('id', id);
      if (error) throw error;
    } else {
      const tasks = localDb.getData<Task[]>('crm_tasks') || [];
      localDb.setData('crm_tasks', tasks.filter(t => t.id !== id));
    }
  },

  async getConversations(): Promise<Conversation[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('conversations')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) {
        console.error(error);
        return [];
      }
      return data.map((dbC: any) => ({
        id: dbC.id,
        leadId: dbC.lead_id,
        leadName: dbC.lead_name,
        leadAvatar: '',
        leadCompany: dbC.lead_company || '',
        channel: dbC.channel || 'whatsapp',
        assignedTo: dbC.assigned_to || '',
        assignedName: dbC.assigned_name || 'Sarah Chen',
        status: dbC.status || 'open',
        lastMessage: dbC.last_message || '',
        lastMessageAt: dbC.last_message_at,
        unreadCount: Number(dbC.unread_count) || 0,
        isOnline: true,
        phone: dbC.phone || ''
      }));
    } else {
      return localDb.getData<Conversation[]>('crm_conversations') || [];
    }
  },

  async upsertConversation(conv: Conversation): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbConv = {
        id: conv.id,
        lead_id: conv.leadId,
        lead_name: conv.leadName,
        lead_company: conv.leadCompany,
        channel: conv.channel,
        assigned_to: conv.assignedTo || null,
        assigned_name: conv.assignedName,
        status: conv.status,
        last_message: conv.lastMessage,
        last_message_at: conv.lastMessageAt,
        unread_count: conv.unreadCount,
        phone: conv.phone
      };
      const { error } = await supabase!.from('conversations').upsert(dbConv);
      if (error) throw error;
    } else {
      const convs = localDb.getData<Conversation[]>('crm_conversations') || [];
      const exists = convs.some(c => c.id === conv.id);
      const updated = exists 
        ? convs.map(c => c.id === conv.id ? conv : c) 
        : [conv, ...convs];
      localDb.setData('crm_conversations', updated);
    }
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error(error);
        return [];
      }
      return data.map((dbM: any) => ({
        id: dbM.id,
        conversationId: dbM.conversation_id,
        senderType: dbM.sender_type,
        senderId: dbM.sender_id || '',
        senderName: dbM.sender_name || 'System',
        content: dbM.content,
        messageType: dbM.message_type || 'text',
        isRead: dbM.is_read,
        createdAt: dbM.created_at
      }));
    } else {
      const allMsgs = localDb.getData<Record<string, Message[]>>('crm_messages') || {};
      return allMsgs[conversationId] || [];
    }
  },

  async insertMessage(message: Message): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbMsg = {
        id: message.id,
        conversation_id: message.conversationId,
        sender_type: message.senderType,
        sender_id: message.senderId,
        sender_name: message.senderName,
        content: message.content,
        message_type: message.messageType,
        is_read: message.isRead,
        created_at: message.createdAt
      };
      const { error } = await supabase!.from('messages').insert(dbMsg);
      if (error) throw error;
    } else {
      const allMsgs = localDb.getData<Record<string, Message[]>>('crm_messages') || {};
      const convMsgs = allMsgs[message.conversationId] || [];
      allMsgs[message.conversationId] = [...convMsgs, message];
      localDb.setData('crm_messages', allMsgs);
    }
  },

  async getNotes(leadId: string): Promise<LeadNote[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('notes')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error(error);
        return [];
      }
      return data.map((dbN: any) => ({
        id: dbN.id,
        leadId: dbN.lead_id,
        authorId: dbN.author_id,
        authorName: dbN.author_name,
        content: dbN.content,
        isPinned: dbN.is_pinned,
        createdAt: dbN.created_at,
        updatedAt: dbN.updated_at
      }));
    } else {
      const allNotes = localDb.getData<Record<string, LeadNote[]>>('crm_notes') || {};
      return allNotes[leadId] || [];
    }
  },

  async upsertNote(note: LeadNote): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbNote = {
        id: note.id,
        lead_id: note.leadId,
        author_id: note.authorId,
        author_name: note.authorName,
        content: note.content,
        is_pinned: note.isPinned,
        created_at: note.createdAt,
        updated_at: note.updatedAt
      };
      const { error } = await supabase!.from('notes').upsert(dbNote);
      if (error) throw error;
    } else {
      const allNotes = localDb.getData<Record<string, LeadNote[]>>('crm_notes') || {};
      const leadNotes = allNotes[note.leadId] || [];
      const exists = leadNotes.some(n => n.id === note.id);
      allNotes[note.leadId] = exists 
        ? leadNotes.map(n => n.id === note.id ? note : n)
        : [note, ...leadNotes];
      localDb.setData('crm_notes', allNotes);
    }
  },

  async deleteNote(leadId: string, noteId: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const { error } = await supabase!.from('notes').delete().eq('id', noteId);
      if (error) throw error;
    } else {
      const allNotes = localDb.getData<Record<string, LeadNote[]>>('crm_notes') || {};
      const leadNotes = allNotes[leadId] || [];
      allNotes[leadId] = leadNotes.filter(n => n.id !== noteId);
      localDb.setData('crm_notes', allNotes);
    }
  },

  async getActivities(leadId: string): Promise<LeadActivity[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('activities')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error(error);
        return [];
      }
      return data.map((dbA: any) => ({
        id: dbA.id,
        leadId: dbA.lead_id,
        userId: dbA.user_id,
        userName: dbA.user_name,
        type: dbA.type,
        title: dbA.title,
        description: dbA.description,
        createdAt: dbA.created_at
      }));
    } else {
      const allActs = localDb.getData<Record<string, LeadActivity[]>>('crm_activities') || {};
      return allActs[leadId] || [];
    }
  },

  async insertActivity(act: LeadActivity): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbAct = {
        id: act.id,
        lead_id: act.leadId,
        user_id: act.userId,
        user_name: act.userName,
        type: act.type,
        title: act.title,
        description: act.description,
        created_at: act.createdAt
      };
      const { error } = await supabase!.from('activities').insert(dbAct);
      if (error) throw error;
    } else {
      const allActs = localDb.getData<Record<string, LeadActivity[]>>('crm_activities') || {};
      const leadActs = allActs[act.leadId] || [];
      allActs[act.leadId] = [act, ...leadActs];
      localDb.setData('crm_activities', allActs);
    }
  },

  async getSettings(): Promise<any> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('settings')
        .select('*')
        .eq('id', 'global')
        .single();
      
      if (error) {
        console.error(error);
        return null;
      }
      return {
        agencyName: data.agency_name,
        logoText: data.logo_text,
        accentColor: data.accent_color,
        systemPrompt: data.system_prompt || '',
        openAiKey: data.openai_key || '',
        anthropicKey: data.anthropic_key || '',
        makeWebhookUrl: data.make_webhook_url || '',
        emailAutomation: data.email_automation,
        whatsappAutomation: data.whatsapp_automation,
        smsAutomation: data.sms_automation,
        dailyTargetScore: data.daily_target_score || 50,
      };
    } else {
      return localDb.getData<any>('crm_settings');
    }
  },

  async updateSettings(settings: any): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbSet = {
        agency_name: settings.agencyName,
        logo_text: settings.logoText,
        accent_color: settings.accentColor,
        system_prompt: settings.systemPrompt,
        openai_key: settings.openAiKey,
        anthropic_key: settings.anthropicKey,
        make_webhook_url: settings.makeWebhookUrl,
        email_automation: settings.emailAutomation,
        whatsapp_automation: settings.whatsappAutomation,
        sms_automation: settings.smsAutomation,
        daily_target_score: settings.dailyTargetScore || 50,
        updated_at: new Date().toISOString()
      };
      const { error } = await supabase!.from('settings').update(dbSet).eq('id', 'global');
      if (error) throw error;
    } else {
      localDb.setData('crm_settings', settings);
    }
  },

  async getTeamMembers(): Promise<User[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('profiles')
        .select('*')
        .order('full_name', { ascending: true });

      if (error) {
        console.error(error);
        return [];
      }
      return data.map((profile: any) => ({
        id: profile.id,
        fullName: profile.full_name || profile.email.split('@')[0],
        email: profile.email,
        role: profile.role as UserRole,
        avatarUrl: '',
        phone: profile.phone,
        isOnline: profile.is_online,
        status: profile.status || 'active'
      }));
    } else {
      const team = localDb.getData<User[]>('crm_team') || [];
      // Clean up passwords from return results for safety
      return team.map(({ password, ...m }) => m as User);
    }
  },

  async createTeamMember(user: User, password?: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const { error } = await supabase!.from('profiles').insert({
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        role: user.role,
        phone: user.phone,
        is_online: false,
        status: 'active'
      });
      if (error) throw error;
    } else {
      const team = localDb.getData<User[]>('crm_team') || [];
      const updatedUser = { ...user, status: 'active' as const };
      team.push(updatedUser);
      localDb.setData('crm_team', team);

      if (password) {
        const passwords = localDb.getData<Record<string, string>>('crm_team_passwords') || {};
        passwords[user.id] = password;
        localDb.setData('crm_team_passwords', passwords);
      }
    }
  },

  async updateTeamMember(id: string, updates: Partial<User>, password?: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbUpdates: any = {};
      if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
      if (updates.role !== undefined) dbUpdates.role = updates.role;
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      const { error } = await supabase!.from('profiles').update(dbUpdates).eq('id', id);
      if (error) throw error;
    } else {
      const team = localDb.getData<User[]>('crm_team') || [];
      const updated = team.map(m => m.id === id ? { ...m, ...updates } : m);
      localDb.setData('crm_team', updated);

      if (password) {
        const passwords = localDb.getData<Record<string, string>>('crm_team_passwords') || {};
        passwords[id] = password;
        localDb.setData('crm_team_passwords', passwords);
      }
    }
  },

  async deleteTeamMember(id: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const { error } = await supabase!.from('profiles').delete().eq('id', id);
      if (error) throw error;
    } else {
      const team = localDb.getData<User[]>('crm_team') || [];
      const filtered = team.filter(m => m.id !== id);
      localDb.setData('crm_team', filtered);

      const passwords = localDb.getData<Record<string, string>>('crm_team_passwords') || {};
      delete passwords[id];
      localDb.setData('crm_team_passwords', passwords);
    }
  },

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const { error } = await supabase!.auth.updateUser({ password: newPassword });
      if (error) throw error;
    } else {
      const passwords = localDb.getData<Record<string, string>>('crm_team_passwords') || {};
      passwords[userId] = newPassword;
      localDb.setData('crm_team_passwords', passwords);
    }
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    if (this.isSupabaseEnabled()) {
      const { data, error } = await supabase!
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error(error);
        return [];
      }
      return data.map((dbL: any) => ({
        id: dbL.id,
        userId: dbL.user_id,
        userName: dbL.user_name,
        userRole: dbL.user_role,
        action: dbL.action,
        details: dbL.details,
        createdAt: dbL.created_at
      }));
    } else {
      return localDb.getData<AuditLog[]>('crm_audit_logs') || [];
    }
  },

  async insertAuditLog(log: AuditLog): Promise<void> {
    if (this.isSupabaseEnabled()) {
      const dbLog = {
        id: log.id,
        user_id: log.userId,
        user_name: log.userName,
        user_role: log.userRole,
        action: log.action,
        details: log.details,
        created_at: log.createdAt
      };
      const { error } = await supabase!.from('audit_logs').insert(dbLog);
      if (error) throw error;
    } else {
      const logs = localDb.getData<AuditLog[]>('crm_audit_logs') || [];
      localDb.setData('crm_audit_logs', [log, ...logs]);
    }
  }
};
