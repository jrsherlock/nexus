import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Agent } from '../types';
import { Bot, AlertCircle, Sparkles } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  agent: Agent;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, agent }) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) return null;

  return (
    <div className={`flex w-full mb-6 fade-in ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] md:max-w-[75%] gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar - Minimalist */}
        {!isUser && (
            <div className={`flex-shrink-0 w-7 h-7 rounded bg-[#2c2c2e] flex items-center justify-center`}>
                <Bot className={`w-4 h-4 ${agent.color}`} />
            </div>
        )}

        {/* Content Bubble */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={`px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed
            ${isUser 
              ? 'bg-[#0A84FF] text-white rounded-tr-md' // Apple Blue
              : 'bg-[#2c2c2e] text-[#e1e1e1] rounded-tl-md' // Dark Gray
            } ${message.isError ? 'bg-red-900/30 border border-red-900' : ''}`}>
            
            {message.imageUri && (
              <div className="mb-2 rounded-lg overflow-hidden mt-1">
                <img src={message.imageUri} alt="Generated content" className="w-full h-auto max-h-[400px] object-cover" />
              </div>
            )}
            
            {message.isError ? (
              <div className="flex items-center gap-2 text-red-400">
                <AlertCircle size={16} />
                <span>{message.content}</span>
              </div>
            ) : (
              <div className="markdown-content">
                <ReactMarkdown 
                  components={{
                    p: ({node, ...props}) => <p className="mb-1 last:mb-0" {...props} />,
                    ul: ({node, ...props}) => <ul className="list-disc list-inside mb-2 space-y-1 ml-1" {...props} />,
                    ol: ({node, ...props}) => <ol className="list-decimal list-inside mb-2 space-y-1 ml-1" {...props} />,
                    li: ({node, ...props}) => <li className="ml-2" {...props} />,
                    h1: ({node, ...props}) => <h1 className="text-lg font-semibold mb-2 mt-3" {...props} />,
                    h2: ({node, ...props}) => <h2 className="text-base font-semibold mb-2 mt-2" {...props} />,
                    h3: ({node, ...props}) => <h3 className="text-sm font-semibold mb-1 mt-2" {...props} />,
                    code: ({node, className, children, ...props}) => {
                      const match = /language-(\w+)/.exec(className || '')
                      return !className ? (
                        <code className={`${isUser ? 'bg-white/20' : 'bg-black/30'} px-1.5 py-0.5 rounded text-xs font-mono`} {...props}>
                          {children}
                        </code>
                      ) : (
                        <div className="my-2 rounded-lg overflow-hidden bg-[#1c1c1e] border border-[#38383a]">
                           <div className="px-3 py-1.5 bg-[#2c2c2e] text-[10px] text-label font-mono border-b border-[#38383a] flex items-center gap-1">
                                <Sparkles size={10} /> Code
                           </div>
                           <code className="block p-3 text-xs font-mono overflow-x-auto text-[#d1d1d1] leading-5" {...props}>
                            {children}
                          </code>
                        </div>
                      )
                    },
                    blockquote: ({node, ...props}) => <blockquote className="border-l-2 border-white/30 pl-3 italic my-2 opacity-80" {...props} />,
                    a: ({node, ...props}) => <a className="underline decoration-white/30 underline-offset-2 hover:text-white" target="_blank" rel="noopener noreferrer" {...props} />
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};