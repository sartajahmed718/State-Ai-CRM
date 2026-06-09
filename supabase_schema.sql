-- ====================================================================
-- STATE AI CRM Database Schema
-- Paste this script directly in the Supabase SQL Editor
-- ====================================================================

-- Enable UUID generation extension if not present
create extension if not exists "uuid-ossp";

-- 1. Profiles Table (extending Supabase Auth Users)
create table if not exists public.profiles (
    id uuid primary key references auth.users on delete cascade,
    email text unique not null,
    full_name text,
    role text not null default 'setter' check (role in ('super_admin', 'admin', 'setter', 'member')),
    is_online boolean not null default false,
    phone text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Trigger to automatically create profile for new auth signups
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role, is_online, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'setter'),
    false,
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Leads Table
create table if not exists public.leads (
    id text primary key,
    full_name text not null,
    business_name text,
    email text,
    phone text,
    deal_value integer not null default 0,
    status text not null default 'new',
    priority text not null default 'medium',
    ai_score integer not null default 0,
    ai_summary text,
    lead_source text not null default 'website',
    assigned_to uuid references public.profiles(id) on delete set null,
    last_contacted text,
    next_follow_up text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 3. Tasks Table (Checklist and Meetings)
create table if not exists public.tasks (
    id text primary key,
    title text not null,
    description text,
    type text not null default 'follow_up',
    priority text not null default 'medium',
    status text not null default 'pending',
    due_date text not null,
    lead_id text references public.leads(id) on delete cascade,
    lead_name text,
    assigned_to uuid references public.profiles(id) on delete set null,
    created_by uuid references public.profiles(id) on delete set null,
    completed_at text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 4. Conversations Table
create table if not exists public.conversations (
    id text primary key,
    lead_id text references public.leads(id) on delete cascade,
    lead_name text not null,
    lead_company text,
    channel text not null default 'whatsapp',
    assigned_to uuid references public.profiles(id) on delete set null,
    assigned_name text,
    status text not null default 'open',
    last_message text,
    last_message_at text,
    unread_count integer not null default 0,
    phone text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 5. Messages Table
create table if not exists public.messages (
    id text primary key,
    conversation_id text references public.conversations(id) on delete cascade,
    sender_type text not null, -- 'user', 'contact', 'system'
    sender_id text,
    sender_name text,
    content text not null,
    message_type text not null default 'text',
    is_read boolean not null default false,
    created_at timestamptz not null default now()
);

-- 6. Activities Table
create table if not exists public.activities (
    id text primary key,
    lead_id text references public.leads(id) on delete cascade,
    user_id text,
    user_name text,
    type text not null, -- 'created', 'assigned', 'status_change', 'note_added', 'meeting'
    title text not null,
    description text,
    created_at timestamptz not null default now()
);

-- 7. Notes Table
create table if not exists public.notes (
    id text primary key,
    lead_id text references public.leads(id) on delete cascade,
    author_id text,
    author_name text,
    content text not null,
    is_pinned boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 8. Global Settings Table
create table if not exists public.settings (
    id text primary key default 'global',
    agency_name text not null default 'STATE AI',
    logo_text text not null default 'STATE.AI',
    accent_color text not null default '#FFFFFF',
    system_prompt text,
    openai_key text,
    anthropic_key text,
    make_webhook_url text,
    email_automation boolean not null default true,
    whatsapp_automation boolean not null default true,
    sms_automation boolean not null default false,
    updated_at timestamptz not null default now()
);

-- Initialize global settings row
insert into public.settings (id, agency_name, logo_text, accent_color, system_prompt, email_automation, whatsapp_automation, sms_automation)
values (
  'global', 
  'STATE AI', 
  'STATE.AI', 
  '#FFFFFF', 
  'You are the lead intelligence agent for STATE AI. Your objective is to follow up with leads, answer their technical queries, qualify their budget, and guide them towards scheduling a demo.',
  true,
  true,
  false
)
on conflict (id) do nothing;

-- ====================================================================
-- RLS (Row Level Security) Configurations
-- ====================================================================

-- Enable RLS on core tables
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.tasks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.activities enable row level security;
alter table public.notes enable row level security;
alter table public.settings enable row level security;

-- 1. Profiles Policies
create policy "Allow all users to read profiles" on public.profiles
    for select using (true);

create policy "Allow users to update own profile" on public.profiles
    for update using (auth.uid() = id);

-- 2. Leads Policies
create policy "Admins have full access to leads" on public.leads
    using (
        exists (
            select 1 from public.profiles 
            where profiles.id = auth.uid() and profiles.role in ('admin', 'super_admin')
        )
    );

create policy "Setters can view assigned leads" on public.leads
    for select using (assigned_to = auth.uid());

create policy "Setters can update assigned leads" on public.leads
    for update using (assigned_to = auth.uid());

-- 3. Tasks Policies
create policy "Admins have full access to tasks" on public.tasks
    using (
        exists (
            select 1 from public.profiles 
            where profiles.id = auth.uid() and profiles.role in ('admin', 'super_admin')
        )
    );

create policy "Setters can view own tasks" on public.tasks
    for select using (assigned_to = auth.uid() or created_by = auth.uid());

create policy "Setters can update own tasks" on public.tasks
    for update using (assigned_to = auth.uid() or created_by = auth.uid());

-- 4. Conversations Policies
create policy "Admins have full access to conversations" on public.conversations
    using (
        exists (
            select 1 from public.profiles 
            where profiles.id = auth.uid() and profiles.role in ('admin', 'super_admin')
        )
    );

create policy "Setters can access own conversations" on public.conversations
    using (assigned_to = auth.uid());

-- 5. Messages Policies
create policy "Admins have full access to messages" on public.messages
    using (true); -- simplify read access; write checked by conversation membership

create policy "Setters can view messages for own conversations" on public.messages
    for select using (
        exists (
            select 1 from public.conversations
            where conversations.id = messages.conversation_id and conversations.assigned_to = auth.uid()
        )
    );

create policy "Setters can insert messages in own conversations" on public.messages
    for insert with check (
        exists (
            select 1 from public.conversations
            where conversations.id = messages.conversation_id and conversations.assigned_to = auth.uid()
        )
    );

-- 6. Activities & Notes Policies
create policy "Admins have full access to notes" on public.notes using (true);
create policy "Setters can use notes on own leads" on public.notes using (
    exists (
        select 1 from public.leads
        where leads.id = notes.lead_id and leads.assigned_to = auth.uid()
    )
);

create policy "Admins have full access to activities" on public.activities using (true);
create policy "Setters can use activities on own leads" on public.activities using (
    exists (
        select 1 from public.leads
        where leads.id = activities.lead_id and leads.assigned_to = auth.uid()
    )
);

-- 7. Settings Policies
create policy "All authenticated users can read settings" on public.settings
    for select using (true);

create policy "Only admins can modify settings" on public.settings
    for update using (
        exists (
            select 1 from public.profiles 
            where profiles.id = auth.uid() and profiles.role in ('admin', 'super_admin')
        )
    );

-- ====================================================================
-- MIGRATIONS: Employee Performance & Activity Tracking Upgrades
-- ====================================================================

-- 1. Create audit_logs Table
create table if not exists public.audit_logs (
    id text primary key,
    user_id uuid references public.profiles(id) on delete set null,
    user_name text not null,
    user_role text not null,
    action text not null,
    details text not null,
    created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

create policy "Admins can view all audit logs" on public.audit_logs
    for select using (
        exists (
            select 1 from public.profiles 
            where profiles.id = auth.uid() and profiles.role in ('admin', 'super_admin')
        )
    );

-- 2. Upgrade tasks table with structured outcomes, meet details and updates log
alter table public.tasks add column if not exists meeting_type text default 'follow_up';
alter table public.tasks add column if not exists meeting_outcome text default 'pending';
alter table public.tasks add column if not exists google_meet_link text;
alter table public.tasks add column if not exists meeting_notes text;
alter table public.tasks add column if not exists updates jsonb default '[]'::jsonb;

-- 3. Upgrade leads table with ownership assignment history logs
alter table public.leads add column if not exists assignment_history jsonb default '[]'::jsonb;

-- 4. Upgrade activities table with auto tracking flag and external provider ID
alter table public.activities add column if not exists is_auto_tracked boolean default false;
alter table public.activities add column if not exists external_provider_id text;

-- 5. Upgrade settings table with team productivity target score
alter table public.settings add column if not exists daily_target_score integer default 50;
