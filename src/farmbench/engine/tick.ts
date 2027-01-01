/** Defines deterministic system ordering and applies one simulation phase tick.
 *
 * Purpose: the single choke point for phase advancement — every caller runs the
 * same canonical order and, when an expected set is supplied, the exact same set.
 * Owner: engine/tick.ts. Sync: keep CANONICAL_SYSTEM_ORDER, standardSystemNames in
 * systems.ts, and the facade/dispatcher assemblies consistent.
 */
import type { SimClock } from './clock.ts';
import { advancePhase } from './clock.ts';
import { closePeriod } from './ledger.ts';
import { pruneNoticeHistory } from './notice-retention.ts';
import {
  assertStateInvariants,
  assertSummaryInvariants,
} from './state/invariants.ts';
import { assertNoticeStableIdReemission } from './state/invariants-notice-dedup.ts';
import type { FarmState } from './state/types.ts';

// Extended notice-dedup diagnostics; the cheap summary tier below always runs.
const FARMBENCH_VALIDATE_SUMMARY =
  process.env['FARMBENCH_VALIDATE_SUMMARY'] === '1';

// @lat: [[design-decisions#Design decisions#Comparability contracts]]
// @lat: [[simulation#Simulation core#Tick ordering]]
/**
 * Fixed execution order of the seventeen tick slots.
 *
 * `clock` is reserved: `runTick` advances it before any system runs. `scoring`
 * and `observation` are reserved reporting passes with no tick-system factory.
 * The remaining thirteen slots are the live tick systems and are the exact set
 * `standardSystemNames`/`createStandardSystems` build on the production path.
 *
 * Producer-before-consumer contract: `fieldConditions` settles field weather,
 * soil water and `trafficable` before `scheduler` reads them in the same tick.
 */
export const CANONICAL_SYSTEM_ORDER = [
  'clock',
  'climate',
  'events',
  'fieldConditions',
  'scheduler',
  'agronomy',
  'livestock',
  'apiary',
  'aquaculture',
  'machinery',
  'labor',
  'markets',
  'supplyShocks',
  'competitors',
  'finance',
  'scoring',
  'observation',
] as const;

/** Union of the fixed tick slots; sync with CANONICAL_SYSTEM_ORDER. */
export type TickSystemName = (typeof CANONICAL_SYSTEM_ORDER)[number];

/** Structured tick system context exchanged between tick callers. */
export interface TickSystemContext extends Readonly<Record<string, unknown>> {
  readonly completedClock: SimClock;
  /** Seed threaded to systems that draw per-tick randomness. */
  readonly seed?: string;
}

/** A phase-runner bound to one non-clock slot (`clock` is advanced by runTick). */
export type TickSystem = {
  readonly name: Exclude<TickSystemName, 'clock'>;
  readonly run: (state: FarmState, context: TickSystemContext) => FarmState;
};

const SYSTEM_INDEX = new Map<TickSystemName, number>(
  CANONICAL_SYSTEM_ORDER.map((name, index) => [name, index]),
);

/** Structured run-tick options exchanged between tick callers. */
export interface RunTickOptions {
  /** Full invariant hub after the tick; defaults to true.
   *
   * Pass false only from benchmark harnesses (e.g. tick-bench) that accept the
   * Night-close validation cadence: the O(state) hub scan is the expensive
   * part. The cheap summary tier always runs, whatever this flag says. */
  readonly validate?: boolean;
  /** Explicit opt-out of the exact-set guard for isolated unit-tick harnesses.
   *
   * A caller that supplies systems without an `expected` name list is running
   * a partial physics subset by design (tests, micro-benchmarks). Without this
   * flag a non-empty system set must supply `expected`, so a forgotten or
   * trimmed set can never silently change run physics. */
  readonly allowPartialSystems?: boolean;
  /** Pinned grain-handling catalog for the post-tick invariant hub, when known. */
  readonly grainHandling?: import('../catalog/grain-handling.ts').GrainHandlingCatalog;
}

