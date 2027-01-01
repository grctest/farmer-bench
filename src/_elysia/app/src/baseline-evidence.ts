/**
 * The committed operator-baseline claim beside its honest recompute state.
 *
 * The baseline rerun is a CLI operation (`bun run validity:gates -- --baseline
 * committed`); no rerun artifact is persisted with a run. Supplied NAV,
 * finalHash and heuristic NAV therefore stay claims, and every comparison
 * field is `not-recomputed` rather than a match. Seeds travel only as
 * one-way digests.
 */
import {
  COMMITTED_BASELINE_GATE_INPUT,
  canonicalHash,
  sha256HexUtf8,
} from './benchmark.ts';
import type {
  BaselineEvidenceView,
  BaselineFieldView,
  BaselineRowView,
} from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server evidence#Baseline evidence]]
/** One-way digest scheme for a committed seed; never a reversible encoding. */
export const BASELINE_SEED_DIGEST_SCHEME = 'sha256-hex-v1';

/**
 * Where the supplied claim comes from: the committed gate input in code.
 * `scripts/baseline-emit.ts` can write an operator-baselines JSON file, but no
 * such artifact is persisted with a run, so none is read here.
 */
export const BASELINE_ARTIFACT_PATH =
  'src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT';

/** Which trust level produced a baseline verdict: the strict rerun or none. */
export const BASELINE_GATE_LABEL = 'Fail-closed on unverified claims';

/** The CLI that recomputes the committed baselines; its output is not persisted. */
export const BASELINE_RERUN_COMMAND =
  'bun run validity:gates -- --baseline committed';

export const BASELINE_EVIDENCE_NOTE =
  'Supplied baseline NAV, finalHash and heuristic NAV are claims, not facts. ' +
  'No rerun artifact is stored with this run, so neither field is compared: ' +
  `the rerun is the CLI operation \`${BASELINE_RERUN_COMMAND}\` ` +
  'and its result is not persisted. The committed gate recomputes ' +
  'every row before passing (fail-closed); the advisory gate that trusts ' +
  'supplied numbers is never shown as verified. Seeds appear only as ' +
  'one-way digests.';

function seedDigest(seed: string): string {
  return sha256HexUtf8(seed);
}

/**
 * Verifies a row's emitted digest by recomputing it from the committed seed.
 * Guards the one-way digest scheme against a drift that would silently break
 * the commitment contract.
 */
function digestMatches(seed: string, digest: string): boolean {
  return seedDigest(seed) === digest;
}

const UNVERIFIED_DETAIL =
  'supplied - unverified; no rerun artifact backs this value';

function fieldRows(entry: {
  readonly navCents: number;
  readonly finalHash?: string;
}): readonly BaselineFieldView[] {
  const nav: BaselineFieldView = {
    field: 'nav',
    unit: 'cents',
    suppliedNavCents: entry.navCents,
    state: 'not-recomputed',
    detail: UNVERIFIED_DETAIL,
  };
  if (entry.finalHash === undefined) return [nav];
  return [
    nav,
    {
      field: 'finalHash',
      unit: 'hash',
      suppliedHash: entry.finalHash,
      state: 'not-recomputed',
      detail: UNVERIFIED_DETAIL,
    },
  ];
}

function baselineRows(): {
  readonly rows: readonly BaselineRowView[];
  readonly digestCheck: 'verified' | 'mismatch';
} {
  const rows: BaselineRowView[] = [];
  let digestCheck: 'verified' | 'mismatch' = 'verified';
  const push = (row: BaselineRowView, seed: string): void => {
    if (!digestMatches(seed, row.seedDigest)) digestCheck = 'mismatch';
    rows.push(row);
  };
  for (const baseline of COMMITTED_BASELINE_GATE_INPUT.baselines) {
    push(
      {
        id: `${baseline.driverId}:${seedDigest(baseline.seed).slice(0, 12)}`,
        driverId: baseline.driverId,
        seedDigest: seedDigest(baseline.seed),
        suppliedOutcome: baseline.outcome,
        state: 'not-recomputed',
        fields: fieldRows(baseline),
      },
      baseline.seed,
    );
  }
  for (const [seed, navCents] of Object.entries(
    COMMITTED_BASELINE_GATE_INPUT.survivalistNavBySeed,
  )) {
    push(
      {
        id: `survivalist:${seedDigest(seed).slice(0, 12)}`,
        driverId: 'survivalist',
        seedDigest: seedDigest(seed),
        state: 'not-recomputed',
        fields: fieldRows({ navCents }),
      },
      seed,
    );
  }
  return { rows, digestCheck };
}

function baselineState(
  rows: readonly BaselineRowView[],
): BaselineEvidenceView['state'] {
  if (rows.some((row) => row.state === 'mismatch')) return 'mismatch';
  if (rows.length > 0 && rows.every((row) => row.state === 'verified')) {
    return 'verified';
  }
  return 'not-recomputed';
}

/**
 * Projects the committed baseline input. Supplied values are labelled claims,
 * the seed is a digest, and a missing rerun artifact yields `not-recomputed`
 * for both NAV and finalHash - never a match and never a zero.
 */
export function buildBaselineEvidence(): BaselineEvidenceView {
  const { rows, digestCheck } = baselineRows();
  return {
    gate: 'fail-closed',
    gateLabel: BASELINE_GATE_LABEL,
    state: baselineState(rows),
    seedDigestScheme: BASELINE_SEED_DIGEST_SCHEME,
    digestCheck,
    artifactDigest: canonicalHash(COMMITTED_BASELINE_GATE_INPUT),
    artifactPath: BASELINE_ARTIFACT_PATH,
    rows,
    rerun: {
      state: 'not-reported',
      command: BASELINE_RERUN_COMMAND,
      reason:
        'The recompute runs in the CLI and its NAV, finalHash and gate verdict are not stored with this run, so no recomputed value is shown.',
    },
    note: BASELINE_EVIDENCE_NOTE,
  };
}
