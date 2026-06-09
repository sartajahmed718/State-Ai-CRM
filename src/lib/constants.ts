export const APP_NAME = 'STATE AI';
export const APP_TAGLINE = 'Automating Business Intelligence';
export const APP_DESCRIPTION = 'The Operating System For AI Agencies';

export const LEAD_STATUS_OPTIONS = [
  { label: 'New Lead', value: 'new' },
  { label: 'Contacted', value: 'contacted' },
  { label: 'Interested', value: 'interested' },
  { label: 'Demo Scheduled', value: 'demo_scheduled' },
  { label: 'Proposal Sent', value: 'proposal_sent' },
  { label: 'Follow-Up', value: 'follow_up' },
  { label: 'Negotiation', value: 'negotiation' },
  { label: 'Closed Won', value: 'closed_won' },
  { label: 'Closed Lost', value: 'closed_lost' },
] as const;

export const LEAD_SOURCE_OPTIONS = [
  { label: 'Website', value: 'website' },
  { label: 'Referral', value: 'referral' },
  { label: 'LinkedIn', value: 'linkedin' },
  { label: 'Cold Outreach', value: 'cold_outreach' },
  { label: 'Instagram', value: 'instagram' },
  { label: 'Facebook', value: 'facebook' },
  { label: 'Google Ads', value: 'google_ads' },
  { label: 'Event', value: 'event' },
  { label: 'Other', value: 'other' },
] as const;

export const PRIORITY_OPTIONS = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
  { label: 'Urgent', value: 'urgent' },
] as const;

export const TASK_TYPE_OPTIONS = [
  { label: 'Follow-Up', value: 'follow_up' },
  { label: 'Call', value: 'call' },
  { label: 'Meeting', value: 'meeting' },
  { label: 'Email', value: 'email' },
  { label: 'Demo', value: 'demo' },
  { label: 'Proposal', value: 'proposal' },
  { label: 'Other', value: 'other' },
] as const;

export const ROLE_OPTIONS = [
  { label: 'Admin', value: 'admin' },
  { label: 'Manager', value: 'manager' },
  { label: 'Appointment Setter', value: 'setter' },
  { label: 'Sales Closer', value: 'closer' },
  { label: 'Team Member', value: 'member' },
] as const;

export const INDUSTRY_OPTIONS = [
  'AI & Machine Learning',
  'SaaS',
  'E-commerce',
  'Healthcare',
  'Fintech',
  'Real Estate',
  'Marketing Agency',
  'Consulting',
  'Education',
  'Manufacturing',
  'Retail',
  'Other',
] as const;
