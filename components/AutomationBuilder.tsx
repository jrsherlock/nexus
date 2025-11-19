
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Agent, AgentId, WorkflowNode, WorkflowEdge, Playbook, NodeType } from '../types';
import { getAllTools } from '../toolRegistry';
import { calculatePlaybookCost } from './AutomationPanel';
import { 
  Save, ArrowLeft, X, Zap, Bot, Cpu, 
  Code, Trash2, DollarSign, Play, 
  CheckCircle2, Loader2, AlertCircle, MousePointer2, Braces
} from 'lucide-react';

interface AutomationBuilderProps {
  agents: Record<AgentId, Agent>;
  initialPlaybook?: Playbook;
  onSave: (playbook: Playbook) => void;
  onBack: () => void;
}

const GRID_SIZE = 20;

// --- Types for Execution Simulation ---
type ExecutionStatus = 'idle' | 'running' | 'success' | 'error';

interface NodeExecutionState {
    status: ExecutionStatus;
    output?: any;
    error?: string;
    startTime?: number;
    duration?: number;
}

export const AutomationBuilder: React.FC<AutomationBuilderProps> = ({ agents, initialPlaybook, onSave, onBack }) => {
  // --- State ---
  const [name, setName] = useState(initialPlaybook?.name || 'Untitled Playbook');
  const [nodes, setNodes] = useState<WorkflowNode[]>(initialPlaybook?.nodes || [
    { id: 'start-1', type: 'trigger', position: { x: 100, y: 200 }, data: { label: 'Schedule', config: { cron: '0 9 * * *' } } }
  ]);
  const [edges, setEdges] = useState<WorkflowEdge[]>(initialPlaybook?.edges || []);
  
  // Selection State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  
  // UI State
  const [showCode, setShowCode] = useState(false);
  const [viewport, setViewport] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  
  // Execution State
  const [executionState, setExecutionState] = useState<Record<string, NodeExecutionState>>({});
  const [isExecuting, setIsExecuting] = useState(false);

  // Connection State
  const [connectingNodeId, setConnectingNodeId] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  
  // Drag Refs
  const dragRef = useRef<{
    type: 'node' | 'pan' | null;
    startX: number;
    startY: number;
    initialNodePos?: { x: number; y: number };
    initialViewport?: { x: number; y: number };
    nodeId?: string;
  }>({ type: null, startX: 0, startY: 0 });

  const canvasRef = useRef<HTMLDivElement>(null);
  const allTools = getAllTools();

  // Calculate Cost Memo
  const currentCost = useMemo(() => calculatePlaybookCost(nodes), [nodes]);

  // --- Execution Engine (Simulation) ---
  const runSimulation = async () => {
      setIsExecuting(true);
      setExecutionState({}); // Clear previous run
      
      // Simple topological execution: Start with Triggers, then follow edges
      // For simulation, we will just execute in a breadth-first manner starting from triggers
      const queue = nodes.filter(n => n.type === 'trigger').map(n => n.id);
      const visited = new Set<string>();
      const localResults: Record<string, any> = {};

      while (queue.length > 0) {
          const currentId = queue.shift()!;
          if (visited.has(currentId)) continue;
          visited.add(currentId);

          const node = nodes.find(n => n.id === currentId);
          if (!node) continue;

          // 1. Mark Running
          setExecutionState(prev => ({
              ...prev,
              [currentId]: { status: 'running', startTime: Date.now() }
          }));

          // 2. Simulate Latency & Work
          await new Promise(resolve => setTimeout(resolve, 1500)); 

          // 3. Generate Mock Output
          let output: any = {};
          if (node.type === 'trigger') {
              output = { timestamp: new Date().toISOString(), event_type: 'cron_trigger', executed: true };
          } else if (node.type === 'agent') {
              output = { 
                  text: `Simulated response from ${agents[node.data.agentId as AgentId]?.name || 'Agent'}...`, 
                  reasoning: "Thinking process completed.",
                  usage: { prompt_tokens: 150, completion_tokens: 45 }
              };
          } else if (node.type === 'tool') {
              output = { 
                  status: "success", 
                  data: { result_count: Math.floor(Math.random() * 10), items: ["Item A", "Item B"] } 
              };
          }

          localResults[currentId] = output;

          // 4. Mark Success
          setExecutionState(prev => ({
              ...prev,
              [currentId]: { 
                  status: 'success', 
                  output: output,
                  startTime: prev[currentId]?.startTime,
                  duration: Date.now() - (prev[currentId]?.startTime || 0)
              }
          }));

          // 5. Find Next Nodes
          const nextNodes = edges
            .filter(e => e.source === currentId)
            .map(e => e.target);
          
          queue.push(...nextNodes);
      }

      setIsExecuting(false);
  };

  // --- Event Listeners ---

  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
        if (canvasRef.current) {
            const rect = canvasRef.current.getBoundingClientRect();
            setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        }

        if (!dragRef.current.type) return;

        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;

        if (dragRef.current.type === 'pan') {
            setViewport({
                x: (dragRef.current.initialViewport?.x || 0) + dx,
                y: (dragRef.current.initialViewport?.y || 0) + dy
            });
        } else if (dragRef.current.type === 'node' && dragRef.current.nodeId) {
             const initX = dragRef.current.initialNodePos?.x || 0;
             const initY = dragRef.current.initialNodePos?.y || 0;
             
             let newX = initX + dx;
             let newY = initY + dy;
             
             // Snap to grid
             newX = Math.round(newX / GRID_SIZE) * GRID_SIZE;
             newY = Math.round(newY / GRID_SIZE) * GRID_SIZE;
             
             setNodes(prev => prev.map(n => 
                 n.id === dragRef.current.nodeId ? { ...n, position: { x: newX, y: newY } } : n
             ));
        }
    };

    const handleWindowMouseUp = () => {
        if (dragRef.current.type === 'pan') setIsPanning(false);
        dragRef.current = { type: null, startX: 0, startY: 0 };
        if (connectingNodeId) setConnectingNodeId(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            if (selectedNodeId) deleteSelectedNode();
            if (selectedEdgeId) deleteSelectedEdge();
        }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
        window.removeEventListener('mousemove', handleWindowMouseMove);
        window.removeEventListener('mouseup', handleWindowMouseUp);
        window.removeEventListener('keydown', handleKeyDown);
    };
  }, [connectingNodeId, selectedNodeId, selectedEdgeId]);

  // --- Canvas Actions ---

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    e.preventDefault();

    if (connectingNodeId) {
        if (connectingNodeId !== nodeId) {
            const newEdge: WorkflowEdge = {
                id: `e-${connectingNodeId}-${nodeId}`,
                source: connectingNodeId,
                target: nodeId
            };
            if (!edges.find(edge => edge.source === connectingNodeId && edge.target === nodeId)) {
                setEdges([...edges, newEdge]);
            }
        }
        setConnectingNodeId(null);
        return;
    }

    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null); // Deselect edge if node clicked
    
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
        dragRef.current = {
            type: 'node',
            startX: e.clientX,
            startY: e.clientY,
            initialNodePos: { ...node.position },
            nodeId: nodeId
        };
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
         setSelectedNodeId(null);
         setSelectedEdgeId(null);
         if (connectingNodeId) {
             setConnectingNodeId(null);
             return;
         }
         setIsPanning(true);
         dragRef.current = {
            type: 'pan',
            startX: e.clientX,
            startY: e.clientY,
            initialViewport: { ...viewport }
        };
    }
  };

  // --- Drag & Drop New Nodes ---
  const handleDragStart = (e: React.DragEvent, type: NodeType, subType?: string) => {
      e.dataTransfer.setData('application/reactflow', JSON.stringify({ type, subType }));
      e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      const data = e.dataTransfer.getData('application/reactflow');
      if (!data) return;
      
      const { type, subType } = JSON.parse(data);
      
      // Calculate drop position relative to canvas
      if (canvasRef.current) {
          const rect = canvasRef.current.getBoundingClientRect();
          const x = e.clientX - rect.left - viewport.x;
          const y = e.clientY - rect.top - viewport.y;
          addNodeAtPosition(type, subType, x, y);
      }
  };

  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
  };

  const addNodeAtPosition = (type: NodeType, subType: string | undefined, x: number, y: number) => {
      const id = `${type}-${Date.now()}`;
      let data: any = { label: 'New Node' };
      
      if (type === 'agent') {
          const agent = agents[subType as AgentId];
          data = { label: agent?.name || 'Agent', agentId: subType, config: { prompt: '' } };
      } else if (type === 'tool') {
          data = { label: subType || 'Tool', toolName: subType, config: {} };
      } else if (type === 'trigger') {
          data = { label: 'Schedule', config: { cron: 'Daily' } };
      }

      const newNode: WorkflowNode = {
          id,
          type,
          position: { 
              x: Math.round(x / GRID_SIZE) * GRID_SIZE, 
              y: Math.round(y / GRID_SIZE) * GRID_SIZE 
          },
          data
      };
      setNodes([...nodes, newNode]);
      setSelectedNodeId(id);
  };

  const deleteSelectedNode = () => {
      if (!selectedNodeId) return;
      setNodes(nodes.filter(n => n.id !== selectedNodeId));
      setEdges(edges.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId));
      setSelectedNodeId(null);
  };

  const deleteSelectedEdge = () => {
      if (!selectedEdgeId) return;
      setEdges(edges.filter(e => e.id !== selectedEdgeId));
      setSelectedEdgeId(null);
  }

  const handleSave = () => {
      const playbook: Playbook = {
          id: initialPlaybook?.id || Date.now().toString(),
          name,
          description: 'Created with Automation Builder',
          isActive: true,
          nodes,
          edges
      };
      onSave(playbook);
  };

  // --- Helper: Get Variables from Previous Nodes ---
  const getAvailableVariables = (targetNodeId: string) => {
      // Find all nodes that have a path to the target node (simplification: just immediate parents for now, or all upstream)
      // For UX simplicity, we'll list all nodes except the current one
      return nodes
        .filter(n => n.id !== targetNodeId)
        .map(n => ({
            id: n.id,
            label: n.data.label,
            type: n.type
        }));
  };

  const insertVariable = (nodeId: string, field: string, variableString: string) => {
      const node = nodes.find(n => n.id === nodeId);
      if (!node) return;

      // This is a simplification. In a real app, we'd check nested config paths
      const currentVal = node.data.config?.[field] || '';
      const newVal = currentVal + ` {{${variableString}}}`;
      
      const newNodes = nodes.map(n => 
          n.id === nodeId 
            ? { ...n, data: { ...n.data, config: { ...n.data.config, [field]: newVal } } } 
            : n
      );
      setNodes(newNodes);
  };


  // --- Render Helpers ---
  
  const renderConnectionLine = () => {
      if (!connectingNodeId || !canvasRef.current) return null;
      const sourceNode = nodes.find(n => n.id === connectingNodeId);
      if (!sourceNode) return null;
      
      const startX = sourceNode.position.x + 240 + viewport.x; 
      const startY = sourceNode.position.y + 40 + viewport.y; 
      
      return (
        <path 
            d={`M ${startX} ${startY} C ${startX + 50} ${startY}, ${mousePos.x - 50} ${mousePos.y}, ${mousePos.x} ${mousePos.y}`}
            stroke="#0A84FF"
            strokeWidth="2"
            fill="none"
            strokeDasharray="5,5"
            className="animate-pulse"
        />
      );
  };

  return (
    <div className="flex flex-col h-full bg-[#000000]">
        {/* Header */}
        <div className="h-14 flex items-center justify-between px-6 border-b border-[#38383a] bg-[#1c1c1e] z-20 relative">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="text-[#86868b] hover:text-white transition-colors">
                    <ArrowLeft size={20} />
                </button>
                <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-transparent text-white font-medium focus:outline-none text-lg w-64"
                />
                <div className="h-6 w-[1px] bg-[#38383a] mx-2" />
                <div className="flex items-center gap-2 text-sm bg-[#2c2c2e] px-3 py-1 rounded-full border border-[#38383a]">
                    <span className="text-[#86868b]">Est. Cost:</span>
                    <span className="text-white font-mono font-medium">${currentCost.toFixed(3)}</span>
                    <span className="text-[#86868b] text-xs">/ run</span>
                </div>
            </div>
            <div className="flex items-center gap-3">
                {/* Test Run Button */}
                <button 
                    onClick={runSimulation}
                    disabled={isExecuting}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all border
                        ${isExecuting 
                            ? 'bg-yellow-500/10 border-yellow-500 text-yellow-500 cursor-wait' 
                            : 'bg-[#2c2c2e] border-[#38383a] text-white hover:bg-[#3a3a3c] hover:border-[#0A84FF]'
                        }`}
                >
                    {isExecuting ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} className="text-[#30D158]" />}
                    <span>{isExecuting ? 'Running...' : 'Test Run'}</span>
                </button>

                <div className="h-6 w-[1px] bg-[#38383a]" />
                
                <button 
                    onClick={() => setShowCode(!showCode)}
                    className={`p-2 rounded-lg transition-colors ${showCode ? 'bg-[#0A84FF] text-white' : 'text-[#86868b] hover:bg-[#2c2c2e]'}`}
                    title="View JSON"
                >
                    <Code size={18} />
                </button>
                <button 
                    onClick={handleSave}
                    className="flex items-center gap-2 px-4 py-1.5 bg-[#0A84FF] hover:bg-[#0071e3] text-white rounded-lg text-sm font-medium transition-colors"
                >
                    <Save size={16} />
                    <span>Save Playbook</span>
                </button>
            </div>
        </div>

        <div className="flex-1 flex relative overflow-hidden">
            {/* Sidebar Palette - Draggable */}
            <div className="w-60 bg-[#1c1c1e] border-r border-[#38383a] flex flex-col z-20 shadow-xl">
                <div className="p-4 text-xs font-semibold text-[#86868b] uppercase tracking-wider flex items-center justify-between">
                    <span>Nodes</span>
                    <MousePointer2 size={12} />
                </div>
                <div className="flex-1 overflow-y-auto px-3 space-y-6 pb-4">
                    
                    {/* Triggers */}
                    <div>
                        <div className="text-xs font-medium text-white mb-2 px-1">Triggers</div>
                        <div 
                            draggable
                            onDragStart={(e) => handleDragStart(e, 'trigger')}
                            className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#2c2c2e] transition-colors text-left group cursor-grab active:cursor-grabbing border border-transparent hover:border-[#38383a]"
                        >
                            <div className="w-8 h-8 rounded bg-purple-500/20 text-purple-400 flex items-center justify-center group-hover:bg-purple-500 group-hover:text-white transition-colors">
                                <Zap size={16} />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm text-[#e1e1e1]">Schedule</span>
                                <span className="text-[10px] text-[#86868b]">Free</span>
                            </div>
                        </div>
                    </div>

                    {/* Agents */}
                    <div>
                        <div className="text-xs font-medium text-white mb-2 px-1">Agents</div>
                        {Object.values(agents).map((agent: Agent) => (
                            <div 
                                key={agent.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, 'agent', agent.id)}
                                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#2c2c2e] transition-colors text-left group cursor-grab active:cursor-grabbing border border-transparent hover:border-[#38383a]"
                            >
                                <div className={`w-8 h-8 rounded bg-[#2c2c2e] flex items-center justify-center group-hover:bg-[#3a3a3c]`}>
                                    <Bot size={16} className={agent.color} />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-sm text-[#e1e1e1]">{agent.name}</span>
                                    <span className="text-[10px] text-[#86868b]">$0.002</span>
                                </div>
                            </div>
                        ))}
                    </div>

                     {/* Tools */}
                     <div>
                        <div className="text-xs font-medium text-white mb-2 px-1">MCP Tools</div>
                        {allTools.map(tool => (
                            <div 
                                key={tool.name}
                                draggable
                                onDragStart={(e) => handleDragStart(e, 'tool', tool.name)}
                                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#2c2c2e] transition-colors text-left group cursor-grab active:cursor-grabbing border border-transparent hover:border-[#38383a]"
                            >
                                <div className="w-8 h-8 rounded bg-green-500/20 text-green-400 flex items-center justify-center group-hover:bg-green-500 group-hover:text-white transition-colors">
                                    <Cpu size={16} />
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span className="text-sm text-[#e1e1e1] truncate">{tool.name}</span>
                                    <span className="text-[10px] text-[#86868b]">${tool.estimatedCost.toFixed(3)}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                </div>
            </div>

            {/* Canvas */}
            <div 
                className={`flex-1 relative bg-[#0a0a0a] overflow-hidden ${isPanning ? 'cursor-grabbing' : 'cursor-default'}`}
                onMouseDown={handleCanvasMouseDown}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                ref={canvasRef}
            >
                 {/* Grid Background */}
                 <div 
                    className="absolute inset-0 pointer-events-none opacity-20"
                    style={{ 
                        backgroundImage: 'radial-gradient(#38383a 1px, transparent 1px)', 
                        backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
                        backgroundPosition: `${viewport.x}px ${viewport.y}px` 
                    }}
                />

                {/* SVG Layer for Edges */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                    {edges.map(edge => {
                        const source = nodes.find(n => n.id === edge.source);
                        const target = nodes.find(n => n.id === edge.target);
                        if (!source || !target) return null;
                        
                        const startX = source.position.x + 240 + viewport.x;
                        const startY = source.position.y + 40 + viewport.y;
                        const endX = target.position.x + viewport.x;
                        const endY = target.position.y + 40 + viewport.y;
                        
                        const isSelected = selectedEdgeId === edge.id;

                        return (
                            <g key={edge.id}>
                                {/* Invisible thick path for easier selection */}
                                <path 
                                    d={`M ${startX} ${startY} C ${startX + 50} ${startY}, ${endX - 50} ${endY}, ${endX} ${endY}`}
                                    stroke="transparent"
                                    strokeWidth="20"
                                    fill="none"
                                    className="pointer-events-auto cursor-pointer hover:stroke-white/10"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedEdgeId(edge.id);
                                        setSelectedNodeId(null);
                                    }}
                                />
                                {/* Visible Path */}
                                <path 
                                    d={`M ${startX} ${startY} C ${startX + 50} ${startY}, ${endX - 50} ${endY}, ${endX} ${endY}`}
                                    stroke={isSelected ? "#0A84FF" : "#505050"}
                                    strokeWidth={isSelected ? "3" : "2"}
                                    fill="none"
                                    className="pointer-events-none transition-colors duration-200"
                                />
                            </g>
                        );
                    })}
                    {renderConnectionLine()}
                </svg>

                {/* Nodes Layer */}
                <div className="absolute inset-0 z-10 pointer-events-none">
                    {nodes.map(node => {
                        const nodeAgent = node.data.agentId ? agents[node.data.agentId as AgentId] : null;
                        const execState = executionState[node.id] || { status: 'idle' };
                        
                        // Execution Status Colors
                        let statusBorder = 'border-[#38383a]';
                        let statusShadow = '';
                        if (execState.status === 'running') {
                            statusBorder = 'border-yellow-500';
                            statusShadow = 'shadow-[0_0_15px_rgba(234,179,8,0.3)]';
                        } else if (execState.status === 'success') {
                            statusBorder = 'border-green-500';
                            statusShadow = 'shadow-[0_0_15px_rgba(34,197,94,0.2)]';
                        } else if (execState.status === 'error') {
                            statusBorder = 'border-red-500';
                        } else if (selectedNodeId === node.id) {
                            statusBorder = 'border-[#0A84FF]';
                            statusShadow = 'shadow-[0_0_15px_rgba(10,132,255,0.2)]';
                        }

                        return (
                            <div
                                key={node.id}
                                className={`absolute w-60 h-20 rounded-xl bg-[#1c1c1e]/90 backdrop-blur border flex items-center p-3 pointer-events-auto cursor-grab active:cursor-grabbing transition-all group
                                    ${statusBorder} ${statusShadow}
                                `}
                                style={{ 
                                    left: node.position.x + viewport.x, 
                                    top: node.position.y + viewport.y,
                                    // Disable transition during drag to ensure 1:1 mouse tracking
                                    transition: dragRef.current.nodeId === node.id ? 'none' : 'border 0.2s, shadow 0.2s'
                                }}
                                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                            >
                                {/* Execution Status Badge - Top Right Absolute */}
                                {execState.status !== 'idle' && (
                                    <div className="absolute -top-2 -right-2 bg-[#1c1c1e] rounded-full p-1 border border-[#38383a] shadow-sm z-20">
                                        {execState.status === 'running' && <Loader2 size={14} className="text-yellow-500 animate-spin" />}
                                        {execState.status === 'success' && <CheckCircle2 size={14} className="text-green-500" />}
                                        {execState.status === 'error' && <AlertCircle size={14} className="text-red-500" />}
                                    </div>
                                )}

                                {/* Input Handle */}
                                {node.type !== 'trigger' && (
                                    <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#38383a] border border-[#1c1c1e] hover:bg-[#0A84FF] transition-colors" />
                                )}

                                {/* Icon */}
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 shrink-0 relative
                                    ${node.type === 'trigger' ? 'bg-purple-500/20 text-purple-400' : 
                                      node.type === 'agent' ? 'bg-[#2c2c2e] text-white' : 'bg-green-500/20 text-green-400'}
                                `}>
                                    {node.type === 'trigger' && <Zap size={20} />}
                                    {node.type === 'agent' && (
                                        <Bot size={20} className={nodeAgent?.color || 'text-blue-400'} />
                                    )}
                                    {node.type === 'tool' && <Cpu size={20} />}
                                </div>

                                {/* Content */}
                                <div className="overflow-hidden flex-1">
                                    <div className="flex justify-between items-center">
                                        <div className="text-xs font-semibold text-[#86868b] uppercase">
                                            {node.type === 'agent' && nodeAgent ? nodeAgent.name : node.type}
                                        </div>
                                    </div>
                                    <div className="text-sm font-medium text-white truncate" title={node.data.label}>
                                        {node.data.label}
                                    </div>
                                </div>

                                {/* Output Handle */}
                                <button 
                                    className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#38383a] border border-[#1c1c1e] hover:bg-[#0A84FF] transition-colors cursor-crosshair z-10"
                                    onMouseDown={(e) => {
                                        e.stopPropagation();
                                        e.preventDefault();
                                        setConnectingNodeId(node.id);
                                    }}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Inspector Panel (Right) */}
            {selectedNodeId && (
                <div className="w-80 bg-[#1c1c1e]/95 backdrop-blur border-l border-[#38383a] flex flex-col z-20 animate-[slideIn_0.2s_ease-out] shadow-2xl">
                    <div className="p-4 border-b border-[#38383a] flex items-center justify-between">
                        <h3 className="font-medium text-white">Node Inspector</h3>
                        <div className="flex items-center gap-1">
                            <button 
                                onClick={deleteSelectedNode} 
                                className="text-[#86868b] hover:text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-colors"
                                title="Delete Node"
                            >
                                <Trash2 size={16} />
                            </button>
                            <button 
                                onClick={() => setSelectedNodeId(null)} 
                                className="text-[#86868b] hover:text-white hover:bg-[#2c2c2e] p-2 rounded-lg transition-colors"
                                title="Close Panel"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                    
                    {/* Execution Output Tab */}
                    {executionState[selectedNodeId]?.status === 'success' && (
                         <div className="px-4 py-3 bg-green-500/5 border-b border-[#38383a]">
                            <div className="flex items-center justify-between text-xs text-green-400 mb-2 font-medium">
                                <span className="flex items-center gap-1"><CheckCircle2 size={12}/> Run Successful</span>
                                <span>{executionState[selectedNodeId].duration}ms</span>
                            </div>
                            <div className="bg-black/50 rounded p-2 border border-[#38383a]">
                                <pre className="text-[10px] font-mono text-[#e1e1e1] overflow-auto max-h-32">
                                    {JSON.stringify(executionState[selectedNodeId].output, null, 2)}
                                </pre>
                            </div>
                         </div>
                    )}

                    {/* Dynamic Form based on Node Type */}
                    <div className="p-4 space-y-5 overflow-y-auto flex-1">
                        {(() => {
                            const node = nodes.find(n => n.id === selectedNodeId);
                            if (!node) return null;
                            
                            const availVars = getAvailableVariables(node.id);

                            return (
                                <>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-[#86868b] uppercase">Label</label>
                                        <input 
                                            className="w-full bg-black border border-[#38383a] rounded-lg px-3 py-2 text-white text-sm focus:border-[#0A84FF] focus:outline-none"
                                            value={node.data.label}
                                            onChange={e => {
                                                const newNodes = nodes.map(n => n.id === node.id ? {...n, data: {...n.data, label: e.target.value}} : n);
                                                setNodes(newNodes);
                                            }}
                                        />
                                    </div>

                                    {node.type === 'trigger' && (
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-[#86868b] uppercase">Frequency</label>
                                            <select 
                                                className="w-full bg-black border border-[#38383a] rounded-lg px-3 py-2 text-white text-sm focus:border-[#0A84FF] focus:outline-none"
                                                value={node.data.config?.cron || 'Daily'}
                                                onChange={e => {
                                                     const newNodes = nodes.map(n => n.id === node.id ? {...n, data: {...n.data, config: {cron: e.target.value}}} : n);
                                                     setNodes(newNodes);
                                                }}
                                            >
                                                <option>Hourly</option>
                                                <option>Daily</option>
                                                <option>Weekly</option>
                                                <option>Manual Trigger Only</option>
                                            </select>
                                        </div>
                                    )}

                                    {node.type === 'agent' && (
                                        <div className="space-y-1.5 relative">
                                            <div className="flex justify-between items-center">
                                                <label className="text-xs font-semibold text-[#86868b] uppercase">Instruction Prompt</label>
                                                {/* Variable Injector */}
                                                <div className="group relative">
                                                    <button className="text-[10px] text-[#0A84FF] hover:text-white flex items-center gap-1">
                                                        <Braces size={10} /> Insert Data
                                                    </button>
                                                    <div className="absolute right-0 top-full mt-1 w-48 bg-[#2c2c2e] border border-[#38383a] rounded shadow-xl hidden group-hover:block z-50 max-h-48 overflow-y-auto">
                                                        <div className="px-2 py-1 text-[9px] text-[#86868b] uppercase border-b border-[#38383a]">Upstream Nodes</div>
                                                        {availVars.map(v => (
                                                            <button 
                                                                key={v.id}
                                                                onClick={() => insertVariable(node.id, 'prompt', `${v.label}.output`)}
                                                                className="w-full text-left px-3 py-2 text-xs text-white hover:bg-[#0A84FF] truncate"
                                                            >
                                                                {v.label}
                                                            </button>
                                                        ))}
                                                        {availVars.length === 0 && <div className="p-2 text-xs text-[#86868b]">No previous nodes</div>}
                                                    </div>
                                                </div>
                                            </div>
                                            <textarea 
                                                className="w-full bg-black border border-[#38383a] rounded-lg px-3 py-2 text-white text-sm focus:border-[#0A84FF] focus:outline-none h-32 resize-none font-mono leading-relaxed"
                                                placeholder="What should the agent do?"
                                                value={node.data.config?.prompt || ''}
                                                onChange={e => {
                                                     const newNodes = nodes.map(n => n.id === node.id ? {...n, data: {...n.data, config: {...n.data.config, prompt: e.target.value}}} : n);
                                                     setNodes(newNodes);
                                                }}
                                            />
                                        </div>
                                    )}

                                    {node.type === 'tool' && (
                                        <div className="p-3 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs">
                                            This node executes <strong>{node.data.toolName}</strong>.
                                            <br/>Inputs are passed dynamically.
                                        </div>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                    
                    <div className="p-4 border-t border-[#38383a] text-xs text-[#86868b] text-center">
                        ID: {selectedNodeId}
                    </div>
                </div>
            )}

            {/* JSON Code Preview */}
            {showCode && (
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-12">
                    <div className="bg-[#1c1c1e] border border-[#38383a] rounded-xl w-full max-w-3xl h-full flex flex-col shadow-2xl">
                        <div className="p-4 border-b border-[#38383a] flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Code size={16} className="text-[#0A84FF]" />
                                <span className="text-sm font-medium text-white">playbook.json</span>
                            </div>
                            <button onClick={() => setShowCode(false)} className="text-[#86868b] hover:text-white">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-auto p-4 bg-[#0d0d0d]">
                            <pre className="text-xs font-mono text-[#30D158] whitespace-pre-wrap">
                                {JSON.stringify({
                                    name,
                                    costPerRun: currentCost,
                                    nodes: nodes.map(n => ({ id: n.id, type: n.type, data: n.data })),
                                    edges: edges.map(e => ({ source: e.source, target: e.target }))
                                }, null, 2)}
                            </pre>
                        </div>
                    </div>
                </div>
            )}

        </div>
    </div>
  );
};
