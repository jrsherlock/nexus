
import { GoogleGenAI, GenerateContentResponse, Chat } from "@google/genai";
import { getToolDeclarations, executeTool } from "../toolRegistry";
import { AGENTS } from "../constants"; // Import for Agent lookups during orchestration
import { AgentId } from "../types";

const apiKey = process.env.API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey });

// Helper to setup tools config
const getToolsConfig = (toolNames?: string[]) => {
    if (!toolNames || toolNames.length === 0) return {};
    
    // Special case for Nexus having Google Search
    if (toolNames.includes('googleSearch')) {
        // Filter out googleSearch from functionDeclarations if mixed
        const decls = getToolDeclarations(toolNames);
        return { 
            tools: [{ googleSearch: {} }, ...(decls?.[0]?.functionDeclarations ? [{ functionDeclarations: decls[0].functionDeclarations }] : [])]
        };
    }

    const declarations = getToolDeclarations(toolNames);
    if (!declarations) return {};
    return { tools: declarations };
};

// Internal helper for sub-agent execution (ADK Worker Pattern)
const runSubAgent = async (agentId: string, task: string): Promise<string> => {
    // 1. Look up agent config
    const agent = Object.values(AGENTS).find(a => a.id === agentId);
    if (!agent) return `Error: Agent '${agentId}' not found.`;

    // 2. Create a new chat session for the worker agent
    // Note: We do not stream sub-agent thoughts to the UI for simplicity, just the final result.
    try {
        return await generateText(
            'gemini-2.5-flash',
            task,
            agent.systemInstruction,
            [],
            agent.allowedTools
        );
    } catch (e: any) {
        return `Error executing ${agent.name}: ${e.message}`;
    }
};

export const generateText = async (
  model: string,
  prompt: string,
  systemInstruction?: string,
  history: { role: 'user' | 'model'; content: string }[] = [],
  allowedTools: string[] = []
): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction: systemInstruction,
        ...getToolsConfig(allowedTools)
      },
      history: history.map(h => ({
        role: h.role,
        parts: [{ text: h.content }],
      })),
    });

    let result = await chat.sendMessage({ message: prompt });
    
    // Handle Function Calls Loop (Non-Streaming)
    while (result.functionCalls && result.functionCalls.length > 0) {
        const toolResponseParts = [];
        
        for (const fc of result.functionCalls) {
            try {
                // Execute tool with ADK context
                const toolOutput = await executeTool(fc.name, fc.args, { runAgent: runSubAgent });
                
                toolResponseParts.push({
                    functionResponse: {
                        name: fc.name,
                        id: fc.id,
                        response: { result: toolOutput }
                    }
                });
            } catch (error: any) {
                toolResponseParts.push({
                    functionResponse: {
                        name: fc.name,
                        id: fc.id,
                        response: { error: error.message }
                    }
                });
            }
        }

        // Send tool results back to model
        result = await chat.sendMessage({ message: toolResponseParts });
    }

    return result.text || "Task completed.";
  } catch (error) {
    console.error("Gemini Text Generation Error:", error);
    throw error;
  }
};

// Advanced Stream handler that supports ADK Function Calling Loop
export const generateTextStream = async function* (
  model: string,
  prompt: string,
  systemInstruction?: string,
  history: { role: 'user' | 'model' | 'function'; content: string }[] = [],
  allowedTools: string[] = []
) {
  try {
    const chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction: systemInstruction,
        ...getToolsConfig(allowedTools)
      },
      history: history.map(h => ({
        role: h.role === 'function' ? 'model' : h.role, 
        parts: [{ text: h.content }],
      })),
    });

    // Initial Request
    let result = await chat.sendMessageStream({ message: prompt });

    // Loop for handling function calls (recursion via loop)
    while (true) {
        let functionCallFound = false;
        let toolCallParts: any[] = [];
        
        for await (const chunk of result) {
            const c = chunk as GenerateContentResponse;
            
            if (c.text) {
                yield { type: 'text', content: c.text };
            }

            const functionCalls = c.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
                functionCallFound = true;
                toolCallParts.push(...functionCalls);
            }
        }

        if (functionCallFound && toolCallParts.length > 0) {
            const responseParts = [];

            for (const fc of toolCallParts) {
                const { name, args, id } = fc;
                
                yield { type: 'tool_start', name: name, args: args };

                let functionResponsePart;
                try {
                     // Execute with ADK Context (recursive agent runner)
                     const toolResult = await executeTool(name, args, { runAgent: runSubAgent });
                     
                     functionResponsePart = {
                         id: id,
                         name: name,
                         response: { result: toolResult } 
                     };
                } catch (err: any) {
                     functionResponsePart = {
                         id: id,
                         name: name,
                         response: { error: err.message }
                     };
                }

                responseParts.push({ functionResponse: functionResponsePart });
            }

            result = await chat.sendMessageStream({
                message: responseParts
            });
        } else {
            break;
        }
    }

  } catch (error) {
    console.error("Gemini Stream Error:", error);
    throw error;
  }
};

export const generateImage = async (
  prompt: string
): Promise<string> => {
  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '16:9',
      },
    });

    const base64ImageBytes = response.generatedImages?.[0]?.image?.imageBytes;
    
    if (!base64ImageBytes) {
      throw new Error("No image generated.");
    }

    return `data:image/jpeg;base64,${base64ImageBytes}`;
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    throw error;
  }
};
