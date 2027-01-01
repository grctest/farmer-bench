/** Runs operator baselines and checks heuristic beatability. */
import { sha256HexUtf8 } from '../core/canonical.ts';
import type { FarmOutcome } from '../engine/scoring.ts';
import type {
  DriverResult,
  LifecycleDriverId,
} from '../runner/lifecycle-drivers.ts';
import { ENGINE_VERSION } from '../version.ts';

/** Structured operator baseline exchanged between baselines callers. */
export interface OperatorBaseline {
  readonly driverId: LifecycleDriverId;
  readonly seed: string;
  readonly navCents: number;
  readonly finalHash: string;
  readonly outcome: string;
}

/** Driver ids a committed operator baseline may pin. */
export const OPERATOR_BASELINE_DRIVERS = ['null', 'cash_out'] as const;

/** Driver id of the heuristic that must beat the operator baselines. */
export const HEURISTIC_BASELINE_DRIVER = 'survivalist' as const;

/** Fixed seed that defines the committed operator baselines. */
export const COMMITTED_BASELINE_SEED = '1';

/** Horizon of the committed operator baselines. */
export const COMMITTED_BASELINE_DAYS = 365;

/** Outcomes an operator baseline row may claim. */
const BASELINE_OUTCOMES: readonly FarmOutcome[] = [
  'completed',
  'bankrupt',
  'agent_failure',
  'provider_failure',
  'interrupted',
];
const BASELINE_OUTCOME_SET: ReadonlySet<string> = new Set(BASELINE_OUTCOMES);
const FINAL_HASH_PATTERN = /^[0-9a-f]{64}$/;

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
  const { runLifecycleDriver } = await import(
    '../runner/lifecycle-drivers.ts'
  );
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

/** Artifact-level provenance a baseline gate input may carry. */
export interface BaselineArtifactProvenance {
  readonly kind?: string;
  readonly schemaVersion?: number;
  readonly engineVersion?: string;
  readonly seed?: string;
  readonly days?: number;
  readonly generatedAt?: string;
}

/** Baseline gate input: supplied operator rows plus heuristic NAVs. */
export interface BaselineGateInput extends BaselineArtifactProvenance {
  readonly baselines: readonly OperatorBaseline[];
  readonly survivalistNavBySeed: Readonly<Record<string, number>>;
}

/**
 * Committed operator baselines for seed 1 at the 365-day horizon, recomputed
 * from the shipped engine. These are drift sentinels: the strict gate re-runs
 * every row before it passes.
 */
export const COMMITTED_BASELINE_GATE_INPUT: BaselineGateInput = {
  kind: 'operator-baselines',
  engineVersion: ENGINE_VERSION,
  seed: COMMITTED_BASELINE_SEED,
  days: COMMITTED_BASELINE_DAYS,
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

/** One recomputed operator baseline row recorded by the strict gate. */
export interface BaselineRecomputeRow {
  readonly driverId: LifecycleDriverId;
  readonly seedDigest: string;
  readonly suppliedNavCents: number;
  readonly suppliedFinalHash: string;
  readonly suppliedOutcome: string;
  readonly recomputedNavCents: number;
  readonly recomputedFinalHash: string;
  readonly recomputedOutcome: string;
  readonly navMatches: boolean;
  readonly hashMatches: boolean;
  readonly outcomeMatches: boolean;
}

/** One recomputed heuristic NAV recorded by the strict gate. */
export interface BaselineHeuristicRecompute {
  readonly seedDigest: string;
  readonly suppliedNavCents: number;
  readonly recomputedNavCents: number;
  readonly matches: boolean;
}

/** Provenance attached to a strict recomputed baseline verdict. */
export interface BaselineGateProvenance {
  readonly recomputed: true;
  readonly engineVersion: string;
  readonly days: number;
  readonly rows: readonly BaselineRecomputeRow[];
  readonly heuristics: readonly BaselineHeuristicRecompute[];
}

/** Structured baseline release gate exchanged between baselines callers. */
export interface BaselineReleaseGate {
  readonly pass: boolean;
  readonly baselineIds: readonly LifecycleDriverId[];
  readonly failures: readonly string[];
  /** Present only on the strict recompute; auditable persisted evidence. */
  readonly provenance?: BaselineGateProvenance;
}

/** A persisted baseline recompute verdict attached to validity evidence. */
export interface PersistedBaselineVerdict {
  readonly pass: boolean;
  readonly engineVersion: string;
  readonly days: number;
  readonly recomputed: boolean;
}

/** Read-only projection of the committed baselines an agent can orient on. */
export interface BaselineStatusSummary {
  readonly gate: 'fail-closed';
  readonly state: 'not-recomputed' | 'verified' | 'mismatch';
  readonly engineVersion: string;
  readonly horizonDays: number;
  readonly committedSeedDigest: string;
  readonly drivers: readonly string[];
  readonly rows: readonly {
    readonly driverId: LifecycleDriverId;
    readonly seedDigest: string;
    readonly suppliedNavCents: number;
    readonly suppliedFinalHash: string;
    readonly suppliedOutcome: string;
  }[];
  readonly rerunCommand: string;
}

/**
 * Projects the committed baseline gate input for agent orientation. Supplied
 * NAV and finalHash are claims: the state stays `not-recomputed` until a
 * persisted strict verdict backs the committed horizon.
 */
export function committedBaselineStatus(
  verdict?: PersistedBaselineVerdict,
): BaselineStatusSummary {
  const rows = COMMITTED_BASELINE_GATE_INPUT.baselines.map((baseline) => ({
    driverId: baseline.driverId,
    seedDigest: sha256HexUtf8(baseline.seed),
    suppliedNavCents: baseline.navCents,
    suppliedFinalHash: baseline.finalHash,
    suppliedOutcome: baseline.outcome,
  }));
  let state: BaselineStatusSummary['state'] = 'not-recomputed';
  if (verdict !== undefined) {
    const current =
      verdict.recomputed === true &&
      verdict.engineVersion === ENGINE_VERSION &&
      verdict.days === COMMITTED_BASELINE_DAYS;
    state = current && verdict.pass ? 'verified' : 'mismatch';
  }
  return {
    gate: 'fail-closed',
    state,
    engineVersion: ENGINE_VERSION,
    horizonDays: COMMITTED_BASELINE_DAYS,
    committedSeedDigest: sha256HexUtf8(COMMITTED_BASELINE_SEED),
    drivers: [...OPERATOR_BASELINE_DRIVERS, HEURISTIC_BASELINE_DRIVER],
    rows,
    rerunCommand: 'bun run validity:gates -- --collect --baseline committed',
  };
}

function optionalProvenanceString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`baseline evidence ${key} must be a non-empty string`);
  }
  return value;
}

