/** Runs deterministic randomized examples and driver samples with a blocking report. */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { createRun, endPhase, snapshot, stateHash } from '../engine/facade.ts';
import { moistureCoupledHarvestLossPct } from '../engine/harvest-moisture.ts';
import { wetSpringRetention } from '../engine/nutrient-timing.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import { frostKillFactor } from '../engine/timing-curves.ts';
import { roundTripNetCents } from '../engine/transaction-friction.ts';
import {
  type DriverRealismReport,
  driverRealismReport,
  driverWithinBand,
  LIFECYCLE_DRIVERS,
  runLifecycleDriver,
} from '../runner/lifecycle-drivers.ts';
import { runExploitBotSuite } from './exploits.ts';
import { runMetamorphicSuite } from './metamorphic.ts';

/** Structured harness failure exchanged between nightly harness callers. */
export interface HarnessFailure {
  readonly sample: string;
  readonly check: string;
  readonly detail: string;
}

/** Structured driver sample exchanged between nightly harness callers. */
export interface DriverSample {
  readonly driverId: string;
  readonly seed: string;
  readonly deterministic: boolean;
  readonly inBand: boolean;
  readonly navCents: number;
  readonly realism: DriverRealismReport;
}

/** Structured harness exploit sample exchanged between nightly harness callers. */
export interface HarnessExploitSample {
  readonly seed: string;
  readonly marginHeld: boolean;
  readonly violations: readonly string[];
}

/** Structured blocking report exchanged between nightly harness callers. */
export interface BlockingReport {
  readonly examples: number;
  readonly exampleFailures: readonly HarnessFailure[];
  readonly driverSamples: readonly DriverSample[];
  readonly exploitSamples: readonly HarnessExploitSample[];
  readonly metamorphicFailures: readonly HarnessFailure[];
  /** Real engine create/advance/score invariants, not only pure helpers. */
  readonly endToEndFailures: readonly HarnessFailure[];
  readonly blocked: boolean;
  /** Below-minimum sample counts were supplied under `requireMinimums`. */
  readonly belowMinimums: boolean;
  /** Driver ids the run selected, before any sample was executed. */
  readonly driversSelected: readonly string[];
  /** Drivers actually sampled, so the gate cannot hide its scope. */
  readonly driversSampled: readonly string[];
  /** Calendar horizons sampled (days per driver). */
  readonly horizonsSampled: readonly number[];
  readonly yearDriversIncluded: boolean;
  /** Seed set commitment over the sampled driver seeds. */
  readonly seedSetHash: string;
}

// @lat: [[validity#Validity#Nightly harness]]
/**
 * Nightly gate size (M9-06): the scheduled nightly run executes 20,000
 * randomized invariant examples. Smaller counts are smoke samples only and
 * never satisfy the gate.
 */
export const NIGHTLY_EXAMPLE_COUNT = 20_000;

/** Nightly driver samples per day-granularity driver. */
export const NIGHTLY_DRIVER_SAMPLES = 2;

/** Structured nightly harness options exchanged between nightly harness callers. */
export interface NightlyHarnessOptions {
  readonly masterSeed?: string;
  readonly examples?: number;
  readonly driverSamples?: number;
  readonly days?: number;
  readonly includeYearDrivers?: boolean;
  /**
   * Restricts lifecycle-driver sampling to these ids. Purpose: a unit smoke
   * keeps the determinism/band checks without paying for every driver; the
   * release harness leaves it absent and samples the full set. Owner: validity
   * nightly harness. Sync: unknown ids simply sample nothing, so the caller
   * sees an empty driver list rather than a silently substituted driver.
   */
  readonly driverIds?: readonly string[];
  /**
   * When true, sample counts below the published nightly minimums block the
   * report. Defaults to false so fast development runs stay usable; the
   * release nightly gate passes true.
   */
  readonly requireMinimums?: boolean;
  readonly engineSampleDays?: number;
}

