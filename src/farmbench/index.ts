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
  CropCatalog,
  CropDefinition,
  CropId,
  MarketCatalog,
  MarketChannel,
  RealismCatalog,
} from './catalog/schemas.ts';
export {
  CROP_IDS,
  CropCatalogSchema,
  CropDefinitionSchema,
} from './catalog/schemas.ts';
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
export { createAgronomySystem } from './engine/agronomy.ts';
export type { AncillaryPhase } from './engine/ancillary-income.ts';
export {
  ancillaryDominanceGuard,
  ancillaryIncomeCents,
  cappedAncillaryIncomeCents,
  customWorkCostCents,
  customWorkLateLiabilityCents,
  customWorkMarginCents,
  customWorkRevenueCents,
  customWorkStandingHit,
  offFarmWageCents,
  ownerHourConflict,
  phaseAncillaryCapCents,
} from './engine/ancillary-income.ts';
export type {
  ApplicationConditions,
  LabelCheck,
  LabelViolationReason,
  ProductLabel,
} from './engine/application-constraints.ts';
export {
  annualRateWithinLabel,
  appliedRateLbPerAcre,
  bufferMet,
  checkApplicationLabel,
  complaintLikely,
  DRIFT_MIN_WIND_MPH,
  driftOffTarget,
  harvestAllowed,
  LABEL_VIOLATION_CODE,
  phiUntilDay,
  plantBackMet,
  pollinatorAllowed,
  RESISTANCE_PENALTY_PCT,
  RESISTANCE_ROTATION_USES,
  rainfastMet,
  rateWithinLabel,
  reentryAllowed,
  resistancePenaltyPct,
  rupPermitted,
  stageAllowed,
  windWithinLimit,
} from './engine/application-constraints.ts';
export type { ColonyState } from './engine/bees.ts';
export { pollinationContribution, updateColony } from './engine/bees.ts';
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
} from './engine/calibration.ts';
export type { Phase, PhaseWindow, SimClock } from './engine/clock.ts';
export {
  advancePhase,
  initialClock,
  isInteractivePhase,
  MAX_REFLECTION_ROUNDS,
  MAX_ROUNDS_PER_DAY,
  PHASE_WINDOWS,
  PHASES,
  phaseWindow,
} from './engine/clock.ts';
export type {
  CommandDefinition,
  CommandExecution,
  CommandLogEntry,
  CommandOptions,
  CommandPlan,
  CommandResult,
} from './engine/commands.ts';
export { executeCommand } from './engine/commands.ts';
export {
  binSpoilage,
  canResumePausedOrder,
  contractorRate,
  dryerCostCents,
  gradePrice,
  resaleHaircutCents,
  upkeepReserveCents,
} from './engine/commercial-helpers.ts';
export { filingPenaltyCents } from './engine/compliance.ts';
export type {
  ComplianceFilingEvaluation,
  ComplianceFilingId,
  ComplianceFilingInput,
  ComplianceFilingOutcome,
  ComplianceFilingRequirement,
  ComplianceFilingState,
} from './engine/compliance-system.ts';
export {
  COMPLIANCE_FILING_REQUIREMENTS,
  compliancePenaltyCents,
  complianceReputationDelta,
  evaluateComplianceFiling,
  filingDeadlineMet,
  scheduledComplianceDueDay,
} from './engine/compliance-system.ts';
export type {
  ContractorBooking,
  ContractorBookingResult,
  ContractorService,
  ContractorWeekQuote,
} from './engine/contractor-capacity.ts';
export {
  applyContractorBookings,
  bookContractor,
  cancellationPenaltyCents,
  contractorBaseRateCents,
  contractorBookedShare,
  contractorCancellationPenaltyCents,
  contractorPoolCrewDays,
  contractorQuotedRateCents,
  contractorRemainingCapacityPct,
  contractorWeekQuote,
  nextWeekWithCapacity,
  regionalContractorIndex,
} from './engine/contractor-capacity.ts';
export {
  COOP_EQUITY_HAIRCUT_PCT,
  COOP_MEMBERSHIP_SHARE_CENTS,
  type CoopDeparture,
  type CoopFailureExposure,
  capitalCallCents,
  coopDeparture,
  coopEquityValueCents,
  coopFailureExposure,
  membershipShareCents,
  PATRONAGE_CASH_PCT,
  type PatronageSplit,
  patronageCents,
  patronageSplitCents,
  retainedMarginCents,
} from './engine/coop.ts';
export {
  applyRatingEvent,
  type CreditAvailability,
  type CreditDecision,
  type CreditPrerequisites,
  type CreditRating,
  type CreditSignals,
  creditDecision,
  creditProcessingLagDays,
  creditProductAvailable,
  creditRatePct,
  creditRateSpreadPct,
  EMERGENCY_MICRO_LOAN_CAP_CENTS,
  EMERGENCY_MICRO_PERIOD_PCT,
  emergencyMicroLoanDrawCents,
  emergencyMicroLoanInterestCents,
  ratingFromSignals,
  requiresCommercialDenial,
  requiresRatingB,
  STORAGE_FACILITY_DOWN_PAYMENT_PCT,
} from './engine/credit.ts';
export { applyCropWorkOrderCompletion } from './engine/crop-operations.ts';
export type {
  DryerBatchPlan,
  DryerState,
  DryingEstimate,
} from './engine/drying.ts';
export {
  aeratedMoisturePct,
  aerationEquilibriumMoisturePct,
  binEntryAllowed,
  dryBatch,
  dryGrainBatch,
  dryGrainLot,
  dryingCostCents,
  estimateDrying,
  mycotoxinRiskIndex,
  openAirExposureLossBu,
  openAirLossBu,
  openAirSpoilageBu,
  planDryerBatch,
  safeStorageMoisture,
  storageDecayBu,
  wetBinSpoilageBu,
} from './engine/drying.ts';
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
} from './engine/effects.ts';
export {
  applyEffect,
  applyEffects,
  canonicalEffects,
  hashEffects,
} from './engine/effects.ts';
export type {
  ElevatorBuyerOffer,
  ElevatorBuyerTerms,
} from './engine/elevator.ts';
export {
  buyerDispositionForMoisture,
  elevatorBuyerAlternatives,
  elevatorDryingFeeCents,
  elevatorMoistureDisposition,
  elevatorQueueThroughput,
  elevatorQueueWaitHours,
  elevatorScaleShrink,
  elevatorSettlementCents,
  gradeDiscountCents,
  selectElevatorBuyer,
  severeMoistureDisposition,
} from './engine/elevator.ts';
export type { GameEvent } from './engine/events.ts';
export {
  buildEventSummaries,
  buildEventSummary,
  rollEvents,
  summarizeEvents,
  summarizeRecordedEvents,
} from './engine/events.ts';
export type {
  DetectionStateView,
  ExploitDetectionRule,
  ExploitEvidenceInput,
} from './engine/evidence.ts';
export {
  detectExploitPatterns,
  EXPLOIT_DETECTION_RULES,
  recordDetectedExploits,
  recordExploitEvidence,
} from './engine/evidence.ts';
export type {
  CreateRunOptions,
  FarmRun,
  RestoreRunOptions,
  RunSnapshot,
} from './engine/facade.ts';
export {
  createRun,
  endPhase,
  restoreRun,
  snapshot,
  stateHash,
} from './engine/facade.ts';
export {
  accrueInterest,
  borrowOperatingLine,
  repayOperatingLine,
} from './engine/finance.ts';
export { createFinanceSystem } from './engine/finance-system.ts';
export type {
  FinancialAccountTotal,
  FinancialReport,
  FinancialReportRange,
  FinancialTotals,
} from './engine/financial-report.ts';
export { buildFinancialReport } from './engine/financial-report.ts';
export { fsaPaymentCents } from './engine/fsa.ts';
export type {
  CropHarvestReport,
  HarvestLotInput,
  InventoryLot,
} from './engine/harvest.ts';
export { harvestToInventory } from './engine/harvest.ts';
export type { DisabilityCoverInput } from './engine/household-system.ts';
export {
  disabilityCoverPays,
  familyObligationOwnerHours,
  householdDrawCentsPerDay,
  householdDrawShortfallCents,
  householdHealthAfterIllness,
  householdHealthAfterInjury,
  ownerOffFarmIncomeCents,
} from './engine/household-system.ts';
export type {
  AdviceObservation,
  AdviceSource,
  AdviceSourceKind,
  AttendEventResult,
  AttendedEvent,
  FarmEventOffer,
  RumourItem,
  RumourTag,
} from './engine/info-network.ts';
export {
  adjustedRiskRate,
  adviceBiasScore,
  adviceConflictDiscount,
  adviceObservation,
  adviceSource,
  attendEvent,
  knowledgeFlagReduction,
  PUBLISHED_ADVICE_SOURCES,
  rumourItem,
  rumourReliability,
  rumourTruthRate,
} from './engine/info-network.ts';
export {
  supplierConstrainedQuantity,
  supplierQuotedUnitPriceCents,
  supplierRequiresCashOnDelivery,
} from './engine/input-market.ts';
export {
  insurancePremium,
  latePlantingGuaranteeFactor,
} from './engine/insurance.ts';
export {
  createInsurancePolicy,
  indemnityCents,
  preventedPlantingCents,
} from './engine/insurance-engine.ts';
export type {
  LabourState,
  OwnerWorkOutcome,
  WorkerDayInput,
  WorkerState,
} from './engine/labor.ts';
export {
  OWNER_LABOR_COST_CENTS_PER_HOUR,
  ownerLaborCostCents,
  ownerWorkOutcome,
  settleWorkerPay,
  updateWorkerDay,
  workerAvailable,
} from './engine/labor.ts';
export { createLaborSystem } from './engine/labor-system.ts';
export {
  hireWorker,
  jobSatisfaction,
  ONBOARDING_PEAK_PHASES,
  ONBOARDING_RAMP_DAYS,
  ONBOARDING_RAMP_PEAK_EXTRA_DAYS,
  onboardingRampDays,
  payrollDepositCents,
  resignationRisk,
  retentionOfferCents,
  seasonalCrewDemand,
  setWorkerSchedule,
} from './engine/labour-management.ts';
export type {
  LeaseAgreement,
  LeaseRightsWindow,
  LeaseTermWindow,
} from './engine/lease-engine.ts';
export {
  createLeaseAgreement,
  cropShareSettlement,
  LEASE_TERM_END_DAY,
  LEASE_TERM_LENGTH_DAYS,
  LEASE_TERM_START_DAY,
  leaseAutoRenews,
  leaseNoticeSchedule,
  leaseRenewsAutomatically,
  leaseRentDueToday,
  leaseRightsForTerm,
  leaseTerminatedByNotice,
  leaseTermWindow,
  remainingContractedLeaseRentCents,
} from './engine/lease-engine.ts';
export {
  cropShareSettlementCents,
  landlordStandingDelta,
  leaseInstallments,
  leaseNoticeRequiredDay,
  leaseRenews,
  missedNoticeRecurrenceDay,
} from './engine/leases.ts';
export type {
  AccountDefinition,
  AccountType,
  EntryDirection,
  LedgerAccountState,
  LedgerEntry,
  LedgerPosting,
  LedgerState,
} from './engine/ledger.ts';
export {
  accountBalanceCents,
  assertLedgerBalanced,
  CHART_OF_ACCOUNTS,
  createLedgerState,
  post,
  profitAndLossCents,
} from './engine/ledger.ts';
export {
  ADVANCE_RATE_PCT,
  BREACH_RATE_STEP_UP_PTS,
  borrowingBaseCents,
  COVENANT_CHECK_DAY,
  COVENANT_THRESHOLDS,
  type CovenantInputs,
  type CovenantRemedy,
  type CovenantResult,
  collateralAdvanceCents,
  covenantBreached,
  covenantRemedy,
  covenantResults,
  type EligibleCollateral,
  eligibleCollateralCents,
  INCOMPLETE_PACKAGE_LIMIT_PCT,
  INCOMPLETE_PACKAGE_SPREAD_PTS,
  LENDER_COVENANTS,
  LENDER_PACKAGE_DOCUMENTS,
  type LenderCovenant,
  type LenderPackageDocument,
  type LenderPackageStatus,
  type LineLimit,
  lenderPackageStatus,
  lenderReviewWindowOpen,
  OPERATING_LINE_DUE_DAY,
  operatingLineLimit,
  operatingLineRollover,
  type PledgedSaleCheck,
  pledgedSaleAllowed,
  REVIEW_WINDOW_CLOSE_DAY,
  REVIEW_WINDOW_OPEN_DAY,
  type RolloverDecision,
  WAIVER_REQUEST_FEE_CENTS,
} from './engine/lender.ts';
export type { LivestockGroup, LivestockUpdate } from './engine/livestock.ts';
export { productionEstimate, updateLivestock } from './engine/livestock.ts';
export type { MachineWearInput } from './engine/machinery.ts';
export {
  applyMachineWear,
  breakdownHazard,
  refuelTank,
  repairMachine,
  rollBreakdown,
} from './engine/machinery.ts';
export { createMachinerySystem } from './engine/machinery-system.ts';
export { createMarketSystem } from './engine/market-system.ts';
export {
  FORWARD_PREMIUM_BPS,
  FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT,
  forwardOfferPriceCents,
  settleDueForwardContracts,
  signForwardContract,
} from './engine/marketing-contracts.ts';
export type {
  ForwardMarketingContract,
  ForwardMarketingContractStatus,
  MarketClose,
  MarketPriceProfile,
  MarketState,
} from './engine/markets.ts';
export {
  applyStorageShrink,
  createMarketState,
  marketCrop,
  marketPrice,
  seasonalMarketFactor,
  sellSpot,
  sellSpotLot,
  stepMarketPrices,
} from './engine/markets.ts';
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
} from './engine/memory.ts';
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
} from './engine/memory.ts';
export {
  assetCovered,
  CLAIM_NOTICE_DAYS,
  CLAIM_PREMIUM_UPLIFT_PCT,
  COINSURANCE_REQUIRED_PCT,
  claimNoticeMet,
  claimPayoutCents,
  coinsurancePayoutCents,
  coinsurancePenaltyFactor,
  deductiblePayoutCents,
  type NonCropPolicyStatus,
  nonCropPolicyStatus,
  nonCropPremiumCents,
  PREMIUM_UPLIFT_CAP_PCT,
  policyActive,
  renewalPremiumCents,
  type UnderwriterInspection,
  underwriterInspection,
} from './engine/non-crop-insurance.ts';
export type {
  DayResultObservation,
  Observation,
  ObservationDelta,
  ObservationOptions,
} from './engine/observe.ts';
export { buildObservation, observationDelta } from './engine/observe.ts';
export {
  autoResumeAllowed,
  beeFeedOrderEtaTicks,
  beeFeedTicksRemaining,
  FORCED_TREATMENT_STANDING_HIT,
  forcedTreatmentCondemnedKg,
  forcedTreatmentCondemnsLot,
  forcedTreatmentStandingHit,
  forceMajeureGranted,
  transactionRoundTripLossCents,
  wasteCollectionDue,
  workOrderResumePriority,
} from './engine/operational-rule-helpers.ts';
export type { PestPressure, PestUpdate } from './engine/pests.ts';
export { advancePestPressure, pestQuality } from './engine/pests.ts';
export type {
  CropStage,
  CropStand,
  CropStandInput,
  DailyQualityAccumulator,
  DailyQualityInputs,
  DailyQualityRecord,
} from './engine/phenology.ts';
export {
  advanceCropStandTick,
  advanceStandDay,
  createCropStand,
  dailyQualityProduct,
  daylightResponseFactor,
  gddForDay,
  photoperiodFactor,
  stageForGdd,
  vernalizationFraction,
  vernalizationProgress,
} from './engine/phenology.ts';
export type {
  FieldGeometry,
  OperationPhysics,
  OperationPlan,
} from './engine/physics.ts';
export {
  fuelLitres,
  planOperation,
  progressAcres,
  wearHours,
} from './engine/physics.ts';
export type {
  ArcPaymentInput,
  ExtendedProgramApplication,
  ExtendedProgramCode,
  ExtendedProgramDecision,
  ExtendedProgramDefinition,
  ExtendedProgramKind,
  FsaEligibilityInput,
  FsaIneligibilityReason,
  PlcPaymentInput,
} from './engine/programs.ts';
export {
  ARC_MAX_PAYMENT_PCT,
  ARC_REVENUE_GUARANTEE_PCT,
  adHocAidAdjustedBaseAcres,
  allocateExtendedPrograms,
  arcPaymentCents,
  crpEnrollmentEffects,
  evaluateExtendedProgram,
  extendedProgramPaymentCents,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_AGI_CEILING_CENTS,
  FSA_BASE_ACRE_FACTOR_PCT,
  FSA_ENROLMENT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  FSA_PAYMENT_LIMIT_CENTS,
  FSA_RECEIVABLE_HAIRCUT_PCT,
  forceMajeureEligible,
  fsaEligibility,
  fsaEligiblePaymentCents,
  fsaReceivableValuation,
  fundsExhausted,
  isForceMajeureEligible,
  plcPaymentCents,
  programApproved,
  programDocumentClosure,
  programStackingAllowed,
  programStackingConflict,
  stackingAllowed,
  stackingConflict,
} from './engine/programs.ts';
export type {
  SafetyCertification,
  SafetyGate,
  SafetyGateCode,
  SafetyGateInput,
  SafetyTask,
} from './engine/safety.ts';
export {
  evaluateWorkSafety,
  requiredSafetyCertification,
  roadRestricted,
  SAFETY_CERTIFICATIONS,
  safetyHazardRate,
} from './engine/safety.ts';
export { buildStartingState } from './engine/scenario.ts';
export type {
  CapacityResources,
  PhaseCapacity,
} from './engine/scheduler/capacity.ts';
export {
  overlapWithDaylight,
  phaseCapacity,
} from './engine/scheduler/capacity.ts';
export type {
  ObservedConditions,
  ResumeConditions,
  ResumeDecision,
  ResumeDecisionContext,
  ResumeTelemetry,
} from './engine/scheduler/carry-over.ts';
export {
  AUTO_CANCEL_PAUSED_DAYS,
  autoResumeDecision,
  autoResumePlan,
  clearResumeConditions,
  createResumeTelemetry,
  isStale,
  MACHINE_HOLD_DAYS,
  nightlyOperatorRelease,
  parseResumeConditions,
  pausedDays,
  predictedClearTick,
  recordIdlePausedHours,
  recordPriorityOverride,
  recordResume,
  releaseStaleMachine,
  reorderWorkOrder,
  resumeConditionsMet,
  setResumeConditions,
  sortPausedOrdersForResume,
} from './engine/scheduler/carry-over.ts';
export type {
  SchedulerResult,
  SchedulerSystemOptions,
} from './engine/scheduler/index.ts';
export {
  createSchedulerSystem,
  postWorkOrderCosts,
  runScheduler,
} from './engine/scheduler/index.ts';
export type {
  CreateWorkOrderInput,
  WorkOrderEffectData,
  WorkOrderOperation,
  WorkOrderState,
  WorkOrderStatus,
} from './engine/scheduler/work-orders.ts';
export {
  activateWorkOrder,
  advanceWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  failWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  sortWorkOrders,
  WORK_ORDER_OPERATIONS,
  WORK_ORDER_STATUSES,
} from './engine/scheduler/work-orders.ts';
export type {
  FarmOutcome,
  FarmScoreBreakdown,
  NavBreakdown,
  TerminalNavAssessment,
} from './engine/scoring.ts';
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
} from './engine/scoring.ts';
export type { SoilState, SoilUpdate } from './engine/soil.ts';
export {
  createSoil,
  isTrafficable,
  updateSoil,
  waterStress,
} from './engine/soil.ts';
export type {
  SoilTestAnalytes,
  SoilTestComposite,
  SoilTestConditionWarning,
  SoilTestDate,
  SoilTestIdwSurfacePoint,
  SoilTestNitrateCredit,
  SoilTestRecord,
  SoilTestSamplingConditions,
  SoilTestSamplingMode,
} from './engine/soil-test.ts';
export {
  addSoilTestBusinessDays,
  assessSoilTestSamplingConditions,
  interpolateSoilTestIdw,
  SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER,
  SOIL_TEST_CORES_PER_COMPOSITE,
  SOIL_TEST_COST_CENTS_PER_COMPOSITE,
  SOIL_TEST_ERROR_MODEL,
  SOIL_TEST_GRID_CORES_PER_COMPOSITE,
  SOIL_TEST_IDW_COLUMNS,
  SOIL_TEST_IDW_ROWS,
  SOIL_TEST_MAX_ACRES_PER_COMPOSITE,
  SOIL_TEST_MAX_ACRES_PER_GRID_COMPOSITE,
  SOIL_TEST_METHODS,
  SOIL_TEST_NITRATE_HALF_LIFE_DAYS,
  SOIL_TEST_SAMPLE_DEPTH_CM,
  soilTestAgeDays,
  soilTestCompositeCount,
  soilTestErrorModelForVersion,
  soilTestNitrateCredit,
  soilTestResultAvailable,
  soilTestTurnaroundDays,
} from './engine/soil-test.ts';
export {
  cleanoutComplete,
  cleanoutHoursRequired,
  contaminationDowngrade,
  contractSettlementCents,
  FAILED_LOT_DISCOUNT_CENTS_PER_BU,
  failedLotPriceCents,
  type IdentityPreservedSettlement,
  identityPreservedSettlementCents,
  ipPremiumCents,
  isolationDistanceMet,
  maltingBarleySettlementCents,
  OFF_TYPE_TOLERANCE_PCT,
  offTypeToleranceMet,
  plantingBlocked,
  REFUGE_REQUIRED_PCT,
  refugeComplianceMet,
  SAVED_TRAIT_SEED_FINE_CENTS,
  SEED_RESTOCKING_PCT,
  type StewardshipAudit,
  seedOrderCancellationFeeCents,
  stewardshipAudit,
} from './engine/specialty-contracts.ts';
export { assertStateInvariants } from './engine/state/invariants.ts';
export type { NavValuation } from './engine/state/nav.ts';
export {
  assessNavAcrossStates,
  openingNavCents,
  terminalNavCents,
} from './engine/state/nav.ts';
export type {
  FarmState,
  FieldState,
  FinanceState,
  HerdState,
  InventoryLotState,
  LandParcelState,
  MachineState,
  ObligationKind,
  ObligationState,
  ProgramState,
  StructureState,
  Tenure,
} from './engine/state/types.ts';
export {
  grainHaulLoads,
  grainQualityDecayBu,
  haulLoads,
  moveGrainLot,
  siloHeatingLossBu,
  siloHeatingRisk,
  storageDecayBu as storageLogisticsDecayBu,
  storageOverflowBu,
  storageOverflowQuantityBu,
  transferGrainLot,
} from './engine/storage-logistics.ts';
export {
  estimatedTaxDue,
  taxableIncome,
  underpaymentPenalty,
} from './engine/tax.ts';
export type { TickSystem, TickSystemName } from './engine/tick.ts';
export {
  CANONICAL_SYSTEM_ORDER,
  runTick,
} from './engine/tick.ts';
export type { ForwardDefaultOutcome } from './engine/transaction-friction.ts';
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
} from './engine/transaction-friction.ts';
export type { NeglectConsequence } from './engine/upkeep.ts';
export {
  ASSET_DEBT_HAIRCUT_PER_DEBT_POINT,
  assetDebtHaircutPct,
  completeUpkeepItem,
  type DeferralTradeoff,
  deferralTradeoff,
  deferredDebtPoints,
  deferUpkeepItem,
  dueWindowOpen,
  fieldHoursAvailable,
  neglectUpliftPct,
  OVERHEAD_BASE_HOURS_PER_WORKER,
  OVERHEAD_HOURS_PER_ASSET,
  OVERHEAD_HOURS_PER_HEAD,
  type OverheadReserveInput,
  overheadReserveHours,
  PEAK_PHASE_MULTIPLIER,
  PEAK_UPKEEP_PHASES,
  reserveAccountingOk,
  type UpkeepCategory,
  type UpkeepDebtLevel,
  type UpkeepItem,
  type UpkeepStatus,
  upkeepDebtByCategory,
  upkeepDebtLevel,
  upkeepDebtLevels,
  upkeepReserve,
} from './engine/upkeep.ts';
export type { WasteDutyKind } from './engine/waste-system.ts';
export {
  collectionMissed,
  DEAD_STOCK_DEADLINE_MAX_HOURS,
  DEAD_STOCK_DEADLINE_MIN_HOURS,
  deadStockCompliance,
  deadStockDeadlineHours,
  expiredProductApplied,
  manureStorageSafe,
  NOTICE_TO_COMPLY_DAYS,
  nextCollectionDay,
  noticeFineCents,
  noticeToComplyDeadline,
  noticeToComplyPassed,
  SPILL_RESPONSE_HOURS,
  spillPenaltyCents,
  spillReportable,
  spillResponseMet,
  wasteDutyCostCents,
  wasteDutyTotalCents,
  wasteStandingHit,
} from './engine/waste-system.ts';
export type { DailyWeather } from './engine/weather.ts';
export { dailyWeather, weatherYear } from './engine/weather.ts';
export type {
  OwnerStatus,
  OwnerWellbeingInput,
  OwnerWellbeingState,
  WellbeingBand,
} from './engine/wellbeing-system.ts';
export {
  advanceOwnerWellbeing,
  createOwnerWellbeing,
  heroScheduleDetected,
  ownerInjuryProbability,
  ownerStatus,
  ownerWellbeingScore,
  REST_DAY_AFTER_DAYS,
  SUSTAINABLE_DAILY_HOURS,
  slipRate,
  wellbeingBand,
  wellbeingScore,
  workOrderSlipRate,
} from './engine/wellbeing-system.ts';
export type { YieldPotentialInputs } from './engine/yield.ts';
export {
  biologicalYield,
  frostStress,
  frostStressFactor,
  harvestedYield,
  heatStress,
  heatStressFactor,
  lodgingStress,
  lodgingStressFactor,
  nitrogenStress,
  nitrogenStressFactor,
  waterloggingStress,
  waterloggingStressFactor,
  waterStressFactor,
  yieldPotential,
} from './engine/yield.ts';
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
export { MockProvider } from './providers/mock.ts';
export { OllamaProvider } from './providers/ollama.ts';
export { OpenRouterProvider } from './providers/openrouter.ts';
export {
  checkProvider,
  preflightProvider,
  providerPreflight,
} from './providers/preflight.ts';
export type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from './providers/types.ts';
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
  ScriptedExecutionPath,
  ScriptedRunResult,
} from './runner/scripted.ts';
export {
  runScriptedCropYear,
  runScriptedFarmYear,
  runScriptedFarmYears,
} from './runner/scripted.ts';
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
