
import React, { useState } from 'react';
import { Agent, AgentId, SystemSettings, Theme, KnowledgeResource } from '../types';
import { getAllTools } from '../toolRegistry';
import { clearMemory } from '../services/memoryService';
import { 
    Bot, Cpu, ToggleLeft, ToggleRight, ChevronDown, ChevronRight, Plus, X,
    Mail, Palette, CalendarClock, Terminal, Shield, Globe, Database,
    Settings, Monitor, Moon, Sun, Key, Folder, HardDrive, FileText, Trash2,
    BrainCircuit, Share2, History, Command
} from 'lucide-react';

interface SettingsViewProps {
  agents: Record<AgentId, Agent>;
  systemSettings: SystemSettings;
  onUpdateAgent: (agentId: AgentId, updates: Partial<Agent>) => void;
  onCreateAgent: (agent: Agent) => void;
  onUpdateSystemSettings: (settings: SystemSettings) => void;
}

const COLORS = [
    { label: 'Blue', value: 'text-blue-500', bg: 'bg-blue-500' },
    { label: 'Green', value: 'text-green-500', bg: 'bg-green-500' },
    { label: 'Orange', value: 'text-orange-500', bg: 'bg-orange-500' },
    { label: 'Purple', value: 'text-purple-500', bg: 'bg-purple-500' },
    { label: 'Pink', value: 'text-pink-500', bg: 'bg-pink-500' },
    { label: 'Red', value: 'text-red-500', bg: 'bg-red-500' },
    { label: 'Cyan', value: 'text-cyan-500', bg: 'bg-cyan-500' },
];

