
import React, { useState } from 'react';
import { Agent, AgentId, Playbook, WorkflowNode } from '../types';
import { AutomationBuilder } from './AutomationBuilder';
import { Plus, Play, Clock, Workflow, DollarSign } from 'lucide-react';
import { TOOL_REGISTRY } from '../toolRegistry';

interface AutomationPanelProps {
  agents: Record<AgentId, Agent>;
  onRunTaskNow: (id: string) => void;
}

const MOCK_PLAYBOOKS: Playbook[] = [
  {
      id: 'pb-1',
      name: 'Morning Executive Briefing',
      description: 'Aggregates emails, calendar, and industry news into a daily summary.',
      isActive: true,
      lastRun: Date.now() - 3600000,
      nodes: [
        { id: 'trigger-1', type: 'trigger', position: { x: 50, y: 250 }, data: { label: 'Daily 8:00 AM', config: { cron: '0 8 * * *' } } },
        { id: 'agent-1', type: 'agent', position: { x: 350, y: 100 }, data: { label: 'Scan Inbox', agentId: AgentId.COMMS, config: { prompt: 'Identify high priority emails from VIPs.' } } },
        { id: 'agent-2', type: 'agent', position: { x: 350, y: 250 }, data: { label: 'Get Schedule', agentId: AgentId.OPS, config: { prompt: 'List all meetings and conflicts for today.' } } },
        { id: 'tool-1', type: 'tool', position: { x: 350, y: 400 }, data: { label: 'Tech News', toolName: 'googleSearch', config: { query: 'Latest AI technology news headlines' } } },
        { id: 'agent-3', type: 'agent', position: { x: 700, y: 250 }, data: { label: 'Compile Briefing', agentId: AgentId.NEXUS, config: { prompt: 'Synthesize all inputs into a concise markdown morning briefing.' } } }
      ],
      edges: [
        { id: 'e1', source: 'trigger-1', target: 'agent-1' },
        { id: 'e2', source: 'trigger-1', target: 'agent-2' },
        { id: 'e3', source: 'trigger-1', target: 'tool-1' },
        { id: 'e4', source: 'agent-1', target: 'agent-3' },
        { id: 'e5', source: 'agent-2', target: 'agent-3' },
        { id: 'e6', source: 'tool-1', target: 'agent-3' }
      ]
  },
  {
      id: 'pb-2',
      name: 'Inbound Lead Enrichment',
      description: 'Monitors HubSpot for new leads, researches them via Perplexity, and drafts outreach.',
      isActive: true,
      nodes: [
        { id: 'trigger-2', type: 'trigger', position: { x: 50, y: 200 }, data: { label: 'Hourly Sync', config: { cron: '0 * * * *' } } },
        { id: 'tool-2', type: 'tool', position: { x: 350, y: 200 }, data: { label: 'Fetch New Leads', toolName: 'hubspotCRM', config: { query: 'New leads last hour' } } },
        { id: 'tool-3', type: 'tool', position: { x: 650, y: 200 }, data: { label: 'Deep Research', toolName: 'perplexityDeepSearch', config: { query: 'Company background and recent news' } } },
        { id: 'agent-4', type: 'agent', position: { x: 950, y: 200 }, data: { label: 'Draft Outreach', agentId: AgentId.COMMS, config: { prompt: 'Draft a personalized intro email referencing the research.' } } }
      ],
      edges: [
        { id: 'e-l1', source: 'trigger-2', target: 'tool-2' },
        { id: 'e-l2', source: 'tool-2', target: 'tool-3' },
        { id: 'e-l3', source: 'tool-3', target: 'agent-4' }
      ]
  },
  {
      id: 'pb-3',
      name: 'Competitor Watch & Response',
      description: 'Detects competitor moves, analyzes strategy, and proposes counter-campaigns.',
      isActive: true,
      lastRun: Date.now() - 86400000 * 2,
      nodes: [
        { id: 'trigger-3', type: 'trigger', position: { x: 50, y: 300 }, data: { label: 'Weekly Check', config: { cron: '0 9 * * 1' } } },
        { id: 'tool-3a', type: 'tool', position: { x: 300, y: 200 }, data: { label: 'Latest News', toolName: 'googleSearch', config: { query: 'Competitor X product launches 2024' } } },
        { id: 'tool-3b', type: 'tool', position: { x: 300, y: 400 }, data: { label: 'Market Shift', toolName: 'perplexityDeepSearch', config: { query: 'Analyze shift in pricing strategy for Competitor X' } } },
        { id: 'agent-3a', type: 'agent', position: { x: 600, y: 300 }, data: { label: 'Strat Analysis', agentId: AgentId.NEXUS, config: { prompt: 'Synthesize news and strategy into a threat report.' } } },
        { id: 'agent-3b', type: 'agent', position: { x: 900, y: 200 }, data: { label: 'Counter Ideas', agentId: AgentId.CREATIVE, config: { prompt: 'Propose 3 aggressive marketing campaigns to counter the threat.' } } },
        { id: 'agent-3c', type: 'agent', position: { x: 900, y: 400 }, data: { label: 'Internal Memo', agentId: AgentId.COMMS, config: { prompt: 'Draft a memo to the VP of Product summarizing the threat and our proposed response.' } } }
      ],
      edges: [
        { id: 'e-3-1', source: 'trigger-3', target: 'tool-3a' },
        { id: 'e-3-2', source: 'trigger-3', target: 'tool-3b' },
        { id: 'e-3-3', source: 'tool-3a', target: 'agent-3a' },
        { id: 'e-3-4', source: 'tool-3b', target: 'agent-3a' },
        { id: 'e-3-5', source: 'agent-3a', target: 'agent-3b' },
        { id: 'e-3-6', source: 'agent-3a', target: 'agent-3c' }
      ]
  },
  {
      id: 'pb-4',
      name: 'New Client Onboarding Protocol',
      description: 'Automates project setup in Jira, team alerts, and kickoff scheduling when a deal closes.',
      isActive: false,
      nodes: [
        { id: 'trigger-4', type: 'trigger', position: { x: 50, y: 250 }, data: { label: 'Deal Won', config: { event: 'hubspot.deal_won' } } },
        { id: 'tool-4a', type: 'tool', position: { x: 300, y: 250 }, data: { label: 'Get Deal Info', toolName: 'hubspotCRM', config: { query: 'Get details for deal ID' } } },
        { id: 'tool-4b', type: 'tool', position: { x: 600, y: 100 }, data: { label: 'Setup Jira', toolName: 'createJiraTicket', config: { summary: 'Client Onboarding Project' } } },
        { id: 'tool-4c', type: 'tool', position: { x: 600, y: 250 }, data: { label: 'Notify Team', toolName: 'sendTeamsMessage', config: { channelName: '#wins', message: 'New client signed!' } } },
        { id: 'agent-4a', type: 'agent', position: { x: 600, y: 400 }, data: { label: 'Find Slot', agentId: AgentId.OPS, config: { prompt: 'Find the next available 60min slot for Kickoff next week.' } } },
        { id: 'tool-4d', type: 'tool', position: { x: 900, y: 400 }, data: { label: 'Book Kickoff', toolName: 'scheduleMeeting', config: { title: 'Project Kickoff' } } }
      ],
      edges: [
        { id: 'e-4-1', source: 'trigger-4', target: 'tool-4a' },
        { id: 'e-4-2', source: 'tool-4a', target: 'tool-4b' },
        { id: 'e-4-3', source: 'tool-4a', target: 'tool-4c' },
        { id: 'e-4-4', source: 'tool-4a', target: 'agent-4a' },
        { id: 'e-4-5', source: 'agent-4a', target: 'tool-4d' }
      ]
  }
];

