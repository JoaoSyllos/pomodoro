import { FocusBlock, SessionConfig } from '../types';

/**
 * Generates a focus/break sequence where:
 * - The session ALWAYS ends with a focus block (no trailing break)
 * - Breaks appear only between focus blocks
 * - Short breaks ≈ 9% of total; halftime breaks ≈ 9% for medium / 8% for long sessions
 * - All block durations sum exactly to totalSessionMinutes
 */
export function generateCycleConfig(totalSessionMinutes: number): SessionConfig {
  const blocks: FocusBlock[] = [];

  if (totalSessionMinutes < 12) totalSessionMinutes = 12;
  if (totalSessionMinutes > 360) totalSessionMinutes = 360;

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

  // ─── Tier 1: ≤ 30 min ── single sprint, sem pausas ───────────────────────
  if (totalSessionMinutes <= 30) {
    push('FOCUS', totalSessionMinutes, 'Foco Único');

  // ─── Tier 2: 31–70 min ── F → pausa → F ─────────────────────────────────
  } else if (totalSessionMinutes <= 70) {
    const brk = Math.max(4, Math.round(totalSessionMinutes * 0.09));
    const totalFocus = totalSessionMinutes - brk;
    const f1 = Math.round(totalFocus / 2);

    push('FOCUS',       f1,              'Foco Inicial');
    push('SHORT_BREAK', brk,             'Respiro Alfa');
    push('FOCUS',       totalFocus - f1, 'Foco de Integração');

  // ─── Tier 3: 71–130 min ── F → S → F → S → F ────────────────────────────
  } else if (totalSessionMinutes <= 130) {
    const brk = Math.max(5, Math.round(totalSessionMinutes * 0.08));
    const totalFocus = totalSessionMinutes - 2 * brk;
    const blockSize = Math.round(totalFocus / 3);

    push('FOCUS',       blockSize,              'Foco Primário');
    push('SHORT_BREAK', brk,                    'Respiro Leve');
    push('FOCUS',       blockSize,              'Foco de Fluxo');
    push('SHORT_BREAK', brk,                    'Alívio Cognitivo');
    push('FOCUS',       totalFocus - 2 * blockSize, 'Foco de Consolidação');

  // ─── Tier 4: 131–210 min ── F → S → F → M → F → S → F ───────────────────
  } else if (totalSessionMinutes <= 210) {
    const shortBrk = Math.max(5,  Math.round(totalSessionMinutes * 0.05));
    const midBrk   = Math.max(12, Math.round(totalSessionMinutes * 0.09));
    const totalFocus = totalSessionMinutes - 2 * shortBrk - midBrk;
    const blockSize = Math.round(totalFocus / 4);

    push('FOCUS',       blockSize,               'Foco Estágio 1');
    push('SHORT_BREAK', shortBrk,                'Respiro Cognitivo');
    push('FOCUS',       blockSize,               'Foco Estágio 2');
    push('LONG_BREAK',  midBrk,                  'Pausa de Meia Sessão');
    push('FOCUS',       blockSize,               'Foco Estágio 3');
    push('SHORT_BREAK', shortBrk,                'Respiro Cognitivo');
    push('FOCUS',       totalFocus - 3 * blockSize, 'Foco Estágio 4');

  // ─── Tier 5: 211–360 min ── F → S → F → M → F → M → F → S → F ──────────
  } else {
    const shortBrk = Math.max(5,  Math.round(totalSessionMinutes * 0.04));
    const midBrk   = Math.max(15, Math.round(totalSessionMinutes * 0.08));
    const totalFocus = totalSessionMinutes - 2 * shortBrk - 2 * midBrk;
    const blockSize = Math.round(totalFocus / 5);

    push('FOCUS',       blockSize,               'Foco Estágio 1');
    push('SHORT_BREAK', shortBrk,                'Respiro Cognitivo');
    push('FOCUS',       blockSize,               'Foco Estágio 2');
    push('LONG_BREAK',  midBrk,                  'Pausa Ultradiana');
    push('FOCUS',       blockSize,               'Foco Estágio 3');
    push('LONG_BREAK',  midBrk,                  'Pausa de Recarregamento');
    push('FOCUS',       blockSize,               'Foco Estágio 4');
    push('SHORT_BREAK', shortBrk,                'Respiro Cognitivo');
    push('FOCUS',       totalFocus - 4 * blockSize, 'Foco Estágio 5');
  }

  return { totalStudyMinutes: totalSessionMinutes, calculatedBlocks: blocks };
}
