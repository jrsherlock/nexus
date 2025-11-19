
import React, { useState, useRef, useEffect } from 'react';
import { Agent, AgentId, Message, KnowledgeResource, MemorySettings } from '../types';
import { ChatMessage } from './ChatMessage';
import { ArrowUp, Sparkles, Wrench, Database, FileText, HardDrive, Folder, BrainCircuit } from 'lucide-react';
import { generateTextStream, generateImage } from '../services/geminiService';
import { queryMemory, addMemory } from '../services/memoryService';
import { QUICK_ACTIONS } from '../constants';

interface AgentViewProps {
  agent: Agent;
  messages: Message[];
  setMessages: (msgs: Message[]) => void;
  globalKnowledge?: KnowledgeResource[]; // Passed from App
  memorySettings?: MemorySettings; // Passed from App
  globalSystemInstruction?: string; // Passed from App
}

export const AgentView: React.FC<AgentViewProps> = ({ 
    agent, 
    messages, 
    setMessages, 
    globalKnowledge = [],
    memorySettings = { enabled: false, useHiveMind: false, contextWindowSize: 5 },
    globalSystemInstruction = ''
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [executingTool, setExecutingTool] = useState<string | null>(null);
  const [showKnowledge, setShowKnowledge] = useState(false);
  const [activeMemoriesCount, setActiveMemoriesCount] = useState(0);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, executingTool]);

  const handleSendMessage = async (overrideText?: string) => {
    const textToSend = overrideText || inputValue.trim();
    if (!textToSend || isTyping || isGeneratingImage) return;

    setInputValue('');
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: Date.now(),
    };

    const isImageRequest = agent.id === AgentId.CREATIVE && 
      (textToSend.toLowerCase().startsWith('generate') || textToSend.toLowerCase().startsWith('create image'));

    setMessages([...messages, userMessage]);

    if (isImageRequest) {
      await handleImageGeneration(textToSend, userMessage);
    } else {
      await handleTextGeneration(textToSend, [...messages, userMessage]);
    }
  };

  const handleTextGeneration = async (prompt: string, history: Message[]) => {
    setIsTyping(true);
    setActiveMemoriesCount(0);
    const tempId = Date.now().toString() + '-temp';
    
    const initialBotMessage: Message = {
      id: tempId,
      role: 'model',
      content: '',
      timestamp: Date.now(),
    };
    
    const currentMessages = [...history, initialBotMessage];
    setMessages(currentMessages);

    try {
      // Filter history for API consumption
      const historyForApi = history
        .filter(m => m.role !== 'system')
        .map(m => ({ 
            role: m.role as 'user' | 'model' | 'function', 
            content: m.content 
        }));
      
      // --- 1. MEMORY RETRIEVAL ---
      let retrievedContext = '';
      if (memorySettings.enabled) {
          const memories = queryMemory(agent.id, prompt, memorySettings);
          setActiveMemoriesCount(memories.length);
          
          if (memories.length > 0) {
              retrievedContext = `\n\n[MEMORY / RELEVANT PAST INTERACTIONS]\nThe following are past conversations that may be relevant. Use them to provide a consistent and context-aware response:\n`;
              memories.forEach(m => {
                  const type = m.agentId === agent.id ? 'DIRECT MEMORY' : `VICARIOUS MEMORY (from ${m.agentId})`;
                  retrievedContext += `- [${type}]: User asked "${m.userPrompt}". Answer was "${m.modelResponse.substring(0, 150)}..."\n`;
              });
          }
      }

      // --- 2. KNOWLEDGE INJECTION & PROMPT CONSTRUCTION ---
      let enhancedSystemInstruction = '';

      // A. Global Directives (Highest Priority)
      if (globalSystemInstruction && globalSystemInstruction.trim() !== '') {
          enhancedSystemInstruction += `[GLOBAL ORGANIZATION DIRECTIVES]\n${globalSystemInstruction}\n\n`;
      }

      // B. Agent Persona
      enhancedSystemInstruction += `[AGENT PERSONA]\n${agent.systemInstruction}`;

      // C. Memory Context
      if (retrievedContext) {
          enhancedSystemInstruction += retrievedContext;
      }

      // D. Knowledge Base Context
      const effectiveKnowledge = [...globalKnowledge, ...(agent.knowledge || [])];
      if (effectiveKnowledge.length > 0) {
          enhancedSystemInstruction += `\n\n[KNOWLEDGE BASE ACCESS]\nYou have access to the following specific data sources. If the user asks about these topics, assume you can query them (simulated):`;
          effectiveKnowledge.forEach(k => {
              enhancedSystemInstruction += `\n- ${k.name} (${k.type}): ${k.path}`;
          });
      }
      
      const stream = generateTextStream(
        'gemini-2.5-flash', 
        prompt, 
        enhancedSystemInstruction, 
        historyForApi,
        agent.allowedTools 
      );

      let fullText = '';
      
      for await (const chunk of stream) {
        if (chunk.type === 'text') {
            fullText += chunk.content;
            setExecutingTool(null); // Clear tool status if we are getting text
            setMessages([...history, { ...initialBotMessage, content: fullText }]);
        } else if (chunk.type === 'tool_start') {
            setExecutingTool(`${chunk.name}`);
        }
      }

      // --- 3. MEMORY SAVING ---
      if (memorySettings.enabled && fullText.length > 10) {
          addMemory(agent.id, prompt, fullText);
      }

    } catch (error) {
        setMessages([...history, { 
            id: Date.now().toString(),
            role: 'model', 
            content: 'I encountered an unexpected issue.',
            timestamp: Date.now(),
            isError: true
        }]);
    } finally {
      setIsTyping(false);
      setExecutingTool(null);
      // Fade out memory count after a few seconds
      setTimeout(() => setActiveMemoriesCount(0), 4000);
    }
  };

  const handleImageGeneration = async (prompt: string, userMsg: Message) => {
    setIsGeneratingImage(true);
    
    const loadingId = 'loading-' + Date.now();
    const loadingMsg: Message = {
        id: loadingId,
        role: 'model',
        content: 'Generating asset...',
        timestamp: Date.now(),
    };
    
    const currentHistory = [...messages, userMsg];
    setMessages([...currentHistory, loadingMsg]);

    try {
        const imageUri = await generateImage(prompt);
        
        const successMsg: Message = {
            id: Date.now().toString(),
            role: 'model',
            content: `Here is the visual for "${prompt}"`,
            timestamp: Date.now(),
            imageUri: imageUri
        };

        setMessages([...currentHistory, successMsg]);

    } catch (error) {
         setMessages([...currentHistory, { 
            id: Date.now().toString(),
            role: 'model', 
            content: 'Image generation failed.',
            timestamp: Date.now(),
            isError: true
        }]);
    } finally {
        setIsGeneratingImage(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickAction = (action: any) => {
    const prompt = action.prompt;
    if (prompt.trim().endsWith(':') || prompt.trim().endsWith('...')) {
        setInputValue(prompt + ' ');
        textareaRef.current?.focus();
    } else {
        handleSendMessage(prompt);
    }
  };

  const effectiveKnowledge = [...globalKnowledge, ...(agent.knowledge || [])];

  return (
    <div className="flex flex-col h-full relative bg-black">
      {/* Header */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-separator bg-black/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-2">
           <span className={`text-sm font-semibold ${agent.color}`}>{agent.name}</span>
           <span className="text-sm text-[#38383a]">/</span>
           <span className="text-xs text-label">{agent.role}</span>
        </div>
        <div className="flex items-center gap-3">
            {/* Memory Indicator */}
            {activeMemoriesCount > 0 && (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-pink-500/10 border border-pink-500/30 text-pink-400 animate-pulse">
                     <BrainCircuit size={12} />
                     <span className="text-xs font-medium">{activeMemoriesCount} memories recalled</span>
                </div>
            )}

            {effectiveKnowledge.length > 0 && (
                <div className="relative">
                    <button 
                        onClick={() => setShowKnowledge(!showKnowledge)}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded transition-colors border ${showKnowledge ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'border-transparent hover:bg-[#1c1c1e] text-secondary hover:text-primary'}`}
                    >
                        <Database size={14} />
                        <span className="text-xs font-medium">{effectiveKnowledge.length}</span>
                    </button>
                    
                    {/* Knowledge Dropdown */}
                    {showKnowledge && (
                        <div className="absolute top-full right-0 mt-2 w-64 bg-[#1c1c1e] border border-[#38383a] rounded-lg shadow-xl p-2 z-50 animate-[fadeIn_0.2s_ease-out]">
                            <div className="px-2 py-1 text-[10px] text-secondary font-semibold uppercase tracking-wider mb-1">Active Knowledge Base</div>
                            <div className="space-y-0.5">
                                {effectiveKnowledge.map((k, idx) => (
                                    <div key={idx} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#2c2c2e] transition-colors">
                                        <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${k.type.includes('folder') ? 'bg-blue-500/10 text-blue-400' : 'bg-orange-500/10 text-orange-400'}`}>
                                            {k.type === 'drive_folder' && <Folder size={12} />}
                                            {k.type === 's3_bucket' && <HardDrive size={12} />}
                                            {(k.type === 'drive_file' || k.type === 'notion_page') && <FileText size={12} />}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-xs text-white truncate">{k.name}</div>
                                            <div className="text-[9px] text-[#86868b] truncate">{k.path}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            <button 
                onClick={() => setMessages([])}
                className="text-xs text-label hover:text-white transition-colors px-2 py-1 rounded hover:bg-[#1c1c1e]"
            >
                Clear Chat
            </button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-2 scroll-smooth">
        {messages.length === 0 && (
             <div className="flex flex-col items-center justify-center h-full text-center opacity-0 animate-[fadeIn_0.3s_ease-in-out_forwards]">
                <div className="w-16 h-16 rounded-full bg-[#1c1c1e] mb-4 flex items-center justify-center">
                     <Sparkles className={`w-6 h-6 ${agent.color}`} />
                </div>
                <h3 className="text-xl font-semibold text-white mb-1">Hello.</h3>
                <p className="text-label text-sm max-w-md mb-4">{agent.systemInstruction.split('.')[0]}.</p>
                
                <div className="flex gap-2">
                    {effectiveKnowledge.length > 0 && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1c1c1e] border border-[#38383a]">
                            <Database size={12} className="text-blue-500" />
                            <span className="text-[10px] text-secondary">Connected to {effectiveKnowledge.length} data sources</span>
                        </div>
                    )}
                    {memorySettings.enabled && (
                         <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1c1c1e] border border-[#38383a]">
                            <BrainCircuit size={12} className={memorySettings.useHiveMind ? "text-purple-500" : "text-pink-500"} />
                            <span className="text-[10px] text-secondary">
                                {memorySettings.useHiveMind ? 'Hive Mind Active' : 'Memory Active'}
                            </span>
                        </div>
                    )}
                </div>
             </div>
        )}
        
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} agent={agent} />
        ))}

        {/* Tool Execution Indicator */}
        {executingTool && (
           <div className="flex w-full mb-6 justify-start animate-pulse">
               <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1c1c1e] border border-[#38383a] text-xs text-label">
                   <Wrench className="w-3 h-3 text-[#0A84FF]" />
                   <span>Running tool: <span className="font-mono text-[#0A84FF]">{executingTool}</span>...</span>
               </div>
           </div>
        )}

        {(isTyping && !executingTool) && (
            <div className="ml-4 mt-2">
                 <span className="text-xs text-label animate-pulse">Thinking...</span>
            </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 w-full max-w-3xl mx-auto">
         {/* Quick Actions */}
        {messages.length === 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-6">
                {QUICK_ACTIONS[agent.id]?.map((action, idx) => (
                    <button
                        key={idx}
                        onClick={() => handleQuickAction(action)}
                        className="flex flex-col items-start gap-2 p-3 rounded-lg bg-[#1c1c1e] hover:bg-[#2c2c2e] transition-colors border border-transparent hover:border-[#38383a] group text-left"
                    >
                        <span className="text-label group-hover:text-white transition-colors">{action.icon}</span>
                        <span className="text-xs font-medium text-label group-hover:text-white transition-colors">{action.label}</span>
                    </button>
                ))}
            </div>
        )}

        <div className="relative flex items-end gap-2 bg-[#1c1c1e] rounded-[20px] p-2 border border-[#38383a] focus-within:border-[#505050] transition-colors">
            <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Message ${agent.name}...`}
                className="w-full bg-transparent text-white placeholder-[#505055] text-[15px] px-3 py-2.5 focus:outline-none resize-none max-h-32"
                rows={1}
                style={{ minHeight: '40px' }}
            />
            <button 
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isTyping}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all mb-1
                    ${inputValue.trim() && !isTyping
                        ? 'bg-[#0A84FF] text-white' 
                        : 'bg-[#3a3a3c] text-[#636366] cursor-not-allowed'
                    }`}
            >
                <ArrowUp className="w-4 h-4" strokeWidth={3} />
            </button>
        </div>
      </div>
    </div>
  );
};
