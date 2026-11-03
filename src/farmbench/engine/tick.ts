import { advancePhase } from './clock.ts';
import { assertStateInvariants } from './state/invariants.ts';
import type { FarmState } from './state/types.ts';

export const CANONICAL_SYSTEM_ORDER = [
  'clock',
  'events',
  'scheduler',
  'agronomy',
  'livestock',
  'apiary',
  'machinery',
  'labor',
  'markets',
  'finance',
  'scoring',
  'observation',
] as const;

export type TickSystemName = (typeof CANONICAL_SYSTEM_ORDER)[number];

export type TickSystem = {
  readonly name: Exclude<TickSystemName, 'clock'>;
  readonly run: (
    state: FarmState,
    context: Readonly<Record<string, unknown>>,
  ) => FarmState;
};

const SYSTEM_INDEX = new Map<TickSystemName, number>(
  CANONICAL_SYSTEM_ORDER.map((name, index) => [name, index]),
);

/** Advances the clock, runs registered systems in canonical order, then checks invariants. */
export function runTick(
  state: FarmState,
  systems: readonly TickSystem[] = [],
  context: Readonly<Record<string, unknown>> = {},
): FarmState {
  validateSystemOrder(systems);
  let current: FarmState = {
    ...state,
    clock: advancePhase(state.clock),
  };
  for (const system of systems) {
    current = system.run(current, context);
  }
  assertStateInvariants(current);
  return current;
}

function validateSystemOrder(systems: readonly TickSystem[]): void {
  let previous = -1;
  const seen = new Set<string>();
  for (const system of systems) {
    const index = SYSTEM_INDEX.get(system.name);
    if (index === undefined || (system.name as string) === 'clock') {
      throw new TypeError(`unknown tick system: ${system.name}`);
    }
    if (seen.has(system.name)) {
      throw new TypeError(`duplicate tick system: ${system.name}`);
    }
    if (index <= previous) {
      throw new TypeError(
        `tick systems must follow canonical order; ${system.name} is out of order`,
      );
    }
    seen.add(system.name);
    previous = index;
  }
}
