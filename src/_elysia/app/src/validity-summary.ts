import type {
  ValidityGateRowView,
  ValidityReleaseView,
  ValiditySummaryView,
} from './protocol.ts';

export interface ValiditySummaryInput {
  readonly manifestPresent: boolean;
  readonly manifestVerified?: boolean;
  readonly archivePresent: boolean;
  readonly archiveVerified?: boolean;
  readonly ranked?: boolean;
  readonly excludedFromRanking?: boolean;
  readonly failureClass?: string;
  readonly provenanceFingerprint?: string;
  readonly scorePresent: boolean;
}

/**
 * Structural shape of the release report produced by the validity gate
 * evaluator. Kept structural so this module never imports engine internals.
 */
export interface ValidityReleaseInput {
  readonly publishable: boolean;
  readonly results: readonly {
    readonly id: string;
    readonly name: string;
    readonly pass: boolean;
    readonly evidence: string;
  }[];
}

const EVIDENCE_NOTE =
  'Gate evidence is assembled by the release tooling; this summary reports only what the run record proves.';

const RELEASE_NOTE =
  'The V1-V13 release report is produced by the release tooling and is not stored with this run. Rows without evidence are marked not evaluated instead of being hidden or guessed.';

/** Gate labels mirroring the engine gate set, used only for unevaluated rows. */
const GATE_LABELS: Readonly<Record<string, string>> = {
  V1: 'Deterministic fairness',
  V2: 'Run completion handling',
  V3: 'Archive integrity and reporting',
  V4: 'Rule and scoring correctness',
  V5: 'Farm feasibility',
  V6: 'Exploit resistance',
  V7: 'Dominance',
  V8: 'Simulation calibration',
  V9: 'Tool-boundary security',
  V10: 'Ranked sample sufficiency',
  V11: 'Nightly harness and baseline',
  V12: 'Seed disclosure and prompt parity',
  V13: 'Exploit and metamorphic coverage',
};

/** Gate ids in publication order; V10-V12 are the conditional gates. */
export const RELEASE_GATE_IDS = Object.keys(GATE_LABELS);

/** What independently decides each gate, named for the row's verifier chip. */
const GATE_VERIFIERS: Readonly<Record<string, string>> = {
  V1: 'fairness evidence + seed-set verifier',
  V2: 'outcome exclusion policy',
  V3: 'archive verifier',
  V4: 'golden fixtures',
  V5: 'reference policy',
  V6: 'exploit suite verifier',
  V7: 'dominance sweep',
  V8: 'calibration bands',
  V9: 'security verifier',
  V10: 'rankability policy',
  V11: 'nightly harness verifier',
  V12: 'disclosure probe + profile parity',
  V13: 'coverage verifier',
};

function manifestRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (!input.manifestPresent) {
    return {
      id: 'manifest',
      label: 'Run manifest',
      state: 'not-reported',
      detail: 'manifest.json is absent',
      verifierClass: 'run-manifest verifier',
      evidence: 'no manifest.json in the run directory',
      artifactRef: 'manifest.json',
    };
  }
  if (input.manifestVerified === true) {
    return {
      id: 'manifest',
      label: 'Run manifest',
      state: 'pass',
      detail: 'manifest matches the latest state',
      verifierClass: 'run-manifest verifier',
      evidence: 'manifest.json matches the latest state snapshot and catalog pin',
      artifactRef: 'manifest.json',
    };
  }
  return {
    id: 'manifest',
    label: 'Run manifest',
    state: 'fail',
    detail: 'manifest.json is present but does not match the latest state',
    verifierClass: 'run-manifest verifier',
    evidence: 'manifest.json is present but does not match the latest state',
    artifactRef: 'manifest.json',
  };
}

function archiveRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (!input.archivePresent) {
    return {
      id: 'archive',
      label: 'Run archive',
      state: 'not-reported',
      detail: 'archive.json is absent',
      verifierClass: 'archive verifier',
      evidence: 'no archive.json in the run directory',
      artifactRef: 'archive.json',
    };
  }
  if (input.archiveVerified === true) {
    return {
      id: 'archive',
      label: 'Run archive',
      state: 'pass',
      detail: 'archive manifest and recorded files verify',
      verifierClass: 'archive verifier',
      evidence: 'archive.json entries and root hash verify',
      artifactRef: 'archive.json',
    };
  }
  return {
    id: 'archive',
    label: 'Run archive',
    state: 'fail',
    detail: 'archive.json is present but does not verify',
    verifierClass: 'archive verifier',
    evidence: 'archive.json is present but its entries or root hash do not verify',
    artifactRef: 'archive.json',
  };
}

function rankingRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (input.excludedFromRanking === true) {
    return {
      id: 'ranking',
      label: 'Ranking eligibility',
      state: 'self-attested',
      detail: 'run is excluded from ranking',
      verifierClass: 'rankability policy',
      evidence: 'the run result record marks this run excluded from ranking',
      artifactRef: 'run result record',
    };
  }
  if (input.ranked === true) {
    return {
      id: 'ranking',
      label: 'Ranking eligibility',
      state: 'pass',
      detail: 'run is ranked',
      verifierClass: 'rankability policy',
      evidence: 'the run result record marks this run rankable',
      artifactRef: 'run result record',
    };
  }
  return {
    id: 'ranking',
    label: 'Ranking eligibility',
    state: 'not-reported',
    detail: 'no ranking record for this run',
    verifierClass: 'rankability policy',
    evidence: 'no ranking record for this run',
    artifactRef: 'run result record',
  };
}

function outcomeRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (input.failureClass !== undefined && input.failureClass.length > 0) {
    return {
      id: 'outcome',
      label: 'Run outcome',
      state: 'fail',
      detail: `failure class: ${input.failureClass}`,
      verifierClass: 'outcome exclusion policy',
      evidence: `the run result record carries failure class ${input.failureClass}`,
      artifactRef: 'run result record',
    };
  }
  if (input.scorePresent) {
    return {
      id: 'outcome',
      label: 'Run outcome',
      state: 'pass',
      detail: 'scored without a failure class',
      verifierClass: 'outcome exclusion policy',
      evidence: 'a score is stored and no failure class is recorded',
      artifactRef: 'run score record',
    };
  }
  return {
    id: 'outcome',
    label: 'Run outcome',
    state: 'not-reported',
    detail: 'no score recorded',
    verifierClass: 'outcome exclusion policy',
    evidence: 'no score recorded for this run',
    artifactRef: 'run score record',
  };
}

function provenanceRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (
    input.provenanceFingerprint !== undefined &&
    input.provenanceFingerprint.length > 0
  ) {
    return {
      id: 'provenance',
      label: 'Provenance fingerprint',
      state: 'pass',
      detail: 'provenance fingerprint is recorded',
      verifierClass: 'provenance record',
      evidence: `fingerprint ${input.provenanceFingerprint}`,
      artifactRef: 'run result record',
    };
  }
  return {
    id: 'provenance',
    label: 'Provenance fingerprint',
    state: 'not-reported',
    detail: 'no provenance fingerprint for this run',
    verifierClass: 'provenance record',
    evidence: 'no provenance fingerprint for this run',
    artifactRef: 'run result record',
  };
}

export function buildValiditySummary(
  input: ValiditySummaryInput,
): ValiditySummaryView {
  const rows: readonly ValidityGateRowView[] = [
    manifestRow(input),
    archiveRow(input),
    rankingRow(input),
    outcomeRow(input),
    provenanceRow(input),
  ];
  return {
    rows,
    releaseReady: rows.every((row) => row.state === 'pass'),
    note: EVIDENCE_NOTE,
  };
}

/**
 * Release rows for V1-V13. A supplied release report decides its gates; every
 * gate the report does not cover is `not-evaluated` with the reason stated.
 */
export function buildReleaseGates(
  release?: ValidityReleaseInput,
): readonly ValidityGateRowView[] {
  const reported = new Map(
    (release?.results ?? []).map((result) => [result.id, result] as const),
  );
  return RELEASE_GATE_IDS.map((id) => {
    const result = reported.get(id);
    if (result === undefined) {
      return {
        id,
        label: GATE_LABELS[id] ?? id,
        state: 'not-evaluated',
        detail: 'release evidence for this gate is not attached to the run',
        verifierClass: GATE_VERIFIERS[id] ?? 'release tooling',
      };
    }
    return {
      id,
      label: result.name.length > 0 ? result.name : (GATE_LABELS[id] ?? id),
      state: result.pass ? 'pass' : 'fail',
      evidence: result.evidence,
      verifierClass: GATE_VERIFIERS[id] ?? 'release tooling',
    };
  });
}

/**
 * Combines the run-record summary with the V1-V13 release rows. The verdict is
 * publishable only when a supplied release report says so and every run-artifact
 * row passes; otherwise the reason names what is missing.
 */
export function buildValidityRelease(
  summary: ValiditySummaryView,
  release?: ValidityReleaseInput,
): ValidityReleaseView {
  const gates = buildReleaseGates(release);
  const unevaluated = gates.filter((gate) => gate.state === 'not-evaluated');
  const failed = gates.filter((gate) => gate.state === 'fail');
  const artifactFailures = summary.rows.filter((row) => row.state !== 'pass');
  const publishable =
    release?.publishable === true &&
    failed.length === 0 &&
    unevaluated.length === 0 &&
    artifactFailures.length === 0;
  const reason = publishable
    ? 'The release report passed every gate and the run artifacts verify.'
    : release === undefined
      ? 'No release report is stored with this run, so V1-V13 cannot be decided here.'
      : failed.length > 0
        ? `Release gates failed: ${failed.map((gate) => gate.id).join(', ')}.`
        : unevaluated.length > 0
          ? `Release gates not evaluated: ${unevaluated.map((gate) => gate.id).join(', ')}.`
          : `Run-artifact rows are not passing: ${artifactFailures.map((row) => row.id).join(', ')}.`;
  return {
    publishable,
    reason,
    gates,
    missingGateIds: gates
      .filter((gate) => gate.state !== 'pass')
      .map((gate) => gate.id),
    summary,
    note: RELEASE_NOTE,
  };
}