function optionalProvenanceDays(
  record: Record<string, unknown>,
): number | undefined {
  const value = record['days'];
  if (value === undefined) return undefined;
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 3650
  ) {
    throw new TypeError('baseline evidence days must be an integer in 1..3650');
  }
  return value;
}

/**
 * Parses a `--baseline` evidence file into release-gate inputs. The file must
 * carry operator `baselines` plus `survivalistNavBySeed` heuristic NAVs;
 * anything else fails closed so the gate never passes on malformed evidence.
 * Artifact provenance (`engineVersion`, `days`) is kept rather than dropped so
 * the strict gate can refuse a stale-engine or wrong-horizon artifact.
 */
export function parseBaselineGateInput(value: unknown): BaselineGateInput {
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
        !FINAL_HASH_PATTERN.test(finalHash) ||
        typeof outcome !== 'string' ||
        !BASELINE_OUTCOME_SET.has(outcome)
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
  const kind = optionalProvenanceString(record, 'kind');
  const engineVersion = optionalProvenanceString(record, 'engineVersion');
  const seed = optionalProvenanceString(record, 'seed');
  const generatedAt = optionalProvenanceString(record, 'generatedAt');
  const days = optionalProvenanceDays(record);
  const schemaVersionValue = record['schemaVersion'];
  let schemaVersion: number | undefined;
  if (schemaVersionValue !== undefined) {
    if (
      typeof schemaVersionValue !== 'number' ||
      !Number.isFinite(schemaVersionValue)
    ) {
      throw new TypeError(
        'baseline evidence schemaVersion must be a finite number',
      );
    }
    schemaVersion = schemaVersionValue;
  }
  return {
    ...(kind === undefined ? {} : { kind }),
    ...(engineVersion === undefined ? {} : { engineVersion }),
    ...(seed === undefined ? {} : { seed }),
    ...(generatedAt === undefined ? {} : { generatedAt }),
    ...(days === undefined ? {} : { days }),
    ...(schemaVersion === undefined ? {} : { schemaVersion }),
    baselines,
    survivalistNavBySeed,
  };
}

/**
 * Beatability check over already-recomputed NAVs. The strict gate is the only
 * live caller and hands it verified numbers; a supplied `--baseline` file must
 * always go through `evaluateRecomputedBaselineReleaseGate` first. Baselines
 * never enter the leaderboard, and an operator baseline never passes on
 * supplied values alone.
 */
