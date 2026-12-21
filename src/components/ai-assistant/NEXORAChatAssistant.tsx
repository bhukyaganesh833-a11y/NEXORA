import React, { useState, useRef, useEffect } from 'react';
import { DivisionId, UserRole } from '../../types';
import { GeminiService } from '../../services/gemini';
import { 
  Bot, 
  Sparkles, 
  Send, 
  X, 
  Loader2, 
  ChevronRight, 
  HelpCircle,
  Building2,
  GraduationCap
} from 'lucide-react';

interface NEXORAChatAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  activeDivision: DivisionId;
  userRole: UserRole;
  onNavigateDivision: (div: DivisionId) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export const NEXORAChatAssistant: React.FC<NEXORAChatAssistantProps> = ({
  isOpen,
  onClose,
  activeDivision,
  userRole,
  onNavigateDivision,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'assistant',
      text: `Hello, I am your NEXORA AI Copilot. You are currently in the ${
        activeDivision === 'ai_agent'
          ? 'AI Agent Division'
          : activeDivision === 'internship'
          ? 'Student Internship Division'
          : 'Central Platform Hub'
      } operating as ${userRole}. How can I assist you with autonomous agent deployments or internship workflows today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const quickPrompts = [
    { label: 'How to convert an enquiry to a CRM lead?', text: 'Explain the workflow to convert an inbound customer enquiry into a CRM lead.' },
    { label: 'Autonomous Agent SLA & Token Economics', text: 'What are the SLA guarantees and token pricing for the NEXORA Customer Operations Engine?' },
    { label: 'Internship Tracks & Admission Criteria', text: 'What specialization tracks exist in the Student Internship Division and how are candidates accepted?' },
    { label: 'Mentor Rubric Grading Process', text: 'How do mentors evaluate student capstone deliverables with the four-pillar rubric?' },
  ];

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const replyText = await GeminiService.sendCopilotMessage({
        message: query,
        activeDivision,
        userRole,
      });

      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        sender: 'assistant',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorReply: ChatMessage = {
        id: `asst-err-${Date.now()}`,
        sender: 'assistant',
        text: `Unable to reach AI Copilot: ${err?.message || 'Service unavailable. Please check API configuration.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorReply]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-white dark:bg-[#090e1c] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transition-all">
      {/* Header */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans flex items-center gap-1.5">
              <span>NEXORA AI Copilot</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                Gemini AI
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Context: {activeDivision.toUpperCase()} · Role: {userRole}</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs bg-[#f8fafc] dark:bg-[#070b16]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? 'bg-slate-900 text-white rounded-br-xs shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200/90 dark:border-slate-800 rounded-bl-xs shadow-xs'
              }`}
            >
              {msg.text}
            </div>
            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-1 px-1">
              {msg.timestamp}
            </span>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-500 dark:text-slate-400 text-xs w-fit shadow-xs">
            <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
            <span>NEXORA Assistant is reasoning...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
          Quick Suggestions:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.slice(0, 2).map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSend(qp.text)}
              className="text-[11px] text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-lg transition-colors text-left truncate max-w-full"
            >
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          placeholder="Ask about divisions, agents, leads, rubrics..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 dark:hover:bg-blue-500 text-white disabled:opacity-50 transition-colors shadow-sm"
          title="Send Query"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
