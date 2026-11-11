/** Re-exports the supported public API for catalogs, engine runs, tools, and providers. */
export { loadAnimalCatalog, parseAnimalCatalog } from './catalog/animals.ts';
export { loadApiaryCatalog, parseApiaryCatalog } from './catalog/apiary.ts';
export type {
  CalendarCatalog,
  CalendarCheckpoint,
} from './catalog/calendar.ts';
export {
  CalendarCatalogSchema,
  CalendarCheckpointSchema,
  loadCalendarCatalog,
  parseCalendarCatalog,
} from './catalog/calendar.ts';
export {
  loadCertificationCatalog,
  parseCertificationCatalog,
} from './catalog/certifications.ts';
export { loadCropCatalog, parseCropCatalog } from './catalog/crops.ts';
export {
  loadDocumentsCatalog,
  parseDocumentsCatalog,
} from './catalog/documents.ts';
export type {
  CropProvenanceField,
  CropProvenanceGap,
} from './catalog/economics.ts';
export {
  FLOOR_PRICED_SEED_COST_SHARE,
  grossRevenueCentsPerAcre,
  provenanceGaps,
} from './catalog/economics.ts';
export type {
  EquipmentCatalog,
  EquipmentOperation,
  Machine,
  StartingMachine,
} from './catalog/equipment.ts';
export {
  EQUIPMENT_OPERATIONS,
  EquipmentCatalogSchema,
  loadEquipmentCatalog,
  MachineSchema,
  parseEquipmentCatalog,
  StartingMachineSchema,
} from './catalog/equipment.ts';
export { loadEventsCatalog, parseEventsCatalog } from './catalog/events.ts';
export { loadFinanceCatalog, parseFinanceCatalog } from './catalog/finance.ts';
export type {
  GrainHandlingCatalog,
  GrainHandlingProfile,
} from './catalog/grain-handling.ts';
export {
  GrainHandlingCatalogSchema,
  loadGrainHandlingCatalog,
  parseGrainHandlingCatalog,
} from './catalog/grain-handling.ts';
export {
  loadLabourMarketCatalog,
  parseLabourMarketCatalog,
} from './catalog/labour.ts';
export {
  loadLandAuctionCatalog,
  parseLandAuctionCatalog,
} from './catalog/land-auctions.ts';
export type {
  CatalogBundle,
  LoadedCatalogBundle,
} from './catalog/loader.ts';
export {
  buildCatalogBundle,
  hashCatalogBundle,
  loadCatalogBundle,
} from './catalog/loader.ts';
export { loadMarketCatalog, parseMarketCatalog } from './catalog/markets.ts';
export type { Parcel, ParcelCatalog } from './catalog/parcels.ts';
export {
  loadParcelCatalog,
  ParcelCatalogSchema,
  ParcelSchema,
  parseParcelCatalog,
  STARTING_LEASED_ACRES,
} from './catalog/parcels.ts';
export type {
  InputPriceIndex,
  InputProduct,
  InputSupplierPolicy,
  ProductCatalog,
  ProductCategory,
  ProductCategoryFile,
  ProductManifest,
} from './catalog/products.ts';
export {
  InputPriceIndexSchema,
  InputProductSchema,
  InputSupplierPolicySchema,
  loadProductCatalog,
  ProductCatalogSchema,
  ProductCategoryFileSchema,
  ProductCategorySchema,
  ProductManifestSchema,
  parseProductCatalog,
  parseProductCategoryFile,
} from './catalog/products.ts';
export { loadRealismCatalogs, parseRealismCatalog } from './catalog/realism.ts';
export type {
  AnimalCatalog,
  AnimalDefinition,
  CertificationCatalog,
  CropCatalog,
  CropDefinition,
  CropId,
  LandAuctionCatalog,
  LandAuctionDefinition,
  MarketCatalog,
  MarketChannel,
  RealismCatalog,
  SensorCatalog,
  SensorDefinition,
  VarietyCatalog,
  VarietyDefinition,
  WaterCatalog,
  WaterSourceDefinition,
} from './catalog/schemas.ts';
export {
  CROP_IDS,
  CropCatalogSchema,
  CropDefinitionSchema,
} from './catalog/schemas.ts';
export { loadSensorCatalog, parseSensorCatalog } from './catalog/sensors.ts';
export {
  applyPremiumMultiplier,
  loadVarietyCatalog,
  parseVarietyCatalog,
  varietySeedCostCentsPerAcre,
} from './catalog/varieties.ts';
export { loadWaterCatalog, parseWaterCatalog } from './catalog/water.ts';
export type {
  CalendarDate,
  CalendarMonth,
  Season,
  Weekday,
} from './core/calendar.ts';
export {
  CROP_YEAR_MONTHS,
  calendarDateFromRunDay,
  daylightHoursForRunDay,
  runDayFromCalendarDate,
  seasonForRunDay,
  WEEKDAYS,
  weekdayForRunDay,
} from './core/calendar.ts';
export {
  CANONICAL_VERSION,
  canonicalHash,
  canonicalStringify,
} from './core/canonical.ts';
export type { ErrorCode, FarmBenchErrorOptions } from './core/errors.ts';
export {
  ERROR_CODES,
  ERROR_MESSAGES,
  FarmBenchError,
  FarmBenchValidationError,
} from './core/errors.ts';
export type {
  BinId,
  BrandedId,
  ContractId,
  DocumentId,
  FarmBenchIdTypes,
  FieldId,
  HerdId,
  IdFor,
  IdKind,
  ImplementId,
  LotId,
  MachineId,
  ParcelId,
  PolicyId,
  WorkerId,
  WorkOrderId,
} from './core/ids.ts';
export { createId, ID_PREFIXES, idSequence, parseId } from './core/ids.ts';
export type { Money } from './core/money.ts';
export {
  allocateMoney,
  applyRatioHalfEven,
  assertSafeInteger,
  formatCents,
  moneyFromCents,
  roundHalfEvenRatio,
} from './core/money.ts';
export {
  assertFiniteNumber,
  compensatedSum,
  roundHalfEven,
} from './core/numerics.ts';
export type { RNGStream } from './core/rng.ts';
export {
  bernoulli,
  beta,
  choice,
  gamma,
  logNormal,
  normal,
  poisson,
  RNG_STREAMS,
  uniform,
} from './core/rng.ts';
export type { BushelCrop } from './core/units.ts';
export {
  acresToHectares,
  acresToSquareMetres,
  BUSHEL_WEIGHT_POUNDS,
  bushelsToKilograms,
  CANONICAL_UNITS,
  celsiusDaysToFahrenheitDays,
  celsiusToFahrenheit,
  fahrenheitDaysToCelsiusDays,
  fahrenheitToCelsius,
  fromScaledInteger,
  hectaresToAcres,
  hundredweightsToKilograms,
  kilogramsPerHectareToPoundsPerAcre,
  kilogramsToBushels,
  kilogramsToHundredweights,
  kilogramsToPounds,
  kilogramsToShortTons,
  kilogramsToTonnes,
  litresToUsGallons,
  poundsPerAcreToKilogramsPerHectare,
  poundsToKilograms,
  shortTonsToKilograms,
  squareMetresToAcres,
  tonnesToKilograms,
  toScaledInteger,
  usGallonsToLitres,
} from './core/units.ts';
export type {
  AdvisorReport,
  StandingBand,
  StandingReport,
} from './engine/advisories.ts';
export {
  advisorAdvice,
  standingRating,
} from './engine/advisories.ts';
export type { LogContext, LoggerOptions, StructuredLogger } from './logging.ts';
export { createLogger } from './logging.ts';
export type { ArchiveEntry, RunArchive } from './persistence/archive.ts';
export {
  buildRunArchive,
  exportRunBundle,
  importRunBundle,
  verifyRunArchive,
  verifyRunArchiveManifest,
  verifyRunBundle,
  writeRunArchiveManifest,
} from './persistence/archive.ts';
export type { RunIdentity, RunLock } from './persistence/run-directory.ts';
export {
  acquireRunLock,
  createRunDirectory,
  resultsDirectoryPath,
  runDirectoryPath,
  runResultFilePath,
} from './persistence/run-directory.ts';
export type {
  CreateRunInput,
  OpenedRun,
  RunManagerOptions,
} from './persistence/run-manager.ts';
export {
  createManagedRun,
  failManagedRun,
  finishManagedRun,
  finishRun,
  inspectRun,
  markRunFailed,
  reconcileManagedRunResult,
} from './persistence/run-manager.ts';
export type { RunManifest } from './persistence/run-manifest.ts';
export {
  verifyRunManifest,
  writeRunManifest,
} from './persistence/run-manifest.ts';
export type { RunMeta, RunStore } from './persistence/run-store.ts';
export {
  openRunStore,
  type RunStoreReader,
} from './persistence/run-store.ts';
export { runModelsCli } from './providers/cli.ts';
export { MockProvider } from './providers/mock.ts';
export type {
  OllamaClient,
  OllamaProviderOptions,
} from './providers/ollama.ts';
export { OllamaProvider } from './providers/ollama.ts';
export type {
  OpenRouterClient,
  OpenRouterProviderOptions,
} from './providers/openrouter.ts';
export { OpenRouterProvider } from './providers/openrouter.ts';
export type {
  ProviderPreflightOptions,
  ProviderPreflightResult,
} from './providers/preflight.ts';
export {
  checkProvider,
  preflightProvider,
  providerPreflight,
} from './providers/preflight.ts';
export type {
  ScriptedProviderOptions,
  ScriptedStep,
  ScriptedToolCall,
  ScriptedTurn,
} from './providers/scripted.ts';
export { ScriptedProvider } from './providers/scripted.ts';
export type {
  DayOutcome,
  PromptBuildOptions,
  PromptParityReport,
  PromptWindow,
  ProviderAttemptEvent,
  ProviderAttemptObserver,
  ProviderDayOptions,
  ProviderDayResult,
  ProviderTelemetry,
  ProviderTelemetryStore,
  TranscriptEntry,
} from './providers/session.ts';
export {
  buildDayPrompt,
  CHARS_PER_TOKEN,
  comparePromptParity,
  discoverObservationChars,
  PROMPT_TEMPLATE_HASH,
  PROMPT_TEMPLATE_VERSION,
  parseToolCallsFromText,
  providerToolsForSession,
  runProviderDay,
} from './providers/session.ts';
export type {
  ProviderAdapter,
  ProviderErrorCode,
  ProviderModel,
  ProviderPreflight,
  ProviderRequest,
  ProviderResponse,
  ProviderTool,
  ProviderUsage,
} from './providers/types.ts';
export {
  classifyProviderError,
  ProviderError,
  promptFingerprint,
  redactProviderText,
  splitUsage,
  usageFromTotal,
} from './providers/types.ts';
export * from './public-engine.ts';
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
