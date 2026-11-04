import { uniform } from '../core/rng.ts';

export interface GameEvent {
  readonly id: string;
  readonly day: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
}

const EVENT_CATALOG: readonly Omit<GameEvent, 'day'>[] = [
  {
    id: 'drought',
    severity: 'high',
    affectedSystems: ['agronomy', 'livestock'],
  },
  { id: 'frost', severity: 'medium', affectedSystems: ['agronomy'] },
  {
    id: 'breakdown',
    severity: 'medium',
    affectedSystems: ['machinery', 'scheduler'],
  },
  { id: 'price_spike', severity: 'low', affectedSystems: ['markets'] },
];

/** Rolls per-tick hazards and returns triggered events. */
export function rollEvents(
  seed: string,
  day: number,
  phase: string,
  pYear: number,
): GameEvent[] {
  const pTick = 1 - (1 - pYear) ** (1 / 1460);
  const triggered: GameEvent[] = [];
  for (let i = 0; i < EVENT_CATALOG.length; i += 1) {
    const entry = EVENT_CATALOG[i];
    if (entry === undefined) continue;
    const u = uniform(seed, 'events', day, phase, i);
    if (u < pTick) {
      triggered.push({ ...entry, day });
    }
  }
  return triggered;
}
