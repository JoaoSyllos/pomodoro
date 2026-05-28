export type TimerMode = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

export interface FocusBlock {
  id: string;
  type: TimerMode;
  durationMinutes: number; // in minutes
  completed: boolean;
  label: string;
}

export interface SessionConfig {
  totalStudyMinutes: number;
  calculatedBlocks: FocusBlock[];
}

export interface SessionHistory {
  id: string;
  timestamp: number; // Date.now()
  totalStudyMinutes: number;
  focusMinutesCompleted: number;
  completedBlocksCount: number;
  rating?: number; // 1-5 stars for focus quality
  notes?: string;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  estimatedSessions?: number;
  completedSessions: number;
}
