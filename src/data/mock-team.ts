import { User } from '@/types';

export const mockTeam: User[] = [
  {
    id: 'user-1',
    fullName: 'Sartaj Ahmed',
    email: 'sartaj@stateai.com',
    avatarUrl: '',
    role: 'admin',
    phone: '+1 555-0101',
    isOnline: true,
    status: 'active'
  },
  {
    id: 'user-7',
    fullName: 'Rahees Amin',
    email: 'rahees@stateai.com',
    avatarUrl: '',
    role: 'admin',
    phone: '+1 555-0107',
    isOnline: false,
    status: 'active'
  },
  {
    id: 'user-2',
    fullName: 'Sarah Chen',
    email: 'setter@stateai.com',
    avatarUrl: '',
    role: 'setter',
    phone: '+1 555-0102',
    isOnline: true,
    status: 'active'
  },
  {
    id: 'user-3',
    fullName: 'James Wilson',
    email: 'james@stateai.com',
    avatarUrl: '',
    role: 'setter',
    phone: '+1 555-0103',
    isOnline: false,
    status: 'active'
  },
  {
    id: 'user-4',
    fullName: 'Maria Garcia',
    email: 'maria@stateai.com',
    avatarUrl: '',
    role: 'closer',
    phone: '+1 555-0104',
    isOnline: true,
    status: 'active'
  },
  {
    id: 'user-5',
    fullName: 'David Kim',
    email: 'david@stateai.com',
    avatarUrl: '',
    role: 'setter',
    phone: '+1 555-0105',
    isOnline: false,
    status: 'active'
  },
  {
    id: 'user-6',
    fullName: 'Emily Johnson',
    email: 'emily@stateai.com',
    avatarUrl: '',
    role: 'member',
    phone: '+1 555-0106',
    isOnline: true,
    status: 'active'
  },
];

export const currentUser = mockTeam[0];
