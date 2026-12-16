/** Generated public engine facet: core. */
// @lat: [[api-barrels#API barrels#Engine facets#Core runtime facet]]
export type {
  AdvisorReport,
  StandingBand,
  StandingReport,
} from '../engine/advisories.ts';
export { advisorAdvice, standingRating } from '../engine/advisories.ts';
export {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
  calibrationDue,
  gpsOverlapReductionPct,
  partsLeadDays,
  seedRateErrorPct,
  sprayerAppliedRateErrorPct,
  unevenEmergencePenaltyPct,
  winterisationDue,
} from '../engine/calibration.ts';
export type { Phase, PhaseWindow, SimClock } from '../engine/clock.ts';
export {
  advancePhase,
  initialClock,
  isInteractivePhase,
  MAX_REFLECTION_ROUNDS,
  MAX_ROUNDS_PER_DAY,
  PHASE_WINDOWS,
  PHASES,
  phaseWindow,
} from '../engine/clock.ts';
export type {
  CommandDefinition,
  CommandExecution,
  CommandLogEntry,
  CommandOptions,
  CommandPlan,
  CommandResult,
} from '../engine/commands.ts';
export { executeCommand } from '../engine/commands.ts';
export type {
  CreateInventoryLotEffect,
  DeltaEffect,
  Effect,
  EmitEffect,
  PostEffect,
  RemoveInventoryLotEffect,
  ScalarTarget,
  ScheduleEffect,
  SetEffect,
} from '../engine/effects.ts';
export {
  applyEffect,
  applyEffects,
  canonicalEffects,
  hashEffects,
} from '../engine/effects.ts';
export type {
  DetectionStateView,
  ExploitDetectionRule,
  ExploitEvidenceInput,
} from '../engine/evidence.ts';
export {
  detectExploitPatterns,
  EXPLOIT_DETECTION_RULES,
  recordDetectedExploits,
  recordExploitEvidence,
} from '../engine/evidence.ts';
export type {
  CreateRunOptions,
  FarmRun,
  RestoreRunOptions,
  RunSnapshot,
} from '../engine/facade.ts';
export {
  createRun,
  endPhase,
  restoreRun,
  snapshot,
  stateHash,
} from '../engine/facade.ts';
export type {
  MemoryArchiveEntry,
  MemoryArchivePage,
  MemoryArchiveStamp,
  MemoryEntry,
  MemoryEntryPage,
  MemoryEntryPatch,
  MemoryEntryValue,
  MemoryPage,
  MemoryPatch,
  MemoryPatchParseResult,
  MemorySection,
  MemoryState,
} from '../engine/memory.ts';
export {
  applyMemoryPatch,
  clearScratchpad,
  emptyMemory,
  isMemorySection,
  MEMORY_SECTIONS,
  paginateMemory,
  paginateMemoryArchive,
  paginateMemoryEntries,
  parseMemoryPatch,
} from '../engine/memory.ts';
export type {
  DayResultObservation,
  Observation,
  ObservationDelta,
  ObservationOptions,
} from '../engine/observe.ts';
export { buildObservation, observationDelta } from '../engine/observe.ts';
export type {
  FieldGeometry,
  OperationPhysics,
  OperationPlan,
} from '../engine/physics.ts';
export {
  fuelLitres,
  planOperation,
  progressAcres,
  wearHours,
} from '../engine/physics.ts';
export type { RunConfigSelection } from '../engine/run-config.ts';
export {
  applyRunConfigToState,
  FALLBACK_OBSERVABILITY,
  FALLBACK_SHOCK_MULTIPLIER,
  FALLBACK_STARTING_CAPITAL,
  resolveRunConfig,
  shockFrequencyMultiplierFor,
  startingCapitalCentsFor,
} from '../engine/run-config.ts';
export { buildStartingState } from '../engine/scenario.ts';
export type {
  FarmOutcome,
  FarmScoreBreakdown,
  NavBreakdown,
  TerminalNavAssessment,
} from '../engine/scoring.ts';
export {
  accruedLiabilitiesCents,
  bankruptcyReason,
  computeNav,
  DEFERRED_SALE_SETTLEMENT_RISK_PCT,
  deferredSaleClawbackCents,
  forcedLiquidationNav,
  isBankrupt,
  LIQUIDATION_WINDOW_DAYS,
  liquidationWindowOpen,
  scoreFarmRun,
  terminalNavAssessment,
} from '../engine/scoring.ts';
export { assertStateInvariants } from '../engine/state/invariants.ts';
export type { NavValuation } from '../engine/state/nav.ts';
export {
  assessNavAcrossStates,
  openingNavCents,
  terminalNavCents,
} from '../engine/state/nav.ts';
export type {
  ChainAuditRecordState,
  ChainAuditState,
  ClimateRegimeState,
  ClimateState,
  CompetitorArenaState,
  DelegationRecordState,
  DelegationState,
  DifficultyTier,
  EcosystemMarketRecordState,
  EcosystemMarketState,
  FarmState,
  FieldState,
  FinanceState,
  GeneticsRecordState,
  GeneticsState,
  HerdState,
  HumanBaselineRecordState,
  HumanBaselineState,
  InventoryLotState,
  LandParcelState,
  MachineState,
  NegotiationOfferState,
  NegotiationSessionState,
  NegotiationState,
  NpcCompetitorState,
  ObligationKind,
  ObligationState,
  ObservabilityLevel,
  OptionsPositionState,
  OptionsState,
  PerturbationProfileId,
  ProgramState,
  RunConfigState,
  SharedElevatorSlotState,
  StructureState,
  SupplyShockRecordState,
  SupplyShockState,
  Tenure,
} from '../engine/state/types.ts';
export type { TickSystem, TickSystemName } from '../engine/tick.ts';
export {
  CANONICAL_SYSTEM_ORDER,
  runTick,
} from '../engine/tick.ts';
export type { ForwardDefaultOutcome } from '../engine/transaction-friction.ts';
export {
  appraisalResaleCents,
  bidAskSpreadCents,
  dealerMarginCents,
  deliveryLagDays,
  forwardDefaultBuybackCents,
  forwardDefaultOutcome,
  forwardDefaultPenaltyCents,
  machineFlipNetCents,
  machinePurchaseCents,
  openedInputResaleCents,
  roundTripNetCents,
  slippageCents,
  transactionFeeCents,
} from '../engine/transaction-friction.ts';
export {
  checkKindForOperation,
  evaluateVerificationCheck,
  VERIFY_CHECK_OPERATIONS,
  VERIFY_MIN_CONDITION,
} from '../engine/verification.ts';
