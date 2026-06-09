export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type UserRole = 'super_admin' | 'admin' | 'manager' | 'setter' | 'closer' | 'member';

export interface User {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string;
  role: UserRole;
  phone?: string;
  isOnline?: boolean;
  status?: 'active' | 'deactivated';
  password?: string;
}

export interface SelectOption {
  label: string;
  value: string;
}

export type DateRange = {
  from: Date;
  to: Date;
};

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: 'login' | 'logout' | 'create_lead' | 'edit_lead' | 'delete_lead' | 'update_status' | 'complete_task' | 'book_meeting' | 'import_leads' | 'outreach' | 'reset_password' | 'settings_change';
  details: string;
  createdAt: string;
}
