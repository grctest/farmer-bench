import { buildBaselineEvidence } from './baseline-evidence.ts';
import { missingMandatoryGateIds, type ValidityGateId } from './benchmark.ts';
import type {
  ValidityCompletenessView,
  ValidityGateRowView,
  ValidityReleaseView,
  ValiditySectionRowView,
  ValiditySecurityRowView,
  ValiditySecurityView,
  ValiditySummaryView,
} from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server evidence#Validity summary and benchmark readout]]
// @lat: [[operator-dashboard#Operator dashboard#Server evidence]]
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
  readonly security?: ValiditySecurityInput;
  readonly release?: ValidityReleaseInput;
}

/** Measured tool boundary, declared versus exposed, as the V9 verifier reads it. */
export interface ValiditySecurityBoundary {
  readonly declaredTools: readonly string[];
  readonly exposedTools: readonly string[];
  readonly undeclared: readonly string[];
  readonly missing: readonly string[];
}

/**
 * What the report route can prove about V9. Every field is optional: an
 * absent value is rendered as unavailable or not scanned, never as a pass.
 */
export interface ValiditySecurityInput {
  readonly boundary?: ValiditySecurityBoundary;
  readonly secretScan?: {
    readonly state: 'clean' | 'hit';
    readonly hitCount: number;
  };
  /** How the record was assembled: measured fields, a stub claim or a mix. */
  readonly recordSource?: 'measured' | 'stub' | 'mixed';
  readonly commitmentRecorded?: boolean;
  readonly parityPublished?: boolean;
  readonly releaseCallers?: readonly string[];
  readonly gateState?: 'pass' | 'fail' | 'not-evaluated';
  readonly gateDetail?: string;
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

/** Tool names are copyable but the card stays bounded; the count is always shown. */
const MAX_SECURITY_TOOL_NAMES = 12;

const SECURITY_NOTE =
  'V9 is decided by the validity release tooling. This section shows only what the run record and the live tool registry prove: an unmeasured value is unavailable, and a scan that did not run is never clean.';

function boundedNames(names: readonly string[]): string {
  if (names.length === 0) return 'none';
  const shown = names.slice(0, MAX_SECURITY_TOOL_NAMES);
  const hidden = names.length - shown.length;
  return `${shown.join(', ')}${hidden > 0 ? `, +${hidden} more` : ''}`;
}

function toolBoundaryRow(
  boundary: ValiditySecurityBoundary | undefined,
): ValiditySecurityRowView {
  if (boundary === undefined) {
    return {
      id: 'tool-boundary',
      label: 'Declared versus exposed tools',
      state: 'unavailable',
      detail:
        'The tool surface is not recorded with this run, so the boundary cannot be measured here. The V9 boundary measurement runs in the validity CLI.',
      source: 'not stored',
    };
  }
  const clean =
    boundary.undeclared.length === 0 && boundary.missing.length === 0;
  return {
    id: 'tool-boundary',
    label: 'Declared versus exposed tools',
    state: clean ? 'pass' : 'fail',
    detail: `${boundary.declaredTools.length} declared, ${boundary.exposedTools.length} exposed; undeclared: ${boundedNames(boundary.undeclared)}; declared but not exposed: ${boundedNames(boundary.missing)}.`,
    source: 'boundary measurement (live registry)',
  };
}

function secretScanRow(
  scan: ValiditySecurityInput['secretScan'],
): ValiditySecurityRowView {
  if (scan === undefined) {
    return {
      id: 'secret-scan',
      label: 'Secret scan',
      state: 'not-scanned',
      detail:
        'No secret scan result is stored with this run. A scan that did not run is never shown as clean.',
      source: 'not run',
    };
  }
  if (scan.state === 'hit') {
    return {
      id: 'secret-scan',
      label: 'Secret scan',
      state: 'fail',
      detail: `${scan.hitCount} credential-shaped hit(s) - count only; matched values are redacted and never shown.`,
      source: 'secret scan',
    };
  }
  return {
    id: 'secret-scan',
    label: 'Secret scan',
    state: 'pass',
    detail: '0 credential-shaped values found in the scanned public payloads.',
    source: 'secret scan',
  };
}

function provenanceRecordRow(
  recordSource: ValiditySecurityInput['recordSource'],
): ValiditySecurityRowView {
  if (recordSource === 'measured') {
    return {
      id: 'record-provenance',
      label: 'Record provenance',
      state: 'pass',
      detail: 'Every V9 field came from a boundary measurement or a scan.',
      source: 'boundary measurement',
    };
  }
  if (recordSource === 'stub') {
    return {
      id: 'record-provenance',
      label: 'Record provenance',
      state: 'fail',
      detail:
        'The record was assembled from a stub boolean, not a measurement - that is a finding, not a pass.',
      source: 'defaulted boolean',
    };
  }
  if (recordSource === 'mixed') {
    return {
      id: 'record-provenance',
      label: 'Record provenance',
      state: 'not-evaluated',
      detail:
        'Some V9 fields were defaulted booleans; a defaulted field is not a measurement.',
      source: 'mixed measurement and default',
    };
  }
  return {
    id: 'record-provenance',
    label: 'Record provenance',
    state: 'unavailable',
    detail:
      'No V9 record is stored with this run, so every V9 field would be a defaulted boolean rather than a measurement.',
    source: 'not stored',
  };
}

function disclosureRow(input: ValiditySecurityInput): ValiditySecurityRowView {
  const commitment = input.commitmentRecorded === true;
  const parity = input.parityPublished === true;
  const callers = input.releaseCallers;
  if (!commitment && !parity && callers === undefined) {
    return {
      id: 'disclosure',
      label: 'Seed disclosure and parity',
      state: 'unavailable',
      detail:
        'No disclosure evidence is stored with this run; the seed itself is never shown.',
      source: 'not stored',
    };
  }
  const wired = parity && callers !== undefined && callers.length > 0;
  return {
    id: 'disclosure',
    label: 'Seed disclosure and parity',
    state: wired ? 'pass' : 'not-evaluated',
    detail: `Seed commitment ${commitment ? 'recorded (digest only - the seed itself is never shown)' : 'not recorded'}; prompt parity ${parity ? 'published' : 'not published'}; release callers ${callers === undefined ? 'not published' : callers.length === 0 ? 'none' : callers.join(', ')}.`,
    source: wired ? 'disclosure check' : 'run provenance (commitment only)',
  };
}

function verdictRow(
  gateState: ValiditySecurityInput['gateState'],
  gateDetail: string | undefined,
): ValiditySecurityRowView {
  const state = gateState ?? 'not-evaluated';
  return {
    id: 'verdict',
    label: 'V9 gate verdict',
    state,
    detail:
      gateDetail ??
      (state === 'not-evaluated'
        ? 'The release report did not evaluate V9 for this run.'
        : `The release report marks V9 ${state}.`),
    source: state === 'not-evaluated' ? 'not stored' : 'release report',
  };
}

/**
 * V9 tool-boundary summary: declared versus exposed tools, secret scan,
 * record provenance, disclosure and the gate verdict. Absent evidence stays
 * visible as unavailable or not scanned, and a secret hit is a count only.
 */
export function buildSecuritySummary(
  input: ValiditySecurityInput = {},
): ValiditySecurityView {
  const boundary = input.boundary;
  const scan = input.secretScan;
  return {
    rows: [
      toolBoundaryRow(boundary),
      secretScanRow(scan),
      provenanceRecordRow(input.recordSource),
      disclosureRow(input),
      verdictRow(input.gateState, input.gateDetail),
    ],
    declaredTools: boundary?.declaredTools.length ?? null,
    exposedTools: boundary?.exposedTools.length ?? null,
    undeclaredTools:
      boundary?.undeclared.slice(0, MAX_SECURITY_TOOL_NAMES) ?? [],
    missingTools: boundary?.missing.slice(0, MAX_SECURITY_TOOL_NAMES) ?? [],
    secretScan: scan?.state ?? 'not-scanned',
    secretHitCount: scan?.hitCount ?? 0,
    verdict: input.gateState ?? 'not-evaluated',
    note: SECURITY_NOTE,
  };
}

const COMPLETENESS_NOTE =
  'A section counts only when the release report attached to this run carries it and it passes. A section the report does not carry is missing - never defaulted to pass.';

const RELEASE_WIRING_STEP = 'validity:gates --collect -> publish';

/**
 * Section checklist from an attached release report. The mandatory ids come
 * from the validity authority, so an absent report lists every required id as
 * missing instead of guessing. `complete` mirrors the evidence-completeness
 * check: the report is publishable and no mandatory id is missing.
 */
export function buildEvidenceCompleteness(
  release?: ValidityReleaseInput,
): ValidityCompletenessView {
  const reported = new Map(
    (release?.results ?? []).map((result) => [result.id, result] as const),
  );
  const presentIds = RELEASE_GATE_IDS.filter((id) =>
    reported.has(id),
  ) as readonly ValidityGateId[];
  const requiredIds = missingMandatoryGateIds([]);
  const missingIds = missingMandatoryGateIds(presentIds);
  const rows: readonly ValiditySectionRowView[] = RELEASE_GATE_IDS.map((id) => {
    const result = reported.get(id);
    const present = result !== undefined;
    const passing = result?.pass === true;
    const required = requiredIds.includes(id as ValidityGateId);
    return {
      gateId: id,
      name:
        result !== undefined && result.name.length > 0
          ? result.name
          : (GATE_LABELS[id] ?? id),
      required,
      present,
      passing,
      source: present ? 'release report' : 'not stored',
      state: present
        ? passing
          ? 'pass'
          : 'fail'
        : required
          ? 'missing'
          : 'not-evaluated',
    };
  });
  return {
    rows,
    requiredIds,
    presentCount: rows.filter((row) => row.present).length,
    passingCount: rows.filter((row) => row.passing).length,
    missingIds,
    failingIds: rows
      .filter((row) => row.present && !row.passing)
      .map((row) => row.gateId),
    complete: release?.publishable === true && missingIds.length === 0,
    wiring: {
      releaseConsults: true,
      step: RELEASE_WIRING_STEP,
      detail:
        'The release workflow collects evidence, then runs publish; the publication gate refuses to publish while mandatory evidence is incomplete.',
    },
    note: COMPLETENESS_NOTE,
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
    security: buildSecuritySummary(input.security),
    baselines: buildBaselineEvidence(),
    completeness: buildEvidenceCompleteness(input.release),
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
    summary: {
      ...summary,
      completeness: buildEvidenceCompleteness(release),
    },
    note: RELEASE_NOTE,
  };
}
