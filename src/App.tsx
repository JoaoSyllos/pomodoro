import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Brain,
  Coffee,
  Timer,
  Sparkles,
  Undo,
  Volume2,
  CheckCircle2,
  Info,
} from "lucide-react";

import { FocusBlock, SessionConfig, SessionHistory, Task } from "./types";
import { generateCycleConfig } from "./utils/cycles";
import {
  playAscendingChime,
  playDescendingChime,
  playHapticClick,
} from "./utils/audio";

import { Timeline } from "./components/Timeline";
import { Tasks } from "./components/Tasks";
import { Stats } from "./components/Stats";
import { SoundSelector } from "./components/SoundSelector";

export default function App() {
  // 1. Core Config states
  const [studyTime, setStudyTime] = useState<number>(50); // Default to 50min
  const [sessionActive, setSessionActive] = useState<boolean>(false); // False = selection screen, True = running/active timer screen

  // 2. Active Session state
  const [cycleConfig, setCycleConfig] = useState<SessionConfig>(() =>
    generateCycleConfig(50),
  );
  const [currentBlockIndex, setCurrentBlockIndex] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [totalSecondsInBlock, setTotalSecondsInBlock] = useState<number>(0);

  // 3. User features (Tasks, history, stats, modal rating)
  const [tasks, setTasks] = useState<Task[]>(() => {
    const local = localStorage.getItem("focus_cycles_tasks");
    return local
      ? JSON.parse(local)
      : [
          {
            id: "focal_1",
            title: "Estudo Teórico Principal",
            completed: false,
            estimatedSessions: 1,
            completedSessions: 0,
          },
          {
            id: "focal_2",
            title: "Resolução de Exercícios Práticos",
            completed: false,
            estimatedSessions: 2,
            completedSessions: 0,
          },
        ];
  });
  const [activeTaskId, setActiveTaskId] = useState<string | null>("focal_1");

  const [history, setHistory] = useState<SessionHistory[]>(() => {
    const local = localStorage.getItem("focus_cycles_history");
    return local ? JSON.parse(local) : [];
  });

  // Tab navigation inside side utility panel
  const [utilityTab, setUtilityTab] = useState<
    "timeline" | "tasks" | "sounds" | "stats"
  >("timeline");

  // Rating Modal when a FOCUS cycle successfully completes
  const [completedBlockToRate, setCompletedBlockToRate] =
    useState<FocusBlock | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [note, setNote] = useState<string>("");

  // 4. Recalculate cycle previews on study time slides
  const cyclePreview = useMemo(() => {
    return generateCycleConfig(studyTime);
  }, [studyTime]);

  const currentBlock = useMemo<FocusBlock | undefined>(() => {
    return cycleConfig.calculatedBlocks[currentBlockIndex];
  }, [cycleConfig, currentBlockIndex]);

  // Sync state data to localStorage
  useEffect(() => {
    localStorage.setItem("focus_cycles_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("focus_cycles_history", JSON.stringify(history));
  }, [history]);

  // 5. Setup dynamic Timer Countdown tick
  useEffect(() => {
    let intervalId: any = null;

    if (isRunning && secondsRemaining > 0) {
      intervalId = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (isRunning && secondsRemaining <= 0) {
      handleBlockCompletion();
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isRunning, secondsRemaining]);

  // 6. Handle trigger session initialization
  const startSession = () => {
    playHapticClick();
    const config = generateCycleConfig(studyTime);
    setCycleConfig(config);
    setCurrentBlockIndex(0);

    const firstBlock = config.calculatedBlocks[0];
    setSecondsRemaining(firstBlock.durationMinutes * 60);
    setTotalSecondsInBlock(firstBlock.durationMinutes * 60);

    setSessionActive(true);
    setIsRunning(true);
    playAscendingChime();
  };

  // 7. Handle manual block skip
  const skipBlock = () => {
    playHapticClick();
    if (currentBlockIndex < cycleConfig.calculatedBlocks.length - 1) {
      const nextIdx = currentBlockIndex + 1;
      const nextBlk = cycleConfig.calculatedBlocks[nextIdx];
      setCurrentBlockIndex(nextIdx);
      setSecondsRemaining(nextBlk.durationMinutes * 60);
      setTotalSecondsInBlock(nextBlk.durationMinutes * 60);
      setIsRunning(false);
    } else {
      // Completed last block
      endSessionComplete();
    }
  };

  // 8. Handle current block reset
  const resetBlock = () => {
    playHapticClick();
    if (currentBlock) {
      setSecondsRemaining(currentBlock.durationMinutes * 60);
      setIsRunning(false);
    }
  };

  // 9. Stop entire session and return to configurator safely
  const stopSessionAndExit = () => {
    if (
      window.confirm(
        "Deseja interromper a sessão de foco atual? O progresso não salvo será perdido.",
      )
    ) {
      playHapticClick();
      setIsRunning(false);
      setSessionActive(false);
    }
  };

  // 10. Handle natural block conclusion
  const handleBlockCompletion = () => {
    setIsRunning(false);

    if (!currentBlock) return;

    // Play chime according to completed state
    if (currentBlock.type === "FOCUS") {
      playAscendingChime();

      // Update task session count
      if (activeTaskId) {
        setTasks((prev) =>
          prev.map((t) => {
            if (t.id === activeTaskId) {
              return { ...t, completedSessions: t.completedSessions + 1 };
            }
            return t;
          }),
        );
      }

      // Mark cycle block as completed
      const updatedBlocks = [...cycleConfig.calculatedBlocks];
      updatedBlocks[currentBlockIndex] = { ...currentBlock, completed: true };
      setCycleConfig({ ...cycleConfig, calculatedBlocks: updatedBlocks });

      // Pop the Rating Modal
      setCompletedBlockToRate(currentBlock);
    } else {
      // It was a REST block
      playDescendingChime();

      // Mark break block as completed
      const updatedBlocks = [...cycleConfig.calculatedBlocks];
      updatedBlocks[currentBlockIndex] = { ...currentBlock, completed: true };
      setCycleConfig({ ...cycleConfig, calculatedBlocks: updatedBlocks });

      // Automatically advance to next block if elements remain
      advanceToNextBlock();
    }
  };

  const advanceToNextBlock = () => {
    if (currentBlockIndex < cycleConfig.calculatedBlocks.length - 1) {
      const nextIdx = currentBlockIndex + 1;
      const nextBlk = cycleConfig.calculatedBlocks[nextIdx];
      setCurrentBlockIndex(nextIdx);
      setSecondsRemaining(nextBlk.durationMinutes * 60);
      setTotalSecondsInBlock(nextBlk.durationMinutes * 60);

      // Give the user a brief buffer or auto-play
      setIsRunning(true);
    } else {
      endSessionComplete();
    }
  };

  const endSessionComplete = () => {
    playAscendingChime();
    alert(
      "Parabéns! Você concluiu todos os ciclos programados de Foco Profundo. Seu cérebro concluiu a consolidação celular!",
    );
    setSessionActive(false);
    setIsRunning(false);
  };

  // Save rating and complete block step progression
  const submitRating = () => {
    if (!completedBlockToRate) return;

    const newRecord: SessionHistory = {
      id: `record_${Date.now()}`,
      timestamp: Date.now(),
      totalStudyMinutes: studyTime,
      focusMinutesCompleted: completedBlockToRate.durationMinutes,
      completedBlocksCount: 1,
      rating,
      notes: note.trim() || undefined,
    };

    setHistory((prev) => [...prev, newRecord]);

    // Reset modal states
    setCompletedBlockToRate(null);
    setRating(5);
    setNote("");

    // Advance block indices
    advanceToNextBlock();
  };

  const skipRating = () => {
    if (!completedBlockToRate) return;

    const newRecord: SessionHistory = {
      id: `record_${Date.now()}`,
      timestamp: Date.now(),
      totalStudyMinutes: studyTime,
      focusMinutesCompleted: completedBlockToRate.durationMinutes,
      completedBlocksCount: 1,
    };

    setHistory((prev) => [...prev, newRecord]);
    setCompletedBlockToRate(null);
    setRating(5);
    setNote("");

    advanceToNextBlock();
  };

  const clearHistory = () => {
    if (
      window.confirm(
        "Tem certeza de que deseja expirar todos os dados salvos em seu gráfico de foco?",
      )
    ) {
      setHistory([]);
    }
  };

  // Formatting helpers
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, "0")}:${String(remainingSecs).padStart(2, "0")}`;
  };

  // Dynamic visual circular statistics
  const progressRatio =
    totalSecondsInBlock > 0 ? secondsRemaining / totalSecondsInBlock : 1;
  const strokeDashoffset = 2 * Math.PI * 110 * (1 - progressRatio);

  return (
    <div
      className="min-h-screen bg-[#000000] text-[#F5F5F7] font-sans antialiased selection:bg-[#007AFF] selection:text-white"
      id="root-app-container"
    >
      {/* Dynamic ambient background glow that references actual focus state */}
      <div className="absolute top-0 inset-x-0 h-[500px] bg-gradient-to-b from-[#1C1C1E]/60 via-transparent to-transparent pointer-events-none -z-10" />

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-12 flex flex-col min-h-screen justify-between relative">
        {/* Navigation Bar */}
        <header
          className="flex items-center justify-between pb-6 border-b border-white/5 w-full"
          id="main-navigation"
        >
          <div className="flex items-center gap-3">
            {sessionActive && (
              <button
                onClick={stopSessionAndExit}
                className="text-xs font-semibold px-4 py-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-[#FF453A] flex items-center gap-1.5 cursor-pointer"
                id="header-stop-btn"
              >
                <Undo className="w-3.5 h-3.5" /> Configurador
              </button>
            )}
          </div>
        </header>

        {/* Dynamic Transition States */}
        <main className="flex-1 flex flex-col items-center justify-center my-6 md:my-10 w-full">
          <AnimatePresence mode="wait">
            {!sessionActive ? (
              /* SCREEN 1: STUDY TIME CONFIGURATOR */
              <motion.div
                key="config-screen"
                initial={{ opacity: 0, scale: 0.98, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -15 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-2xl flex flex-col gap-6"
                id="block-allocator-config"
              >
                {/* Visual Header */}
                <div className="text-center flex flex-col items-center gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-[#007AFF] bg-[#007AFF]/10 border border-[#007AFF]/20 px-3.5 py-1 rounded-full uppercase font-mono">
                    Pomodoro
                  </span>
                  <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#F5F5F7] font-display mt-1">
                    Quanto tempo você tem disponível?
                  </h2>
                  <p className="text-sm text-white/50 max-w-md">
                    Selecione o tempo total disponível, pausas já inclusas.
                    Distribuímos automaticamente os ciclos de foco profundo
                    e descanso dentro desse período.
                  </p>
                </div>

                {/* Adjuster Module */}
                <div className="p-6 md:p-8 rounded-3xl bg-[#1C1C1E]/80 border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex flex-col gap-8 backdrop-blur-md">
                  {/* Digital Meter */}
                  <div className="text-center flex flex-col items-center">
                    <span className="text-6xl md:text-7xl font-bold font-mono tracking-tight text-white select-none">
                      {studyTime}
                      <span className="text-xl md:text-2xl font-light text-white/40 ml-1">
                        min
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-white/40 uppercase tracking-widest font-mono mt-1">
                      Duração Total da Sessão
                    </span>
                  </div>

                  {/* Slider Control */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-white/40 font-mono">
                      <span>Mín: 10m</span>
                      <span className="text-[#007AFF]">
                        Ideais ultradianas: 50m — 90m
                      </span>
                      <span>Máx: 240m</span>
                    </div>
                    <div className="relative group w-full flex items-center">
                      <input
                        type="range"
                        min="10"
                        max="240"
                        step="5"
                        value={studyTime}
                        onChange={(e) => {
                          playHapticClick();
                          setStudyTime(Number(e.target.value));
                        }}
                        className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#007AFF] py-1"
                        id="target-time-slider"
                      />
                    </div>

                    {/* Pre-calibrated Quick Buttons */}
                    <div
                      className="grid grid-cols-4 gap-2 mt-4"
                      id="quick-preset-buttons"
                    >
                      {[25, 50, 90, 120].map((mins) => {
                        const isSel = studyTime === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              playHapticClick();
                              setStudyTime(mins);
                            }}
                            className={`py-2 px-1 rounded-xl border text-xs font-semibold tracking-tight transition-all cursor-pointer ${
                              isSel
                                ? "bg-[#007AFF] border-[#007AFF] text-white shadow-lg shadow-[#007AFF]/25"
                                : "bg-white/5 hover:bg-white/10 border-white/10 text-white/70"
                            }`}
                            id={`preset-${mins}-btn`}
                          >
                            {mins} Minutos
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Calculations Preview (Automatic Rest Calculation Breakdown) */}
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <h4 className="text-[11px] font-bold text-white/70 uppercase tracking-widest font-mono">
                        Pausas Automáticas Calculadas
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      {/* Study Blocks count */}
                      <div className="flex flex-col gap-0.5 bg-white/5 p-2.5 rounded-xl border border-white/5">
                        <span className="text-white/40 font-mono text-[10px]">
                          Foco
                        </span>
                        <span className="font-semibold text-[#F5F5F7] font-mono">
                          {cyclePreview.calculatedBlocks.filter(
                            (b) => b.type === "FOCUS",
                          ).length}{" "}
                          Ciclos (
                          {cyclePreview.calculatedBlocks
                            .filter((b) => b.type === "FOCUS")
                            .reduce((acc, b) => acc + b.durationMinutes, 0)}
                          m)
                        </span>
                      </div>

                      {/* Breaks count */}
                      <div className="flex flex-col gap-0.5 bg-white/5 p-2.5 rounded-xl border border-white/5">
                        <span className="text-white/40 font-mono text-[10px]">
                          Pausas
                        </span>
                        <span className="font-semibold text-[#007AFF] font-mono">
                          {
                            cyclePreview.calculatedBlocks.filter(
                              (b) => b.type !== "FOCUS",
                            ).length
                          }{" "}
                          Intervalos (
                          {cyclePreview.calculatedBlocks
                            .filter((b) => b.type !== "FOCUS")
                            .reduce(
                              (acc, curr) => acc + curr.durationMinutes,
                              0,
                            )}
                          m)
                        </span>
                      </div>

                      {/* Total Duration with rests */}
                      <div className="col-span-2 lg:col-span-1 flex flex-col gap-0.5 bg-white/5 p-2.5 rounded-xl border border-white/5">
                        <span className="text-white/40 font-mono text-[10px]">
                          Duração Total
                        </span>
                        <span className="font-semibold text-white font-mono">
                          {studyTime} minutos
                        </span>
                      </div>
                    </div>

                    {/* Sequential Explanation text */}
                    <p className="text-xs text-white/50 leading-relaxed pt-2 border-t border-white/5">
                      Seus {studyTime}m serão divididos em{" "}
                      <span className="font-semibold text-white">
                        {cyclePreview.calculatedBlocks
                          .filter((b) => b.type === "FOCUS")
                          .reduce((acc, b) => acc + b.durationMinutes, 0)}
                        m de Foco Puro
                      </span>{" "}
                      e{" "}
                      <span className="font-semibold text-[#007AFF]">
                        {cyclePreview.calculatedBlocks
                          .filter((b) => b.type !== "FOCUS")
                          .reduce((acc, b) => acc + b.durationMinutes, 0)}
                        m de Descanso
                      </span>{" "}
                      para consolidação das sinapses e regulação dopaminérgica.
                    </p>
                  </div>

                  {/* Submit Button */}
                  <button
                    onClick={startSession}
                    className="w-full py-4 rounded-2xl bg-[#F5F5F7] hover:bg-white text-black font-semibold transition-all flex items-center justify-center gap-2 shadow-[0_8px_30px_rgba(255,255,255,0.08)] cursor-pointer text-sm tracking-wide md:text-base active:scale-[0.99]"
                    id="trigger-focus-btn"
                  >
                    Iniciar Ciclo de Foco Profundo
                  </button>
                </div>

                {/* Cognitive tips footer */}
                <div className="text-center text-xs text-white/40 flex items-center justify-center gap-1 bg-white/5 py-2.5 rounded-full border border-white/5 max-w-md mx-auto">
                  <Info className="w-3.5 h-3.5 text-[#007AFF]" />
                  <span>
                    Use fones de ouvido para melhor imersão sensorial.
                  </span>
                </div>
              </motion.div>
            ) : (
              /* SCREEN 2: ACTIVE TIMER DISPLAY WITH UTILITIES SIDEBAR */
              <motion.div
                key="timer-screen"
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.4 }}
                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start"
                id="active-timer-dashboard"
              >
                {/* LEFT BLOCK: THE CIRCULAR PROGRESS TILES & TIMER */}
                <div className="lg:col-span-7 flex flex-col gap-6 items-center">
                  <div className="w-full bg-[#1C1C1E]/80 border border-white/10 rounded-3xl p-6 md:p-8 flex flex-col items-center gap-8 shadow-[0_12px_45px_rgba(0,0,0,0.85)] relative overflow-hidden backdrop-blur-md">
                    {/* Background state accent colored glow */}
                    <div
                      className={`absolute top-0 inset-x-0 h-1.5 transition-colors duration-500 shadow-md ${
                        currentBlock?.type === "FOCUS"
                          ? "bg-[#007AFF]"
                          : currentBlock?.type === "SHORT_BREAK"
                            ? "bg-emerald-500"
                            : "bg-indigo-500"
                      }`}
                    />

                    {/* Status header badge */}
                    <div className="flex flex-col items-center gap-1 mt-2">
                      <span
                        className={`text-[10px] font-bold tracking-widest uppercase font-mono px-3.5 py-1 rounded-full border transition-all duration-300 ${
                          currentBlock?.type === "FOCUS"
                            ? "bg-[#007AFF]/10 text-[#007AFF] border-[#007AFF]/25"
                            : "bg-emerald-950/40 text-emerald-400 border-emerald-500/20"
                        }`}
                      >
                        {currentBlock?.type === "FOCUS"
                          ? "Foco Profundo Ativo"
                          : "Ciclo de Recuperação"}
                      </span>
                      <h3 className="text-xl font-bold tracking-tight text-[#F5F5F7] font-display mt-1">
                        {currentBlock?.label || "Ciclo de Foco"}
                      </h3>
                      {activeTaskId && currentBlock?.type === "FOCUS" && (
                        <p className="text-xs text-white/40 max-w-xs text-center truncate italic">
                          Foco em:{" "}
                          {tasks.find((t) => t.id === activeTaskId)?.title}
                        </p>
                      )}
                    </div>

                    {/* Countdown Progress Circle */}
                    <div
                      className="relative w-64 h-64 flex items-center justify-center animate-pulse-subtle"
                      id="countdown-framer-circle"
                    >
                      {/* SVG Canvas for precise vector line stroke */}
                      <svg className="absolute w-full h-full transform -rotate-90">
                        {/* Semi-translucent track */}
                        <circle
                          cx="128"
                          cy="128"
                          r="110"
                          fill="transparent"
                          stroke="rgba(255, 255, 255, 0.08)"
                          strokeWidth="6"
                        />
                        {/* Interactive trace path */}
                        <circle
                          cx="128"
                          cy="128"
                          r="110"
                          fill="transparent"
                          stroke={
                            currentBlock?.type === "FOCUS"
                              ? "#007AFF"
                              : currentBlock?.type === "SHORT_BREAK"
                                ? "#10b981"
                                : "#6366f1"
                          }
                          strokeWidth="7"
                          strokeDasharray={2 * Math.PI * 110}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-all duration-1000 ease-linear"
                          strokeLinecap="round"
                        />
                      </svg>

                      {/* Display digital numbers inside circle */}
                      <div className="flex flex-col items-center justify-center select-none z-10">
                        <span className="text-6xl font-semibold font-mono tracking-tighter text-[#F5F5F7] leading-none">
                          {formatTime(secondsRemaining)}
                        </span>
                        <span className="text-[10px] text-white/50 font-bold tracking-wider font-mono uppercase mt-3">
                          {currentBlock?.type === "FOCUS"
                            ? "Trabalho"
                            : "Descanso"}
                        </span>
                      </div>

                      {/* Audio sound activity feedback */}
                      {isRunning && (
                        <div className="absolute right-12 bottom-12 p-2 bg-[#007AFF] text-white rounded-full scale-90 z-10 animate-bounce">
                          <Volume2 className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Control Buttons */}
                    <div className="flex items-center gap-4 mt-2">
                      {/* Rest/Reset Block button */}
                      <button
                        onClick={resetBlock}
                        className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all cursor-pointer active:scale-95 flex items-center justify-center"
                        title="Reiniciar Bloco Atual"
                        id="reset-block-btn"
                      >
                        <RotateCcw className="w-5 h-5 stroke-[2]" />
                      </button>

                      {/* Play / Pause Toggle block */}
                      <button
                        onClick={() => {
                          playHapticClick();
                          setIsRunning(!isRunning);
                        }}
                        className={`p-5 rounded-2xl transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center ${
                          isRunning
                            ? "bg-white hover:bg-[#F5F5F7] text-black shadow-xl shadow-white/5"
                            : "bg-[#007AFF] hover:bg-[#0062D6] text-white shadow-xl shadow-[#007AFF]/25"
                        }`}
                        id="toggle-timer-btn"
                      >
                        {isRunning ? (
                          <Pause className="w-6 h-6 fill-black" />
                        ) : (
                          <Play className="w-6 h-6 fill-white translate-x-[1px]" />
                        )}
                      </button>

                      {/* Skip to next focus/break block */}
                      <button
                        onClick={skipBlock}
                        className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all cursor-pointer active:scale-95 flex items-center justify-center"
                        title="Pular Bloco"
                        id="skip-block-btn"
                      >
                        <SkipForward className="w-5 h-5 stroke-[2]" />
                      </button>
                    </div>

                    {/* Adaptive notification note */}
                    <div className="text-center text-[11px] text-white/40 font-mono mt-1">
                      Ciclo {currentBlockIndex + 1} de{" "}
                      {cycleConfig.calculatedBlocks.length} calculado
                      sequencialmente
                    </div>
                  </div>

                  {/* Exit session quick control panel */}
                  <div className="w-full flex items-center justify-between p-4 px-5 bg-[#1C1C1E]/70 border border-white/10 rounded-2xl text-xs backdrop-blur-sm">
                    <span className="text-white/50 font-medium">
                      Restante no ciclo total:
                    </span>
                    <span className="font-mono text-[#F5F5F7] font-semibold">
                      {Math.ceil(secondsRemaining / 60) +
                        cycleConfig.calculatedBlocks
                          .slice(currentBlockIndex + 1)
                          .reduce((acc, curr) => acc + curr.durationMinutes, 0)}
                      m total restantes
                    </span>
                  </div>
                </div>

                {/* RIGHT BLOCK: THE CONTROL utilities CARDS (TIMELINE / TASKS / LOGS) */}
                <div className="lg:col-span-5 flex flex-col gap-5 w-full">
                  {/* Apple iOS-Style Utility Tabs Container */}
                  <div className="bg-[#1C1C1E]/80 border border-white/10 rounded-3xl p-5 shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex flex-col gap-4 backdrop-blur-md">
                    {/* Horizontal Pill navigators */}
                    <div
                      className="p-1.5 bg-white/5 rounded-xl grid grid-cols-4 gap-1 border border-white/5"
                      id="utility-nav-bar"
                    >
                      {/* Timeline Panel button */}
                      <button
                        onClick={() => {
                          playHapticClick();
                          setUtilityTab("timeline");
                        }}
                        className={`py-2 text-[10px] md:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer ${
                          utilityTab === "timeline"
                            ? "bg-[#007AFF] text-white shadow-sm"
                            : "text-white/50 hover:text-white"
                        }`}
                        id="tab-toggle-timeline"
                      >
                        Fluxo
                      </button>

                      {/* Tasks panel button */}
                      <button
                        onClick={() => {
                          playHapticClick();
                          setUtilityTab("tasks");
                        }}
                        className={`py-2 text-[10px] md:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer ${
                          utilityTab === "tasks"
                            ? "bg-[#007AFF] text-white shadow-sm"
                            : "text-white/50 hover:text-white"
                        }`}
                        id="tab-toggle-tasks"
                      >
                        Objetivos
                      </button>

                      {/* Sounds panel button */}
                      <button
                        onClick={() => {
                          playHapticClick();
                          setUtilityTab("sounds");
                        }}
                        className={`py-2 text-[10px] md:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer ${
                          utilityTab === "sounds"
                            ? "bg-[#007AFF] text-white shadow-sm"
                            : "text-white/50 hover:text-white"
                        }`}
                        id="tab-toggle-sounds"
                      >
                        Áudios
                      </button>

                      {/* Stats panel button */}
                      <button
                        onClick={() => {
                          playHapticClick();
                          setUtilityTab("stats");
                        }}
                        className={`py-2 text-[10px] md:text-xs font-semibold rounded-lg transition-all text-center cursor-pointer ${
                          utilityTab === "stats"
                            ? "bg-[#007AFF] text-white shadow-sm"
                            : "text-white/50 hover:text-white"
                        }`}
                        id="tab-toggle-stats"
                      >
                        Métricas
                      </button>
                    </div>

                    {/* Active tab content switcher */}
                    <div className="mt-2" id="tab-active-canvas">
                      <AnimatePresence mode="wait">
                        {utilityTab === "timeline" && (
                          <motion.div
                            key="timeline-tab"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Timeline
                              blocks={cycleConfig.calculatedBlocks}
                              currentBlockIndex={currentBlockIndex}
                              isRunning={isRunning}
                            />
                          </motion.div>
                        )}

                        {utilityTab === "tasks" && (
                          <motion.div
                            key="tasks-tab"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Tasks
                              tasks={tasks}
                              setTasks={setTasks}
                              activeTaskId={activeTaskId}
                              setActiveTaskId={setActiveTaskId}
                            />
                          </motion.div>
                        )}

                        {utilityTab === "sounds" && (
                          <motion.div
                            key="sounds-tab"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.2 }}
                          >
                            <SoundSelector isPlaying={isRunning} />
                          </motion.div>
                        )}

                        {utilityTab === "stats" && (
                          <motion.div
                            key="stats-tab"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Stats
                              history={history}
                              clearHistory={clearHistory}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Productivity quote card */}
                  <div className="flex gap-3.5 p-4 rounded-2xl bg-[#1C1C1E]/40 text-white/80 text-xs items-start leading-relaxed border border-white/5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
                    <Brain className="w-5 h-5 text-[#007AFF] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#F5F5F7]">
                        Conselhos de Neuroplasticidade:
                      </span>
                      {currentBlock?.type === "FOCUS"
                        ? " Mantenha fones ativos filtrando ruídos periféricos. Evite alternar de aba para proteger os canais atencionais do lobo frontal."
                        : " Durante a pausa, evite mídias sociais ou telas. Caminhe, tome água ou olhe pela janela para esvaziar naturalmente o córtex parietal."}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Modal: Rate Focus Session Overlay */}
        <AnimatePresence>
          {completedBlockToRate && (
            <div
              className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4"
              id="rating-overlay-container"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 250 }}
                className="w-full max-w-md bg-[#1C1C1E] rounded-3xl p-6 md:p-8 border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.9)] flex flex-col gap-6"
                id="block-rating-modal"
              >
                {/* Modal Title */}
                <div className="text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-2">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[#F5F5F7] font-display">
                    Ciclo Concluído!
                  </h3>
                  <p className="text-xs text-white/40 font-mono text-center">
                    COMPLETOU: {completedBlockToRate.durationMinutes} MINUTOS DE
                    FOCO PURO
                  </p>
                </div>

                {/* Star rating list */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-white/50 text-center uppercase tracking-wider font-mono">
                    Como foi sua concentração?
                  </span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    {[1, 2, 3, 4, 5].map((stars) => {
                      const isActive = rating >= stars;
                      return (
                        <button
                          key={stars}
                          type="button"
                          onClick={() => {
                            playHapticClick();
                            setRating(stars);
                          }}
                          className={`w-10 h-10 rounded-xl border text-sm font-bold font-mono transition-all cursor-pointer flex items-center justify-center ${
                            isActive
                              ? "bg-[#007AFF] border-[#007AFF] text-white shadow-md"
                              : "bg-white/5 hover:bg-white/10 border-white/10 text-white/50"
                          }`}
                          id={`star-${stars}-rating`}
                        >
                          {stars}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[10px] text-white/40 text-center mt-1 font-mono">
                    {rating === 1
                      ? "Extremamente distraído"
                      : rating === 2
                        ? "Bastante distraído"
                        : rating === 3
                          ? "Concentração moderada"
                          : rating === 4
                            ? "Boa concentração"
                            : "Foco absoluto (Estado de Fluxo)"}
                  </div>
                </div>

                {/* Entry Note tags */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider font-mono">
                    O que você conquistou? (Opcional)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ex: li 12 páginas, resolvi 5 questões..."
                    className="w-full text-xs bg-white/5 border border-white/10 text-[#F5F5F7] rounded-xl px-3.5 py-2.5 outline-none focus:border-[#007AFF] transition-all"
                    id="rating-note-input"
                  />
                </div>

                {/* Submissions button */}
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <button
                    type="button"
                    onClick={skipRating}
                    className="py-3 rounded-xl border border-white/10 text-xs text-white/60 font-semibold hover:bg-white/5 active:scale-95 transition-all cursor-pointer"
                    id="skip-rating-btn"
                  >
                    Pular Nota
                  </button>
                  <button
                    type="button"
                    onClick={submitRating}
                    className="py-3 rounded-xl bg-white hover:bg-[#F5F5F7] text-xs text-black font-semibold shadow-md active:scale-95 transition-all cursor-pointer"
                    id="submit-rating-btn"
                  >
                    Salvar & Ir para Pausa
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Brand footer */}
        <footer className="text-center text-[11px] text-white/40 border-t border-white/5 pt-6 mt-6 pb-2">
          <span>
            FocusCycles — Projetado sob preceitos de ergonomia cognitiva e
            design minimalista Apple de alta precisão. 2026.
          </span>
        </footer>
      </div>
    </div>
  );
}