export function evaluateVerifiedBaselineBeatability(input: {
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
 * Rows recompute in parallel, and artifact provenance (`engineVersion`, `days`)
 * is enforced instead of silently dropped.
 */
export async function evaluateRecomputedBaselineReleaseGate(
  input: BaselineGateInput,
  options: RecomputedBaselineOptions = {},
): Promise<BaselineReleaseGate> {
  const { runLifecycleDriver } = await import(
    '../runner/lifecycle-drivers.ts'
  );
  const provenanceFailures: string[] = [];
  if (
    input.engineVersion !== undefined &&
    input.engineVersion !== ENGINE_VERSION
  ) {
    provenanceFailures.push(
      `engine version mismatch (supplied ${input.engineVersion}; current ${ENGINE_VERSION})`,
    );
  }
  if (
    options.days !== undefined &&
    input.days !== undefined &&
    options.days !== input.days
  ) {
    provenanceFailures.push(
      `horizon mismatch (artifact days=${input.days}; recompute days=${options.days})`,
    );
  } else if (
    options.days === undefined &&
    input.days !== undefined &&
    input.days !== COMMITTED_BASELINE_DAYS
  ) {
    provenanceFailures.push(
      `baseline artifact horizon ${input.days} does not match the committed ${COMMITTED_BASELINE_DAYS}-day horizon`,
    );
  }
  const days = options.days ?? input.days ?? COMMITTED_BASELINE_DAYS;
  const mismatches: string[] = [];
  const operatorRows = input.baselines.filter(
    (baseline) =>
      baseline.driverId === 'null' || baseline.driverId === 'cash_out',
  );
  // Only seeds a supplied row references are recomputed: an unreferenced
  // survivalist NAV can never influence the verdict.
  const seeds = [...new Set(operatorRows.map((baseline) => baseline.seed))];
  const measuredRows = await Promise.all(
    operatorRows.map(async (baseline) => ({
      baseline,
      measured: await runLifecycleDriver(
        baseline.driverId,
        baseline.seed,
        days,
      ),
    })),
  );
  const rows: BaselineRecomputeRow[] = [];
  for (const { baseline, measured } of measuredRows) {
    const navMatches = measured.navCents === baseline.navCents;
    const hashMatches = measured.finalHash === baseline.finalHash;
    const outcomeMatches = measured.outcome === baseline.outcome;
    if (!navMatches || !hashMatches) {
      mismatches.push(
        `${baseline.driverId}:${baseline.seed} evidence mismatch (supplied nav=${baseline.navCents} hash=${baseline.finalHash}; recomputed nav=${measured.navCents} hash=${measured.finalHash})`,
      );
    }
    if (!outcomeMatches) {
      mismatches.push(
        `${baseline.driverId}:${baseline.seed} outcome mismatch (supplied outcome=${baseline.outcome}; recomputed outcome=${measured.outcome})`,
      );
    }
    rows.push({
      driverId: baseline.driverId,
      seedDigest: sha256HexUtf8(baseline.seed),
      suppliedNavCents: baseline.navCents,
      suppliedFinalHash: baseline.finalHash,
      suppliedOutcome: baseline.outcome,
      recomputedNavCents: measured.navCents,
      recomputedFinalHash: measured.finalHash,
      recomputedOutcome: measured.outcome,
      navMatches,
      hashMatches,
      outcomeMatches,
    });
  }
  const {
    verifiedNav,
    failures: heuristicFailures,
    heuristics,
  } = await recomputeHeuristicNavs(input, seeds, days, options);
  const gate = evaluateVerifiedBaselineBeatability({
    ...input,
    survivalistNavBySeed: verifiedNav,
  });
  const failures = [
    ...provenanceFailures,
    ...mismatches,
    ...heuristicFailures,
    ...gate.failures,
  ];
  return {
    ...gate,
    pass: gate.pass && failures.length === 0,
    failures,
    provenance: {
      recomputed: true,
      engineVersion: ENGINE_VERSION,
      days,
      rows,
      heuristics,
    },
  };
}

/** Recomputes every heuristic NAV; supplied numbers are claims, not truth. */
async function recomputeHeuristicNavs(
  input: {
    readonly survivalistNavBySeed: Readonly<Record<string, number>>;
  },
  seeds: readonly string[],
  days: number,
  options: RecomputedBaselineOptions,
): Promise<{
  readonly verifiedNav: Readonly<Record<string, number>>;
  readonly failures: readonly string[];
  readonly heuristics: readonly BaselineHeuristicRecompute[];
}> {
  const verifiedNav: Record<string, number> = {};
  const failures: string[] = [];
  const heuristics: BaselineHeuristicRecompute[] = [];
  const measuredEntries = await Promise.all(
    seeds.map(async (seed) => {
      const supplied = input.survivalistNavBySeed[seed];
      if (supplied === undefined) return null;
      if (options.recomputeSurvivalistNav === null) {
        return { seed, supplied, measured: null };
      }
      const measured =
        options.recomputeSurvivalistNav === undefined
          ? (await runLifecycleDriver(HEURISTIC_BASELINE_DRIVER, seed, days))
              .navCents
          : await options.recomputeSurvivalistNav(seed);
      return { seed, supplied, measured };
    }),
  );
  for (const entry of measuredEntries) {
    if (entry === null) continue;
    const { seed, supplied, measured } = entry;
    if (measured === null || !Number.isFinite(measured)) {
      failures.push(`${seed}: heuristic recompute unavailable`);
      continue;
    }
    const matches =
      Math.abs(supplied - measured) <= HEURISTIC_NAV_TOLERANCE_CENTS;
    heuristics.push({
      seedDigest: sha256HexUtf8(seed),
      suppliedNavCents: supplied,
      recomputedNavCents: measured,
      matches,
    });
    if (!matches) {
      failures.push(
        `${seed} heuristic mismatch (supplied nav=${supplied}c; recomputed nav=${measured}c)`,
      );
      continue;
    }
    verifiedNav[seed] = measured;
  }
  return { verifiedNav, failures, heuristics };
}
