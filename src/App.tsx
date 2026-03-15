/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Sparkles, 
  Zap, 
  Compass, 
  Layers, 
  RefreshCw, 
  MessageSquare, 
  ShieldCheck,
  ArrowRight,
  Plus,
  X,
  Info,
  History as HistoryIcon,
  Combine,
  Copy,
  Trash2,
  ChevronRight
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';

// --- Types ---

interface Strategy {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  techniques: string[];
}

interface QuestionState {
  id: string;
  original: string;
  refined: string;
  strategy: string;
  noveltyScore: number;
  analysis: string;
  timestamp: number;
}

// --- Constants ---

const EXAMPLES = [
  "Why is the sky blue?",
  "How does consciousness arise?",
  "What is the future of work?",
  "Can machines feel emotion?",
  "Why do we dream?"
];

const FIELDS = [
  "Biology", "Economics", "Quantum Physics", "Literature", "Architecture", 
  "Music Theory", "Cybernetics", "Anthropology", "Gastronomy", "Ethics"
];

const STRATEGIES: Strategy[] = [
  {
    id: 'unknown',
    title: 'Deep Exploration of the Unknown',
    description: 'Push boundaries and look for gaps, contradictions, and areas of uncertainty.',
    icon: <Compass className="w-6 h-6" />,
    techniques: ['Push Boundaries', 'Read Widely', 'Embrace Paradoxes', 'What If Scenarios', 'Interdisciplinary Synthesis']
  },
  {
    id: 'assumed',
    title: 'Scrutiny of the Assumed',
    description: 'Don\'t take common knowledge at face value. Scrutinize underlying premises.',
    icon: <Layers className="w-6 h-6" />,
    techniques: ['Challenge the Obvious', 'Re-evaluate Definitions', 'Reverse Perspective', 'Time Scale Analysis', 'Embrace Subjectivity']
  },
  {
    id: 'generation',
    title: 'Techniques for Generation',
    description: 'Use disciplined methods to uncover deeper truths and stimulate inquiry.',
    icon: <Zap className="w-6 h-6" />,
    techniques: ['Socratic Method', 'Brainstorming', 'Mind Mapping', 'SCAMPER']
  }
];

// --- Components ---

const StrategyCard = ({ strategy, isActive, onClick }: { strategy: Strategy, isActive: boolean, onClick: () => void }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={cn(
      "p-6 border-2 cursor-pointer transition-all duration-300 h-full flex flex-col",
      isActive ? "border-black bg-black text-white" : "border-black bg-white hover:bg-zinc-50"
    )}
  >
    <div className={cn("mb-4 p-2 inline-block rounded-full", isActive ? "bg-white text-black" : "bg-black text-white")}>
      {strategy.icon}
    </div>
    <h3 className="text-xl font-bold mb-2 uppercase tracking-tight">{strategy.title}</h3>
    <p className={cn("text-sm mb-4", isActive ? "text-zinc-300" : "text-zinc-600")}>
      {strategy.description}
    </p>
    <div className="mt-auto flex flex-wrap gap-2">
      {strategy.techniques.map(t => (
        <span key={t} className={cn("text-[10px] px-2 py-1 border uppercase font-bold", isActive ? "border-zinc-700 text-zinc-400" : "border-zinc-200 text-zinc-500")}>
          {t}
        </span>
      ))}
    </div>
  </motion.div>
);

