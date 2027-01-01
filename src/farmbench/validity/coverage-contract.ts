/** Coverage contract: required exploit-bot and metamorphic ids with per-id state.
 *
 * Projected into the validity collection artifact so the release report carries
 * the contract table, each suite margin beside its coverage completeness, and
 * the wiring matrix instead of a single pass bit.
 */
import { EXPLOIT_BOT_IDS, runExploitBotSuite } from './exploits.ts';
import {
  METAMORPHIC_RELATIONS,
  REQUIRED_METAMORPHIC_IDS,
  runMetamorphicSuite,
} from './metamorphic.ts';

// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Coverage registers and calibration bands]]
/** The two required-id families. */
export type CoverageFamily = 'exploit-bots' | 'metamorphic-relations';

/** Per-id coverage state. */
export type CoverageState = 'covered' | 'missing' | 'duplicated' | 'not-run';

/** Release paths the wiring matrix reports. */
export type CoverageWiringPath =
  | 'default'
  | 'collect'
  | 'nightly'
  | 'self-check';

/** One required id with its raw present count and state. */
export interface CoverageContractRow {
  readonly id: string;
  readonly family: CoverageFamily;
  readonly required: true;
  /** Raw occurrences in the enumerated suite; duplicates show as 2 or more. */
  readonly present: number;
  readonly state: CoverageState;
}

/** One family's required ids summarized; `present` is the unique count. */
export interface CoverageFamilySummary {
  readonly family: CoverageFamily;
  readonly ran: boolean;
  readonly required: number;
  readonly present: number;
  readonly missing: readonly string[];
  readonly duplicates: readonly string[];
  readonly rows: readonly CoverageContractRow[];
}

/** A suite margin shown beside its coverage completeness. */
export interface CoverageMargin {
  readonly suite: CoverageFamily;
  readonly state: 'held' | 'breached' | 'not-run';
  readonly failures: number | null;
  readonly coverageComplete: boolean;
  /** False when the margin is uncovered, so it can never read as a pass. */
  readonly readableAsPass: boolean;
  readonly detail: string;
}

/** One release path and whether it asserts and reports coverage. */
export interface CoverageWiringEntry {
  readonly path: CoverageWiringPath;
  readonly file: string;
  readonly entryPoint: string;
  readonly assertsCoverage: boolean;
  readonly reachesReleaseReport: boolean;
}

/** Measured margin for one suite. */
export interface CoverageMarginInput {
  readonly held: boolean;
  readonly failures: number;
}

/** Caller-supplied ids and margins; null means the suite did not run. */
export interface CoverageContractInput {
  readonly exploitBotIds?: readonly string[] | null;
  readonly metamorphicIds?: readonly string[] | null;
  readonly exploitMargin?: CoverageMarginInput | null;
  readonly metamorphicMargin?: CoverageMarginInput | null;
  readonly wiring?: readonly CoverageWiringEntry[];
}

/** The contract table, margins and wiring projected into the release artifact. */
export interface CoverageContract {
  readonly exploitBots: CoverageFamilySummary;
  readonly metamorphic: CoverageFamilySummary;
  readonly margins: readonly CoverageMargin[];
  readonly wiring: readonly CoverageWiringEntry[];
  readonly complete: boolean;
  readonly wiringComplete: boolean;
}

/**
 * Declared wiring per release path. `default` is the release workflow, which
 * asserts coverage before running and collects the V13 report through its
 * validity-gates step; the three CLI modes are the entry points in
 * `scripts/validity-gates.ts`. The unit test checks each declaration against
 * the source instead of trusting the table.
 */
export const COVERAGE_WIRING: readonly CoverageWiringEntry[] = [
  {
    path: 'default',
    file: 'scripts/release.ts',
    entryPoint: 'runReleaseWorkflow',
    assertsCoverage: true,
    reachesReleaseReport: true,
  },
  {
    path: 'collect',
    file: 'scripts/validity-gates.ts',
    entryPoint: 'runCollection',
    assertsCoverage: true,
    reachesReleaseReport: true,
  },
  {
    path: 'nightly',
    file: 'scripts/validity-gates.ts',
    entryPoint: 'runNightly',
    assertsCoverage: true,
    reachesReleaseReport: false,
  },
  {
    path: 'self-check',
    file: 'scripts/validity-gates.ts',
    entryPoint: 'runSelfCheck',
    assertsCoverage: true,
    reachesReleaseReport: true,
  },
];

