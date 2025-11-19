
import { FunctionDeclaration } from "@google/genai";

export const AgentId = {
  NEXUS: 'nexus',
  COMMS: 'comms',
  CREATIVE: 'creative',
  OPS: 'ops',
} as const;

export type AgentId = typeof AgentId[keyof typeof AgentId] | string;

export interface KnowledgeResource {
  id: string;
  name: string;
  type: 'drive_folder' | 'drive_file' | 's3_bucket' | 'notion_page';
  path: string;
}

// --- MEMORY TYPES ---
export interface MemoryEntry {
  id: string;
  agentId: string;
  userPrompt: string;
  modelResponse: string;
  timestamp: number;
  tags: string[];
}

export interface MemorySettings {
  enabled: boolean;
  useHiveMind: boolean; // If true, agents search ALL agents' memories
  contextWindowSize: number; // How many past memories to retrieve
}

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  description: string;
  icon: string;
  systemInstruction: string;
  color: string;
  allowedTools: string[]; // List of tool names this agent can use
  knowledge: KnowledgeResource[]; // Specific knowledge for this agent
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system' | 'function'; // Added function role
  content: string;
  timestamp: number;
  imageUri?: string; 
  isError?: boolean;
  toolCalls?: ToolCallInfo[]; // For UI visualization
}

export interface ToolCallInfo {
  name: string;
  args: any;
  result?: any;
}

export interface ChatState {
  [key: string]: Message[];
}

export interface QuickAction {
  label: string;
  prompt: string;
  icon: any;
}

export type ViewMode = 'chat' | 'automation' | 'settings';

export type Theme = 'light' | 'dark' | 'system';

export interface SystemSettings {
  theme: Theme;
  mcpKeys: {
    perplexity: string;
    hubspot: string;
    slack: string;
    notion: string;
    jira: string;
    [key: string]: string;
  };
  globalKnowledge: KnowledgeResource[]; // Shared knowledge for all agents
  memory: MemorySettings;
  globalSystemInstruction: string; // New: Master instructions for all agents
}

// --- MCP & ADK Tool Types ---

export interface ToolExecutionContext {
  runAgent?: (agentId: string, task: string) => Promise<string>;
  [key: string]: any;
}

export interface ToolDefinition {
  name: string;
  estimatedCost: number; // Cost in USD per execution
  declaration: FunctionDeclaration;
  execute: (args: any, context?: ToolExecutionContext) => Promise<any>;
}

// --- AUTOMATION PLAYBOOK TYPES ---

export type NodeType = 'trigger' | 'agent' | 'tool' | 'condition';

export interface WorkflowNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: {
    label: string;
    agentId?: AgentId;
    toolName?: string;
    config?: any; // Prompt, schedule, tool args, etc.
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
}

export interface Playbook {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  lastRun?: number;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}
