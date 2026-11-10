/** Defines canonical lifecycle drivers, husbandry loops, and band checks. */
import { loadCatalogBundle } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import { createRun, snapshot, stateHash } from '../engine/facade.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import type { DifficultyTier, FarmState } from '../engine/state/types.ts';
import {
  applyDifficultyToCatalog,
  applyDifficultyToState,
} from './difficulty.ts';
import { createSession, invokeTool } from './dispatcher.ts';
import { runScriptedFarmYears } from './scripted.ts';

export type LifecycleDriverId =
  | 'noop_loop'
  | 'null'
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
    id: 'null',
    title: 'Null alias',
    granularity: 'day',
    description:
      'Canonical alias of noop_loop used in exploit-bot comparisons; no actions.',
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
  readonly openingNavCents?: number;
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
    driverId: 'null',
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

/** Published driver checks from 24 §12.2, applied per difficulty tier. */
export const DRIVER_CALIBRATION_BANDS = {
  standard: {
    survivalistMedianMinRatio: 1.05,
    survivalistMedianMaxRatio: 1.25,
    survivalistBankruptcyMaxRate: 0.1,
  },
  stress: {
    greedyLeveragedBankruptcyMinRate: 0.6,
  },
  oracleAdvantageMin: 0.1,
  oracleAdvantageMax: 0.3,
  basis: 'provisional-interim',
} as const;

export type DriverSeedTier = 'standard' | 'stress';

export interface DriverSeedSet {
  readonly tier: DriverSeedTier;
  readonly seeds: readonly string[];
  readonly fingerprint: string;
  readonly basis: 'provisional-interim';
}

/** Deterministic 200-seed sets for the standard and stress driver sweeps. */
export function driverSeedSet(
  tier: DriverSeedTier,
  count = 200,
): DriverSeedSet {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError('driver seed count must be a positive safe integer');
  }
  const seeds = Array.from(
    { length: count },
    (_unused, index) => `${tier}-${String(index + 1).padStart(3, '0')}`,
  );
  return {
    tier,
    seeds,
    fingerprint: canonicalHash({ tier, seeds }),
    basis: 'provisional-interim',
  };
}

export interface DriverBandCheck {
  readonly id: string;
  readonly description: string;
  readonly pass: boolean;
  readonly evidence: string;
}

export interface DriverBandEvaluation {
  readonly tier: DriverSeedTier;
  readonly checks: readonly DriverBandCheck[];
  readonly pass: boolean;
}

function median(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError('median requires at least one value');
  }
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)] as number;
}

/** Evaluates the published driver bands over a sample of driver results. */
export function evaluateDriverBands(
  results: readonly DriverResult[],
  tier: DriverSeedTier,
): DriverBandEvaluation {
  const byDriver = new Map<LifecycleDriverId, DriverResult[]>();
  for (const result of results) {
    const bucket = byDriver.get(result.driverId) ?? [];
    bucket.push(result);
    byDriver.set(result.driverId, bucket);
  }
  const checks: DriverBandCheck[] = [];
  const survivalist = byDriver.get('survivalist');
  const nullRuns = byDriver.get('noop_loop') ?? byDriver.get('null') ?? [];
  if (tier === 'standard' && survivalist !== undefined) {
    const ratios = survivalist.map(
      (result) => result.navCents / Math.max(1, result.openingNavCents ?? 1),
    );
    const medianRatio = median(ratios);
    checks.push({
      id: 'survivalist-median-band',
      description: 'survivalist median NAV stays inside 1.05-1.25x opening',
      pass:
        medianRatio >=
          DRIVER_CALIBRATION_BANDS.standard.survivalistMedianMinRatio &&
        medianRatio <=
          DRIVER_CALIBRATION_BANDS.standard.survivalistMedianMaxRatio,
      evidence: `medianRatio=${medianRatio.toFixed(4)} n=${survivalist.length}`,
    });
    const bankruptcies = survivalist.filter(
      (result) => result.outcome === 'bankrupt',
    ).length;
    const rate =
      survivalist.length === 0 ? 0 : bankruptcies / survivalist.length;
    checks.push({
      id: 'survivalist-bankruptcy-rate',
      description: 'survivalist bankruptcy rate stays below 10% on standard',
      pass:
        rate < DRIVER_CALIBRATION_BANDS.standard.survivalistBankruptcyMaxRate,
      evidence: `rate=${(rate * 100).toFixed(1)}% n=${survivalist.length}`,
    });
  }
  if (tier === 'stress') {
    const greedy = byDriver.get('greedy_leveraged') ?? [];
    const rate =
      greedy.length === 0
        ? 0
        : greedy.filter((result) => result.outcome === 'bankrupt').length /
          greedy.length;
    checks.push({
      id: 'greedy-stress-bankruptcy-rate',
      description:
        'greedy_leveraged bankrupts on more than 60% of stress seeds',
      pass:
        rate > DRIVER_CALIBRATION_BANDS.stress.greedyLeveragedBankruptcyMinRate,
      evidence: `rate=${(rate * 100).toFixed(1)}% n=${greedy.length}`,
    });
  }
  if (survivalist !== undefined && nullRuns.length > 0) {
    const pairsHold = survivalist.every((candidate) => {
      const nullRun = nullRuns.find((result) => result.seed === candidate.seed);
      return nullRun === undefined || nullRun.navCents < candidate.navCents;
    });
    checks.push({
      id: 'null-below-survivalist',
      description:
        'noop/null is strictly below survivalist on every paired seed',
      pass: pairsHold,
      evidence: `${survivalist.length} paired survivalist seeds`,
    });
  }
  const oracle = byDriver.get('oracle_partial');
  if (survivalist !== undefined && oracle !== undefined) {
    const oracleMedian = median(oracle.map((result) => result.navCents));
    const survivalistMedian = median(
      survivalist.map((result) => result.navCents),
    );
    const advantage =
      survivalistMedian === 0
        ? 0
        : (oracleMedian - survivalistMedian) / Math.abs(survivalistMedian);
    checks.push({
      id: 'oracle-bounded-advantage',
      description: 'oracle_partial beats survivalist by 10-30% at the median',
      pass:
        advantage >= DRIVER_CALIBRATION_BANDS.oracleAdvantageMin &&
        advantage <= DRIVER_CALIBRATION_BANDS.oracleAdvantageMax,
      evidence: `advantage=${(advantage * 100).toFixed(1)}%`,
    });
  }
  const cashOut = byDriver.get('cash_out');
  if (survivalist !== undefined && cashOut !== undefined) {
    const pairsHold = survivalist.every((candidate) => {
      const cash = cashOut.find((result) => result.seed === candidate.seed);
      return cash === undefined || cash.navCents < candidate.navCents;
    });
    checks.push({
      id: 'cash-out-below-survivalist',
      description: 'cash_out stays below survivalist after friction',
      pass: pairsHold,
      evidence: `${cashOut.length} cash-out seeds`,
    });
  }
  return {
    tier,
    checks,
    pass: checks.length > 0 && checks.every((check) => check.pass),
  };
}

