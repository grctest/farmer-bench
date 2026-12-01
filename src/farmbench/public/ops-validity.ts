// @lat: [[api-barrels#API barrels#Operations facets]]
/** Generated operational public facet: validity. */

export {
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from '../validity/baselines.ts';
export { authorityLivenessGate } from '../validity/capabilities.ts';
export type {
  ArchiveEvidenceInput,
  AutomatedValidityEvidenceInput,
  ValidityEvidenceInput,
} from '../validity/evidence.ts';
export {
  buildValidityEvidence,
  collectArchiveEvidence,
  collectAutomatedValidityEvidence,
  missingEvidenceSections,
  parseCalibrationEvidence,
  validityEvidenceComplete,
} from '../validity/evidence.ts';
export type {
  AdvancedSystemsExploitCheckId,
  AdvancedSystemsExploitInput,
  AdvancedSystemsExploitResult,
} from '../validity/exploits.ts';
export {
  ADVANCED_SYSTEMS_EXPLOIT_CHECK_IDS,
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
  runAdvancedSystemsExploitChecks,
} from '../validity/exploits.ts';
export type {
  ArchiveGateEvidence,
  CalibrationMetricEvidence,
  DominanceEvidence,
  ExploitSuiteEvidence,
  FairnessModelEvidence,
  GoldenCoverageEvidence,
  OutcomeHandlingEvidence,
  ReferencePolicyEvidence,
  RunOutcomeStatus,
  SecurityGateEvidence,
  ValidityEvidence,
  ValidityGateId,
  ValidityGateResult,
  ValidityReleaseReport,
  ValidityVerifiers,
} from '../validity/gates.ts';
export {
  authorityEvidenceValid,
  evaluateValidityGates,
  isStrictReleaseProfile,
  missingMandatoryGateIds,
  portableSealsEvidenceValid,
  STRICT_RELEASE_GATE_IDS,
  validityReleaseReport,
} from '../validity/gates.ts';
export { verifyPortableSeal } from '../validity/production-verifiers.ts';
