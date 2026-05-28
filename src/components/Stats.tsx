import React from 'react';
import { motion } from 'motion/react';
import { Flame, Clock, Award, History, RotateCcw, Smile } from 'lucide-react';
import { SessionHistory } from '../types';

interface StatsProps {
  history: SessionHistory[];
  clearHistory: () => void;
}

export const Stats: React.FC<StatsProps> = ({ history, clearHistory }) => {
  // Calculations
  const totalMinutes = history.reduce((acc, curr) => acc + curr.focusMinutesCompleted, 0);
  const totalCompletedBlocks = history.reduce((acc, curr) => acc + curr.completedBlocksCount, 0);

  // Calculate Streak
  const computeStreak = (historyList: SessionHistory[]): number => {
    if (historyList.length === 0) return 0;
    
    // Extricate unique dates (YYYY-MM-DD)
    const dates = Array.from(
      new Set(
        historyList.map(h => {
          const date = new Date(h.timestamp);
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        })
      )
    ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()); // Latest first

    let streak = 0;
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    // If latest record is not today or yesterday, streak is broken (0)
    if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
      return 0;
    }

    streak = 1;
    for (let i = 0; i < dates.length - 1; i++) {
      const d1 = new Date(dates[i]);
      const d2 = new Date(dates[i + 1]);
      const diffTime = Math.abs(d1.getTime() - d2.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        streak++;
      } else if (diffDays > 1) {
        break; // streak interrupted
      }
    }
    return streak;
  };

  const currentStreak = computeStreak(history);

  // Focus level average rating
  const ratedSessions = history.filter(h => h.rating !== undefined);
  const avgRating = ratedSessions.length > 0 
    ? ratedSessions.reduce((acc, curr) => acc + (curr.rating || 0), 0) / ratedSessions.length 
    : 0;

  return (
    <div className="w-full flex flex-col gap-4 py-4" id="stats-dashboard">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h3 className="text-xs font-semibold tracking-wider text-white/50 uppercase font-mono">
          Métricas de Performance
        </h3>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="text-xs text-rose-400 font-mono hover:underline flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            id="clear-stats-btn"
          >
            <RotateCcw className="w-3 h-3" /> Limpar Histórico
          </button>
        )}
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-2 gap-3" id="stats-bento-grid">
        {/* Streak */}
        <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex flex-col justify-between h-28">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-orange-400">Frequência</span>
            <div className="p-1.5 bg-orange-500/20 rounded-lg text-orange-300">
              <Flame className="w-3.5 h-3.5 fill-orange-500 stroke-none" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-semibold tracking-tight text-[#F5F5F7] font-mono">
              {currentStreak}
            </span>
            <span className="text-[10px] text-orange-400/80">
              {currentStreak === 1 ? 'Dia seguido' : 'Dias seguidos'}
            </span>
          </div>
        </div>

        {/* Total Time */}
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between h-28">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/60">Tempo de Foco</span>
            <div className="p-1.5 bg-white/10 rounded-lg text-white/80">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-semibold tracking-tight text-[#F5F5F7] font-mono">
              {totalMinutes} <span className="text-xs font-normal text-white/40">min</span>
            </span>
            <span className="text-[10px] text-white/40">Soma acumulada hoje</span>
          </div>
        </div>

        {/* Cycles */}
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between h-28">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/60">Blocos Concluídos</span>
            <div className="p-1.5 bg-white/10 rounded-lg text-white/80">
              <Award className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-semibold tracking-tight text-[#F5F5F7] font-mono">
              {totalCompletedBlocks}
            </span>
            <span className="text-[10px] text-white/40">Ciclos de foco produtivo</span>
          </div>
        </div>

        {/* Average Focus Rating */}
        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col justify-between h-28">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-indigo-400">Pontuação de Foco</span>
            <div className="p-1.5 bg-indigo-500/20 rounded-lg text-indigo-300">
              <Smile className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-semibold tracking-tight text-[#F5F5F7] font-mono">
              {avgRating > 0 ? avgRating.toFixed(1) : '—'} <span className="text-xs font-normal text-white/40">/ 5</span>
            </span>
            {/* Visual level bar indicator */}
            <div className="w-full bg-[#1C1C1E] h-1.5 rounded-full overflow-hidden mt-1 flex">
              <div 
                className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${(avgRating / 5) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* History Log */}
      <div className="mt-2 flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-white/50 font-mono flex items-center gap-1">
          <History className="w-3.5 h-3.5" /> Histórico Recente
        </h4>
        <div className="max-h-[140px] overflow-y-auto pr-1 flex flex-col gap-1.5">
          {history.length === 0 ? (
            <p className="text-xs text-white/40 text-center py-4 italic border border-dashed border-white/5 rounded-2xl bg-white/5">
              Nenhuma sessão registrada hoje.
            </p>
          ) : (
            history.slice().reverse().map((h) => {
              const date = new Date(h.timestamp);
              const formattedTime = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')} - ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
              
              return (
                <div 
                  key={h.id} 
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs font-mono"
                  id={`history-item-${h.id}`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-white/40 text-[10px]">{formattedTime}</span>
                    <span className="font-semibold text-white/90">
                      Foco de {h.focusMinutesCompleted} minutos
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-white/40">
                      {h.completedBlocksCount} ciclos
                    </span>
                    {h.rating && (
                      <span className="bg-[#007AFF]/10 text-[#007AFF] px-1.5 py-0.5 rounded-md font-semibold text-[10px] border border-[#007AFF]/25">
                        {h.rating}★
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
