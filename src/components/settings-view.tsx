'use client';

import React, { useState } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  Cpu,
  Key,
  Bell,
  CheckCircle2,
  Building,
  Save,
  ShieldAlert
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function SettingsView() {
  const settings = useCRMStore((state) => state.settings);
  const updateSettings = useCRMStore((state) => state.updateSettings);
  const currentUser = useCRMStore((state) => state.currentUser);
  const updatePassword = useCRMStore((state) => state.updatePassword);

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // General Settings Form states
  const [formState, setFormState] = useState({
    agencyName: settings.agencyName,
    logoText: settings.logoText,
    accentColor: settings.accentColor,
    systemPrompt: settings.systemPrompt,
    openAiKey: settings.openAiKey,
    anthropicKey: settings.anthropicKey || '',
    makeWebhookUrl: settings.makeWebhookUrl,
    emailAutomation: settings.emailAutomation,
    whatsappAutomation: settings.whatsappAutomation,
    smsAutomation: settings.smsAutomation,
  });

  // Password Security Form states
  const [userPasswords, setUserPasswords] = useState({
    newPass: '',
    confirmPass: ''
  });
  const [secError, setSecError] = useState('');
  const [secSuccess, setSecSuccess] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const handleToggleChange = (name: 'emailAutomation' | 'whatsappAutomation' | 'smsAutomation') => {
    setFormState(prev => ({ ...prev, [name]: !prev[name] }));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formState);
    setSaveStatus('success');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const handlePasswordUpdate = async (e: React.MouseEvent) => {
    e.preventDefault();
    setSecError('');
    setSecSuccess(false);

    if (!currentUser) return;
    if (!userPasswords.newPass || !userPasswords.confirmPass) {
      setSecError('All password fields are required.');
      return;
    }
    if (userPasswords.newPass.length < 6) {
      setSecError('New password should be at least 6 characters.');
      return;
    }
    if (userPasswords.newPass !== userPasswords.confirmPass) {
      setSecError('Passwords do not match.');
      return;
    }

    try {
      await updatePassword(currentUser.id, userPasswords.newPass);
      setSecSuccess(true);
      setUserPasswords({ newPass: '', confirmPass: '' });
      setTimeout(() => setSecSuccess(false), 3000);
    } catch (err: any) {
      setSecError(err.message || 'Failed to update password.');
    }
  };

  const isOwner = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full scrollbar-thin max-w-4xl mx-auto flex flex-col select-none bg-[#F5F7FA]">
      
      {/* Title Header */}
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">System Settings</h2>
          <p className="text-[10px] text-[#64748B] font-mono mt-1">Configure agency branding, AI models prompts, and pipeline webhooks.</p>
        </div>

        {saveStatus === 'success' && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 font-mono text-[10px] text-emerald-700 shadow-sm"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Settings saved successfully</span>
          </motion.div>
        )}
      </div>

      <div className="flex-1 flex flex-col gap-6 text-xs text-[#64748B]">
        
        <Tabs defaultValue={isOwner ? "agency" : "security"} className="w-full flex-1 flex flex-col">
          <TabsList className="bg-[#F1F5F9] border border-[#E2E8F0] p-1 rounded-xl w-full sm:w-auto self-start mb-6 flex-wrap">
            {isOwner && (
              <>
                <TabsTrigger 
                  value="agency" 
                  className="text-[10px] font-bold uppercase tracking-wider font-mono px-4 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm transition-all"
                >
                  Branding
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-agent" 
                  className="text-[10px] font-bold uppercase tracking-wider font-mono px-4 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm transition-all"
                >
                  AI Agent Tuning
                </TabsTrigger>
                <TabsTrigger 
                  value="api-keys" 
                  className="text-[10px] font-bold uppercase tracking-wider font-mono px-4 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm transition-all"
                >
                  API Webhooks
                </TabsTrigger>
                <TabsTrigger 
                  value="automations" 
                  className="text-[10px] font-bold uppercase tracking-wider font-mono px-4 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm transition-all"
                >
                  Auto-Channels
                </TabsTrigger>
              </>
            )}
            <TabsTrigger 
              value="security" 
              className="text-[10px] font-bold uppercase tracking-wider font-mono px-4 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#0F172A] data-[state=active]:shadow-sm transition-all"
            >
              Account Security
            </TabsTrigger>
          </TabsList>

          {/* 1. AGENCY BRANDING TABS (ADMINS ONLY) */}
          {isOwner && (
            <>
              <TabsContent value="agency" className="p-6 rounded-[20px] border border-[#E2E8F0] bg-white space-y-4 shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
                  <Building className="h-4 w-4 text-[#94A3B8]" />
                  <span className="font-bold text-[#0F172A] uppercase font-mono tracking-wider">Agency Configuration</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Agency Profile Name</label>
                    <input
                      type="text"
                      name="agencyName"
                      value={formState.agencyName}
                      onChange={handleInputChange}
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Branding Logo Text</label>
                    <input
                      type="text"
                      name="logoText"
                      value={formState.logoText}
                      onChange={handleInputChange}
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 max-w-xs">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Visual Accent Color</label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="color"
                      name="accentColor"
                      value={formState.accentColor}
                      onChange={handleInputChange}
                      className="h-9 w-14 rounded-lg bg-white border border-[#E2E8F0] p-1 cursor-pointer focus:outline-none"
                    />
                    <span className="font-mono text-[10px] text-[#64748B]">{formState.accentColor}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-[10px] text-[#64748B] font-mono leading-relaxed mt-2 font-medium">
                  Branding styling is synchronized globally across workspace dashboards. Accent color resets defaults inside charts and active indicators.
                </div>
              </TabsContent>

              {/* 2. AI AGENT TUNING TABS */}
              <TabsContent value="ai-agent" className="p-6 rounded-[20px] border border-[#E2E8F0] bg-white space-y-4 shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
                  <Cpu className="h-4 w-4 text-[#94A3B8]" />
                  <span className="font-bold text-[#0F172A] uppercase font-mono tracking-wider">AI Agent System Prompts</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Autonomous Conversation Persona</label>
                  <textarea
                    name="systemPrompt"
                    value={formState.systemPrompt}
                    onChange={handleInputChange}
                    rows={8}
                    className="rounded-lg bg-white border border-[#E2E8F0] p-3.5 text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#2563EB] font-mono text-[11px]"
                  />
                </div>

                <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-[10px] text-[#64748B] font-mono leading-relaxed font-medium">
                  This prompt instructs the lead intelligence agent when auto-responding on WhatsApp, email, or SMS. Tune this to align with your agency's case studies, products, and meeting calendar pitch parameters.
                </div>
              </TabsContent>

              {/* 3. API KEYS & WEBHOOKS */}
              <TabsContent value="api-keys" className="p-6 rounded-[20px] border border-[#E2E8F0] bg-white space-y-4 shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
                  <Key className="h-4 w-4 text-[#94A3B8]" />
                  <span className="font-bold text-[#0F172A] uppercase font-mono tracking-wider">LLM Model Keys & Webhooks</span>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">OpenAI API Connection Key</label>
                    <input
                      type="password"
                      name="openAiKey"
                      value={formState.openAiKey}
                      onChange={handleInputChange}
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Make.com Ingest Webhook URL</label>
                    <input
                      type="text"
                      name="makeWebhookUrl"
                      value={formState.makeWebhookUrl}
                      onChange={handleInputChange}
                      className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB] font-mono"
                    />
                  </div>
                </div>

                <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-[10px] text-[#64748B] font-mono leading-relaxed font-medium">
                  Keys are encrypted at rest. Webhook triggers execute when leads change stages or when manual notes are logged, forwarding JSON payload streams to Make.com scenarios.
                </div>
              </TabsContent>

              {/* 4. CHANNELS AUTOMATIONS TOGGLES */}
              <TabsContent value="automations" className="p-6 rounded-[20px] border border-[#E2E8F0] bg-white space-y-4 shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
                  <Bell className="h-4 w-4 text-[#94A3B8]" />
                  <span className="font-bold text-[#0F172A] uppercase font-mono tracking-wider">Autonomous Agent Channels</span>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] transition-colors">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-[#0F172A] text-xs">Email Auto-responder</span>
                      <span className="text-[10px] text-[#64748B] font-mono">Auto-draft replies on incoming emails</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleChange('emailAutomation')}
                      className={cn(
                        "w-12 h-6 rounded-full p-1 transition-all cursor-pointer flex items-center",
                        formState.emailAutomation ? "bg-[#2563EB]" : "bg-slate-200"
                      )}
                    >
                      <div className={cn(
                        "w-4 h-4 rounded-full transition-all bg-white",
                        formState.emailAutomation ? "translate-x-6" : "translate-x-0"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] transition-colors">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-[#0F172A] text-xs">WhatsApp Business Auto-reply</span>
                      <span className="text-[10px] text-[#64748B] font-mono">Automate qualifying conversations</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleChange('whatsappAutomation')}
                      className={cn(
                        "w-12 h-6 rounded-full p-1 transition-all cursor-pointer flex items-center",
                        formState.whatsappAutomation ? "bg-[#2563EB]" : "bg-slate-200"
                      )}
                    >
                      <div className={cn(
                        "w-4 h-4 rounded-full transition-all bg-white",
                        formState.whatsappAutomation ? "translate-x-6" : "translate-x-0"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] transition-colors">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-[#0F172A] text-xs">SMS Auto-qualifier</span>
                      <span className="text-[10px] text-[#64748B] font-mono">Twilio automation triggers</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleChange('smsAutomation')}
                      className={cn(
                        "w-12 h-6 rounded-full p-1 transition-all cursor-pointer flex items-center",
                        formState.smsAutomation ? "bg-[#2563EB]" : "bg-slate-200"
                      )}
                    >
                      <div className={cn(
                        "w-4 h-4 rounded-full transition-all bg-white",
                        formState.smsAutomation ? "translate-x-6" : "translate-x-0"
                      )} />
                    </button>
                  </div>
                </div>
              </TabsContent>
            </>
          )}

          {/* 5. ACCOUNT SECURITY (ALL USERS) */}
          <TabsContent value="security" className="p-6 rounded-[20px] border border-[#E2E8F0] bg-white space-y-4 shadow-sm">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
              <Key className="h-4 w-4 text-[#94A3B8]" />
              <span className="font-bold text-[#0F172A] uppercase font-mono tracking-wider">Change Profile Password</span>
            </div>

            <div className="space-y-4 max-w-sm">
              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">New Account Password</label>
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={userPasswords.newPass}
                  onChange={(e) => setUserPasswords(prev => ({ ...prev, newPass: e.target.value }))}
                  className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Confirm Password</label>
                <input
                  type="password"
                  placeholder="Confirm password changes"
                  value={userPasswords.confirmPass}
                  onChange={(e) => setUserPasswords(prev => ({ ...prev, confirmPass: e.target.value }))}
                  className="h-9 rounded-lg bg-white border border-[#E2E8F0] px-3 text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {secError && (
                <div className="flex items-center gap-1.5 text-red-650 font-bold font-mono text-[9px] uppercase">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Error: {secError}</span>
                </div>
              )}

              {secSuccess && (
                <div className="text-emerald-600 font-bold font-mono text-[9px] uppercase">
                  ✔ Password credentials updated successfully!
                </div>
              )}

              <button
                type="button"
                onClick={handlePasswordUpdate}
                className="h-9 px-4 rounded-lg bg-[#0B0B0C] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </TabsContent>
        </Tabs>

        {/* Footer save button (For general settings form, only visible to owner) */}
        {isOwner && (
          <div className="flex justify-end pt-4 select-none shrink-0 border-t border-[#E2E8F0] mt-auto">
            <button
              onClick={handleSaveSettings}
              className="h-9.5 px-5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-[#2563EB]/15"
            >
              <Save className="h-4 w-4" />
              <span>Save Settings Changes</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
