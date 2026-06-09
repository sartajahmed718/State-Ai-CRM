import { LeadStatus } from './lead';

export interface PipelineStage {
  id: LeadStatus;
  label: string;
  color: string;
  count: number;
  totalValue: number;
}

export const PIPELINE_STAGES: PipelineStage[] = [
  { id: 'new', label: 'New Lead', color: '#6366F1', count: 0, totalValue: 0 },
  { id: 'contacted', label: 'Contacted', color: '#8B5CF6', count: 0, totalValue: 0 },
  { id: 'interested', label: 'Interested', color: '#3B82F6', count: 0, totalValue: 0 },
  { id: 'demo_scheduled', label: 'Demo Scheduled', color: '#06B6D4', count: 0, totalValue: 0 },
  { id: 'proposal_sent', label: 'Proposal Sent', color: '#F59E0B', count: 0, totalValue: 0 },
  { id: 'follow_up', label: 'Follow-Up', color: '#F97316', count: 0, totalValue: 0 },
  { id: 'negotiation', label: 'Negotiation', color: '#EC4899', count: 0, totalValue: 0 },
  { id: 'closed_won', label: 'Closed Won', color: '#22C55E', count: 0, totalValue: 0 },
  { id: 'closed_lost', label: 'Closed Lost', color: '#EF4444', count: 0, totalValue: 0 },
];
