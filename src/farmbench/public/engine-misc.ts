/** Generated public engine facet: misc. */
// @lat: [[api-barrels#API barrels#Engine facets#Core runtime facet]]
export type { AncillaryPhase } from '../engine/ancillary-income.ts';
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
} from '../engine/ancillary-income.ts';
export type {
  ApplicationConditions,
  LabelCheck,
  LabelViolationReason,
  ProductLabel,
} from '../engine/application-constraints.ts';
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
} from '../engine/application-constraints.ts';
export {
  advanceCompetitorArenaState,
  competitorArenaSummary,
  competitorJitter,
  competitorOpeningEconomics,
  createCompetitorArenaState,
  createCompetitorSystem,
  publicCompetitorRows,
} from '../engine/competitor-arena.ts';
export type { GameEvent } from '../engine/events.ts';
export {
  buildEventSummaries,
  buildEventSummary,
  rollEvents,
  summarizeEvents,
  summarizeRecordedEvents,
} from '../engine/events.ts';
export type {
  FinancialAccountTotal,
  FinancialReport,
  FinancialReportRange,
  FinancialTotals,
} from '../engine/financial-report.ts';
export { buildFinancialReport } from '../engine/financial-report.ts';
export type {
  AdviceObservation,
  AdviceSource,
  AdviceSourceKind,
  AttendEventResult,
  AttendedEvent,
  FarmEventOffer,
  RumourItem,
  RumourTag,
  TownBoardRumour,
} from '../engine/info-network.ts';
export {
  adjustedRiskRate,
  adviceBiasScore,
  adviceConflictDiscount,
  adviceObservation,
  adviceSource,
  attendEvent,
  eventOfferReadouts,
  knowledgeFlagReadouts,
  knowledgeFlagReduction,
  PUBLISHED_ADVICE_SOURCES,
  rumourItem,
  rumourReliability,
  rumourTruthRate,
  townBoardRumours,
} from '../engine/info-network.ts';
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
} from '../engine/operational-rule-helpers.ts';
