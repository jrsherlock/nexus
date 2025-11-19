
import React from 'react';
import { Agent, AgentId, ViewMode } from '../types';
import { Bot, Mail, Palette, CalendarClock, Workflow, Settings2 } from 'lucide-react';

interface SidebarProps {
  agents: Record<AgentId, Agent>;
  activeAgentId: AgentId;
  onSelectAgent: (id: AgentId) => void;
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

const IconMap: Record<string, React.ElementType> = {
  'Bot': Bot,
  'Mail': Mail,
  'Palette': Palette,
  'CalendarClock': CalendarClock,
};

export const Sidebar: React.FC<SidebarProps> = ({ agents, activeAgentId, onSelectAgent, currentView, onViewChange }) => {
  return (
    <div className="w-[260px] h-full flex flex-col bg-sidebar border-r border-separator z-20 relative">
      {/* Header */}
      <div className="p-4 h-14 flex items-center">
          <div className="flex items-center gap-2 px-2">
              <div className="w-5 h-5 bg-[#0A84FF] rounded flex items-center justify-center">
                 <Bot className="text-white w-3 h-3" />
              </div>
              <span className="text-sm font-semibold text-white tracking-tight">Nexus AI</span>
          </div>
      </div>

      {/* Navigation - Agents */}
      <div className="px-2 mt-2">
        <div className="text-[11px] font-medium text-label px-3 mb-1">Assistants</div>
        <nav className="space-y-0.5">
          {Object.values(agents).map((agent: Agent) => {
            const Icon = IconMap[agent.icon] || Bot;
            const isActive = currentView === 'chat' && activeAgentId === agent.id;
            
            return (
              <button
                key={agent.id}
                onClick={() => {
                    onViewChange('chat');
                    onSelectAgent(agent.id);
                }}
                className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg transition-colors duration-150
                  ${isActive 
                    ? 'bg-[#2c2c2e] text-white' 
                    : 'text-[#98989d] hover:text-white hover:bg-[#2c2c2e]/50'
                  }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#0A84FF]' : 'text-[#98989d]'}`} />
                <span className="text-sm">{agent.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Navigation - Tools */}
      <div className="px-2 mt-6">
        <div className="text-[11px] font-medium text-label px-3 mb-1">System</div>
        <nav className="space-y-0.5">
            <button
                onClick={() => onViewChange('automation')}
                className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg transition-colors duration-150
                  ${currentView === 'automation'
                    ? 'bg-[#2c2c2e] text-white' 
                    : 'text-[#98989d] hover:text-white hover:bg-[#2c2c2e]/50'
                  }`}
            >
                <Workflow className={`w-4 h-4 ${currentView === 'automation' ? 'text-[#0A84FF]' : 'text-[#98989d]'}`} />
                <span className="text-sm">Automations</span>
            </button>
            
            <button
                onClick={() => onViewChange('settings')}
                className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg transition-colors duration-150
                  ${currentView === 'settings'
                    ? 'bg-[#2c2c2e] text-white' 
                    : 'text-[#98989d] hover:text-white hover:bg-[#2c2c2e]/50'
                  }`}
            >
                <Settings2 className={`w-4 h-4 ${currentView === 'settings' ? 'text-[#0A84FF]' : 'text-[#98989d]'}`} />
                <span className="text-sm">Agent Configuration</span>
            </button>
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-separator">
        <div className="flex items-center gap-3 px-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#30d158]"></div>
          <div className="flex flex-col">
             <span className="text-xs font-medium text-white">Online</span>
             <span className="text-[10px] text-label">v2.5 Flash</span>
          </div>
        </div>
      </div>
    </div>
  );
};
