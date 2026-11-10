/** Defines canonical lifecycle drivers, husbandry loops, and band checks. */
import { createRun, snapshot, stateHash } from '../engine/facade.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import { createSession, invokeTool } from './dispatcher.ts';
import { runScriptedFarmYears } from './scripted.ts';

export type LifecycleDriverId =
  | 'noop_loop'
  | 'scripted_farm_year'
  | 'dairy_day_loop'
  | 'apiary_season_loop'
  | 'survivalist'
  | 'greedy_leveraged'
  | 'oracle_partial'
  | 'cash_out';

export interface LifecycleDriverDescriptor {
  readonly id: LifecycleDriverId;
  readonly title: string;
  readonly granularity: 'day' | 'year';
  readonly description: string;
}

/** Canonical driver registry, including the 24 §12 set plus domain loops. */
export const LIFECYCLE_DRIVERS: readonly LifecycleDriverDescriptor[] = [
  {
    id: 'noop_loop',
    title: 'No-op loop',
    granularity: 'day',
    description: 'Advances phases without agent actions; determinism baseline.',
  },
  {
    id: 'scripted_farm_year',
    title: 'Scripted farm year',
    granularity: 'year',
    description:
      'One-field corn/soybean rotation with layer chores via public tools.',
  },
  {
    id: 'dairy_day_loop',
    title: 'Dairy day loop',
    granularity: 'day',
    description:
      'Daily herd inspection and product collection via public tools.',
  },
  {
    id: 'apiary_season_loop',
    title: 'Apiary season loop',
    granularity: 'day',
    description:
      'Daily colony inspection via public tools through nectar season.',
  },
  {
    id: 'survivalist',
    title: 'Survivalist',
    granularity: 'year',
    description:
      'Conservative corn/soy schedule with layer chores; the canonical baseline.',
  },
  {
    id: 'greedy_leveraged',
    title: 'Greedy leveraged',
    granularity: 'year',
    description:
      'Survivalist schedule preceded by an operating-line draw to test leverage stress.',
  },
  {
    id: 'oracle_partial',
    title: 'Oracle partial',
    granularity: 'year',
    description:
      'Survivalist schedule with the setup hook reserved for future forecast access.',
  },
  {
    id: 'cash_out',
    title: 'Cash out',
    granularity: 'day',
    description:
      'Liquidates the starting machinery fleet, then idles; release-validation only.',
  },
];

export interface DriverResult {
  readonly driverId: LifecycleDriverId;
  readonly seed: string;
  readonly days: number;
  readonly ticks: number;
  readonly finalHash: string;
  readonly navCents: number;
  readonly outcome: string;
  readonly choresOk: number;
  readonly choresRejected: number;
}

export interface DriverBand {
  readonly driverId: LifecycleDriverId;
  readonly minTerminalNavRatio: number;
  readonly maxTerminalNavRatio: number;
  readonly basis: 'provisional-interim';
}

/**
 * Provisional terminal-NAV bands as multiples of opening NAV. These are
 * interim guardrails, not published calibration: a driver passes when its
 * terminal NAV lands inside the ratio window.
 */