// Cost Constants
const BASE_AGENT_COST = 0.002; // Base cost for LLM inference per node

export const calculatePlaybookCost = (nodes: WorkflowNode[]) => {
  let total = 0;
  nodes.forEach(node => {
    if (node.type === 'agent') {
      total += BASE_AGENT_COST;
    } else if (node.type === 'tool') {
      const tool = TOOL_REGISTRY[node.data.toolName || ''];
      if (tool) {
        total += tool.estimatedCost;
      }
    }
  });
  return total;
};

export const AutomationPanel: React.FC<AutomationPanelProps> = ({ agents, onRunTaskNow }) => {
  const [view, setView] = useState<'list' | 'builder'>('list');
  const [playbooks, setPlaybooks] = useState<Playbook[]>(MOCK_PLAYBOOKS);
  const [editingPlaybook, setEditingPlaybook] = useState<Playbook | undefined>(undefined);

  const handleCreateNew = () => {
      setEditingPlaybook(undefined);
      setView('builder');
  };

  const handleEdit = (pb: Playbook) => {
      setEditingPlaybook(pb);
      setView('builder');
  };

  const handleSavePlaybook = (pb: Playbook) => {
      if (editingPlaybook) {
          setPlaybooks(playbooks.map(p => p.id === pb.id ? pb : p));
      } else {
          setPlaybooks([...playbooks, pb]);
      }
      setView('list');
  };

  if (view === 'builder') {
      return (
          <AutomationBuilder 
            agents={agents}
            initialPlaybook={editingPlaybook}
            onSave={handleSavePlaybook}
            onBack={() => setView('list')}
          />
      );
  }

  return (
    <div className="h-full p-8 overflow-y-auto bg-black">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-2xl font-semibold text-white mb-1">Automation Playbooks</h2>
            <p className="text-[#86868b] text-sm">Orchestrate agents and tools visually.</p>
          </div>
          <button 
            onClick={handleCreateNew}
            className="flex items-center gap-2 px-4 py-2 bg-[#1c1c1e] text-white border border-[#38383a] rounded-lg text-sm font-medium hover:bg-[#2c2c2e] transition-colors shadow-sm"
          >
            <Plus size={16} />
            <span>New Playbook</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {playbooks.map(pb => {
                const cost = calculatePlaybookCost(pb.nodes);
                
                return (
                <div 
                    key={pb.id}
                    onClick={() => handleEdit(pb)}
                    className="group relative bg-[#1c1c1e] border border-[#38383a] rounded-xl p-5 hover:border-[#0A84FF]/50 transition-all cursor-pointer hover:shadow-lg hover:shadow-[#0A84FF]/5"
                >
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 rounded-lg bg-[#2c2c2e] flex items-center justify-center text-[#0A84FF] group-hover:scale-105 transition-transform">
                            <Workflow size={20} />
                        </div>
                        <div className={`w-2 h-2 rounded-full ${pb.isActive ? 'bg-[#30D158]' : 'bg-[#86868b]'} ring-4 ring-[#1c1c1e]`} />
                    </div>
                    
                    <h3 className="text-white font-medium mb-1.5 pr-4">{pb.name}</h3>
                    <p className="text-[#86868b] text-xs leading-relaxed line-clamp-2 mb-6 h-8">
                        {pb.description}
                    </p>

                    <div className="flex items-center justify-between border-t border-[#2c2c2e] pt-4">
                         <div className="flex flex-col">
                            <div className="flex items-center gap-1.5 text-[10px] text-[#86868b] font-mono mb-0.5">
                                <DollarSign size={10} className="text-[#0A84FF]" />
                                <span className="text-white font-semibold">${cost.toFixed(3)}</span>
                                <span>/ run</span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-[#86868b]">
                                <Clock size={10} />
                                {pb.lastRun ? `Ran ${new Date(pb.lastRun).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : 'Never ran'}
                            </div>
                         </div>
                         <button 
                            onClick={(e) => { e.stopPropagation(); onRunTaskNow(pb.id); }}
                            className="text-[#86868b] hover:text-white transition-colors p-1"
                         >
                            <Play size={14} />
                         </button>
                    </div>
                </div>
            )})}

            {/* Add New Placeholder Card */}
            <button 
                onClick={handleCreateNew}
                className="border border-dashed border-[#38383a] rounded-xl p-5 flex flex-col items-center justify-center gap-3 hover:bg-[#1c1c1e]/50 transition-colors text-[#86868b] hover:text-[#0A84FF]"
            >
                <div className="w-10 h-10 rounded-full bg-[#1c1c1e] flex items-center justify-center">
                    <Plus size={20} />
                </div>
                <span className="text-sm font-medium">Create Playbook</span>
            </button>
        </div>
      </div>
    </div>
  );
};