const ICONS = [
    { label: 'Bot', value: 'Bot', icon: Bot },
    { label: 'Mail', value: 'Mail', icon: Mail },
    { label: 'Creative', value: 'Palette', icon: Palette },
    { label: 'Calendar', value: 'CalendarClock', icon: CalendarClock },
    { label: 'Terminal', value: 'Terminal', icon: Terminal },
    { label: 'Secure', value: 'Shield', icon: Shield },
    { label: 'Web', value: 'Globe', icon: Globe },
    { label: 'Data', value: 'Database', icon: Database },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ agents, systemSettings, onUpdateAgent, onCreateAgent, onUpdateSystemSettings }) => {
  const allTools = getAllTools();
  const [activeTab, setActiveTab] = useState<'agents' | 'system'>('agents');
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isAddingResource, setIsAddingResource] = useState(false);
  const [resourceTarget, setResourceTarget] = useState<'global' | string>('global');

  // Creation Form State
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newInstruction, setNewInstruction] = useState('');
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newIcon, setNewIcon] = useState(ICONS[0]);

  // Resource Form State
  const [resName, setResName] = useState('');
  const [resType, setResType] = useState<KnowledgeResource['type']>('drive_folder');
  const [resPath, setResPath] = useState('');

  const toggleTool = (agentId: AgentId, toolName: string, currentTools: string[]) => {
    const newTools = currentTools.includes(toolName)
      ? currentTools.filter(t => t !== toolName)
      : [...currentTools, toolName];
    
    onUpdateAgent(agentId, { allowedTools: newTools });
  };

  const handleExpand = (id: string) => {
      setExpandedAgentId(prev => prev === id ? null : id);
  };

  const handleCreate = () => {
      if (!newName.trim() || !newRole.trim()) return;

      const newId = `agent-${Date.now()}`;
      const newAgent: Agent = {
          id: newId,
          name: newName,
          role: newRole,
          description: 'Custom Agent',
          icon: newIcon.value,
          color: newColor.value,
          systemInstruction: newInstruction,
          allowedTools: [], // Start with no tools
          knowledge: []
      };

      onCreateAgent(newAgent);
      setIsCreating(false);
      // Reset form
      setNewName('');
      setNewRole('');
      setNewInstruction('');
  };

  const handleAddResource = () => {
      if (!resName || !resPath) return;
      const newRes: KnowledgeResource = {
          id: `kr-${Date.now()}`,
          name: resName,
          type: resType,
          path: resPath
      };

      if (resourceTarget === 'global') {
          onUpdateSystemSettings({
              ...systemSettings,
              globalKnowledge: [...(systemSettings.globalKnowledge || []), newRes]
          });
      } else {
          const agent = agents[resourceTarget];
          if (agent) {
              onUpdateAgent(resourceTarget, {
                  knowledge: [...(agent.knowledge || []), newRes]
              });
          }
      }
      setIsAddingResource(false);
      setResName('');
      setResPath('');
  };

  const removeResource = (target: 'global' | string, resId: string) => {
      if (target === 'global') {
          onUpdateSystemSettings({
              ...systemSettings,
              globalKnowledge: systemSettings.globalKnowledge.filter(k => k.id !== resId)
          });
      } else {
          const agent = agents[target];
          if (agent) {
              onUpdateAgent(target, {
                  knowledge: (agent.knowledge || []).filter(k => k.id !== resId)
              });
          }
      }
  };

  const handleSystemKeyChange = (key: string, value: string) => {
      onUpdateSystemSettings({
          ...systemSettings,
          mcpKeys: {
              ...systemSettings.mcpKeys,
              [key]: value
          }
      });
  };

  const handleClearMemory = () => {
      if (confirm('Are you sure you want to wipe all agent memories? This cannot be undone.')) {
          clearMemory();
          alert('System memory wiped.');
      }
  };

  const openAddResourceModal = (target: 'global' | string) => {
      setResourceTarget(target);
      setIsAddingResource(true);
  };

  const renderKnowledgeItem = (item: KnowledgeResource, canDelete: boolean, target: string) => (
      <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-input border border-transparent hover:border-separator group">
          <div className="flex items-center gap-3 overflow-hidden">
              <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 ${item.type.includes('folder') ? 'bg-blue-500/10 text-blue-500' : 'bg-orange-500/10 text-orange-500'}`}>
                  {item.type === 'drive_folder' && <Folder size={16} />}
                  {item.type === 's3_bucket' && <HardDrive size={16} />}
                  {(item.type === 'drive_file' || item.type === 'notion_page') && <FileText size={16} />}
              </div>
              <div className="min-w-0">
                  <div className="text-sm font-medium text-primary truncate">{item.name}</div>
                  <div className="text-[10px] text-secondary truncate font-mono">{item.path}</div>
              </div>
          </div>
          {canDelete && (
              <button 
                  onClick={() => removeResource(target, item.id)}
                  className="text-secondary hover:text-red-500 p-2 rounded opacity-0 group-hover:opacity-100 transition-all"
              >
                  <Trash2 size={14} />
              </button>
          )}
      </div>
  );

  const renderAgentsList = () => (
    <div className="grid grid-cols-1 gap-4">
        {Object.values(agents).map((agent: Agent) => {
        const isExpanded = expandedAgentId === agent.id;

        return (
            <div key={agent.id} className="bg-card rounded-xl border border-separator overflow-hidden flex flex-col transition-all duration-200">
            {/* Agent Header - Clickable */}
            <div 
                onClick={() => handleExpand(agent.id)}
                className={`p-5 border-b ${isExpanded ? 'border-separator' : 'border-transparent'} flex items-center justify-between bg-card hover:bg-card-hover cursor-pointer transition-colors`}
            >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-card-hover border border-separator flex items-center justify-center shrink-0">
                        {(() => {
                            const IconObj = ICONS.find(i => i.value === agent.icon) || ICONS[0];
                            const IconComp = IconObj.icon;
                            return <IconComp className={`w-6 h-6 ${agent.color}`} />;
                        })()}
                    </div>
                    <div>
                    <h3 className="text-base font-medium text-primary">{agent.name}</h3>
                    <p className="text-xs text-secondary">{agent.role}</p>
                    </div>
                </div>
                <div className="text-secondary mr-2">
                    {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                </div>
            </div>

            {/* Configuration Body (Collapsible) */}
            {isExpanded && (
                <div className="animate-fadeIn">
                        {/* Editable Configuration */}
                        <div className="px-5 py-5 border-b border-separator bg-input space-y-5">
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-secondary uppercase tracking-wider">Name</label>
                                <input 
                                    type="text"
                                    value={agent.name}
                                    onChange={(e) => onUpdateAgent(agent.id, { name: e.target.value })}
                                    className="w-full bg-card border border-separator rounded-lg px-3 py-2 text-sm text-primary placeholder-[#505055] focus:outline-none focus:border-[#0A84FF] transition-colors"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-secondary uppercase tracking-wider">Role</label>
                                <input 
                                    type="text"
                                    value={agent.role}
                                    onChange={(e) => onUpdateAgent(agent.id, { role: e.target.value })}
                                    className="w-full bg-card border border-separator rounded-lg px-3 py-2 text-sm text-primary placeholder-[#505055] focus:outline-none focus:border-[#0A84FF] transition-colors"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-secondary uppercase tracking-wider">System Instruction</label>
                            <textarea 
                                value={agent.systemInstruction}
                                onChange={(e) => onUpdateAgent(agent.id, { systemInstruction: e.target.value })}
                                className="w-full bg-card border border-separator rounded-lg px-3 py-3 text-sm text-primary font-mono leading-relaxed focus:outline-none focus:border-[#0A84FF] transition-colors min-h-[120px] resize-y"
                            />
                        </div>
                        </div>

                        {/* Knowledge Base Section */}
                        <div className="p-5 border-b border-separator bg-card">
                            <div className="flex items-center justify-between mb-4">
                                <div className="text-[11px] font-semibold text-label uppercase tracking-wide">Knowledge Base Access</div>
                                <button 
                                    onClick={() => openAddResourceModal(agent.id)}
                                    className="text-[11px] font-medium text-[#0A84FF] hover:text-[#0071e3] flex items-center gap-1 transition-colors"
                                >
                                    <Plus size={12} />
                                    <span>Add Source</span>
                                </button>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* Global (Inherited) */}
                                {(systemSettings.globalKnowledge || []).map(k => (
                                    <div key={k.id} className="flex items-center justify-between p-3 rounded-lg bg-input/50 border border-transparent opacity-70 cursor-not-allowed">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="w-8 h-8 rounded flex items-center justify-center shrink-0 bg-gray-500/10 text-gray-500">
                                                <Globe size={16} />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium text-primary truncate">{k.name}</div>
                                                <div className="text-[10px] text-secondary truncate font-mono flex items-center gap-1">
                                                    <span className="uppercase text-[9px] bg-gray-700 px-1 rounded">Org</span>
                                                    {k.path}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                
                                {/* Agent Specific */}
                                {(agent.knowledge || []).map(k => renderKnowledgeItem(k, true, agent.id))}

                                {(systemSettings.globalKnowledge.length === 0 && (!agent.knowledge || agent.knowledge.length === 0)) && (
                                    <div className="col-span-2 p-4 border border-dashed border-separator rounded-lg text-center">
                                        <p className="text-xs text-secondary">No specific knowledge sources configured.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                    <div className="p-5 flex-1 bg-card">
                        <div className="text-[11px] font-semibold text-label uppercase mb-3 tracking-wide">
                        Enabled MCP Tools
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {allTools.map(tool => {
                            const isEnabled = agent.allowedTools.includes(tool.name);
                            
                            return (
                            <div key={tool.name} className="flex items-center justify-between group p-2 rounded-lg hover:bg-card-hover transition-colors border border-transparent hover:border-separator">
                                <div className="flex items-center gap-3 overflow-hidden">
                                <div className={`w-8 h-8 rounded flex items-center justify-center transition-colors shrink-0 ${isEnabled ? 'bg-[#0A84FF]/10' : 'bg-input'}`}>
                                    <Cpu size={14} className={isEnabled ? 'text-[#0A84FF]' : 'text-secondary'} />
                                </div>
                                <div className="min-w-0">
                                    <div className={`text-sm font-medium transition-colors truncate ${isEnabled ? 'text-primary' : 'text-secondary'}`}>
                                        {tool.name}
                                    </div>
                                    <div className="text-[10px] text-label line-clamp-1">{tool.declaration.description}</div>
                                </div>
                                </div>
                                
                                <button 
                                onClick={() => toggleTool(agent.id, tool.name, agent.allowedTools)}
                                className="focus:outline-none pl-2"
                                >
                                {isEnabled ? (
                                    <ToggleRight className="w-9 h-9 text-[#30D158] transition-all" />
                                ) : (
                                    <ToggleLeft className="w-9 h-9 text-secondary group-hover:text-primary transition-all" />
                                )}
                                </button>
                            </div>
                            );
                        })}
                        </div>
                    </div>
                    
                    <div className="px-5 py-3 bg-input text-[10px] text-label border-t border-separator">
                        ID: {agent.id} • System v2.5
                    </div>
                </div>
            )}
            </div>
        );
        })}
    </div>
  );

  const renderSystemSettings = () => (
      <div className="space-y-8 animate-fadeIn">
          
           {/* Global System Instructions Section */}
           <section className="bg-card rounded-xl border border-separator overflow-hidden shadow-sm">
              <div className="p-4 border-b border-separator flex items-center gap-3 bg-gradient-to-r from-card to-input">
                  <div className="p-1.5 rounded-md bg-[#0A84FF] text-white">
                    <Command size={16} />
                  </div>
                  <div>
                      <h3 className="text-sm font-medium text-primary">Global Behavioral Directives</h3>
                      <p className="text-[10px] text-secondary">Instructions applied to every agent in the workforce.</p>
                  </div>
              </div>
              <div className="p-6">
                  <textarea 
                        value={systemSettings.globalSystemInstruction || ''}
                        onChange={(e) => onUpdateSystemSettings({ ...systemSettings, globalSystemInstruction: e.target.value })}
                        className="w-full bg-input border border-separator rounded-lg px-4 py-3 text-sm text-primary font-mono leading-relaxed focus:outline-none focus:border-[#0A84FF] transition-all min-h-[120px] resize-y placeholder-gray-600"
                        placeholder={`e.g. 
- Always be concise.
- Prioritize speed and simplicity over complexity.
- Respond in Markdown format only.`}
                    />
                    <div className="mt-3 flex items-center gap-2 text-[10px] text-secondary">
                        <span className="font-semibold text-[#0A84FF]">Note:</span> These instructions are prepended to each agent's specific system instruction.
                    </div>
              </div>
           </section>

          {/* Memory & Learning Section */}
          <section className="bg-card rounded-xl border border-separator overflow-hidden">
             <div className="p-4 border-b border-separator flex items-center gap-3">
                  <BrainCircuit size={18} className="text-pink-500" />
                  <div>
                      <h3 className="text-sm font-medium text-primary">Memory & Learning</h3>
                      <p className="text-[10px] text-secondary">Configure how agents retain and share experiences.</p>
                  </div>
             </div>
             <div className="p-6 space-y-6">
                {/* Long-term Memory Toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex gap-3">
                        <div className="p-2 bg-pink-500/10 rounded-lg h-fit">
                            <History size={16} className="text-pink-500" />
                        </div>
                        <div>
                            <div className="text-sm font-medium text-primary">Long-term Retention</div>
                            <div className="text-[11px] text-secondary max-w-xs">
                                Agents will remember past conversations and use them to inform future responses.
                            </div>
                        </div>
                    </div>
                    <button 
                        onClick={() => onUpdateSystemSettings({
                            ...systemSettings,
                            memory: { ...systemSettings.memory, enabled: !systemSettings.memory.enabled }
                        })}
                    >
                         {systemSettings.memory.enabled ? (
                            <ToggleRight className="w-9 h-9 text-[#30D158]" />
                         ) : (
                             <ToggleLeft className="w-9 h-9 text-secondary" />
                         )}
                    </button>
                </div>

                {/* Hive Mind Toggle */}
                <div className="flex items-center justify-between">
                    <div className="flex gap-3">
                        <div className="p-2 bg-purple-500/10 rounded-lg h-fit">
                            <Share2 size={16} className="text-purple-500" />
                        </div>
                        <div>
                            <div className="text-sm font-medium text-primary">Hive Mind (Vicarious Learning)</div>
                            <div className="text-[11px] text-secondary max-w-xs">
                                Allows agents to access the memories of OTHER agents. 
                                <span className="block text-purple-400 mt-0.5">Example: Nexus can recall what Comms emailed yesterday.</span>
                            </div>
                        </div>
                    </div>
                    <button 
                        onClick={() => onUpdateSystemSettings({
                            ...systemSettings,
                            memory: { ...systemSettings.memory, useHiveMind: !systemSettings.memory.useHiveMind }
                        })}
                        disabled={!systemSettings.memory.enabled}
                        className={!systemSettings.memory.enabled ? 'opacity-50' : ''}
                    >
                         {systemSettings.memory.useHiveMind ? (
                            <ToggleRight className="w-9 h-9 text-purple-500" />
                         ) : (
                             <ToggleLeft className="w-9 h-9 text-secondary" />
                         )}
                    </button>
                </div>
                
                <div className="pt-4 border-t border-separator flex justify-end">
                    <button 
                        onClick={handleClearMemory}
                        className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1"
                    >
                        <Trash2 size={12} /> Wipe Memory Database
                    </button>
                </div>
             </div>
          </section>

          {/* Global Knowledge Base Section */}
          <section className="bg-card rounded-xl border border-separator overflow-hidden">
              <div className="p-4 border-b border-separator flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Database size={18} className="text-primary" />
                    <div>
                        <h3 className="text-sm font-medium text-primary">Organization Knowledge</h3>
                        <p className="text-[10px] text-secondary">Data sources accessible to all agents in the workforce.</p>
                    </div>
                  </div>
                  <button 
                      onClick={() => openAddResourceModal('global')}
                      className="px-3 py-1.5 text-xs font-medium bg-[#1c1c1e] border border-[#38383a] hover:bg-[#2c2c2e] rounded-lg transition-colors flex items-center gap-2 text-primary"
                  >
                      <Plus size={12} /> Add Source
                  </button>
              </div>
              <div className="p-6">
                  {(!systemSettings.globalKnowledge || systemSettings.globalKnowledge.length === 0) ? (
                      <div className="text-center py-8 text-secondary text-xs border border-dashed border-separator rounded-lg">
                          No global knowledge sources configured.
                      </div>
                  ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {systemSettings.globalKnowledge.map(k => renderKnowledgeItem(k, true, 'global'))}
                      </div>
                  )}
              </div>
          </section>

          {/* Appearance Section */}
          <section className="bg-card rounded-xl border border-separator overflow-hidden">
              <div className="p-4 border-b border-separator flex items-center gap-3">
                  <Monitor size={18} className="text-primary" />
                  <h3 className="text-sm font-medium text-primary">Appearance</h3>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4">
                  {[
                      { id: 'light', label: 'Light', icon: Sun },
                      { id: 'dark', label: 'Dark', icon: Moon },
                      { id: 'system', label: 'System', icon: Monitor }
                  ].map((theme) => (
                      <button
                        key={theme.id}
                        onClick={() => onUpdateSystemSettings({ ...systemSettings, theme: theme.id as Theme })}
                        className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border transition-all duration-200
                            ${systemSettings.theme === theme.id 
                                ? 'bg-[#0A84FF]/10 border-[#0A84FF] text-[#0A84FF]' 
                                : 'bg-input border-transparent text-secondary hover:bg-card-hover hover:text-primary'
                            }`}
                      >
                          <theme.icon size={24} />
                          <span className="text-xs font-medium">{theme.label}</span>
                      </button>
                  ))}
              </div>
          </section>

          {/* MCP Connectivity Section */}
          <section className="bg-card rounded-xl border border-separator overflow-hidden">
              <div className="p-4 border-b border-separator flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Settings size={18} className="text-primary" />
                    <div>
                        <h3 className="text-sm font-medium text-primary">MCP Connectivity</h3>
                        <p className="text-[10px] text-secondary">Configure API keys for Model Context Protocol tools.</p>
                    </div>
                  </div>
                  <div className="px-2 py-1 rounded bg-blue-500/10 text-[#0A84FF] text-[10px] font-bold border border-blue-500/20">
                      Google ADK
                  </div>
              </div>
              <div className="p-6 space-y-6">
                  {['Perplexity', 'HubSpot', 'Slack', 'Notion', 'Jira'].map((service) => {
                      const key = service.toLowerCase();
                      const value = systemSettings.mcpKeys[key] || '';
                      
                      return (
                        <div key={key} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                            <div>
                                <div className="text-sm font-medium text-primary">{service} Integration</div>
                                <div className="text-[11px] text-secondary">Required for {service} tool access.</div>
                            </div>
                            <div className="md:col-span-2 relative">
                                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-secondary">
                                    <Key size={14} />
                                </div>
                                <input 
                                    type="password"
                                    value={value}
                                    onChange={(e) => handleSystemKeyChange(key, e.target.value)}
                                    placeholder={`Enter ${service} API Key`}
                                    className="w-full bg-input border border-separator rounded-lg pl-9 pr-3 py-2.5 text-sm text-primary placeholder-gray-500 focus:outline-none focus:border-[#0A84FF] transition-colors"
                                />
                            </div>
                        </div>
                      );
                  })}
              </div>
              <div className="px-6 py-3 bg-blue-500/5 border-t border-separator">
                  <p className="text-[11px] text-secondary">
                      Keys are stored locally in your session securely. They are passed to the specific MCP tool execution context at runtime.
                  </p>
              </div>
          </section>
      </div>
  );

  return (
    <div className="h-full p-8 overflow-y-auto bg-content relative transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-primary mb-1">Configuration</h2>
            <p className="text-label text-sm">Manage your agent fleet and system connectivity.</p>
          </div>
          {activeTab === 'agents' && (
            <button 
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#0A84FF] hover:bg-[#0071e3] text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-500/10"
            >
                <Plus size={16} />
                <span>Create Agent</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-card border border-separator rounded-lg mb-6 w-fit">
            <button 
                onClick={() => setActiveTab('agents')}
                className={`px-6 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'agents' ? 'bg-content text-primary shadow-sm border border-separator' : 'text-secondary hover:text-primary'}`}
            >
                Agents
            </button>
            <button 
                onClick={() => setActiveTab('system')}
                className={`px-6 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'system' ? 'bg-content text-primary shadow-sm border border-separator' : 'text-secondary hover:text-primary'}`}
            >
                System
            </button>
        </div>

        {/* Content */}
        {activeTab === 'agents' ? renderAgentsList() : renderSystemSettings()}
        
      </div>

      {/* Create Agent Modal */}
      {isCreating && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
              <div className="bg-card w-full max-w-lg rounded-xl border border-separator shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
                  {/* Modal Header */}
                  <div className="flex items-center justify-between p-5 border-b border-separator">
                      <h3 className="text-lg font-semibold text-primary">Create New Agent</h3>
                      <button onClick={() => setIsCreating(false)} className="text-secondary hover:text-primary transition-colors">
                          <X size={20} />
                      </button>
                  </div>
                  
                  {/* Modal Body */}
                  <div className="p-6 overflow-y-auto space-y-6">
                      
                      {/* Identity Section */}
                      <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                              <label className="text-xs font-semibold text-secondary uppercase">Name</label>
                              <input 
                                  autoFocus
                                  className="w-full bg-input border border-separator rounded-lg px-3 py-2.5 text-primary text-sm focus:border-[#0A84FF] focus:outline-none transition-colors placeholder-[#505055]"
                                  placeholder="e.g. Analyst"
                                  value={newName}
                                  onChange={e => setNewName(e.target.value)}
                              />
                          </div>
                          <div className="space-y-2">
                              <label className="text-xs font-semibold text-secondary uppercase">Role</label>
                              <input 
                                  className="w-full bg-input border border-separator rounded-lg px-3 py-2.5 text-primary text-sm focus:border-[#0A84FF] focus:outline-none transition-colors placeholder-[#505055]"
                                  placeholder="e.g. Data Processing"
                                  value={newRole}
                                  onChange={e => setNewRole(e.target.value)}
                              />
                          </div>
                      </div>

                      {/* Instructions Section */}
                      <div className="space-y-2">
                          <label className="text-xs font-semibold text-secondary uppercase">System Instructions</label>
                          <textarea 
                              className="w-full bg-input border border-separator rounded-lg px-3 py-3 text-primary text-sm focus:border-[#0A84FF] focus:outline-none transition-colors h-32 resize-none placeholder-[#505055]"
                              placeholder="Define how this agent should behave, what tasks it handles, and its personality..."
                              value={newInstruction}
                              onChange={e => setNewInstruction(e.target.value)}
                          />
                      </div>

                      {/* Appearance Section */}
                      <div>
                          <label className="text-xs font-semibold text-secondary uppercase block mb-3">Appearance</label>
                          
                          {/* Colors */}
                          <div className="flex flex-wrap gap-3 mb-4">
                              {COLORS.map(c => (
                                  <button
                                      key={c.value}
                                      onClick={() => setNewColor(c)}
                                      className={`w-8 h-8 rounded-full ${c.bg} transition-transform hover:scale-110 ${newColor.value === c.value ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1c1c1e]' : 'opacity-60 hover:opacity-100'}`}
                                      title={c.label}
                                  />
                              ))}
                          </div>

                          {/* Icons */}
                          <div className="grid grid-cols-4 gap-2">
                              {ICONS.map(item => (
                                  <button
                                      key={item.value}
                                      onClick={() => setNewIcon(item)}
                                      className={`flex items-center justify-center gap-2 p-2 rounded-lg border transition-all
                                          ${newIcon.value === item.value 
                                              ? 'bg-[#0A84FF]/10 border-[#0A84FF] text-[#0A84FF]' 
                                              : 'bg-input border-transparent text-secondary hover:bg-card-hover hover:text-primary'
                                          }`}
                                  >
                                      <item.icon size={18} />
                                      <span className="text-xs font-medium">{item.label}</span>
                                  </button>
                              ))}
                          </div>
                      </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="p-5 border-t border-separator bg-card flex justify-end gap-3">
                      <button 
                          onClick={() => setIsCreating(false)}
                          className="px-4 py-2 text-sm font-medium text-primary hover:bg-input rounded-lg transition-colors"
                      >
                          Cancel
                      </button>
                      <button 
                          onClick={handleCreate}
                          disabled={!newName || !newRole}
                          className={`px-6 py-2 text-sm font-medium text-white rounded-lg transition-colors shadow-lg
                              ${!newName || !newRole 
                                  ? 'bg-input text-secondary cursor-not-allowed' 
                                  : 'bg-[#0A84FF] hover:bg-[#0071e3]'
                              }`}
                      >
                          Create Agent
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Add Resource Modal */}
      {isAddingResource && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
              <div className="bg-card w-full max-w-md rounded-xl border border-separator shadow-2xl flex flex-col">
                   <div className="flex items-center justify-between p-5 border-b border-separator">
                      <h3 className="text-lg font-semibold text-primary">Add Data Source</h3>
                      <button onClick={() => setIsAddingResource(false)} className="text-secondary hover:text-primary transition-colors">
                          <X size={20} />
                      </button>
                  </div>
                  <div className="p-6 space-y-4">
                      <div className="space-y-2">
                          <label className="text-xs font-semibold text-secondary uppercase">Source Name</label>
                          <input 
                              autoFocus
                              className="w-full bg-input border border-separator rounded-lg px-3 py-2.5 text-primary text-sm focus:border-[#0A84FF] focus:outline-none transition-colors"
                              placeholder="e.g. Engineering Roadmap"
                              value={resName}
                              onChange={e => setResName(e.target.value)}
                          />
                      </div>
                      <div className="space-y-2">
                          <label className="text-xs font-semibold text-secondary uppercase">Source Type</label>
                          <select 
                              className="w-full bg-input border border-separator rounded-lg px-3 py-2.5 text-primary text-sm focus:border-[#0A84FF] focus:outline-none transition-colors"
                              value={resType}
                              onChange={e => setResType(e.target.value as any)}
                          >
                              <option value="drive_folder">Google Drive Folder</option>
                              <option value="drive_file">Google Drive File</option>
                              <option value="s3_bucket">S3 Storage Bucket</option>
                              <option value="notion_page">Notion Page</option>
                          </select>
                      </div>
                      <div className="space-y-2">
                          <label className="text-xs font-semibold text-secondary uppercase">Resource ID / Path</label>
                          <input 
                              className="w-full bg-input border border-separator rounded-lg px-3 py-2.5 text-primary text-sm focus:border-[#0A84FF] focus:outline-none transition-colors font-mono"
                              placeholder="e.g. 1k3j4... or s3://my-bucket"
                              value={resPath}
                              onChange={e => setResPath(e.target.value)}
                          />
                      </div>
                      <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20 text-xs text-blue-400">
                          This resource will be accessible to 
                          {resourceTarget === 'global' ? ' ALL agents in the organization.' : ' this agent only.'}
                      </div>
                  </div>
                  <div className="p-5 border-t border-separator bg-card flex justify-end gap-3">
                      <button 
                          onClick={() => setIsAddingResource(false)}
                          className="px-4 py-2 text-sm font-medium text-primary hover:bg-input rounded-lg transition-colors"
                      >
                          Cancel
                      </button>
                      <button 
                          onClick={handleAddResource}
                          disabled={!resName || !resPath}
                          className={`px-6 py-2 text-sm font-medium text-white rounded-lg transition-colors shadow-lg
                              ${!resName || !resPath
                                  ? 'bg-input text-secondary cursor-not-allowed' 
                                  : 'bg-[#0A84FF] hover:bg-[#0071e3]'
                              }`}
                      >
                          Connect
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
