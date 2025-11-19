
import { ToolDefinition } from './types';
import { Type } from "@google/genai";

// ============================================================================
// MCP & ADK TOOL REGISTRY
// Implements the core Agent Development Kit patterns for tool use and delegation.
// ============================================================================

// --- Mock Data ---
const MOCK_CALENDAR = [
  { id: 1, title: "Team Sync", time: "10:00 AM", date: new Date().toISOString().split('T')[0] },
  { id: 2, title: "Client Review", time: "2:00 PM", date: new Date().toISOString().split('T')[0] },
];

// --- ADK Orchestration Tools ---

const delegateTaskTool: ToolDefinition = {
  name: 'delegateTask',
  estimatedCost: 0.005, // Cost of invoking a sub-agent
  declaration: {
    name: 'delegateTask',
    description: 'Delegates a specific sub-task to a specialist agent (Worker). Use this to hand off work to Comms, Creative, or Ops.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetAgentId: { 
          type: Type.STRING, 
          description: 'The ID of the agent to delegate to (comms, creative, ops).',
          enum: ['comms', 'creative', 'ops']
        },
        task: { 
          type: Type.STRING, 
          description: 'Detailed instructions for the agent. Be specific about what they need to do or find.' 
        },
      },
      required: ['targetAgentId', 'task'],
    },
  },
  execute: async ({ targetAgentId, task }, context) => {
    console.log(`[ADK: Orchestrator] Delegating to ${targetAgentId}: ${task}`);
    
    if (!context || !context.runAgent) {
      throw new Error("Orchestration context not found. Cannot delegate.");
    }

    // This invokes the ADK worker process recursively
    const result = await context.runAgent(targetAgentId, task);
    
    return {
      status: 'completed',
      agent: targetAgentId,
      output: result
    };
  },
};

// --- Standard MCP Tools ---

const sendEmailTool: ToolDefinition = {
  name: 'sendEmail',
  estimatedCost: 0.001,
  declaration: {
    name: 'sendEmail',
    description: 'Sends an email to a recipient.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        recipient: { type: Type.STRING, description: 'The email address of the recipient.' },
        subject: { type: Type.STRING, description: 'The subject line of the email.' },
        body: { type: Type.STRING, description: 'The plain text body of the email.' },
      },
      required: ['recipient', 'subject', 'body'],
    },
  },
  execute: async ({ recipient, subject, body }) => {
    console.log(`[TOOL: sendEmail] To: ${recipient}, Subject: ${subject}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { status: 'success', message: `Email sent to ${recipient}` };
  },
};

const searchSlackTool: ToolDefinition = {
  name: 'searchSlack',
  estimatedCost: 0.002,
  declaration: {
    name: 'searchSlack',
    description: 'Searches internal Slack history for messages.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Keywords to search for.' },
      },
      required: ['query'],
    },
  },
  execute: async ({ query }) => {
    console.log(`[TOOL: searchSlack] Query: ${query}`);
    await new Promise(resolve => setTimeout(resolve, 800));
    return { 
      results: [
        { user: "Sarah", message: "The project deadline is next Friday.", channel: "#general" },
        { user: "Mike", message: "I uploaded the assets to Drive.", channel: "#design" }
      ] 
    };
  },
};

const getCalendarTool: ToolDefinition = {
  name: 'getCalendarEvents',
  estimatedCost: 0.000, // Internal lookup
  declaration: {
    name: 'getCalendarEvents',
    description: 'Retrieves calendar events for a specific date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        date: { type: Type.STRING, description: 'Date in YYYY-MM-DD format. Defaults to today if not provided.' },
      },
    },
  },
  execute: async ({ date }) => {
    console.log(`[TOOL: getCalendarEvents] Date: ${date}`);
    return { events: MOCK_CALENDAR };
  },
};

const scheduleMeetingTool: ToolDefinition = {
  name: 'scheduleMeeting',
  estimatedCost: 0.001,
  declaration: {
    name: 'scheduleMeeting',
    description: 'Schedules a new meeting.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        time: { type: Type.STRING, description: 'HH:MM format' },
        participants: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ['title', 'time'],
    },
  },
  execute: async ({ title, time, participants }) => {
    console.log(`[TOOL: scheduleMeeting] ${title} at ${time}`);
    return { status: 'confirmed', id: Math.floor(Math.random() * 1000) };
  },
};

const googleSearchTool: ToolDefinition = {
  name: 'googleSearch',
  estimatedCost: 0.01,
  declaration: {
    name: 'googleSearch',
    description: 'Uses Google Search to find information.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  execute: async () => { return {}; } 
};

const hubspotTool: ToolDefinition = {
  name: 'hubspotCRM',
  estimatedCost: 0.005,
  declaration: {
    name: 'hubspotCRM',
    description: 'Search HubSpot CRM for contact details and deal status.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Name, email or company to search for.' },
      },
      required: ['query'],
    },
  },
  execute: async ({ query }) => {
    console.log(`[TOOL: hubspotCRM] Searching for: ${query}`);
    await new Promise(resolve => setTimeout(resolve, 1200));
    return {
      results: [
        { id: "987", name: "Acme Corp", contact: "Alice Smith", status: "Negotiation", value: "$50k" },
        { id: "124", name: "Globex", contact: "Hank Scorpio", status: "Closed Won", value: "$120k" }
      ]
    };
  },
};

const notionTool: ToolDefinition = {
  name: 'searchNotion',
  estimatedCost: 0.003,
  declaration: {
    name: 'searchNotion',
    description: 'Search Notion workspace for documents, wikis, and notes.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        keywords: { type: Type.STRING, description: 'Search terms.' },
      },
      required: ['keywords'],
    },
  },
  execute: async ({ keywords }) => {
    console.log(`[TOOL: searchNotion] Searching: ${keywords}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return {
      pages: [
        { title: "Q3 Marketing Strategy", url: "notion.so/q3-strat", lastEdited: "Yesterday" },
        { title: "Brand Guidelines V2", url: "notion.so/brand-v2", lastEdited: "Last week" },
        { title: "Meeting Notes - Weekly Sync", url: "notion.so/sync-notes", lastEdited: "Today" }
      ]
    };
  },
};

