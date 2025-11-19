
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { AgentView } from './components/AgentView';
import { AutomationPanel } from './components/AutomationPanel';
import { SettingsView } from './components/SettingsView';
import { LandingPage } from './components/LandingPage';
import { AGENTS as INITIAL_AGENTS } from './constants';
import { AgentId, ChatState, ViewMode, Agent, SystemSettings } from './types';
import { Mail, CheckCircle2 } from 'lucide-react';

// Storage Keys
const STORAGE_KEYS = {
  AGENTS: 'nexus_agents_v1',
  CHATS: 'nexus_chats_v1',
  SETTINGS: 'nexus_settings_v1'
};

const App: React.FC = () => {
  // --- State Initialization with Persistence Logic ---
  const [hasEntered, setHasEntered] = useState(false);

  // 1. Agents State
  const [agents, setAgents] = useState<Record<AgentId, Agent>>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AGENTS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Merge initial agents to ensure code updates to core agents are reflected,
        // but preserve custom agents and edits.
        // Also ensure 'knowledge' array exists if loading from old state
        const merged = { ...INITIAL_AGENTS, ...parsed };
        Object.keys(merged).forEach(key => {
            if (!merged[key].knowledge) merged[key].knowledge = [];
        });
        return merged;
      } catch (e) {
        console.error("Failed to parse saved agents", e);
        return INITIAL_AGENTS;
      }
    }
    return INITIAL_AGENTS;
  });
  
  const [activeAgentId, setActiveAgentId] = useState<AgentId>(AgentId.NEXUS);
  const [currentView, setCurrentView] = useState<ViewMode>('chat');
  const [notification, setNotification] = useState<{title: string, message: string} | null>(null);
  
  // 2. System Settings State
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
          try { 
              const parsed = JSON.parse(saved);
              if (!parsed.globalKnowledge) parsed.globalKnowledge = [];
              // Default memory settings if missing from old save
              if (!parsed.memory) parsed.memory = { enabled: false, useHiveMind: false, contextWindowSize: 5 };
              // Default global instructions
              if (parsed.globalSystemInstruction === undefined) parsed.globalSystemInstruction = '';
              return parsed;
          } catch(e) { console.error(e); }
      }
      return {
        theme: 'dark',
        mcpKeys: { perplexity: '', hubspot: '', slack: '', notion: '', jira: '' },
        globalKnowledge: [],
        memory: { enabled: true, useHiveMind: false, contextWindowSize: 5 },
        globalSystemInstruction: ''
      };
  });

  // 3. Chat State
  const [chatState, setChatState] = useState<ChatState>(() => {
      const saved = localStorage.getItem(STORAGE_KEYS.CHATS);
      if (saved) {
          try { return JSON.parse(saved); } catch(e) { console.error(e); }
      }
      return {
        [AgentId.NEXUS]: [{
            id: 'welcome-nexus',
            role: 'model',
            content: "Hello. I am Nexus. Ready to coordinate your operations.",
            timestamp: Date.now()
        }],
        [AgentId.COMMS]: [{
            id: 'welcome-comms',
            role: 'model',
            content: "Comms Officer online.",
            timestamp: Date.now()
        }],
        [AgentId.CREATIVE]: [{
            id: 'welcome-creative',
            role: 'model',
            content: "Creative Director ready.",
            timestamp: Date.now()
        }],
        [AgentId.OPS]: [{
            id: 'welcome-ops',
            role: 'model',
            content: "Ops Manager initialized.",
            timestamp: Date.now()
        }]
      };
  });

  // --- Persistence Effects ---

  // Save Agents on change
  useEffect(() => {
      localStorage.setItem(STORAGE_KEYS.AGENTS, JSON.stringify(agents));
  }, [agents]);

  // Save Settings on change
  useEffect(() => {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(systemSettings));
  }, [systemSettings]);

  // Save Chats on change
  useEffect(() => {
      localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(chatState));
  }, [chatState]);

  // Theme Application Effect
  useEffect(() => {
    const root = document.body;
    const isDark = systemSettings.theme === 'dark' || 
                   (systemSettings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    if (isDark) {
        root.classList.remove('light-mode');
    } else {
        root.classList.add('light-mode');
    }
  }, [systemSettings.theme]);

  // --- Handlers ---

  const showNotification = (title: string, message: string) => {
    setNotification({ title, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleSetMessages = (msgs: any[]) => {
    setChatState(prev => ({
        ...prev,
        [activeAgentId]: msgs
    }));
  };

  const handleUpdateAgent = (agentId: AgentId, updates: Partial<Agent>) => {
    setAgents(prev => ({
        ...prev,
        [agentId]: { ...prev[agentId], ...updates }
    }));
  };

  const handleCreateAgent = (newAgent: Agent) => {
    // 1. Add to Agents Map
    setAgents(prev => ({
        ...prev,
        [newAgent.id]: newAgent
    }));

    // 2. Initialize Chat State
    setChatState(prev => ({
        ...prev,
        [newAgent.id]: [{
            id: `welcome-${newAgent.id}`,
            role: 'model',
            content: `${newAgent.name} initialized.`,
            timestamp: Date.now()
        }]
    }));

    showNotification("System", `${newAgent.name} created successfully.`);
  };

  // --- Render Logic ---

  if (!hasEntered) {
    return <LandingPage onEnter={() => setHasEntered(true)} />;
  }

  const activeAgent = agents[activeAgentId];
  const activeMessages = chatState[activeAgentId] || [];

  return (
    <div className="flex h-screen w-screen overflow-hidden font-sans bg-content fade-in">
      <Sidebar 
        agents={agents}
        activeAgentId={activeAgentId} 
        onSelectAgent={setActiveAgentId}
        currentView={currentView}
        onViewChange={setCurrentView}
      />
      
      <main className="flex-1 h-full relative bg-content transition-colors duration-300">
        {currentView === 'chat' && (
             <AgentView 
                key={activeAgentId} 
                agent={activeAgent}
                messages={activeMessages}
                setMessages={handleSetMessages}
                globalKnowledge={systemSettings.globalKnowledge}
                memorySettings={systemSettings.memory}
                globalSystemInstruction={systemSettings.globalSystemInstruction}
            />
        )}
        
        {currentView === 'automation' && (
            <AutomationPanel 
                agents={agents}
                onRunTaskNow={(id) => showNotification("System", "Playbook execution started.")}
            />
        )}

        {currentView === 'settings' && (
            <SettingsView 
                agents={agents}
                systemSettings={systemSettings}
                onUpdateAgent={handleUpdateAgent}
                onCreateAgent={handleCreateAgent}
                onUpdateSystemSettings={setSystemSettings}
            />
        )}

        {/* Notification Toast - Minimalist */}
        {notification && (
            <div className="absolute top-6 right-6 bg-card border border-separator p-4 rounded-xl shadow-xl flex items-center gap-3 w-auto animate-[fadeIn_0.2s_ease-out] z-50">
                <div className="text-[#0A84FF]">
                    {notification.title === 'Email Sent' ? <Mail size={18} /> : <CheckCircle2 size={18} />}
                </div>
                <div>
                    <h4 className="text-sm font-medium text-primary">{notification.title}</h4>
                    <p className="text-xs text-secondary">{notification.message}</p>
                </div>
            </div>
        )}
      </main>
    </div>
  );
};

export default App;
