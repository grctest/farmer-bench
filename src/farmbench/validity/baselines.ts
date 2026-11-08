/** Runs operator baselines and checks heuristic beatability. */
import {
  type DriverResult,
  type LifecycleDriverId,
  runLifecycleDriver,
} from '../runner/lifecycle-drivers.ts';

export interface OperatorBaseline {
  readonly driverId: LifecycleDriverId;
  readonly seed: string;
  readonly navCents: number;
  readonly finalHash: string;
  readonly outcome: string;
}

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
): Beatability {
  if (
    !Number.isFinite(baselineNavCents) ||
    !Number.isFinite(heuristicNavCents)
  ) {
    throw new RangeError('baseline NAV inputs must be finite');
  }
  return {
    driverId: 'noop_loop',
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
    const checked = heuristicBeatsBaseline(baseline.navCents, heuristicNav);
    return { ...checked, driverId: baseline.driverId };
  });
}