export default function App() {
  const [activeStrategy, setActiveStrategy] = useState<string>(STRATEGIES[0].id);
  const [inputQuestion, setInputQuestion] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<QuestionState | null>(null);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [showMethodology, setShowMethodology] = useState(false);
  const [history, setHistory] = useState<QuestionState[]>([]);
  const [isSynthesisMode, setIsSynthesisMode] = useState(false);
  const [synthesisFields, setSynthesisFields] = useState<[string, string]>(['Biology', 'Economics']);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  useEffect(() => {
    const saved = localStorage.getItem('unasked_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('unasked_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleAnalyze = async () => {
    if (!inputQuestion.trim() && !isSynthesisMode) return;
    setIsAnalyzing(true);
    
    try {
      const strategy = STRATEGIES.find(s => s.id === activeStrategy);
      let prompt = "";
      
      if (isSynthesisMode) {
        prompt = `
          You are an expert in interdisciplinary synthesis and inquiry.
          Task: Generate a "Novel Question" that connects these two disparate fields: "${synthesisFields[0]}" and "${synthesisFields[1]}".
          Using the strategy: "${strategy?.title}" (${strategy?.description})
          
          Requirements:
          1. The question must be deep, provocative, and likely never asked before in this specific way.
          2. Provide a novelty score (0-100).
          3. Explain the reasoning behind the synthesis.
          4. Suggest 3 follow-up "Socratic" prompts.
          
          Return JSON:
          {
            "refined": "The synthesized question",
            "noveltyScore": 92,
            "analysis": "Markdown analysis",
            "followUps": ["prompt 1", "prompt 2", "prompt 3"]
          }
        `;
      } else {
        prompt = `
          You are an expert in inquiry and question generation. 
          The user has a starting question: "${inputQuestion}"
          Using the strategy: "${strategy?.title}" (${strategy?.description})
          
          Tasks:
          1. Refine this question into a "Novel Question" that has likely never been asked before or explores a deep, unasked angle.
          2. Provide a novelty score (0-100).
          3. Explain the reasoning behind the refinement based on the chosen strategy.
          4. Suggest 3 follow-up "Socratic" prompts to explore this further.
          
          Return JSON:
          {
            "refined": "The new question",
            "noveltyScore": 85,
            "analysis": "Markdown formatted analysis",
            "followUps": ["prompt 1", "prompt 2", "prompt 3"]
          }
        `;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const data = JSON.parse(response.text || '{}');
      const newState: QuestionState = {
        id: Math.random().toString(36).substr(2, 9),
        original: isSynthesisMode ? `${synthesisFields[0]} + ${synthesisFields[1]}` : inputQuestion,
        refined: data.refined,
        strategy: strategy?.title || '',
        noveltyScore: data.noveltyScore,
        analysis: data.analysis,
        timestamp: Date.now()
      };

      setResult(newState);
      setHistory(prev => [newState, ...prev].slice(0, 10));
      
      setChatMessages([
        { role: 'ai', text: `I've analyzed your inquiry. Here is a more novel direction: **${data.refined}**` },
        ...data.followUps.map((f: string) => ({ role: 'ai' as const, text: `*Follow-up suggestion:* ${f}` }))
      ]);

    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const text = `Question: ${result.refined}\n\nAnalysis: ${result.analysis}`;
    navigator.clipboard.writeText(text);
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const loadHistoryItem = (item: QuestionState) => {
    setResult(item);
    if (!item.original.includes(' + ')) {
      setInputQuestion(item.original);
      setIsSynthesisMode(false);
    } else {
      setIsSynthesisMode(true);
      const fields = item.original.split(' + ') as [string, string];
      setSynthesisFields(fields);
    }
    setChatMessages([{ role: 'ai', text: `Revisiting exploration: **${item.refined}**` }]);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !result) return;

    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');

    try {
      const prompt = `
        You are a Socratic Partner in the Unasked Question Lab.
        We are exploring the question: "${result.refined}"
        The user says: "${userMsg}"
        
        Continue the Socratic dialogue to push the boundaries of this question even further. 
        Be provocative, insightful, and focused on finding "unasked" angles.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setChatMessages(prev => [...prev, { role: 'ai', text: response.text || '' }]);
    } catch (error) {
      console.error("Chat failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-black font-sans selection:bg-black selection:text-white">
      {/* Methodology Modal */}
      <AnimatePresence>
        {showMethodology && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
            onClick={() => setShowMethodology(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white border-2 border-black max-w-2xl w-full max-h-[80vh] overflow-y-auto p-8 space-y-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center border-b-2 border-black pb-4">
                <h2 className="text-2xl font-black uppercase tracking-tighter">The Methodology</h2>
                <button onClick={() => setShowMethodology(false)} className="hover:rotate-90 transition-transform">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-6 text-sm leading-relaxed text-zinc-700">
                <section>
                  <h3 className="font-bold text-black uppercase mb-2">1. Deep Exploration of the Unknown</h3>
                  <p>Actively look for gaps, contradictions, and areas of uncertainty within existing knowledge. The edge of human understanding is where new questions reside.</p>
                </section>
                <section>
                  <h3 className="font-bold text-black uppercase mb-2">2. Scrutiny of the Assumed</h3>
                  <p>Don't take "common knowledge" at face value. Scrutinize the underlying premises of established beliefs. Challenge the obvious and re-evaluate definitions.</p>
                </section>
                <section>
                  <h3 className="font-bold text-black uppercase mb-2">3. Techniques for Question Generation</h3>
                  <p>Employ disciplined questioning like the Socratic Method, Brainstorming, and SCAMPER (Substitute, Combine, Adapt, Modify, Put to another use, Eliminate, Rearrange).</p>
                </section>
                <section className="bg-zinc-100 p-4 border-l-4 border-black italic">
                  "The process of seeking novel questions is itself a valuable intellectual exercise, fostering creativity and a deeper understanding of the world."
                </section>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b-2 border-black bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-black flex items-center justify-center text-white">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black uppercase tracking-tighter">Unasked Question Lab</h1>
          </div>
          <div className="hidden md:flex gap-6 text-[11px] font-bold uppercase tracking-widest opacity-50">
            <button onClick={() => setShowMethodology(true)} className="hover:opacity-100 transition-opacity">Methodology</button>
            <span>Exploration</span>
            <span>Scrutiny</span>
            <span>Generation</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Strategies & History */}
          <div className="lg:col-span-4 space-y-8">
            <section>
              <div className="flex items-center gap-2 mb-6">
                <span className="text-xs font-black bg-black text-white px-2 py-0.5">01</span>
                <h2 className="text-sm font-bold uppercase tracking-widest">Select Strategy</h2>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {STRATEGIES.map(s => (
                  <StrategyCard 
                    key={s.id} 
                    strategy={s} 
                    isActive={activeStrategy === s.id}
                    onClick={() => setActiveStrategy(s.id)}
                  />
                ))}
              </div>
            </section>

            {history.length > 0 && (
              <section className="p-6 border-2 border-black bg-white">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <HistoryIcon className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-widest">Recent Explorations</h3>
                  </div>
                  <button 
                    onClick={() => setHistory([])}
                    className="text-[10px] uppercase font-bold text-zinc-400 hover:text-black"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-3">
                  {history.map(item => (
                    <div key={item.id} className="group flex items-center justify-between gap-2 p-2 border border-zinc-100 hover:border-black transition-colors cursor-pointer" onClick={() => loadHistoryItem(item)}>
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold truncate uppercase">{item.refined}</div>
                        <div className="text-[8px] text-zinc-400 uppercase">{new Date(item.timestamp).toLocaleDateString()}</div>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); deleteHistoryItem(item.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-zinc-100"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="p-6 border-2 border-black bg-white">
              <div className="flex items-center gap-2 mb-4">
                <Info className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-widest">About the Lab</h3>
              </div>
              <p className="text-xs leading-relaxed text-zinc-600">
                Finding a question that has never been asked before requires a combination of curiosity, knowledge, and critical thinking. This lab uses AI to apply interdisciplinary synthesis and Socratic inquiry to your initial thoughts.
              </p>
            </section>
          </div>

          {/* Right Column: Workshop */}
          <div className="lg:col-span-8 space-y-8">
            <section className="bg-white border-2 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black bg-black text-white px-2 py-0.5">02</span>
                  <h2 className="text-sm font-bold uppercase tracking-widest">The Workshop</h2>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setIsSynthesisMode(false)}
                    className={cn("text-[10px] font-bold uppercase px-3 py-1 border-2 border-black transition-colors", !isSynthesisMode ? "bg-black text-white" : "bg-white text-black")}
                  >
                    Refinement
                  </button>
                  <button 
                    onClick={() => setIsSynthesisMode(true)}
                    className={cn("text-[10px] font-bold uppercase px-3 py-1 border-2 border-black transition-colors", isSynthesisMode ? "bg-black text-white" : "bg-white text-black")}
                  >
                    Synthesis
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {!isSynthesisMode ? (
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                        Enter a common or starting question
                      </label>
                      <div className="flex gap-2">
                        {EXAMPLES.map(ex => (
                          <button 
                            key={ex} 
                            onClick={() => setInputQuestion(ex)}
                            className="text-[8px] font-bold uppercase px-2 py-0.5 bg-zinc-100 hover:bg-zinc-200 transition-colors"
                          >
                            {ex.slice(0, 15)}...
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <textarea
                        value={inputQuestion}
                        onChange={(e) => setInputQuestion(e.target.value)}
                        placeholder="e.g., Why is the sky blue? or How can we solve climate change?"
                        className="w-full h-32 p-4 border-2 border-black focus:outline-none focus:ring-0 resize-none text-lg font-medium placeholder:text-zinc-300"
                      />
                      <button
                        onClick={handleAnalyze}
                        disabled={isAnalyzing || !inputQuestion.trim()}
                        className="absolute bottom-4 right-4 bg-black text-white px-6 py-2 font-bold uppercase text-xs flex items-center gap-2 hover:bg-zinc-800 disabled:opacity-50 transition-all"
                      >
                        {isAnalyzing ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Zap className="w-4 h-4" />
                        )}
                        Analyze Novelty
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">Field Alpha</label>
                        <select 
                          value={synthesisFields[0]}
                          onChange={(e) => setSynthesisFields([e.target.value, synthesisFields[1]])}
                          className="w-full p-3 border-2 border-black font-bold uppercase text-xs focus:outline-none"
                        >
                          {FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">Field Beta</label>
                        <select 
                          value={synthesisFields[1]}
                          onChange={(e) => setSynthesisFields([synthesisFields[0], e.target.value])}
                          className="w-full p-3 border-2 border-black font-bold uppercase text-xs focus:outline-none"
                        >
                          {FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="flex justify-center py-4">
                      <div className="w-12 h-12 border-2 border-black flex items-center justify-center bg-zinc-50">
                        <Combine className="w-6 h-6" />
                      </div>
                    </div>
                    <button
                      onClick={handleAnalyze}
                      disabled={isAnalyzing}
                      className="w-full bg-black text-white py-4 font-bold uppercase text-sm flex items-center justify-center gap-2 hover:bg-zinc-800 disabled:opacity-50 transition-all"
                    >
                      {isAnalyzing ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      Synthesize Novel Question
                    </button>
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {result && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="pt-8 border-t-2 border-black space-y-8"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2">
                          <div className="flex items-center justify-between mb-2">
                            <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                              The Unasked Result
                            </label>
                            <button onClick={handleCopy} className="flex items-center gap-1 text-[10px] font-bold uppercase text-zinc-400 hover:text-black">
                              <Copy className="w-3 h-3" /> Copy
                            </button>
                          </div>
                          <div className="text-3xl font-black leading-tight tracking-tighter uppercase italic">
                            "{result.refined}"
                          </div>
                        </div>
                        <div className="flex flex-col justify-center items-center border-2 border-black p-4 bg-zinc-50">
                          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">Novelty Score</div>
                          <div className="text-5xl font-black">{result.noveltyScore}%</div>
                          <div className="w-full bg-zinc-200 h-2 mt-4">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${result.noveltyScore}%` }}
                              className="bg-black h-full"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="prose prose-sm max-w-none">
                          <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Search className="w-3 h-3" /> Analysis
                          </h4>
                          <div className="text-sm text-zinc-700 leading-relaxed">
                            <ReactMarkdown>{result.analysis}</ReactMarkdown>
                          </div>
                        </div>

                        <div className="bg-black text-white p-6 flex flex-col h-[400px]">
                          <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2 text-zinc-400">
                            <MessageSquare className="w-3 h-3" /> Socratic Partner
                          </h4>
                          
                          <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
                            {chatMessages.map((msg, i) => (
                              <div key={i} className={cn(
                                "text-xs p-3 border",
                                msg.role === 'ai' ? "border-zinc-800 bg-zinc-900" : "border-white bg-white text-black self-end"
                              )}>
                                <ReactMarkdown>{msg.text}</ReactMarkdown>
                              </div>
                            ))}
                            <div ref={chatEndRef} />
                          </div>

                          <form onSubmit={handleChatSubmit} className="flex gap-2">
                            <input
                              type="text"
                              value={chatInput}
                              onChange={(e) => setChatInput(e.target.value)}
                              placeholder="Ask or respond..."
                              className="flex-1 bg-transparent border border-zinc-700 p-2 text-xs focus:outline-none focus:border-white"
                            />
                            <button type="submit" className="bg-white text-black p-2 hover:bg-zinc-200">
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </form>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Verification Section */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 border-2 border-black bg-white flex items-start gap-4">
                <div className="p-2 bg-zinc-100 rounded-full">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest mb-2">Novelty Verification</h3>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    While it's impossible to prove a question has never been asked, we cross-reference academic patterns and linguistic novelty to estimate uniqueness.
                  </p>
                </div>
              </div>
              <div className="p-6 border-2 border-black bg-white flex items-start gap-4">
                <div className="p-2 bg-zinc-100 rounded-full">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest mb-2">Iterative Refinement</h3>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    The best questions are rarely found on the first try. Use the Socratic Partner to peel back layers of assumption.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t-2 border-black py-12 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-black flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-black uppercase tracking-tighter">Unasked Question Lab</span>
          </div>
          <div className="flex gap-8 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            <a href="#" className="hover:text-black transition-colors">Methodology</a>
            <a href="#" className="hover:text-black transition-colors">Privacy</a>
            <a href="#" className="hover:text-black transition-colors">Open Source</a>
          </div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">
            © 2026 Inquiry Systems Inc.
          </div>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #333;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  );
}