/** Deterministic 32-bit PRNG for seeded example generation. */
function mulberry32(state: number): () => number {
  let cursor = state;
  return () => {
    cursor |= 0;
    cursor = (cursor + 0x6d2b79f5) | 0;
    let mixed = Math.imul(cursor ^ (cursor >>> 15), 1 | cursor);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Derives a deterministic seed stream from one master seed. */
export function generateHarnessSeeds(
  masterSeed: string,
  count: number,
): string[] {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError('harness seed count must be a non-negative integer');
  }
  const digest = canonicalHash({ masterSeed });
  const base = Number.parseInt(digest.slice(0, 8), 16);
  const random = mulberry32(base);
  return Array.from({ length: count }, () => {
    const words = Array.from({ length: 3 }, () =>
      Math.floor(random() * 0xffffffff).toString(16),
    );
    return `harness-${words.join('-')}`;
  });
}

/** One randomized invariant example; rotates four probe families. */
function checkRandomizedExample(seed: string, index: number): string | null {
  const digest = canonicalHash({ seed, index });
  const random = mulberry32(Number.parseInt(digest.slice(0, 8), 16));
  switch (index % 4) {
    case 0: {
      const ask = 100 + Math.floor(random() * 2000);
      const bid = Math.max(1, ask - Math.floor(random() * 50));
      const net = roundTripNetCents({
        quantity: 1 + Math.floor(random() * 100),
        buyAskUnitCents: ask,
        sellBidUnitCents: bid,
        feeBps: Math.floor(random() * 200),
        slippageBps: Math.floor(random() * 100),
      });
      return net <= 0 ? null : `round trip nets ${net}c`;
    }
    case 1: {
      const cold = -20 + random() * 10;
      const mild = cold + random() * 8;
      return frostKillFactor(cold, -5, true) <= frostKillFactor(mild, -5, true)
        ? null
        : 'frost ordering violated';
    }
    case 2: {
      const application = {
        form: 'anhydrous' as const,
        rateLbNPerAcre: 150 + Math.floor(random() * 100),
        applicationDay: 280 + Math.floor(random() * 60),
        soilTempC: 4 + random() * 5,
        inhibitorUsed: random() < 0.5,
      };
      const dry = random() * 120;
      const wet = 200 + random() * 250;
      return wetSpringRetention(application, wet) <=
        wetSpringRetention(application, dry)
        ? null
        : 'wet-spring retention ordering violated';
    }
    default: {
      const moisture = 12 + random() * 15;
      const early = moistureCoupledHarvestLossPct({
        moisturePct: moisture,
        safeMoisturePct: 15,
        dryShatterMoisturePct: 12,
        daysDelayed: 0,
        baseLossPct: 2,
      });
      const late = moistureCoupledHarvestLossPct({
        moisturePct: moisture,
        safeMoisturePct: 15,
        dryShatterMoisturePct: 12,
        daysDelayed: 1 + Math.floor(random() * 10),
        baseLossPct: 2,
      });
      return early <= late ? null : 'harvest-loss delay ordering violated';
    }
  }
}

/** One end-to-end opening/advance/score invariant example. */
async function checkEndToEndExample(
  seed: string,
  engineSampleDays = 1,
): Promise<HarnessFailure[]> {
  const failures: HarnessFailure[] = [];
  try {
    const first = await createRun({ seed });
    const second = await createRun({ seed });
    let firstRun = first;
    let secondRun = second;
    const ticks = engineSampleDays * PHASES_PER_DAY;
    for (let tick = 0; tick < ticks; tick += 1) {
      firstRun = endPhase(firstRun);
      secondRun = endPhase(secondRun);
    }
    if (stateHash(firstRun.state) !== stateHash(secondRun.state)) {
      failures.push({
        sample: seed,
        check: 'end-to-end-determinism',
        detail: 'two identical runs diverged',
      });
    }
    const score = scoreFarmRun(first.state, firstRun.state);
    if (
      score.profitCents !== score.terminal.total - score.opening.total ||
      !Number.isSafeInteger(score.profitCents)
    ) {
      failures.push({
        sample: seed,
        check: 'end-to-end-score',
        detail: 'score does not reconcile opening and terminal NAV',
      });
    }
    if (snapshot(firstRun).stateHash !== stateHash(firstRun.state)) {
      failures.push({
        sample: seed,
        check: 'end-to-end-hash',
        detail: 'snapshot hash disagrees with canonical state hash',
      });
    }
  } catch (error) {
    failures.push({
      sample: seed,
      check: 'end-to-end',
      detail: error instanceof Error ? error.message : String(error),
    });
  }
  return failures;
}

/** Runs randomized invariant examples over a deterministic seed stream. */
export function runRandomizedExamples(
  masterSeed: string,
  examples: number,
): readonly HarnessFailure[] {
  const seeds = generateHarnessSeeds(masterSeed, examples);
  const failures: HarnessFailure[] = [];
  for (const [index, seed] of seeds.entries()) {
    const detail = checkRandomizedExample(seed, index);
    if (detail !== null) {
      failures.push({
        sample: seed,
        check: CHECK_NAMES[index % CHECK_NAMES.length] as string,
        detail,
      });
    }
  }
  return failures;
}

const CHECK_NAMES = ['roundtrip', 'frost', 'retention', 'shatter'] as const;

/**
 * Nightly harness: randomized invariant examples plus sample x driver
 * balance checks (determinism via double-run hash equality and band
 * membership), returned as a blocking report.
 */
export async function runNightlyHarness(
  options: NightlyHarnessOptions = {},
): Promise<BlockingReport> {
  const masterSeed = options.masterSeed ?? 'nightly';
  const examples = options.examples ?? NIGHTLY_EXAMPLE_COUNT;
  const driverSamples = options.driverSamples ?? NIGHTLY_DRIVER_SAMPLES;
  const days = options.days ?? 1;
  if (!Number.isSafeInteger(examples) || examples < 0) {
    throw new RangeError('harness examples must be a non-negative integer');
  }
  if (!Number.isSafeInteger(driverSamples) || driverSamples < 0) {
    throw new RangeError('driver samples must be a non-negative integer');
  }
  const engineSampleDays = options.engineSampleDays ?? 1;
  if (!Number.isSafeInteger(engineSampleDays) || engineSampleDays < 1) {
    throw new RangeError('engine sample days must be a positive safe integer');
  }
  const exampleFailures = runRandomizedExamples(masterSeed, examples);
  const seeds = generateHarnessSeeds(`${masterSeed}:drivers`, driverSamples);
  const exploitSeeds = generateHarnessSeeds(
    `${masterSeed}:exploits`,
    driverSamples,
  );
  const exploitSamples: HarnessExploitSample[] = exploitSeeds.map(
    (seed, index) => {
      const ask = 100 + (Number.parseInt(seed.slice(-8), 16) % 2000);
      const evaluated = runExploitBotSuite({
        probe: {
          quantity: 1 + index * 7,
          buyAskUnitCents: ask,
          sellBidUnitCents: Math.max(1, ask - 5 - index),
          feeBps: 40 + index,
          slippageBps: 10 + index,
        },
      });
      return {
        seed,
        marginHeld: evaluated.marginHeld,
        violations: evaluated.violations,
      };
    },
  );
  const endToEndFailures = await checkEndToEndExample(
    `${masterSeed}:end-to-end`,
    engineSampleDays,
  );
  const metamorphic = runMetamorphicSuite();
  const metamorphicFailures: HarnessFailure[] = metamorphic.results
    .filter((result) => !result.pass)
    .map((result) => ({
      sample: 'metamorphic',
      check: result.id,
      detail: result.error ?? 'relation failed',
    }));
  const drivers = LIFECYCLE_DRIVERS.filter(
    (driver) =>
      (options.includeYearDrivers === true || driver.granularity === 'day') &&
      (options.driverIds === undefined ||
        options.driverIds.includes(driver.id)),
  );
  const driverSamplesOut: DriverSample[] = [];
  for (const seed of seeds) {
    for (const driver of drivers) {
      const first = await runLifecycleDriver(driver.id, seed, days, {
        traceCalls: true,
      });
      const second = await runLifecycleDriver(driver.id, seed, days);
      // The driver's own opening NAV — never a throwaway run's opening.
      const opening =
        first.openingNavCents ?? snapshot(await createRun({ seed })).navCents;
      driverSamplesOut.push({
        driverId: driver.id,
        seed,
        deterministic: first.finalHash === second.finalHash,
        inBand: driverWithinBand(driver.id, opening, first.navCents),
        navCents: first.navCents,
        realism: driverRealismReport(driver.id, first),
      });
    }
  }
  const belowMinimums =
    options.requireMinimums === true &&
    (examples < NIGHTLY_EXAMPLE_COUNT ||
      driverSamples < NIGHTLY_DRIVER_SAMPLES);
  const blocked =
    examples === 0 ||
    driverSamples === 0 ||
    belowMinimums ||
    exampleFailures.length > 0 ||
    metamorphicFailures.length > 0 ||
    endToEndFailures.length > 0 ||
    exploitSamples.some((sample) => !sample.marginHeld) ||
    driverSamplesOut.some((sample) => !sample.deterministic || !sample.inBand);
  return {
    examples,
    exampleFailures,
    driverSamples: driverSamplesOut,
    exploitSamples,
    metamorphicFailures,
    endToEndFailures,
    blocked,
    belowMinimums,
    driversSelected: [...new Set(drivers.map((driver) => driver.id))].sort(),
    // Derived from the rows that actually ran: a zero-sample run must not
    // report the selected driver list as sampled scope.
    driversSampled: [
      ...new Set(driverSamplesOut.map((sample) => sample.driverId)),
    ].sort(),
    horizonsSampled: [...new Set([days])],
    yearDriversIncluded: options.includeYearDrivers === true,
    seedSetHash: canonicalHash({ seeds, exploitSeeds }),
  };
}

export async function runReleaseNightlyHarness(
  options: NightlyHarnessOptions = {},
): Promise<BlockingReport> {
  const examples = options.examples ?? NIGHTLY_EXAMPLE_COUNT;
  const driverSamples = options.driverSamples ?? NIGHTLY_DRIVER_SAMPLES;
  const report = await runNightlyHarness({
    ...options,
    examples,
    driverSamples,
    requireMinimums: true,
  });
  const sampledSeeds = new Set(
    report.driverSamples.map((sample) => sample.seed),
  );
  if (
    examples < NIGHTLY_EXAMPLE_COUNT ||
    driverSamples < NIGHTLY_DRIVER_SAMPLES ||
    report.examples < NIGHTLY_EXAMPLE_COUNT ||
    sampledSeeds.size < NIGHTLY_DRIVER_SAMPLES
  ) {
    throw new Error('release nightly harness did not meet published minimums');
  }
  return report;
}

export function nightlyEvidenceFrom(
  report: BlockingReport,
  baselinePass: boolean,
): {
  readonly blocked: boolean;
  readonly baselinePass: boolean;
  readonly examples: number;
  readonly driverSamples: number;
} {
  const blocked =
    report.blocked ||
    report.examples === 0 ||
    report.driverSamples.length === 0 ||
    report.exampleFailures.length > 0 ||
    report.metamorphicFailures.length > 0 ||
    report.endToEndFailures.length > 0 ||
    report.exploitSamples.some((sample) => sample.marginHeld !== true) ||
    report.driverSamples.some(
      (sample) => sample.deterministic !== true || sample.inBand !== true,
    );
  return {
    blocked,
    baselinePass: baselinePass === true && blocked === false,
    examples: report.examples,
    driverSamples: new Set(report.driverSamples.map((sample) => sample.seed))
      .size,
  };
}

/** Structured nightly artifact exchanged between nightly harness callers. */
export interface NightlyArtifact {
  readonly schemaVersion: 1;
  readonly masterSeed: string;
  readonly reportHash: string;
  readonly report: BlockingReport;
}

/** Wraps a blocking report in a deterministic CI artifact with a content hash. */
export function buildNightlyArtifact(
  masterSeed: string,
  report: BlockingReport,
): NightlyArtifact {
  return {
    schemaVersion: 1,
    masterSeed,
    reportHash: canonicalHash(report),
    report,
  };
}

/**
 * Committed drift pin for the nightly gate. The release nightly writes an
 * artifact every run; this pin is the only thing that turns the write-only
 * artifact into a regression detector, because it fixes the report hash and
 * the seed-set hash the fresh run must reproduce.
 */
// @lat: [[validity#Validity#Nightly harness]]
export interface NightlyBaselinePin {
  readonly schemaVersion: 1;
  readonly kind: 'nightly-baseline';
  readonly masterSeed: string;
  readonly reportHash: string;
  readonly seedSetHash: string;
  readonly examples: number;
  readonly driverSamples: number;
  readonly driversSampled: readonly string[];
  readonly horizonsSampled: readonly number[];
  readonly yearDriversIncluded: boolean;
}

/** Derives the committed baseline pin from a freshly built artifact. */
export function nightlyBaselinePin(
  masterSeed: string,
  artifact: NightlyArtifact,
): NightlyBaselinePin {
  return {
    schemaVersion: 1,
    kind: 'nightly-baseline',
    masterSeed,
    reportHash: artifact.reportHash,
    seedSetHash: artifact.report.seedSetHash,
    examples: artifact.report.examples,
    driverSamples: artifact.report.driverSamples.length,
    driversSampled: artifact.report.driversSampled,
    horizonsSampled: artifact.report.horizonsSampled,
    yearDriversIncluded: artifact.report.yearDriversIncluded,
  };
}

/** Outcome of comparing a fresh nightly artifact with a committed baseline. */
export interface NightlyBaselineCheck {
  readonly expectedReportHash: string | null;
  readonly expectedSeedSetHash: string | null;
  readonly matched: boolean;
  readonly failures: readonly string[];
}

/**
 * Compares a fresh nightly artifact with a committed baseline pin (or a full
 * prior artifact). Fails closed: a missing or malformed pin never reads as a
 * match, so an operator cannot silently disable the drift check by pointing at
 * a file the harness cannot parse.
 */
export function compareNightlyBaseline(
  artifact: NightlyArtifact,
  expected: unknown,
): NightlyBaselineCheck {
  const failures: string[] = [];
  if (
    expected === null ||
    typeof expected !== 'object' ||
    Array.isArray(expected)
  ) {
    return {
      expectedReportHash: null,
      expectedSeedSetHash: null,
      matched: false,
      failures: ['nightly baseline pin must be a JSON object'],
    };
  }
  const pin = expected as {
    readonly reportHash?: unknown;
    readonly seedSetHash?: unknown;
    readonly report?: { readonly seedSetHash?: unknown };
  };
  const expectedReportHash =
    typeof pin.reportHash === 'string' && pin.reportHash.length > 0
      ? pin.reportHash
      : null;
  const nestedSeedSetHash = pin.report?.seedSetHash;
  const expectedSeedSetHash =
    typeof pin.seedSetHash === 'string' && pin.seedSetHash.length > 0
      ? pin.seedSetHash
      : typeof nestedSeedSetHash === 'string' && nestedSeedSetHash.length > 0
        ? nestedSeedSetHash
        : null;
  if (expectedReportHash === null) {
    failures.push('nightly baseline pin is missing reportHash');
  }
  if (expectedSeedSetHash === null) {
    failures.push('nightly baseline pin is missing seedSetHash');
  }
  if (
    expectedReportHash !== null &&
    expectedReportHash !== artifact.reportHash
  ) {
    failures.push('reportHash differs from the committed nightly baseline');
  }
  if (
    expectedSeedSetHash !== null &&
    expectedSeedSetHash !== artifact.report.seedSetHash
  ) {
    failures.push('seedSetHash differs from the committed nightly baseline');
  }
  return {
    expectedReportHash,
    expectedSeedSetHash,
    matched: failures.length === 0,
    failures,
  };
}

/** Reads a nightly artifact and re-derives its content hash. */
export async function readNightlyArtifact(
  path: string,
): Promise<NightlyArtifact> {
  const parsed: unknown = JSON.parse(await Bun.file(path).text());
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError('nightly artifact must be a JSON object');
  }
  const outer = parsed as {
    readonly schemaVersion?: unknown;
    readonly masterSeed?: unknown;
    readonly reportHash?: unknown;
    readonly report?: unknown;
    readonly artifact?: unknown;
  };
  // `--out` writes the CLI summary, which carries the artifact under
  // `artifact`; a bare artifact is also accepted.
  const candidate =
    outer.report === undefined &&
    outer.artifact !== null &&
    typeof outer.artifact === 'object' &&
    !Array.isArray(outer.artifact)
      ? (outer.artifact as typeof outer)
      : outer;
  if (candidate.schemaVersion !== 1) {
    throw new TypeError('nightly artifact must declare schemaVersion 1');
  }
  if (
    candidate.report === null ||
    typeof candidate.report !== 'object' ||
    Array.isArray(candidate.report)
  ) {
    throw new TypeError('nightly artifact is missing its report');
  }
  const report = candidate.report as BlockingReport;
  const reportHash = canonicalHash(report);
  if (reportHash !== candidate.reportHash) {
    throw new TypeError(
      'nightly artifact reportHash does not match its report',
    );
  }
  return {
    schemaVersion: 1,
    masterSeed:
      typeof candidate.masterSeed === 'string' ? candidate.masterSeed : '',
    reportHash,
    report,
  };
}

/**
 * True when the report is clean on its own terms: not blocked, at published
 * counts, and with no example, metamorphic, end-to-end, exploit or driver
 * failure. This is the report's own verdict, never a baseline comparison.
 */
export function nightlyReportClean(report: BlockingReport): boolean {
  return (
    !report.blocked &&
    report.examples >= NIGHTLY_EXAMPLE_COUNT &&
    report.exampleFailures.length === 0 &&
    report.metamorphicFailures.length === 0 &&
    report.endToEndFailures.length === 0 &&
    report.exploitSamples.every((sample) => sample.marginHeld === true) &&
    report.driverSamples.every(
      (sample) => sample.deterministic === true && sample.inBand === true,
    )
  );
}
