import type { ValidityGateRowView, ValiditySummaryView } from './protocol.ts';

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

const EVIDENCE_NOTE =
  'Gate evidence is assembled by the release tooling; this summary reports only what the run record proves.';

function manifestRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (!input.manifestPresent) {
    return {
      id: 'manifest',
      label: 'Run manifest',
      state: 'not-reported',
      detail: 'manifest.json is absent',
    };
  }
  if (input.manifestVerified === true) {
    return {
      id: 'manifest',
      label: 'Run manifest',
      state: 'pass',
      detail: 'manifest matches the latest state',
    };
  }
  return {
    id: 'manifest',
    label: 'Run manifest',
    state: 'fail',
    detail: 'manifest.json is present but does not match the latest state',
  };
}

function archiveRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (!input.archivePresent) {
    return {
      id: 'archive',
      label: 'Run archive',
      state: 'not-reported',
      detail: 'archive.json is absent',
    };
  }
  if (input.archiveVerified === true) {
    return {
      id: 'archive',
      label: 'Run archive',
      state: 'pass',
      detail: 'archive manifest and recorded files verify',
    };
  }
  return {
    id: 'archive',
    label: 'Run archive',
    state: 'fail',
    detail: 'archive.json is present but does not verify',
  };
}

function rankingRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (input.excludedFromRanking === true) {
    return {
      id: 'ranking',
      label: 'Ranking eligibility',
      state: 'self-attested',
      detail: 'run is excluded from ranking',
    };
  }
  if (input.ranked === true) {
    return {
      id: 'ranking',
      label: 'Ranking eligibility',
      state: 'pass',
      detail: 'run is ranked',
    };
  }
  return {
    id: 'ranking',
    label: 'Ranking eligibility',
    state: 'not-reported',
    detail: 'no ranking record for this run',
  };
}

function outcomeRow(input: ValiditySummaryInput): ValidityGateRowView {
  if (input.failureClass !== undefined && input.failureClass.length > 0) {
    return {
      id: 'outcome',
      label: 'Run outcome',
      state: 'fail',
      detail: `failure class: ${input.failureClass}`,
    };
  }
  if (input.scorePresent) {
    return {
      id: 'outcome',
      label: 'Run outcome',
      state: 'pass',
      detail: 'scored without a failure class',
    };
  }
  return {
    id: 'outcome',
    label: 'Run outcome',
    state: 'not-reported',
    detail: 'no score recorded',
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
    };
  }
  return {
    id: 'provenance',
    label: 'Provenance fingerprint',
    state: 'not-reported',
    detail: 'no provenance fingerprint for this run',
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
