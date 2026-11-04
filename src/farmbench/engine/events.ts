import { uniform } from '../core/rng.ts';
import type { EventsCatalog } from '../catalog/schemas.ts';
import type { EventState } from './state/types.ts';
import type { TickSystem } from './tick.ts';

export interface GameEvent {
  readonly id: string;
  readonly day: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
}

export function isEventActive(
  events: readonly EventState[],
  eventId: string,
  tick: number,
): boolean {
  return events.some(
    (event) =>
      event.eventId === eventId &&
      event.startTick <= tick &&
      tick < event.expiresAtTick,
  );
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
  yearIndex = 0,
): GameEvent[] {
  const pTick = 1 - (1 - pYear) ** (1 / 1460);
  const triggered: GameEvent[] = [];
  const eventPhase = `${yearIndex}:${phase}`;
  for (let i = 0; i < EVENT_CATALOG.length; i += 1) {
    const entry = EVENT_CATALOG[i];
    if (entry === undefined) continue;
    const u = uniform(seed, 'events', day, eventPhase, i);
    if (u < pTick) {
      triggered.push({ ...entry, day });
    }
  }
  return triggered;
}

/** Resolves catalogued event hazards at each completed phase tick. */
export function createEventSystem(catalog: EventsCatalog): TickSystem {
  return {
    name: 'events',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const clock = context.completedClock;
      const eventPhase = `${clock.yearIndex}:${clock.phase}`;
      const triggered: EventState[] = [];
      const targetMachineId = state.machinery.machines[0]?.machineId;
      for (const [index, definition] of catalog.events.entries()) {
        const tickProbability =
          1 - (1 - definition.annual_probability) ** (1 / 1460);
        if (
          uniform(seed, 'events', clock.day, eventPhase, index) >=
            tickProbability
        ) {
          continue;
        }
        const event: EventState = {
          id: `EV-${clock.yearIndex}-${clock.day}-${clock.phase}-${definition.id}`,
          eventId: definition.id,
          name: definition.name,
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          startTick: clock.ticks,
          expiresAtTick: clock.ticks + definition.duration_ticks,
          severity: definition.severity,
          affectedSystems: definition.affected_systems,
          ...(definition.id === 'breakdown' && targetMachineId !== undefined
            ? { targetMachineId }
            : {}),
        };
        triggered.push(event);
      }

      if (triggered.length === 0) {
        return state;
      }

      const brokenMachines = new Set(
        triggered
          .map((event) => event.targetMachineId)
          .filter((machineId): machineId is string => machineId !== undefined),
      );
      return {
        ...state,
        events: [...state.events, ...triggered],
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            brokenMachines.has(machine.machineId)
              ? { ...machine, condition: 0 }
              : machine,
          ),
        },
        notices: [
          ...state.notices,
          ...triggered.map((event) => ({
            id: `NOTICE-${event.id}`,
            day: event.day,
            phase: event.phase,
            code: `EVENT_${event.eventId.toUpperCase()}`,
            message: `${event.name} event (${event.severity})`,
          })),
        ],
      };
    },
  };
}
