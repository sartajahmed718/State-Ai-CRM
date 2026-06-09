'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCRMStore } from '@/hooks/use-crm-store';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Cpu, AlertCircle, Database, ArrowLeft, ShieldCheck, Mail } from 'lucide-react';
import { CRMDatabaseService } from '@/lib/db-service';

export default function LoginPage() {
  const router = useRouter();
  const login = useCRMStore((state) => state.login);
  const restoreSession = useCRMStore((state) => state.restoreSession);
  const currentUser = useCRMStore((state) => state.currentUser);
  const sessionLoading = useCRMStore((state) => state.sessionLoading);
  const dbMode = useCRMStore((state) => state.dbMode);

  // Core login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Forgot password flow states
  // 'login' | 'forgot' | 'code' | 'reset'
  const [flowView, setFlowView] = useState<'login' | 'forgot' | 'code' | 'reset'>('login');
  const [forgotEmail, setForgotEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  // Restore session on mount
  useEffect(() => {
    restoreSession();
  }, []);

  // Redirect if logged in
  useEffect(() => {
    if (currentUser) {
      router.push('/');
    }
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        router.push('/');
      } else {
        setErrorMsg(res.error);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Connection failure.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;

    setErrorMsg(null);
    setLoading(true);

    // Verify if member exists in the team list
    const team = useCRMStore.getState().team;
    const exists = team.some(m => m.email.toLowerCase() === forgotEmail.toLowerCase()) || 
                     forgotEmail.toLowerCase() === 'sartaj@stateai.com' ||
                     forgotEmail.toLowerCase() === 'rahees@stateai.com' ||
                     forgotEmail.toLowerCase() === 'setter@stateai.com' ||
                     forgotEmail.toLowerCase() === 'admin@stateai.com';

    setTimeout(() => {
      setLoading(false);
      if (exists) {
        // Trigger mock code and advance
        setFlowView('code');
        alert("Mock Password Reset: A verification code has been dispatched. Enter Code: 849202");
      } else {
        setErrorMsg("No employee profile found matching this email.");
      }
    }, 1000);
  };

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    
    if (verificationCode === '849202') {
      setFlowView('reset');
    } else {
      setErrorMsg("Incorrect verification code. Please enter 849202.");
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg("Password should be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // Find matching user in the team list to reset
      const team = useCRMStore.getState().team;
      const targetUser = team.find(m => m.email.toLowerCase() === forgotEmail.toLowerCase());
      
      let userId = 'user-1'; // Default backup Sartaj
      if (targetUser) userId = targetUser.id;
      else if (forgotEmail.toLowerCase() === 'rahees@stateai.com') userId = 'user-7';
      else if (forgotEmail.toLowerCase() === 'setter@stateai.com') userId = 'user-2';

      await CRMDatabaseService.updatePassword(userId, newPassword);

      setLoading(false);
      setResetSuccess(true);
      setTimeout(() => {
        setResetSuccess(false);
        setFlowView('login');
        setEmail(forgotEmail);
        setPassword(newPassword);
      }, 2000);
    } catch (err: any) {
      setLoading(false);
      setErrorMsg("Failed to reset password. Please try again.");
    }
  };

  const handleShortcut = (role: 'admin' | 'setter') => {
    if (role === 'admin') {
      setEmail('sartaj@stateai.com');
      setPassword('password123');
    } else {
      setEmail('setter@stateai.com');
      setPassword('password123');
    }
  };

  if (sessionLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#F5F7FA] select-none">
        <div className="flex flex-col items-center gap-4">
          <img src="/logo.png" className="h-10 w-auto object-contain animate-pulse" alt="STATE AI Logo" />
          <div className="flex flex-col items-center gap-1">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            <span className="font-mono text-[9px] text-[#64748B] mt-2">Authenticating secure node...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-[#F5F7FA] p-4 select-none relative overflow-hidden font-sans">
      {/* Background soft ambient blur shapes */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#2563EB]/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] rounded-full bg-[#2563EB]/5 blur-[120px] pointer-events-none" />

      {/* Main glass panel wrapper */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-white border border-[#E2E8F0] shadow-[0_20px_50px_rgba(15,23,42,0.06)] rounded-[24px] p-8 flex flex-col justify-between"
      >
        
        {/* Logo and Headings */}
        <div className="text-center space-y-2 mb-8">
          <div className="flex justify-center mb-4">
            <img src="/logo.png" className="h-12 w-auto object-contain" alt="STATE AI Logo" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-[#E2E8F0] mb-2 shadow-sm font-mono text-[9px] font-bold text-[#64748B]">
            <Cpu className="h-3 w-3 text-[#2563EB]" />
            <span>STATE AI OPERATING SYSTEM</span>
          </div>
          <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">
            {flowView === 'login' && 'Access Control Terminal'}
            {flowView === 'forgot' && 'Account Recovery'}
            {flowView === 'code' && 'Verification Code'}
            {flowView === 'reset' && 'Reset Secure Password'}
          </h2>
          <p className="text-xs text-[#64748B]">
            {flowView === 'login' && 'Sign in to verify node credentials and synchronize leads.'}
            {flowView === 'forgot' && 'Enter your registered email to receive a recovery code.'}
            {flowView === 'code' && 'Enter the mock code 849202 to unlock password resets.'}
            {flowView === 'reset' && 'Enter your new credentials to replace forgotten values.'}
          </p>
        </div>

        {/* Dynamic Alerts */}
        {errorMsg && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-100 flex items-start gap-2.5 text-red-700 text-xs leading-relaxed">
            <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resetSuccess && (
          <div className="mb-6 p-3.5 rounded-lg bg-emerald-50 border border-emerald-100 flex items-start gap-2.5 text-emerald-800 text-xs leading-relaxed">
            <ShieldCheck className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>Password updated successfully! Directing you back to login portal...</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* LOGIN VIEW */}
          {flowView === 'login' && (
            <motion.form
              key="login-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleSubmit}
              className="space-y-4 text-xs"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. sartaj@stateai.com"
                  required
                  className="h-10 rounded-xl bg-white border border-[#E2E8F0] px-3.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all font-sans"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setFlowView('forgot');
                      setErrorMsg(null);
                    }}
                    className="text-[#2563EB] font-mono text-[9px] uppercase font-bold hover:underline cursor-pointer bg-transparent border-none"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter secure password"
                  required
                  className="h-10 rounded-xl bg-white border border-[#E2E8F0] px-3.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:bg-blue-300 text-white font-semibold transition-all cursor-pointer shadow-sm shadow-[#2563EB]/15 flex items-center justify-center gap-1.5 mt-2"
              >
                {loading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Initialize Node Session</span>
                  </>
                )}
              </button>
            </motion.form>
          )}

          {/* FORGOT PASSWORD EMAIL */}
          {flowView === 'forgot' && (
            <motion.form
              key="forgot-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleForgotSubmit}
              className="space-y-4 text-xs"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Registered Email</label>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="sartaj@stateai.com"
                  required
                  className="h-10 rounded-xl bg-white border border-[#E2E8F0] px-3.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-xl bg-[#0B0B0C] hover:bg-black disabled:bg-zinc-300 text-white font-semibold transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5 mt-2"
              >
                {loading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <Mail className="h-4 w-4" />
                    <span>Send Verification Code</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setFlowView('login')}
                className="w-full h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50 font-semibold transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Return to Login</span>
              </button>
            </motion.form>
          )}

          {/* VERIFY MOCK CODE */}
          {flowView === 'code' && (
            <motion.form
              key="code-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleCodeSubmit}
              className="space-y-4 text-xs"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Verification Code</label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter 6-digit mock code (e.g. 849202)"
                  required
                  className="h-10 rounded-xl bg-white border border-[#E2E8F0] px-3.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all font-mono tracking-widest text-center text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white font-semibold transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5 mt-2"
              >
                Verify Code
              </button>

              <button
                type="button"
                onClick={() => setFlowView('forgot')}
                className="w-full h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50 font-semibold transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            </motion.form>
          )}

          {/* RESET PASSWORD */}
          {flowView === 'reset' && (
            <motion.form
              key="reset-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleResetSubmit}
              className="space-y-4 text-xs"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  className="h-10 rounded-xl bg-white border border-[#E2E8F0] px-3.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[#64748B] font-mono text-[9px] uppercase font-bold">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="h-10 rounded-xl bg-white border border-[#E2E8F0] px-3.5 text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]/20 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:bg-blue-300 text-white font-semibold transition-all cursor-pointer shadow-sm shadow-[#2563EB]/15 flex items-center justify-center gap-1.5 mt-2"
              >
                {loading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Save Secure Password</span>
                  </>
                )}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Shortcuts Presets */}
        {flowView === 'login' && (
          <div className="mt-8 pt-6 border-t border-[#E2E8F0] space-y-3">
            <span className="text-[#94A3B8] font-mono text-[8px] uppercase tracking-wider block text-center">
              Demo Credentials Shortcuts
            </span>
            <div className="grid grid-cols-2 gap-3.5">
              <button
                onClick={() => handleShortcut('admin')}
                className="h-8.5 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] bg-[#F8FAFC] text-[10px] text-[#64748B] font-mono hover:text-[#0F172A] transition-colors cursor-pointer text-center"
              >
                Sartaj (Owner)
              </button>
              <button
                onClick={() => handleShortcut('setter')}
                className="h-8.5 rounded-lg border border-[#E2E8F0] hover:border-[#CBD5E1] bg-[#F8FAFC] text-[10px] text-[#64748B] font-mono hover:text-[#0F172A] transition-colors cursor-pointer text-center"
              >
                Sarah (Setter)
              </button>
            </div>
          </div>
        )}

        {/* Database status footer */}
        <div className="mt-6 flex items-center justify-center gap-1.5 text-[9px] font-mono text-[#94A3B8]">
          <Database className="h-3 w-3 text-[#2563EB]" />
          <span>DB Status:</span>
          <span className={dbMode === 'supabase' ? 'text-emerald-600 font-bold' : 'text-[#64748B]'}>
            {dbMode === 'supabase' ? 'PostgreSQL Supabase (Production)' : 'Local Mock Adapter (Offline)'}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