// @lat: [[architecture#Architecture#Rulesets and comparability]]
// @lat: [[architecture#Architecture#Run lifecycle#Run creation and phase ticking]]
/** Advances the clock, runs registered systems in canonical order, then checks invariants.
 *
 * When expected is supplied, the caller's system set must match it exactly (same
 * names, no subsets): silent physics divergence between no-op, provider, and
 * shock/competitor runs is a comparability break, so it throws instead.
 */
export function runTick(
  state: FarmState,
  systems: readonly TickSystem[] = [],
  context: Readonly<Record<string, unknown>> = {},
  expected?: readonly TickSystemName[],
  options: RunTickOptions = {},
): FarmState {
  if (expected !== undefined) {
    assertSameSystemSet(systems, expected);
  } else if (systems.length > 0 && options.allowPartialSystems !== true) {
    throw new TypeError(
      'tick systems must supply an expected system set; pass allowPartialSystems for a benchmark-only subset',
    );
  }
  validateSystemOrder(systems);
  const completedClock = state.clock;
  const systemContext: TickSystemContext = {
    ...context,
    completedClock,
  };
  let current: FarmState = {
    ...state,
    clock: advancePhase(state.clock),
  };
  const validate = options.validate ?? true;
  const validateContext =
    options.grainHandling === undefined
      ? undefined
      : { grainHandling: options.grainHandling };
  for (const system of systems) {
    current = system.run(current, systemContext);
  }
  if (completedClock.phase === 'night') {
    current = pruneNoticeHistory(current);
  }
  // A crop year closes once its final Night pass has committed. `completedClock`
  // is the phase that just ran, so its year is the one rolling over; seal its
  // income/expense into retained earnings and refuse later postings for it.
  if (current.clock.yearIndex > completedClock.yearIndex) {
    const closedYears = current.ledger.closedYears ?? [];
    if (!closedYears.includes(completedClock.yearIndex)) {
      current = {
        ...current,
        ledger: closePeriod(
          current.ledger,
          completedClock,
          `Period close ${completedClock.yearIndex}`,
        ),
      };
    }
  }
  // Always run the cheap summary tier: a day-phase mutation (cash/ledger
  // drift, unsafe counter) must be rejected on the tick that introduced it,
  // not deferred to the next Night close. The full hub stays on the
  // Night-close/validateAlways cadence below because it is O(state).
  assertSummaryInvariants(current);
  if (FARMBENCH_VALIDATE_SUMMARY) {
    // Check notices that declare an explicit event key; regex-stripping `-N`
    // from every id would misread legitimate `uniqueNoticeId` collision
    // suffixes as re-emission drift.
    const checkedKeys = new Set<string>();
    for (const notice of current.notices) {
      const eventKey = notice.eventKey;
      if (eventKey === undefined || checkedKeys.has(eventKey)) continue;
      checkedKeys.add(eventKey);
      assertNoticeStableIdReemission(eventKey, current.notices);
    }
  }
  if (validate) {
    assertStateInvariants(current, validateContext);
  }
  return current;
}

/** Checks that a tick runs exactly the expected system set: no subsets, no extras.
 *
 * Compares by system name so differently-configured instances of the same slot
 * (e.g. climate overrides, shock hooks) still satisfy the contract.
 */
export function assertSameSystemSet(
  systems: readonly TickSystem[],
  expected: readonly TickSystemName[],
): void {
  const actual: readonly TickSystemName[] = systems.map(
    (system) => system.name,
  );
  const missing = expected.filter((name) => !actual.includes(name));
  const extra = actual.filter((name) => !expected.includes(name));
  if (missing.length > 0 || extra.length > 0) {
    throw new TypeError(
      `tick systems must match the expected set exactly; missing [${missing.join(', ')}], extra [${extra.join(', ')}]`,
    );
  }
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