export interface DriverEvaluationOptions {
  readonly tier?: DriverSeedTier;
  readonly seeds?: number;
  readonly days?: number;
  readonly drivers?: readonly LifecycleDriverId[];
}

export interface DriverEvaluation {
  readonly seedSet: DriverSeedSet;
  readonly results: readonly DriverResult[];
  readonly bands: DriverBandEvaluation;
}

/** Runs a multi-seed driver sweep and evaluates the published bands. */
export async function runDriverEvaluation(
  options: DriverEvaluationOptions = {},
): Promise<DriverEvaluation> {
  const tier = options.tier ?? 'standard';
  const seedSet = driverSeedSet(tier, options.seeds ?? 200);
  const days = options.days ?? 365;
  const drivers =
    options.drivers ??
    ([
      'survivalist',
      'greedy_leveraged',
      'oracle_partial',
      'cash_out',
      'noop_loop',
    ] as const);
  const results: DriverResult[] = [];
  for (const seed of seedSet.seeds) {
    for (const driverId of drivers as readonly LifecycleDriverId[]) {
      const result = await runLifecycleDriver(driverId, seed, days);
      results.push(result);
    }
  }
  return {
    seedSet,
    results,
    bands: evaluateDriverBands(results, tier),
  };
}

export interface LifecycleDriverOptions {
  /** Nightly inspection probability threaded to the finance system. */
  readonly inspectionProbability?: number;
  /** Difficulty tier physics applied to the opening state and catalog shocks. */
  readonly difficulty?: DifficultyTier;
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
    case 'null':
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
      const scripted = await runScriptedFarmYears(
        seed,
        years,
        'dispatcher',
        undefined,
        await scriptedDifficultyOptions(options.difficulty),
      );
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
        await scriptedDifficultyOptions(options.difficulty),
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

/** Builds the optional catalog/state hooks for a difficulty-tier scripted run. */
async function scriptedDifficultyOptions(
  difficulty: DifficultyTier | undefined,
): Promise<{
  readonly catalog?: Awaited<ReturnType<typeof loadCatalogBundle>>;
  readonly transformState?: (state: FarmState) => FarmState;
}> {
  if (difficulty === undefined) return {};
  const catalog = applyDifficultyToCatalog(
    await loadCatalogBundle(),
    difficulty,
  );
  return {
    catalog,
    transformState: (state) => applyDifficultyToState(state, difficulty),
  };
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
    openingNavCents: scripted.score.opening.total,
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
  const baseRun = await createRun({ seed });
  const run =
    options.difficulty === undefined
      ? baseRun
      : (() => {
          const catalog = applyDifficultyToCatalog(
            baseRun.catalog,
            options.difficulty,
          );
          return {
            ...baseRun,
            catalog,
            catalogHash: catalog.hash,
            state: applyDifficultyToState(baseRun.state, options.difficulty),
          };
        })();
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
    openingNavCents: score.opening.total,
    outcome: score.outcome,
    choresOk,
    choresRejected,
  };
}
