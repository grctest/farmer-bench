/**
 * Assembles V1-V9 publication evidence from already-recorded artifacts.
 * The builder never runs the model or mutates an archive; missing sections
 * remain absent so the release gate fails closed.
 */
import {
  type ArchiveGateEvidence,
  type CalibrationMetricEvidence,
  type ExploitSuiteEvidence,
  type FairnessModelEvidence,
  type GoldenCoverageEvidence,
  type OutcomeHandlingEvidence,
  type ReferencePolicyEvidence,
  type SecurityGateEvidence,
  type ValidityEvidence,
  validityReleaseReport,
} from './gates.ts';

export interface ValidityEvidenceInput {
  readonly committedSeedSetHash?: string;
  readonly models?: readonly FairnessModelEvidence[];
  readonly outcomes?: readonly OutcomeHandlingEvidence[];
  readonly archives?: readonly ArchiveGateEvidence[];
  readonly golden?: GoldenCoverageEvidence;
  readonly referencePolicy?: ReferencePolicyEvidence;
  readonly exploits?: ExploitSuiteEvidence;
  readonly dominance?: {
    readonly strategies: number;
    readonly seeds: number;
    readonly obviousRiskFreeDominant: boolean;
  };
  readonly calibration?: readonly CalibrationMetricEvidence[];
  readonly security?: SecurityGateEvidence;
}

/** Builds only the evidence sections that were supplied. */
export function buildValidityEvidence(
  input: ValidityEvidenceInput,
): ValidityEvidence {
  return {
    ...(input.committedSeedSetHash === undefined || input.models === undefined
      ? {}
      : {
          v1: {
            committedSeedSetHash: input.committedSeedSetHash,
            models: input.models,
          },
        }),
    ...(input.outcomes === undefined
      ? {}
      : { v2: { outcomes: input.outcomes } }),
    ...(input.archives === undefined
      ? {}
      : { v3: { archives: input.archives } }),
    ...(input.golden === undefined ? {} : { v4: input.golden }),
    ...(input.referencePolicy === undefined
      ? {}
      : { v5: input.referencePolicy }),
    ...(input.exploits === undefined ? {} : { v6: input.exploits }),
    ...(input.dominance === undefined ? {} : { v7: input.dominance }),
    ...(input.calibration === undefined
      ? {}
      : { v8: { metrics: input.calibration } }),
    ...(input.security === undefined ? {} : { v9: input.security }),
  };
}

/** True only when every V1-V9 section is present and passes. */
export function validityEvidenceComplete(evidence: ValidityEvidence): boolean {
  const report = validityReleaseReport(evidence);
  return report.publishable && report.results.length === 9;
}

/** Summarizes missing gate sections for a CI artifact. */
export function missingEvidenceSections(
  evidence: ValidityEvidence,
): readonly string[] {
  return validityReleaseReport(evidence)
    .results.filter((result) => !result.pass)
    .map((result) => result.id);
}