function summarizeFamily(
  family: CoverageFamily,
  requiredIds: readonly string[],
  presentIds: readonly string[] | null,
): CoverageFamilySummary {
  if (presentIds === null) {
    const rows: CoverageContractRow[] = requiredIds.map((id) => ({
      id,
      family,
      required: true,
      present: 0,
      state: 'not-run',
    }));
    return {
      family,
      ran: false,
      required: requiredIds.length,
      present: 0,
      missing: [],
      duplicates: [],
      rows,
    };
  }
  const counts = new Map<string, number>();
  for (const id of presentIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  const missing = requiredIds.filter((id) => !counts.has(id));
  const duplicates = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id)
    .sort();
  const rows: CoverageContractRow[] = requiredIds.map((id) => {
    const count = counts.get(id) ?? 0;
    return {
      id,
      family,
      required: true,
      present: count,
      state:
        count === 0
          ? ('missing' as const)
          : count > 1
            ? ('duplicated' as const)
            : ('covered' as const),
    };
  });
  return {
    family,
    ran: true,
    required: requiredIds.length,
    present: requiredIds.filter((id) => counts.has(id)).length,
    missing,
    duplicates,
    rows,
  };
}

function marginFor(
  suite: CoverageFamily,
  summary: CoverageFamilySummary,
  input: CoverageMarginInput | null,
): CoverageMargin {
  const coverageComplete =
    summary.ran &&
    summary.missing.length === 0 &&
    summary.duplicates.length === 0;
  const coverageText = coverageComplete
    ? `coverage complete (${summary.present} of ${summary.required})`
    : summary.ran
      ? `coverage incomplete (${summary.present} of ${summary.required})`
      : 'coverage not asserted';
  if (input === null) {
    return {
      suite,
      state: 'not-run',
      failures: null,
      coverageComplete,
      readableAsPass: false,
      detail: `not run - ${coverageText}`,
    };
  }
  return {
    suite,
    state: input.held ? 'held' : 'breached',
    failures: input.failures,
    coverageComplete,
    readableAsPass: input.held && coverageComplete,
    detail: `margin ${input.held ? 'held' : 'breached'} with ${input.failures} failure(s) - ${coverageText}`,
  };
}

/** Builds the contract from the live suites unless ids or margins are supplied. */
export function buildCoverageContract(
  input: CoverageContractInput = {},
): CoverageContract {
  const exploitSuite =
    input.exploitBotIds === undefined ? runExploitBotSuite() : undefined;
  const metamorphicSuite =
    input.metamorphicIds === undefined ? runMetamorphicSuite() : undefined;
  const exploitBots = summarizeFamily(
    'exploit-bots',
    EXPLOIT_BOT_IDS,
    input.exploitBotIds !== undefined
      ? input.exploitBotIds
      : (exploitSuite?.results.map((result) => result.botId) ?? null),
  );
  const metamorphic = summarizeFamily(
    'metamorphic-relations',
    REQUIRED_METAMORPHIC_IDS,
    input.metamorphicIds !== undefined
      ? input.metamorphicIds
      : METAMORPHIC_RELATIONS.map((relation) => relation.id),
  );
  const exploitMargin =
    input.exploitMargin !== undefined
      ? input.exploitMargin
      : exploitSuite === undefined
        ? null
        : {
            held: exploitSuite.marginHeld,
            failures: exploitSuite.confirmedScoreBreaking,
          };
  const metamorphicMargin =
    input.metamorphicMargin !== undefined
      ? input.metamorphicMargin
      : metamorphicSuite === undefined
        ? null
        : {
            held: metamorphicSuite.pass,
            failures: metamorphicSuite.results.filter((result) => !result.pass)
              .length,
          };
  const margins: CoverageMargin[] = [
    marginFor('exploit-bots', exploitBots, exploitMargin),
    marginFor('metamorphic-relations', metamorphic, metamorphicMargin),
  ];
  const wiring = input.wiring ?? COVERAGE_WIRING;
  // The nightly entry is a static-only path by design: it asserts coverage but
  // does not reach the release report, so only the release paths must reach it.
  const releaseWiring = wiring.filter((entry) => entry.path !== 'nightly');
  return {
    exploitBots,
    metamorphic,
    margins,
    wiring,
    complete:
      exploitBots.ran &&
      metamorphic.ran &&
      exploitBots.missing.length === 0 &&
      exploitBots.duplicates.length === 0 &&
      metamorphic.missing.length === 0 &&
      metamorphic.duplicates.length === 0,
    wiringComplete:
      wiring.every((entry) => entry.assertsCoverage) &&
      releaseWiring.every((entry) => entry.reachesReleaseReport),
  };
}
