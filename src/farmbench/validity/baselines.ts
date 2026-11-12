/** Runs operator baselines and checks heuristic beatability. */
import {
  type DriverResult,
  type LifecycleDriverId,
  runLifecycleDriver,
} from '../runner/lifecycle-drivers.ts';

/** Structured operator baseline exchanged between baselines callers. */
export interface OperatorBaseline {
  readonly driverId: LifecycleDriverId;
  readonly seed: string;
  readonly navCents: number;
  readonly finalHash: string;
  readonly outcome: string;
}

/** Structured beatability exchanged between baselines callers. */
export interface Beatability {
  readonly driverId: LifecycleDriverId;
  readonly baselineNavCents: number;
  readonly heuristicNavCents: number;
  readonly beaten: boolean;
  readonly marginCents: number;
}

/**
 * Runs operator baselines: deterministic reference results per driver that
 * heuristics must beat. Baselines never touch provider adapters.
 */
export async function runOperatorBaselines(
  drivers: readonly {
    driverId: LifecycleDriverId;
    seed: string;
    days: number;
  }[],
): Promise<readonly OperatorBaseline[]> {
  const baselines: OperatorBaseline[] = [];
  for (const { driverId, seed, days } of drivers) {
    const result: DriverResult = await runLifecycleDriver(driverId, seed, days);
    baselines.push({
      driverId,
      seed,
      navCents: result.navCents,
      finalHash: result.finalHash,
      outcome: result.outcome,
    });
  }
  return baselines;
}

/** Checks one heuristic result against its operator baseline. */
export function heuristicBeatsBaseline(
  baselineNavCents: number,
  heuristicNavCents: number,
  driverId: LifecycleDriverId = 'noop_loop',
): Beatability {
  if (
    !Number.isFinite(baselineNavCents) ||
    !Number.isFinite(heuristicNavCents)
  ) {
    throw new RangeError('baseline NAV inputs must be finite');
  }
  return {
    driverId,
    baselineNavCents,
    heuristicNavCents,
    beaten: heuristicNavCents > baselineNavCents,
    marginCents: heuristicNavCents - baselineNavCents,
  };
}

/** Compares heuristic NAVs against baselines driver by driver. */
export function compareBaselines(
  baselines: readonly OperatorBaseline[],
  heuristics: Readonly<Record<string, number>>,
): readonly Beatability[] {
  return baselines.map((baseline) => {
    const heuristicNav = heuristics[baseline.driverId];
    if (heuristicNav === undefined) {
      throw new RangeError(
        `heuristic NAV is missing for driver ${baseline.driverId}`,
      );
    }
    const checked = heuristicBeatsBaseline(
      baseline.navCents,
      heuristicNav,
      baseline.driverId,
    );
    return checked;
  });
}

/** Structured baseline release gate exchanged between baselines callers. */
export interface BaselineReleaseGate {
  readonly pass: boolean;
  readonly baselineIds: readonly LifecycleDriverId[];
  readonly failures: readonly string[];
}

/**
 * Release gate: the survivalist heuristic must beat the null and cash-out
 * operator baselines on every supplied seed. Baselines never enter the
 * leaderboard.
 */
export function evaluateBaselineReleaseGate(input: {
  readonly baselines: readonly OperatorBaseline[];
  readonly survivalistNavBySeed: Readonly<Record<string, number>>;
}): BaselineReleaseGate {
  const failures: string[] = [];
  const baselineIds: LifecycleDriverId[] = [];
  for (const baseline of input.baselines) {
    if (baseline.driverId !== 'null' && baseline.driverId !== 'cash_out') {
      continue;
    }
    baselineIds.push(baseline.driverId);
    const heuristicNav = input.survivalistNavBySeed[baseline.seed];
    if (heuristicNav === undefined) {
      failures.push(`${baseline.driverId}:${baseline.seed} missing heuristic`);
      continue;
    }
    if (heuristicNav <= baseline.navCents) {
      failures.push(
        `${baseline.driverId}:${baseline.seed} heuristic ${heuristicNav}c <= baseline ${baseline.navCents}c`,
      );
    }
  }
  return {
    pass: baselineIds.length > 0 && failures.length === 0,
    baselineIds: [...new Set(baselineIds)],
    failures,
  };
}
