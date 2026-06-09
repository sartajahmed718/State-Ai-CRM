import { Priority } from './common';

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'interested'
  | 'demo_scheduled'
  | 'proposal_sent'
  | 'follow_up'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost';

export type LeadSource =
  | 'website'
  | 'referral'
  | 'linkedin'
  | 'cold_outreach'
  | 'instagram'
  | 'facebook'
  | 'google_ads'
  | 'event'
  | 'other';

export interface Lead {
  id: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  whatsapp: string;
  website: string;
  industry: string;
  country: string;
  city: string;
  linkedin: string;
  instagram: string;
  leadSource: LeadSource;
  employeeCount: string;
  monthlyRevenue: string;
  currentSoftware: string;
  interestedService: string;
  painPoints: string;
  budget: string;
  status: LeadStatus;
  priority: Priority;
  dealValue: number;
  assignedTo: string;
  tags: string[];
  aiScore: number;
  aiSummary: string;
  lastContacted: string;
  nextFollowUp: string;
  createdAt: string;
  updatedAt: string;
  demoDate?: string;
  demoTime?: string;
  googleMeetLink?: string;
  meetingStatus?: 'pending' | 'completed' | 'cancelled' | '';
  meetingNotes?: string;
  followUpStatus?: string;
  assignmentHistory?: LeadAssignmentHistory[];
}

export interface LeadAssignmentHistory {
  leadId: string;
  previousOwnerId: string;
  previousOwnerName: string;
  newOwnerId: string;
  newOwnerName: string;
  changedById: string;
  changedByName: string;
  timestamp: string;
}

export interface LeadNote {
  id: string;
  leadId: string;
  authorId: string;
  authorName: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  userId: string;
  userName: string;
  type: 'status_change' | 'note_added' | 'call' | 'email' | 'meeting' | 'message' | 'created' | 'assigned';
  title: string;
  description: string;
  metadata?: Record<string, string>;
  isAutoTracked?: boolean;
  externalProviderId?: string;
  createdAt: string;
}

export interface LeadFilters {
  search: string;
  status: LeadStatus | 'all';
  source: LeadSource | 'all';
  priority: Priority | 'all';
  assignedTo: string | 'all';
}

export type CreateLeadDTO = Omit<Lead, 'id' | 'createdAt' | 'updatedAt' | 'aiScore' | 'aiSummary'>;
