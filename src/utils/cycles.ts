import { FocusBlock, SessionConfig } from '../types';

/**
 * Generates a focus/break sequence where:
 * - Input = desired FOCUS minutes (breaks are added on top)
 * - The session ALWAYS ends with a focus block (no trailing break)
 * - All focus blocks sum exactly to focusMinutes
 * - totalStudyMinutes = focusMinutes + all break durations
 */
export function generateCycleConfig(focusMinutes: number): SessionConfig {
  const blocks: FocusBlock[] = [];

  if (focusMinutes < 10) focusMinutes = 10;
  if (focusMinutes > 240) focusMinutes = 240;

  let id = 1;
  const nextId = () => `block_${id++}`;

  const push = (
    type: FocusBlock['type'],
    durationMinutes: number,
    label: string,
  ) => {
    blocks.push({
      id: nextId(),
      type,
      durationMinutes: Math.max(1, Math.round(durationMinutes)),
      completed: false,
      label,
    });
  };

  // ─── Tier 1: ≤ 25 min foco ── sprint único, sem pausas ───────────────────
  if (focusMinutes <= 25) {
    push('FOCUS', focusMinutes, 'Foco Único');

  // ─── Tier 2: 26–55 min foco ── F → S → F ─────────────────────────────────
  } else if (focusMinutes <= 55) {
    const brk = Math.max(4, Math.round(focusMinutes * 0.10));
    const f1  = Math.round(focusMinutes / 2);
    push('FOCUS',       f1,                 'Foco Inicial');
    push('SHORT_BREAK', brk,               'Respiro Alfa');
    push('FOCUS',       focusMinutes - f1, 'Foco de Integração');

  // ─── Tier 3: 56–100 min foco ── F → S → F → S → F ───────────────────────
  } else if (focusMinutes <= 100) {
    const brk       = Math.max(5, Math.round(focusMinutes * 0.09));
    const blockSize = Math.round(focusMinutes / 3);
    push('FOCUS',       blockSize,                    'Foco Primário');
    push('SHORT_BREAK', brk,                          'Respiro Leve');
    push('FOCUS',       blockSize,                    'Foco de Fluxo');
    push('SHORT_BREAK', brk,                          'Alívio Cognitivo');
    push('FOCUS',       focusMinutes - 2 * blockSize, 'Foco de Consolidação');

  // ─── Tier 4: 101–165 min foco ── F → S → F → M → F → S → F ──────────────
  } else if (focusMinutes <= 165) {
    const shortBrk  = Math.max(5,  Math.round(focusMinutes * 0.05));
    const midBrk    = Math.max(12, Math.round(focusMinutes * 0.10));
    const blockSize = Math.round(focusMinutes / 4);
    push('FOCUS',       blockSize,                    'Foco Estágio 1');
    push('SHORT_BREAK', shortBrk,                     'Respiro Cognitivo');
    push('FOCUS',       blockSize,                    'Foco Estágio 2');
    push('LONG_BREAK',  midBrk,                       'Pausa de Meia Sessão');
    push('FOCUS',       blockSize,                    'Foco Estágio 3');
    push('SHORT_BREAK', shortBrk,                     'Respiro Cognitivo');
    push('FOCUS',       focusMinutes - 3 * blockSize, 'Foco Estágio 4');

  // ─── Tier 5: 166–240 min foco ── F → S → F → M → F → M → F → S → F ──────
  } else {
    const shortBrk  = Math.max(5,  Math.round(focusMinutes * 0.04));
    const midBrk    = Math.max(15, Math.round(focusMinutes * 0.08));
    const blockSize = Math.round(focusMinutes / 5);
    push('FOCUS',       blockSize,                    'Foco Estágio 1');
    push('SHORT_BREAK', shortBrk,                     'Respiro Cognitivo');
    push('FOCUS',       blockSize,                    'Foco Estágio 2');
    push('LONG_BREAK',  midBrk,                       'Pausa Ultradiana');
    push('FOCUS',       blockSize,                    'Foco Estágio 3');
    push('LONG_BREAK',  midBrk,                       'Pausa de Recarregamento');
    push('FOCUS',       blockSize,                    'Foco Estágio 4');
    push('SHORT_BREAK', shortBrk,                     'Respiro Cognitivo');
    push('FOCUS',       focusMinutes - 4 * blockSize, 'Foco Estágio 5');
  }

  const totalSessionMinutes = blocks.reduce((acc, b) => acc + b.durationMinutes, 0);
  return { totalStudyMinutes: totalSessionMinutes, calculatedBlocks: blocks };
}