const jiraTool: ToolDefinition = {
  name: 'createJiraTicket',
  estimatedCost: 0.002,
  declaration: {
    name: 'createJiraTicket',
    description: 'Creates a new issue in JIRA.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectKey: { type: Type.STRING, description: 'Project Key (e.g. PROJ, ENG).' },
        summary: { type: Type.STRING, description: 'Title of the ticket.' },
        issueType: { type: Type.STRING, description: 'Bug, Task, or Story.' },
        priority: { type: Type.STRING, description: 'High, Medium, Low.' },
      },
      required: ['projectKey', 'summary'],
    },
  },
  execute: async ({ projectKey, summary, issueType, priority }) => {
    console.log(`[TOOL: createJiraTicket] ${projectKey}: ${summary}`);
    await new Promise(resolve => setTimeout(resolve, 800));
    return { 
      ticketKey: `${projectKey}-${Math.floor(Math.random() * 1000)}`, 
      status: "Open",
      link: `https://jira.atlassian.net/browse/${projectKey}-123` 
    };
  },
};

const msTeamsTool: ToolDefinition = {
  name: 'sendTeamsMessage',
  estimatedCost: 0.001,
  declaration: {
    name: 'sendTeamsMessage',
    description: 'Sends a message to a Microsoft Teams channel.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        channelName: { type: Type.STRING, description: 'Target channel name.' },
        message: { type: Type.STRING, description: 'Message content.' },
      },
      required: ['channelName', 'message'],
    },
  },
  execute: async ({ channelName, message }) => {
    console.log(`[TOOL: sendTeamsMessage] To ${channelName}: ${message}`);
    return { success: true, timestamp: new Date().toISOString() };
  },
};

const perplexityTool: ToolDefinition = {
  name: 'perplexityDeepSearch',
  estimatedCost: 0.05, // High cost for deep reasoning
  declaration: {
    name: 'perplexityDeepSearch',
    description: 'Performs a deep reasoning search on the web for complex topics using Perplexity.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Complex query requiring reasoning.' },
      },
      required: ['query'],
    },
  },
  execute: async ({ query }) => {
    console.log(`[TOOL: perplexityDeepSearch] ${query}`);
    await new Promise(resolve => setTimeout(resolve, 2500));
    return {
      summary: "Based on recent analysis, the market trend suggests a shift towards...",
      citations: ["techcrunch.com", "bloomberg.com", "arxiv.org"],
      confidence: "High"
    };
  },
};

// --- Registry Map ---
export const TOOL_REGISTRY: Record<string, ToolDefinition> = {
  'delegateTask': delegateTaskTool,
  'sendEmail': sendEmailTool,
  'searchSlack': searchSlackTool,
  'getCalendarEvents': getCalendarTool,
  'scheduleMeeting': scheduleMeetingTool,
  'googleSearch': googleSearchTool,
  'hubspotCRM': hubspotTool,
  'searchNotion': notionTool,
  'createJiraTicket': jiraTool,
  'sendTeamsMessage': msTeamsTool,
  'perplexityDeepSearch': perplexityTool,
};

// Helper to get FunctionDeclarations for Gemini config
export const getToolDeclarations = (toolNames: string[]) => {
  const tools = toolNames
    .filter(name => name !== 'googleSearch') // Google search is handled specially in config
    .map(name => TOOL_REGISTRY[name]?.declaration)
    .filter(Boolean);
    
  return tools.length > 0 ? [{ functionDeclarations: tools }] : undefined;
};

export const executeTool = async (name: string, args: any, context?: any) => {
  const tool = TOOL_REGISTRY[name];
  if (!tool) throw new Error(`Tool ${name} not found`);
  return await tool.execute(args, context);
};

export const getAllTools = () => Object.values(TOOL_REGISTRY);
