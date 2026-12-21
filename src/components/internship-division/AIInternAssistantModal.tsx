import React, { useState } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  X,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  FileText
} from 'lucide-react';

interface AIInternAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  internName?: string;
  assignedProject?: string;
}

export const AIInternAssistantModal: React.FC<AIInternAssistantModalProps> = ({
  isOpen,
  onClose,
  internName = 'Intern',
  assignedProject = 'NEXORA AI Platform Module',
}) => {
  const [messages, setMessages] = useState<Array<{ sender: 'ai' | 'user'; text: string }>>([
    {
      sender: 'ai',
      text: `Hello ${internName}! I am your NEXORA AI Apprenticeship Mentor Assistant. How can I help you understand requirements, suggest learning resources, or review your deliverables for "${assignedProject}" today?`,
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || loading) return;

    const userText = inputQuery.trim();
    setInputQuery('');
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setLoading(true);

    try {
      // Use existing AI copilot/assistant endpoint or simulated smart mentor response
      const res = await fetch('/api/gemini/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `[Intern Assistant Request for ${internName} on project "${assignedProject}"]: ${userText}`,
          activeDivision: 'internship',
          userRole: 'student_intern',
        }),
      });
      const data = await res.json();
      const reply = data.reply || `I recommend reviewing the official React & TypeScript architecture documentation, ensuring strict typing, and writing unit tests for your deliverables on ${assignedProject}.`;

      setMessages((prev) => [...prev, { sender: 'ai', text: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: `Great question regarding ${assignedProject}. Make sure your code is modular, adheres to Tailwind CSS styling guidelines, and passes all local lint checks before submitting for mentor review.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#070b1c] border border-emerald-500/40 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg bg-emerald-950/40"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-emerald-900/30 pb-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-white text-sm">AI Intern Mentor Assistant</h3>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
                Active Mentor
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Guiding {internName} on {assignedProject}</p>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="max-h-80 overflow-y-auto space-y-3 p-3 rounded-xl bg-[#040714] border border-emerald-900/30 text-xs">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.sender === 'ai' && (
                <div className="w-6 h-6 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div
                className={`p-3 rounded-xl max-w-sm leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-purple-600 text-white rounded-br-xs'
                    : 'bg-[#070b1c] border border-emerald-900/50 text-slate-200 rounded-bl-xs font-mono text-[11px]'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px] p-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
              <span>AI Mentor is analyzing your request...</span>
            </div>
          )}
        </div>

        {/* Quick Suggestion Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
          {[
            'Explain task requirements',
            'Suggest learning resources',
            'Review my submitted code',
            'Check missing deliverables',
          ].map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => setInputQuery(prompt)}
              className="px-2.5 py-1 rounded-lg bg-emerald-950/40 hover:bg-emerald-950 text-emerald-300 border border-emerald-800/60 whitespace-nowrap transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Ask your AI mentor anything..."
            className="flex-1 bg-[#040714] border border-emerald-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={loading || !inputQuery.trim()}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-900/40 disabled:opacity-50 flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
export default AIInternAssistantModal;
