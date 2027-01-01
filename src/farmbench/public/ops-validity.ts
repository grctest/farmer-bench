/** Generated operational public facet: validity. */

// @lat: [[api-barrels#API barrels#Operations facets#Configuration and versioning]]
export {
  expectedOperatorContentHash,
  OPERATOR_EVIDENCE_DEFAULT_FILE,
  type OperatorEvidenceIntegrity,
  type OperatorEvidenceReader,
  verifyOperatorEvidenceIntegrity,
} from '../catalog/operator-evidence-integrity.ts';
export { OPERATOR_EVIDENCE_CONTENT_HASH } from '../catalog/source-register.ts';
export {
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from '../validity/baselines.ts';
export {
  assertCalibrationBlockerRegistry,
  CALIBRATION_ACCEPTANCE_BLOCKERS,
  type CalibrationBlocker,
  type CalibrationBlockerKind,
  type CalibrationBlockerReconciliation,
  calibrationBlockerReconciliation,
} from '../validity/calibration.ts';
export {
  authorityLivenessGate,
  measureLiveToolBoundary,
} from '../validity/capabilities.ts';
export type {
  CatalogProvenanceConstant,
  CatalogProvenanceCounts,
  CatalogProvenanceOptions,
  CatalogProvenanceRegister,
  CatalogProvenanceTag,
} from '../validity/catalog-provenance.ts';
export {
  CATALOG_PROVENANCE_ROW_LIMIT,
  catalogProvenanceConstantIds,
  catalogProvenanceRegister,
  catalogProvenanceTag,
} from '../validity/catalog-provenance.ts';
export type {
  ArchiveEvidenceInput,
  AutomatedValidityEvidenceInput,
  AutomatedValidityEvidenceWithStanceInput,
  CalibrationEvidenceMetrics,
  FairnessBundleOptions,
  FairnessManifestAttempt,
  StanceSeparabilityEvidenceInput,
  ValidityEvidenceInput,
} from '../validity/evidence.ts';
export {
  buildValidityEvidence,
  collectArchiveEvidence,
  collectAutomatedValidityEvidence,
  collectAutomatedValidityEvidenceWithStance,
  collectStanceSeparabilityEvidence,
  fairnessBundleFromSeason,
  fairnessRecomputationFromAttempts,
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
  CalibrationBlockerEvidence,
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
  calibrationEvidenceBlockersValid,
  evaluateValidityGates,
  isStrictReleaseProfile,
  missingMandatoryGateIds,
  operatorEvidenceIntegrityValid,
  portableSealsEvidenceValid,
  STRICT_RELEASE_GATE_IDS,
  validityReleaseReport,
} from '../validity/gates.ts';
export { verifyPortableSeal } from '../validity/production-verifiers.ts';
export type {
  PartialReferenceAttestation,
  ReferenceLensSample,
  ReferenceSampleGate,
  ReferenceSampleInput,
  ReferenceSeedSample,
} from '../validity/reference-sample.ts';
export {
  assertReferenceSampleBounds,
  collectPartialReferenceEvidence,
  partialReferenceFingerprint,
  REFERENCE_SAMPLE_DOMAIN,
} from '../validity/reference-sample.ts';
