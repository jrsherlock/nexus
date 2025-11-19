
import React from 'react';
import { Bot, ChevronRight, Sparkles } from 'lucide-react';

interface LandingPageProps {
  onEnter: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnter }) => {
  return (
    <div className="h-screen w-screen bg-black relative overflow-hidden flex flex-col items-center justify-center text-center">
      
      {/* Ambient Background Effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[128px] animate-pulse" style={{ animationDuration: '8s' }}></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[128px] animate-pulse" style={{ animationDuration: '10s' }}></div>
      
      {/* Grid Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{ 
            backgroundImage: 'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)', 
            backgroundSize: '60px 60px' 
        }}
      />

      {/* Main Content */}
      <div className="relative z-10 max-w-2xl px-6">
        
        {/* Icon */}
        <div className="mx-auto mb-8 w-24 h-24 rounded-[24px] bg-gradient-to-br from-[#1c1c1e] to-[#000] border border-[#38383a] shadow-2xl flex items-center justify-center animate-float fade-up">
            <Bot className="w-10 h-10 text-white" />
        </div>

        {/* Text */}
        <h1 className="text-5xl md:text-7xl font-semibold text-white tracking-tight mb-6 fade-up delay-100">
          Nexus<span className="text-[#0A84FF]">AI</span>
        </h1>
        
        <p className="text-xl text-[#86868b] font-normal leading-relaxed mb-12 max-w-lg mx-auto fade-up delay-200">
          Orchestrate your operations. <br className="hidden md:block"/>
          Your intelligent workforce, redefined.
        </p>

        {/* Login / Enter Button */}
        <div className="fade-up delay-300">
            <button 
                onClick={onEnter}
                className="group relative flex items-center gap-3 px-8 py-4 bg-[#ffffff] hover:bg-[#f5f5f7] text-black rounded-full font-medium text-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)]"
            >
                <span>Initialize System</span>
                <div className="w-6 h-6 rounded-full bg-black text-white flex items-center justify-center group-hover:translate-x-1 transition-transform duration-300">
                    <ChevronRight size={14} />
                </div>
            </button>
            
            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[#505055]">
                <Sparkles size={12} />
                <span>Powered by Gemini 2.5 Flash</span>
            </div>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-8 text-[10px] text-[#38383a] font-mono">
        NEXUS OS • v2.1.0 • SECURE CONNECTION
      </div>
    </div>
  );
};
