/** Defines deterministic system ordering and applies one simulation phase tick. */
import type { SimClock } from './clock.ts';
import { advancePhase } from './clock.ts';
import { assertStateInvariants } from './state/invariants.ts';
import type { FarmState } from './state/types.ts';

/** Shared canonical system order constant used across tick calculations. */
export const CANONICAL_SYSTEM_ORDER = [
  'clock',
  'climate',
  'events',
  'scheduler',
  'agronomy',
  'livestock',
  'apiary',
  'machinery',
  'labor',
  'markets',
  'supplyShocks',
  'competitors',
  'finance',
  'scoring',
  'observation',
] as const;

/** Named tick system name variant used across tick. */
export type TickSystemName = (typeof CANONICAL_SYSTEM_ORDER)[number];

/** Structured tick system context exchanged between tick callers. */
export interface TickSystemContext extends Readonly<Record<string, unknown>> {
  readonly completedClock: SimClock;
}

/** Named tick system variant used across tick. */
export type TickSystem = {
  readonly name: Exclude<TickSystemName, 'clock'>;
  readonly run: (state: FarmState, context: TickSystemContext) => FarmState;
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
  const systemContext: TickSystemContext = {
    ...context,
    completedClock: state.clock,
  };
  let current: FarmState = {
    ...state,
    clock: advancePhase(state.clock),
  };
  for (const system of systems) {
    current = system.run(current, systemContext);
  }
  assertStateInvariants(current);
  return current;
}

/** Checks that simulation systems run in the required deterministic order. */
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
