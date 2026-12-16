// @lat: [[machinery-labor#Machinery, labor, and stores#Hiring, morale, and comp]]
/** Crew morale helpers shared without pulling in the labour engine graph. */

export type MoraleBand = 'engaged' | 'steady' | 'strained' | 'quit-risk';

export function moraleBand(morale: number): MoraleBand {
  if (morale >= 70) return 'engaged';
  if (morale >= 45) return 'steady';
  if (morale >= 20) return 'strained';
  return 'quit-risk';
}

export function resignationRisk(fatigue: number, payLate: boolean): number {
  const base = fatigue / 100;
  return payLate ? Math.min(1, base + 0.25) : base;
}
