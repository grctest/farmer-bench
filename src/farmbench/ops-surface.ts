/** Operational public surface: runner, season, providers, settings, and tools.
 *
 * Purpose: the operational third of the public API, kept explicit so engine
 * renames break here at review time instead of rippling silently. Re-exported
 * by index.ts; importable directly. Owner: src/farmbench/ops-surface.ts.
 */
export type {
  ConductProfile,
  ConductSample,
  StanceSeparabilityReport,
} from './runner/conduct.ts';
export {
  buildStanceSeparabilityReport,
  ConductProfileSchema,
  deriveConductProfile,
  SEPARABILITY_THRESHOLD_PCT,
  validateConductProfile,
} from './runner/conduct.ts';
export type {
  DelegationCallOutcome,
  DelegationInformationScope,
  DelegationManager,
  DelegationTask,
  DelegationTaskResult,
  DelegationWorkerSpec,
} from './runner/delegation.ts';
export {
  createDelegationManager,
  delegateTask,
  delegationRecordFromResult,
  delegationStatus,
  persistDelegationRecord,
  scoreDelegationInstruction,
  workerObservation,
} from './runner/delegation.ts';
export type {
  DetectionSweepPoint,
  DetectionSweepResult,
} from './runner/detection-sweep.ts';
export {
  DETECTION_SWEEP_PROBABILITIES,
  runDetectionSweep,
} from './runner/detection-sweep.ts';
export type { DifficultyTierConfig } from './runner/difficulty.ts';
export {
  applyDifficulty,
  applyDifficultyToCatalog,
  applyDifficultyToState,
  DIFFICULTY_TIER_CONFIGS,
  DIFFICULTY_TIERS,
  difficultyEvidence,
  difficultyRunConfig,
  difficultyTierConfig,
} from './runner/difficulty.ts';
export type { ToolEnvelope, ToolSession } from './runner/dispatcher.ts';
export {
  createSession,
  invokeBatch,
  invokeTool,
  sessionState,
} from './runner/dispatcher.ts';
export type { DispatcherScriptedResult } from './runner/dispatcher-scripted.ts';
export {
  runDispatcherNoopYear,
  runDispatcherNoopYears,
} from './runner/dispatcher-scripted.ts';
export type { FailureClass } from './runner/failure-classification.ts';
export {
  classifyFailure,
  isNoActionResponse,
} from './runner/failure-classification.ts';
export type {
  DriverBand,
  DriverBandCheck,
  DriverBandEvaluation,
  DriverEvaluation,
  DriverEvaluationOptions,
  DriverResult,
  DriverSeedSet,
  DriverSeedTier,
  LifecycleDriverDescriptor,
  LifecycleDriverId,
  LifecycleDriverOptions,
} from './runner/lifecycle-drivers.ts';
export {
  DRIVER_BANDS,
  DRIVER_CALIBRATION_BANDS,
  driverSeedSet,
  driverWithinBand,
  evaluateDriverBands,
  LIFECYCLE_DRIVERS,
  runDriverEvaluation,
  runLifecycleDriver,
} from './runner/lifecycle-drivers.ts';
export type {
  PersonaDefinition,
  PersonaId,
  PersonaRunResult,
} from './runner/personas.ts';
export {
  findStrictlyDominated,
  isStrictlyDominated,
  PERSONA_IDS,
  PERSONAS,
  runPersona,
} from './runner/personas.ts';
export type {
  PlayCliOptions,
  PlayCommand,
  PlayCommandOutcome,
  PlaySession,
} from './runner/play.ts';
export {
  advancePlayDay,
  advancePlayPhase,
  PLAY_HELP,
  parsePlayCommand,
  playBriefing,
  runPlayCli,
  runPlayCommand,
  runPlayScript,
  startPlayDay,
  submitPlayCalls,
} from './runner/play.ts';
export type { RankabilityRecord } from './runner/rankability.ts';
export {
  isRankable,
  isSmallRankedSample,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOMES,
  requiresSameSeedReplacement,
  shouldExcludeFromRanking,
} from './runner/rankability.ts';
export type {
  Leaderboard,
  ResultProvenance,
  RunResultIdentity,
  RunResultRecord,
  SealedRunResultRecord,
} from './runner/results.ts';
export {
  buildLeaderboard,
  canonicalModelSettingsJson,
  createRunResultRecord,
  createSealedRunResultRecord,
  exportLeaderboard,
  LeaderboardSchema,
  loadRunResultRecords,
  ResultProvenanceSchema,
  RunResultRecordSchema,
  SealedRunResultRecordSchema,
  validateLeaderboard,
  validateResultProvenance,
  validateRunResultRecord,
  writeLeaderboard,
  writeRunResultRecord,
} from './runner/results.ts';
export type {
  RunProvenance,
  RunProvenanceOptions,
} from './runner/run-provenance.ts';
export {
  applyRunProvenanceToState,
  DEFAULT_DIFFICULTY,
  DEFAULT_OBSERVABILITY,
  DEFAULT_PERTURBATION,
  hasExplicitRunProvenance,
  mergeRunProvenance,
  runProvenanceFromConfig,
  runProvenanceFromState,
} from './runner/run-provenance.ts';
export type {
  ScenarioDef,
  ScenarioRunResult,
} from './runner/scenario-library.ts';
export {
  assertScenarioLibrary,
  assertScenarioRulesImmutable,
  listScenarios,
  loadScenario,
  runScenario,
  SCENARIOS,
  STRESS_SCENARIO_PACKS,
  scenarioSeedSet,
} from './runner/scenario-library.ts';
export type {
  ScriptedExecutionPath,
  ScriptedRunResult,
} from './runner/scripted.ts';
export {
  runScriptedCropYear,
  runScriptedFarmYear,
  runScriptedFarmYears,
} from './runner/scripted.ts';
export type { Stance } from './runner/stance.ts';
export {
  DEFAULT_STANCE,
  isStance,
  STANCES,
  stancePromptLine,
} from './runner/stance.ts';
export {
  runHumanBaselineCli,
  runSeasonCli,
} from './season/cli.ts';
export type {
  CurriculumGrade,
  CurriculumObjective,
  CurriculumObjectiveContext,
  CurriculumObjectiveResult,
  CurriculumScenario,
  HumanBaselineRecord,
  HumanBaselineReport,
  HumanCohort,
  HumanCohortSummary,
} from './season/human-baseline.ts';
export {
  appendHumanBaselineRecord,
  buildHumanBaselineReport,
  CURRICULUM_SCENARIOS,
  createHumanBaselineRecord,
  findCurriculumScenario,
  HUMAN_COHORTS,
  humanBaselineRecordsPath,
  humanBaselineReportPath,
  readHumanBaselineRecords,
  runCurriculumAttempt,
  writeHumanBaselineRecords,
  writeHumanBaselineReport,
} from './season/human-baseline.ts';
export type {
  SeasonAttemptStatus,
  SeasonClosureSummary,
  SeasonFailureClass,
  SeasonModelAttempt,
  SeasonSeedSet,
} from './season/manager.ts';
export {
  archiveSeasonAttempt,
  assertCommonSeasonSeedSet,
  assertSeasonCloseable,
  commitSeasonSeedSet,
  completeSeasonAttempt,
  failSeasonAttempt,
  planSeasonAttempts,
  replaceHarnessFailedAttempt,
  SEASON_HORIZON_DAYS,
  startSeasonAttempt,
} from './season/manager.ts';
export type { SeasonManifestBundle } from './season/manifests.ts';
export {
  createSeasonManifestBundle,
  readSeasonManifest,
  seasonManifestPath,
  writeSeasonManifest,
} from './season/manifests.ts';
export type {
  AttemptManifest,
  ModelCostReport,
  OrchestrationOptions,
  OrchestrationResult,
} from './season/orchestration.ts';
export {
  buildModelCostReports,
  orchestrateSeason,
} from './season/orchestration.ts';
export type {
  SeasonReport,
  SeasonReportOptions,
  SeasonReportTotals,
} from './season/reports.ts';
export {
  buildSeasonLeaderboard,
  buildSeasonReport,
  manifestsToResultRecords,
  writeSeasonReport,
} from './season/reports.ts';
export type {
  FarmBenchEnvironment,
  FarmBenchSettings,
  LogLevel,
} from './settings.ts';
export { loadSettings } from './settings.ts';
export type { DryRunPreview } from './tools/dry-run.ts';
export {
  invokeDryRun,
  withDryRun,
  withDryRunEntries,
} from './tools/dry-run.ts';
export type { ToolDefinition } from './tools/registry.ts';
export { findTool, listTools, TOOL_REGISTRY } from './tools/registry.ts';
export type {
  ArchiveEvidenceInput,
  AutomatedValidityEvidenceInput,
  ValidityEvidenceInput,
} from './validity/evidence.ts';
export {
  buildValidityEvidence,
  collectArchiveEvidence,
  collectAutomatedValidityEvidence,
  missingEvidenceSections,
  parseCalibrationEvidence,
  validityEvidenceComplete,
} from './validity/evidence.ts';
export type {
  AdvancedSystemsExploitCheckId,
  AdvancedSystemsExploitInput,
  AdvancedSystemsExploitResult,
} from './validity/exploits.ts';
export {
  ADVANCED_SYSTEMS_EXPLOIT_CHECK_IDS,
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
  runAdvancedSystemsExploitChecks,
} from './validity/exploits.ts';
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
} from './validity/gates.ts';
export {
  evaluateValidityGates,
  validityReleaseReport,
} from './validity/gates.ts';
export { ENGINE_VERSION, SCHEMA_VERSION, VERSION } from './version.ts';
