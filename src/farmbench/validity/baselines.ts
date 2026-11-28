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

// @lat: [[validity-evidence#Validity evidence#Baselines]]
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

/** Recompute options for the strict baseline release gate. */
export interface RecomputedBaselineOptions {
  readonly days?: number;
  /** Override the survivalist recompute; null explicitly disables it (fails closed). */
  readonly recomputeSurvivalistNav?:
    | ((seed: string) => Promise<number | null>)
    | null;
}

/** Supplied heuristic NAVs may differ from the recompute by at most one cent. */
export const HEURISTIC_NAV_TOLERANCE_CENTS = 1;

/**
 * Committed operator baselines for seed 1, recomputed from the shipped engine.
 * These are drift sentinels: the strict gate re-runs every row before it passes.
 */
export const COMMITTED_BASELINE_GATE_INPUT: {
  readonly baselines: readonly OperatorBaseline[];
  readonly survivalistNavBySeed: Readonly<Record<string, number>>;
} = {
  baselines: [
    {
      driverId: 'null',
      seed: '1',
      navCents: 12_083_605,
      finalHash:
        '26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf',
      outcome: 'completed',
    },
    {
      driverId: 'cash_out',
      seed: '1',
      navCents: 17_243_161,
      finalHash:
        'ccf2fa4d498432da23c65641f657b9f351476e00df4e92b617dc0bbed2d35f61',
      outcome: 'completed',
    },
  ],
  survivalistNavBySeed: { '1': 15_075_711 },
};

/** Structured baseline release gate exchanged between baselines callers. */
export interface BaselineReleaseGate {
  readonly pass: boolean;
  readonly baselineIds: readonly LifecycleDriverId[];
  readonly failures: readonly string[];
}

/**
 * Parses a `--baseline` evidence file into release-gate inputs. The file must
 * carry operator `baselines` plus `survivalistNavBySeed` heuristic NAVs;
 * anything else fails closed so the gate never passes on malformed evidence.
 */
export function parseBaselineGateInput(value: unknown): {
  readonly baselines: readonly OperatorBaseline[];
  readonly survivalistNavBySeed: Readonly<Record<string, number>>;
} {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('baseline evidence must be a JSON object');
  }
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record['baselines'])) {
    throw new TypeError('baseline evidence must contain a baselines array');
  }
  if (
    record['survivalistNavBySeed'] === null ||
    typeof record['survivalistNavBySeed'] !== 'object' ||
    Array.isArray(record['survivalistNavBySeed'])
  ) {
    throw new TypeError(
      'baseline evidence must contain a survivalistNavBySeed object',
    );
  }
  const baselines = (record['baselines'] as readonly unknown[]).map(
    (entry, index) => {
      if (entry === null || typeof entry !== 'object') {
        throw new TypeError(`baseline ${index} is not an object`);
      }
      const candidate = entry as Record<string, unknown>;
      const seed = candidate['seed'];
      const navCents = candidate['navCents'];
      const finalHash = candidate['finalHash'];
      const outcome = candidate['outcome'];
      // Checked above; the single audited assertion on this boundary.
      const driverId = candidate['driverId'] as 'null' | 'cash_out';
      if (
        (driverId !== 'null' && driverId !== 'cash_out') ||
        typeof seed !== 'string' ||
        seed.length === 0 ||
        typeof navCents !== 'number' ||
        !Number.isFinite(navCents) ||
        typeof finalHash !== 'string' ||
        typeof outcome !== 'string'
      ) {
        throw new TypeError(`baseline ${index} is invalid`);
      }
      return { driverId, seed, navCents, finalHash, outcome };
    },
  );
  const survivalistNavBySeed: Record<string, number> = {};
  for (const [seed, nav] of Object.entries(
    record['survivalistNavBySeed'] as Record<string, unknown>,
  )) {
    if (typeof nav !== 'number' || !Number.isFinite(nav)) {
      throw new TypeError(`survivalist NAV for seed ${seed} is not finite`);
    }
    survivalistNavBySeed[seed] = nav;
  }
  return { baselines, survivalistNavBySeed };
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

/**
 * Strict release gate: recomputes each operator baseline from its committed
 * seed and driver before applying the beatability check. Supplied NAV/hash
 * values are treated as evidence to verify, not truth to trust — a fabricated
 * baseline file fails closed with the measured values in the failure string.
 */
export async function evaluateRecomputedBaselineReleaseGate(
  input: {
    readonly baselines: readonly OperatorBaseline[];
    readonly survivalistNavBySeed: Readonly<Record<string, number>>;
  },
  options: RecomputedBaselineOptions = {},
): Promise<BaselineReleaseGate> {
  const days = options.days ?? 365;
  const mismatches: string[] = [];
  const seeds = new Set<string>(Object.keys(input.survivalistNavBySeed));
  for (const baseline of input.baselines) {
    if (baseline.driverId !== 'null' && baseline.driverId !== 'cash_out') {
      continue;
    }
    seeds.add(baseline.seed);
    const measured = await runLifecycleDriver(
      baseline.driverId,
      baseline.seed,
      days,
    );
    if (
      measured.navCents !== baseline.navCents ||
      measured.finalHash !== baseline.finalHash
    ) {
      mismatches.push(
        `${baseline.driverId}:${baseline.seed} evidence mismatch (supplied nav=${baseline.navCents} hash=${baseline.finalHash}; recomputed nav=${measured.navCents} hash=${measured.finalHash})`,
      );
    }
    if (measured.outcome !== baseline.outcome) {
      mismatches.push(
        `${baseline.driverId}:${baseline.seed} outcome mismatch (supplied outcome=${baseline.outcome}; recomputed outcome=${measured.outcome})`,
      );
    }
  }
  const { verifiedNav, failures: heuristicFailures } =
    await recomputeHeuristicNavs(input, seeds, days, options);
  const gate = evaluateBaselineReleaseGate({
    ...input,
    survivalistNavBySeed: verifiedNav,
  });
  return {
    ...gate,
    pass:
      gate.pass && mismatches.length === 0 && heuristicFailures.length === 0,
    failures: [...mismatches, ...heuristicFailures, ...gate.failures],
  };
}

/** Recomputes every heuristic NAV; supplied numbers are claims, not truth. */
async function recomputeHeuristicNavs(
  input: {
    readonly survivalistNavBySeed: Readonly<Record<string, number>>;
  },
  seeds: ReadonlySet<string>,
  days: number,
  options: RecomputedBaselineOptions,
): Promise<{
  readonly verifiedNav: Readonly<Record<string, number>>;
  readonly failures: readonly string[];
}> {
  const verifiedNav: Record<string, number> = {};
  const failures: string[] = [];
  for (const seed of seeds) {
    if (options.recomputeSurvivalistNav === null) {
      failures.push(`${seed}: heuristic recompute unavailable`);
      continue;
    }
    const measured =
      options.recomputeSurvivalistNav === undefined
        ? (await runLifecycleDriver('survivalist', seed, days)).navCents
        : await options.recomputeSurvivalistNav(seed);
    if (measured === null || !Number.isFinite(measured)) {
      failures.push(`${seed}: heuristic recompute unavailable`);
      continue;
    }
    const supplied = input.survivalistNavBySeed[seed];
    if (supplied === undefined) {
      continue;
    }
    if (Math.abs(supplied - measured) > HEURISTIC_NAV_TOLERANCE_CENTS) {
      failures.push(
        `${seed} heuristic mismatch (supplied nav=${supplied}c; recomputed nav=${measured}c)`,
      );
      continue;
    }
    verifiedNav[seed] = measured;
  }
  return { verifiedNav, failures };
}
