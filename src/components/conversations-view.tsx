'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useCRMStore } from '@/hooks/use-crm-store';
import { Conversation, Message } from '@/types';
import { formatRelativeTime } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  MessageSquare,
  Send,
  Sparkles,
  Bot,
  User,
  ArrowRight,
  TrendingUp,
  Brain,
  Zap,
  Phone,
  CheckCheck,
  Building,
  Mail,
  Smartphone
} from 'lucide-react';

export function ConversationsView() {
  const currentUser = useCRMStore((state) => state.currentUser);
  const conversations = useCRMStore((state) => state.conversations);
  const messages = useCRMStore((state) => state.messages);
  const sendMessage = useCRMStore((state) => state.sendMessage);
  const clearUnreadCount = useCRMStore((state) => state.clearUnreadCount);
  const typingState = useCRMStore((state) => state.typingState);

  // Selected Conversation
  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    conversations.length > 0 ? conversations[0].id : null
  );

  // Chat message input text
  const [inputText, setInputText] = useState('');

  // Scroll ref for messages
  const messageEndRef = useRef<HTMLDivElement>(null);

  // Get active conversation details
  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === selectedConvId) || null;
  }, [conversations, selectedConvId]);

  // Clear unread count when conversation is opened
  useEffect(() => {
    if (selectedConvId) {
      clearUnreadCount(selectedConvId);
    }
  }, [selectedConvId, clearUnreadCount]);

  // Scroll messages to bottom on update
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedConvId, typingState]);

  // Selected chat messages
  const activeMessages = useMemo(() => {
    if (!selectedConvId) return [];
    return messages[selectedConvId] || [];
  }, [messages, selectedConvId]);

  // Typing status of active conversation
  const isTyping = selectedConvId ? !!typingState[selectedConvId] : false;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedConvId) return;

    sendMessage(
      selectedConvId,
      inputText.trim(),
      'user',
      currentUser?.id || 'user-1',
      currentUser?.fullName || 'Sartaj Ahmed'
    );
    setInputText('');
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'whatsapp':
        return <Phone className="h-3.5 w-3.5 text-emerald-500" />;
      case 'email':
        return <Mail className="h-3.5 w-3.5 text-blue-500" />;
      case 'sms':
        return <Smartphone className="h-3.5 w-3.5 text-zinc-500" />;
      default:
        return <MessageSquare className="h-3.5 w-3.5 text-white" />;
    }
  };

  return (
    <div className="flex h-full w-full overflow-hidden select-none bg-white">
      
      {/* 1. Sidebar List of Active Conversations */}
      <div className="w-80 border-r border-[#E2E8F0] bg-[#F8FAFC]/60 flex flex-col shrink-0 overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex justify-between items-center bg-white">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase font-mono tracking-wider">AI Inbox</h3>
            <p className="text-[9px] text-[#64748B] font-mono mt-0.5">Monitoring 3 channels live</p>
          </div>
        </div>

        {/* Conversation Rows */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
          {conversations.map((conv) => {
            const isSelected = selectedConvId === conv.id;
            return (
              <button
                key={conv.id}
                onClick={() => setSelectedConvId(conv.id)}
                className={cn(
                  "w-full p-3.5 rounded-xl text-left transition-all border flex flex-col gap-1.5",
                  isSelected
                    ? "bg-white border-[#2563EB]/40 shadow-sm text-[#0F172A]"
                    : "bg-transparent border-transparent text-[#64748B] hover:text-[#0F172A] hover:bg-white"
                )}
              >
                <div className="flex justify-between items-center w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-xs truncate max-w-[140px]">{conv.leadName}</span>
                    {conv.isOnline && (
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                    )}
                  </div>
                  <span className="text-[9px] font-mono text-[#94A3B8]">
                    {formatRelativeTime(conv.lastMessageAt)}
                  </span>
                </div>

                <div className="flex justify-between items-center w-full mt-0.5">
                  <p className="text-[10px] text-[#64748B] truncate max-w-[170px] font-semibold">
                    {conv.lastMessage}
                  </p>
                  
                  {/* Channel icon & Badges */}
                  <div className="flex items-center gap-2 shrink-0">
                    {getChannelIcon(conv.channel)}
                    {conv.unreadCount > 0 && (
                      <span className="bg-[#2563EB] text-white font-bold font-mono text-[9px] h-4.5 min-w-[18px] px-1 rounded-full flex items-center justify-center">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>

                <span className="text-[9px] font-mono text-[#94A3B8] mt-1 block font-bold">
                  {conv.leadCompany}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Main Chat Panel */}
      <div className="flex-1 flex flex-col bg-[#F5F7FA] overflow-hidden relative">
        {activeConversation ? (
          <>
            {/* Chat header */}
            <div className="flex h-16 items-center justify-between px-5 border-b border-[#E2E8F0] bg-white z-10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B0B0C] text-white font-bold font-mono text-xs">
                  {activeConversation.leadName.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-[#0F172A] text-xs uppercase font-mono tracking-tight leading-none">{activeConversation.leadName}</h3>
                    <span className="inline-flex items-center gap-1 text-[8px] font-mono bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] px-1.5 py-0.2 rounded font-bold uppercase">
                      {activeConversation.channel}
                    </span>
                  </div>
                  <p className="text-[9px] text-[#64748B] font-mono mt-1 leading-none">{activeConversation.leadCompany} • {activeConversation.phone}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className="text-[#94A3B8] uppercase font-bold">Owner:</span>
                <span className="text-[#0F172A] font-bold">{activeConversation.assignedName}</span>
              </div>
            </div>

            {/* Chat message logs history scroll */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin">
              {activeMessages.map((msg) => {
                const isUser = msg.senderType === 'user';
                const isSystem = msg.senderType === 'system';

                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center my-3 select-none">
                      <span className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] font-mono text-[9px] text-[#64748B] font-semibold">
                        {msg.content}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-3 max-w-[85%] text-xs",
                      isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                    )}
                  >
                    <div className={cn(
                      "flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full border text-xs",
                      isUser 
                        ? "bg-[#0B0B0C] text-white border-zinc-800" 
                        : "bg-white text-[#64748B] border-[#E2E8F0]"
                    )}>
                      {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5 text-[#2563EB]" />}
                    </div>

                    <div className="flex flex-col space-y-1 min-w-0">
                      <div className={cn(
                        "flex items-baseline gap-1.5",
                        isUser ? "flex-row-reverse" : ""
                      )}>
                        <span className="font-bold text-[#0F172A] text-[10px] uppercase font-mono tracking-wider leading-none">{msg.senderName}</span>
                        <span className="text-[8px] font-mono text-[#94A3B8]">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className={cn(
                        "p-3 rounded-xl border leading-relaxed whitespace-pre-wrap text-left break-words text-xs shadow-sm",
                        isUser
                          ? "bg-[#0B0B0C] border-zinc-900 text-white"
                          : "bg-white border-[#E2E8F0] text-[#0F172A]"
                      )}>
                        {msg.content}
                      </div>
                      
                      {isUser && (
                        <div className="flex justify-end items-center gap-1 mt-0.5 text-zinc-550">
                          <CheckCheck className="h-3 w-3 text-[#2563EB]" />
                          <span className="text-[8px] font-mono text-[#94A3B8]">Sent</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Typing indicator bubble */}
              {isTyping && (
                <div className="flex gap-3 max-w-[85%] text-xs mr-auto items-center">
                  <div className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full border bg-white text-[#64748B] border-[#E2E8F0]">
                    <Bot className="h-3.5 w-3.5 text-[#2563EB]" />
                  </div>
                  <div className="flex flex-col space-y-1">
                    <span className="font-bold text-[#0F172A] text-[10px] uppercase font-mono tracking-wider leading-none">{activeConversation.leadName}</span>
                    <div className="p-3 py-2 rounded-xl border bg-white border-[#E2E8F0] text-[#64748B] flex items-center gap-1.5 select-none font-mono text-[9px]">
                      <div className="h-1 w-1 bg-[#2563EB] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="h-1 w-1 bg-[#2563EB] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="h-1 w-1 bg-[#2563EB] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      <span className="ml-1 text-[#94A3B8]">AI drafting response...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messageEndRef} />
            </div>

            {/* Chat Input message publisher */}
            <form 
              onSubmit={handleSend}
              className="p-4 border-t border-[#E2E8F0] bg-white shrink-0 flex gap-2.5"
            >
              <input
                type="text"
                placeholder={isTyping ? "AI responder active..." : "Type custom follow-up or details..."}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isTyping}
                className="flex-1 h-9.5 rounded-lg bg-white border border-[#E2E8F0] px-4 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] disabled:opacity-50 shadow-sm"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                className="h-9.5 w-10 rounded-lg bg-[#2563EB] text-white hover:bg-[#3B82F6] active:scale-95 transition-all flex items-center justify-center cursor-pointer disabled:opacity-40 shadow-sm"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center text-[#94A3B8] font-mono flex-1">
            <MessageSquare className="h-8 w-8 text-[#E2E8F0] mb-2" />
            <span>Select active messaging threads from inbox.</span>
          </div>
        )}
      </div>

      {/* 3. AI Diagnostics Sidebar panel */}
      {activeConversation && (
        <div className="w-72 border-l border-[#E2E8F0] bg-[#F8FAFC]/60 flex flex-col shrink-0 overflow-y-auto p-4 space-y-6 scrollbar-thin select-none">
          <div>
            <h4 className="text-[10px] font-bold text-[#0F172A] uppercase font-mono tracking-wider mb-3 flex items-center gap-1.5">
              <Brain className="h-4 w-4 text-[#2563EB]" />
              <span>AI Sentiment & Stats</span>
            </h4>
            
            {/* Sentiment Meter */}
            <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] text-xs shadow-sm">
              <span className="text-[#94A3B8] font-mono text-[8px] uppercase font-bold tracking-wider">Calculated Sentiment</span>
              <div className="flex justify-between items-center mt-2 font-bold text-[#0F172A] text-xs">
                <span>94% Positive</span>
                <span className="text-emerald-600">High fit</span>
              </div>
              
              <div className="w-full bg-[#F1F5F9] h-1.5 rounded-full overflow-hidden mt-2.5 flex">
                <div className="bg-emerald-500 h-full w-[80%]" />
                <div className="bg-[#60A5FA] h-full w-[15%]" />
                <div className="bg-red-400 h-full w-[5%]" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-[10px] font-bold text-[#0F172A] uppercase font-mono tracking-wider flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-[#2563EB]" />
              <span>Automations KPIs</span>
            </h4>

            <div className="space-y-3 font-mono text-[10px] bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Automation Rate:</span>
                <span className="text-[#0F172A] font-bold">82%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Execution Latency:</span>
                <span className="text-[#0F172A] font-bold">1.1 seconds</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Active Model:</span>
                <span className="text-[#0F172A] font-bold">Claude 3.5 Sonnet</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Token Costs (24h):</span>
                <span className="text-emerald-650 font-bold">$1.48 USD</span>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-[9px] text-[#64748B] italic font-mono leading-relaxed">
            AI Diagnosis: Lead has qualified pipeline budget thresholds. Setter agent prompts booked to calendar.
          </div>
        </div>
      )}

    </div>
  );
}
