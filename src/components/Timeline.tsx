import React from 'react';
import { motion } from 'motion/react';
import { Play, Coffee, Brain, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { FocusBlock } from '../types';

interface TimelineProps {
  blocks: FocusBlock[];
  currentBlockIndex: number;
  isRunning: boolean;
}

export const Timeline: React.FC<TimelineProps> = ({
  blocks,
  currentBlockIndex,
  isRunning,
}) => {
  return (
    <div className="w-full flex flex-col gap-3 py-4" id="focus-cycle-timeline">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h3 className="text-xs font-semibold tracking-wider text-white/50 uppercase font-mono">
          Sequência de Foco & Restauração
        </h3>
        <span className="text-[11px] font-mono text-[#007AFF] bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
          {blocks.length} Blocos Calculados
        </span>
      </div>

      <div className="relative pl-6 flex flex-col gap-4 mt-2">
        {/* Continuous vertical timeline connector line */}
        <div className="absolute left-2.5 top-3 bottom-3 w-[1.5px] bg-white/10 -translate-x-1/2 rounded" />

        {blocks.map((block, idx) => {
          const isActive = idx === currentBlockIndex;
          const isCompleted = idx < currentBlockIndex || block.completed;
          const isPending = idx > currentBlockIndex && !block.completed;

          let iconColor = 'bg-white/5 text-white/40 border border-white/5';
          let textColor = 'text-white/40';
          let borderStyle = 'border-transparent';
          let Icon = Brain;

          if (block.type === 'FOCUS') {
            Icon = Brain;
          } else if (block.type === 'SHORT_BREAK') {
            Icon = Coffee;
          } else {
            Icon = ShieldAlert;
          }

          if (isActive) {
            borderStyle = isRunning 
              ? 'border-[#007AFF] ring-2 ring-[#007AFF]/30' 
              : 'border-white/20 ring-1 ring-white/10';
            iconColor = block.type === 'FOCUS'
              ? 'bg-[#007AFF] text-white'
              : 'bg-indigo-950/80 text-indigo-400 border border-indigo-500/30';
            textColor = 'text-[#F5F5F7] font-medium';
          } else if (isCompleted) {
            iconColor = 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/20';
            textColor = 'text-white/30 line-through decoration-white/10';
          } else {
            // Pending
            textColor = 'text-white/60';
          }

          return (
            <motion.div
              key={block.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className={`relative flex items-center justify-between p-3.5 rounded-2xl transition-all duration-200 ${
                isActive 
                  ? 'bg-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.5)] border border-white/10' 
                  : 'bg-transparent hover:bg-white/5'
              }`}
              id={`timeline-block-${block.id}`}
            >
              {/* Timeline dot overlay */}
              <div
                className={`absolute left-0 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isActive
                    ? 'scale-110'
                    : 'scale-90'
                }`}
                style={{ marginLeft: '-14px' }}
              >
                {isCompleted ? (
                  <div className="bg-emerald-500 rounded-full p-0.5 text-white">
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                  </div>
                ) : (
                  <div className={`w-3.5 h-3.5 rounded-full transition-all duration-300 ${
                    isActive 
                      ? block.type === 'FOCUS'
                        ? 'bg-[#007AFF] ring-4 ring-[#007AFF]/30 animate-pulse'
                        : 'bg-indigo-500 ring-4 ring-indigo-500/30 animate-pulse'
                      : 'bg-white/20'
                  }`} />
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl transition-all duration-300 ${iconColor} ${borderStyle}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className={`text-sm transition-colors duration-200 ${textColor}`}>
                    {block.label}
                  </span>
                  <span className="text-[11px] text-white/30 font-mono">
                    {block.type === 'FOCUS' 
                      ? 'Foco Concentrado' 
                      : block.type === 'SHORT_BREAK' 
                        ? 'Respiro Mental' 
                        : 'Consolidação de Memória'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isActive && isRunning && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#007AFF] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#007AFF]"></span>
                  </span>
                )}
                <span className={`text-xs font-semibold font-mono px-2 py-1 rounded transition-colors duration-300 ${
                  isActive ? 'bg-[#007AFF] text-white' : 'bg-white/5 text-white/65'
                }`}>
                  {block.durationMinutes}m
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
