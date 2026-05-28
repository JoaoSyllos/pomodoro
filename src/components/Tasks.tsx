import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Check, Trash2, Target, PlusCircle, MinusCircle } from 'lucide-react';
import { Task } from '../types';

interface TasksProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;
}

export const Tasks: React.FC<TasksProps> = ({
  tasks,
  setTasks,
  activeTaskId,
  setActiveTaskId,
}) => {
  const [newTitle, setNewTitle] = useState('');

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newTask: Task = {
      id: `task_${Date.now()}`,
      title: newTitle.trim(),
      completed: false,
      estimatedSessions: 2,
      completedSessions: 0,
    };

    setTasks(prev => [...prev, newTask]);
    setNewTitle('');
    if (!activeTaskId) {
      setActiveTaskId(newTask.id);
    }
  };

  const toggleTask = (id: string) => {
    setTasks(prev =>
      prev.map(t => {
        if (t.id === id) {
          const completed = !t.completed;
          return { ...t, completed };
        }
        return t;
      })
    );
  };

  const deleteTask = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTasks(prev => prev.filter(t => t.id !== id));
    if (activeTaskId === id) {
      setActiveTaskId(null);
    }
  };

  const incrementSessions = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTasks(prev =>
      prev.map(t => {
        if (t.id === id) {
          const est = t.estimatedSessions || 1;
          return { ...t, estimatedSessions: est + 1 };
        }
        return t;
      })
    );
  };

  const decrementSessions = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTasks(prev =>
      prev.map(t => {
        if (t.id === id && t.estimatedSessions && t.estimatedSessions > 1) {
          return { ...t, estimatedSessions: t.estimatedSessions - 1 };
        }
        return t;
      })
    );
  };

  return (
    <div className="w-full flex flex-col gap-3.5 py-4" id="task-manager">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h3 className="text-xs font-semibold tracking-wider text-white/50 uppercase font-mono">
          Objetivos de Alta Concentração
        </h3>
        <span className="text-xs text-[#007AFF] font-mono">
          {tasks.filter(t => t.completed).length}/{tasks.length} concluídos
        </span>
      </div>

      <form onSubmit={addTask} className="flex gap-2 mb-2 w-full">
        <input
          type="text"
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="Tarefa para este bloco..."
          className="flex-1 text-sm bg-white/5 border border-white/10 text-[#F5F5F7] placeholder-white/30 rounded-xl px-4 py-2.5 outline-none focus:border-[#007AFF] transition-all duration-250"
          id="task-title-input"
        />
        <button
          type="submit"
          className="p-2.5 bg-white text-black hover:bg-[#F5F5F7] rounded-xl hover:scale-105 transition-all active:scale-95 flex items-center justify-center cursor-pointer"
          id="add-task-btn"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>
      </form>

      <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
        <AnimatePresence mode="popLayout">
          {tasks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-6 border border-dashed border-white/10 rounded-2xl bg-white/5"
              id="empty-tasks"
            >
              <Target className="w-6 h-6 text-white/25 mx-auto mb-1.5" />
              <p className="text-xs text-white/40">Defina o foco principal do ciclo</p>
            </motion.div>
          ) : (
            tasks.map(task => {
              const isActive = activeTaskId === task.id;
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  onClick={() => !task.completed && setActiveTaskId(task.id)}
                  className={`group relative flex items-center justify-between p-3.5 rounded-2xl cursor-pointer border transition-all duration-200 ${
                    task.completed
                      ? 'bg-white/5 border-white/5 opacity-50 h-14'
                      : isActive
                        ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-xl shadow-[#007AFF]/15 h-14'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-white h-14'
                  }`}
                  id={`task-item-${task.id}`}
                >
                  <div className="flex items-center gap-3 w-3/5">
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTask(task.id);
                      }}
                      className={`w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        task.completed
                          ? 'bg-emerald-500 text-white'
                          : isActive
                            ? 'border-2 border-white/70 hover:bg-white/20'
                            : 'border-2 border-white/20 hover:border-white'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    <div className="flex flex-col overflow-hidden">
                      <span className={`text-sm truncate select-none ${
                        task.completed 
                          ? 'text-white/30 line-through' 
                          : isActive 
                            ? 'text-white font-medium' 
                            : 'text-white/90'
                      }`}>
                        {task.title}
                      </span>
                      {isActive && !task.completed && (
                        <span className="text-[10px] text-white/80 font-medium font-mono">
                          Alvo de Foco Atual
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Pomodoro estimated blocks count */}
                    {!task.completed && (
                      <div className={`flex items-center gap-1.5 px-1.5 py-1 rounded-lg ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/5 text-white/60'
                      }`}>
                        <button
                          type="button"
                          onClick={(e) => decrementSessions(task.id, e)}
                          className="hover:scale-110 active:scale-95 cursor-pointer opacity-75 hover:opacity-100"
                        >
                          <MinusCircle className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-mono font-semibold select-none min-w-[24px] text-center">
                          {task.completedSessions}/{task.estimatedSessions || 1}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => incrementSessions(task.id, e)}
                          className="hover:scale-110 active:scale-95 cursor-pointer opacity-75 hover:opacity-100"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => deleteTask(task.id, e)}
                      className={`p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
                        isActive 
                          ? 'hover:bg-white/20 text-white/80 hover:text-white' 
                          : 'hover:bg-white/10 text-white/40 hover:text-rose-400'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