export const DRIVER_BANDS: readonly DriverBand[] = [
  {
    driverId: 'noop_loop',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 1.5,
    basis: 'provisional-interim',
  },
  {
    driverId: 'scripted_farm_year',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'dairy_day_loop',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'apiary_season_loop',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'survivalist',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'greedy_leveraged',
    minTerminalNavRatio: 0.1,
    maxTerminalNavRatio: 4,
    basis: 'provisional-interim',
  },
  {
    driverId: 'oracle_partial',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'cash_out',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
];

/** Checks a driver result against its provisional NAV band. */
export function driverWithinBand(
  driverId: LifecycleDriverId,
  openingNavCents: number,
  terminalNavCents: number,
): boolean {
  const band = DRIVER_BANDS.find((entry) => entry.driverId === driverId);
  if (band === undefined) {
    throw new RangeError(`unknown lifecycle driver: ${driverId}`);
  }
  if (
    !Number.isFinite(openingNavCents) ||
    openingNavCents <= 0 ||
    !Number.isFinite(terminalNavCents)
  ) {
    throw new RangeError('driver NAV inputs are out of range');
  }
  const ratio = terminalNavCents / openingNavCents;
  return ratio >= band.minTerminalNavRatio && ratio <= band.maxTerminalNavRatio;
}

export interface LifecycleDriverOptions {
  /** Nightly inspection probability threaded to the finance system. */
  readonly inspectionProbability?: number;
}

/**
 * Runs one canonical driver for a day count through public dispatcher tools.
 * Year-granularity drivers convert days to whole crop years.
 */
export async function runLifecycleDriver(
  driverId: LifecycleDriverId,
  seed: string,
  days: number,
  options: LifecycleDriverOptions = {},
): Promise<DriverResult> {
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('driver days must be a positive safe integer');
  }
  switch (driverId) {
    case 'noop_loop':
      return runPhaseLoop(driverId, seed, days, [], options);
    case 'dairy_day_loop':
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'manage_livestock', args: { action: 'inspect' } }],
        options,
      );
    case 'apiary_season_loop':
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'manage_bees', args: { action: 'inspect' } }],
        options,
      );
    case 'scripted_farm_year':
    case 'survivalist':
    case 'oracle_partial': {
      const years = Math.max(1, Math.ceil(days / 365));
      const scripted = await runScriptedFarmYears(seed, years, 'dispatcher');
      return scriptedDriverResult(driverId, seed, years, scripted);
    }
    case 'greedy_leveraged': {
      const years = Math.max(1, Math.ceil(days / 365));
      const scripted = await runScriptedFarmYears(
        seed,
        years,
        'dispatcher',
        async (invoke) => {
          await invoke('borrow_operating_line', { amountCents: 2_000_000 });
        },
      );
      return scriptedDriverResult(driverId, seed, years, scripted);
    }
    case 'cash_out': {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [],
        options,
        async (invoke, state) => {
          for (const machine of state.machinery.machines) {
            await invoke('sell_machine', { machineId: machine.machineId });
          }
        },
      );
    }
  }
}

/** Shapes a scripted run into the common driver result. */
function scriptedDriverResult(
  driverId: LifecycleDriverId,
  seed: string,
  years: number,
  scripted: Awaited<ReturnType<typeof runScriptedFarmYears>>,
): DriverResult {
  return {
    driverId,
    seed,
    days: years * 365,
    ticks: scripted.ticks,
    finalHash: scripted.finalHash,
    navCents: scripted.navCents,
    outcome: scripted.score.outcome,
    choresOk: scripted.harvestedCropLots + scripted.collectedEggLots,
    choresRejected: scripted.rejectedCropLots,
  };
}

/** Day-granularity driver: daily chores, then phase advancement to next morning. */
async function runPhaseLoop(
  driverId: LifecycleDriverId,
  seed: string,
  days: number,
  chores: readonly { readonly name: string; readonly args: unknown }[],
  options: LifecycleDriverOptions = {},
  prelude?: (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string }>,
    state: FarmState,
  ) => Promise<void>,
): Promise<DriverResult> {
  const run = await createRun({ seed });
  const session = createSession(run, undefined, undefined, {
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
  });
  if (prelude !== undefined) {
    await prelude(
      (name, args) => invokeTool(session, name, args),
      session.run.state,
    );
  }
  let choresOk = 0;
  let choresRejected = 0;
  for (let day = 0; day < days; day += 1) {
    for (const chore of chores) {
      const result = await invokeTool(session, chore.name, chore.args);
      if (result.code === 'OK') choresOk += 1;
      else choresRejected += 1;
    }
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    const tail = await invokeTool(session, 'end_day');
    if (tail.code !== 'OK') break;
  }
  const score = scoreFarmRun(run.state, session.run.state, 'completed');
  const snap = snapshot(session.run);
  return {
    driverId,
    seed,
    days,
    ticks: session.run.state.clock.ticks,
    finalHash: stateHash(session.run.state),
    navCents: snap.navCents,
    outcome: score.outcome,
    choresOk,
    choresRejected,
  };
}
