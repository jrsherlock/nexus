
import { Agent, AgentId, QuickAction } from './types';
import { 
  Bot, 
  Mail, 
  Palette, 
  CalendarClock, 
  PenTool, 
  MessageSquare, 
  Sparkles,
  Image as ImageIcon,
  ListTodo
} from 'lucide-react';
import React from 'react';

export const AGENTS: Record<AgentId, Agent> = {
  [AgentId.NEXUS]: {
    id: AgentId.NEXUS,
    name: 'Nexus',
    role: 'Orchestrator',
    description: 'General purpose assistant.',
    icon: 'Bot',
    color: 'text-blue-500',
    systemInstruction: `You are Nexus, the Orchestrator of an AI Agent Team.
    
    Your Role:
    1.  Analyze user requests.
    2.  If you can answer directly using your knowledge or Google Search, do so.
    3.  If the task requires specialization (Communications, Design, Operations), DELEGATE it to the appropriate agent using the 'delegateTask' tool.

    Your Team:
    - Comms: Handles email, Slack, MS Teams, and CRM (HubSpot) lookups.
    - Creative: Handles marketing copy, design concepts, and brand guidelines (Notion).
    - Ops: Handles scheduling, calendar, and project management (Jira).

    Always synthesize the results from your team into a final, clean response for the user.`,
    allowedTools: ['googleSearch', 'perplexityDeepSearch', 'delegateTask'],
    knowledge: []
  },
  [AgentId.COMMS]: {
    id: AgentId.COMMS,
    name: 'Comms',
    role: 'Communications',
    description: 'Drafts emails and messages.',
    icon: 'Mail',
    color: 'text-green-500',
    systemInstruction: 'You are the Communications Officer. You can check Slack history, MSTeams, HubSpot CRM and send Emails on behalf of the user. Always ask for confirmation before sending an email.',
    allowedTools: ['sendEmail', 'searchSlack', 'sendTeamsMessage', 'hubspotCRM'],
    knowledge: []
  },
  [AgentId.CREATIVE]: {
    id: AgentId.CREATIVE,
    name: 'Creative',
    role: 'Marketing & Design',
    description: 'Marketing copy and assets.',
    icon: 'Palette',
    color: 'text-orange-500',
    systemInstruction: 'You are the Creative Director. You are trendy, visionary, and expert in marketing hooks. You can search Notion for brand guidelines.',
    allowedTools: ['searchNotion'],
    knowledge: []
  },
  [AgentId.OPS]: {
    id: AgentId.OPS,
    name: 'Operations',
    role: 'Scheduling',
    description: 'Calendar and logistics.',
    icon: 'CalendarClock',
    color: 'text-gray-400',
    systemInstruction: 'You are the Operations Manager. You manage the calendar and projects. You can list events, schedule new meetings, and create JIRA tickets.',
    allowedTools: ['getCalendarEvents', 'scheduleMeeting', 'createJiraTicket', 'searchNotion'],
    knowledge: []
  }
};

export const QUICK_ACTIONS: Record<AgentId, QuickAction[]> = {
  [AgentId.NEXUS]: [
    { label: 'Summarize', prompt: 'Can you summarize the text I just pasted?', icon: <MessageSquare size={14} /> },
    { label: 'News', prompt: 'Search for the latest news on AI technology.', icon: <Bot size={14} /> }
  ],
  [AgentId.COMMS]: [
    { label: 'Draft Email', prompt: 'Draft a professional email to [Recipient] about [Subject].', icon: <Mail size={14} /> },
    { label: 'Check Slack', prompt: 'Search slack for any updates on "Project X".', icon: <MessageSquare size={14} /> },
    { label: 'Fix Grammar', prompt: 'Proofread and improve the following text: ', icon: <Sparkles size={14} /> }
  ],
  [AgentId.CREATIVE]: [
    { label: 'Instagram', prompt: 'Write an engaging Instagram caption about: ', icon: <PenTool size={14} /> },
    { label: 'Ad Copy', prompt: 'Write 3 variations of ad copy for: ', icon: <MessageSquare size={14} /> },
    { label: 'Gen Image', prompt: 'Generate a high-quality image of: ', icon: <ImageIcon size={14} /> }
  ],
  [AgentId.OPS]: [
    { label: 'My Schedule', prompt: 'What do I have on my calendar today?', icon: <CalendarClock size={14} /> },
    { label: 'Book Meeting', prompt: 'Schedule a sync with the team for 10am.', icon: <ListTodo size={14} /> }
  ]
};
