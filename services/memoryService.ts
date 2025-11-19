
import { MemoryEntry, MemorySettings } from '../types';

const MEMORY_STORAGE_KEY = 'nexus_hive_memory_v1';

// Helper to load memories from storage
const loadMemories = (): MemoryEntry[] => {
  try {
    const stored = localStorage.getItem(MEMORY_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load memory", e);
    return [];
  }
};

// Save a new interaction
export const addMemory = (agentId: string, userPrompt: string, modelResponse: string) => {
  const memories = loadMemories();
  
  const newEntry: MemoryEntry = {
    id: Date.now().toString(),
    agentId,
    userPrompt,
    modelResponse,
    timestamp: Date.now(),
    tags: [] // Future: Keyword extraction
  };

  // Keep memory size manageable (e.g., last 500 interactions)
  const updatedMemories = [newEntry, ...memories].slice(0, 500);
  localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updatedMemories));
};

// Retrieve relevant context
export const queryMemory = (
  currentAgentId: string, 
  query: string, 
  settings: MemorySettings
): MemoryEntry[] => {
  if (!settings.enabled) return [];

  const allMemories = loadMemories();
  const keywords = query.toLowerCase().split(' ').filter(w => w.length > 3); // Simple keyword extraction

  // Filter memories based on Hive Mind setting
  const candidates = allMemories.filter(mem => {
    // If Hive Mind is OFF, only look at this agent's past
    if (!settings.useHiveMind && mem.agentId !== currentAgentId) {
      return false;
    }
    return true;
  });

  // Score candidates based on keyword overlap
  const scored = candidates.map(mem => {
    let score = 0;
    const memContent = (mem.userPrompt + ' ' + mem.modelResponse).toLowerCase();
    
    keywords.forEach(kw => {
      if (memContent.includes(kw)) score += 1;
    });

    // Recency boost
    const daysOld = (Date.now() - mem.timestamp) / (1000 * 60 * 60 * 24);
    if (daysOld < 1) score += 0.5;

    return { ...mem, score };
  });

  // Sort by relevance and take top N
  return scored
    .filter(m => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, settings.contextWindowSize);
};

export const clearMemory = () => {
  localStorage.removeItem(MEMORY_STORAGE_KEY);
};
