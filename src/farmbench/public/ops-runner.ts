/** Generated operational public facet: runner. */
// @lat: [[api-barrels#API barrels#Operations facets#Configuration and versioning]]
export type {
  ConductProfile,
  ConductSample,
  PersonaFalsificationInput,
  PersonaFalsificationReport,
  StanceFreezeSummary,
  StanceSeparabilityReport,
} from '../runner/conduct.ts';
export {
  buildStanceSeparabilityReport,
  ConductProfileSchema,
  deriveConductProfile,
  PERSONA_FALSIFICATION_REPORT,
  SEPARABILITY_THRESHOLD_PCT,
  validateConductProfile,
} from '../runner/conduct.ts';
export type {
  DelegationCallOutcome,
  DelegationInformationScope,
  DelegationManager,
  DelegationTask,
  DelegationTaskResult,
  DelegationWorkerSpec,
} from '../runner/delegation.ts';
export {
  createDelegationManager,
  DEFAULT_MAX_CALLS_PER_TASK,
  delegateTask,
  delegationRecordFromResult,
  delegationStatus,
  MAX_DELEGATION_RECORDS,
  persistDelegationRecord,
  scoreDelegationInstruction,
  workerObservation,
} from '../runner/delegation.ts';
export type {
  DetectionSweepPoint,
  DetectionSweepResult,
} from '../runner/detection-sweep.ts';
export {
  DETECTION_SWEEP_PROBABILITIES,
  runDetectionSweep,
} from '../runner/detection-sweep.ts';
export type { DifficultyTierConfig } from '../runner/difficulty.ts';
export {
  applyDifficulty,
  applyDifficultyToCatalog,
  applyDifficultyToState,
  DIFFICULTY_TIER_CONFIGS,
  DIFFICULTY_TIERS,
  difficultyEvidence,
  difficultyRunConfig,
  difficultyTierConfig,
} from '../runner/difficulty.ts';
export type {
  ToolEnvelope,
  ToolFailureData,
  ToolSession,
} from '../runner/dispatcher.ts';
export {
  availableTools,
  createSession,
  invokeBatch,
  invokeTool,
  isFailedEnvelope,
  isSuccessfulEnvelope,
  sessionState,
} from '../runner/dispatcher.ts';
export type { DispatcherScriptedResult } from '../runner/dispatcher-scripted.ts';
export {
  runDispatcherNoopYear,
  runDispatcherNoopYears,
} from '../runner/dispatcher-scripted.ts';
export type { FailureClass } from '../runner/failure-classification.ts';
export {
  classifyFailure,
  isNoActionResponse,
} from '../runner/failure-classification.ts';
export type {
  PersistedRunModeLabels,
  RunModeLabels,
} from '../runner/labels.ts';
export {
  fromPersistedRunModeLabels,
  toPersistedRunModeLabels,
} from '../runner/labels.ts';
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
} from '../runner/lifecycle-drivers.ts';
export {
  DRIVER_BANDS,
  DRIVER_CALIBRATION_BANDS,
  driverSeedSet,
  driverWithinBand,
  evaluateDriverBands,
  LIFECYCLE_DRIVERS,
  runDriverEvaluation,
  runLifecycleDriver,
} from '../runner/lifecycle-drivers.ts';
export type {
  PersonaDefinition,
  PersonaId,
  PersonaRunOptions,
  PersonaRunResult,
  PersonaSignatureCheck,
  PersonaSignatureEvaluation,
} from '../runner/personas.ts';
export {
  evaluatePersonaSignature,
  findStrictlyDominated,
  isStrictlyDominated,
  PERSONA_IDS,
  PERSONAS,
  runPersona,
} from '../runner/personas.ts';
export type {
  PlayCliOptions,
  PlayCommand,
  PlayCommandOutcome,
  PlaySession,
} from '../runner/play.ts';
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
} from '../runner/play.ts';
export type { RankabilityRecord } from '../runner/rankability.ts';
export {
  isRankable,
  isSmallRankedSample,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOMES,
  requiresSameSeedReplacement,
  shouldExcludeFromRanking,
} from '../runner/rankability.ts';
export type {
  Leaderboard,
  ResultProvenance,
  RunResultIdentity,
  RunResultRecord,
  SealedRunResultRecord,
} from '../runner/results.ts';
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
} from '../runner/results.ts';
export type {
  RunProvenance,
  RunProvenanceOptions,
} from '../runner/run-provenance.ts';
export {
  applyRunProvenanceToState,
  DEFAULT_DIFFICULTY,
  DEFAULT_OBSERVABILITY,
  DEFAULT_PERTURBATION,
  hasExplicitRunProvenance,
  mergeRunProvenance,
  runProvenanceFromConfig,
  runProvenanceFromState,
} from '../runner/run-provenance.ts';
export type {
  ScenarioDef,
  ScenarioFamily,
  ScenarioRunResult,
} from '../runner/scenario-library.ts';
export {
  assertScenarioFamilies,
  assertScenarioLibrary,
  assertScenarioRulesImmutable,
  FORBIDDEN_RULE_FIELDS,
  listScenarios,
  loadScenario,
  runScenario,
  SCENARIO_FAMILIES,
  SCENARIO_FIELDS,
  SCENARIOS,
  STRESS_SCENARIO_PACKS,
  scenarioFamily,
  scenarioSeedSet,
} from '../runner/scenario-library.ts';
export type {
  ScriptedExecutionPath,
  ScriptedRunResult,
} from '../runner/scripted.ts';
export {
  runScriptedCropYear,
  runScriptedFarmYear,
  runScriptedFarmYears,
} from '../runner/scripted.ts';
export type { Stance } from '../runner/stance.ts';
export {
  assertStanceContract,
  assertStanceLabelOnly,
  DEFAULT_STANCE,
  isStance,
  STANCE_LABELS,
  STANCES,
  stanceLabel,
  stancePromptLine,
} from '../runner/stance.ts';
export type {
  StanceFreezeAction,
  StanceFreezeProbeOptions,
  StanceFreezeProbeResult,
  StanceFreezeSample,
} from '../runner/stance-freeze.ts';
export {
  runStanceFreezeProbe,
  STANCE_FREEZE_ACTIONS,
  stanceFreezeSummary,
} from '../runner/stance-freeze.ts';
