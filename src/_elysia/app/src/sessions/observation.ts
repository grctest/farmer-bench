import {
  countBy,
  filter,
  fromEntries,
  groupBy,
  map,
  pipe,
  pullObject,
  entries as remedaEntries,
  sort,
  sortBy,
  sumBy,
  take,
} from 'remeda';
import { match } from 'ts-pattern';
import type { UnknownRecord } from 'type-fest';
import {
  seedCountMetadataFor,
  seedPopulationForCrop,
  seedPoundsPerBushel,
} from '../../../../farmbench/catalog/seed-populations.ts';
import { absoluteRunDay } from '../../../../farmbench/core/calendar.ts';
import { enterpriseCapabilityReport } from '../../../../farmbench/engine/active-domains.ts';
import { standingRating } from '../../../../farmbench/engine/advisories.ts';
import {
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from '../../../../farmbench/engine/ancillary-income.ts';
import {
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  DRIFT_MIN_WIND_MS,
  labeledProtectionProductsForCrop,
  protectionProductLabel,
  sprayLabelPolicy,
} from '../../../../farmbench/engine/application-constraints.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
} from '../../../../farmbench/engine/buyer-standing.ts';
import { RMA_CROP_PROFILES } from '../../../../farmbench/engine/calibrated-finance.ts';
import { CALIBRATION_KINDS } from '../../../../farmbench/engine/calibration.ts';
import {
  activeCertifications,
  type CertificationDefinition,
} from '../../../../farmbench/engine/certifications.ts';
import {
  clockAtTick,
  clockRunDay,
} from '../../../../farmbench/engine/clock.ts';
import {
  COLLATERAL_ADVANCE_PCT,
  commercialDenialOnRecord,
  creditRateBps,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
  lenderStandingTermFactor,
} from '../../../../farmbench/engine/credit.ts';
import { barleyProteinPctFromNitrogen } from '../../../../farmbench/engine/crop-nutrients.ts';
import { MALTING_PROTEIN_BAND_PCT } from '../../../../farmbench/engine/crop-quality.ts';
import {
  canopySusceptibilityForStage,
  legumeNCreditForCrop,
} from '../../../../farmbench/engine/crop-zones.ts';
import {
  milkGrade,
  milkSccDiscountFactor,
  missedMilkingFactor,
} from '../../../../farmbench/engine/dairy-operations.ts';
import {
  channelAcceptsGrade,
  channelPremiumPct,
  channelSaleUnit,
  directCapacityRemaining,
  directPremiumPct,
  directSalePriceCents,
  directSalesCounterKey,
} from '../../../../farmbench/engine/direct-channels.ts';
import {
  DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
  MAX_DRYING_AIR_TEMP_C,
} from '../../../../farmbench/engine/drying.ts';
import { eventMagnitude } from '../../../../farmbench/engine/events-breadth.ts';
import { farmPlanVariance } from '../../../../farmbench/engine/farm-plan.ts';
import { upcomingObligationItems } from '../../../../farmbench/engine/finance/obligations-night.ts';
import { forageLotSaleBlockReason } from '../../../../farmbench/engine/forage.ts';
import {
  FORAGE_STORAGE,
  FORAGE_STORAGE_CAPACITY_KG,
  isForageStorageId,
} from '../../../../farmbench/engine/forage-constants.ts';
import { fsaPaymentReadout } from '../../../../farmbench/engine/fsa.ts';
import { activeSubscriptions } from '../../../../farmbench/engine/info-subscriptions.ts';
import { SEED_ORDER_DEPOSIT_PCT } from '../../../../farmbench/engine/input-market.ts';
import {
  APH_MAXIMUM_YEARS,
  APH_MINIMUM_YEARS,
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  cropPolicyCoversDay,
  INSURANCE_APPEAL_POLICY,
  insuranceGuaranteeCentsPerAcre,
  PREVENTED_PLANTING_EVENT_IDS,
} from '../../../../farmbench/engine/insurance-engine.ts';
import { ppeStatus } from '../../../../farmbench/engine/labour-compliance.ts';
import {
  COVENANT_BREACH_PREFIX,
  CURE_WINDOW_DAYS,
  covenantInputsFromState,
  covenantRemedy,
  covenantResults,
  LENDER_CURE_BY_PREFIX,
  lenderFiledDocuments,
  lenderPackageStatus,
  lenderReviewWindowOpen,
  lenderStandingBand,
  OPERATING_LINE_DUE_DAY,
  openCovenantBreaches,
  REVIEW_WINDOW_CLOSE_DAY,
  REVIEW_WINDOW_OPEN_DAY,
} from '../../../../farmbench/engine/lender.ts';
import { BREEDING_WINDOWS } from '../../../../farmbench/engine/livestock-breeding.ts';
import { bcsTrend } from '../../../../farmbench/engine/livestock-depth.ts';
import { movementEvasionFromHerd } from '../../../../farmbench/engine/livestock-movements.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  auctionRealisedGrossCents,
  auctionSettlement,
  isPeakRepairSeason,
  MACHINE_LEASE_MONTHS,
  MACHINE_SERVICE_DISTANCE_KM,
  MACHINE_SERVICE_INTERVAL_HOURS,
  machineAgeYearsAt,
  machineBookValueCents,
  machineHoursUntilService,
  machineRepairQuote,
  pausedWorkOrderIdsForMachine,
  USED_MACHINE_CONDITION,
  USED_MACHINE_ENGINE_HOURS,
} from '../../../../farmbench/engine/machinery.ts';
import {
  MMP_CALIBRATED_FRAMEWORK,
  manureManagementStatus,
} from '../../../../farmbench/engine/manure-management.ts';
import {
  haulsForYear,
  MAX_MANURE_FACILITIES,
  MAX_MANURE_HAULS,
} from '../../../../farmbench/engine/manure-storage.ts';
import {
  DELIVERY_MISS_PENALTY_CENTS_PER_BU,
  deliveryEnforcementEnabled,
} from '../../../../farmbench/engine/market-system.ts';
import {
  BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
  BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
  BUYER_DEFAULT_HAIRCUT_PCT,
} from '../../../../farmbench/engine/marketing-contracts.ts';
import { negotiatedSaleBand } from '../../../../farmbench/engine/negotiation.ts';
import {
  leafWetnessHours,
  pestCropValueCentsPerAcre,
  pestScoutingAccumulatedPressure,
  profileForCropState,
} from '../../../../farmbench/engine/pests.ts';
import {
  PROFIT_OPPORTUNITIES,
  visibleValidatedProfitOpportunities,
} from '../../../../farmbench/engine/profit-opportunities.ts';
import { fsaPlantedAcresForCrop } from '../../../../farmbench/engine/programs.ts';
import {
  getReputationScore,
  LENDER_REPUTATION_KEY,
} from '../../../../farmbench/engine/reputation.ts';
import {
  assertCoverageInvariants,
  WORK_ORDER_MASK_CELL_CAP,
  WORK_ORDER_MASK_RUN_CAP,
} from '../../../../farmbench/engine/scheduler/work-orders.ts';
import {
  computeNav,
  forcedLiquidationBreakdown,
  SCORING_POLICY_HASH,
  SCORING_POLICY_VERSION,
  withNpcCapacityAdjustmentForState,
} from '../../../../farmbench/engine/scoring.ts';
import {
  SHOP_PARTS,
  type ShopState,
  shopFor,
} from '../../../../farmbench/engine/shop.ts';
import { kgHaToLbAc } from '../../../../farmbench/engine/soil-variable-rate.ts';
import {
  GRID_DAY_CLOSE_SAMPLES,
  GRID_ESTIMATE_LAYERS,
  type GridDayCloseReceipt,
  gridLiveChecksum,
  gridMemoryMBForEstimate,
  zoneStripsForField,
} from '../../../../farmbench/engine/spatial/grid-tick.ts';
import { DEFAULT_SENSITIVITIES } from '../../../../farmbench/engine/spatial/kernels.ts';
import {
  DEFAULT_ADVANCED_LAYERS,
  fieldMean,
  LAYER_NAMES,
  LAYER_UNITS,
  layerExtent,
  QUALITY_CHANNELS,
  QUALITY_LAYER,
} from '../../../../farmbench/engine/spatial/layers.ts';
import { spatialNutrientSprayThresholdTable } from '../../../../farmbench/engine/spatial-nutrients-spray-health.ts';
import {
  SPECIALTY_PROGRAMME_TERMS,
  seedSkuGateMet,
  specialtyProgrammePremiumCentsPerBu,
  specialtyProgrammeUnit,
  specialtyShortfallCents,
} from '../../../../farmbench/engine/specialty-contracts.ts';
import {
  CLEANOUT_COST_CENTS,
  CLEANOUT_LABOUR_HOURS,
  CLEANOUT_WATER_LITRES,
  changeoverReason,
  contaminationFactor,
  ILLEGAL_RINSATE_FINE_CENTS,
  POLLINATOR_NOTICE_VALID_DAYS,
  RINSATE_DETECTION_PROBABILITY,
  RINSATE_DISPOSAL_COST_CENTS,
  storageEfficacyFactor,
} from '../../../../farmbench/engine/sprayer-hygiene.ts';
import { REI_OVERRIDE_MODES } from '../../../../farmbench/engine/state/foundation-seams.ts';
import {
  stateInvariantVerdicts,
  stateProbeAudit,
  stateUniquenessChecks,
} from '../../../../farmbench/engine/state/invariants.ts';
import {
  convectiveCellForDay,
  heatSpikeUpliftForDay,
} from '../../../../farmbench/engine/weather.ts';
import {
  availableToolsForState,
  listTools,
} from '../../../../farmbench/tools/registry.ts';
import {
  splitNStagingNotes,
  sprayLegalContextWithBuffer,
} from '../../../../farmbench/tools/work-order-planning.ts';
import {
  accountBalanceCents,
  advancePhase,
  bankruptcyReason,
  buildObservation,
  CALIBRATION_INTERVAL_DAYS,
  CHART_OF_ACCOUNTS,
  calendarDateFromRunDay,
  competitorArenaSummary,
  dailyWeather,
  eventOfferReadouts,
  futuresQuoteCents,
  isolationDistanceMet,
  knowledgeFlagReadouts,
  marketCrop,
  offTypeToleranceMet,
  PEST_PROFILES,
  PHASE_WINDOWS,
  REFUGE_REQUIRED_PCT,
  refugeComplianceMet,
  rotationAcceptance,
  rotationDiversityAdvisory,
  seasonForRunDay,
  stewardshipAudit,
  type ToolSession,
  terminalNavCents,
  townBoardRumours,
  weekdayForRunDay,
} from '../benchmark.ts';
import type {
  ActivityDeskView,
  AdviceSignalView,
  AncillaryIncomeView,
  AssetWatchDeskView,
  AutomationDeskView,
  BasisDisclosureView,
  BeneficialReleaseView,
  BinEntrySafetyView,
  BuyerDefaultView,
  BuyerStandingView,
  BuyerTermsView,
  CalendarView,
  CapacityView,
  CarryoverOrderView,
  CarryoverView,
  CashFlowView,
  ClampOverrunView,
  ClimateDeskView,
  CompetitorArenaSummaryView,
  ContextBuiltAtView,
  ContractCardView,
  ContractorBookingView,
  ContractorDeskView,
  ContractorServiceQuoteView,
  ContractorWeekQuoteView,
  ContractTermsView,
  CounterpartyStandingView,
  CreditBuildView,
  CustomHireDeskView,
  CustomHireOfferView,
  DairyQualityView,
  DealerMachineView,
  DeliveryBookingView,
  DeskAlertView,
  DeskViews,
  DomainCoverageView,
  DryerAssetView,
  DryingBatchView,
  EggQualityView,
  ElevatorOwnerUnitsView,
  ElevatorSlotView,
  ElevatorView,
  EmergencyLoanDeskSlice,
  FarmPlanAcreageView,
  FarmPlanDeskView,
  FeeBandView,
  FeedHazardView,
  FieldForecastBandView,
  FieldHistoryView,
  FieldLabelGateRowView,
  FieldSoilBalanceView,
  FieldWeatherOutlookView,
  FinanceDeskView,
  FinanceView,
  FinishedGoodView,
  FlowerCoolerView,
  FlowerEnterpriseView,
  ForageLotView,
  ForageWindrowView,
  ForecastCalibrationView,
  ForecastView,
  FsaCropView,
  FsaDeskView,
  FuelDeskView,
  FuturesCurveView,
  FuturesPositionView,
  GradedLotView,
  GrassFedCertificationView,
  GuardStateView,
  HerdProcedureView,
  HerdView,
  HerdWorkDeskView,
  HoneyQualityView,
  InformationFeeView,
  InfrastructureDeskView,
  InfrastructureGateView,
  InsuranceDeskView,
  InsurancePolicyView,
  LabourDeskView,
  LandEnterpriseDeskView,
  LandEnterpriseEnrollmentView,
  LedgerDeskView,
  LenderCovenantView,
  LenderDeskView,
  LenderEnforcementView,
  LiquidationBucketView,
  LiquidationView,
  LogisticsDeskView,
  MachineAuctionEstimateView,
  MachineCalibrationKindView,
  MachineCalibrationView,
  MachinePartView,
  MachineRepairOptionView,
  MachineView,
  MachineWorkshopJobView,
  ManureApplicationView,
  ManureCarcassView,
  ManureDeskView,
  ManureWindrowView,
  MarketCloseView,
  MarketEventView,
  MarketingView,
  MarketPositionsView,
  NegotiationDeskView,
  NegotiationOfferView,
  NegotiationSessionView,
  NightCloseView,
  NoticeView,
  OpportunityView,
  OptionPositionView,
  OutletQuoteView,
  ParlourCrewView,
  PastureDeskView,
  PastureFilingEvidenceView,
  PastureLeaseView,
  PasturePaddockView,
  PastureStockingView,
  PayableWallItemView,
  PayableWallView,
  PendingInputView,
  PestDeskView,
  Phase,
  PledgedLotView,
  PostharvestDeskView,
  PostharvestLineView,
  PoultryBatchView,
  PoultryDeskView,
  PoultryFlockView,
  PoultryNextActionView,
  ProcessingBatchView,
  ProcessingLineProfileView,
  ProcessingLineView,
  QualityDeskView,
  ReceivableView,
  RootHoldingAlertView,
  RootLotQualityView,
  RotationDeskView,
  SaleableLotView,
  SalesDeskView,
  SecurityDeskView,
  SecurityStatusView,
  SeedDeskView,
  SessionView,
  SettlementReceiptBoardView,
  SettlementReceiptView,
  SpatialApplicationView,
  SpatialBurnSummaryView,
  SpatialBurnZoneView,
  SpatialFieldView,
  SpatialView,
  SpeciesChoreView,
  SprayerContaminationView,
  SprayerHygieneView,
  StorageAlertView,
  StorageConditionView,
  StorageDeskView,
  StorageDryingLotView,
  StorageLotView,
  StorageStructureView,
  SupplyShockView,
  TaxDeskView,
  TmrMixingView,
  ToolView,
  TransplantDeskView,
  TurnContext,
  UpkeepDeskView,
  ValueAddedDeskView,
  WeatherDayBandView,
  WeatherDayView,
  WeatherView,
  WelfareCertificationView,
  WorkOrderView,
} from '../protocol.ts';
import { memoryDeskView } from './memory-desk.ts';
import { collectEntityRecords } from './records.ts';
import { listToolViews } from './tools.ts';

const MAX_DEPTH = 12;

/**
 * Keys that carry an RNG seed. Only these are redacted: player-managed seed
 * state (seedbank, seed lots, seed units, seed quality) must stay visible.
 * Add a name here when a new RNG seed field enters the run config or state.
 */
const RNG_SEED_KEYS = new Set(['seed', 'rngseed', 'runseed', 'weatherseed']);

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Observation and desks]]
/** True when a key names an RNG seed rather than player seed inventory. */
export function isRngSeedKey(key: string): boolean {
  return RNG_SEED_KEYS.has(key.toLowerCase().replace(/[_-]/g, ''));
}

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy]]
/** Drops RNG seed-bearing keys while keeping player-visible seed state. */
export function redactSeeds(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return '[depth-limit]';
  if (Array.isArray(value)) {
    return value.slice(0, 5_000).map((entry) => redactSeeds(entry, depth + 1));
  }
  if (typeof value === 'object' && value !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (isRngSeedKey(key)) continue;
      result[key] = redactSeeds(entry, depth + 1);
    }
    return result;
  }
  return value;
}

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

const MAX_DESK_ARRAY = 40;
/** Deeper close history so same-calendar-day seasonals reach prior years. */
const MAX_SEASONAL_CLOSES = 400;
const MAX_DESK_DEPTH = 8;
const MAX_DESK_KEYS = 64;
const MAX_DESK_STRING = 400;

/** Caps a projected slice so a desk can never ship an unbounded payload. */
function bounded(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') {
    return value.length > MAX_DESK_STRING
      ? `${value.slice(0, MAX_DESK_STRING)}…`
      : value;
  }
  if (depth >= MAX_DESK_DEPTH) return undefined;
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => bounded(entry, depth + 1));
  }
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value).slice(0, MAX_DESK_KEYS)) {
      if (entry === undefined) continue;
      const next = bounded(entry, depth + 1);
      if (next !== undefined) out[key] = next;
    }
    return out;
  }
  return value;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_DESK_STRING
    ? value
    : undefined;
}

function scalar(value: unknown): string | number | boolean | null | undefined {
  if (typeof value === 'string') {
    return value.length <= MAX_DESK_STRING
      ? value
      : `${value.slice(0, MAX_DESK_STRING)}…`;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'boolean' || value === null) return value;
  return undefined;
}

/** Copies a whitelist of scalar fields, dropping anything unbounded. */
function pick(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  const source = asRecord(raw);
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const value = scalar(source[key]);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

function list<T>(
  raw: unknown,
  keys: readonly string[],
  hasId: (entry: T) => boolean,
): T[] {
  return asArray(raw)
    .slice(0, MAX_DESK_ARRAY)
    .map((entry) => pick(entry, keys) as unknown as T)
    .filter(hasId);
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Copies finite numeric keys from a record, leaving absent keys out. */
function pickNumbers(
  record: UnknownRecord,
  keys: readonly string[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = value;
    }
  }
  return out;
}

const SALEABLE_LOT_KEYS = [
  'lotId',
  'inventoryLotId',
  'cropId',
  'varietyId',
  'quantity',
  'unit',
  'grade',
  'preProcessingGrade',
  'flowerGrade',
  'basePriceCentsPerUnit',
  'netQuoteCentsPerUnit',
  'spotQuoteCentsPerUnit',
  'spotQuoteSource',
  'sellable',
  'blockedReason',
  'blockedTool',
  'gradeDiscountRate',
  'unknownGrade',
  'buyerStandingMultiplier',
  'moisturePct',
  'safeStorageMoistureMinPct',
  'safeStorageMoistureMaxPct',
  'projectedMoisturePct',
  'moistureDiscountCents',
  'testWeightLbPerBu',
  'typicalTestWeightLbPerBu',
  'proteinPct',
  'germinationPct',
  'mycotoxinRiskIndex',
  'donRiskPct',
  'fusariumRejected',
  'sproutDamagePct',
  'dockagePct',
  'crackedGrainPct',
  'stoneLoad',
  'stoneDockageShare',
  'stoneDockagePct',
  'binMixingDockagePct',
  'wetHoldingHours',
  'wetHoldingLimitHours',
  'inspectionRecommended',
  'phiViolated',
  'sampleGradeSuspected',
  'traceable',
  'provenanceLotId',
  'pledged',
  'payoffReady',
  'lienReleased',
  'priceSourceId',
  'priceSourceLabel',
  'priceSourceConfidence',
  'provenanceRegistered',
  'welfareMultiplier',
  'welfareAdjustedQuoteCentsPerUnit',
  'grainTemperatureC',
  'stoneStatePct',
  'moistureDiscountAdvisory',
  'grossQuantityBu',
  'paidQuantityBu',
  'scaleShrinkPct',
  'scaleShrinkQuantityBu',
  'dryingFeeCents',
  'settlementPreviewCents',
  'wetBookValueOverstatementCents',
  'cashBidCents',
  'cashBidSpreadCents',
  'cashBidBasis',
  'cashBidEnablingTool',
  'saleChannel',
  'requiresDelivery',
  'quoteUnit',
  'eggShellQualityMultiplier',
  'eggHousingPremiumMultiplier',
  'eggWelfareMultiplier',
  'eggExpectedRevenueCents',
  'frictionPreviewCents',
  'netRevenuePreviewCents',
  'milkGrade',
  'scc',
  'fatPct',
  'milkNetPriceMultiplier',
  'testedRfv',
  'quoteYearIndex',
  'quoteDay',
  'quoteAgeDays',
  'enablingTool',
] as const;
const FUTURES_KEYS = [
  'id',
  'cropId',
  'side',
  'quantityBu',
  'entryPriceCents',
  'markCents',
  'unrealizedCents',
  'marginCents',
  'marginAssetCents',
  'maintenanceFloorCents',
  'equityCents',
  'marginCoveragePct',
  'marginCallAmountCents',
  'marginCallRisk',
  'marginCallDeadlineDay',
  'marginCallYearIndex',
  'lastMarkYearIndex',
  'lastMarkDay',
  'daysToExpiry',
  'nightlyCarryCents',
  'marginCallDaysLeft',
  'liquidationPriceCents',
  'worstCaseLossCents',
  'expiryDay',
  'expiryYearIndex',
] as const;
const OPTION_KEYS = [
  'id',
  'cropId',
  'kind',
  'side',
  'quantity',
  'strikeCentsPerUnit',
  'premiumCentsPerUnit',
  'markPriceCents',
  'markValueCents',
  'status',
  'underlyingPriceCents',
  'daysToExpiry',
  'breakEvenCentsPerUnit',
  'maxLossCents',
  'expiresDay',
  'expiresYearIndex',
  'pnlCents',
  'marginFloorCents',
] as const;
const COUNTERPARTY_KEYS = [
  'counterpartyId',
  'score',
  'band',
  'priceMultiplier',
  'termsMultiplier',
  'reputationScore',
  'deliveryStanding',
  'deliveryMissPenaltyCents',
  'blacklisted',
  'blacklistCause',
] as const;
const FEE_BAND_KEYS = ['kind', 'label', 'cents'] as const;
const ELEVATOR_SLOT_KEYS = [
  'slotId',
  'elevatorId',
  'day',
  'capacityUnits',
  'bookedUnits',
  'farmBookedUnits',
  'availableUnits',
  'ownerId',
  'owners',
  'queueWaitDays',
  'queueWaitHours',
] as const;
const OWNER_UNITS_KEYS = ['ownerId', 'bookedUnits', 'sharePct'] as const;
const ADVICE_KEYS = [
  'sourceId',
  'kind',
  'accuracy',
  'bias',
  'conflictOfInterest',
  'topic',
  'value',
  'errorBand',
  'observedDay',
  'expiresDay',
  'capBps',
  'standingEffect',
  'signalRef',
] as const;
const FORECAST_KEYS = [
  'id',
  'topic',
  'subjectId',
  'forecastValue',
  'unit',
  'yearIndex',
  'day',
  'p10',
  'p90',
  'horizonDays',
  'resolved',
  'resolvedYearIndex',
  'resolvedDay',
  'realizedValue',
  'error',
] as const;
const STORAGE_STRUCTURE_KEYS = [
  'id',
  'name',
  'capacity',
  'capacityUnit',
  'used',
  'free',
  'condition',
  'lotIds',
  'stormDamagePct',
  'floodProtected',
  'prepFreshDaysRemaining',
  'inspectionDueDay',
  'inspectionDue',
  'status',
  'enablingTool',
] as const;
const STORAGE_LOT_KEYS = [
  'lotId',
  'productId',
  'quantity',
  'unit',
  'storageStructureId',
  'moisturePct',
  'safeStorageMoistureMinPct',
  'safeStorageMoistureMaxPct',
  'grade',
  'storability',
  'curingDays',
  'storageLossPct',
  'holdingTempC',
  'holdingRhPct',
  'ventilationOn',
  'elapsedHoldingDays',
  'elapsedHoldingHours',
  'holdingWindowDays',
  'holdingWindowExceeded',
  'projectedLossPct',
  'projectedGrade',
  'daysStored',
  'storageSensitive',
  'projectedGrade30d',
  'holdingConditionSource',
  'wetHoldingHours',
  'wetHoldingLimitHours',
  'wetHoursPricedLastNight',
  'nextDaySpoilagePct',
  'stagedOutdoor',
  'coverState',
  'verminControlState',
  'coverMultiplier',
  'verminMultiplier',
  'weatherLossMultiplier',
  'openAirLossNextNightBu',
  'nextNightExposureBu',
  'nextNightExposurePct',
  'inCart',
  'nightsStaged',
  'stagedSinceYearIndex',
  'stagedSinceDay',
  'enablingTool',
  'mycotoxinRiskIndex',
  'sampleGradeSuspected',
  'siloHeatingRisk',
  'oilseed',
  'siloHeatingThresholds',
  'grainTemperatureC',
  'storedYearIndex',
  'storedDay',
  'grainHumidityPct',
  'aerationEquilibriumTargetPct',
  'aerationAirTemperatureC',
  'aerationAirEquilibriumPct',
  'aerationRelativeHumidityPct',
  'aerationFanHoursUsedToday',
  'donRiskPct',
  'fusariumRejected',
  'clampCondition',
  'flowerGrade',
  'vaseLifeDaysRemaining',
  'initialVaseLifeDays',
  'turgorPct',
  'damagePct',
  'stemLengthCm',
  'bloomCount',
  'flowerUnit',
  'flowerDecayPerDay',
  'flowerTemperaturePenalty',
  'flowerHumidityPenalty',
  'flowerWarmHold',
  'flowerNextGrade',
  'flowerNextGradeReason',
  'flowerVaseLifeCurve',
  'spoilageFactor',
  'fieldId',
  'zoneId',
  'cutNumber',
  'quarantined',
  'holdReason',
  'provisional',
  'provisionalConstantId',
  'provisionalHaircutPct',
  'provisionalUnhaircutValueCents',
  'heatDamageShare',
  'heatDamageTempC',
  'heatDamageMoisturePct',
  'heatDamageAppliedShare',
  'pledged',
  'payoffReady',
  'lienReleased',
] as const;
const STORAGE_ALERT_KEYS = ['id', 'code', 'message', 'enablingTool'] as const;
const STORAGE_DRYING_KEYS = [
  'lotId',
  'productId',
  'moisturePct',
  'quantityBu',
  'safeMinPct',
  'safeMaxPct',
  'targetMoisturePct',
  'moisturePointsToSafePct',
  'rateCentsPerBu',
  'costCents',
  'hours',
  'fuelGallons',
  'fuelGallonsPerPoint',
  'maxBushelsPerPass',
  'maxHoursPerPass',
  'capacityBuPerHour',
  'enablingTool',
] as const;
const DRYING_BATCH_KEYS = [
  'position',
  'batchId',
  'lotId',
  'status',
  'startMoisturePct',
  'targetMoisturePct',
  'hours',
  'fuelUsedL',
] as const;

function positionsView(raw: unknown): MarketPositionsView | undefined {
  const positions = asRecord(raw);
  const futures = list<FuturesPositionView>(
    positions['futures'],
    FUTURES_KEYS,
    (entry) => typeof entry.id === 'string',
  );
  const options = list<OptionPositionView>(
    positions['options'],
    OPTION_KEYS,
    (entry) => typeof entry.id === 'string',
  );
  if (futures.length === 0 && options.length === 0) return undefined;
  const futuresTotal = numberOr(positions['futuresTotal'], futures.length);
  const optionsTotal = numberOr(positions['optionsTotal'], options.length);
  return {
    futures,
    options,
    ...(futuresTotal > futures.length ? { futuresTotal } : {}),
    ...(optionsTotal > options.length ? { optionsTotal } : {}),
  };
}

/**
 * Per-lot outlet matrix derived from the catalog channels and live state.
 * Direct rows reuse the sale path's own premium, grade and capacity helpers.
 */
function buildOutletMatrixView(
  lots: readonly SaleableLotView[],
  state: ToolSession['run']['state'],
  catalog: ToolSession['run']['catalog'],
): OutletQuoteView[] {
  if (lots.length === 0) return [];
  const channels = catalog.markets.channels;
  const salePaths = state.extendedSystems?.marketSalePaths;
  const sameDay =
    salePaths?.directSalesDay === state.clock.day &&
    salePaths?.directSalesYearIndex === state.clock.yearIndex;
  const directSales = sameDay ? (salePaths?.directSales ?? {}) : {};
  const certifiedIds = new Set(
    activeCertifications(
      state.extendedSystems?.certifications,
      catalog.certifications
        .certifications as unknown as readonly CertificationDefinition[],
      state.clock,
    ).map(({ definition }) => definition.id),
  );
  const spotChannel = channels.find(
    (channel) => channel.id === 'spot_elevator',
  );
  const rows: OutletQuoteView[] = [];
  for (const lot of lots) {
    rows.push({
      lotId: lot.lotId,
      channelId: 'spot_elevator',
      name: spotChannel?.name ?? 'Local elevator spot',
      channelType: spotChannel?.channel_type ?? 'elevator',
      unit: lot.unit,
      premiumPct: 0,
      effectivePremiumPct: 0,
      netCentsPerUnit: lot.netQuoteCentsPerUnit,
      dailyCapacityUnits: null,
      soldToday: 0,
      remainingCapacity: null,
      acceptedGrades: [],
      gradeAccepted: true,
      certificationRequired: null,
      gateSatisfied: true,
      enablingTool: 'sell_spot',
    });
    for (const channel of channels) {
      if (channel.id === 'spot_elevator') continue;
      const compatible =
        channel.crop_ids.includes(lot.cropId) ||
        (lot.cropId.startsWith('processed_') &&
          channel.channel_type === 'direct');
      if (!compatible) continue;
      const isDirect = channel.channel_type === 'direct';
      const saleUnit = channelSaleUnit(channel, lot.cropId);
      const headlinePremiumPct = channelPremiumPct(channel.price_premium_pct);
      const buyerStanding = isDirect
        ? getBuyerStanding(state, channel.id).score
        : 70;
      const effectivePremiumPct = isDirect
        ? directPremiumPct(headlinePremiumPct, buyerStanding)
        : headlinePremiumPct;
      const netCentsPerUnit = isDirect
        ? directSalePriceCents(
            Math.max(1, lot.basePriceCentsPerUnit),
            headlinePremiumPct,
            buyerStanding,
          )
        : Math.max(
            1,
            Math.round(
              lot.basePriceCentsPerUnit * (1 + effectivePremiumPct / 100),
            ),
          );
      const soldToday = isDirect
        ? (directSales[
            directSalesCounterKey(channel.id, lot.cropId, saleUnit)
          ] ?? 0)
        : 0;
      const capacity = channel.daily_capacity_units ?? null;
      const acceptedGrades = channel.accepted_grades ?? [];
      const gradeAccepted = channelAcceptsGrade(channel, lot.grade);
      const certificationRequired = channel.requires_certification ?? null;
      const certified =
        certificationRequired === null ||
        certifiedIds.has(certificationRequired);
      rows.push({
        lotId: lot.lotId,
        channelId: channel.id,
        name: channel.name,
        channelType: channel.channel_type,
        unit: saleUnit,
        premiumPct: headlinePremiumPct,
        effectivePremiumPct,
        netCentsPerUnit,
        dailyCapacityUnits: capacity,
        soldToday,
        remainingCapacity:
          capacity === null
            ? null
            : directCapacityRemaining(capacity, soldToday),
        acceptedGrades: [...acceptedGrades],
        gradeAccepted,
        certificationRequired,
        gateSatisfied: certified && gradeAccepted,
        enablingTool: isDirect ? 'sell_direct' : 'sell_spot',
      });
    }
  }
  return rows.slice(0, MAX_DESK_ARRAY);
}

function buyerStandingView(raw: unknown): BuyerStandingView | undefined {
  const standing = asRecord(raw);
  if (Object.keys(standing).length === 0) return undefined;
  return {
    counterparties: list<CounterpartyStandingView>(
      standing['counterparties'],
      COUNTERPARTY_KEYS,
      (entry) => typeof entry.counterpartyId === 'string',
    ),
    feeBands: list<FeeBandView>(
      standing['feeBands'],
      FEE_BAND_KEYS,
      (entry) => typeof entry.label === 'string',
    ),
  };
}

export function elevatorView(raw: unknown): ElevatorView | undefined {
  const elevator = asRecord(raw);
  if (Object.keys(elevator).length === 0) return undefined;
  const handling = elevator['handlingCentsPerBu'];
  const owners = list<ElevatorOwnerUnitsView>(
    elevator['bookedUnitsByOwner'],
    OWNER_UNITS_KEYS,
    (entry) => typeof entry.ownerId === 'string',
  );
  const capacityUnits = asNumber(elevator['capacityUnits']);
  const bookedUnits = asNumber(elevator['bookedUnits']);
  const queueDays = asNumber(elevator['queueDays']);
  const queueWaitDays = asNumber(elevator['queueWaitDays']);
  const queueWaitHours = asNumber(elevator['queueWaitHours']);
  const freightCentsPerKm = asNumber(elevator['freightCentsPerKm']);
  const queueCostCentsPerHour = asNumber(elevator['queueCostCentsPerHour']);
  return {
    slots: list<ElevatorSlotView>(
      elevator['slots'],
      ELEVATOR_SLOT_KEYS,
      (entry) => typeof entry.slotId === 'string',
    ),
    ...(capacityUnits === undefined ? {} : { capacityUnits }),
    ...(bookedUnits === undefined ? {} : { bookedUnits }),
    ...(owners.length === 0 ? {} : { bookedUnitsByOwner: owners }),
    ...(queueDays === undefined ? {} : { queueDays }),
    // Null means no future slot is open; keep the distinction from absent.
    ...(elevator['queueWaitDays'] === null
      ? { queueWaitDays: null }
      : queueWaitDays === undefined
        ? {}
        : { queueWaitDays }),
    ...(elevator['queueWaitHours'] === null
      ? { queueWaitHours: null }
      : queueWaitHours === undefined
        ? {}
        : { queueWaitHours }),
    ...(typeof elevator['operatingHoursPerDay'] === 'number'
      ? { operatingHoursPerDay: elevator['operatingHoursPerDay'] }
      : {}),
    ...(Array.isArray(elevator['deliverySlots'])
      ? {
          deliverySlots: elevator['deliverySlots']
            .filter((slot): slot is string => typeof slot === 'string')
            .slice(0, MAX_DESK_ARRAY),
        }
      : {}),
    ...(typeof handling === 'number' ? { handlingCentsPerBu: handling } : {}),
    ...(freightCentsPerKm === undefined ? {} : { freightCentsPerKm }),
    ...(queueCostCentsPerHour === undefined ? {} : { queueCostCentsPerHour }),
  };
}

function marketingView(raw: unknown): MarketingView | undefined {
  const marketing = asRecord(raw);
  if (Object.keys(marketing).length === 0) return undefined;
  const advice = asRecord(marketing['adviceSignal']);
  const planStatus = marketing['planStatus'];
  return {
    planStatus: typeof planStatus === 'string' ? planStatus : null,
    targets: numberOr(marketing['targets'], 0),
    adviceSignal:
      Object.keys(advice).length === 0
        ? null
        : (() => {
            const expiresAt = asRecord(advice['expiresAt']);
            const signalExpiry = asRecord(advice['signalExpiry']);
            return {
              ...(pick(advice, ADVICE_KEYS) as unknown as AdviceSignalView),
              ...(typeof expiresAt['yearIndex'] === 'number'
                ? { expiresYearIndex: expiresAt['yearIndex'] }
                : {}),
              ...(typeof signalExpiry['day'] === 'number'
                ? { signalExpiryDay: signalExpiry['day'] }
                : {}),
              ...(typeof signalExpiry['yearIndex'] === 'number'
                ? { signalExpiryYearIndex: signalExpiry['yearIndex'] }
                : {}),
            };
          })(),
    forecasts: list<ForecastView>(
      marketing['forecasts'],
      FORECAST_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
  };
}

function stringList(raw: unknown): string[] {
  return asArray(raw)
    .filter((entry): entry is string => typeof entry === 'string')
    .slice(0, MAX_DESK_ARRAY)
    .map((entry) =>
      entry.length > MAX_DESK_STRING
        ? `${entry.slice(0, MAX_DESK_STRING)}…`
        : entry,
    );
}

const DESK_ALERT_KEYS = [
  'kind',
  'severity',
  'basis',
  'settlementInput',
  'code',
  'enablingTool',
] as const;

/** Bounded engine alert rows: identity, action and basis, never free data. */
function alertViews(raw: unknown): DeskAlertView[] {
  return asArray(raw)
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      const message = str(row['message']);
      if (id === undefined || message === undefined) return [];
      return [{ ...pick(row, DESK_ALERT_KEYS), id, message } as DeskAlertView];
    });
}

/** True when a published array was cut by the desk bound. */
function exceedsDeskLimit(raw: unknown, kept: number): boolean {
  return asArray(raw).length > kept;
}

type RunState = ToolSession['run']['state'];
type MarketContract = NonNullable<
  NonNullable<RunState['market']>['contracts']
>[number];
type NegotiationSession = NonNullable<
  NonNullable<RunState['negotiation']>['sessions']
>[number];
type ElevatorSettlement = NonNullable<
  NonNullable<RunState['elevator']>['settlements']
>[number];

/** Effective pricing variant, mirroring the engine's `contractPricingType`. */
function contractVariant(contract: MarketContract): string {
  return contract.pricingVariant ?? contract.type ?? 'forward';
}

/** Typed contract rows, open first and then by delivery date and id. */
function contractCardViews(
  contracts: readonly MarketContract[],
): ContractCardView[] {
  return sortBy(
    contracts,
    (contract) => contract.status !== 'open',
    (contract) => contract.deliveryYearIndex,
    (contract) => contract.deliveryDay,
    (contract) => contract.id,
  )
    .slice(0, MAX_DESK_ARRAY)
    .map((contract) => ({
      id: contract.id,
      variant: contractVariant(contract),
      cropId: contract.cropId,
      buyer: contract.buyer,
      quantity: contract.quantity,
      unit: contract.unit,
      priceCentsPerUnit: contract.priceCentsPerUnit,
      deliveredQuantity: contract.deliveredQuantity,
      remainingQuantity: Math.max(
        0,
        contract.quantity - contract.deliveredQuantity,
      ),
      shortfallQuantity: contract.shortfallQuantity,
      status: contract.status,
      deliveryYearIndex: contract.deliveryYearIndex,
      deliveryDay: contract.deliveryDay,
      ...(contract.deliverySlot === undefined
        ? {}
        : { deliverySlot: contract.deliverySlot }),
      ...(contract.basisCentsPerUnit === undefined
        ? {}
        : { basisCentsPerUnit: contract.basisCentsPerUnit }),
      ...(contract.htaPriced === undefined
        ? {}
        : { htaPriced: contract.htaPriced }),
      ...(contract.receivableCents === undefined
        ? {}
        : { receivableCents: contract.receivableCents }),
      ...(contract.paymentYearIndex === undefined
        ? {}
        : { paymentYearIndex: contract.paymentYearIndex }),
      ...(contract.paymentDay === undefined
        ? {}
        : { paymentDay: contract.paymentDay }),
      settlementCents: contract.settlementCents,
      ...(contract.capacityBu === undefined
        ? {}
        : { capacityBu: contract.capacityBu }),
      ...(contract.maxMoisturePct === undefined
        ? {}
        : { maxMoisturePct: contract.maxMoisturePct }),
      enablingTool: 'get_contract_terms',
    }));
}

/** Outstanding buyer receivables, soonest due first. */
function receivableViews(
  contracts: readonly MarketContract[],
): ReceivableView[] {
  return contracts
    .filter((contract) => (contract.receivableCents ?? 0) > 0)
    .sort(
      (left, right) =>
        (left.paymentYearIndex ?? left.deliveryYearIndex) -
          (right.paymentYearIndex ?? right.deliveryYearIndex) ||
        (left.paymentDay ?? left.deliveryDay) -
          (right.paymentDay ?? right.deliveryDay) ||
        left.id.localeCompare(right.id),
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((contract) => ({
      contractId: contract.id,
      buyer: contract.buyer,
      dueYearIndex: contract.paymentYearIndex ?? contract.deliveryYearIndex,
      dueDay: contract.paymentDay ?? contract.deliveryDay,
      amountCents: contract.receivableCents ?? 0,
      status: contract.status,
    }));
}

/**
 * Negotiation sessions with the hidden walk-away price withheld. Offers keep
 * the farmer's own rounds plus the latest counterparty round, the same subset
 * the negotiation tool publishes. The engine mark and its published
 * settlement band are projected; the reservation price never is.
 */
function negotiationSessionViews(
  state: RunState,
  sessions: readonly NegotiationSession[],
): NegotiationSessionView[] {
  return sessions.slice(0, MAX_DESK_ARRAY).map((session) => {
    const latestCounterpartyRound = session.offers.reduce(
      (latest, offer) =>
        offer.by === 'counterparty' ? Math.max(latest, offer.round) : latest,
      -1,
    );
    const agreedOffer =
      session.status === 'accepted'
        ? [...session.offers].reverse().find((offer) => offer.by === 'farmer')
        : undefined;
    const markCents = (session as { readonly fairPriceCents?: number })
      .fairPriceCents;
    const band = markCents === undefined ? null : negotiatedSaleBand(markCents);
    const tradeBlock = buyerStandingBlock(state, session.counterpartyId);
    return {
      id: session.id,
      counterpartyId: session.counterpartyId,
      counterpartyKind: session.counterpartyKind,
      subjectKind: session.subjectKind,
      ...(session.subjectId === undefined
        ? {}
        : { subjectId: session.subjectId }),
      status: session.status,
      openedYearIndex: session.openedYearIndex,
      openedDay: session.openedDay,
      ...(session.expiresYearIndex === undefined
        ? {}
        : { expiresYearIndex: session.expiresYearIndex }),
      ...(session.expiresDay === undefined
        ? {}
        : { expiresDay: session.expiresDay }),
      maxRounds: session.maxRounds,
      ...(session.relationshipScore === undefined
        ? {}
        : { relationshipScore: session.relationshipScore }),
      ...(() => {
        const factor = (session as { readonly relationshipFactor?: number })
          .relationshipFactor;
        return typeof factor === 'number' ? { relationshipFactor: factor } : {};
      })(),
      ...(markCents === undefined || band === null
        ? {}
        : {
            markCents,
            bandMinCents: band.minCents,
            bandMaxCents: band.maxCents,
            bandMinMultiple: band.minMultiple,
            bandMaxMultiple: band.maxMultiple,
          }),
      ...(tradeBlock === null ? {} : { tradeBlock }),
      offers: session.offers
        .filter(
          (offer) =>
            offer.by === 'farmer' || offer.round === latestCounterpartyRound,
        )
        .slice(-12)
        .map(
          (offer): NegotiationOfferView => ({
            round: offer.round,
            by: offer.by,
            priceCents: offer.priceCents,
            ...(offer.quantity === undefined
              ? {}
              : { quantity: offer.quantity }),
            ...(offer.unit === undefined ? {} : { unit: offer.unit }),
            yearIndex: offer.yearIndex,
            day: offer.day,
          }),
        ),
      agreedPriceCents: agreedOffer?.priceCents ?? null,
      enablingTool: 'get_negotiation_status',
    };
  });
}

function contractsView(
  raw: unknown,
  state: RunState,
): ContractTermsView | undefined {
  const contracts = asRecord(raw);
  const book = state.market?.contracts ?? [];
  const cards = contractCardViews(book);
  const receivables = receivableViews(book);
  const negotiations = negotiationSessionViews(
    state,
    state.negotiation?.sessions ?? [],
  );
  const applications = state.programsState?.applications ?? [];
  const stateDefaultMarkers = applications
    .filter((entry) => entry.startsWith('buyer_default:'))
    .map((entry) => entry.slice('buyer_default:'.length))
    .slice(0, MAX_DESK_ARRAY);
  const rawDefaultMarkers = stringList(contracts['defaultMarkers']);
  const defaultMarkers =
    rawDefaultMarkers.length > 0 ? rawDefaultMarkers : stateDefaultMarkers;
  const defaultRecords: BuyerDefaultView[] = defaultMarkers.map(
    (contractId) => {
      const contract = book.find((candidate) => candidate.id === contractId);
      const grossCents =
        contract?.receivableCents ?? contract?.settlementCents ?? 0;
      return {
        contractId,
        buyer: contract?.buyer ?? 'unknown',
        cropId: contract?.cropId ?? null,
        deliveryYearIndex: contract?.deliveryYearIndex ?? null,
        deliveryDay: contract?.deliveryDay ?? null,
        amountCents: grossCents,
        haircutCents: Math.round(grossCents * BUYER_DEFAULT_HAIRCUT_PCT),
      };
    },
  );
  const currentAbsolute = state.clock.yearIndex * 365 + state.clock.day;
  const deliveryBookings: DeliveryBookingView[] = (state.scheduled ?? [])
    .filter(
      (item) =>
        item.kind === 'delivery' &&
        (item.quantity ?? 0) > 1e-9 &&
        item.settled !== true,
    )
    .slice()
    .sort(
      (left, right) =>
        (left.dueYearIndex ?? state.clock.yearIndex) * 365 +
        left.dueDay -
        ((right.dueYearIndex ?? state.clock.yearIndex) * 365 + right.dueDay),
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((item) => {
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      const daysUntilDue = dueYearIndex * 365 + item.dueDay - currentAbsolute;
      const quantity = item.quantity ?? 0;
      return {
        bookingId: item.id,
        buyer: item.rankedBuyerId ?? item.productId ?? 'elevator',
        productId: item.productId ?? item.rankedBuyerId ?? 'unknown',
        quantity,
        unit: item.unit ?? null,
        dueYearIndex,
        dueDay: item.dueDay,
        daysUntilDue,
        overdue: daysUntilDue < 0,
        penaltyCentsPerUnit: DELIVERY_MISS_PENALTY_CENTS_PER_BU,
        penaltyCents: Math.round(quantity * DELIVERY_MISS_PENALTY_CENTS_PER_BU),
        enablingTool: 'schedule_delivery',
      };
    });
  if (
    Object.keys(contracts).length === 0 &&
    cards.length === 0 &&
    negotiations.length === 0 &&
    deliveryBookings.length === 0
  ) {
    return undefined;
  }
  return {
    feeBands: asArray(contracts['feeBands'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => {
        const band = asRecord(entry);
        const bandRecord = asRecord(entry);
        return {
          kind: str(band['kind']) ?? 'fee',
          centsPerBu: numberOr(band['centsPerBu'], 0),
          ...(band['centsPerBuPerMonth'] === undefined
            ? {}
            : { centsPerBuPerMonth: numberOr(band['centsPerBuPerMonth'], 0) }),
        };
      }),
    settlementReceiptsCents: numberOr(contracts['settlementReceiptsCents'], 0),
    defaultMarkers,
    blacklistedBuyers: stringList(contracts['blacklistedBuyers']),
    appealEvidenceReady: contracts['appealEvidenceReady'] === true,
    contracts: cards,
    receivables,
    negotiations,
    deliveryBookings,
    deliveryMissPenaltyCentsPerBu: DELIVERY_MISS_PENALTY_CENTS_PER_BU,
    buyerDefaultHaircutPct: BUYER_DEFAULT_HAIRCUT_PCT,
    buyerDefaultCollectionDelayDays: BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
    buyerDefaultCollectionRecoveryPct: BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
    defaults: defaultRecords,
    unpublished: [
      {
        field: 'contractVariantComparison',
        reason:
          'The engine stores signed contracts, not a side-by-side quote for each forward/HTA variant.',
      },
    ],
  };
}

/** Persisted settlement receipts, newest first, as posted. */
function settlementReceiptBoardView(
  settlements: readonly ElevatorSettlement[],
): SettlementReceiptBoardView | undefined {
  if (settlements.length === 0) return undefined;
  const newestFirst = [...settlements].sort(
    (left, right) =>
      right.yearIndex - left.yearIndex ||
      right.day - left.day ||
      left.ticketId.localeCompare(right.ticketId),
  );
  const receipts: SettlementReceiptView[] = newestFirst
    .slice(0, MAX_DESK_ARRAY)
    .map((settlement) => ({
      ticketId: settlement.ticketId,
      lotId: settlement.lotId,
      yearIndex: settlement.yearIndex,
      day: settlement.day,
      netCents: settlement.netCents,
      ...(settlement.workOrderId === undefined
        ? {}
        : { workOrderId: settlement.workOrderId }),
      ...(settlement.lines === undefined || settlement.lines.length === 0
        ? {}
        : {
            lines: settlement.lines.map((line) => ({
              label: line.label,
              amountCents: line.amountCents,
            })),
          }),
      ...(settlement.grossCents === undefined
        ? {}
        : { grossCents: settlement.grossCents }),
      ...(settlement.deductionsCents === undefined
        ? {}
        : { deductionsCents: settlement.deductionsCents }),
      ...(settlement.appliedGrade === undefined
        ? {}
        : { appliedGrade: settlement.appliedGrade }),
      ...(settlement.harvestGrade === undefined
        ? {}
        : { harvestGrade: settlement.harvestGrade }),
    }));
  const itemized = receipts.some((receipt) => receipt.lines !== undefined);
  return {
    receipts,
    totalCents: settlements.reduce(
      (total, settlement) => total + settlement.netCents,
      0,
    ),
    ...(settlements.length > receipts.length ? { truncated: true } : {}),
    unpublished: [
      ...(itemized
        ? []
        : [
            {
              field: 'lineItems',
              reason:
                'The persisted settlement record stores the posted net, not the ticket lines.',
            },
          ]),
      {
        field: 'estimateStamp',
        reason:
          'The estimate behind a posting is not persisted with the receipt.',
      },
    ],
  };
}

function buyerTermsView(raw: unknown): BuyerTermsView | undefined {
  const terms = asRecord(raw);
  if (Object.keys(terms).length === 0) return undefined;
  const band = terms['standingBand'];
  return {
    standingBand: typeof band === 'string' ? band : null,
    blacklisted: stringList(terms['blacklisted']),
    priceMultiplier: numberOr(terms['priceMultiplier'], 1),
  };
}

function cropQualityOutlookView(
  raw: unknown,
): SaleableLotView['cropQualityOutlook'] | undefined {
  const record = asRecord(raw);
  if (Object.keys(record).length === 0) return undefined;
  const numbers = pickNumbers(record, [
    'potatoHoldingWindowDays',
    'potatoCellarRotSharePct',
    'sugarBeetStorability',
    'germinationDecayPctPer30Days',
    'projectedGerminationPct',
  ]);
  const gradeDecision = str(record['potatoGradeDecision']);
  if (
    Object.keys(numbers).length === 0 &&
    (gradeDecision === undefined ||
      !['pay', 'discount', 'refuse'].includes(gradeDecision))
  ) {
    return undefined;
  }
  return {
    ...numbers,
    ...(gradeDecision === 'pay' ||
    gradeDecision === 'discount' ||
    gradeDecision === 'refuse'
      ? { potatoGradeDecision: gradeDecision }
      : {}),
  };
}

function salesView(
  raw: unknown,
  state: RunState,
  v6: UnknownRecord,
  catalog: ToolSession['run']['catalog'],
): SalesDeskView | undefined {
  const sales = asRecord(raw);
  const lots = asArray(sales['saleableLots'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const source = asRecord(entry);
      const picked = pick(
        entry,
        SALEABLE_LOT_KEYS,
      ) as unknown as SaleableLotView;
      if (typeof picked.lotId !== 'string') return [];
      const outlook = cropQualityOutlookView(source['cropQualityOutlook']);
      const band = asArray(source['maltingProteinBandPct']).filter(
        (value): value is number => typeof value === 'number',
      );
      const dispositionEnablingTools = stringList(
        source['dispositionEnablingTools'],
      );
      return [
        {
          ...picked,
          ...(outlook === undefined ? {} : { cropQualityOutlook: outlook }),
          ...(band.length < 2
            ? {}
            : { maltingProteinBandPct: band.slice(0, 2) }),
          ...(dispositionEnablingTools.length === 0
            ? {}
            : { dispositionEnablingTools }),
        },
      ];
    });
  const positions = positionsView(sales['marketPositions']);
  const standing = buyerStandingView(sales['buyerStanding']);
  const elevator = elevatorView(sales['elevator']);
  const marketing = marketingView(sales['marketing']);
  const outletMatrix =
    lots.length === 0 ? [] : buildOutletMatrixView(lots, state, catalog);
  const contracts = contractsView(sales['contracts'], state);
  const buyerTerms = buyerTermsView(sales['buyerTerms']);
  const customHire = customHireView(sales['customHire']);
  const settlementReceipts = settlementReceiptBoardView(
    state.elevator?.settlements ?? [],
  );
  const contractFallbacks = alertViews(v6['contractFallback']);
  if (
    Object.keys(sales).length === 0 &&
    contracts === undefined &&
    settlementReceipts === undefined &&
    contractFallbacks.length === 0
  ) {
    return undefined;
  }
  const view: Record<string, unknown> = {
    ...(lots.length === 0 ? {} : { saleableLots: lots }),
    ...(Array.isArray(sales['gradeDiscountLadder'])
      ? {
          gradeDiscountLadder: asArray(sales['gradeDiscountLadder'])
            .slice(0, MAX_DESK_ARRAY)
            .flatMap((entry) => {
              const row = asRecord(entry);
              const grade = str(row['grade']);
              const rate = asNumber(row['rate']);
              return grade === undefined || rate === undefined
                ? []
                : [{ grade, rate }];
            }),
        }
      : {}),
    ...(positions === undefined ? {} : { marketPositions: positions }),
    ...(outletMatrix.length === 0 ? {} : { outletMatrix }),
    ...(standing === undefined ? {} : { buyerStanding: standing }),
    ...(elevator === undefined ? {} : { elevator }),
    ...(marketing === undefined ? {} : { marketing }),
    ...(contracts === undefined ? {} : { contracts }),
    ...(buyerTerms === undefined ? {} : { buyerTerms }),
    ...(customHire === undefined ? {} : { customHire }),
    ...(settlementReceipts === undefined ? {} : { settlementReceipts }),
    ...(contractFallbacks.length === 0 ? {} : { contractFallbacks }),
    // Run-level policy, state-derived and escalate-only: the player should see
    // it before a delivery is refused, not learn it from the refusal.
    deliveryEnforcementEnabled: deliveryEnforcementEnabled(state),
  };
  const deliveryEnablingTool = str(sales['deliveryEnablingTool']);
  if (deliveryEnablingTool !== undefined) {
    view['deliveryEnablingTool'] = deliveryEnablingTool;
  }
  const saleableLotsTotal = asNumber(sales['saleableLotsTotal']);
  if (saleableLotsTotal !== undefined)
    view['saleableLotsTotal'] = saleableLotsTotal;
  const saleableLotsDropped = asNumber(sales['saleableLotsDropped']);
  if (saleableLotsDropped !== undefined) {
    view['saleableLotsDropped'] = saleableLotsDropped;
  }
  const inventoryLookupTool = str(sales['inventoryLookupTool']);
  if (inventoryLookupTool !== undefined) {
    view['inventoryLookupTool'] = inventoryLookupTool;
  }
  for (const key of ['machineListingsDropped', 'auctionsDropped'] as const) {
    const value = asNumber(sales[key]);
    if (value !== undefined) view[key] = value;
  }
  for (const key of [
    'parkedOrders',
    'credentials',
    'auctions',
    'culls',
    'programHints',
    'assetSales',
    'ecosystem',
  ]) {
    if (sales[key] === undefined) continue;
    view[key] = bounded(sales[key]);
  }
  // Dead-stock rows and the honey sale gate are engine-published; project
  // them as typed, bounded rows instead of leaving them inside unknown blobs.
  const disposal = asArray(sales['disposal'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      const enablingTool = str(row['enablingTool']);
      return [
        {
          herdId,
          ...(typeof row['deathDay'] === 'number'
            ? { deathDay: row['deathDay'] }
            : {}),
          ...(typeof row['deadlineHours'] === 'number'
            ? { deadlineHours: row['deadlineHours'] }
            : {}),
          ...(typeof row['disposed'] === 'boolean'
            ? { disposed: row['disposed'] }
            : {}),
          ...(typeof row['daysSinceDeath'] === 'number'
            ? { daysSinceDeath: row['daysSinceDeath'] }
            : {}),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  if (disposal.length > 0) view['disposal'] = disposal;
  const credentials = asRecord(sales['credentials']);
  const honeyGrade = asRecord(credentials['honeyGrade']);
  const honeyCapacity = asRecord(credentials['honeyCapacity']);
  const honey: Record<string, unknown> = {};
  if (typeof credentials['honeySaleBlocked'] === 'boolean') {
    honey['saleBlocked'] = credentials['honeySaleBlocked'];
  }
  if (typeof credentials['honeyBuyerPremiumPct'] === 'number') {
    honey['buyerPremiumPct'] = credentials['honeyBuyerPremiumPct'];
  }
  if (typeof honeyGrade['grade'] === 'string') {
    honey['grade'] = honeyGrade['grade'];
  }
  if (typeof honeyGrade['moisturePct'] === 'number') {
    honey['moisturePct'] = honeyGrade['moisturePct'];
  }
  if (typeof honeyGrade['priceMultiplier'] === 'number') {
    honey['priceMultiplier'] = honeyGrade['priceMultiplier'];
  }
  if (Array.isArray(honeyGrade['issues'])) {
    honey['issues'] = stringList(honeyGrade['issues']);
  }
  for (const key of [
    'extractionCapacityKg',
    'storageCapacityKg',
    'harvestableKg',
    'buyerChannelCapacityLb',
  ] as const) {
    const value = asNumber(honeyCapacity[key]);
    if (value !== undefined) honey[key] = value;
  }
  for (const key of ['extractionBinding', 'storageBinding'] as const) {
    if (typeof honeyCapacity[key] === 'boolean') {
      honey[key] = honeyCapacity[key];
    }
  }
  const capacityNote = str(honeyCapacity['note']);
  if (capacityNote !== undefined) honey['capacityNote'] = capacityNote;
  if (Object.keys(honey).length > 0) view['honey'] = honey;
  // Typed engine slices: every member is engine-published; absent stays absent.
  const energyExport = asRecord(sales['energyExport']);
  if (Object.keys(energyExport).length > 0) {
    view['energyExport'] = pick(energyExport, [
      'exportMeterKwh',
      'tariffCentsPerKwh',
      'creditCents',
      'exportSharePct',
      'digesterAnnualRevenueCents',
      'enablingTool',
    ]);
  }
  const coopPatronage = asRecord(sales['coopPatronage']);
  if (Object.keys(coopPatronage).length > 0) {
    view['coopPatronage'] = pick(coopPatronage, [
      'cashPatronageCents',
      'taxableIncomeCents',
      'lastPatronageYearIndex',
      'enablingTool',
    ]);
  }
  return view as unknown as SalesDeskView;
}

function storageStructureView(raw: unknown): StorageStructureView | undefined {
  const picked = pick(
    raw,
    STORAGE_STRUCTURE_KEYS,
  ) as unknown as StorageStructureView;
  if (typeof picked.id !== 'string') return undefined;
  const risk = asRecord(asRecord(raw)['riskSummary']);
  if (Object.keys(risk).length === 0) return picked;
  return {
    ...picked,
    riskSummary: {
      heating: risk['heating'] === true,
      sampleGradeSuspected: risk['sampleGradeSuspected'] === true,
      wetHolding: risk['wetHolding'] === true,
    },
  };
}

/** Stored-lot moisture/condition audit, bounded to the first rows. */
function storageConditionView(raw: unknown): StorageConditionView | undefined {
  const condition = asRecord(raw);
  if (Object.keys(condition).length === 0) return undefined;
  const rows = asArray(condition['lots']);
  const lots = rows.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const row = asRecord(entry);
    const lotId = str(row['lotId']);
    if (lotId === undefined) return [];
    return [
      {
        lotId,
        moisturePct:
          typeof row['moisturePct'] === 'number' ? row['moisturePct'] : null,
        condition: str(row['condition']) ?? null,
      },
    ];
  });
  return {
    lots,
    unconditionedCount: numberOr(condition['unconditionedCount'], 0),
    enablingTool: str(condition['enablingTool']) ?? 'manage_storage',
    ...(exceedsDeskLimit(rows, lots.length) ? { truncated: true } : {}),
  };
}

const ROOT_LOT_KEYS = [
  'id',
  'cropId',
  'sugarPct',
  'tarePct',
  'grade',
  'clampDays',
  'clampHoldDays',
  'frostProtected',
  'storageLossPct',
  'enablingTool',
] as const;
const CLAMP_ALERT_KEYS = [
  'id',
  'severity',
  'message',
  'code',
  'clampDays',
  'enablingTool',
] as const;
const ROOT_HOLDING_KEYS = [
  'id',
  'message',
  'severity',
  'enablingTool',
  'code',
] as const;

function storageDeskView(
  raw: unknown,
  v6: UnknownRecord,
): StorageDeskView | undefined {
  const storage = asRecord(raw);
  const alerts = list<StorageAlertView>(
    storage['alerts'],
    STORAGE_ALERT_KEYS,
    (entry) => typeof entry.id === 'string',
  );
  const note = str(storage['note']);
  const rootLots = list<RootLotQualityView>(
    v6['rootLotQuality'],
    ROOT_LOT_KEYS,
    (entry) =>
      typeof entry.id === 'string' && typeof entry.clampDays === 'number',
  );
  const clampAlerts = list<ClampOverrunView>(
    v6['clampOverrun'],
    CLAMP_ALERT_KEYS,
    (entry) =>
      typeof entry.id === 'string' && typeof entry.clampDays === 'number',
  );
  const rootHoldingAlerts = list<RootHoldingAlertView>(
    v6['rootHolding'],
    ROOT_HOLDING_KEYS,
    (entry) =>
      typeof entry.id === 'string' && typeof entry.message === 'string',
  );
  const produceHoldingAlerts = list<RootHoldingAlertView>(
    v6['produceHolding'],
    ROOT_HOLDING_KEYS,
    (entry) =>
      typeof entry.id === 'string' && typeof entry.message === 'string',
  );
  const rootFrostRisk = asArray(v6['rootFrostRisk'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const lotId = str(row['lotId']);
      if (lotId === undefined) return [];
      const alert = asRecord(row['alert']);
      const alertCode = str(alert['code']);
      const alertTool = str(alert['enablingTool']);
      return [
        {
          lotId,
          cropId: str(row['cropId']) ?? '',
          tMinC: numberOr(row['tMinC'], 0),
          thresholdC: numberOr(row['thresholdC'], 0),
          exposurePct: numberOr(row['exposurePct'], 0),
          frostProtected: row['frostProtected'] === true,
          ...(alertCode === undefined
            ? {}
            : {
                alert: {
                  code: alertCode,
                  severity: str(alert['severity']) ?? 'medium',
                  message: str(alert['message']) ?? '',
                  ...(alertTool === undefined
                    ? {}
                    : { enablingTool: alertTool }),
                },
              }),
        },
      ];
    });
  const condition = storageConditionView(v6['storageCondition']);
  const dryer = storageDryerView(storage['dryer']);
  const dryingBatches = list<DryingBatchView>(
    storage['dryingBatches'],
    DRYING_BATCH_KEYS,
    (entry) => typeof entry.batchId === 'string',
  );
  const drying = list<StorageDryingLotView>(
    storage['drying'],
    STORAGE_DRYING_KEYS,
    (entry) => typeof entry.lotId === 'string',
  );
  if (
    Object.keys(storage).length === 0 &&
    rootLots.length === 0 &&
    clampAlerts.length === 0 &&
    rootHoldingAlerts.length === 0 &&
    produceHoldingAlerts.length === 0 &&
    rootFrostRisk.length === 0 &&
    drying.length === 0 &&
    dryingBatches.length === 0 &&
    dryer === undefined &&
    condition === undefined
  ) {
    return undefined;
  }
  return {
    active: storage['active'] === true,
    structures: asArray(storage['structures'])
      .slice(0, MAX_DESK_ARRAY)
      .map(storageStructureView)
      .filter((entry): entry is StorageStructureView => entry !== undefined),
    lots: list<StorageLotView>(
      storage['lots'],
      STORAGE_LOT_KEYS,
      (entry) => typeof entry.lotId === 'string',
    ),
    ...(alerts.length === 0 ? {} : { alerts }),
    ...(note === undefined ? {} : { note }),
    ...(rootLots.length === 0 ? {} : { rootLots }),
    ...(clampAlerts.length === 0 ? {} : { clampAlerts }),
    ...(rootHoldingAlerts.length === 0 ? {} : { rootHoldingAlerts }),
    ...(produceHoldingAlerts.length === 0 ? {} : { produceHoldingAlerts }),
    ...(rootFrostRisk.length === 0 ? {} : { rootFrostRisk }),
    ...(condition === undefined ? {} : { condition }),
    ...(dryer === undefined ? {} : { dryer }),
    ...(dryingBatches.length === 0 ? {} : { dryingBatches }),
    ...(drying.length === 0 ? {} : { drying }),
    ...(() => {
      const safety = asRecord(storage['binEntrySafety']);
      if (safety['oxygenPct'] === undefined) return {};
      return {
        binEntrySafety: safety as unknown as BinEntrySafetyView,
      };
    })(),
  };
}

/** Typed view of the engine's persisted dryer asset, using its wire price. */
function storageDryerView(raw: unknown): DryerAssetView | undefined {
  const record = asRecord(raw);
  const id = str(record['id']);
  const capacityBuPerHour = asNumber(record['capacityBuPerHour']);
  const fuelLitresPerBu = asNumber(record['fuelLitresPerBu']);
  if (
    id === undefined ||
    capacityBuPerHour === undefined ||
    fuelLitresPerBu === undefined
  ) {
    return undefined;
  }
  const conditionPct = asNumber(record['conditionPct']);
  const airTemperatureC = asNumber(record['airTemperatureC']);
  const maxAirTemperatureC = asNumber(record['maxAirTemperatureC']);
  const dryBeanMaxAirTemperatureC = asNumber(
    record['dryBeanMaxAirTemperatureC'],
  );
  const fuelGallonsAvailable = asNumber(record['fuelGallonsAvailable']);
  const fullResaleValueCents = asNumber(record['fullResaleValueCents']);
  return {
    id,
    capacityBuPerHour,
    fuelLitresPerBu,
    ...(conditionPct === undefined ? {} : { conditionPct }),
    ...(record['outOfService'] === true ? { outOfService: true } : {}),
    ...(airTemperatureC === undefined ? {} : { airTemperatureC }),
    ...(maxAirTemperatureC === undefined ? {} : { maxAirTemperatureC }),
    ...(dryBeanMaxAirTemperatureC === undefined
      ? {}
      : { dryBeanMaxAirTemperatureC }),
    ...(fuelGallonsAvailable === undefined ? {} : { fuelGallonsAvailable }),
    ...(fullResaleValueCents === undefined ? {} : { fullResaleValueCents }),
  };
}

const MANURE_WINDROW_KEYS = [
  'id',
  'facilityId',
  'feedstockKg',
  'finishedKg',
  'turnCount',
  'temperatureC',
  'cured',
  'stage',
  'ageDays',
  'cureTargetDays',
  'lastTurnDay',
  'lastTurnYearIndex',
] as const;
const MANURE_APPLICATION_KEYS = [
  'id',
  'fieldId',
  'herdId',
  'yearIndex',
  'day',
  'manureKg',
  'acres',
  'applicationMethod',
  'appliedNitrogenLb',
  'phosphorusP2o5Lb',
  'potassiumK2oLb',
  'efficacyFactor',
  'setbackBreach',
  'enablingTool',
] as const;

/**
 * Manure hub slice: storage cards, compost, land return and the MMP facts the
 * desk can actually read. Values the engine does not publish are listed in
 * `unpublished` with a reason rather than reconstructed.
 */
function manureDeskView(
  raw: unknown,
  disposalRaw: unknown,
  state: ToolSession['run']['state'],
  catalog: ToolSession['run']['catalog'],
): ManureDeskView | undefined {
  const manure = asRecord(raw);
  const carcass: ManureCarcassView[] = asArray(disposalRaw)
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      const enablingTool = str(row['enablingTool']);
      if (herdId === undefined || enablingTool === undefined) return [];
      return [
        {
          herdId,
          deathDay: numberOr(row['deathDay'], 0),
          deadlineHours: numberOr(row['deadlineHours'], 0),
          disposed: row['disposed'] === true,
          daysSinceDeath: numberOr(row['daysSinceDeath'], 0),
          enablingTool,
        },
      ];
    });
  const varianceRecords = (state.extendedSystems?.manureVariances ?? []).filter(
    (variance) => variance.kind === 'emergency_dnr_variance',
  );
  const latestVariance = varianceRecords[varianceRecords.length - 1];
  const winterVariance =
    latestVariance === undefined
      ? undefined
      : {
          id: latestVariance.id,
          issuedYearIndex: latestVariance.issuedYearIndex,
          issuedDay: latestVariance.issuedDay,
          status:
            latestVariance.issuedYearIndex === state.clock.yearIndex
              ? ('active' as const)
              : ('expired' as const),
        };
  if (
    Object.keys(manure).length === 0 &&
    carcass.length === 0 &&
    winterVariance === undefined
  )
    return undefined;
  const mmpRaw = asRecord(manure['mmp']);
  const facilities = asArray(manure['storage'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const facility = asRecord(entry);
      const id = str(facility['id']);
      if (id === undefined) return [];
      const enablingTool = str(facility['enablingTool']);
      return [
        {
          id,
          kind: str(facility['kind']) ?? 'unknown',
          label: str(facility['label']) ?? 'Manure storage',
          capacityKg: numberOr(facility['capacityKg'], 0),
          levelKg: numberOr(facility['levelKg'], 0),
          fillPct: numberOr(facility['fillPct'], 0),
          freeboardKg: numberOr(facility['freeboardKg'], 0),
          daysToFull: numberOr(facility['daysToFull'], 0),
          overflowFineCents: numberOr(facility['overflowFineCents'], 0),
          conditionPct: numberOr(facility['conditionPct'], 0),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const windrows = asArray(manure['windrows'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const windrow = asRecord(entry);
      const id = str(windrow['id']);
      if (id === undefined) return [];
      const picked = pick(windrow, MANURE_WINDROW_KEYS);
      const stage = picked['stage'];
      return [
        {
          ...picked,
          stage:
            stage === 'ready' || stage === 'curing' || stage === 'turning'
              ? stage
              : 'turning',
        } as unknown as ManureWindrowView,
      ];
    });
  const applications = asArray(manure['applications'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const application = asRecord(entry);
      const id = str(application['id']);
      if (id === undefined) return [];
      const warnings = stringList(application['setbackWarnings']);
      return [
        {
          ...pick(application, MANURE_APPLICATION_KEYS),
          ...(warnings.length === 0 ? {} : { setbackWarnings: warnings }),
        } as unknown as ManureApplicationView,
      ];
    });
  const ledgerRaw = asRecord(manure['massLedger']);
  const massLedger =
    Object.keys(ledgerRaw).length === 0
      ? undefined
      : {
          filledKg: numberOr(ledgerRaw['filledKg'], 0),
          appliedKg: numberOr(ledgerRaw['appliedKg'], 0),
          hauledKg: numberOr(ledgerRaw['hauledKg'], 0),
          windrowFeedKg: numberOr(ledgerRaw['windrowFeedKg'], 0),
          clampLossKg: numberOr(ledgerRaw['clampLossKg'], 0),
        };
  const storageKinds = asArray(manure['storageKinds'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const storageKind = asRecord(entry);
      const kind = str(storageKind['kind']);
      if (kind === undefined) return [];
      return [
        {
          kind,
          label: str(storageKind['label']) ?? 'Manure storage',
          overflowFineCents: numberOr(storageKind['overflowFineCents'], 0),
        },
      ];
    });
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const filings = plan?.filings ?? [];
  const latest = filings[filings.length - 1];
  // The engine's own MMP status: effective AU (design capacity and herd) and
  // the construction-permit review it triggers. Read, never re-derived here.
  const mmpStatus = manureManagementStatus(state, catalog.animals);
  const enablingTool = str(mmpRaw['enablingTool']);
  const riderRaw = asRecord(manure['pollutionRider']);
  const pollutionRider =
    Object.keys(riderRaw).length === 0
      ? undefined
      : {
          active: riderRaw['active'] === true,
          capCents: numberOr(riderRaw['capCents'], 0),
          premiumCents: numberOr(riderRaw['premiumCents'], 0),
        };
  return {
    facilities,
    storageKinds,
    windrows,
    applications,
    haulsThisYear: haulsForYear(state, state.clock.yearIndex).length,
    haulLimitPerYear: MAX_MANURE_HAULS,
    facilityCount:
      state.extendedSystems?.manureStorage?.facilities.length ??
      facilities.length,
    facilityCap: MAX_MANURE_FACILITIES,
    ...(massLedger === undefined ? {} : { massLedger }),
    ...(pollutionRider === undefined ? {} : { pollutionRider }),
    ...(carcass.length === 0 ? {} : { carcass }),
    ...(winterVariance === undefined ? {} : { winterVariance }),
    mmp: {
      planFiled: mmpRaw['planFiled'] === true,
      annualUpdateDue: mmpRaw['annualUpdateDue'] === true,
      annualUpdateOverdue: mmpRaw['annualUpdateOverdue'] === true,
      overduePenaltyCents: numberOr(mmpRaw['overduePenaltyCents'], 0),
      recordCount: numberOr(mmpRaw['recordCount'], 0),
      thresholdAu: numberOr(mmpRaw['thresholdAu'], 0),
      mmpRequired: mmpStatus.mmpRequired,
      initialFilingFeeQuoteCents: mmpStatus.initialFilingFeeQuoteCents,
      annualFeeQuoteCents: mmpStatus.annualFeeQuoteCents,
      annualFeeDueCents: mmpStatus.annualFeeDueCents,
      annualUpdateStatus: mmpStatus.annualUpdateStatus,
      annualFeeCentsPerAu: MMP_CALIBRATED_FRAMEWORK.annualFeeCentsPerAu,
      annualFeeMinCents: MMP_CALIBRATED_FRAMEWORK.annualFeeMinCents,
      annualFeeCapCents: MMP_CALIBRATED_FRAMEWORK.annualFeeCapCents,
      constructionPermitAuThreshold:
        MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold,
      constructionPermitRequired:
        mmpStatus.constructionPermitReviewRequired === true,
      constructionPermitFeeQuoteCents:
        mmpStatus.constructionPermitFeeQuoteCents,
      effectiveAnimalUnits: mmpStatus.effectiveAnimalUnits,
      initialFeePaid: plan?.initialFeePaid === true,
      anniversaryMonth: plan?.anniversaryMonth ?? null,
      annualUpdateDeadlineDay: plan?.anniversaryDayOfCropYear ?? null,
      ...(plan?.lastAnnualFeePaidYearIndex === undefined
        ? {}
        : { lastAnnualFeePaidYearIndex: plan.lastAnnualFeePaidYearIndex }),
      ...(latest === undefined
        ? {}
        : {
            lastFiling: {
              id: latest.id,
              kind: latest.kind,
              yearIndices: latest.coveredCropYearIndices
                .slice(0, MAX_DESK_ARRAY)
                .map((year) => year),
              animalUnitCapacity: latest.animalUnitCapacity,
              feeCents: latest.feeCents,
              retainedThroughYearIndex: latest.recordsRetainedThroughYearIndex,
              filedYearIndex: latest.filedAt.yearIndex,
              filedDay: latest.filedAt.day,
            },
          }),
      ...(enablingTool === undefined ? {} : { enablingTool }),
    },
    unpublished: [
      {
        field: 'Penalty history',
        reason:
          'Waste penalties are posted to the ledger and notices; the desk does not reconstruct them.',
      },
    ],
  };
}

const PROCESSING_LINE_KEYS = [
  'id',
  'kind',
  'label',
  'capacityKgPerDay',
  'usedTodayKg',
  'remainingKg',
  'yieldRatio',
  'shelfLifeDays',
  'salePriceCentsPerKg',
  'inputProductId',
  'capitalCents',
  'labourMinutesPerKg',
  'energyCentsPerKg',
  'labourCentsPerMinute',
] as const;
const PROCESSING_BATCH_KEYS = [
  'id',
  'lineId',
  'outputLotId',
  'kind',
  'producedYearIndex',
  'producedDay',
  'shelfLifeDays',
  'spoiled',
  'sourceLotId',
  'sourceGrade',
  'sourceValueCents',
  'processedKg',
  'inputKg',
  'outputKg',
  'trimLossKg',
  'ageDays',
  'daysToExpiry',
  'outputQuantity',
  'outputUnit',
  'outputValueCents',
  'outputProductId',
  'outputGrade',
] as const;
const FINISHED_GOOD_KEYS = [
  'lotId',
  'productId',
  'quantity',
  'unit',
  'valueCents',
  'grade',
  'sourceLotId',
  'registerPriceCentsPerKg',
  'estimatedRevenueCents',
  'spoiled',
  'salvageValueCents',
] as const;
const LINE_PROFILE_KEYS = [
  'kind',
  'label',
  'capitalCents',
  'capacityKgPerDay',
  'yieldRatio',
  'shelfLifeDays',
  'salePriceCentsPerKg',
  'inputProductId',
  'labourMinutesPerKg',
  'energyCentsPerKg',
  'labourCentsPerMinute',
] as const;

/** Value-added slice: lines with remaining capacity, dated batches, finished goods. */
function valueAddedDeskView(raw: unknown): ValueAddedDeskView | undefined {
  const valueAdded = asRecord(raw);
  if (Object.keys(valueAdded).length === 0) return undefined;
  const withAliases = (
    entry: unknown,
    keys: readonly string[],
  ): Record<string, unknown> => {
    const source = asRecord(entry);
    return {
      ...pick(source, keys),
      inputAliases: stringList(source['inputAliases']),
    };
  };
  return {
    hasLines: valueAdded['hasLines'] === true,
    lineCount: numberOr(valueAdded['lineCount'], 0),
    maxLines: numberOr(valueAdded['maxLines'], 0),
    batchCount: numberOr(valueAdded['batchCount'], 0),
    batchesInFlight: numberOr(valueAdded['batchesInFlight'], 0),
    spoiledBatches: numberOr(valueAdded['spoiledBatches'], 0),
    lines: asArray(valueAdded['lines'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => withAliases(entry, PROCESSING_LINE_KEYS))
      .filter(
        (entry) => typeof entry.id === 'string',
      ) as unknown as ProcessingLineView[],
    batches: list<ProcessingBatchView>(
      valueAdded['batches'],
      PROCESSING_BATCH_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
    finishedLots: list<FinishedGoodView>(
      valueAdded['finishedLots'],
      FINISHED_GOOD_KEYS,
      (entry) => typeof entry.lotId === 'string',
    ),
    lineCatalog: asArray(valueAdded['lineCatalog'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => withAliases(entry, LINE_PROFILE_KEYS))
      .filter(
        (entry) => typeof entry.kind === 'string',
      ) as unknown as ProcessingLineProfileView[],
  };
}

const POSTHARVEST_LINE_KEYS = [
  'id',
  'kind',
  'capacityKgPerDay',
  'remainingKg',
] as const;
const GRADED_LOT_KEYS = [
  'lotId',
  'grade',
  'preProcessingGrade',
  'ageDays',
  'shelfLifeDays',
  'quantity',
  'unit',
  'valueCents',
  'spoiled',
  'enablingTool',
] as const;

/** Packhouse slice: lines with remaining capacity and dated graded lots. */
function postharvestDeskView(raw: unknown): PostharvestDeskView | undefined {
  const postharvest = asRecord(raw);
  if (Object.keys(postharvest).length === 0) return undefined;
  const gradeCountsRaw = asRecord(postharvest['flowerGradeCounts']);
  const flowerGradeCounts = Object.fromEntries(
    Object.entries(gradeCountsRaw)
      .filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === 'number' && Number.isFinite(entry[1]),
      )
      .slice(0, MAX_DESK_KEYS),
  );
  const flowerUngradedBunches = asNumber(postharvest['flowerUngradedBunches']);
  const flowerNextEnablingTool = str(postharvest['flowerNextEnablingTool']);
  return {
    lineCount: numberOr(postharvest['lineCount'], 0),
    maxLines: numberOr(postharvest['maxLines'], 0),
    processedKgToday: numberOr(postharvest['processedKgToday'], 0),
    lines: list<PostharvestLineView>(
      postharvest['lines'],
      POSTHARVEST_LINE_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
    gradedLots: list<GradedLotView>(
      postharvest['gradedLots'],
      GRADED_LOT_KEYS,
      (entry) => typeof entry.lotId === 'string',
    ),
    ...(Object.keys(flowerGradeCounts).length === 0
      ? {}
      : { flowerGradeCounts }),
    ...(flowerUngradedBunches === undefined ? {} : { flowerUngradedBunches }),
    ...(flowerNextEnablingTool === undefined ? {} : { flowerNextEnablingTool }),
  };
}

const CONTRACTOR_BOOKING_KEYS = [
  'id',
  'kind',
  'dueDay',
  'dueYearIndex',
  'amountCents',
  'service',
  'fieldId',
  'weekIndex',
  'crewDays',
  'lockedCostCents',
  'ratePerAcre',
  'quotedRatePerAcre',
  'status',
  'remainingCapacityPct',
  'cancellationPenaltyCents',
  'enablingApplied',
  'standStage',
  'enablingTool',
  'nextEnablingTool',
  'recordedOnly',
  'standingOnSettle',
  'standingOnCancel',
] as const;

function contractorServiceQuote(
  raw: unknown,
): ContractorServiceQuoteView | undefined {
  const quote = asRecord(raw);
  if (Object.keys(quote).length === 0) return undefined;
  const firstWeek = numberOr(quote['firstWeek'], 0);
  const weeks: ContractorWeekQuoteView[] = asArray(quote['weeks'])
    .slice(0, MAX_DESK_ARRAY)
    .map((entry, index) => {
      const week = asRecord(entry);
      // The numeric members stay for wire compatibility, but a value the
      // engine did not publish is named instead of silently reading as zero.
      const notPublished = [
        ...(typeof week['remainingCapacityPct'] === 'number'
          ? []
          : ['remainingCapacityPct']),
        ...(typeof week['quotedRateCents'] === 'number'
          ? []
          : ['quotedRateCents']),
      ];
      return {
        weekIndex: numberOr(week['weekIndex'], firstWeek + index),
        ...(typeof week['remainingCapacityPct'] === 'number'
          ? { remainingCapacityPct: week['remainingCapacityPct'] }
          : {}),
        ...(typeof week['quotedRateCents'] === 'number'
          ? { quotedRateCents: week['quotedRateCents'] }
          : {}),
        ...(notPublished.length === 0 ? {} : { notPublished }),
        ...(typeof week['poolCrewDays'] === 'number'
          ? { poolCrewDays: week['poolCrewDays'] }
          : {}),
        ...(typeof week['bookedCrewDays'] === 'number'
          ? { bookedCrewDays: week['bookedCrewDays'] }
          : {}),
        ...(typeof week['availableCrewDays'] === 'number'
          ? { availableCrewDays: week['availableCrewDays'] }
          : {}),
        ...(typeof week['baseRateCents'] === 'number'
          ? { baseRateCents: week['baseRateCents'] }
          : {}),
      };
    });
  const nextWeek = quote['nextWeekWithCapacity'];
  const nextAvailable = quote['nextAvailableWeek'];
  return {
    firstWeek,
    weeks,
    ...(typeof quote['peakWeek'] === 'number'
      ? { peakWeek: quote['peakWeek'] }
      : {}),
    nextAction: str(quote['nextAction']) ?? 'get_contractor_market',
    ...(typeof quote['quotedOnDay'] === 'number'
      ? { quotedOnDay: quote['quotedOnDay'] }
      : {}),
    ...(typeof nextWeek === 'number' || nextWeek === null
      ? { nextWeekWithCapacity: nextWeek as number | null }
      : {}),
    ...(typeof nextAvailable === 'number' || nextAvailable === null
      ? { nextAvailableWeek: nextAvailable as number | null }
      : {}),
  };
}

function contractorView(raw: unknown): ContractorDeskView | undefined {
  const contractor = asRecord(raw);
  if (Object.keys(contractor).length === 0) return undefined;
  const quotes = asRecord(contractor['quotes']);
  const spraying = contractorServiceQuote(quotes['spraying']);
  const combine = contractorServiceQuote(quotes['combineHarvest']);
  const till = contractorServiceQuote(quotes['till']);
  const drill = contractorServiceQuote(quotes['drill']);
  const plant = contractorServiceQuote(quotes['plant']);
  const hauling = contractorServiceQuote(quotes['hauling']);
  const tiling = contractorServiceQuote(quotes['tiling']);
  const baling = contractorServiceQuote(quotes['baling']);
  const trucking = contractorServiceQuote(quotes['trucking']);
  const score = contractor['contractorScore'];
  const band = contractor['contractorBand'];
  const allocationFactor = contractor['contractorAllocationFactor'];
  const bookingsCapacity = contractor['bookingsRemainingCapacityPct'];
  return {
    bookings: list<ContractorBookingView>(
      contractor['bookings'],
      CONTRACTOR_BOOKING_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
    ...(spraying === undefined &&
    combine === undefined &&
    till === undefined &&
    drill === undefined &&
    plant === undefined &&
    hauling === undefined &&
    tiling === undefined &&
    baling === undefined &&
    trucking === undefined
      ? {}
      : {
          quotes: {
            ...(spraying === undefined ? {} : { spraying }),
            ...(combine === undefined ? {} : { combineHarvest: combine }),
            ...(till === undefined ? {} : { till }),
            ...(drill === undefined ? {} : { drill }),
            ...(plant === undefined ? {} : { plant }),
            ...(hauling === undefined ? {} : { hauling }),
            ...(tiling === undefined ? {} : { tiling }),
            ...(baling === undefined ? {} : { baling }),
            ...(trucking === undefined ? {} : { trucking }),
          },
        }),
    ...(typeof score === 'number' ? { contractorScore: score } : {}),
    ...(typeof band === 'string' ? { contractorBand: band } : {}),
    ...(typeof allocationFactor === 'number'
      ? { contractorAllocationFactor: allocationFactor }
      : {}),
    ...(typeof bookingsCapacity === 'number'
      ? { bookingsRemainingCapacityPct: bookingsCapacity }
      : {}),
    npcContractorCapacityPct: numberOr(
      contractor['npcContractorCapacityPct'],
      0,
    ),
  };
}

function pledgedLotView(
  raw: unknown,
  inventoryById: ReadonlyMap<
    string,
    {
      readonly productId: string;
      readonly quantity: number;
      readonly unit: string;
    }
  >,
): PledgedLotView | undefined {
  const lot = asRecord(raw);
  const lotId = str(lot['lotId']);
  if (lotId === undefined) return undefined;
  const stored = inventoryById.get(lotId);
  return {
    lotId,
    valueCents: numberOr(lot['valueCents'], 0),
    warehouseReceipt: lot['warehouseReceipt'] === true,
    payoffReady: lot['payoffReady'] === true,
    lienReleased: lot['lienReleased'] === true,
    ...(stored === undefined
      ? {}
      : {
          productId: stored.productId,
          quantity: stored.quantity,
          unit: stored.unit,
        }),
  };
}

/**
 * Lender slice: pledged lots, borrowing base, covenant review day and the
 * tools that release or pay off a lien. Missing lists project empty, never
 * a guessed id.
 */
function lenderDeskView(
  raw: unknown,
  state: ToolSession['run']['state'],
): LenderDeskView | undefined {
  const lender = asRecord(raw);
  if (Object.keys(lender).length === 0) return undefined;
  const ids = (value: unknown): string[] =>
    asArray(value)
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => (typeof entry === 'string' ? [entry] : []));
  const enablingTool = str(lender['enablingTool']);
  const payoffEnablingTool = str(lender['payoffEnablingTool']);
  const inventoryById = new Map(
    state.inventory.map(
      (lot) =>
        [
          lot.id,
          {
            productId: lot.productId,
            quantity: lot.quantity,
            unit: lot.unit,
          },
        ] as const,
    ),
  );
  const applications = state.programsState?.applications ?? [];
  const breachMarkers = openCovenantBreaches(
    applications,
    state.clock.yearIndex,
  );
  const openBreaches = breachMarkers.length;
  const filedDocuments = lenderFiledDocuments(
    applications,
    state.clock.yearIndex,
  );
  const packageStatus = lenderPackageStatus(filedDocuments);
  const packageComplete = packageStatus.complete;
  const rating = creditRatingFromApplications(applications);
  let navCents = 0;
  try {
    navCents = Math.max(
      0,
      withNpcCapacityAdjustmentForState(computeNav(state), state).total,
    );
  } catch {
    navCents = state.finance.cashCents;
  }
  // Every published covenant is evaluated by the engine, so the desk can show
  // observed against threshold instead of a bare status badge.
  const covenants: LenderCovenantView[] = covenantResults(
    covenantInputsFromState(state, navCents),
  ).map((result) => {
    const ceiling =
      result.covenant === 'max_debt_to_nav' ||
      result.covenant === 'capex_cap' ||
      result.covenant === 'no_new_debt';
    const rawHeadroom = ceiling
      ? result.threshold - result.observed
      : result.observed - result.threshold;
    const headroom = Number.isFinite(rawHeadroom) ? rawHeadroom : undefined;
    const status: 'breach' | 'watch' | 'ok' = result.breached
      ? 'breach'
      : headroom !== undefined &&
          Number.isFinite(result.threshold) &&
          result.threshold !== 0 &&
          headroom < Math.abs(result.threshold) * 0.1
        ? 'watch'
        : 'ok';
    return {
      covenant: result.covenant,
      breached: result.breached,
      observed: result.observed,
      threshold: result.threshold,
      ...(headroom === undefined ? {} : { headroom }),
      status,
    };
  });
  const yearPrefix = `${COVENANT_BREACH_PREFIX}${state.clock.yearIndex}:`;
  const breachNames = breachMarkers.map((marker) =>
    marker.startsWith(yearPrefix) ? marker.slice(yearPrefix.length) : marker,
  );
  const defaultedLoanId = state.finance.defaultedLoanId ?? undefined;
  const lineFrozen = applications.includes(
    `line_frozen:${state.clock.yearIndex}`,
  );
  const curePrefix = `${LENDER_CURE_BY_PREFIX}${state.clock.yearIndex}:`;
  const recordedCureByDay = applications
    .filter((entry) => entry.startsWith(curePrefix))
    .reduce((latest, entry) => {
      const marked = Number(entry.slice(curePrefix.length));
      return Number.isSafeInteger(marked) ? Math.max(latest, marked) : latest;
    }, 0);
  const remedy = covenantRemedy(openBreaches);
  const cureByDay =
    recordedCureByDay > 0
      ? recordedCureByDay
      : remedy.breached
        ? remedy.cureByDay
        : undefined;
  const enforcementActive = lender['enforcementActive'] === true;
  const openBreachCovenantsRaw = stringList(lender['openBreachCovenants']);
  const openBreachCovenants =
    openBreachCovenantsRaw.length === 0 ? breachNames : openBreachCovenantsRaw;
  const operatingLineDaysRemaining = asNumber(
    lender['operatingLineDaysRemaining'],
  );
  const operatingLineHeadroomCents = asNumber(
    lender['operatingLineHeadroomCents'],
  );
  const enforcementReasons = [
    ...breachNames.map((name) => `Covenant breach: ${name}`),
    ...(defaultedLoanId === undefined
      ? []
      : [`Term loan in default: ${defaultedLoanId}`]),
    ...(lineFrozen ? ['Operating line did not roll and is frozen'] : []),
  ];
  // Cure/exit verbs the player can actually invoke this turn: pay the debt
  // down, substitute collateral, repay the defaulted term loan or file the
  // missing review documents.
  const cureTools = [
    ...(enforcementActive ? ['repay_operating_line'] : []),
    ...(defaultedLoanId === undefined ? [] : ['repay_term_loan']),
    ...(openBreaches === 0 ? [] : ['pledge_collateral']),
    ...(packageComplete ? [] : ['file_lender_package']),
  ];
  const enforcement: LenderEnforcementView = {
    active: enforcementActive,
    reasons: enforcementReasons,
    ...(cureByDay === undefined ? {} : { cureByDay }),
    ...(remedy.breached
      ? {
          waiverFeeCents: remedy.waiverFeeCents,
          rateStepUpPts: remedy.rateStepUpPts,
        }
      : {}),
    ...(defaultedLoanId === undefined ? {} : { defaultedLoanId }),
    ...(lineFrozen ? { lineFrozen: true } : {}),
    ...(cureTools.length === 0 ? {} : { cureTools }),
  };
  return {
    pledgedCollateralIds: ids(lender['pledgedCollateralIds']),
    payoffReadyIds: ids(lender['payoffReadyIds']),
    releasedLienIds: ids(lender['releasedLienIds']),
    pledgedLots: asArray(lender['pledgedLots'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const view = pledgedLotView(entry, inventoryById);
        return view === undefined ? [] : [view];
      }),
    receiptedGrainCents: numberOr(lender['receiptedGrainCents'], 0),
    advanceCents: numberOr(lender['advanceCents'], 0),
    advancePct: COLLATERAL_ADVANCE_PCT,
    enforcementActive,
    nextCovenantCheckDay: numberOr(lender['nextCovenantCheckDay'], 0),
    covenants,
    enforcement,
    ...(packageStatus.missing.length === 0
      ? {}
      : { missingPackageDocuments: packageStatus.missing }),
    reviewWindow: {
      open: lenderReviewWindowOpen(state.clock.day),
      openDay: REVIEW_WINDOW_OPEN_DAY,
      closeDay: REVIEW_WINDOW_CLOSE_DAY,
      operatingLineDueDay: OPERATING_LINE_DUE_DAY,
    },
    cureWindowDays: CURE_WINDOW_DAYS,
    standingBand: lenderStandingBand({
      openBreaches,
      packageComplete,
      rating,
    }),
    rating,
    openBreaches,
    ...(openBreachCovenants.length === 0 ? {} : { openBreachCovenants }),
    ...(operatingLineDaysRemaining === undefined
      ? {}
      : { operatingLineDaysRemaining }),
    ...(operatingLineHeadroomCents === undefined
      ? {}
      : { operatingLineHeadroomCents }),
    packageComplete,
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(payoffEnablingTool === undefined ? {} : { payoffEnablingTool }),
  };
}

/**
 * Tax slice: the engine's year-to-date income, tax due, prepaid and balance.
 * Absent figures stay absent (the desk prints "not published"); an empty block
 * stays absent rather than showing a zero return.
 */
function taxDeskView(raw: unknown): TaxDeskView | undefined {
  const tax = asRecord(raw);
  if (Object.keys(tax).length === 0) return undefined;
  const incomeCents = asNumber(tax['incomeCents']);
  const taxDueCents = asNumber(tax['taxDueCents']);
  const prepaidCents = asNumber(tax['prepaidCents']);
  const balanceDueCents = asNumber(tax['balanceDueCents']);
  // Prefer the engine's published refund; fall back to the same formula for
  // older payloads that predate the field.
  const publishedRefundCents = asNumber(tax['refundCents']);
  const refundCents =
    publishedRefundCents !== undefined
      ? publishedRefundCents
      : taxDueCents === undefined || prepaidCents === undefined
        ? undefined
        : Math.max(0, prepaidCents - taxDueCents);
  const electionRaw = asRecord(tax['election']);
  const election =
    Object.keys(electionRaw).length === 0
      ? undefined
      : {
          eligibleSpendCents: numberOr(electionRaw['eligibleSpendCents'], 0),
          expensingLimitCents: numberOr(electionRaw['expensingLimitCents'], 0),
          expensingDeductionCents: numberOr(
            electionRaw['expensingDeductionCents'],
            0,
          ),
          assetClass: str(electionRaw['assetClass']) ?? 'machinery',
          usefulLifeYears: numberOr(electionRaw['usefulLifeYears'], 0),
          bonusDepreciationPct: numberOr(
            electionRaw['bonusDepreciationPct'],
            0,
          ),
          depreciationCents: numberOr(electionRaw['depreciationCents'], 0),
          prepaidInputCapCents: numberOr(
            electionRaw['prepaidInputCapCents'],
            0,
          ),
          agAssessmentCentsPerAcre: numberOr(
            electionRaw['agAssessmentCentsPerAcre'],
            0,
          ),
          qualifiedFarmer: electionRaw['qualifiedFarmer'] === true,
        };
  const propertyTaxRaw = asRecord(tax['propertyTax']);
  const propertyTax =
    Object.keys(propertyTaxRaw).length === 0
      ? undefined
      : {
          ownedAcres: numberOr(propertyTaxRaw['ownedAcres'], 0),
          parcelIds: stringList(propertyTaxRaw['parcelIds']),
          assessmentCentsPerAcre: numberOr(
            propertyTaxRaw['assessmentCentsPerAcre'],
            0,
          ),
          accruedCents: numberOr(propertyTaxRaw['accruedCents'], 0),
          installmentsPaid: numberOr(propertyTaxRaw['installmentsPaid'], 0),
          installmentCount: numberOr(propertyTaxRaw['installmentCount'], 0),
          firstInstallmentCents: numberOr(
            propertyTaxRaw['firstInstallmentCents'],
            0,
          ),
          secondInstallmentCents: numberOr(
            propertyTaxRaw['secondInstallmentCents'],
            0,
          ),
          paidCents: numberOr(propertyTaxRaw['paidCents'], 0),
          unpaidCents: numberOr(propertyTaxRaw['unpaidCents'], 0),
          status: str(propertyTaxRaw['status']) ?? 'none',
        };
  return {
    ...(incomeCents === undefined ? {} : { incomeCents }),
    ...(taxDueCents === undefined ? {} : { taxDueCents }),
    ...(prepaidCents === undefined ? {} : { prepaidCents }),
    ...(balanceDueCents === undefined ? {} : { balanceDueCents }),
    ...(refundCents === undefined ? {} : { refundCents }),
    filedThisYear: tax['filedThisYear'] === true,
    extensionThisYear: tax['extensionThisYear'] === true,
    ...(election === undefined ? {} : { election }),
    ...(propertyTax === undefined ? {} : { propertyTax }),
  };
}

/**
 * Insurance slice: every persisted policy with the terms the guarantee is
 * built from. The guarantee is the engine formula, never a desk estimate.
 */
function insuranceDeskView(
  raw: unknown,
  state: ToolSession['run']['state'],
): InsuranceDeskView | undefined {
  const insurance = asRecord(raw);
  const preventedPlantingClaims = asArray(insurance['preventedPlantingClaims'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const claimKey = str(row['claimKey']);
      const policyId = str(row['policyId']);
      if (claimKey === undefined || policyId === undefined) return [];
      return [
        {
          claimKey,
          policyId,
          eventId: str(row['eventId']) ?? '',
          yearIndex: numberOr(row['yearIndex'], 0),
          ...(typeof row['claimedAcres'] === 'number'
            ? { claimedAcres: row['claimedAcres'] }
            : {}),
          paid: row['paid'] === true,
        },
      ];
    });
  const policies = state.extendedSystems?.insurance?.policies ?? [];
  if (policies.length === 0 && preventedPlantingClaims.length === 0) {
    return undefined;
  }
  const rows: InsurancePolicyView[] = policies
    .slice(0, MAX_DESK_ARRAY)
    .map((policy) => {
      const guaranteeCentsPerAcre = insuranceGuaranteeCentsPerAcre(policy);
      const plantedAcres =
        policy.cropId === undefined
          ? undefined
          : fsaPlantedAcresForCrop(state, policy.cropId, state.clock.yearIndex)
              .acres;
      return {
        policyId: policy.policyId,
        ...(policy.cropId === undefined ? {} : { cropId: policy.cropId }),
        ...(plantedAcres === undefined ? {} : { plantedAcres }),
        status: policy.status ?? 'active',
        covering: cropPolicyCoversDay(
          policy,
          state.clock.yearIndex,
          state.clock.day,
        ),
        coverageLevel: policy.coverageLevel,
        unitStructure: policy.unitStructure,
        fields: [...policy.fields],
        insuredAcres: policy.insuredAcres,
        aph: policy.aph,
        projectedPriceCents: policy.projectedPriceCents,
        guaranteeCentsPerAcre,
        guaranteeCents: Math.round(guaranteeCentsPerAcre * policy.insuredAcres),
        premiumCents: policy.premiumCents,
        subsidyPct: policy.subsidyPct,
        salesClosingDay: policy.salesClosingDay,
        acreageReportDay: policy.acreageReportDay,
        premiumDueDay: policy.premiumDueDay,
        ...(policy.coverageYearIndex === undefined
          ? {}
          : { coverageYearIndex: policy.coverageYearIndex }),
        ...(policy.coverageStartDay === undefined
          ? {}
          : { coverageStartDay: policy.coverageStartDay }),
        ...(policy.settledYear === undefined
          ? {}
          : { settledYear: policy.settledYear }),
        ...(policy.settledCents === undefined
          ? {}
          : { settledCents: policy.settledCents }),
        ...(policy.claimReportedDay === undefined
          ? {}
          : { claimReportedDay: policy.claimReportedDay }),
        ...(policy.claimLossDay === undefined
          ? {}
          : { claimLossDay: policy.claimLossDay }),
        ...(policy.claimReportedDay === undefined ||
        policy.claimLossDay === undefined
          ? {}
          : {
              claimNoticeHoursLeft: Math.max(
                0,
                (CROP_CLAIM_NOTICE_DAYS -
                  (policy.claimReportedDay - policy.claimLossDay)) *
                  24,
              ),
            }),
        ...(policy.claimYearIndex === undefined
          ? {}
          : { claimYearIndex: policy.claimYearIndex }),
        ...(policy.claimNoticeMet === undefined
          ? {}
          : { claimNoticeMet: policy.claimNoticeMet }),
        ...(policy.claimTimelinessReason === undefined
          ? {}
          : { claimTimelinessReason: policy.claimTimelinessReason }),
        ...(policy.claimDocumentsComplete === undefined
          ? {}
          : { claimDocumentsComplete: policy.claimDocumentsComplete }),
        ...(policy.adjusterHoldUntilDay === undefined
          ? {}
          : { adjusterHoldUntilDay: policy.adjusterHoldUntilDay }),
        ...(policy.aphHistoryYears === undefined
          ? {}
          : {
              aphHistoryYears: policy.aphHistoryYears,
              aphHistoryMinimumYears: APH_MINIMUM_YEARS,
              aphHistoryMaximumYears: APH_MAXIMUM_YEARS,
            }),
        ...(policy.dec10CutoffDay === undefined
          ? {}
          : { dec10CutoffDay: policy.dec10CutoffDay }),
        ...(policy.finalPlantingDay === undefined
          ? {}
          : { finalPlantingDay: policy.finalPlantingDay }),
        ...(policy.harvestPriceCentsPerBu === undefined
          ? {}
          : { harvestPriceCentsPerBu: policy.harvestPriceCentsPerBu }),
        ...(policy.premiumBilledYearIndex === undefined
          ? {}
          : { premiumBilledYearIndex: policy.premiumBilledYearIndex }),
      };
    });
  return {
    policies: rows,
    totalGuaranteeCents: rows.reduce(
      (total, row) => total + row.guaranteeCents,
      0,
    ),
    totalPremiumCents: rows.reduce((total, row) => total + row.premiumCents, 0),
    coveringPolicies: rows.filter((row) => row.covering).length,
    appealPolicy: {
      windowDays: INSURANCE_APPEAL_POLICY.windowDays,
      windowStarts: INSURANCE_APPEAL_POLICY.windowStarts,
      restores: [...INSURANCE_APPEAL_POLICY.restores],
      doesNotRestore: [...INSURANCE_APPEAL_POLICY.doesNotRestore],
      requires: [...INSURANCE_APPEAL_POLICY.requires],
      paysAs: INSURANCE_APPEAL_POLICY.paysAs,
    },
    preventedPlantingEvents: [...PREVENTED_PLANTING_EVENT_IDS],
    ...(preventedPlantingClaims.length === 0
      ? {}
      : { preventedPlantingClaims }),
    preventedPlantingFactors: Object.entries(RMA_CROP_PROFILES).map(
      ([cropId, profile]) => ({
        cropId,
        factor: profile.preventedPlantingFactor,
      }),
    ),
    premiumTable: Object.entries(RMA_CROP_PROFILES).flatMap(
      ([cropId, profile]) =>
        Object.entries(profile.producerPremiumCentsPerAcre).map(
          ([level, cents]) => ({
            cropId,
            coverageLevel: Number(level),
            premiumCentsPerAcre: cents,
          }),
        ),
    ),
    adjusterHoldDays: CROP_ADJUSTER_HOLD_DAYS,
    claimNoticeDays: CROP_CLAIM_NOTICE_DAYS,
    claimNoticeHours: CROP_CLAIM_NOTICE_DAYS * 24,
  };
}

/**
 * FSA base acres, APH and filed-vs-planted evidence per crop, derived from the
 * same `fsaPaymentReadout` the read tool and settlement use.
 */
function fsaDeskView(
  state: ToolSession['run']['state'],
): FsaDeskView | undefined {
  const appliedCrops = (state.programsState?.applications ?? [])
    .filter((entry) => entry.startsWith('arc_plc:'))
    .map((entry) => entry.split(':')[2])
    .filter(
      (crop): crop is string => typeof crop === 'string' && crop.length > 0,
    );
  const crops = Array.from(
    new Set([
      ...Object.keys(state.programs.baseAcres),
      ...Object.keys(state.programs.aph),
      ...appliedCrops,
    ]),
  ).sort();
  if (crops.length === 0) return undefined;
  let signupWindowOpen = false;
  const rows: FsaCropView[] = crops
    .slice(0, MAX_DESK_ARRAY)
    .map((crop, index) => {
      const readout = fsaPaymentReadout(state, { crop });
      if (index === 0) signupWindowOpen = readout.signupWindowOpen;
      return {
        crop,
        election: readout.election,
        enrolled: readout.enrolled,
        eligible: readout.eligible,
        documentsComplete: readout.documentsComplete,
        baseAcres: readout.baseAcres,
        aphYield: readout.paymentYieldBuPerAcre,
        plantedAcres: readout.plantedAcres,
        plantedSource: readout.plantedSource,
        filedAcres: readout.filedAcres,
        paymentCents: readout.paymentCents,
      };
    });
  return {
    crops: rows,
    signupWindowOpen,
    enablingTool: 'get_programs',
  };
}

/**
 * Year-boundary carry-over slice with the pre-truncation order count. `bounded`
 * caps the order array at MAX_DESK_ARRAY; the totals here keep the visible
 * slice honest about how many paused/overdue orders the engine reported.
 */
function carryoverDeskView(raw: unknown): CarryoverView | undefined {
  const carryover = asRecord(raw);
  if (Object.keys(carryover).length === 0) return undefined;
  const orders = asArray(carryover['orders']);
  const boundedRecord = bounded(carryover) as Record<string, unknown>;
  const boundedOrders = Array.isArray(boundedRecord['orders'])
    ? (boundedRecord['orders'] as CarryoverOrderView[])
    : [];
  return {
    ...boundedRecord,
    yearIndex: numberOr(carryover['yearIndex'], 0),
    day: numberOr(carryover['day'], 0),
    orders: boundedOrders,
    totalOrders: orders.length,
    shownOrders: Math.min(orders.length, MAX_DESK_ARRAY),
    truncated: orders.length > MAX_DESK_ARRAY,
  } as CarryoverView;
}

/**
 * Finance slice: the engine balances plus subscription and advice-visit
 * spending itemised from persisted ledger postings. The postings are the only
 * source; a memo the ledger never posted is not a fee.
 */
const INFORMATION_SUBSCRIPTION_MEMO = 'Information subscription: ';
const ADVICE_VISIT_MEMO = 'Advice visit: ';
const PAYABLE_HORIZON_DAYS = 30;

/**
 * Payables-only wall over the engine's obligation window. Rows come straight
 * from the engine's obligation builder, sorted by due day and capped at the
 * tail so the most urgent item is never truncated.
 */
function payableWallView(
  state: ToolSession['run']['state'],
): PayableWallView | undefined {
  const report = upcomingObligationItems(state, PAYABLE_HORIZON_DAYS);
  if (report.items.length === 0) return undefined;
  const absoluteNow = state.clock.yearIndex * 365 + state.clock.day;
  const severityOf = (daysUntil: number): PayableWallItemView['severity'] =>
    daysUntil < 0
      ? 'overdue'
      : daysUntil <= 1
        ? 'high'
        : daysUntil <= 3
          ? 'medium'
          : 'low';
  const sorted: PayableWallItemView[] = report.items
    .map((item) => {
      const daysUntil = item.dueYearIndex * 365 + item.dueDay - absoluteNow;
      return {
        id: item.id,
        kind: item.kind,
        label: item.label,
        dueYearIndex: item.dueYearIndex,
        dueDay: item.dueDay,
        daysUntil,
        amountCents: item.amountCents,
        overdue: item.overdue === true || daysUntil < 0,
        overdueDays: Math.max(0, -daysUntil),
        severity: severityOf(daysUntil),
      };
    })
    .sort(
      (left, right) =>
        left.daysUntil - right.daysUntil || left.id.localeCompare(right.id),
    );
  const items = sorted.slice(0, MAX_DESK_ARRAY);
  const cashCents = asNumber(asRecord(state.finance)['cashCents']);
  const shortfallCents =
    cashCents === undefined
      ? undefined
      : Math.max(0, report.totalCents - cashCents);
  return {
    horizonDays: report.horizonDays,
    asOfYearIndex: report.asOfYearIndex,
    asOfDay: report.asOfDay,
    items,
    totalCents: report.totalCents,
    overdueCents: report.overdueCents,
    ...(cashCents === undefined ? {} : { cashCents }),
    ...(shortfallCents === undefined ? {} : { shortfallCents }),
    ...(sorted.length > items.length
      ? { totalItems: sorted.length, truncated: true }
      : {}),
  };
}

function financeDeskView(
  raw: unknown,
  state: ToolSession['run']['state'],
): FinanceDeskView | undefined {
  const finance = asRecord(raw);
  const groups = new Map<
    string,
    {
      category: 'subscription' | 'visit';
      label: string;
      totalCents: number;
      entries: number;
      lastDay: number;
    }
  >();
  for (const posting of state.ledger.postings) {
    const category = posting.memo.startsWith(INFORMATION_SUBSCRIPTION_MEMO)
      ? ('subscription' as const)
      : posting.memo.startsWith(ADVICE_VISIT_MEMO)
        ? ('visit' as const)
        : undefined;
    if (category === undefined) continue;
    const label = posting.memo
      .slice(
        (category === 'subscription'
          ? INFORMATION_SUBSCRIPTION_MEMO
          : ADVICE_VISIT_MEMO
        ).length,
      )
      .trim();
    const cashOutCents = posting.entries.reduce(
      (total, entry) =>
        entry.accountId === 'cash'
          ? total +
            (entry.direction === 'credit'
              ? entry.amountCents
              : -entry.amountCents)
          : total,
      0,
    );
    const key = `${category}:${label}`;
    const prior = groups.get(key);
    groups.set(key, {
      category,
      label,
      totalCents: (prior?.totalCents ?? 0) + cashOutCents,
      entries: (prior?.entries ?? 0) + 1,
      lastDay: Math.max(prior?.lastDay ?? 0, posting.day),
    });
  }
  const informationFees: InformationFeeView[] = [...groups.values()]
    .sort(
      (left, right) =>
        right.totalCents - left.totalCents ||
        left.label.localeCompare(right.label),
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((group) => ({
      category: group.category,
      label: group.label,
      totalCents: group.totalCents,
      entries: group.entries,
      ...(group.lastDay === 0 ? {} : { lastDay: group.lastDay }),
    }));
  const cashCents = asNumber(finance['cashCents']);
  const debtCents = asNumber(finance['debtCents']);
  const operatingLineCents = asNumber(finance['operatingLineCents']);
  const navCents = asNumber(finance['navCents']);
  const termLoanNextDueRaw = asRecord(finance['termLoanNextDue']);
  const termLoanNextDueLoanId = str(termLoanNextDueRaw['loanId']);
  const termLoanNextDue =
    termLoanNextDueLoanId === undefined
      ? undefined
      : {
          loanId: termLoanNextDueLoanId,
          dueYearIndex: numberOr(termLoanNextDueRaw['dueYearIndex'], 0),
          dueDay: numberOr(termLoanNextDueRaw['dueDay'], 0),
          balanceCents: numberOr(termLoanNextDueRaw['balanceCents'], 0),
        };
  // Read-only credit build: the same engine authorities get_credit_status
  // reads, published with the finance slice so the desk needs no tool round.
  const applications = state.programsState?.applications ?? [];
  const recordedRating = creditRatingFromApplications(applications);
  // The rate table prices A-C only; a D record is quoted at C, exactly as
  // get_credit_status resolves the authoritative rating.
  const rating = recordedRating === 'D' ? 'C' : recordedRating;
  const denialOnRecord = commercialDenialOnRecord(applications);
  const product = denialOnRecord ? 'government_direct' : 'equipment_term';
  const creditBuild: CreditBuildView = {
    primePct: DEFAULT_PRIME_PCT,
    rateBps: creditRateBps(product, rating, DEFAULT_PRIME_PCT),
    rating,
    product,
    denialOnRecord,
    standingScore: getReputationScore(state, LENDER_REPUTATION_KEY),
    standingFactor: lenderStandingTermFactor(state),
    rolloverDay: OPERATING_LINE_DUE_DAY,
  };
  // Holding NAV beside the forced-sale basis: both are engine valuations, and
  // the per-bucket difference is the haircut a liquidation would take.
  const holdingNav = withNpcCapacityAdjustmentForState(
    computeNav(state),
    state,
  );
  const forcedNav = withNpcCapacityAdjustmentForState(
    forcedLiquidationBreakdown(state),
    state,
  );
  const holdingRecord = asRecord(holdingNav);
  const forcedRecord = asRecord(forcedNav);
  const buckets: LiquidationBucketView[] = Object.keys(holdingRecord)
    .filter((bucket) => bucket !== 'total')
    .flatMap((bucket) => {
      const holdingCents = asNumber(holdingRecord[bucket]) ?? 0;
      const forcedCents = asNumber(forcedRecord[bucket]) ?? 0;
      if (holdingCents === 0 && forcedCents === 0) return [];
      return [
        {
          bucket,
          holdingCents,
          forcedCents,
          haircutCents: holdingCents - forcedCents,
        },
      ];
    })
    .sort(
      (left, right) =>
        right.haircutCents - left.haircutCents ||
        left.bucket.localeCompare(right.bucket),
    )
    .slice(0, MAX_DESK_ARRAY);
  const liquidation: LiquidationView = {
    holdingTotalCents: holdingNav.total,
    forcedTotalCents: forcedNav.total,
    haircutCents: holdingNav.total - forcedNav.total,
    buckets,
  };
  const payables = payableWallView(state);
  const ancillary = state.extendedSystems?.ancillary;
  const ancillarySameSeason =
    ancillary !== undefined && ancillary.capYearIndex === state.clock.yearIndex;
  const seasonAncillaryIncomeCents =
    ancillary === undefined
      ? undefined
      : ancillarySameSeason
        ? ancillary.incomeCents
        : 0;
  const ancillaryIncome: AncillaryIncomeView | undefined =
    seasonAncillaryIncomeCents === undefined
      ? undefined
      : {
          seasonIncomeCents: seasonAncillaryIncomeCents,
          seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
          remainingCents: seasonAncillaryRemainingCents(
            seasonAncillaryIncomeCents,
          ),
          sharePct:
            Math.round(
              (seasonAncillaryIncomeCents / SEASON_ANCILLARY_CAP_CENTS) * 1000,
            ) / 10,
          atCap:
            seasonAncillaryRemainingCents(seasonAncillaryIncomeCents) === 0,
        };
  if (
    Object.keys(finance).length === 0 &&
    informationFees.length === 0 &&
    payables === undefined &&
    ancillaryIncome === undefined
  ) {
    return undefined;
  }
  return {
    ...(cashCents === undefined ? {} : { cashCents }),
    ...(debtCents === undefined ? {} : { debtCents }),
    ...(operatingLineCents === undefined ? {} : { operatingLineCents }),
    ...(navCents === undefined ? {} : { navCents }),
    ...(typeof finance['termLoanBalanceCents'] === 'number'
      ? { termLoanBalanceCents: finance['termLoanBalanceCents'] }
      : {}),
    ...(termLoanNextDue === undefined ? {} : { termLoanNextDue }),
    creditBuild,
    liquidation,
    ...(payables === undefined ? {} : { payables }),
    ...(ancillaryIncome === undefined ? {} : { ancillaryIncome }),
    ...(finance['emergencyLoan'] === undefined
      ? {}
      : {
          emergencyLoan: bounded(
            finance['emergencyLoan'],
          ) as EmergencyLoanDeskSlice,
        }),
    ...(informationFees.length === 0 ? {} : { informationFees }),
  };
}

/**
 * Employer slice: the penalty disclosure and labour reserve the engine
 * publishes. A missing reserve keeps its bond at zero and says it is not
 * configured rather than implying a funded reserve.
 */
function labourDeskView(record: UnknownRecord): LabourDeskView | undefined {
  const compliance = asRecord(record['labourComplianceView']);
  const reserve = asRecord(record['labourReserveView']);
  const allowExternalLabor =
    typeof record['allowExternalLabor'] === 'boolean'
      ? record['allowExternalLabor']
      : undefined;
  const crewHired = asNumber(record['crewHired']);
  const crewHint = str(record['crewHint']);
  const foremanAllowlist = stringList(record['foremanAllowlist']);
  const foremanChoreAllowlist = stringList(record['foremanChoreAllowlist']);
  const foremanAllowedOperations = stringList(
    record['foremanAllowedOperations'],
  );
  const foremanBlockedOperations = stringList(
    record['foremanBlockedOperations'],
  );
  if (
    Object.keys(compliance).length === 0 &&
    Object.keys(reserve).length === 0 &&
    allowExternalLabor === undefined &&
    crewHired === undefined &&
    crewHint === undefined &&
    foremanAllowlist.length === 0 &&
    foremanChoreAllowlist.length === 0 &&
    foremanAllowedOperations.length === 0 &&
    foremanBlockedOperations.length === 0
  ) {
    return undefined;
  }
  const lastPenalty = asRecord(compliance['lastPenaltyNight']);
  const lastDraw = asRecord(reserve['lastDraw']);
  const enablingTool = str(compliance['enablingTool']);
  const reserveEnablingTool = str(reserve['enablingTool']);
  return {
    assessedPenaltyCents: numberOr(compliance['assessedPenaltyCents'], 0),
    penaltyNoticeCount: numberOr(compliance['penaltyNoticeCount'], 0),
    ...(typeof lastPenalty['yearIndex'] !== 'number' ||
    typeof lastPenalty['day'] !== 'number'
      ? {}
      : {
          lastPenaltyNight: {
            yearIndex: lastPenalty['yearIndex'],
            day: lastPenalty['day'],
          },
        }),
    unfiledMarkers: asArray(compliance['unfiledMarkers'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => (typeof entry === 'string' ? [entry] : [])),
    ...(() => {
      const forms = asArray(compliance['unfiledForms'])
        .slice(0, MAX_DESK_ARRAY)
        .flatMap((entry) => {
          const row = asRecord(entry);
          const filingId = str(row['filingId']);
          const name = str(row['name']);
          if (filingId === undefined || name === undefined) return [];
          return [
            {
              filingId,
              name,
              yearIndex: numberOr(row['yearIndex'], 0),
              dueDay: numberOr(row['dueDay'], 0),
              daysUntilDue: numberOr(row['daysUntilDue'], 0),
              daysOverdue: numberOr(row['daysOverdue'], 0),
              dailyPenaltyCents: numberOr(row['dailyPenaltyCents'], 0),
              penaltyCapCents: numberOr(row['penaltyCapCents'], 0),
              chargedCents: numberOr(row['chargedCents'], 0),
              enablingTool:
                str(row['enablingTool']) ?? 'file_labour_compliance',
            },
          ];
        });
      return forms.length === 0 ? {} : { unfiledForms: forms };
    })(),
    reserveBondCents: numberOr(reserve['bondCents'], 0),
    onCallHead: numberOr(reserve['onCallHead'], 0),
    reserveConfigured: reserve['configured'] === true,
    ...(typeof lastDraw['yearIndex'] !== 'number' ||
    typeof lastDraw['day'] !== 'number'
      ? {}
      : {
          reserveLastDraw: {
            yearIndex: lastDraw['yearIndex'],
            day: lastDraw['day'],
          },
        }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(reserveEnablingTool === undefined ? {} : { reserveEnablingTool }),
    freshAsOfDay: numberOr(compliance['freshAsOfDay'], 0),
    ...(allowExternalLabor === undefined ? {} : { allowExternalLabor }),
    ...(crewHired === undefined ? {} : { crewHired }),
    ...(crewHint === undefined ? {} : { crewHint }),
    ...(foremanAllowlist.length === 0 ? {} : { foremanAllowlist }),
    ...(foremanChoreAllowlist.length === 0 ? {} : { foremanChoreAllowlist }),
    ...(foremanAllowedOperations.length === 0
      ? {}
      : { foremanAllowedOperations }),
    ...(foremanBlockedOperations.length === 0
      ? {}
      : { foremanBlockedOperations }),
  };
}

/** Newest journal postings carried to the Money tab; older ones stay in the run store. */
const MAX_LEDGER_POSTINGS = 120;

/**
 * Money tab slice: the engine's own trial balance and journal, plus cash on
 * hand beside the ledger cash account so any difference is shown, not hidden.
 * Bankruptcy comes from the engine reason function, never from a caller flag.
 */
function ledgerDeskView(state: ToolSession['run']['state']): LedgerDeskView {
  const ledger = state.ledger;
  const slice = ledger.postings.slice(-MAX_LEDGER_POSTINGS);
  // The slice is the journal tail, so the newest posting ends at the current
  // cash-account balance. Walk backwards to publish each posting's cash delta
  // with the balance before and after it; nothing is estimated.
  let cashRunning = accountBalanceCents(ledger, 'cash');
  const postings: LedgerPostingView[] = [];
  for (let index = slice.length - 1; index >= 0; index -= 1) {
    const posting = slice[index];
    if (posting === undefined) continue;
    const cashDeltaCents = posting.entries.reduce(
      (total, entry) =>
        entry.accountId === 'cash'
          ? total +
            (entry.direction === 'debit'
              ? entry.amountCents
              : -entry.amountCents)
          : total,
      0,
    );
    const cashAfterCents = cashRunning;
    const cashBeforeCents = cashAfterCents - cashDeltaCents;
    cashRunning = cashBeforeCents;
    postings.unshift({
      id: posting.id,
      memo: posting.memo,
      day: posting.day,
      phase: posting.phase,
      tick: posting.tick,
      entries: posting.entries.map((entry) => ({
        accountId: entry.accountId,
        direction: entry.direction,
        amountCents: entry.amountCents,
      })),
      cashDeltaCents,
      cashBeforeCents,
      cashAfterCents,
    });
  }
  return {
    trialBalance: CHART_OF_ACCOUNTS.map((account) => ({
      accountId: account.id,
      type: account.type,
      balanceCents: accountBalanceCents(ledger, account.id),
    })).filter((row) => row.balanceCents !== 0),
    postings,
    postingTotal: ledger.postings.length,
    cashAccountCents: accountBalanceCents(ledger, 'cash'),
    cashOnHandCents: state.finance.cashCents,
    closed: ledger.closed === true,
    ...(ledger.closedAtTick === undefined
      ? {}
      : { closedAtTick: ledger.closedAtTick }),
    asOfDay: state.clock.day,
    asOfTick: state.clock.ticks,
    bankruptcyReason: bankruptcyReason(state),
  };
}

/**
 * Pasture slice: the engine's graze readout (rest, parasite and residual
 * bands, rotation verdict), its stocking pressure rows and grazing reserve,
 * plus the grazing leases persisted on state. Values are forwarded, never
 * recomputed; the one division is the per-acre rent the agreement does not
 * store separately.
 */
function pastureDeskView(
  record: UnknownRecord,
  state: ToolSession['run']['state'],
): PastureDeskView | undefined {
  const derived = asRecord(asRecord(record['infrastructure'])['derived']);
  const graze = asArray(derived['graze']);
  const stockingRaw = asArray(derived['stocking']);
  const reserveRaw = asRecord(derived['grazingReserve']);
  const pastureAcres = numberOr(derived['pastureAcres'], 0);
  const acresPerAum = numberOr(derived['acresPerAum'], 1);
  const paddocks: PasturePaddockView[] = graze
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const paddockId = str(row['paddockId']);
      if (paddockId === undefined) return [];
      const rotation = asRecord(row['rotation']);
      const acres = asNumber(row['acres']);
      const forageKgHa = asNumber(row['forageKgHa']);
      const residualBand = str(row['residualBand']);
      const parasiteBand = str(row['parasiteBand']);
      const parasiteLoadFloor = asNumber(row['parasiteLoadFloor']);
      const herdId = str(row['herdId']);
      return [
        {
          paddockId,
          ...(acres === undefined ? {} : { acres }),
          ...(forageKgHa === undefined ? {} : { forageKgHa }),
          residualCm: asNumber(row['residualCm']) ?? null,
          residualBand: match(residualBand)
            .with('ok', 'low', (matched) => matched)
            .otherwise(() => 'unknown'),
          restDays: numberOr(row['restDays'], 0),
          restDaysRequired: numberOr(row['restDaysRequired'], 0),
          parasiteLoad: numberOr(row['parasiteLoad'], 0),
          ...(parasiteLoadFloor === undefined ? {} : { parasiteLoadFloor }),
          parasiteBand: match(parasiteBand)
            .with('clean', 'low', 'moderate', 'high', (matched) => matched)
            .otherwise(() => 'high'),
          daysToClean: numberOr(row['daysToClean'], 0),
          fenceOk: row['fenceOk'] !== false,
          waterHeated: row['waterHeated'] === true,
          herdId: herdId ?? null,
          rotation: {
            ok: rotation['ok'] === true,
            code: str(rotation['code']) ?? 'PASTURE_REST_REQUIRED',
            restDaysShort: numberOr(rotation['restDaysShort'], 0),
          },
          basis: str(row['basis']) ?? '',
          enablingTool: str(row['enablingTool']) ?? 'manage_pasture',
        },
      ];
    });
  const stocking: PastureStockingView[] = stockingRaw
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      return [
        {
          herdId,
          speciesId: str(row['speciesId']) ?? 'unknown',
          head: numberOr(row['head'], 0),
          animalUnits: numberOr(row['animalUnits'], 0),
          ...(typeof row['groupAnimalUnits'] === 'number'
            ? { groupAnimalUnits: row['groupAnimalUnits'] }
            : {}),
          pastureAcres: numberOr(row['pastureAcres'], pastureAcres),
          densityAuHa: numberOr(row['densityAuHa'], 0),
          sustainableAuHa: numberOr(row['sustainableAuHa'], 0),
          conditionPenalty: numberOr(row['conditionPenalty'], 0),
          mortalityUplift: numberOr(row['mortalityUplift'], 0),
          ...(typeof row['conditionPenaltyCap'] === 'number'
            ? { conditionPenaltyCap: row['conditionPenaltyCap'] }
            : {}),
          ...(typeof row['mortalityUpliftCap'] === 'number'
            ? { mortalityUpliftCap: row['mortalityUpliftCap'] }
            : {}),
          overstocked: row['overstocked'] === true,
          basis: str(row['basis']) ?? '',
          enablingTool: str(row['enablingTool']) ?? 'assign_pasture',
        },
      ];
    });
  const reserve =
    typeof reserveRaw['pastureAcres'] === 'number'
      ? {
          pastureAcres: numberOr(reserveRaw['pastureAcres'], 0),
          estimatedHayKg: numberOr(reserveRaw['estimatedHayKg'], 0),
          silageQualityScore: numberOr(reserveRaw['silageQualityScore'], 0),
          basis: str(reserveRaw['basis']) ?? '',
          ...(typeof reserveRaw['coverDays'] === 'number'
            ? { coverDays: reserveRaw['coverDays'] }
            : {}),
          ...(typeof reserveRaw['dailyForageDemandKg'] === 'number'
            ? { dailyForageDemandKg: reserveRaw['dailyForageDemandKg'] }
            : {}),
        }
      : undefined;
  // Winter stored-forage budget closure: the engine publishes it only once a
  // budget exists, so the card can show the shortfall or stay absent.
  const closureRaw = asRecord(derived['forageBudgetClosure']);
  const forageBudgetClosure =
    typeof closureRaw['targetHeadDays'] === 'number'
      ? {
          coverShortfallHeadDays: numberOr(
            closureRaw['coverShortfallHeadDays'],
            0,
          ),
          targetHeadDays: numberOr(closureRaw['targetHeadDays'], 0),
          coverHeadDays: numberOr(closureRaw['coverHeadDays'], 0),
          emergencyFeedKg: numberOr(closureRaw['emergencyFeedKg'], 0),
          emergencyHayKg: numberOr(closureRaw['emergencyHayKg'], 0),
          emergencySilageKg: numberOr(closureRaw['emergencySilageKg'], 0),
          emergencyFeedCostCents: numberOr(
            closureRaw['emergencyFeedCostCents'],
            0,
          ),
          feedPriceCentsPerKg: numberOr(closureRaw['feedPriceCentsPerKg'], 0),
          basis: str(closureRaw['basis']) ?? '',
        }
      : undefined;
  const grazingLeases = (state.leases?.agreements ?? []).filter(
    (agreement) =>
      agreement.structure === 'grazing' ||
      agreement.pastureFieldId !== undefined ||
      agreement.basis !== undefined,
  );
  const leases: PastureLeaseView[] = grazingLeases
    .slice(0, MAX_DESK_ARRAY)
    .map((agreement) => ({
      leaseId: agreement.leaseId,
      acres: agreement.acres,
      annualRentCents: agreement.annualRentCents,
      annualRentCentsPerAcre:
        agreement.acres > 0
          ? Math.round(agreement.annualRentCents / agreement.acres)
          : 0,
      ...(agreement.structure === undefined
        ? {}
        : { structure: agreement.structure }),
      ...(agreement.basis === undefined ? {} : { basis: agreement.basis }),
      ...(agreement.animalUnitMonths === undefined
        ? {}
        : { animalUnitMonths: agreement.animalUnitMonths }),
      ...(agreement.rateCentsPerAum === undefined
        ? {}
        : { rateCentsPerAum: agreement.rateCentsPerAum }),
      ...(agreement.pastureFieldId === undefined
        ? {}
        : { pastureFieldId: agreement.pastureFieldId }),
      ...(agreement.landlordId === undefined
        ? {}
        : { landlordId: agreement.landlordId }),
      ...(agreement.source === undefined ? {} : { source: agreement.source }),
      installments: [...agreement.installments],
      noticeDay: agreement.noticeDay,
      renewalDay: agreement.renewalDay,
      terminated: agreement.terminated,
      ...(agreement.noticeYearIndex === undefined
        ? {}
        : { noticeYearIndex: agreement.noticeYearIndex }),
      ...(agreement.renewalYearIndex === undefined
        ? {}
        : { renewalYearIndex: agreement.renewalYearIndex }),
      ...(agreement.conservationRestriction === undefined
        ? {}
        : {
            conservationCode: agreement.conservationRestriction.code,
            conservationNoticeDay: agreement.conservationRestriction.noticeDay,
            conservationClawbackCents:
              agreement.conservationRestriction.clawbackCents,
          }),
    }));
  // Disaster-aid filings are the only persisted filing evidence on the farm;
  // the pasture board forwards them so a chip can say what is on file.
  const disaster = asRecord(asRecord(record['externalities'])['disaster']);
  const filingEvidence: PastureFilingEvidenceView[] = asArray(
    disaster['events'],
  )
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const event = asRecord(entry);
      const eventId = str(event['eventId']);
      if (eventId === undefined) return [];
      const recovery = asRecord(event['recovery']);
      const acres = asNumber(event['acres']);
      const daysToNoticeDeadline = asNumber(event['daysToNoticeDeadline']);
      const ceilingCents = asNumber(recovery['ceilingCents']);
      const postedCents = asNumber(recovery['postedCents']);
      const remainingCents = asNumber(recovery['remainingCents']);
      const documents = Array.isArray(event['documents'])
        ? stringList(event['documents'])
        : undefined;
      return [
        {
          eventId,
          name: str(event['name']) ?? eventId,
          severity: match(str(event['severity']))
            .with('low', 'medium', 'high', (severity) => severity)
            .otherwise(() => 'medium' as const),
          filed: event['filed'] === true,
          ...(acres === undefined ? {} : { acres }),
          ...(documents === undefined ? {} : { documents }),
          missingDocuments: stringList(event['missingDocuments']),
          claimed: event['claimed'] === true,
          ...(daysToNoticeDeadline === undefined
            ? {}
            : { daysToNoticeDeadline }),
          ...(ceilingCents === undefined
            ? {}
            : { recoveryCeilingCents: ceilingCents }),
          ...(postedCents === undefined
            ? {}
            : { recoveryPostedCents: postedCents }),
          ...(remainingCents === undefined
            ? {}
            : { recoveryRemainingCents: remainingCents }),
        },
      ];
    });
  if (
    paddocks.length === 0 &&
    stocking.length === 0 &&
    leases.length === 0 &&
    filingEvidence.length === 0 &&
    pastureAcres <= 0
  ) {
    return undefined;
  }
  return {
    paddocks,
    stocking,
    ...(reserve === undefined ? {} : { reserve }),
    ...(forageBudgetClosure === undefined ? {} : { forageBudgetClosure }),
    leases,
    ...(filingEvidence.length === 0 ? {} : { filingEvidence }),
    pastureAcres,
    acresPerAum,
    // Same capacity rule the lease AUM clamp applies: whole animal-unit
    // months the acres carry at sustainable stocking, at least one when any
    // grazing acre exists.
    grazingCapacityAum:
      pastureAcres > 0 && acresPerAum > 0
        ? Math.max(1, Math.floor(pastureAcres / acresPerAum))
        : 0,
    ...(graze.length > paddocks.length ? { truncated: true } : {}),
    enablingTool: 'manage_pasture',
  };
}

/** Tools that read the filed whole-farm plan; the observation names none. */
const FARM_PLAN_TOOL = 'get_farm_plan_status';
const FARM_PLAN_VARIANCE_TOOL = 'get_farm_plan_variance';

/**
 * The whole-farm plan filed for the year, forwarded field by field. The plan
 * record stores a map of enterprise acres, so it is flattened to sorted rows
 * the desk can list; nothing is re-budgeted here.
 */
function farmPlanDeskView(
  raw: unknown,
  activeDomainsRaw: unknown,
  state: RunState,
): FarmPlanDeskView | undefined {
  const plan = asRecord(raw);
  const id = str(plan['id']);
  if (id === undefined) return undefined;
  const variance = farmPlanVariance(state, id);
  const activeDomains = asArray(activeDomainsRaw)
    .flatMap((entry) => (typeof entry === 'string' ? [entry] : []))
    .sort();
  const acreageByEnterprise: FarmPlanAcreageView[] = Object.entries(
    asRecord(plan['acreageByEnterprise']),
  )
    .flatMap(([enterpriseId, acres]) =>
      typeof acres === 'number' && Number.isFinite(acres)
        ? [{ enterpriseId, acres }]
        : [],
    )
    .sort((left, right) => left.enterpriseId.localeCompare(right.enterpriseId))
    .slice(0, MAX_DESK_ARRAY);
  const revision = asNumber(plan['revision']);
  const supersedes = str(plan['supersedes']);
  const note = str(plan['note']);
  return {
    id,
    yearIndex: numberOr(plan['yearIndex'], 0),
    filedYearIndex: numberOr(plan['filedYearIndex'], 0),
    filedDay: numberOr(plan['filedDay'], 0),
    plannedRevenueCents: numberOr(plan['plannedRevenueCents'], 0),
    plannedExpenseCents: numberOr(plan['plannedExpenseCents'], 0),
    capitalIntentCents: numberOr(plan['capitalIntentCents'], 0),
    acreageByEnterprise,
    ...(revision === undefined ? {} : { revision }),
    ...(supersedes === undefined ? {} : { supersedes }),
    ...(note === undefined ? {} : { note }),
    enablingTool: FARM_PLAN_TOOL,
    varianceEnablingTool: FARM_PLAN_VARIANCE_TOOL,
    ...(activeDomains.length === 0 ? {} : { activeDomains }),
    ...(variance === null
      ? {}
      : {
          actualRevenueCents: variance.actualRevenueCents,
          actualExpenseCents: variance.actualExpenseCents,
          revenueVarianceCents: variance.revenueVarianceCents,
          expenseVarianceCents: variance.expenseVarianceCents,
          marginVarianceCents: variance.marginVarianceCents,
          upcomingObligationCents: variance.upcomingObligationCents,
          equityCents: variance.equityCents,
        }),
  };
}

/**
 * Negotiation room: the same redacted sessions the contract book carries, in
 * their own slice. The counterparty walk-away price is hidden in engine state
 * and is reported as unpublished instead of being reconstructed.
 */
function negotiationDeskView(
  state: ToolSession['run']['state'],
): NegotiationDeskView | undefined {
  const sessions = negotiationSessionViews(
    state,
    state.negotiation?.sessions ?? [],
  );
  if (sessions.length === 0) return undefined;
  return {
    sessions,
    unpublished: [
      {
        field: 'reservationPriceCents',
        reason:
          'The counterparty walk-away price is hidden by design; only the offer history and the accepted band around the engine mark are published.',
      },
      {
        field: 'declaredConflicts',
        reason:
          'The engine keeps no declared-conflict record for a negotiation; a standing trade block is shown when the counterparty authority publishes one.',
      },
    ],
  };
}

/** One published custom-hire offer with its rate, units and licence gate. */
function customHireView(raw: unknown): CustomHireDeskView | undefined {
  const hire = asRecord(raw);
  const offers: CustomHireOfferView[] = asArray(hire['offers'])
    .flatMap((entry) => {
      const offer = asRecord(entry);
      const offerId = str(offer['offerId']);
      if (offerId === undefined) return [];
      return [
        {
          offerId,
          rateCents: numberOr(offer['rateCents'], 0),
          units: numberOr(offer['units'], 0),
          licenceRequired: offer['licenceRequired'] === true,
          enablingTool: str(offer['enablingTool']) ?? 'record_ancillary_income',
        },
      ];
    })
    .slice(0, MAX_DESK_ARRAY);
  if (offers.length === 0) return undefined;
  const capCents = asNumber(hire['capCents']);
  return {
    offers,
    buyerStanding: numberOr(hire['buyerStanding'], 0),
    capCents: capCents ?? null,
    enablingTool: str(hire['enablingTool']) ?? 'post_custom_offer',
  };
}

/**
 * Land-enterprise card from the engine's v6 readout: enrollments with their
 * duties, alerts, published bands and the early-exit clawback. The engine
 * computes each value; this function only bounds and reshapes it.
 */
function landEnterpriseDeskView(
  raw: unknown,
): LandEnterpriseDeskView | undefined {
  const slice = asRecord(raw);
  if (Object.keys(slice).length === 0) return undefined;
  const enrollments: LandEnterpriseEnrollmentView[] = asArray(
    slice['enrollments'],
  )
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      const fieldId = str(row['fieldId']);
      if (id === undefined || fieldId === undefined) return [];
      const paymentDueDay = asNumber(row['paymentDueDay']);
      const duties = asArray(row['duties'])
        .slice(0, MAX_DESK_ARRAY)
        .flatMap((dutyRaw) => {
          const duty = asRecord(dutyRaw);
          const code = str(duty['code']);
          if (code === undefined) return [];
          const acknowledgedYearIndex = asNumber(duty['acknowledgedYearIndex']);
          const acknowledgedDay = asNumber(duty['acknowledgedDay']);
          return [
            {
              code,
              dueYearIndex: numberOr(duty['dueYearIndex'], 0),
              dueDay: numberOr(duty['dueDay'], 0),
              ...(acknowledgedYearIndex === undefined
                ? {}
                : { acknowledgedYearIndex }),
              ...(acknowledgedDay === undefined ? {} : { acknowledgedDay }),
              breached: duty['breached'] === true,
            },
          ];
        });
      return [
        {
          id,
          kind: str(row['kind']) ?? 'unknown',
          fieldId,
          acres: numberOr(row['acres'], 0),
          enrolledYearIndex: numberOr(row['enrolledYearIndex'], 0),
          enrolledDay: numberOr(row['enrolledDay'], 0),
          annualPaymentCents: numberOr(row['annualPaymentCents'], 0),
          ...(paymentDueDay === undefined ? {} : { paymentDueDay }),
          expiresYearIndex: numberOr(row['expiresYearIndex'], 0),
          duties,
        },
      ];
    });
  const alerts = asArray(slice['alerts'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      if (id === undefined) return [];
      const enablingTool = str(row['enablingTool']);
      return [
        {
          id,
          kind: str(row['kind']) ?? 'event',
          message: str(row['message']) ?? '',
          severity: str(row['severity']) ?? 'low',
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const bands = asArray(slice['bands'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const band = asRecord(entry);
      const id = str(band['id']);
      if (id === undefined) return [];
      return [
        {
          id,
          label: str(band['label']) ?? id,
          annualPaymentCentsPerAcre: numberOr(
            band['annualPaymentCentsPerAcre'],
            0,
          ),
          restrictsCropping: band['restrictsCropping'] === true,
          notice: str(band['notice']) ?? '',
          earlyExitClawbackShare: numberOr(band['earlyExitClawbackShare'], 0),
          dutyDueDay: numberOr(band['dutyDueDay'], 0),
          paymentDueDay: numberOr(band['paymentDueDay'], 0),
          paymentAuthority: str(band['paymentAuthority']) ?? 'unknown',
        },
      ];
    });
  const clawbackPreviews = asArray(slice['clawbackPreviews'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const enrollmentId = str(row['enrollmentId']);
      if (enrollmentId === undefined) return [];
      return [
        { enrollmentId, clawbackCents: numberOr(row['clawbackCents'], 0) },
      ];
    });
  const enrolledAcresByField = asArray(slice['enrolledAcresByField'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const fieldId = str(row['fieldId']);
      if (fieldId === undefined) return [];
      return [
        {
          fieldId,
          enrolledAcres: numberOr(row['enrolledAcres'], 0),
          croppableAcres: numberOr(row['croppableAcres'], 0),
        },
      ];
    });
  return {
    enrollments,
    alerts,
    bands,
    validKinds: stringList(slice['validKinds']),
    clawbackPreviews,
    enrolledAcresByField,
  };
}

/** The power seam readout, or null when the engine reports no seam. */
function infrastructurePowerView(
  raw: unknown,
): InfrastructureDeskView['power'] {
  const power = asRecord(raw);
  if (typeof power['gridUp'] !== 'boolean') return null;
  const pausedAutomation = asArray(power['pausedAutomation'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      if (assetId === undefined) return [];
      const reason = str(asset['reason']);
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          loadKw: numberOr(asset['loadKw'], 0),
          ...(reason === undefined ? {} : { reason }),
        },
      ];
    });
  const cause = str(power['cause']);
  const maxOutageDays = asNumber(power['maxOutageDays']);
  const outageNights = asNumber(power['outageNights']);
  const outageFuelUsedL = asNumber(power['outageFuelUsedL']);
  const outageFuelCostCents = asNumber(power['outageFuelCostCents']);
  const criticalLoads = asArray(power['criticalLoads'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      if (assetId === undefined) return [];
      const powerKw = asNumber(asset['powerKw']);
      if (powerKw === undefined) return [];
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          label: str(asset['label']) ?? assetId,
          powerKw,
          ...(typeof asset['powered'] === 'boolean'
            ? { powered: asset['powered'] }
            : {}),
          ruleBound: asset['ruleBound'] === true,
        },
      ];
    });
  const lastOutageRaw = asRecord(power['lastOutage']);
  const lastOutage =
    str(lastOutageRaw['cause']) === undefined &&
    asNumber(lastOutageRaw['nights']) === undefined
      ? undefined
      : {
          cause: str(lastOutageRaw['cause']) ?? 'unspecified',
          nights: numberOr(lastOutageRaw['nights'], 0),
          generatorFuelUsedL: numberOr(lastOutageRaw['generatorFuelUsedL'], 0),
          fuelCostCents: numberOr(lastOutageRaw['fuelCostCents'], 0),
          endedYearIndex: numberOr(lastOutageRaw['endedYearIndex'], 0),
          endedDay: numberOr(lastOutageRaw['endedDay'], 0),
        };
  return {
    gridUp: power['gridUp'],
    ...(cause === undefined ? {} : { cause }),
    outageDaysRemaining: numberOr(power['outageDaysRemaining'], 0),
    ...(power['seamPresent'] === true ? { seamPresent: true } : {}),
    ...(typeof power['availabilityFactor'] === 'number'
      ? { availabilityFactor: power['availabilityFactor'] }
      : {}),
    ...(typeof power['outageDaysUsedYear'] === 'number'
      ? { outageDaysUsedYear: power['outageDaysUsedYear'] }
      : {}),
    ...(typeof power['outageDaysTotalYear'] === 'number'
      ? { outageDaysTotalYear: power['outageDaysTotalYear'] }
      : {}),
    ...(typeof power['outageDaysUnservedYear'] === 'number'
      ? { outageDaysUnservedYear: power['outageDaysUnservedYear'] }
      : {}),
    ...(typeof power['maxOutageDaysPerYear'] === 'number'
      ? { maxOutageDaysPerYear: power['maxOutageDaysPerYear'] }
      : {}),
    ...(outageNights === undefined ? {} : { outageNights }),
    ...(outageFuelUsedL === undefined ? {} : { outageFuelUsedL }),
    ...(outageFuelCostCents === undefined ? {} : { outageFuelCostCents }),
    ...(lastOutage === undefined ? {} : { lastOutage }),
    ...(maxOutageDays === undefined ? {} : { maxOutageDays }),
    ...(typeof power['reportAgainExtends'] === 'boolean'
      ? { reportAgainExtends: power['reportAgainExtends'] }
      : {}),
    generatorFuelL: numberOr(power['generatorFuelL'], 0),
    generatorKw: numberOr(power['generatorKw'], 0),
    autoTransfer: power['autoTransfer'] === true,
    installedAutomationLoadKw: numberOr(power['installedAutomationLoadKw'], 0),
    generatorReserveHours: numberOr(power['generatorReserveHours'], 0),
    pausedAutomation,
    pausedAutomationAssetIds: stringList(power['pausedAutomationAssetIds']),
    ...(criticalLoads.length === 0 ? {} : { criticalLoads }),
  };
}

/** Installed automation, its load and the last Night's executions. */
function automationDeskView(raw: unknown): AutomationDeskView | undefined {
  const automation = asRecord(raw);
  if (Object.keys(automation).length === 0) return undefined;
  const assets = asArray(automation['assets'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      if (assetId === undefined) return [];
      const lastRun = asRecord(asset['lastRun']);
      const applied = lastRun['applied'];
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          label: str(asset['label']) ?? assetId,
          conditionPct: numberOr(asset['conditionPct'], 0),
          serviceDue: asset['serviceDue'] === true,
          wornOut: asset['wornOut'] === true,
          serviceCostCents: numberOr(asset['serviceCostCents'], 0),
          serviceDueDay: numberOr(asset['serviceDueDay'], 0),
          powerKw: numberOr(asset['powerKw'], 0),
          ...(typeof asset['powered'] === 'boolean'
            ? { powered: asset['powered'] }
            : {}),
          ruleKind: str(asset['ruleKind']) ?? null,
          ruleBound: asset['ruleBound'] === true,
          linkedId: str(asset['linkedId']) ?? null,
          hoursSavedPerDay: numberOr(asset['hoursSavedPerDay'], 0),
          hoursStillRequiredPerDay: numberOr(
            asset['hoursStillRequiredPerDay'],
            0,
          ),
          ...(typeof asset['milkingEffect'] === 'string'
            ? { milkingEffect: asset['milkingEffect'] }
            : {}),
          enablingTool: str(asset['enablingTool']) ?? 'service_automation',
          lastRun:
            typeof applied === 'boolean'
              ? { applied, reason: str(lastRun['reason']) ?? '' }
              : null,
        },
      ];
    });
  const labour = asRecord(automation['labour']);
  const lastNight = asRecord(automation['lastNight']);
  const lastNightDay = asNumber(lastNight['day']);
  const rules = asArray(automation['rules'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const rule = asRecord(entry);
      const ruleId = str(rule['ruleId']);
      const kind = str(rule['kind']);
      if (ruleId === undefined || kind === undefined) return [];
      const fieldId = str(rule['fieldId']);
      const herdId = str(rule['herdId']);
      const assetId = str(rule['assetId']);
      const triggerPct = asNumber(rule['triggerPct']);
      const amount = asNumber(rule['amount']);
      const createdYearIndex = asNumber(rule['createdYearIndex']);
      const createdDay = asNumber(rule['createdDay']);
      return [
        {
          ruleId,
          kind,
          enabled: rule['enabled'] === true,
          ...(fieldId === undefined ? {} : { fieldId }),
          ...(herdId === undefined ? {} : { herdId }),
          ...(assetId === undefined ? {} : { assetId }),
          ...(triggerPct === undefined ? {} : { triggerPct }),
          ...(amount === undefined ? {} : { amount }),
          ...(createdYearIndex === undefined ? {} : { createdYearIndex }),
          ...(createdDay === undefined ? {} : { createdDay }),
        },
      ];
    });
  return {
    assets,
    rules,
    ruleCount: numberOr(automation['ruleCount'], rules.length),
    ruleKinds: asArray(automation['ruleKinds'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((kind) => (typeof kind === 'string' ? [kind] : [])),
    totalLoadKw: numberOr(automation['totalLoadKw'], 0),
    backupCapacityKw: numberOr(automation['backupCapacityKw'], 0),
    loadWithinBackup: automation['loadWithinBackup'] === true,
    labour: {
      hoursSavedPerDay: numberOr(labour['hoursSavedPerDay'], 0),
      hoursStillRequiredPerDay: numberOr(labour['hoursStillRequiredPerDay'], 0),
      netHoursSavedPerDay: numberOr(labour['netHoursSavedPerDay'], 0),
      assetCount: numberOr(labour['assetCount'], 0),
    },
    maxAssets: numberOr(automation['maxAssets'], 0),
    catalog: asArray(automation['catalog'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const row = asRecord(entry);
        const kind = str(row['kind']);
        if (kind === undefined) return [];
        const minScale = asNumber(row['minScale']);
        const scaleBasis = str(row['scaleBasis']);
        return [
          {
            kind,
            label: str(row['label']) ?? kind,
            capitalCents: numberOr(row['capitalCents'], 0),
            annualMaintenanceCents: numberOr(row['annualMaintenanceCents'], 0),
            powerKw: numberOr(row['powerKw'], 0),
            hoursSavedPerDay: numberOr(row['hoursSavedPerDay'], 0),
            hoursStillRequiredPerDay: numberOr(
              row['hoursStillRequiredPerDay'],
              0,
            ),
            ...(minScale === undefined ? {} : { minScale }),
            ...(scaleBasis === 'head' || scaleBasis === 'acres'
              ? { scaleBasis }
              : {}),
            ruleKind: str(row['ruleKind']) ?? '',
            ...(Array.isArray(row['targetSpeciesIds'])
              ? {
                  targetSpeciesIds: stringList(row['targetSpeciesIds']),
                }
              : {}),
            ...(row['needsPivot'] === true ? { needsPivot: true } : {}),
            ...(asNumber(row['generationKw']) === undefined
              ? {}
              : { generationKw: asNumber(row['generationKw']) }),
            ...(asNumber(row['fuelReserveL']) === undefined
              ? {}
              : { fuelReserveL: asNumber(row['fuelReserveL']) }),
          },
        ];
      }),
    lastNight:
      lastNightDay === undefined
        ? null
        : {
            day: lastNightDay,
            yearIndex: numberOr(lastNight['yearIndex'], 0),
            executions: asArray(lastNight['executions'])
              .slice(0, MAX_DESK_ARRAY)
              .flatMap((entry) => {
                const execution = asRecord(entry);
                const ruleId = str(execution['ruleId']);
                if (ruleId === undefined) return [];
                return [
                  {
                    ruleId,
                    kind: str(execution['kind']) ?? 'asset',
                    applied: execution['applied'] === true,
                    reason: str(execution['reason']) ?? '',
                  },
                ];
              }),
          },
  };
}

/** Pasture-facing totals from the environmental derived readout. */
function infrastructureDerivedView(
  raw: unknown,
): InfrastructureDeskView['derived'] {
  const derived = asRecord(raw);
  if (Object.keys(derived).length === 0) return undefined;
  const reserve = asRecord(derived['grazingReserve']);
  const spike = asRecord(derived['spikeProbabilityBand']);
  const pastureAcres = asNumber(reserve['pastureAcres']);
  const probabilityPct = asNumber(spike['probabilityPct']);
  return {
    pastureAcres: numberOr(derived['pastureAcres'], 0),
    acresPerAum: numberOr(derived['acresPerAum'], 1),
    ...(pastureAcres === undefined
      ? {}
      : {
          grazingReserve: {
            pastureAcres,
            estimatedHayKg: numberOr(reserve['estimatedHayKg'], 0),
            silageQualityScore: numberOr(reserve['silageQualityScore'], 0),
            basis: str(reserve['basis']) ?? '',
          },
        }),
    ...(probabilityPct === undefined
      ? {}
      : {
          spikeProbabilityBand: {
            probabilityPct,
            minUpliftC: numberOr(spike['minUpliftC'], 0),
            maxUpliftC: numberOr(spike['maxUpliftC'], 0),
            activeMonths: asArray(spike['activeMonths']).filter(
              (month): month is number => typeof month === 'number',
            ),
            basis: str(spike['basis']) ?? '',
            enablingTool: str(spike['enablingTool']) ?? 'get_weather_forecast',
          },
        }),
    waterStressed: derived['waterStressed'] === true,
    enablingTool: str(derived['enablingTool']) ?? 'get_field_status',
  };
}

/**
 * Yard and services board: the engine's infrastructure projection forwarded
 * with its own field names. Every nested block is read explicitly instead of
 * walking the record by scalar sniffing, so a new engine field is either
 * typed here or visibly absent - never silently guessed.
 */
function infrastructureDeskView(
  raw: unknown,
  v6: UnknownRecord,
): InfrastructureDeskView | undefined {
  const infrastructure = asRecord(raw);
  if (Object.keys(infrastructure).length === 0) return undefined;
  const assetWatch = asArray(infrastructure['assetWatch'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry): AssetWatchDeskView[] => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      const serviceStateRaw = str(asset['serviceState']);
      const serviceState = match(serviceStateRaw)
        .with('ok', 'degraded', 'blocked', (matched) => matched)
        .otherwise(() => undefined);
      if (assetId === undefined || serviceState === undefined) {
        return [];
      }
      const dueDay = asNumber(asset['dueDay']);
      const daysUntilDue = asNumber(asset['daysUntilDue']);
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          condition: numberOr(asset['condition'], 0),
          serviceState,
          affects: stringList(asset['affects']),
          enablingTool:
            str(asset['enablingTool']) ?? 'repair_infrastructure_asset',
          pausedWorkOrderIds: stringList(asset['pausedWorkOrderIds']),
          ...(dueDay === undefined ? {} : { dueDay }),
          ...(daysUntilDue === undefined ? {} : { daysUntilDue }),
        },
      ];
    });
  const machines = asArray(infrastructure['machines'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const machine = asRecord(entry);
      const machineId = str(machine['machineId']);
      if (machineId === undefined) return [];
      const readyTick = asNumber(machine['readyTick']);
      const enablingTool = str(machine['enablingTool']);
      const freezingBasis = str(machine['freezingBasis']);
      const activeWorkOrderIds = stringList(machine['activeWorkOrderIds']);
      const daysUntilFreeze = asNumber(machine['daysUntilFreeze']);
      const freezeWindowStartDay = asNumber(machine['freezeWindowStartDay']);
      const layUpThroughYearIndex = asNumber(machine['layUpThroughYearIndex']);
      const coldExposureCount = asNumber(machine['coldExposureCount']);
      const coldExposureCap = asNumber(machine['coldExposureCap']);
      const lastColdExposureYearIndex = asNumber(
        machine['lastColdExposureYearIndex'],
      );
      const lastColdExposureDay = asNumber(machine['lastColdExposureDay']);
      return [
        {
          machineId,
          coldStartRiskPct: numberOr(machine['coldStartRiskPct'], 0),
          laidUp: machine['laidUp'] === true,
          ...(machine['layUpProtected'] === true
            ? { layUpProtected: true }
            : {}),
          ...(machine['idle'] === true ? { idle: true } : {}),
          ...(machine['busy'] === true ? { busy: true } : {}),
          ...(activeWorkOrderIds.length === 0 ? {} : { activeWorkOrderIds }),
          freezing: machine['freezing'] === true,
          ...(freezingBasis === 'temperature' || freezingBasis === 'calendar'
            ? { freezingBasis }
            : {}),
          ...(daysUntilFreeze === undefined ? {} : { daysUntilFreeze }),
          ...(freezeWindowStartDay === undefined
            ? {}
            : { freezeWindowStartDay }),
          mudWorkHours: numberOr(machine['mudWorkHours'], 0),
          condition: numberOr(machine['condition'], 0),
          grounded: machine['grounded'] === true,
          available: machine['available'] === true,
          layUpStructureId: str(machine['layUpStructureId']) ?? null,
          ...(layUpThroughYearIndex === undefined
            ? {}
            : { layUpThroughYearIndex }),
          ...(coldExposureCount === undefined ? {} : { coldExposureCount }),
          ...(coldExposureCap === undefined ? {} : { coldExposureCap }),
          ...(lastColdExposureYearIndex === undefined
            ? {}
            : { lastColdExposureYearIndex }),
          ...(lastColdExposureDay === undefined ? {} : { lastColdExposureDay }),
          ...(readyTick === undefined ? {} : { readyTick }),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const structures = asArray(infrastructure['structures'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const structure = asRecord(entry);
      const id = str(structure['id']);
      if (id === undefined) return [];
      const cause = str(structure['cause']);
      const enablingTool = str(structure['enablingTool']);
      const protectedThroughDay = asNumber(
        structure['floodProtectedThroughDay'],
      );
      const protectedYearIndex = asNumber(structure['floodProtectedYearIndex']);
      return [
        {
          id,
          condition: numberOr(structure['condition'], 0),
          resaleValueCents: numberOr(structure['resaleValueCents'], 0),
          ...(typeof structure['capacityFactor'] === 'number'
            ? { capacityFactor: structure['capacityFactor'] }
            : {}),
          stormDamagePct: numberOr(structure['stormDamagePct'], 0),
          floodProtected: structure['floodProtected'] === true,
          ...(structure['stormProtected'] === true
            ? { stormProtected: true }
            : {}),
          coldStore: structure['coldStore'] === true,
          ...(protectedThroughDay === undefined
            ? {}
            : { floodProtectedThroughDay: protectedThroughDay }),
          ...(protectedYearIndex === undefined
            ? {}
            : { floodProtectedYearIndex: protectedYearIndex }),
          cause: cause ?? null,
          ...(typeof structure['dustLoadPct'] === 'number'
            ? { dustLoadPct: structure['dustLoadPct'] }
            : {}),
          ...(structure['dustAdvisory'] === true ? { dustAdvisory: true } : {}),
          ...(structure['dustRefusal'] === true ? { dustRefusal: true } : {}),
          ...(typeof structure['lotCount'] === 'number'
            ? { lotCount: structure['lotCount'] }
            : {}),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const assets = asArray(infrastructure['assets'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const id = str(asset['id']);
      if (id === undefined) return [];
      const protectedThroughDay = asNumber(asset['floodProtectedThroughDay']);
      const protectedYearIndex = asNumber(asset['floodProtectedYearIndex']);
      const daysUntilDue = asNumber(asset['daysUntilDue']);
      const overdueDays = asNumber(asset['overdueDays']);
      const repairCostCents = asNumber(asset['repairCostCents']);
      const serviceFactor = asNumber(asset['serviceFactor']);
      const lastInspectedDay = asNumber(asset['lastInspectedDay']);
      const lastInspectedYearIndex = asNumber(asset['lastInspectedYearIndex']);
      const enablingTool = str(asset['enablingTool']);
      return [
        {
          id,
          kind: str(asset['kind']) ?? 'asset',
          conditionPct: numberOr(asset['conditionPct'], 0),
          dueDay: numberOr(asset['dueDay'], 0),
          ...(daysUntilDue === undefined ? {} : { daysUntilDue }),
          ...(overdueDays === undefined ? {} : { overdueDays }),
          ...(repairCostCents === undefined ? {} : { repairCostCents }),
          ...(serviceFactor === undefined ? {} : { serviceFactor }),
          ...(lastInspectedDay === undefined ? {} : { lastInspectedDay }),
          ...(lastInspectedYearIndex === undefined
            ? {}
            : { lastInspectedYearIndex }),
          failed: asset['failed'] === true,
          floodProtected: asset['floodProtected'] === true,
          ...(protectedThroughDay === undefined
            ? {}
            : { floodProtectedThroughDay: protectedThroughDay }),
          ...(protectedYearIndex === undefined
            ? {}
            : { floodProtectedYearIndex: protectedYearIndex }),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const gates = asArray(infrastructure['gates'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry): InfrastructureGateView[] => {
      const gate = asRecord(entry);
      const id = str(gate['id']);
      if (id === undefined) return [];
      const lock = asRecord(gate['lock']);
      return [
        {
          id,
          conditionPct: numberOr(gate['conditionPct'], 0),
          dueDay: numberOr(gate['dueDay'], 0),
          daysUntilDue: numberOr(gate['daysUntilDue'], 0),
          overdueDays: numberOr(gate['overdueDays'], 0),
          failed: gate['failed'] === true,
          servesFieldId: str(gate['servesFieldId']) ?? null,
          lastInspectedDay: asNumber(gate['lastInspectedDay']) ?? null,
          lastInspectedYearIndex:
            asNumber(gate['lastInspectedYearIndex']) ?? null,
          lock: {
            siteId: str(lock['siteId']) ?? 'yard',
            installed: lock['installed'] === true,
          },
          access: asArray(gate['access'])
            .slice(0, MAX_DESK_ARRAY)
            .flatMap(
              (accessRaw): InfrastructureGateView['access'][number][] => {
                const access = asRecord(accessRaw);
                const entryId = str(access['entry']);
                const accessStateRaw = str(access['state']);
                const accessState = match(accessStateRaw)
                  .with('open', 'locked', 'blocked', (matched) => matched)
                  .otherwise(() => undefined);
                if (entryId === undefined || accessState === undefined) {
                  return [];
                }
                return [
                  {
                    entry: entryId,
                    state: accessState,
                    reason: str(access['reason']) ?? '',
                  },
                ];
              },
            ),
        },
      ];
    });
  const perimeter = asRecord(infrastructure['perimeter']);
  const winterisation = asRecord(infrastructure['winterisation']);
  const automation = automationDeskView(infrastructure['automation']);
  const derived = infrastructureDerivedView(infrastructure['derived']);
  const upkeep = upkeepView(v6['upkeep']);
  const security = securityView(v6['security']);
  const securityStatus = securityStatusView(infrastructure['securityStatus']);
  return {
    assetWatch,
    machines,
    structures,
    assets,
    gates,
    perimeter: {
      theftExposureFactor: numberOr(perimeter['theftExposureFactor'], 1),
      theftDeterrenceFactor: numberOr(perimeter['theftDeterrenceFactor'], 1),
      gateUpliftPct: numberOr(perimeter['gateUpliftPct'], 0),
      fenceUpliftPct: numberOr(perimeter['fenceUpliftPct'], 0),
      failedAssetIds: stringList(perimeter['failedAssetIds']),
    },
    power: infrastructurePowerView(infrastructure['power']),
    binDustRisk: asArray(infrastructure['binDustRisk'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const row = asRecord(entry);
        const lotId = str(row['lotId']);
        if (lotId === undefined) return [];
        return [
          {
            lotId,
            riskIndex: numberOr(row['riskIndex'], 0),
            advisory: row['advisory'] === true,
            ...(row['lossRisk'] === true ? { lossRisk: true } : {}),
          },
        ];
      }),
    winterisation: {
      deadlineDay: numberOr(winterisation['deadlineDay'], 0),
      dueCount: numberOr(winterisation['dueCount'], 0),
      burstCostEstimateCents: numberOr(
        winterisation['burstCostEstimateCents'],
        0,
      ),
      burstRepairWindowDays: numberOr(
        winterisation['burstRepairWindowDays'],
        0,
      ),
      forecastMinC: numberOr(winterisation['forecastMinC'], 0),
      freezeRiskTonight: winterisation['freezeRiskTonight'] === true,
      ...(str(winterisation['exposureBand']) === undefined
        ? {}
        : { exposureBand: str(winterisation['exposureBand']) }),
      basis: str(winterisation['basis']) ?? 'advisory-forecast',
      settlementInput: winterisation['settlementInput'] === true,
      projectedFields: stringList(winterisation['projectedFields']),
    },
    ...(automation === undefined ? {} : { automation }),
    ...(derived === undefined ? {} : { derived }),
    ...(upkeep === undefined ? {} : { upkeep }),
    ...(security === undefined ? {} : { security }),
    ...(securityStatus === undefined ? {} : { securityStatus }),
  };
}

/** Bounded herd-work sessions, cold chain and drench resistance. */
function herdWorkDeskView(
  raw: unknown,
  v6: UnknownRecord,
  tmrRaw: unknown,
): HerdWorkDeskView | undefined {
  const work = asRecord(raw);
  const tmrMixing = tmrMixingView(tmrRaw);
  const feedHazard = feedHazardView(v6['feedHazard']);
  const procedure = procedureViews(v6['procedure']);
  const weanedHeadPremiumCents = asNumber(v6['weanedHeadPremiumCents']);
  if (
    Object.keys(work).length === 0 &&
    tmrMixing === undefined &&
    feedHazard === undefined &&
    procedure.length === 0 &&
    weanedHeadPremiumCents === undefined
  ) {
    return undefined;
  }
  const sessions = asArray(work['sessions'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      const herdId = str(row['herdId']);
      const kind = str(row['kind']);
      if (id === undefined || herdId === undefined || kind === undefined) {
        return [];
      }
      const completedPhaseKey = str(row['completedPhaseKey']);
      return [
        {
          id,
          herdId,
          kind,
          scheduledYearIndex: numberOr(row['scheduledYearIndex'], 0),
          scheduledDay: numberOr(row['scheduledDay'], 0),
          costCents: numberOr(row['costCents'], 0),
          complete: row['complete'] === true,
          ...(completedPhaseKey === undefined ? {} : { completedPhaseKey }),
        },
      ];
    });
  const drenchResistance = asArray(work['drenchResistance'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      return [{ herdId, resistance: numberOr(row['resistance'], 0) }];
    });
  return {
    sessions,
    fridgeTempC: numberOr(work['fridgeTempC'], 0),
    fridgeExcursions: numberOr(work['fridgeExcursions'], 0),
    vaccineEfficacy: numberOr(work['vaccineEfficacy'], 1),
    drenchResistance,
    enablingTool: str(work['enablingTool']) ?? 'manage_herd_work',
    ...(tmrMixing === undefined ? {} : { tmrMixing }),
    ...(feedHazard === undefined ? {} : { feedHazard }),
    ...(procedure.length === 0 ? {} : { procedure }),
    ...(weanedHeadPremiumCents === undefined ? {} : { weanedHeadPremiumCents }),
  };
}

/**
 * One row per field with the rate/buffer/wind/REI/PHI/plant-back decision
 * points the sprayer desk can render. Values come from the engine's own
 * persisted field state and product labels; anything the engine does not
 * publish stays null and is named in `notPublished` instead of becoming a
 * fabricated zero or a client-side threshold.
 */
function fieldLabelGateRows(
  record: UnknownRecord,
  state: ToolSession['run']['state'],
): FieldLabelGateRowView[] {
  const labelGate = asRecord(asRecord(record['v6'])['labelGateInputs']);
  const enablingTool =
    str(labelGate['enablingTool']) ?? 'get_spray_stop_status';
  const strict = sprayLabelPolicy().mode === 'strict';
  return state.fields.slice(0, MAX_DESK_ARRAY).map((field) => {
    const cropId = field.cropStand?.cropId ?? null;
    const stage = field.cropStand?.stage ?? null;
    const productId =
      cropId === null
        ? null
        : (labeledProtectionProductsForCrop(cropId)[0] ?? null);
    const rawLabel =
      productId === null ? undefined : CROP_PROTECTION_LABELS[productId];
    const label =
      rawLabel === undefined || productId === null
        ? undefined
        : protectionProductLabel(productId, rawLabel);
    // Persisted state takes precedence over caller hints, so this never
    // relaxes a gate with a home-grown threshold.
    const legal = sprayLegalContextWithBuffer(
      {},
      state,
      field,
      productId ?? undefined,
    );
    const modeOfAction =
      state.workOrders
        .map((order) =>
          order.fieldId === field.id
            ? str(asRecord(order.effectData)['modeOfAction'])
            : undefined,
        )
        .find((value) => value !== undefined) ?? null;
    const notPublished: string[] = [];
    const publish = <T>(
      name: string,
      value: T | null | undefined,
    ): T | null => {
      if (value === null || value === undefined) {
        notPublished.push(name);
        return null;
      }
      return value;
    };
    return {
      fieldId: field.id,
      cropId,
      stage,
      productId,
      rateLbPerAcre: publish('rateLbPerAcre', null),
      maxRateLbPerAcre: publish('maxRateLbPerAcre', label?.maxRateLbPerAcre),
      annualAppliedLbPerAcre: publish('annualAppliedLbPerAcre', null),
      annualMaxRateLbPerAcre: publish(
        'annualMaxRateLbPerAcre',
        label?.annualMaxRateLbPerAcre,
      ),
      bufferM: publish('bufferM', label?.bufferM),
      distanceToSensitiveM: publish(
        'distanceToSensitiveM',
        legal.distanceToSensitiveM ?? field.distanceToWaterM,
      ),
      windMaxMph: publish('windMaxMph', label?.maxWindMph),
      observedWindMph: publish('observedWindMph', null),
      reiHours: publish('reiHours', label?.reiHours),
      hoursSinceApplication: publish(
        'hoursSinceApplication',
        legal.hoursSinceApplication,
      ),
      phiDays: publish('phiDays', label?.phiDays),
      harvestDay: publish('harvestDay', legal.harvestDay),
      plantBackDays: publish(
        'plantBackDays',
        field.plantBackRequiredDays ?? label?.plantBackDays,
      ),
      plantBackElapsedDays: publish(
        'plantBackElapsedDays',
        legal.plantBackElapsedDays,
      ),
      modeOfAction,
      reasons: [],
      strict,
      enablingTool,
      notPublished: [...new Set(notPublished)],
    };
  });
}

/**
 * Sprayer care card. Residue, storage, notices, rinsate and contamination are
 * copied from persisted hygiene state; expiry, notice windows and efficacy are
 * the engine's own pure functions, never a client guess. The label pre-flight
 * rows come from the observation's published `v6.labelGateInputs`.
 */
function sprayerHygieneView(
  record: UnknownRecord,
  state: ToolSession['run']['state'],
): SprayerHygieneView | undefined {
  const hygiene = state.extendedSystems?.sprayerHygiene;
  if (hygiene === undefined) return undefined;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const storedProductIds = hygiene.storage.map((item) => item.productId);
  const machines = hygiene.machines.slice(0, MAX_DESK_ARRAY).map((machine) => ({
    machineId: machine.machineId,
    ...(machine.residueProductId === undefined
      ? {}
      : { residueProductId: machine.residueProductId }),
    ...(machine.residueMode === undefined
      ? {}
      : { residueMode: machine.residueMode }),
    ...(machine.loggedYearIndex === undefined
      ? {}
      : { loggedYearIndex: machine.loggedYearIndex }),
    ...(machine.loggedDay === undefined
      ? {}
      : { loggedDay: machine.loggedDay }),
    ...(machine.lastCleanoutYearIndex === undefined
      ? {}
      : { lastCleanoutYearIndex: machine.lastCleanoutYearIndex }),
    ...(machine.lastCleanoutDay === undefined
      ? {}
      : { lastCleanoutDay: machine.lastCleanoutDay }),
    changeoverRequirement:
      storedProductIds
        .map((productId) =>
          changeoverReason(state, machine.machineId, productId),
        )
        .find((code) => code !== undefined) ?? null,
  }));
  const storage = hygiene.storage.slice(0, MAX_DESK_ARRAY).map((item) => {
    const expiry = item.expiryYearIndex * 365 + item.expiryDay;
    return {
      productId: item.productId,
      quantityL: item.quantityL,
      expiryYearIndex: item.expiryYearIndex,
      expiryDay: item.expiryDay,
      daysToExpiry: expiry - now,
      expired: now > expiry,
      efficacy: storageEfficacyFactor(state, item.productId, state.clock),
    };
  });
  const notices = hygiene.notices.slice(0, MAX_DESK_ARRAY).map((notice) => {
    const issued = notice.yearIndex * 365 + notice.day;
    const ageDays = Math.max(0, now - issued);
    const expired =
      notice.yearIndex !== state.clock.yearIndex ||
      ageDays > POLLINATOR_NOTICE_VALID_DAYS;
    return {
      id: notice.id,
      fieldId: notice.fieldId,
      apiaryId: notice.apiaryId,
      issuedYearIndex: notice.yearIndex,
      issuedDay: notice.day,
      ageDays,
      daysRemaining: expired ? 0 : POLLINATOR_NOTICE_VALID_DAYS - ageDays,
      expired,
    };
  });
  const rinsate = hygiene.rinsate.slice(0, MAX_DESK_ARRAY).map((row) => ({
    id: row.id,
    machineId: row.machineId,
    yearIndex: row.yearIndex,
    day: row.day,
    legal: row.legal,
    detected: row.detected,
    costCents: row.costCents,
    fineCents: row.fineCents,
  }));
  const contamination: SprayerContaminationView[] = [
    ...Object.keys(hygiene.contaminationByField).map((fieldId) => ({
      fieldId,
      efficacyDebit: contaminationFactor(state, fieldId),
    })),
    ...Object.entries(hygiene.contaminationByMachine ?? {}).flatMap(
      ([machineId, fields]) =>
        Object.keys(fields).map((fieldId) => ({
          fieldId,
          machineId,
          efficacyDebit: contaminationFactor(state, fieldId, machineId),
        })),
    ),
  ].slice(0, MAX_DESK_ARRAY);
  const boomSpills = (hygiene.boomSpills ?? [])
    .slice(0, MAX_DESK_ARRAY)
    .map((spill) => ({
      id: spill.id,
      machineId: spill.machineId,
      fieldId: spill.fieldId,
      yearIndex: spill.yearIndex,
      day: spill.day,
      contained: spill.contained,
      ...(spill.containedYearIndex === undefined
        ? {}
        : { containedYearIndex: spill.containedYearIndex }),
      ...(spill.containedDay === undefined
        ? {}
        : { containedDay: spill.containedDay }),
    }));
  const labelGate = asRecord(asRecord(record['v6'])['labelGateInputs']);
  const labelCheck =
    Object.keys(labelGate).length === 0
      ? undefined
      : {
          ...(typeof labelGate['stage'] === 'string'
            ? { stage: labelGate['stage'] }
            : {}),
          ...(typeof labelGate['productId'] === 'string'
            ? { productId: labelGate['productId'] }
            : {}),
          rateLbPerAcre: numberOr(labelGate['rateLbPerAcre'], 0),
          annualAppliedLbPerAcre: numberOr(
            labelGate['annualAppliedLbPerAcre'],
            0,
          ),
          ...(typeof labelGate['distanceToSensitiveM'] === 'number'
            ? { distanceToSensitiveM: labelGate['distanceToSensitiveM'] }
            : {}),
          bufferM: numberOr(labelGate['bufferM'], 0),
          ...(typeof labelGate['harvestDay'] === 'number'
            ? { harvestDay: labelGate['harvestDay'] }
            : {}),
          ...(typeof labelGate['hoursSinceApplication'] === 'number'
            ? { hoursSinceApplication: labelGate['hoursSinceApplication'] }
            : {}),
          ...(typeof labelGate['plantBackElapsedDays'] === 'number'
            ? { plantBackElapsedDays: labelGate['plantBackElapsedDays'] }
            : {}),
          ...(typeof labelGate['plantBackRequiredDays'] === 'number'
            ? { plantBackRequiredDays: labelGate['plantBackRequiredDays'] }
            : {}),
          ...(typeof labelGate['modeOfAction'] === 'string'
            ? { modeOfAction: labelGate['modeOfAction'] }
            : {}),
          strict: labelGate['strict'] === true,
          reasons: stringList(labelGate['reasons']),
          enablingTool:
            str(labelGate['enablingTool']) ?? 'get_spray_stop_status',
          notPublished: [
            'rateLbPerAcre',
            'annualAppliedLbPerAcre',
            'observedWindMph',
            'verdict',
          ],
        };
  const labelCheckRows = fieldLabelGateRows(record, state);
  return {
    machines,
    storage,
    notices,
    rinsate,
    contamination,
    boomSpills,
    ...(labelCheck === undefined ? {} : { labelCheck }),
    ...(labelCheckRows.length === 0 ? {} : { labelCheckRows }),
    cleanoutCostCents: CLEANOUT_COST_CENTS,
    cleanoutLabourHours: CLEANOUT_LABOUR_HOURS,
    cleanoutWaterLitres: CLEANOUT_WATER_LITRES,
    rinsateDisposalCostCents: RINSATE_DISPOSAL_COST_CENTS,
    illegalRinsateFineCents: ILLEGAL_RINSATE_FINE_CENTS,
    rinsateDetectionProbability: RINSATE_DETECTION_PROBABILITY,
    noticeValidDays: POLLINATOR_NOTICE_VALID_DAYS,
    enablingTool: 'manage_sprayer',
    unpublished: [
      {
        field: 'Label pre-flight',
        reason:
          labelCheck === undefined
            ? 'The observation publishes no label check for the farm, so requested rate, observed wind and the pass verdict cannot be shown before the pass.'
            : 'Per-field rate, observed wind and the pass verdict are not published before submission; buffer, REI, PHI and plant-back are projected per field in labelCheckRows with a notPublished state for every missing value.',
      },
      {
        field: 'Stored product versus purchased inventory',
        reason:
          'Storage records are the pesticide store, not inventory: only buying adds stock, and the store does not carry an inventory lot id.',
      },
    ],
  };
}

/**
 * Seed board. Lot identity, purity, isolation, refuge and licence state are
 * copied from the persisted seed lot and its filed specialty record; the gate
 * verdicts call the engine's own published helpers. Ticket lines and breach
 * consequences are decided at settlement and are reported as unpublished.
 */
function seedDeskView(
  state: ToolSession['run']['state'],
): SeedDeskView | undefined {
  const seedLotsInState = state.inventory.filter(
    (lot) => lot.seedLot !== undefined,
  );
  if (seedLotsInState.length === 0) return undefined;
  const fieldBySeedLot = new Map<string, string>();
  for (const order of state.workOrders) {
    const effect = order.effectData;
    if (effect?.kind !== 'plant_crop' || effect.seedLotId === undefined) {
      continue;
    }
    fieldBySeedLot.set(effect.seedLotId, order.fieldId);
  }
  const lots = seedLotsInState.slice(0, MAX_DESK_ARRAY).map((lot) => {
    const seedLot = lot.seedLot as NonNullable<typeof lot.seedLot>;
    const identity = lot.specialtyIdentity;
    const savedSeed = seedLot.traitLicensed === false;
    const audit = stewardshipAudit(savedSeed);
    const isolationMeasuredM = identity?.isolationDistanceM;
    const isolationRequiredM = identity?.isolationRequiredM;
    const refugeAcres = identity?.refugeAcres;
    const refugeTotalAcres = identity?.refugeTotalAcres;
    const offTypePct = identity?.offTypePct;
    const receipt = asRecord(identity)['licensingReceipt'];
    const fieldId =
      fieldBySeedLot.get(seedLot.lotKey) ??
      (lot.seedLotId === undefined
        ? undefined
        : fieldBySeedLot.get(lot.seedLotId));
    return {
      lotId: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      valueCents: lot.valueCents,
      seedLotKey: seedLot.lotKey,
      ...(identity?.variety === undefined ? {} : { variety: identity.variety }),
      ...(identity?.approvedSkuId === undefined
        ? {}
        : { approvedSkuId: identity.approvedSkuId }),
      ...(identity?.varietyApproved === undefined
        ? {}
        : { varietyApproved: identity.varietyApproved }),
      ...(identity?.programmeId === undefined &&
      identity?.approvedSkuId === undefined
        ? {}
        : {
            skuApproved: seedSkuGateMet(
              identity?.programmeId,
              identity?.approvedSkuId,
            ),
          }),
      ...(seedLot.purity === undefined ? {} : { purity: seedLot.purity }),
      ...(seedLot.germinationPct === undefined
        ? {}
        : { germinationPct: seedLot.germinationPct }),
      ...(seedLot.vigor === undefined ? {} : { vigor: seedLot.vigor }),
      ...(seedLot.certified === undefined
        ? {}
        : { certified: seedLot.certified }),
      contaminationKind: seedLot.contamination?.kind ?? 'clean',
      contaminationSharePct: seedLot.contamination?.sharePct ?? 0,
      ...(isolationMeasuredM === undefined ? {} : { isolationMeasuredM }),
      ...(isolationRequiredM === undefined ? {} : { isolationRequiredM }),
      ...(isolationMeasuredM === undefined || isolationRequiredM === undefined
        ? {}
        : {
            isolationMet: isolationDistanceMet(
              isolationMeasuredM,
              isolationRequiredM,
            ),
          }),
      ...(refugeAcres === undefined ? {} : { refugeAcres }),
      ...(refugeTotalAcres === undefined ? {} : { refugeTotalAcres }),
      refugeRequiredPct: REFUGE_REQUIRED_PCT,
      ...(refugeAcres === undefined ||
      refugeTotalAcres === undefined ||
      refugeTotalAcres <= 0
        ? {}
        : { refugeMet: refugeComplianceMet(refugeAcres, refugeTotalAcres) }),
      ...(offTypePct === undefined ? {} : { offTypePct }),
      ...(offTypePct === undefined
        ? {}
        : { offTypeMet: offTypeToleranceMet(offTypePct) }),
      traitLicensed: seedLot.traitLicensed !== false,
      savedSeed,
      stewardshipBlocked: audit.blocked,
      fineCents: audit.fineCents,
      ...(typeof receipt === 'string' ? { licensingReceipt: receipt } : {}),
      ...(identity?.cleanoutHoursLogged === undefined
        ? {}
        : { cleanoutHoursLogged: identity.cleanoutHoursLogged }),
      ...(identity?.cleanoutHoursRequired === undefined
        ? {}
        : { cleanoutHoursRequired: identity.cleanoutHoursRequired }),
      ...(fieldId === undefined ? {} : { fieldId }),
      ...(identity?.programmeId === undefined
        ? {}
        : { programmeId: identity.programmeId }),
      ...(identity?.sampledYearIndex === undefined
        ? {}
        : { sampledYearIndex: identity.sampledYearIndex }),
      ...(identity?.sampledDay === undefined
        ? {}
        : { sampledDay: identity.sampledDay }),
    };
  });
  const seedProgrammeIds = new Set(
    SPECIALTY_PROGRAMME_TERMS.filter(
      (terms) => terms.approvedSkuIds.length > 0,
    ).map((terms) => terms.programmeId),
  );
  const tickets = (
    state.extendedSystems?.signedSpecialtyContracts?.contracts ?? []
  )
    .filter((contract) => seedProgrammeIds.has(contract.programmeId))
    .slice(0, MAX_DESK_ARRAY)
    .map((contract) => {
      const shortfallPenaltyCentsPerUnit = specialtyShortfallCents(
        contract.programmeId,
        1,
      );
      return {
        contractId: contract.id,
        programmeId: contract.programmeId,
        status: contract.status,
        ...(contract.committedQuantity === undefined
          ? {}
          : { committedQuantity: contract.committedQuantity }),
        unit: specialtyProgrammeUnit(contract.programmeId),
        premiumCentsPerBu: specialtyProgrammePremiumCentsPerBu(
          contract.programmeId,
        ),
        ...(contract.deliveryDay === undefined
          ? {}
          : { deliveryDay: contract.deliveryDay }),
        ...(contract.deliveryYearIndex === undefined
          ? {}
          : { deliveryYearIndex: contract.deliveryYearIndex }),
        ...(typeof contract.deliverySlot === 'string' &&
        contract.deliverySlot.length > 0
          ? { deliverySlot: contract.deliverySlot }
          : {}),
        ...(shortfallPenaltyCentsPerUnit <= 0
          ? {}
          : { shortfallPenaltyCentsPerUnit }),
        settledLots: contract.settledLotIds.length,
        enablingTool: 'settle_specialty_contract',
      };
    });
  return {
    lots,
    tickets,
    savedSeedHolds: lots.filter((row) => row.savedSeed).length,
    purityBreaches: lots.filter(
      (row) =>
        row.isolationMet === false ||
        row.refugeMet === false ||
        row.offTypeMet === false,
    ).length,
    fineCents: lots.reduce((sum, row) => sum + row.fineCents, 0),
    enablingTool: lots.some((row) => row.savedSeed)
      ? 'relicense_seed'
      : lots.some((row) => row.isolationMet === false)
        ? 'record_isolation'
        : 'settle_specialty_contract',
    unpublished: [
      {
        field: 'Seed ticket lines',
        reason:
          'Base price, premium, fees and net are settled when a lot is delivered; the persisted lot stores only its book value.',
      },
      {
        field: 'Purity grade',
        reason:
          'The specialty grade is assigned at settlement from the programme gates; it is not stored on the lot.',
      },
      {
        field: 'Breach consequence',
        reason:
          'Whether a failed gate downgrades or blocks the lot is decided at settlement; the lot record carries the gate values only.',
      },
      {
        field: 'Approved SKU list',
        reason:
          'The programme terms hold the approved SKUs; a lot shows only the SKU recorded on it.',
      },
      ...(lots.some((row) => row.isolationRequiredM === undefined)
        ? [
            {
              field: 'Isolation required',
              reason:
                'No isolation record has been filed for every lot, so the required distance is not stored for those lots.',
            },
          ]
        : []),
    ],
  };
}

/**
 * Nursery slice: batches, their readiness window and the engine's night-cold
 * establishment estimate. Every number is read from the engine transplant
 * view; a missing night field stays absent so the card can say why.
 */
function transplantDeskView(raw: unknown): TransplantDeskView | undefined {
  const transplants = asRecord(raw);
  if (transplants['batchCount'] === undefined) return undefined;
  const nightMinC = asNumber(transplants['nightMinC']);
  const weatherFactor = asNumber(transplants['weatherFactor']);
  const establishmentBasis = str(transplants['establishmentBasis']);
  const batches = asArray(transplants['batches'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const batch = asRecord(entry);
      const batchId = str(batch['batchId']);
      const cropId = str(batch['cropId']);
      if (batchId === undefined || cropId === undefined) return [];
      const batchNightMinC = asNumber(batch['nightMinC']);
      const nightWeatherFactor = asNumber(batch['nightWeatherFactor']);
      const expectedEstablishmentPct = asNumber(
        batch['expectedEstablishmentPct'],
      );
      const frostFailedStandRisk = asNumber(batch['frostFailedStandRisk']);
      const frostWarnings = stringList(batch['frostWarnings']);
      const frostBasis = str(batch['frostBasis']);
      const windowForecast = asArray(batch['windowForecast'])
        .slice(0, 8)
        .flatMap((nightEntry) => {
          const night = asRecord(nightEntry);
          const nightMin = asNumber(night['nightMinC']);
          const nightFactor = asNumber(night['weatherFactor']);
          const nightEstablishment = asNumber(
            night['expectedEstablishmentPct'],
          );
          if (
            nightMin === undefined ||
            nightFactor === undefined ||
            nightEstablishment === undefined
          ) {
            return [];
          }
          return [
            {
              dayOffset: numberOr(night['dayOffset'], 0),
              yearIndex: numberOr(night['yearIndex'], 0),
              day: numberOr(night['day'], 0),
              nightMinC: nightMin,
              weatherFactor: nightFactor,
              expectedEstablishmentPct: nightEstablishment,
              frostGated: night['frostGated'] === true,
              frostRequiresOverride: night['frostRequiresOverride'] === true,
              frostFailedStandRisk: numberOr(night['frostFailedStandRisk'], 0),
            },
          ];
        });
      return [
        {
          batchId,
          cropId,
          nurseryFieldId: str(batch['nurseryFieldId']) ?? '',
          cells: numberOr(batch['cells'], 0),
          healthPct: numberOr(batch['healthPct'], 100),
          readyYearIndex: numberOr(batch['readyYearIndex'], 0),
          readyDay: numberOr(batch['readyDay'], 0),
          readyThroughYearIndex: numberOr(batch['readyThroughYearIndex'], 0),
          readyThroughDay: numberOr(batch['readyThroughDay'], 0),
          readyNow: batch['readyNow'] === true,
          daysToReady: numberOr(batch['daysToReady'], 0),
          windowDaysRemaining: numberOr(batch['windowDaysRemaining'], 0),
          ...(batchNightMinC === undefined
            ? {}
            : { nightMinC: batchNightMinC }),
          ...(nightWeatherFactor === undefined ? {} : { nightWeatherFactor }),
          ...(expectedEstablishmentPct === undefined
            ? {}
            : { expectedEstablishmentPct }),
          ...(batch['frostGated'] === undefined
            ? {}
            : { frostGated: batch['frostGated'] === true }),
          ...(batch['frostRequiresOverride'] === undefined
            ? {}
            : {
                frostRequiresOverride: batch['frostRequiresOverride'] === true,
              }),
          ...(frostFailedStandRisk === undefined
            ? {}
            : { frostFailedStandRisk }),
          ...(frostWarnings.length === 0 ? {} : { frostWarnings }),
          ...(frostBasis === undefined ? {} : { frostBasis }),
          ...(windowForecast.length === 0 ? {} : { windowForecast }),
        },
      ];
    });
  const alerts = asArray(transplants['alerts'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const alert = asRecord(entry);
      const id = str(alert['id']);
      const message = str(alert['message']);
      if (id === undefined || message === undefined) return [];
      const severity = alert['severity'];
      const severityBand: 'low' | 'medium' | 'high' =
        severity === 'high' || severity === 'medium' || severity === 'low'
          ? severity
          : 'low';
      return [
        {
          id,
          kind: str(alert['kind']) ?? 'event',
          message,
          severity: severityBand,
          requires: str(alert['requires']) ?? '',
          enablingTool: str(alert['enablingTool']) ?? '',
          deadlineDay: numberOr(alert['deadlineDay'], 0),
          freshAsOfDay: numberOr(alert['freshAsOfDay'], 0),
        },
      ];
    });
  return {
    batchCount: numberOr(transplants['batchCount'], 0),
    readyBatches: numberOr(transplants['readyBatches'], 0),
    ...(nightMinC === undefined ? {} : { nightMinC }),
    ...(weatherFactor === undefined ? {} : { weatherFactor }),
    ...(establishmentBasis === undefined ? {} : { establishmentBasis }),
    batches,
    alerts,
  };
}

/**
 * Per-enterprise capability report: engine activation and state evidence,
 * joined with the registry's tool tags and the engine's visible levers. The
 * UI renders these rows; it never re-derives a domain from farm state.
 */
function domainCoverageView(
  state: ToolSession['run']['state'],
): DomainCoverageView {
  const available = availableToolsForState(state, state.clock.phase);
  const toolCounts = countBy(
    available.flatMap((tool) => [
      ...new Set(
        tool.prerequisite === undefined
          ? [tool.domain]
          : [tool.domain, tool.prerequisite],
      ),
    ]),
    (domain) => domain,
  );
  const toolDomainByName = pullObject(
    listTools(),
    (tool) => tool.name,
    (tool) => tool.domain,
  );
  const catalogToolCounts = countBy(
    listTools().flatMap((tool) => [
      ...new Set(
        tool.prerequisite === undefined
          ? [tool.domain]
          : [tool.domain, tool.prerequisite],
      ),
    ]),
    (domain) => domain,
  );
  const opportunityCounts = countBy(
    visibleValidatedProfitOpportunities(state).flatMap((opportunity) => {
      const domain = toolDomainByName[opportunity.tool];
      return domain === undefined ? [] : [domain];
    }),
    (domain) => domain,
  );
  const catalogOpportunityCounts = countBy(
    PROFIT_OPPORTUNITIES.flatMap((opportunity) => {
      const domain = toolDomainByName[opportunity.tool];
      return domain === undefined ? [] : [domain];
    }),
    (domain) => domain,
  );
  const rows = enterpriseCapabilityReport(state).map((row) => ({
    domain: row.domain,
    active: row.active,
    state: row.active
      ? row.present
        ? ('present' as const)
        : ('missing' as const)
      : ('inactive' as const),
    note: row.note,
    tools: toolCounts[row.domain] ?? 0,
    toolsTotal: catalogToolCounts[row.domain] ?? 0,
    opportunities: opportunityCounts[row.domain] ?? 0,
    opportunitiesTotal: catalogOpportunityCounts[row.domain] ?? 0,
  }));
  return {
    rows,
    activeCount: rows.filter((row) => row.active).length,
    toolsBasis: `available tools in the ${state.clock.phase} phase, by registry domain tag or prerequisite`,
    unpublished: [
      {
        field: 'checked',
        reason:
          'the shared invariant hub runs on every validated tick and publishes no per-domain pass row',
      },
      {
        field: 'overnight chores',
        reason:
          'automation rules are not grouped by enterprise in the observation',
      },
    ],
  };
}

const POULTRY_BATCH_KEYS = [
  'id',
  'kind',
  'phase',
  'eggsSet',
  'hatched',
  'birdCount',
  'setYearIndex',
  'setDay',
  'hatchYearIndex',
  'hatchDay',
  'placementYearIndex',
  'placementDay',
  'photoperiodHours',
  'moltYearIndex',
  'moltDay',
  'shellQualityPct',
] as const;

const SOIL_BALANCE_KEYS = [
  'runoffPKgHa',
  'runoffKKgHa',
  'soilLostKgHa',
  'standSoilLostKgHa',
  'fieldErosionLossKgHa',
  'leachingKgHa',
  'pondedMm',
  'pondDepthMm',
  'waterFilledPoreSpace',
] as const;

/**
 * Grade and premium readouts: bulk-tank temperature/SCC, egg availability,
 * honey grades and the welfare/grass-fed premium stacks. Hold and withdrawal
 * clocks are copied from the herd or apiary row that owns them.
 */
function qualityDeskView(record: UnknownRecord): QualityDeskView | undefined {
  const v6 = asRecord(record['v6']);
  const quality = asRecord(v6['quality']);
  const detail = asRecord(v6['qualityDetail']);
  const herds = asArray(record['herds']).map(asRecord);
  const apiary = asArray(record['apiary']).map(asRecord);
  const herdById = new Map(
    herds.flatMap((herd) =>
      typeof herd['id'] === 'string' ? [[herd['id'], herd] as const] : [],
    ),
  );
  const colonyById = new Map(
    apiary.flatMap((colony) =>
      typeof colony['colonyId'] === 'string'
        ? [[colony['colonyId'], colony] as const]
        : [],
    ),
  );
  const parlourByHerd = new Map(
    asArray(record['parlourCrew']).flatMap((entry) => {
      const row = asRecord(entry);
      return typeof row['herdId'] === 'string'
        ? [[row['herdId'], row] as const]
        : [];
    }),
  );
  const dairyRows = (raw: unknown): DairyQualityView[] =>
    asArray(raw)
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const row = asRecord(entry);
        const herdId = str(row['herdId']);
        if (herdId === undefined) return [];
        const herd = herdById.get(herdId);
        const hold = asRecord(
          herd?.['milkHold'] ?? asRecord(herd?.['detail'])['milkHold'],
        );
        const tankTempC = row['tankTempC'];
        const scc = row['sccScore'];
        const milk = asRecord(herd?.['milk']);
        const fatPct = asNumber(milk['fatPct']);
        const proteinPct = asNumber(milk['proteinPct']);
        const parlour = parlourByHerd.get(herdId);
        const parlourScc = asNumber(parlour?.['scc']);
        const sccForGrade = typeof scc === 'number' ? scc : parlourScc;
        const gradeInputs =
          fatPct !== undefined &&
          proteinPct !== undefined &&
          sccForGrade !== undefined &&
          Number.isFinite(fatPct) &&
          Number.isFinite(proteinPct) &&
          Number.isFinite(sccForGrade);
        const missed = asNumber(parlour?.['milkingsMissed']);
        return [
          {
            herdId,
            ...(typeof tankTempC === 'number' ? { tankTempC } : {}),
            ...(typeof scc === 'number' || scc === null
              ? { sccScore: scc as number | null }
              : {}),
            ...(typeof hold['remainingTicks'] === 'number'
              ? { milkHoldTicks: hold['remainingTicks'] }
              : {}),
            ...(typeof hold['daysRemaining'] === 'number'
              ? { milkHoldDays: hold['daysRemaining'] }
              : {}),
            ...(fatPct === undefined ? {} : { fatPct }),
            ...(proteinPct === undefined ? {} : { proteinPct }),
            milkGrade: gradeInputs
              ? milkGrade({
                  fatPct: fatPct as number,
                  proteinPct: proteinPct as number,
                  scc: sccForGrade as number,
                })
              : null,
            missedMilkingFactor:
              missed === undefined
                ? null
                : missedMilkingFactor(
                    Math.min(3, Math.max(0, Math.floor(missed))),
                  ),
            ...(missed === undefined ? {} : { milkingsMissed: missed }),
            ...(typeof sccForGrade === 'number' && Number.isFinite(sccForGrade)
              ? { sccDiscountFactor: milkSccDiscountFactor(sccForGrade) }
              : {}),
          },
        ];
      });
  const honeyRows = (raw: unknown): HoneyQualityView[] =>
    asArray(raw)
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const row = asRecord(entry);
        const id = str(row['id']);
        if (id === undefined) return [];
        const colony = colonyById.get(id);
        const withdrawal = asRecord(colony?.['miteDynamics'])[
          'withdrawalUntilTick'
        ];
        const grade = row['grade'];
        return [
          {
            id,
            grade: typeof grade === 'string' ? grade : null,
            ...(typeof withdrawal === 'number' || withdrawal === null
              ? { withdrawalUntilTick: withdrawal as number | null }
              : {}),
          },
        ];
      });
  const eggs: EggQualityView[] = asArray(detail['eggs'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      const herd = herdById.get(herdId);
      const withdrawalTicks = asNumber(
        asRecord(herd?.['withdrawal'])['ticksRemaining'],
      );
      return [
        {
          herdId,
          availableEggs: numberOr(row['availableEggs'], 0),
          ...(withdrawalTicks === undefined ? {} : { withdrawalTicks }),
        },
      ];
    });
  const dairyTanks = dairyRows(quality['dairyTanks']);
  const dairy = dairyRows(detail['dairy']);
  const apiaryGrades = honeyRows(quality['apiaryGrades']);
  const honey = honeyRows(detail['honey']);
  const enablingTool =
    str(quality['enablingTool']) ?? str(detail['enablingTool']);
  const welfareRaw =
    record['welfareCertification'] === null
      ? undefined
      : record['welfareCertification'];
  const grassFedRaw =
    record['grassFedCertification'] === null
      ? undefined
      : record['grassFedCertification'];
  if (
    dairyTanks.length +
      dairy.length +
      apiaryGrades.length +
      honey.length +
      eggs.length ===
      0 &&
    welfareRaw === undefined &&
    grassFedRaw === undefined
  ) {
    return undefined;
  }
  return {
    dairyTanks,
    apiaryGrades,
    dairy,
    eggs,
    honey,
    ...(welfareRaw === undefined
      ? {}
      : { welfare: bounded(welfareRaw) as WelfareCertificationView }),
    ...(grassFedRaw === undefined
      ? {}
      : { grassFed: bounded(grassFedRaw) as GrassFedCertificationView }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

/** Poultry next-step chips plus the flocks and lifecycle batches behind them. */
function poultryDeskView(record: UnknownRecord): PoultryDeskView | undefined {
  const nextActions: PoultryNextActionView[] = asArray(
    record['poultryNextActions'],
  )
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      const message = str(row['message']);
      const enablingTool = str(row['enablingTool']);
      if (
        id === undefined ||
        message === undefined ||
        enablingTool === undefined
      )
        return [];
      return [
        {
          id,
          kind: str(row['kind']) ?? 'event',
          message,
          severity: str(row['severity']) ?? 'low',
          enablingTool,
        },
      ];
    });
  const flocks: PoultryFlockView[] = asArray(record['herds'])
    .map(asRecord)
    .flatMap((herd) => {
      const herdId = str(herd['id']);
      const speciesId = str(herd['speciesId']);
      if (
        herdId === undefined ||
        (speciesId !== 'layer' && speciesId !== 'broiler')
      ) {
        return [];
      }
      const detail = asRecord(herd['detail']);
      const batches = asArray(
        detail['poultryBatches'] ?? herd['poultryBatches'],
      )
        .slice(0, MAX_DESK_ARRAY)
        .map(
          (batch) =>
            pick(batch, POULTRY_BATCH_KEYS) as unknown as PoultryBatchView,
        )
        .filter((batch) => typeof batch.id === 'string');
      const eggLay = detail['eggLay'] ?? herd['eggLay'];
      const flock = detail['flock'] ?? herd['flock'];
      const eggLayRow = asRecord(eggLay);
      const flockRow = asRecord(flock);
      const birdsByKind: Record<string, number> = {};
      for (const batch of batches) {
        birdsByKind[batch.kind] =
          (birdsByKind[batch.kind] ?? 0) + batch.birdCount;
      }
      const totalBirds = batches.reduce(
        (total, batch) => total + batch.birdCount,
        0,
      );
      const healthPct = asNumber(herd['healthPct']);
      const layingHead = asNumber(eggLayRow['layingHead']);
      const layMultiplier = asNumber(eggLayRow['layMultiplier']);
      const uncollectedEggs = asNumber(eggLayRow['uncollectedEggs']);
      const daysToMolt = asNumber(flockRow['daysToMolt']);
      return [
        {
          herdId,
          speciesId,
          ...(eggLay === undefined ? {} : { eggLay: bounded(eggLay) }),
          ...(flock === undefined ? {} : { flock: bounded(flock) }),
          batches,
          summary: {
            totalBirds,
            birdsByKind,
            ...(healthPct === undefined ? {} : { healthPct }),
            ...(layingHead === undefined ? {} : { layingHead }),
            ...(layMultiplier === undefined ? {} : { layMultiplier }),
            ...(uncollectedEggs === undefined ? {} : { uncollectedEggs }),
            ...(daysToMolt === undefined ? {} : { daysToMolt }),
          },
        },
      ];
    })
    .slice(0, MAX_DESK_ARRAY);
  if (nextActions.length === 0 && flocks.length === 0) return undefined;
  return { nextActions, flocks };
}

/** Field-local weather outlooks, settled values beside the engine forecast. */
function fieldWeatherOutlooks(
  fields: readonly unknown[],
): FieldWeatherOutlookView[] {
  return fields.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const outlook = asRecord(asRecord(entry)['weatherOutlook']);
    const fieldId = str(outlook['fieldId']);
    if (fieldId === undefined) return [];
    const settled = asRecord(outlook['settled']);
    const forecast = asRecord(outlook['forecast']);
    const tMinC = asNumber(settled['tMinC']);
    const tMaxC = asNumber(settled['tMaxC']);
    const precipMm = asNumber(settled['precipMm']);
    const relativeHumidityPct = asNumber(settled['relativeHumidityPct']);
    if (
      tMinC === undefined ||
      tMaxC === undefined ||
      precipMm === undefined ||
      relativeHumidityPct === undefined
    ) {
      return [];
    }
    const band = forecast['band'];
    const convectiveCellIntensity = asNumber(
      outlook['convectiveCellIntensity'],
    );
    const convectiveCorrelation = asNumber(outlook['convectiveCorrelation']);
    return [
      {
        fieldId,
        day: numberOr(outlook['day'], 0),
        settled: { tMinC, tMaxC, precipMm, relativeHumidityPct },
        forecast: {
          basis: str(forecast['basis']) ?? 'advisory-forecast',
          settlementInput: forecast['settlementInput'] === true,
          tMinC: numberOr(forecast['tMinC'], 0),
          tMaxC: numberOr(forecast['tMaxC'], 0),
          precipMm: numberOr(forecast['precipMm'], 0),
          relativeHumidityPct: numberOr(forecast['relativeHumidityPct'], 0),
          ...(band === undefined
            ? {}
            : { band: bounded(band) as FieldForecastBandView }),
        },
        ...(convectiveCellIntensity === undefined
          ? {}
          : { convectiveCellIntensity }),
        ...(convectiveCorrelation === undefined
          ? {}
          : { convectiveCorrelation }),
        enablingTool: str(outlook['enablingTool']) ?? 'get_weather_forecast',
      },
    ];
  });
}

/** Per-field runoff, erosion, leaching and ponding rows the engine published. */
function fieldSoilBalanceViews(
  fields: readonly unknown[],
): FieldSoilBalanceView[] {
  return fields.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const field = asRecord(entry);
    const fieldId = str(field['id']);
    if (fieldId === undefined) return [];
    const picked = pick(field, SOIL_BALANCE_KEYS);
    return Object.keys(picked).length === 0
      ? []
      : [{ fieldId, ...picked } as FieldSoilBalanceView];
  });
}

/** Active beneficial releases per field, with the engine suppression factor. */
function beneficialReleaseViews(
  fields: readonly unknown[],
): BeneficialReleaseView[] {
  return fields
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const field = asRecord(entry);
      const fieldId = str(field['id']);
      if (fieldId === undefined) return [];
      return asArray(field['beneficialReleases']).flatMap((raw) => {
        const release = asRecord(raw);
        const id = str(release['id']);
        const beneficialId = str(release['beneficialId']);
        if (id === undefined || beneficialId === undefined) return [];
        const targetKind = str(release['targetKind']);
        const provenanceId = str(release['provenanceId']);
        const consumedLotId = str(release['consumedLotId']);
        const untilDay = release['untilDay'];
        return [
          {
            fieldId,
            id,
            beneficialId,
            targetPestIds: stringList(release['targetPestIds']),
            ...(targetKind === 'pest' || targetKind === 'disease'
              ? { targetKind }
              : {}),
            daysRemaining: numberOr(release['daysRemaining'], 0),
            ...(typeof untilDay === 'number' ? { untilDay } : {}),
            ...(release['windowTruncated'] === true
              ? { windowTruncated: true }
              : {}),
            suppression: numberOr(release['suppression'], 0),
            ...(provenanceId === undefined ? {} : { provenanceId }),
            ...(release['provisional'] === true ? { provisional: true } : {}),
            ...(consumedLotId === undefined ? {} : { consumedLotId }),
            enablingTool: str(release['enablingTool']) ?? 'release_beneficials',
          },
        ];
      });
    })
    .slice(0, MAX_DESK_ARRAY);
}

/** Per-field active-release cap accounting the beneficial desk can render. */
function beneficialCapViews(fields: readonly unknown[]): readonly {
  readonly fieldId: string;
  readonly active: number;
  readonly max: number;
  readonly remaining: number;
}[] {
  return fields.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const field = asRecord(entry);
    const fieldId = str(field['id']);
    const cap = asRecord(field['beneficialCap']);
    if (fieldId === undefined || cap['max'] === undefined) return [];
    return [
      {
        fieldId,
        active: numberOr(cap['active'], 0),
        max: numberOr(cap['max'], 0),
        remaining: numberOr(cap['remaining'], 0),
      },
    ];
  });
}

/** Strongest active release per field, when the engine published one. */
function strongestBeneficialViews(fields: readonly unknown[]): readonly {
  readonly fieldId: string;
  readonly id: string;
  readonly beneficialId: string;
  readonly efficacy: number;
  readonly targetPestIds: readonly string[];
}[] {
  return fields.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const field = asRecord(entry);
    const fieldId = str(field['id']);
    const strongest = asRecord(field['strongestBeneficialRelease']);
    const id = str(strongest['id']);
    const beneficialId = str(strongest['beneficialId']);
    if (fieldId === undefined || id === undefined || beneficialId === undefined)
      return [];
    return [
      {
        fieldId,
        id,
        beneficialId,
        efficacy: numberOr(strongest['efficacy'], 0),
        targetPestIds: stringList(strongest['targetPestIds']),
      },
    ];
  });
}

/** Active climate regime and extreme pack for the weather desk. */
function climateView(raw: unknown): ClimateDeskView | undefined {
  const climate = asRecord(raw);
  if (Object.keys(climate).length === 0) return undefined;
  const regime = asRecord(climate['regime']);
  const regimeId = str(regime['regimeId']);
  const packRows = asArray(climate['enabledExtremePack']);
  const enabledExtremePack = stringList(climate['enabledExtremePack']);
  return {
    ...(regimeId === undefined
      ? {}
      : {
          regime: {
            regimeId,
            kind: str(regime['kind']) ?? 'unknown',
            severity: numberOr(regime['severity'], 0),
            endsYearIndex: numberOr(regime['endsYearIndex'], 0),
            endsDay: numberOr(regime['endsDay'], 0),
          },
        }),
    enabledExtremePack,
    ...(exceedsDeskLimit(packRows, enabledExtremePack.length)
      ? { truncated: true }
      : {}),
  };
}

/** Forecast calibration summary for the market desk. */
function forecastCalibrationView(
  raw: unknown,
): ForecastCalibrationView | undefined {
  const forecast = asRecord(raw);
  if (Object.keys(forecast).length === 0) return undefined;
  const subjectRows = asArray(forecast['subjects']);
  const subjects = stringList(forecast['subjects']);
  return {
    basis: str(forecast['basis']) ?? 'advisory-forecast',
    settlementInput: forecast['settlementInput'] === true,
    subjects,
    count: numberOr(forecast['count'], subjects.length),
    resolvedCount: numberOr(forecast['resolvedCount'], 0),
    spreadPct: numberOr(forecast['spreadPct'], 0),
    enablingTool: str(forecast['enablingTool']) ?? 'get_forecast_calibration',
    ...(exceedsDeskLimit(subjectRows, subjects.length)
      ? { truncated: true }
      : {}),
  };
}

/** Yard upkeep backlog as the engine summarizes it. */
function upkeepView(raw: unknown): UpkeepDeskView | undefined {
  const upkeep = asRecord(raw);
  if (Object.keys(upkeep).length === 0) return undefined;
  const debtPointsByCategory = asRecord(upkeep['debtPointsByCategory']);
  const deferredItems = asArray(upkeep['deferredItems'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const item = asRecord(entry);
      const id = str(item['id']);
      const kind = str(item['kind']);
      const category = str(item['category']);
      if (id === undefined || kind === undefined || category === undefined) {
        return [];
      }
      return [
        {
          id,
          kind,
          category,
          ...(typeof item['dueStartDay'] === 'number'
            ? { dueStartDay: item['dueStartDay'] }
            : {}),
          ...(typeof item['dueEndDay'] === 'number'
            ? { dueEndDay: item['dueEndDay'] }
            : {}),
          ...(typeof item['deferredFromDay'] === 'number'
            ? { deferredFromDay: item['deferredFromDay'] }
            : {}),
          ...(typeof item['debtPoints'] === 'number'
            ? { debtPoints: item['debtPoints'] }
            : {}),
          ...(typeof item['consequenceIfDeferred'] === 'string'
            ? { consequenceIfDeferred: item['consequenceIfDeferred'] }
            : {}),
        },
      ];
    });
  return {
    itemCount: numberOr(upkeep['itemCount'], 0),
    dueCount: numberOr(upkeep['dueCount'], 0),
    deferredCount: numberOr(upkeep['deferredCount'], 0),
    debtProxyCents: numberOr(upkeep['debtProxyCents'], 0),
    ...(deferredItems.length === 0 ? {} : { deferredItems }),
    ...(typeof upkeep['debtPoints'] === 'number'
      ? { debtPoints: upkeep['debtPoints'] }
      : {}),
    ...(Object.keys(debtPointsByCategory).length === 0
      ? {}
      : {
          debtPointsByCategory: Object.fromEntries(
            Object.entries(debtPointsByCategory).filter(
              (entry): entry is [string, number] =>
                typeof entry[1] === 'number',
            ),
          ),
        }),
    ...(typeof upkeep['assetHaircutPct'] === 'number'
      ? { assetHaircutPct: upkeep['assetHaircutPct'] }
      : {}),
    ...(typeof upkeep['haircutPerDebtPoint'] === 'number'
      ? { haircutPerDebtPoint: upkeep['haircutPerDebtPoint'] }
      : {}),
    ...(typeof upkeep['accrualCentsYtd'] === 'number'
      ? { accrualCentsYtd: upkeep['accrualCentsYtd'] }
      : {}),
    ...(typeof upkeep['accrualCapCents'] === 'number'
      ? { accrualCapCents: upkeep['accrualCapCents'] }
      : {}),
    ...(typeof upkeep['nextAccrualCents'] === 'number'
      ? { nextAccrualCents: upkeep['nextAccrualCents'] }
      : {}),
    enablingTool: str(upkeep['enablingTool']) ?? 'get_upkeep',
  };
}

/** Security camera coverage derived from automation assets. */
function securityView(raw: unknown): SecurityDeskView | undefined {
  const security = asRecord(raw);
  if (Object.keys(security).length === 0) return undefined;
  return {
    cameraCount: numberOr(security['cameraCount'], 0),
    wornCameraCount: numberOr(security['wornCameraCount'], 0),
    coverageLost: security['coverageLost'] === true,
    enablingTool: str(security['enablingTool']) ?? 'service_automation',
  };
}

/**
 * Typed security status forwarded from the engine's `securityStatusView`:
 * installed controls, patrol cover, power, camera wear and the per-factor
 * theft deterrence breakdown. Absent inputs stay absent, never zero.
 */
function securityStatusView(raw: unknown): SecurityStatusView | undefined {
  const status = asRecord(raw);
  if (Object.keys(status).length === 0) return undefined;
  const factors = asRecord(status['theftDeterrenceFactors']);
  const cameraShare = asNumber(factors['cameraShare']);
  const controlShare = asNumber(factors['controlShare']);
  const patrolShare = asNumber(factors['patrolShare']);
  const exposureShare = asNumber(factors['exposureShare']);
  const rawFactor = asNumber(factors['rawFactor']);
  const factor = asNumber(factors['factor']);
  const controls = asArray(status['controls'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const control = asRecord(entry);
      const id = str(control['id']);
      if (id === undefined) return [];
      return [
        {
          id,
          siteId: str(control['siteId']) ?? 'yard',
          controlId: str(control['controlId']) ?? 'control',
          label:
            str(control['label']) ?? str(control['controlId']) ?? 'control',
          coverage: numberOr(control['coverage'], 0),
          powerRequired: control['powerRequired'] === true,
          powered: control['powered'] === true,
          persistenceDays: numberOr(control['persistenceDays'], 0),
          daysRemaining: numberOr(control['daysRemaining'], 0),
          conditionPct: numberOr(control['conditionPct'], 0),
        },
      ];
    });
  const safetyCameras = asArray(status['securityCameras'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const camera = asRecord(entry);
      const id = str(camera['id']);
      if (id === undefined) return [];
      return [
        {
          id,
          conditionPct: numberOr(camera['conditionPct'], 0),
          powered: camera['powered'] === true,
        },
      ];
    });
  return {
    controls,
    openAlarms: numberOr(status['openAlarms'], 0),
    theftDeterrenceFactor: numberOr(
      status['theftDeterrenceFactor'],
      factor ?? 1,
    ),
    ...(cameraShare === undefined ||
    controlShare === undefined ||
    patrolShare === undefined ||
    exposureShare === undefined ||
    rawFactor === undefined ||
    factor === undefined
      ? {}
      : {
          theftDeterrenceFactors: {
            cameraShare,
            controlShare,
            patrolShare,
            exposureShare,
            rawFactor,
            factor,
            floorApplied: factors['floorApplied'] === true,
          },
        }),
    theftExposureFactor: numberOr(status['theftExposureFactor'], 1),
    failedPerimeterAssetIds: stringList(status['failedPerimeterAssetIds']),
    powered: status['powered'] === true,
    patrolDaysRemaining: numberOr(status['patrolDaysRemaining'], 0),
    securityCameras: safetyCameras,
  };
}

/** Crop mix the rotation checker reads. */
function rotationView(raw: unknown): RotationDeskView | undefined {
  const rotation = asRecord(raw);
  if (Object.keys(rotation).length === 0) return undefined;
  const cropRows = asArray(rotation['crops']);
  const crops = stringList(rotation['crops']);
  return {
    crops,
    fieldCount: numberOr(rotation['fieldCount'], 0),
    enablingTool: str(rotation['enablingTool']) ?? 'check_rotation',
    ...(exceedsDeskLimit(cropRows, crops.length) ? { truncated: true } : {}),
  };
}

/** Wagon-mixed ration condition per TMR lot. */
function tmrMixingView(raw: unknown): TmrMixingView | undefined {
  const tmr = asRecord(raw);
  if (Object.keys(tmr).length === 0) return undefined;
  const lotRows = asArray(tmr['lots']);
  const lots = lotRows.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const row = asRecord(entry);
    const lotId = str(row['lotId']);
    if (lotId === undefined) return [];
    return [
      {
        lotId,
        components: stringList(row['components']),
        grainSharePct: numberOr(row['grainSharePct'], 0),
        calibrationDebitPct: numberOr(row['calibrationDebitPct'], 0),
        frozenSilage: row['frozenSilage'] === true,
        soakedHay: row['soakedHay'] === true,
        waterFraction:
          typeof row['waterFraction'] === 'number'
            ? row['waterFraction']
            : null,
        temperatureC:
          typeof row['temperatureC'] === 'number' ? row['temperatureC'] : null,
        trafficOverride: row['trafficOverride'] === true,
      },
    ];
  });
  return {
    lotCount: numberOr(tmr['lotCount'], lots.length),
    frozenFeedCount: numberOr(tmr['frozenFeedCount'], 0),
    untrafficablePadCount: numberOr(tmr['untrafficablePadCount'], 0),
    lots,
    enablingTool: str(tmr['enablingTool']) ?? 'mix_tmr',
    ...(exceedsDeskLimit(lotRows, lots.length) ? { truncated: true } : {}),
  };
}

/** Quarantined feed lots with the bounded engine alerts naming them. */
function feedHazardView(raw: unknown): FeedHazardView | undefined {
  const hazard = asRecord(raw);
  if (Object.keys(hazard).length === 0) return undefined;
  const lotRows = asArray(hazard['quarantinedLotIds']);
  const quarantinedLotIds = stringList(hazard['quarantinedLotIds']);
  const enablingTool = str(hazard['enablingTool']);
  return {
    quarantinedLotIds,
    alerts: alertViews(hazard['alerts']),
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(exceedsDeskLimit(lotRows, quarantinedLotIds.length)
      ? { truncated: true }
      : {}),
  };
}

/** Procedure welfare score and sale multiplier per herd. */
function procedureViews(raw: unknown): HerdProcedureView[] {
  return asArray(raw)
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      return [
        {
          herdId,
          procedureScore: numberOr(row['procedureScore'], 0),
          procedureSaleMultiplier: numberOr(row['procedureSaleMultiplier'], 1),
          ...pickNumbers(row, [
            'cleanProcedures',
            'complicatedProcedures',
            'missedTasks',
          ]),
        },
      ];
    });
}

function buildDesks(
  record: UnknownRecord,
  state: ToolSession['run']['state'],
  seed: string,
  catalog: ToolSession['run']['catalog'],
): DeskViews {
  const views: Record<string, unknown> = {};
  const put = (key: string, value: unknown): void => {
    if (value !== undefined) views[key] = value;
  };
  const putBounded = (key: string, value: unknown): void => {
    if (value === undefined) return;
    const next = bounded(value);
    if (next !== undefined) views[key] = next;
  };
  putBounded('domainCoverage', domainCoverageView(state));
  put(
    'sales',
    salesView(record['sales'], state, asRecord(record['v6']), catalog),
  );
  put('storage', storageDeskView(record['storage'], asRecord(record['v6'])));
  put('contractor', contractorView(record['contractor']));
  const arena = competitorArenaSummary(state.competitors);
  put('competitors', {
    ...arena,
    bookedUnitsByOwner: arena.bookedUnitsByOwner.slice(0, MAX_DESK_ARRAY),
  } as CompetitorArenaSummaryView);
  put('quality', qualityDeskView(record));
  put('poultry', poultryDeskView(record));
  put(
    'manure',
    manureDeskView(
      record['manureReadiness'],
      asRecord(record['sales'])['disposal'],
      state,
      catalog,
    ),
  );
  put('valueAdded', valueAddedDeskView(record['valueAdded']));
  put('postharvest', postharvestDeskView(record['postharvest']));
  put('lender', lenderDeskView(record['lender'], state));
  put('ledger', ledgerDeskView(state));
  put('tax', taxDeskView(record['tax']));
  put('insurance', insuranceDeskView(record['insurance'], state));
  put('fsa', fsaDeskView(state));
  put('pasture', pastureDeskView(record, state));
  put(
    'herdWork',
    herdWorkDeskView(
      asRecord(record['v6'])['herdWork'],
      asRecord(record['v6']),
      record['tmrMixing'],
    ),
  );
  put('sprayerHygiene', sprayerHygieneView(record, state));
  put('seed', seedDeskView(state));
  put(
    'infrastructure',
    infrastructureDeskView(record['infrastructure'], asRecord(record['v6'])),
  );
  put('negotiation', negotiationDeskView(state));
  put(
    'landEnterprise',
    landEnterpriseDeskView(asRecord(record['v6'])['landEnterprise']),
  );
  put(
    'farmPlan',
    farmPlanDeskView(record['farmPlan'], record['domains'], state),
  );
  {
    const labourView = labourDeskView(record);
    const ppe = ppeStatus(state);
    put(
      'labour',
      labourView === undefined
        ? undefined
        : {
            ...labourView,
            ppe: {
              eligibleWorkers: ppe.eligibleWorkers,
              factor: ppe.factor,
              lines: ppe.lines,
            },
          },
    );
  }
  const infoNetwork = state.extendedSystems?.infoNetwork;
  const infoDate = { yearIndex: state.clock.yearIndex, day: state.clock.day };
  const activeInfoSubscriptions = activeSubscriptions(
    infoNetwork?.subscriptionRecords,
    infoDate,
  )
    .slice(0, MAX_DESK_ARRAY)
    .map((subscription) => ({
      subscriptionId: subscription.subscriptionId,
      kind: subscription.kind,
      startedYearIndex: subscription.startedAt.yearIndex,
      startedDay: subscription.startedAt.day,
      expiresYearIndex: subscription.expiresYearIndex,
      expiresDay: subscription.expiresDay,
      costCents: subscription.costCents,
      noiseMultiplier: subscription.noiseMultiplier,
      lagReductionDays: subscription.lagReductionDays,
    }));
  putBounded('information', {
    ...asRecord(record['info']),
    standing: standingRating({
      cashCents: state.finance.cashCents,
      debtCents: state.finance.debtCents,
      operatingLineCents: state.finance.operatingLineCents,
    }),
    ...(activeInfoSubscriptions.length === 0
      ? {}
      : { activeSubscriptions: activeInfoSubscriptions }),
    knowledgeFlags: knowledgeFlagReadouts(
      state.extendedSystems?.infoNetwork?.knowledgeFlags ?? [],
    ),
    eventOffers: eventOfferReadouts(
      state.extendedSystems?.infoNetwork?.knowledgeFlags ?? [],
    ),
    rumours: townBoardRumours(
      seed,
      state.clock.yearIndex,
      state.clock.day,
      state.market,
    ),
  });
  put('memory', memoryDeskView(state.memory));
  putBounded('protectedLand', record['protected']);
  {
    const financeView = financeDeskView(record['finance'], state);
    const environmentalQuality = asRecord(
      asRecord(record['externalities'])['environmentalQuality'],
    );
    put(
      'finance',
      financeView === undefined
        ? undefined
        : {
            ...financeView,
            ...(Object.keys(environmentalQuality).length === 0
              ? {}
              : { environmentalQuality: bounded(environmentalQuality) }),
            scoringPolicy: {
              version: SCORING_POLICY_VERSION,
              hash: SCORING_POLICY_HASH,
            },
          },
    );
  }
  put('carryover', carryoverDeskView(record['carryover']));
  for (const key of ['apiary', 'marketReport', 'ponds', 'readiness']) {
    putBounded(key, record[key]);
  }
  putBounded('waterRights', record['waterRights']);
  put('transplants', transplantDeskView(record['transplants']));
  const externalities = asRecord(record['externalities']);
  if (record['taskKindMinSkill'] !== undefined) {
    views['readiness'] = {
      ...asRecord(views['readiness']),
      taskKindMinSkill: bounded(record['taskKindMinSkill']),
    };
  }
  const community: Record<string, unknown> = {};
  for (const key of ['reputation', 'regulatorStanding', 'coop']) {
    if (record[key] === undefined) continue;
    community[key] = bounded(record[key]);
  }
  if (externalities['neighbours'] !== undefined) {
    // Join the persisted complaint count so the desk can show current state
    // beside the wind threshold that raises a drift complaint.
    const neighbourStateById = new Map(
      (state.neighbours ?? []).map(
        (neighbour) => [neighbour.id, neighbour] as const,
      ),
    );
    community['neighbours'] = asArray(externalities['neighbours'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => {
        const row = asRecord(entry);
        const id = str(row['id']);
        const live = id === undefined ? undefined : neighbourStateById.get(id);
        return {
          ...row,
          ...(live === undefined ? {} : { complaints: live.complaints }),
        };
      });
    community['complaintWindThresholdMs'] = DRIFT_MIN_WIND_MS;
  }
  if (externalities['community'] !== undefined) {
    community['standing'] = bounded(externalities['community']);
  }
  if (Object.keys(community).length > 0) views['community'] = community;
  const ecology: Record<string, unknown> = {};
  for (const key of ['wildlife', 'diversified']) {
    if (record[key] === undefined) continue;
    ecology[key] = bounded(record[key]);
  }
  if (Object.keys(ecology).length > 0) views['ecology'] = ecology;
  const choreView = asRecord(record['speciesChoreView']);
  if (choreView['chores'] !== undefined) {
    views['speciesChores'] = {
      due: numberOr(choreView['due'], 0),
      chores: list<SpeciesChoreView>(
        choreView['chores'],
        [
          'id',
          'choreId',
          'herdId',
          'message',
          'severity',
          'requires',
          'enablingTool',
          'dueDay',
        ],
        (entry) => typeof entry.id === 'string',
      ),
    };
  }
  const catalogue = asRecord(record['catalogues']);
  const optionCatalogue: Record<string, unknown> = {};
  for (const key of [
    'sensors',
    'agritourismOfferings',
    'parcels',
    'rentBand',
    'channels',
    'optionsContracts',
    'trainingSystems',
    'perennialCrops',
    'securityControls',
    'intercropProfiles',
    'ecosystemPrograms',
  ]) {
    if (catalogue[key] === undefined) continue;
    optionCatalogue[key] = bounded(catalogue[key]);
  }
  if (Object.keys(optionCatalogue).length > 0) {
    putBounded('catalogues', optionCatalogue);
  }
  const releases = beneficialReleaseViews(asArray(record['fields']));
  const capViews = beneficialCapViews(asArray(record['fields']));
  const strongestViews = strongestBeneficialViews(asArray(record['fields']));
  if (
    catalogue['beneficials'] !== undefined ||
    releases.length > 0 ||
    capViews.length > 0
  ) {
    views['beneficials'] = {
      ...(catalogue['beneficials'] === undefined
        ? {}
        : { profiles: bounded(catalogue['beneficials']) }),
      ...(typeof catalogue['maxActivePerField'] === 'number'
        ? { maxActivePerField: catalogue['maxActivePerField'] }
        : {}),
      ...(typeof catalogue['enablingTool'] === 'string'
        ? { enablingTool: catalogue['enablingTool'] }
        : {}),
      ...(releases.length === 0 ? {} : { releases }),
      ...(capViews.length === 0 ? {} : { fieldCaps: capViews }),
      ...(strongestViews.length === 0
        ? {}
        : { strongestByField: strongestViews }),
    };
  }
  putBounded('incidents', externalities['incidents']);
  putBounded('disaster', externalities['disaster']);
  putBounded('floodProtected', externalities['floodProtected']);
  put('activity', activityDeskView(record['activity']));
  put('logistics', logisticsDeskView(record));
  return views as unknown as DeskViews;
}

/** Bounded day activity: postings, named events and the current-day calls. */
function activityDeskView(raw: unknown): ActivityDeskView | undefined {
  const activity = asRecord(raw);
  if (Object.keys(activity).length === 0) return undefined;
  const postingRows = asArray(activity['postings']);
  const eventRows = asArray(activity['events']);
  const transcriptRows = asArray(activity['transcript']);
  const postings = postingRows.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const row = asRecord(entry);
    const id = str(row['id']);
    if (id === undefined) return [];
    return [
      {
        id,
        memo: str(row['memo']) ?? '',
        phase: str(row['phase']) ?? 'unknown',
        tick: numberOr(row['tick'], 0),
        entries: asArray(row['entries'])
          .slice(0, MAX_DESK_KEYS)
          .flatMap((line) => {
            const item = asRecord(line);
            const accountId = str(item['accountId']);
            if (accountId === undefined) return [];
            return [
              {
                accountId,
                direction: str(item['direction']) ?? 'debit',
                amountCents: numberOr(item['amountCents'], 0),
              },
            ];
          }),
      },
    ];
  });
  const events = eventRows.slice(0, MAX_DESK_ARRAY).flatMap((entry) => {
    const row = asRecord(entry);
    const id = str(row['id']);
    if (id === undefined) return [];
    const severity = str(row['severity']);
    return [
      {
        id,
        eventId: str(row['eventId']) ?? id,
        name: str(row['name']) ?? 'event',
        phase: str(row['phase']) ?? 'unknown',
        ...(severity === undefined ? {} : { severity }),
      },
    ];
  });
  const transcript = transcriptRows.slice(0, MAX_DESK_ARRAY).map((entry) => {
    const row = asRecord(entry);
    return {
      tick: numberOr(row['tick'], 0),
      phase: str(row['phase']) ?? 'unknown',
      round: numberOr(row['round'], 0),
      toolCalls: stringList(row['toolCalls']),
      errorCode: str(row['errorCode']) ?? null,
    };
  });
  return {
    postings,
    events,
    ...(transcript.length === 0 ? {} : { transcript }),
    postingCount: postingRows.length,
    eventCount: eventRows.length,
    ...(transcript.length === 0
      ? {}
      : { transcriptCount: transcriptRows.length }),
    ...(postingRows.length > postings.length ||
    eventRows.length > events.length ||
    transcriptRows.length > transcript.length
      ? { truncated: true }
      : {}),
  };
}

/**
 * Work-board counts. Field and work-order totals are the engine's own, and the
 * id list is bounded so it cannot grow with the farm.
 */
function logisticsDeskView(record: UnknownRecord): LogisticsDeskView {
  const logistics = asRecord(asRecord(record['v6'])['logistics']);
  const idRows = asArray(record['workOrderIds']);
  const workOrderIds = stringList(record['workOrderIds']);
  const enablingTool = str(logistics['enablingTool']);
  return {
    fieldCount: numberOr(record['fieldCount'], 0),
    workOrderCount: numberOr(record['workOrderCount'], 0),
    workOrderIds,
    ...(exceedsDeskLimit(idRows, workOrderIds.length)
      ? { workOrderIdsTruncated: true }
      : {}),
    queuedWorkOrders: numberOr(logistics['queuedWorkOrders'], 0),
    pausedWorkOrders: numberOr(logistics['pausedWorkOrders'], 0),
    pendingDeliveries: numberOr(logistics['pendingInputs'], 0),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

/**
 * Basis chips: which published ids are persisted settlement inputs and which
 * projections are advisory only. Id lists are bounded; the counts stay in the
 * observation's own arrays.
 */
function basisDisclosureView(
  record: UnknownRecord,
): BasisDisclosureView | undefined {
  const settlement = asRecord(record['settlementBasis']);
  const advisory = asRecord(record['advisoryProjection']);
  if (
    Object.keys(settlement).length === 0 &&
    Object.keys(advisory).length === 0
  ) {
    return undefined;
  }
  const idSlice = (raw: unknown): { ids: string[]; truncated: boolean } => {
    const rows = asArray(raw);
    const ids = stringList(raw);
    return { ids, truncated: exceedsDeskLimit(rows, ids.length) };
  };
  const persisted = idSlice(settlement['persistedIds']);
  const projections = idSlice(settlement['projectionIds']);
  const forecasts = idSlice(settlement['forecastIds']);
  const fieldIds = idSlice(advisory['fieldIds']);
  const herdIds = idSlice(advisory['herdIds']);
  const forecastFieldIds = idSlice(advisory['forecastFieldIds']);
  const note = scalar(advisory['note']);
  return {
    ...(Object.keys(settlement).length === 0
      ? {}
      : {
          settlement: {
            basis: str(settlement['basis']) ?? 'persisted-settlement-input',
            persistedIds: persisted.ids,
            projectionIds: projections.ids,
            forecastIds: forecasts.ids,
            projectionsExcludedFromSettlement:
              settlement['projectionsExcludedFromSettlement'] === true,
            ...(persisted.truncated ||
            projections.truncated ||
            forecasts.truncated
              ? { truncated: true }
              : {}),
          },
        }),
    ...(Object.keys(advisory).length === 0
      ? {}
      : {
          advisory: {
            basis: str(advisory['basis']) ?? 'advisory-projection',
            settlementInput: advisory['settlementInput'] === true,
            fieldIds: fieldIds.ids,
            herdIds: herdIds.ids,
            forecastFieldIds: forecastFieldIds.ids,
            note: typeof note === 'string' ? note : '',
            ...(fieldIds.truncated ||
            herdIds.truncated ||
            forecastFieldIds.truncated
              ? { truncated: true }
              : {}),
          },
        }),
  };
}

/** Active market-moving events with a bounded time-to-expiry. */
function marketEventViews(
  events: readonly {
    readonly id: string;
    readonly eventId: string;
    readonly name: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly startTick: number;
    readonly expiresAtTick: number;
    readonly affectedSystems: readonly string[];
  }[],
  nowTick: number,
  ticksPerDay: number,
  basePrices?: Readonly<Record<string, number>>,
): MarketEventView[] {
  return events
    .filter(
      (event) => event.startTick <= nowTick && event.expiresAtTick > nowTick,
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((event) => {
      const phasesRemaining = Math.max(0, event.expiresAtTick - nowTick);
      return {
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        severity: event.severity,
        magnitude: eventMagnitude(event.eventId, event.severity),
        ...(basePrices === undefined
          ? {}
          : {
              preSpikeCloseCents: Object.fromEntries(
                Object.entries(basePrices).slice(0, MAX_DESK_ARRAY),
              ),
            }),
        startDay: clockAtTick(event.startTick).day,
        ...(ticksPerDay <= 0
          ? {}
          : {
              phasesRemaining,
              expiresDay:
                phasesRemaining === 0
                  ? 0
                  : Math.ceil(phasesRemaining / ticksPerDay),
            }),
        affectedSystems: event.affectedSystems.slice(0, MAX_DESK_ARRAY),
      };
    });
}

/** Last few realized closes, newest last, bounded per crop. */
function recentClosesView(
  history: readonly {
    readonly yearIndex: number;
    readonly day: number;
    readonly pricesCents: Readonly<Record<string, number>>;
  }[],
  limit: number = MAX_DESK_ARRAY,
): MarketCloseView[] {
  return history.slice(-limit).map((close) => ({
    yearIndex: close.yearIndex,
    day: close.day,
    pricesCents: Object.fromEntries(
      Object.entries(close.pricesCents)
        .filter((entry) => Number.isFinite(entry[1]))
        .slice(0, MAX_DESK_KEYS),
    ),
  }));
}

/** Typed flower-enterprise budget from the bounded observation slice. */
function flowerEnterpriseView(raw: unknown): FlowerEnterpriseView | undefined {
  const flower = asRecord(raw);
  if (Object.keys(flower).length === 0) return undefined;
  const optionalNumbers = <K extends string>(
    row: UnknownRecord,
    keys: readonly K[],
  ): Partial<Record<K, number>> => {
    const out: Partial<Record<K, number>> = {};
    for (const key of keys) {
      const value = row[key];
      if (typeof value === 'number') out[key] = value;
    }
    return out;
  };
  const FLOWER_BUCKET_KEYS = [
    'gradingValueCents',
    'transplantCents',
    'protectedCents',
    'irrigationCents',
    'pollinationCents',
    'postharvestCents',
    'cutterCents',
    'seedCents',
    'fertilizerCents',
    'limeCents',
    'cropProtectionCents',
    'machineryCents',
  ] as const;
  const FLOWER_CROP_RATE_KEYS = [
    'costPerCutCents',
    'costPerBunchCents',
  ] as const;
  const FLOWER_TOTAL_RATE_KEYS = ['costPerCutCents'] as const;
  const byCrop = asArray(flower['byCrop'])
    .slice(0, MAX_DESK_ARRAY)
    .map((entry) => {
      const row = asRecord(entry);
      const costStack = asArray(row['costStack'])
        .slice(0, MAX_DESK_KEYS)
        .flatMap((line) => {
          const cost = asRecord(line);
          const label = str(cost['line']);
          if (label === undefined) return [];
          const ledgerPostingIds = stringList(cost['ledgerPostingIds']);
          const labourPostingKeys = stringList(cost['labourPostingKeys']);
          return [
            {
              line: label,
              amountCents: numberOr(cost['amountCents'], 0),
              ...(ledgerPostingIds.length === 0 ? {} : { ledgerPostingIds }),
              ...(labourPostingKeys.length === 0 ? {} : { labourPostingKeys }),
            },
          ];
        });
      const cuts = asArray(row['cuts'])
        .slice(0, MAX_DESK_ARRAY)
        .map((cut) => {
          const cutRow = asRecord(cut);
          return {
            cut: numberOr(cutRow['cut'], 0),
            bunches: numberOr(cutRow['bunches'], 0),
            revenueCents: numberOr(cutRow['revenueCents'], 0),
            costCents: numberOr(cutRow['costCents'], 0),
          };
        });
      return {
        cropId: str(row['cropId']) ?? 'flower',
        yearIndex: numberOr(row['yearIndex'], 0),
        revenueCents: numberOr(row['revenueCents'], 0),
        ...optionalNumbers(row, FLOWER_BUCKET_KEYS),
        labourCents: numberOr(row['labourCents'], 0),
        coolerCents: numberOr(row['coolerCents'], 0),
        packingCents: numberOr(row['packingCents'], 0),
        cullLossCents: numberOr(row['cullLossCents'], 0),
        costCents: numberOr(row['costCents'], 0),
        marginCents: numberOr(row['marginCents'], 0),
        cutCount: numberOr(row['cutCount'], 0),
        ...optionalNumbers(row, FLOWER_CROP_RATE_KEYS),
        bunchesOnHand: numberOr(row['bunchesOnHand'], 0),
        cullBunches: numberOr(row['cullBunches'], 0),
        cullSharePct: numberOr(row['cullSharePct'], 0),
        demandCapBunches: numberOr(row['demandCapBunches'], 0),
        settledBunches: numberOr(row['settledBunches'], 0),
        headroomBunches: numberOr(row['headroomBunches'], 0),
        costStack,
        ...(cuts.length === 0 ? {} : { cuts }),
      };
    });
  const enablingTools = asArray(flower['enablingTools'])
    .flatMap((tool) => {
      const text = str(tool);
      return text === undefined ? [] : [text];
    })
    .slice(0, MAX_DESK_KEYS);
  const gradeLadder = asArray(flower['gradeLadder'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const grade = str(row['grade']);
      if (grade === undefined) return [];
      return [{ grade, haircutPct: numberOr(row['haircutPct'], 0) }];
    });
  const cutLabour = asRecord(flower['flowerCutLabour']);
  const flowerCutLabour =
    Object.keys(cutLabour).length === 0
      ? undefined
      : {
          postings: numberOr(cutLabour['postings'], 0),
          hours: numberOr(cutLabour['hours'], 0),
          payCents: numberOr(cutLabour['payCents'], 0),
          heatExposed: numberOr(cutLabour['heatExposed'], 0),
        };
  return {
    revenueCents: numberOr(flower['revenueCents'], 0),
    ...optionalNumbers(flower, FLOWER_BUCKET_KEYS),
    labourCents: numberOr(flower['labourCents'], 0),
    ...(flowerCutLabour === undefined ? {} : { flowerCutLabour }),
    coolerCents: numberOr(flower['coolerCents'], 0),
    packingCents: numberOr(flower['packingCents'], 0),
    cullLossCents: numberOr(flower['cullLossCents'], 0),
    costCents: numberOr(flower['costCents'], 0),
    marginCents: numberOr(flower['marginCents'], 0),
    ...optionalNumbers(flower, FLOWER_TOTAL_RATE_KEYS),
    cullSharePct: numberOr(flower['cullSharePct'], 0),
    demandCapBunches: numberOr(flower['demandCapBunches'], 0),
    settledBunches: numberOr(flower['settledBunches'], 0),
    headroomBunches: numberOr(flower['headroomBunches'], 0),
    ...(enablingTools.length === 0 ? {} : { enablingTools }),
    ...(gradeLadder.length === 0 ? {} : { gradeLadder }),
    byCrop,
  };
}

/** Bounded flower cooler rows: capacity in bunches and the spoilage factor. */
const FLOWER_COOLER_KEYS = [
  'structureId',
  'assetId',
  'conditionPct',
  'failed',
  'capacityBunches',
  'heldBunches',
  'remainingBunches',
  'holdingTempC',
  'holdingRhPct',
  'spoilageFactor',
  'enablingTool',
] as const;

function flowerCoolerViews(raw: unknown): FlowerCoolerView[] | undefined {
  const rows = list<FlowerCoolerView>(
    raw,
    FLOWER_COOLER_KEYS,
    (entry) =>
      typeof entry.structureId === 'string' &&
      typeof entry.spoilageFactor === 'number',
  );
  return rows.length === 0 ? undefined : rows;
}

/** Bounded dryer asset view, paired with the persisted drying batch queue. */
function dryerAssetView(
  dryer: NonNullable<ToolSession['run']['state']['dryer']>,
): DryerAssetView {
  return {
    id: dryer.id,
    capacityBuPerHour: dryer.capacityBuPerHour,
    fuelLitresPerBu: dryer.fuelLitresPerBu,
    ...(dryer.conditionPct === undefined
      ? {}
      : { conditionPct: dryer.conditionPct }),
    ...(dryer.outOfService === true ? { outOfService: true } : {}),
    ...(dryer.airTemperatureC === undefined
      ? {}
      : { airTemperatureC: dryer.airTemperatureC }),
    maxAirTemperatureC: MAX_DRYING_AIR_TEMP_C,
    dryBeanMaxAirTemperatureC: DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
    ...(dryer.fuelGallonsAvailable === undefined
      ? {}
      : { fuelGallonsAvailable: dryer.fuelGallonsAvailable }),
    ...(dryer.fullResaleValueCents === undefined
      ? {}
      : { fullResaleValueCents: dryer.fullResaleValueCents }),
  };
}

/** Bounded view of the persisted drying batch queue, oldest first. */
function dryingBatchViews(
  batches: NonNullable<ToolSession['run']['state']['dryingBatches']>,
): DryingBatchView[] {
  return batches.slice(0, MAX_DESK_ARRAY).map((batch, index) => ({
    position: index + 1,
    batchId: batch.batchId,
    lotId: batch.lotId,
    status: batch.status,
    startMoisturePct: batch.startMoisturePct,
    targetMoisturePct: batch.targetMoisturePct,
    hours: batch.hours,
    fuelUsedL: batch.fuelUsedL,
  }));
}

/** Dealer catalog rows for the shop browser; null catalog values are omitted. */
function dealerMachineViews(
  machines: ToolSession['run']['catalog']['equipment']['machines'],
): DealerMachineView[] {
  return machines.slice(0, MAX_DESK_ARRAY).map((machine) => ({
    id: machine.id,
    name: machine.name,
    kind: machine.kind,
    tier: machine.tier,
    ...(typeof machine.power_hp === 'number'
      ? { powerHp: machine.power_hp }
      : {}),
    ...(typeof machine.required_power_hp === 'number'
      ? { requiredPowerHp: machine.required_power_hp }
      : {}),
    ...(typeof machine.working_width_m === 'number'
      ? { workingWidthM: machine.working_width_m }
      : {}),
    ...(typeof machine.working_speed_kph === 'number'
      ? { workingSpeedKph: machine.working_speed_kph }
      : {}),
    ...(typeof machine.acres_per_hour === 'number'
      ? { acresPerHour: machine.acres_per_hour }
      : {}),
    ...(typeof machine.fuel_l_per_hour === 'number'
      ? { fuelLPerHour: machine.fuel_l_per_hour }
      : {}),
    ...(typeof machine.grain_tank_bu === 'number'
      ? { grainTankBu: machine.grain_tank_bu }
      : {}),
    ...(typeof machine.payload_tons === 'number'
      ? { payloadTons: machine.payload_tons }
      : {}),
    purchasePriceCents: machine.purchase_price_cents,
    ...(typeof machine.used_price_cents === 'number'
      ? {
          usedPriceCents: machine.used_price_cents,
          usedCondition: USED_MACHINE_CONDITION,
          usedEngineHours: USED_MACHINE_ENGINE_HOURS,
        }
      : {}),
    ...(typeof machine.lease_cents_per_month === 'number'
      ? {
          leaseCentsPerMonth: machine.lease_cents_per_month,
          leaseTermMonths: MACHINE_LEASE_MONTHS,
        }
      : {}),
    leadTimeDays: machine.lead_time_days,
    capabilities: machine.capabilities
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => entry.slice(0, MAX_DESK_STRING)),
    cropScope: machine.crop_scope
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => entry.slice(0, MAX_DESK_STRING)),
  }));
}

/** Yard diesel and machine reserve positions from the v6 fuel readout. */
function fuelDeskView(raw: unknown): FuelDeskView | undefined {
  const fuel = asRecord(raw);
  if (Object.keys(fuel).length === 0) return undefined;
  const machines = asArray(fuel['machines'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const machine = asRecord(entry);
      const machineId = str(machine['machineId']);
      if (machineId === undefined) return [];
      const alertCode = str(machine['alertCode']);
      return [
        {
          machineId,
          fuelL: numberOr(machine['fuelL'], 0),
          reserveL: numberOr(machine['reserveL'], 0),
          usableFuelL: numberOr(machine['usableFuelL'], 0),
          lowReserve: machine['lowReserve'] === true,
          ...(alertCode === undefined ? {} : { alertCode }),
        },
      ];
    });
  const yardCapacityL = fuel['yardCapacityL'];
  const quoteCentsPerL = fuel['quoteCentsPerL'];
  const deliveryFeeCentsPerL = fuel['deliveryFeeCentsPerL'];
  const elevatorPumpPremiumCentsPerL = fuel['elevatorPumpPremiumCentsPerL'];
  const bulkTiers = asArray(fuel['bulkTiers']).flatMap((entry) => {
    const tier = asRecord(entry);
    const minLitres = tier['minLitres'];
    const discountRate = tier['discountRate'];
    return typeof minLitres === 'number' && typeof discountRate === 'number'
      ? [{ minLitres, discountRate }]
      : [];
  });
  const enablingTool = str(fuel['enablingTool']);
  const pendingDeliveries = asArray(fuel['pendingDeliveries'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const item = asRecord(entry);
      const id = str(item['id']);
      if (id === undefined) return [];
      const quantity = asNumber(item['quantity']);
      const unit = str(item['unit']);
      const amountCents = asNumber(item['amountCents']);
      const supplierId = str(item['supplierId']);
      const inventoryLotId = str(item['inventoryLotId']);
      return [
        {
          id,
          dueYearIndex: numberOr(item['dueYearIndex'], 0),
          dueDay: numberOr(item['dueDay'], 0),
          ...(quantity === undefined ? {} : { quantity }),
          ...(unit === undefined ? {} : { unit }),
          ...(amountCents === undefined ? {} : { amountCents }),
          ...(supplierId === undefined ? {} : { supplierId }),
          ...(inventoryLotId === undefined ? {} : { inventoryLotId }),
        },
      ];
    });
  return {
    yardDieselL: numberOr(fuel['yardDieselL'], 0),
    ...(typeof yardCapacityL === 'number' ? { yardCapacityL } : {}),
    ...(typeof quoteCentsPerL === 'number' ? { quoteCentsPerL } : {}),
    ...(typeof deliveryFeeCentsPerL === 'number'
      ? { deliveryFeeCentsPerL }
      : {}),
    ...(typeof elevatorPumpPremiumCentsPerL === 'number'
      ? { elevatorPumpPremiumCentsPerL }
      : {}),
    ...(bulkTiers.length === 0 ? {} : { bulkTiers }),
    lowReserveCount: numberOr(fuel['lowReserveCount'], 0),
    machines,
    ...(pendingDeliveries.length === 0 ? {} : { pendingDeliveries }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

const FORAGE_LOT_KEYS = [
  'inventoryLotId',
  'fieldId',
  'cropId',
  'moisturePct',
  'qualityPct',
  'quantityKg',
  'valueCentsPerKg',
  'heatingRisk',
  'combustionRiskPct',
  'unsaleable',
  'storageId',
  'harvestedYearIndex',
  'harvestedDay',
  'testedRfv',
  'foragePriceFactor',
  'depleted',
] as const;

/**
 * Baled-forage lots with moisture, quality and combustion risk. The engine
 * lot is keyed by `id`, so it is mapped to `lotId` here; storage kind, its
 * published monthly-loss authority and days stored come from the persisted
 * lot record and the run clock.
 */
function forageLotsView(
  raw: unknown,
  clock: ToolSession['run']['state']['clock'],
  structures: readonly { readonly id: string }[] = [],
  state?: ToolSession['run']['state'],
): ForageLotView[] {
  const nowDay = clockRunDay(clock);
  return asArray(raw)
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const lot = asRecord(entry);
      const lotId = str(lot['id']);
      if (lotId === undefined) return [];
      const inventoryLotId = str(lot['inventoryLotId']);
      const inventoryLot =
        inventoryLotId === undefined || state === undefined
          ? undefined
          : state.inventory.find((item) => item.id === inventoryLotId);
      const grade = str(inventoryLot?.grade);
      const saleBlockedReason =
        inventoryLotId === undefined || state === undefined
          ? undefined
          : (forageLotSaleBlockReason(state, inventoryLotId) ?? undefined);
      const storageId = str(lot['storageId']);
      const storageKind =
        storageId !== undefined && isForageStorageId(storageId)
          ? storageId
          : undefined;
      const storage =
        storageKind === undefined ? undefined : FORAGE_STORAGE[storageKind];
      const storageStructure =
        storageKind === undefined
          ? undefined
          : structures.find((structure) => structure.id === storageKind);
      const harvestedYearIndex = scalar(lot['harvestedYearIndex']);
      const harvestedDay = scalar(lot['harvestedDay']);
      const daysStored =
        typeof harvestedYearIndex === 'number' &&
        typeof harvestedDay === 'number'
          ? Math.max(
              0,
              nowDay - absoluteRunDay(harvestedYearIndex, harvestedDay),
            )
          : undefined;
      return [
        {
          lotId,
          ...(pick(lot, FORAGE_LOT_KEYS) as unknown as Omit<
            ForageLotView,
            'lotId'
          >),
          ...(storage === undefined || storageKind === undefined
            ? {}
            : {
                storageLabel: storage.label,
                storageMonthlyLossPct: storage.monthlyLossPct,
                storageCapacityKg: FORAGE_STORAGE_CAPACITY_KG[storageKind],
              }),
          ...(storageStructure === undefined
            ? {}
            : { storageStructureId: storageStructure.id }),
          ...(daysStored === undefined ? {} : { daysStored }),
          ...(grade === undefined ? {} : { grade }),
          ...(saleBlockedReason === undefined ? {} : { saleBlockedReason }),
        },
      ];
    });
}

const FORAGE_WINDROW_KEYS = [
  'fieldId',
  'cropId',
  'status',
  'moisturePct',
  'qualityPct',
  'rainHits',
  'cutDay',
  'cutAcres',
  'daysCuring',
  'targetMoisturePct',
  'safeMoistureMinPct',
  'safeMoistureMaxPct',
  'moistureBandReason',
  'cureAdvice',
  'daysToBaleWindow',
  'rainRiskDays',
  'horizonDays',
] as const;

/** Curing windrows with the engine's moisture band and bale-window projection. */
function forageWindrowsView(raw: unknown): ForageWindrowView[] {
  return list<ForageWindrowView>(
    raw,
    FORAGE_WINDROW_KEYS,
    (entry) => typeof entry.fieldId === 'string',
  );
}

/** Published hay early-cut premium, rain haircut and mowing window. */
function foragePricingView(raw: unknown): {
  forageEarlyCutPremium?: number;
  forageRainPriceFactor?: number;
  forageCutWindow?: { canCut: boolean; detail: string };
} {
  const forage = asRecord(raw);
  const premium = forage['earlyCutPremium'];
  const rainFactor = forage['rainPriceFactor'];
  const cutWindow = asRecord(forage['cutWindow']);
  const canCut = cutWindow['canCut'];
  return {
    ...(typeof premium === 'number' && Number.isFinite(premium)
      ? { forageEarlyCutPremium: premium }
      : {}),
    ...(typeof rainFactor === 'number' && Number.isFinite(rainFactor)
      ? { forageRainPriceFactor: rainFactor }
      : {}),
    ...(typeof canCut === 'boolean'
      ? {
          forageCutWindow: {
            canCut,
            detail: str(cutWindow['detail']) ?? '',
          },
        }
      : {}),
  };
}

/** Delivery horizons (days ahead) for the futures curve board. */
const FUTURES_CURVE_HORIZONS = [30, 60, 90, 180] as const;
const MAX_FUTURES_CURVE_CROPS = 8;

/**
 * Forward futures quotes from the engine's own quote authority. The UI never
 * reimplements carry or seasonality; it only reads these numbers.
 */
function futuresCurveViews(
  market: ToolSession['run']['state']['market'],
  asOfDay: number,
  asOfYearIndex: number,
): FuturesCurveView[] {
  if (market === undefined) return [];
  const curves: FuturesCurveView[] = [];
  for (const [cropId, spot] of Object.entries(market.pricesCents)
    .filter((entry) => Number.isFinite(entry[1]) && entry[1] > 0)
    .sort((left, right) => left[0].localeCompare(right[0]))) {
    const points: {
      deliveryDay: number;
      daysAhead: number;
      quoteCents: number;
    }[] = [];
    for (const daysAhead of FUTURES_CURVE_HORIZONS) {
      const deliveryDay = ((asOfDay - 1 + daysAhead) % 365) + 1;
      const quoteCents = futuresQuoteCents(
        market,
        cropId,
        deliveryDay,
        asOfDay,
        asOfYearIndex,
        asOfYearIndex + Math.floor((asOfDay - 1 + daysAhead) / 365),
      );
      if (!(quoteCents > 0)) continue;
      points.push({
        deliveryDay,
        daysAhead,
        quoteCents: Math.round(quoteCents),
      });
    }
    if (points.length === 0) continue;
    curves.push({ cropId, spotCents: Math.round(spot), points });
    if (curves.length >= MAX_FUTURES_CURVE_CROPS) break;
  }
  return curves;
}

/** Pest profiles that apply to each field's standing crop, flagged provisional. */
function pestDeskView(
  fields: ToolSession['run']['state']['fields'],
  cropValueByCropId: ReadonlyMap<string, number>,
): PestDeskView {
  const profiles = Object.values(PEST_PROFILES);
  const labels = Object.entries(CROP_PROTECTION_LABELS)
    .slice(0, MAX_DESK_ARRAY)
    .map(([productId, label]) => {
      const product = protectionProductLabel(productId, label);
      return {
        productId,
        maxRateLPerAcre: label.maxRateLPerAcre,
        ...(label.annualMaxRateLPerAcre === undefined
          ? {}
          : { annualMaxRateLPerAcre: label.annualMaxRateLPerAcre }),
        maxWindMs: label.maxWindMs,
        maxWindMph: Math.round(product.maxWindMph * 10) / 10,
        phiDays: product.phiDays,
        reiHours: product.reiHours,
        rainfastHours: product.rainfastHours,
        bufferM: product.bufferM,
        ...(product.plantBackDays === undefined
          ? {}
          : { plantBackDays: product.plantBackDays }),
        ...(product.stageCutoffStage === undefined
          ? {}
          : { stageCutoffStage: product.stageCutoffStage }),
        ...(product.stageWindow === undefined
          ? {}
          : { stageWindow: [...product.stageWindow] }),
        ...(product.restrictedUse === undefined
          ? {}
          : { restrictedUse: product.restrictedUse }),
        bloomRestricted: label.bloomRestricted,
        ...(product.crops === undefined ? {} : { crops: [...product.crops] }),
        ...(product.minTemperatureF === undefined
          ? {}
          : { minTemperatureF: product.minTemperatureF }),
        ...(product.maxTemperatureF === undefined
          ? {}
          : { maxTemperatureF: product.maxTemperatureF }),
      };
    });
  return {
    labels,
    stageLadder: [...CROP_STAGE_LADDER],
    reiModes: [...REI_OVERRIDE_MODES],
    labelBasis:
      'provisional engine label magnitudes in application-constraints.ts',
    fieldPests: fields
      .flatMap((field) => {
        const stand = field.cropStand;
        if (stand === undefined) return [];
        const presentProfileIds = new Set<string>();
        for (const entry of field.scoutingHistory ?? []) {
          if (entry.treatment?.profileId !== undefined) {
            presentProfileIds.add(entry.treatment.profileId);
          }
        }
        const scoutedPressure = pestScoutingAccumulatedPressure(
          field.scoutingHistory ?? [],
        );
        if (scoutedPressure > 0) {
          const present = profileForCropState(
            stand.cropId,
            {
              weeds: scoutedPressure,
              insects: scoutedPressure,
              disease: scoutedPressure,
            },
            {
              ...(stand.stage === undefined ? {} : { stage: stand.stage }),
              includeProvisional: true,
            },
          );
          if (present !== undefined) presentProfileIds.add(present.id);
        }
        const rows = profiles
          .filter((profile) => (profile.cropIds ?? []).includes(stand.cropId))
          .filter(
            (profile) =>
              stand.stage === undefined ||
              profile.susceptibleStages === undefined ||
              profile.susceptibleStages.includes(stand.stage),
          )
          .slice(0, MAX_DESK_ARRAY)
          .map((profile) => ({
            profileId: profile.id,
            name: profile.name,
            kind: profile.kind,
            actionThreshold: profile.actionThreshold,
            maxYieldLossPct: profile.maxYieldLossPct,
            provisional: profile.provisional === true,
            treatmentCostCentsPerAcre: profile.treatmentCostCentsPerAcre,
            treatmentEfficacy: profile.treatmentEfficacy,
            ...(profile.susceptibleStages === undefined
              ? {}
              : { susceptibleStages: [...profile.susceptibleStages] }),
            degreeDayThreshold: profile.degreeDayThreshold,
            ...(profile.leafWetnessThresholdHours === undefined
              ? {}
              : {
                  leafWetnessThresholdHours: profile.leafWetnessThresholdHours,
                }),
            ...(presentProfileIds.has(profile.id) ? { present: true } : {}),
          }));
        const cropValue = cropValueByCropId.get(stand.cropId);
        const latestScout = (field.scoutingHistory ?? []).reduce<
          { readonly yearIndex: number; readonly day: number } | undefined
        >((best, entry) => {
          if (best === undefined) {
            return { yearIndex: entry.yearIndex, day: entry.day };
          }
          return entry.yearIndex * 365 + entry.day >
            best.yearIndex * 365 + best.day
            ? { yearIndex: entry.yearIndex, day: entry.day }
            : best;
        }, undefined);
        return rows.length === 0
          ? []
          : [
              {
                fieldId: field.id,
                cropId: stand.cropId,
                ...(cropValue === undefined
                  ? {}
                  : { cropValueCentsPerAcre: cropValue }),
                ...(stand.leafWetnessHours === undefined
                  ? {}
                  : { leafWetnessHours: stand.leafWetnessHours }),
                ...(stand.infectionPressure === undefined
                  ? {}
                  : { infectionPressure: stand.infectionPressure }),
                canopySusceptibility: canopySusceptibilityForStage(stand.stage),
                ...(stand.predictedFloweringDay === undefined
                  ? {}
                  : { predictedFloweringDay: stand.predictedFloweringDay }),
                ...(latestScout === undefined
                  ? {}
                  : {
                      lastScoutedYearIndex: latestScout.yearIndex,
                      lastScoutedDay: latestScout.day,
                    }),
                profiles: rows,
              },
            ];
      })
      .slice(0, MAX_DESK_ARRAY),
  };
}

export interface TurnContextInput {
  readonly session: ToolSession;
  readonly sessionView: SessionView;
  readonly turnId: string;
  readonly round: number;
  readonly phase: Phase;
  readonly maxRoundsPerPhase?: number;
}

/** Bounded per-machine detail; every field comes from persisted machine state. */
function machineView(
  machine: ToolSession['run']['state']['machinery']['machines'][number],
  catalogMachines: ReadonlyMap<
    string,
    ToolSession['run']['catalog']['equipment']['machines'][number]
  >,
  currentDayOrdinal: number,
  shop: ShopState,
  pausedOrderIds: readonly string[],
  asOf: {
    readonly seed: string;
    readonly yearIndex: number;
    readonly day: number;
  },
  sparePartsInStock: boolean,
): MachineView {
  const fuelTankL = machine.fuelTankL;
  const fuelCapacityL = machine.fuelCapacityL;
  const rawMachine = asRecord(machine);
  const calibration: MachineCalibrationView[] = Object.entries(
    machine.calibrationDays ?? {},
  )
    .filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    )
    .map(([kind, lastCalibratedDayOrdinal]) => {
      const intervalDays =
        CALIBRATION_INTERVAL_DAYS[
          kind as keyof typeof CALIBRATION_INTERVAL_DAYS
        ];
      const dueDayOrdinal =
        intervalDays === undefined
          ? undefined
          : lastCalibratedDayOrdinal + intervalDays;
      return {
        kind: kind.slice(0, MAX_DESK_STRING),
        lastCalibratedDayOrdinal,
        ...(intervalDays === undefined ? {} : { intervalDays }),
        ...(dueDayOrdinal === undefined ? {} : { dueDayOrdinal }),
        ...(dueDayOrdinal === undefined
          ? {}
          : { overdue: currentDayOrdinal >= dueDayOrdinal }),
      };
    })
    .slice(0, MAX_DESK_ARRAY);
  const equipment =
    machine.equipmentId === undefined
      ? undefined
      : catalogMachines.get(machine.equipmentId);
  const shopParts: MachinePartView[] = shop.parts
    .slice(0, MAX_DESK_ARRAY)
    .map((line) => {
      const profile = SHOP_PARTS[line.partId];
      return {
        partId: line.partId,
        label: profile?.label ?? line.partId,
        quantity: line.quantity,
        onHand: line.arrivesDay === null ? line.quantity : 0,
        inbound: line.arrivesDay === null ? 0 : line.quantity,
        ...(line.arrivesDay === null || line.arrivesDay === undefined
          ? {}
          : { arrivesDay: line.arrivesDay }),
        ...(line.arrivesDay === null ||
        line.arrivesDay === undefined ||
        line.arrivesYearIndex === undefined
          ? {}
          : { arrivesYearIndex: line.arrivesYearIndex }),
      };
    });
  const workshopJobs: MachineWorkshopJobView[] = shop.jobs
    .filter((job) => job.machineId === machine.machineId)
    .sort(
      (left, right) =>
        right.openedYearIndex * 365 +
        right.openedDay -
        (left.openedYearIndex * 365 + left.openedDay),
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((job) => ({
      jobId: job.id,
      kind: job.kind,
      complete: job.complete,
      quoteCents: job.quoteCents,
      labourHours: job.labourHours,
      conditionGain: job.conditionGain,
      readyDay: job.readyDay,
      readyYearIndex: job.readyYearIndex,
      openedDay: job.openedDay,
      openedYearIndex: job.openedYearIndex,
      ...(job.partId === undefined ? {} : { partId: job.partId }),
    }));
  const calibrationKinds: MachineCalibrationKindView[] = CALIBRATION_KINDS.map(
    (kind) => ({ kind, intervalDays: CALIBRATION_INTERVAL_DAYS[kind] }),
  );
  const auctionEstimate: MachineAuctionEstimateView | undefined =
    asOf.seed.length === 0 ||
    machine.machineId.length === 0 ||
    asOf.day < 1 ||
    asOf.day > 365
      ? undefined
      : (() => {
          const hammer = auctionRealisedGrossCents({
            bookCents: machineBookValueCents(machine),
            condition: machine.condition,
            engineHours: machine.engineHours ?? null,
            seed: asOf.seed,
            yearIndex: asOf.yearIndex,
            day: asOf.day,
            machineId: machine.machineId,
            ...(typeof rawMachine['acquisitionYearIndex'] === 'number'
              ? {
                  acquisitionYearIndex: rawMachine[
                    'acquisitionYearIndex'
                  ] as number,
                }
              : {}),
            ...(typeof rawMachine['acquisitionDay'] === 'number'
              ? { acquisitionDay: rawMachine['acquisitionDay'] as number }
              : {}),
          });
          const settlement = auctionSettlement(hammer.grossCents);
          return {
            bookCents: machineBookValueCents(machine),
            hammerCents: settlement.grossCents,
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            netCents: settlement.netCents,
            relistFeeCents: AUCTION_RELIST_COST_CENTS,
            noisePct: hammer.noisePct,
            marketDay: asOf.day,
            marketYearIndex: asOf.yearIndex,
          };
        })();
  const ageYears = machineAgeYearsAt(
    {
      engineHours: machine.engineHours ?? null,
      ...(typeof rawMachine['acquisitionYearIndex'] === 'number'
        ? {
            acquisitionYearIndex: rawMachine['acquisitionYearIndex'] as number,
          }
        : {}),
      ...(typeof rawMachine['acquisitionDay'] === 'number'
        ? { acquisitionDay: rawMachine['acquisitionDay'] as number }
        : {}),
    },
    { yearIndex: asOf.yearIndex, day: asOf.day },
  );
  const repairOptions: MachineRepairOptionView[] = [];
  if (machine.condition < 100) {
    const peakSeason = isPeakRepairSeason(asOf.day);
    for (const vendor of ['yard', 'dealer'] as const) {
      const partsInStock = vendor === 'yard' ? true : sparePartsInStock;
      for (const express of [false, true]) {
        const quote = machineRepairQuote({
          machine,
          conditionGain: 20,
          express,
          partsInStock,
          peakSeason,
          vendor,
        });
        repairOptions.push({
          vendor,
          express,
          conditionGainApplied: quote.conditionGainApplied,
          conditionAfter: quote.conditionAfter,
          partsCents: quote.partsCents,
          labourCents: quote.labourCents,
          totalCents: quote.totalCents,
          days: quote.days,
          resaleBeforeCents: quote.resaleBeforeCents,
          resaleAfterCents: quote.resaleAfterCents,
          valueGainCents: quote.valueGainCents,
          netNavCents: quote.netNavCents,
          partsInStock,
        });
      }
    }
  }
  const machineJobs = shop.jobs.filter(
    (job) => job.machineId === machine.machineId,
  );
  const completedJobs = machineJobs.filter((job) => job.complete);
  const completedRepairs = completedJobs.filter((job) => job.kind === 'repair');
  const completedServices = completedJobs.filter(
    (job) => job.kind === 'service',
  );
  const lastCompleted = completedJobs
    .slice()
    .sort(
      (left, right) =>
        right.readyYearIndex * 365 +
        right.readyDay -
        (left.readyYearIndex * 365 + left.readyDay),
    )[0];
  const repairHistory = {
    completedRepairs: completedRepairs.length,
    completedServices: completedServices.length,
    repairSpendCents: completedRepairs.reduce(
      (total, job) => total + job.quoteCents,
      0,
    ),
    openJobs: machineJobs.filter((job) => !job.complete).length,
    ...(lastCompleted === undefined
      ? {}
      : {
          lastCompletedDay: lastCompleted.readyDay,
          lastCompletedYearIndex: lastCompleted.readyYearIndex,
        }),
  };
  const coldStartRiskPct = asNumber(rawMachine['coldStartRiskPct']);
  const appliedWearMultiplier = asNumber(rawMachine['appliedWearMultiplier']);
  const coldExposureCount = asNumber(rawMachine['coldExposureCount']);
  const lastColdExposureDay = asNumber(rawMachine['lastColdExposureDay']);
  const lastColdExposureYearIndex = asNumber(
    rawMachine['lastColdExposureYearIndex'],
  );
  return {
    machineId: machine.machineId,
    name: equipment?.name ?? machine.equipmentId ?? machine.machineId,
    ...(machine.equipmentId === undefined
      ? {}
      : { equipmentId: machine.equipmentId }),
    ...(equipment === undefined
      ? {}
      : {
          tier: equipment.tier,
          kind: equipment.kind,
          mount: equipment.mount,
          ...(typeof equipment.power_hp === 'number'
            ? { powerHp: equipment.power_hp }
            : {}),
          ...(typeof equipment.required_power_hp === 'number'
            ? { requiredPowerHp: equipment.required_power_hp }
            : {}),
          ...(typeof equipment.working_width_m === 'number'
            ? { workingWidthM: equipment.working_width_m }
            : {}),
          ...(equipment.crop_scope.length === 0
            ? {}
            : {
                cropScope: equipment.crop_scope
                  .slice(0, MAX_DESK_ARRAY)
                  .map((entry) => entry.slice(0, MAX_DESK_STRING)),
              }),
          ...(typeof equipment.ratedLoadT === 'number'
            ? { ratedLoadT: equipment.ratedLoadT }
            : {}),
          ...(equipment.suitableConstructTasks === undefined
            ? {}
            : {
                suitableConstructTasks: equipment.suitableConstructTasks
                  .slice(0, MAX_DESK_ARRAY)
                  .map((entry) => entry.slice(0, MAX_DESK_STRING)),
              }),
          ...(typeof equipment.payload_tons === 'number'
            ? { payloadTons: equipment.payload_tons }
            : {}),
          ...(typeof equipment.working_speed_kph === 'number'
            ? { workingSpeedKph: equipment.working_speed_kph }
            : {}),
          ...(typeof equipment.acres_per_hour === 'number'
            ? { acresPerHour: equipment.acres_per_hour }
            : {}),
          ...(typeof equipment.fuel_l_per_hour === 'number'
            ? { fuelLPerHour: equipment.fuel_l_per_hour }
            : {}),
          ...(typeof equipment.lease_cents_per_month === 'number'
            ? { leaseCentsPerMonth: equipment.lease_cents_per_month }
            : {}),
          ...(typeof equipment.used_price_cents === 'number'
            ? { usedPriceCents: equipment.used_price_cents }
            : {}),
          ...(typeof equipment.implement_weight_kg === 'number'
            ? { implementWeightKg: equipment.implement_weight_kg }
            : {}),
        }),
    condition: machine.condition,
    ...(machine.engineHours === null || machine.engineHours === undefined
      ? {}
      : { engineHours: machine.engineHours }),
    ...(machine.lastServiceEngineHours === undefined
      ? {}
      : { lastServiceEngineHours: machine.lastServiceEngineHours }),
    ...(machine.maintenanceScheduled === true ? { serviceDue: true } : {}),
    // The engine owns both cadences; an hourmeter-less machine gets no
    // service clock rather than a fabricated zero.
    ...(machine.engineHours === null || machine.engineHours === undefined
      ? {}
      : {
          serviceIntervalHours: MACHINE_SERVICE_INTERVAL_HOURS,
          serviceDistanceKm: MACHINE_SERVICE_DISTANCE_KM,
          hoursUntilService: machineHoursUntilService(machine),
          nextServiceHours:
            machine.engineHours + machineHoursUntilService(machine),
        }),
    ...(machine.purchaseCostCents === undefined
      ? {}
      : { purchaseCostCents: machine.purchaseCostCents }),
    resaleValueCents: machine.resaleValueCents,
    ...(machine.fullConditionValueCents === undefined
      ? {}
      : { fullConditionValueCents: machine.fullConditionValueCents }),
    ...(machine.leased === true ? { leased: true } : {}),
    ...(machine.leaseExpiryDay === undefined
      ? {}
      : { leaseExpiryDay: machine.leaseExpiryDay }),
    ...(machine.leaseExpiryYearIndex === undefined
      ? {}
      : { leaseExpiryYearIndex: machine.leaseExpiryYearIndex }),
    ...(machine.outOfService === true ? { outOfService: true } : {}),
    ...(machine.repairTimeDays === undefined
      ? {}
      : { repairTimeDays: machine.repairTimeDays }),
    ...(machine.repairVendor === undefined
      ? {}
      : { repairVendor: machine.repairVendor }),
    ...(machine.attachmentId === undefined
      ? {}
      : { attachmentId: machine.attachmentId }),
    ...(machine.headerId === undefined ? {} : { headerId: machine.headerId }),
    ...(machine.configure?.installedOptions === undefined
      ? {}
      : {
          installedOptions: machine.configure.installedOptions
            .map((option) => option.slice(0, MAX_DESK_STRING))
            .slice(0, MAX_DESK_ARRAY),
        }),
    ...(machine.installedFieldId === undefined
      ? {}
      : { installedFieldId: machine.installedFieldId }),
    ...(machine.leadTimeDays === undefined
      ? {}
      : { leadTimeDays: machine.leadTimeDays }),
    ...(machine.availableDay === undefined
      ? {}
      : { availableDay: machine.availableDay }),
    ...(machine.availableYearIndex === undefined
      ? {}
      : { availableYearIndex: machine.availableYearIndex }),
    ...(machine.partsStatus === undefined
      ? {}
      : { partsStatus: machine.partsStatus }),
    ...(machine.workshopJobId === undefined
      ? {}
      : { workshopJobId: machine.workshopJobId }),
    ...(machine.expressRequested === true ? { expressRequested: true } : {}),
    ...(fuelTankL === undefined ? {} : { fuelTankL }),
    ...(fuelCapacityL === undefined ? {} : { fuelCapacityL }),
    ...(fuelTankL === undefined ||
    fuelCapacityL === undefined ||
    fuelCapacityL <= 0
      ? {}
      : { fuelPct: Math.round((fuelTankL / fuelCapacityL) * 1000) / 10 }),
    ...(machine.winterDiesel === true ? { winterDiesel: true } : {}),
    ...(machine.grainTankBu === undefined
      ? {}
      : { grainTankBu: machine.grainTankBu }),
    ...(machine.grainTankCapacityBu === undefined
      ? {}
      : { grainTankCapacityBu: machine.grainTankCapacityBu }),
    ...(machine.onLoanTo === undefined ? {} : { onLoanTo: machine.onLoanTo }),
    ...(machine.odometerKm === undefined
      ? {}
      : { odometerKm: machine.odometerKm }),
    ...(machine.laidUp === true ? { laidUp: true } : {}),
    ...(machine.layUpStructureId === undefined
      ? {}
      : { layUpStructureId: machine.layUpStructureId }),
    ...(machine.layUpYearIndex === undefined
      ? {}
      : { layUpYearIndex: machine.layUpYearIndex }),
    ...(machine.layUpThroughYearIndex === undefined
      ? {}
      : { layUpThroughYearIndex: machine.layUpThroughYearIndex }),
    ...(machine.floodSafe === true ? { floodSafe: true } : {}),
    ...(machine.floodProtectedThroughDay === undefined
      ? {}
      : { floodProtectedThroughDay: machine.floodProtectedThroughDay }),
    ...(machine.floodProtectedYearIndex === undefined
      ? {}
      : { floodProtectedYearIndex: machine.floodProtectedYearIndex }),
    ...(machine.lastFloodDamageEventId === undefined
      ? {}
      : { lastFloodDamageEventId: machine.lastFloodDamageEventId }),
    ...(machine.lastFloodDamageYearIndex === undefined
      ? {}
      : { lastFloodDamageYearIndex: machine.lastFloodDamageYearIndex }),
    ...(machine.orderedDay === undefined
      ? {}
      : { orderedDay: machine.orderedDay }),
    ...(machine.orderedYearIndex === undefined
      ? {}
      : { orderedYearIndex: machine.orderedYearIndex }),
    ...(machine.readyTick === undefined
      ? {}
      : { readyTick: machine.readyTick }),
    ...(machine.layUpDay === undefined ? {} : { layUpDay: machine.layUpDay }),
    ...(coldStartRiskPct === undefined ? {} : { coldStartRiskPct }),
    ...(appliedWearMultiplier === undefined ? {} : { appliedWearMultiplier }),
    ...(coldExposureCount === undefined ? {} : { coldExposureCount }),
    ...(lastColdExposureDay === undefined ? {} : { lastColdExposureDay }),
    ...(lastColdExposureYearIndex === undefined
      ? {}
      : { lastColdExposureYearIndex }),
    calibrationKinds,
    ...(shopParts.length === 0 ? {} : { parts: shopParts }),
    ...(workshopJobs.length === 0 ? {} : { workshopJobs }),
    ...(machineJobs.length === 0 ? {} : { repairHistory }),
    ...(pausedOrderIds.length === 0
      ? {}
      : {
          pausedWorkOrderIds: pausedOrderIds
            .slice(0, MAX_DESK_ARRAY)
            .map((id) => id.slice(0, MAX_DESK_STRING)),
        }),
    ...(auctionEstimate === undefined ? {} : { auctionEstimate }),
    ageYears,
    ...(typeof rawMachine['acquisitionDay'] === 'number'
      ? { acquiredDay: rawMachine['acquisitionDay'] as number }
      : {}),
    ...(typeof rawMachine['acquisitionYearIndex'] === 'number'
      ? { acquiredYearIndex: rawMachine['acquisitionYearIndex'] as number }
      : {}),
    ...(repairOptions.length === 0 ? {} : { repairOptions }),
    ...(calibration.length === 0 ? {} : { calibration }),
  };
}

/** Bounded field crop history; the diversity index mirrors the engine advisory. */
function fieldHistoryView(
  field: ToolSession['run']['state']['fields'][number],
  currentYearIndex: number,
): FieldHistoryView {
  const seasons = (field.fieldHistory ?? []).slice(-4).map((record) => ({
    cropId: record.cropId,
    yearIndex: record.yearIndex,
    ...(record.yieldPerAcre === undefined
      ? {}
      : { yieldPerAcre: record.yieldPerAcre }),
  }));
  const advisory = rotationDiversityAdvisory(field);
  const recordedYears = new Set(
    (field.fieldHistory ?? []).map((record) => record.yearIndex),
  );
  const firstYear = (field.fieldHistory ?? []).at(0)?.yearIndex;
  const latestYear = (field.fieldHistory ?? []).at(-1)?.yearIndex;
  const gapYears =
    firstYear === undefined || latestYear === undefined
      ? []
      : Array.from(
          { length: Math.max(0, latestYear - firstYear + 1) },
          (_, offset) => firstYear + offset,
        ).filter((year) => !recordedYears.has(year));
  const nextCrop = field.cropStand?.cropId;
  const rotation =
    nextCrop === undefined
      ? undefined
      : (() => {
          const verdict = rotationAcceptance({
            history: field.fieldHistory,
            cropId: nextCrop,
            currentYearIndex,
          });
          return {
            cropId: nextCrop,
            accepted: verdict.accepted,
            ...(verdict.rejected === true ? { rejected: true } : {}),
            yearsSince: verdict.yearsSince,
            requiredIntervalYears: verdict.requiredIntervalYears,
            consecutiveYears: verdict.consecutiveYears,
            penaltyFactor: verdict.penaltyFactor,
            reasons: verdict.reasons.slice(0, MAX_DESK_ARRAY),
            ...(verdict.advice === undefined ? {} : { advice: verdict.advice }),
            ...(verdict.waitUntilYearIndex === undefined
              ? {}
              : { waitUntilYearIndex: verdict.waitUntilYearIndex }),
            ...(verdict.alternativeCropId === undefined
              ? {}
              : { alternativeCropId: verdict.alternativeCropId }),
          };
        })();
  return {
    fieldId: field.id,
    seasons,
    distinctCrops: advisory.distinctCrops,
    ...(advisory.diversityIndex === undefined
      ? {}
      : { diversityIndex: advisory.diversityIndex }),
    ...(gapYears.length === 0 ? {} : { gapYears }),
    ...(rotation === undefined ? {} : { rotation }),
  };
}

/**
 * Zone quality entries as the Zone Board gauge reads them: finite numbers
 * only, sorted by zone id for a stable payload, rounded to three decimals and
 * bounded to the desk array cap.
 */
function zoneQualityMap(value: unknown): Record<string, number> | undefined {
  const entries = pipe(
    asRecord(value),
    remedaEntries(),
    filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    ),
    sort(([left], [right]) => left.localeCompare(right)),
    take(MAX_DESK_ARRAY),
    map(([id, quality]): [string, number] => [
      id,
      Math.round(quality * 1000) / 1000,
    ]),
    fromEntries(),
  );
  return Object.keys(entries).length === 0 ? undefined : entries;
}

/**
 * Rounded, bounded copy of the engine's day-close receipt. The engine owns
 * the means and the fallback decision; this only truncates the sample list
 * and rounds for display, never recomputing a channel or a quality.
 */
function dayCloseReceiptView(
  receipt: GridDayCloseReceipt,
): NonNullable<SpatialFieldView['dayClose']> {
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  return {
    cellsClosed: receipt.cellsClosed,
    channels: receipt.channels
      .slice(0, QUALITY_CHANNELS.length)
      .map((channel) => ({ id: channel.id, mean: round(channel.mean) })),
    thermalFallbackCells: receipt.thermalFallbackCells,
    gddWeight: round(receipt.gddWeight),
    zeroGdd: receipt.zeroGdd,
    sampledCells: receipt.sampledCells
      .slice(0, GRID_DAY_CLOSE_SAMPLES)
      .map((cell) => ({
        cellIndex: cell.cellIndex,
        qDay: round(cell.qDay),
        thermalFallback: cell.thermalFallback,
        channels: Object.fromEntries(
          Object.entries(cell.channels).map(([id, value]) => [
            id,
            round(value),
          ]),
        ),
      })),
  };
}

/**
 * Rounded, bounded copy of the engine's burn summary: totals plus one row
 * per zone. Counts are copied, never recomputed; `worstFactor` is rounded
 * for display only.
 */
function burnSummaryView(raw: unknown): SpatialBurnSummaryView | undefined {
  const source = asRecord(raw);
  const cells = asNumber(source['cells']);
  const burnedCells = asNumber(source['burnedCells']);
  if (cells === undefined || burnedCells === undefined) return undefined;
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  const byZone = asRecord(source['byZone']);
  return {
    cells,
    burnedCells,
    floorCells: asNumber(source['floorCells']) ?? 0,
    worstFactor: round(asNumber(source['worstFactor']) ?? 1),
    byZone: Object.entries(byZone)
      .flatMap(([zoneId, entry]): SpatialBurnZoneView[] => {
        const zone = asRecord(entry);
        const zoneCells = asNumber(zone['cells']);
        if (zoneCells === undefined) return [];
        return [
          {
            zoneId,
            cells: zoneCells,
            burnedCells: asNumber(zone['burnedCells']) ?? 0,
            floorCells: asNumber(zone['floorCells']) ?? 0,
            worstFactor: round(asNumber(zone['worstFactor']) ?? 1),
          },
        ];
      })
      .sort((left, right) => left.zoneId.localeCompare(right.zoneId))
      .slice(0, MAX_DESK_ARRAY),
  };
}

/** Requested per-acre rate of an application order, when it carries one. */
function requestedApplicationRate(
  order: RunState['workOrders'][number] | undefined,
): number | undefined {
  const effect = order?.effectData;
  if (effect === undefined) return undefined;
  if (effect.kind === 'spray_field') return effect.rateLPerAcre;
  if (effect.kind === 'fertilize_soil') return effect.rateLbPerAcre;
  return undefined;
}

/**
 * Recorded application passes per field from the engine's zone application
 * log, newest first and bounded. `appliedRate` is the engine's own effective
 * rate and `workedFraction` the share it was capped by; `wholeFieldRate` is
 * the requested rate spread over the whole field at the same total product,
 * so `parity` reports whether the worked cells received a whole-field pass's
 * concentration instead of assuming it.
 */
function applicationReceipts(
  state: RunState,
): Map<string, SpatialApplicationView[]> {
  const orders = new Map(
    state.workOrders.map((order) => [order.id, order] as const),
  );
  const byField = new Map<string, SpatialApplicationView[]>();
  for (const field of state.fields) {
    const logs = field.zoneApplicationLogs;
    if (logs === undefined) continue;
    const rows: SpatialApplicationView[] = [];
    for (const entries of Object.values(logs)) {
      for (const entry of entries) {
        const order = orders.get(entry.workOrderId);
        const requestedRate = requestedApplicationRate(order);
        const workedFraction = entry.workedFraction;
        const wholeFieldRate =
          requestedRate === undefined || workedFraction === undefined
            ? undefined
            : requestedRate * workedFraction;
        rows.push({
          orderId: entry.workOrderId,
          zoneId: entry.zoneId,
          productId: entry.productId,
          kind: entry.kind,
          rateUnit: entry.rateUnit,
          ...(requestedRate === undefined ? {} : { requestedRate }),
          appliedRate: entry.ratePerAcre,
          ...(workedFraction === undefined ? {} : { workedFraction }),
          ...(wholeFieldRate === undefined ? {} : { wholeFieldRate }),
          ...(wholeFieldRate === undefined
            ? {}
            : {
                parity:
                  Math.abs(entry.ratePerAcre - wholeFieldRate) <= 1e-6
                    ? ('match' as const)
                    : ('differs' as const),
              }),
          day: entry.day,
          yearIndex: entry.yearIndex,
        });
      }
    }
    if (rows.length === 0) continue;
    byField.set(
      field.id,
      rows
        .sort(
          (left, right) =>
            right.yearIndex - left.yearIndex ||
            right.day - left.day ||
            left.zoneId.localeCompare(right.zoneId) ||
            left.orderId.localeCompare(right.orderId),
        )
        .slice(0, MAX_DESK_ARRAY),
    );
  }
  return byField;
}

/**
 * True when a grid entry carries a complete raster. A partial entry (a test
 * stub or a field mid-allocation) still has geometry, but hashing or averaging
 * its layers would read undefined arrays, so those reads are skipped.
 */
function rasterComplete(field: unknown): boolean {
  const source = asRecord(field);
  const layers = asRecord(source['layers']);
  const running = asRecord(source['runningDayQ']);
  return (
    LAYER_NAMES.every((name) => layers[name] instanceof Float32Array) &&
    QUALITY_CHANNELS.every(
      (channel) => running[channel] instanceof Float32Array,
    ) &&
    source['tickWeight'] instanceof Float32Array &&
    source['tickWeightThermal'] instanceof Float32Array &&
    source['qDay'] instanceof Float32Array
  );
}

/** Field-wide mean per named soil layer, or undefined without a full raster. */
function layerMeansFor(field: unknown): Record<string, number> | undefined {
  const layers = asRecord(asRecord(field)['layers']);
  if (!LAYER_NAMES.every((name) => layers[name] instanceof Float32Array)) {
    return undefined;
  }
  const grid = field as Parameters<typeof fieldMean>[0];
  return Object.fromEntries(
    LAYER_NAMES.map((name) => [
      name,
      Math.round(fieldMean(grid, name) * 1000) / 1000,
    ]),
  );
}

/**
 * Bounded min/mean/max per named layer and quality channel from the live
 * rasters: one row per name, never a per-cell array. Means come from the
 * engine's `fieldMean`; the extent is the engine's `layerExtent`.
 */
function layerRangesFor(
  field: unknown,
): Record<string, { min: number; mean: number; max: number }> | undefined {
  const source = asRecord(field);
  const layers = asRecord(source['layers']);
  if (!LAYER_NAMES.every((name) => layers[name] instanceof Float32Array)) {
    return undefined;
  }
  const grid = field as Parameters<typeof fieldMean>[0];
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  const rows: Record<string, { min: number; mean: number; max: number }> = {};
  for (const name of LAYER_NAMES) {
    const extent = layerExtent(grid.layers[name]);
    rows[name] = {
      min: round(extent.min),
      mean: round(fieldMean(grid, name)),
      max: round(extent.max),
    };
  }
  return rows;
}

/** Rows, cells and strip ranges for one field's zones, from the live grid. */
function zoneStripRows(
  field: {
    readonly acres: number;
    readonly zones?: readonly { readonly id: string; readonly acres: number }[];
  },
  strips: Readonly<
    Record<
      string,
      readonly {
        readonly startRow: number;
        readonly startCol: number;
        readonly rows: number;
        readonly cols: number;
      }[]
    >
  >,
): {
  readonly rows: readonly Record<string, unknown>[];
  readonly zoneCells: number;
  readonly zoneRows: number;
} {
  const rows = (field.zones ?? []).map((zone) => {
    const zoneStrips = strips[zone.id] ?? [];
    const zoneRowCount = zoneStrips.reduce((sum, strip) => sum + strip.rows, 0);
    const cells = zoneStrips.reduce(
      (sum, strip) => sum + strip.rows * strip.cols,
      0,
    );
    return {
      zoneId: zone.id,
      acres: zone.acres,
      ...(field.acres > 0
        ? { sharePct: Math.round((zone.acres / field.acres) * 1000) / 10 }
        : {}),
      rows: zoneRowCount,
      cells,
      strips: zoneStrips.map((strip) => ({
        startRow: strip.startRow,
        startCol: strip.startCol,
        rows: strip.rows,
        cols: strip.cols,
      })),
      neutral: zoneRowCount === 0,
    };
  });
  return {
    rows,
    zoneCells: rows.reduce((sum, row) => sum + row.cells, 0),
    zoneRows: rows.reduce((sum, row) => sum + row.rows, 0),
  };
}

/**
 * Live grid telemetry from the run-scoped world. Reads the session's own grid
 * entries, the world's last tick stats and the settled quality seam; it never
 * re-derives LOD, quality or a cache version. The world's identity is its
 * roll-up cache scope because `GridWorld` carries no separate id.
 */
export function spatialView(session: ToolSession): SpatialView | undefined {
  const world = session.gridWorld;
  const cache = world.rollupCache;
  const byField = new Map<string, Record<string, unknown>>();
  const row = (fieldId: string): Record<string, unknown> => {
    const existing = byField.get(fieldId);
    if (existing !== undefined) return existing;
    const next: Record<string, unknown> = { fieldId };
    byField.set(fieldId, next);
    return next;
  };
  const storeEntries = [...world.store.values()];
  const entriesByField = new Map<string, (typeof storeEntries)[number]>();
  const liveChecksum = storeEntries.every((entry) =>
    rasterComplete(entry.field),
  )
    ? gridLiveChecksum(world)
    : undefined;
  for (const entry of storeEntries) {
    const fieldId = entry.field.grid.fieldId;
    entriesByField.set(fieldId, entry);
    const target = row(fieldId);
    target['cellM'] = entry.cellM;
    target['maxGridMB'] = entry.maxGridMB;
    target['cells'] = entry.field.grid.cells;
    target['checksum'] = entry.checksum;
    target['estimateMB'] =
      Math.round(gridMemoryMBForEstimate(entry.field.grid.cells) * 1000) / 1000;
    const means = layerMeansFor(entry.field);
    if (means !== undefined) target['layerMeans'] = means;
    const ranges = layerRangesFor(entry.field);
    if (ranges !== undefined) target['layerRanges'] = ranges;
    if (entry.lodWarning !== null) {
      target['lodDegraded'] = true;
      target['lodWarning'] = entry.lodWarning;
    }
    if (entry.lastNightClosed !== null) {
      target['lastNightClosed'] = entry.lastNightClosed;
    }
    if (entry.lastDayClose != null) {
      target['dayClose'] = dayCloseReceiptView(entry.lastDayClose);
    }
  }
  for (const stat of world.lastStats) {
    const target = row(stat.fieldId);
    if (target['cellM'] === undefined) target['cellM'] = stat.cellM;
    if (target['cells'] === undefined) target['cells'] = stat.cells;
    target['chunks'] = stat.chunks;
    target['lodDegraded'] = stat.lodDegraded;
    target['lodPhase'] = stat.phase;
    target['lastTickPhase'] = stat.phase;
    target['dirtyBefore'] = stat.dirtyBefore;
    target['closedChunks'] = stat.dirtyClosed;
    if (stat.dirtyChunkIds !== undefined) {
      target['dirtyChunkIds'] = [...stat.dirtyChunkIds]
        .sort((left, right) => left - right)
        .slice(0, MAX_DESK_ARRAY);
    }
    if (stat.closedChunkIds !== undefined) {
      target['closedChunkIds'] = [...stat.closedChunkIds]
        .sort((left, right) => left - right)
        .slice(0, MAX_DESK_ARRAY);
    }
    if (target['qDay'] === undefined) {
      target['qDay'] = stat.fieldQDay;
      target['qualitySource'] = 'last-tick';
    }
    if (target['checksum'] === undefined) target['checksum'] = stat.checksum;
    const zones = zoneQualityMap(stat.qDayByZone);
    if (zones !== undefined && target['qDayByZone'] === undefined) {
      target['qDayByZone'] = zones;
    }
    const nutrientZones = zoneQualityMap(stat.nutrientQByZone);
    if (nutrientZones !== undefined) target['nutrientQByZone'] = nutrientZones;
  }
  const settled = asRecord(session.run.state.gridQuality?.fields);
  for (const [fieldId, raw] of Object.entries(settled)) {
    const quality = asRecord(raw);
    const target = row(fieldId);
    const settledQDay = asNumber(quality['qDay']);
    if (settledQDay !== undefined) {
      target['qDay'] = settledQDay;
      target['qualitySource'] = 'settled';
    }
    const settledZones = zoneQualityMap(quality['qDayByZone']);
    if (settledZones !== undefined) target['qDayByZone'] = settledZones;
    const burn = burnSummaryView(quality['burn']);
    if (burn !== undefined) target['burn'] = burn;
    if (target['checksum'] === undefined) {
      const checksum = str(quality['checksum']);
      if (checksum !== undefined) target['checksum'] = checksum;
    }
    if (target['lastNightClosed'] === undefined) {
      const yearIndex = asNumber(quality['yearIndex']);
      const day = asNumber(quality['day']);
      if (yearIndex !== undefined && day !== undefined) {
        target['lastNightClosed'] = { yearIndex, day };
      }
    }
  }
  for (const field of session.run.state.fields) {
    const gridRef = field.gridRef;
    if (gridRef === undefined) continue;
    const target = row(field.id);
    target['requestedCellM'] = gridRef.cellM;
    target['widthCells'] = gridRef.widthCells;
    target['heightCells'] = gridRef.heightCells;
    target['chunkCells'] = gridRef.chunkCells;
    if (field.zones === undefined || field.zones.length === 0) continue;
    const entry = entriesByField.get(field.id);
    if (entry === undefined) {
      target['stripsUnavailable'] = 'no live grid for this field yet';
      continue;
    }
    const grid = asRecord(entry.field)['grid'] as
      | { readonly rows?: unknown; readonly cols?: unknown }
      | undefined;
    const rows = asNumber(grid?.rows);
    const cols = asNumber(grid?.cols);
    if (rows === undefined || cols === undefined || rows <= 0 || cols <= 0) {
      target['stripsUnavailable'] = 'grid geometry not published';
      continue;
    }
    try {
      const strips = zoneStripsForField(
        entry.field,
        field.acres,
        field.zones.map((zone) => ({ id: zone.id, acres: zone.acres })),
      );
      const allocation = zoneStripRows(field, strips);
      const headlandRows = rows - allocation.zoneRows;
      const fieldCells = rows * cols;
      target['zonesTotal'] = field.zones.length;
      target['zoneAcres'] = Object.fromEntries(
        field.zones
          .slice(0, MAX_DESK_ARRAY)
          .map((zone) => [zone.id, zone.acres]),
      );
      target['strips'] = allocation.rows.slice(0, MAX_DESK_ARRAY);
      target['stripsTruncated'] = allocation.rows.length > MAX_DESK_ARRAY;
      target['headlandRows'] = headlandRows;
      target['headlandCells'] = headlandRows * cols;
      target['fieldCells'] = fieldCells;
      target['stripsReconcile'] =
        allocation.zoneCells + headlandRows * cols === fieldCells;
    } catch (error) {
      target['stripsUnavailable'] =
        error instanceof Error ? error.message : 'strip allocation failed';
    }
  }
  for (const [fieldId, applications] of applicationReceipts(
    session.run.state,
  )) {
    row(fieldId)['applications'] = applications;
  }
  if (byField.size === 0) return undefined;
  const sortedFields = [...byField.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  );
  const fields = sortedFields
    .slice(0, MAX_DESK_ARRAY)
    .map(([, value]) => value as unknown as SpatialFieldView);
  const thresholds = spatialNutrientSprayThresholdTable();
  return {
    worldScope: cache.scope,
    cacheVersion: cache.version,
    cacheEntries: cache.entries.size,
    cacheBumps: cache.bumps,
    fieldsTotal: sortedFields.length,
    fieldsTruncated: sortedFields.length > MAX_DESK_ARRAY,
    ...(cache.lastBumpReason === null
      ? {}
      : { lastBumpReason: cache.lastBumpReason }),
    ...(liveChecksum === undefined
      ? {}
      : {
          liveChecksum,
          checksumCovers: `all ${LAYER_NAMES.length} named layers + ${QUALITY_CHANNELS.length} quality channels, plus both tick weights, the six running-day accumulators and the closed cells`,
        }),
    layers: [
      ...LAYER_NAMES.map((name) => ({
        name,
        channel: false,
        unit: LAYER_UNITS[name],
        status: DEFAULT_ADVANCED_LAYERS.includes(name)
          ? ('advanced' as const)
          : ('seed only' as const),
      })),
      ...QUALITY_CHANNELS.map((id) => ({
        name: id,
        channel: true,
        channelId: id,
        unit: LAYER_UNITS[QUALITY_LAYER[id]],
        status: 'advanced' as const,
      })),
    ],
    qualityChannels: QUALITY_CHANNELS.map((id) => ({
      id,
      layer: QUALITY_LAYER[id],
      weight: DEFAULT_SENSITIVITIES[id] ?? 0,
    })),
    estimateLayers: GRID_ESTIMATE_LAYERS,
    namedLayers: LAYER_NAMES.length + QUALITY_CHANNELS.length,
    coverageCaps: {
      runCap: WORK_ORDER_MASK_RUN_CAP,
      cellCap: WORK_ORDER_MASK_CELL_CAP,
    },
    burnThresholds: thresholds.map((threshold) => ({
      name: threshold.name,
      value: threshold.value,
      scope: threshold.scope,
    })),
    fields,
  };
}

/**
 * The engine's settled record of the previous day. Every row is copied from
 * `yesterday`; a field the observation omits stays absent rather than zero.
 */
export function nightCloseView(raw: unknown): NightCloseView | undefined {
  const source = asRecord(raw);
  const day = asNumber(source['day']);
  if (day === undefined) return undefined;
  const events = asArray(source['events'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const event = asRecord(entry);
      const id = str(event['id']);
      const name = str(event['name']);
      if (id === undefined || name === undefined) return [];
      const phase = str(event['phase']) ?? 'unknown';
      const severity = str(event['severity']);
      return [
        { id, name, phase, ...(severity === undefined ? {} : { severity }) },
      ];
    });
  const notices = asArray(source['notices'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry): NoticeView[] => {
      const notice = asRecord(entry);
      const id = str(notice['id']);
      const code = str(notice['code']);
      const rawMessage = notice['message'];
      const message =
        typeof rawMessage === 'string' && rawMessage.length > 0
          ? rawMessage.length > MAX_DESK_STRING
            ? `${rawMessage.slice(0, MAX_DESK_STRING)}…`
            : rawMessage
          : undefined;
      if (id === undefined || code === undefined || message === undefined) {
        return [];
      }
      const enablingTool = str(notice['enablingTool']);
      return [
        {
          id,
          code,
          message,
          day: numberOr(notice['day'], day),
          yearIndex: numberOr(notice['yearIndex'], 0),
          phase: str(notice['phase']) ?? 'unknown',
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const completed = list<NightCloseView['completedWorkOrders'][number]>(
    source['completedWorkOrders'],
    [
      'id',
      'operation',
      'fieldId',
      'acres',
      'areaRateAcH',
      'lastProgressHours',
      'cropId',
      'seedUnits',
      'seedUnit',
      'seedExpenseCents',
      'terminalTick',
      'terminalDay',
      'terminalPhase',
      'receiptId',
    ],
    (entry) => entry.id.length > 0,
  );
  const failed = list<NonNullable<NightCloseView['failedWorkOrders']>[number]>(
    source['failedWorkOrders'],
    ['id', 'operation', 'fieldId', 'reason'],
    (entry) => entry.id.length > 0,
  );
  const cancelled = list<
    NonNullable<NightCloseView['cancelledWorkOrders']>[number]
  >(
    source['cancelledWorkOrders'],
    ['id', 'operation', 'fieldId', 'reason'],
    (entry) => entry.id.length > 0,
  );
  const paused = list<NonNullable<NightCloseView['pausedWorkOrders']>[number]>(
    source['pausedWorkOrders'],
    ['id', 'operation', 'fieldId', 'status', 'reason'],
    (entry) => entry.id.length > 0,
  );
  const due = list<NonNullable<NightCloseView['dueYesterday']>[number]>(
    source['dueYesterday'],
    ['id', 'kind', 'dueDay', 'amountCents'],
    (entry) => entry.id.length > 0,
  );
  const harvests = list<
    NonNullable<NightCloseView['harvestsYesterday']>[number]
  >(
    source['harvestsYesterday'],
    ['cropId', 'bushels', 'acres', 'exposureLossBushels'],
    (entry) => entry.cropId.length > 0,
  );
  const settlementRows = asArray(source['settlementRows'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const postingId = str(row['postingId']);
      const category = str(row['category']);
      const memo = str(row['memo']);
      if (
        postingId === undefined ||
        category === undefined ||
        memo === undefined
      ) {
        return [];
      }
      if (
        ![
          'insurance',
          'payroll',
          'tax',
          'obligation',
          'upkeep',
          'interest',
        ].includes(category)
      ) {
        return [];
      }
      const onceKey = str(row['onceKey']);
      return [
        {
          postingId,
          category: category as NonNullable<
            NightCloseView['settlementRows']
          >[number]['category'],
          memo,
          paidCents: numberOr(row['paidCents'], 0),
          ...(onceKey === undefined ? {} : { onceKey }),
        },
      ];
    });
  const orderChanges = asArray(source['orderChanges'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const orderId = str(row['orderId']);
      const kind = str(row['kind']);
      if (orderId === undefined || kind === undefined) return [];
      if (
        ![
          'auto-resumed',
          'auto-cancelled',
          'cancelled',
          'paused',
          'completed',
          'priority-bump',
        ].includes(kind)
      ) {
        return [];
      }
      const detail = str(row['detail']);
      return [
        {
          orderId,
          kind: kind as NonNullable<
            NightCloseView['orderChanges']
          >[number]['kind'],
          ...(detail === undefined ? {} : { detail }),
        },
      ];
    });
  return {
    yearIndex: numberOr(source['yearIndex'], 0),
    day,
    postingCount: numberOr(source['postingCount'], 0),
    revenueCents: numberOr(source['revenueCents'], 0),
    expensesCents: numberOr(source['expensesCents'], 0),
    netCents: numberOr(source['netCents'], 0),
    events,
    notices,
    completedWorkOrders: completed,
    ...(failed.length === 0 ? {} : { failedWorkOrders: failed }),
    ...(cancelled.length === 0 ? {} : { cancelledWorkOrders: cancelled }),
    ...(paused.length === 0 ? {} : { pausedWorkOrders: paused }),
    ...(due.length === 0 ? {} : { dueYesterday: due }),
    ...(harvests.length === 0 ? {} : { harvestsYesterday: harvests }),
    ...(settlementRows.length === 0 ? {} : { settlementRows }),
    ...(orderChanges.length === 0 ? {} : { orderChanges }),
  };
}

/**
 * Standing guard state: identical-failure counts and phase locks per tool.
 * Counts and lock flags come straight from the dispatcher session; the
 * clearing phase is the engine clock's next phase, never a re-derived policy.
 */
export function guardStateView(
  session: ToolSession,
): GuardStateView | undefined {
  if (session.failureCounts.size === 0 && session.lockedCalls.size === 0) {
    return undefined;
  }
  const clearingPhase = advancePhase(session.run.state.clock).phase;
  const failuresByTool = new Map<string, number>();
  for (const [key, count] of session.failureCounts) {
    const tool = key.split(':', 1)[0] ?? key;
    failuresByTool.set(tool, Math.max(failuresByTool.get(tool) ?? 0, count));
  }
  const lockedTools = new Set(
    [...session.lockedCalls].map((key) => key.split(':', 1)[0] ?? key),
  );
  const locks = [...new Set([...failuresByTool.keys(), ...lockedTools])]
    .map((tool) => ({
      tool,
      failures: failuresByTool.get(tool) ?? 0,
      locked: lockedTools.has(tool),
      clearingPhase,
    }))
    .sort((left, right) => left.tool.localeCompare(right.tool));
  return locks.length === 0 ? undefined : { locks };
}

/**
 * Assembles the Farm Office desk views for one turn: the bounded projections
 * from the observation record plus the state-derived market, crop, weather,
 * pest and equipment desks. Every value is an engine value passed through.
 */
function turnDesks(input: {
  readonly record: UnknownRecord;
  readonly state: ToolSession['run']['state'];
  readonly seed: string;
  readonly weather: WeatherView;
  readonly flowerView: FlowerEnterpriseView | undefined;
  readonly catalog: ToolSession['run']['catalog'];
}): DeskViews {
  const { record, state, seed, weather, flowerView, catalog } = input;
  const v6 = asRecord(record['v6']);
  const rotation = rotationView(v6['rotation']);
  const perennialPayback = alertViews(record['perennialPayback']);
  const climate = climateView(record['climate']);
  const forecastCalibration = forecastCalibrationView(v6['forecast']);
  const cropValueByCropId = new Map<string, number>();
  for (const crop of catalog.crops.crops) {
    const cropValue = pestCropValueCentsPerAcre(crop);
    if (cropValue !== undefined) cropValueByCropId.set(crop.id, cropValue);
  }
  const flowerCooler = flowerCoolerViews(record['flowerCooler']);
  const spoilageByStructure = new Map(
    (flowerCooler ?? []).map((cooler) => [
      cooler.structureId,
      cooler.spoilageFactor,
    ]),
  );
  const baseDesks = buildDesks(record, state, seed, catalog);
  const seasonalCloses = recentClosesView(
    state.market?.closeHistory ?? [],
    MAX_SEASONAL_CLOSES,
  );
  const storageDesk = (() => {
    const storage = baseDesks.storage;
    if (storage === undefined) return undefined;
    return {
      ...storage,
      lots: storage.lots.map((lot) => {
        const spoilageFactor =
          lot.storageStructureId === undefined
            ? undefined
            : spoilageByStructure.get(lot.storageStructureId);
        return spoilageFactor === undefined ? lot : { ...lot, spoilageFactor };
      }),
    };
  })();
  return {
    ...baseDesks,
    ...(storageDesk === undefined ? {} : { storage: storageDesk }),
    ...(flowerCooler === undefined ? {} : { flowerCooler }),
    crop: {
      fieldHistory: state.fields
        .map((field) => fieldHistoryView(field, state.clock.yearIndex))
        .slice(0, MAX_DESK_ARRAY),
      ...(() => {
        const soilBalance = fieldSoilBalanceViews(asArray(record['fields']));
        return soilBalance.length === 0 ? {} : { soilBalance };
      })(),
      ...(rotation === undefined ? {} : { rotation }),
      ...(perennialPayback.length === 0 ? {} : { perennialPayback }),
    },
    weather: {
      ...weather,
      ...(climate === undefined ? {} : { climate }),
      fieldOutlooks: fieldWeatherOutlooks(asArray(record['fields'])),
    },
    market: {
      ...(forecastCalibration === undefined ? {} : { forecastCalibration }),
      events: marketEventViews(
        state.events,
        state.clock.ticks,
        4,
        state.market?.basePricesCents,
      ),
      recentCloses: recentClosesView(state.market?.closeHistory ?? []),
      ...(seasonalCloses.length > MAX_DESK_ARRAY ? { seasonalCloses } : {}),
      ...(state.market?.spikeMultiplier === undefined
        ? {}
        : { spikeMultiplier: state.market.spikeMultiplier }),
      futuresCurve: futuresCurveViews(
        state.market,
        state.clock.day,
        state.clock.yearIndex,
      ),
      ...(() => {
        const supplyShocks: SupplyShockView[] = (
          state.supplyShocks?.records ?? []
        )
          .filter((shock) => shock.status === 'active')
          .sort(
            (left, right) =>
              left.expiresYearIndex - right.expiresYearIndex ||
              left.expiresDay - right.expiresDay ||
              left.id.localeCompare(right.id),
          )
          .slice(0, MAX_DESK_ARRAY)
          .map((shock) => ({
            id: shock.id,
            shockId: shock.shockId,
            category: shock.category,
            severity: shock.severity,
            ...(shock.priceMultiplier === undefined
              ? {}
              : { priceMultiplier: shock.priceMultiplier }),
            ...(shock.rationingPct === undefined
              ? {}
              : { rationingPct: shock.rationingPct }),
            ...(shock.affectedProductIds === undefined
              ? {}
              : {
                  affectedProductIds: shock.affectedProductIds.slice(
                    0,
                    MAX_DESK_KEYS,
                  ),
                }),
            ...(shock.affectedProductCategories === undefined
              ? {}
              : {
                  affectedProductCategories:
                    shock.affectedProductCategories.slice(0, MAX_DESK_KEYS),
                }),
            expiresYearIndex: shock.expiresYearIndex,
            expiresDay: shock.expiresDay,
          }));
        return supplyShocks.length === 0 ? {} : { supplyShocks };
      })(),
    },
    ...(flowerView === undefined ? {} : { flowerEnterprise: flowerView }),
    pest: pestDeskView(state.fields, cropValueByCropId),
    equipment: {
      ...(state.dryer === undefined
        ? {}
        : { dryer: dryerAssetView(state.dryer) }),
      ...(state.dryingBatches === undefined || state.dryingBatches.length === 0
        ? {}
        : { dryingBatches: dryingBatchViews(state.dryingBatches) }),
      forageLots: forageLotsView(
        (
          state.extendedSystems?.forage as
            | { readonly lots?: unknown }
            | undefined
        )?.lots,
        state.clock,
        state.structures ?? [],
        state,
      ),
      forageWindrows: forageWindrowsView(
        asRecord(asRecord(record['v6'])['forage'])['windrows'],
      ),
      ...foragePricingView(asRecord(record['v6'])['forage']),
      ...(() => {
        const fuel = fuelDeskView(asRecord(record['v6'])['fuel']);
        return fuel === undefined ? {} : { fuel };
      })(),
      dealerMachines: dealerMachineViews(catalog.equipment.machines),
    },
  };
}

export function buildTurnContext(input: TurnContextInput): TurnContext {
  const state = input.session.run.state;
  // The run seed lets seeded-derived views (nursery night cold, weather
  // indices) publish an estimate; redactSeeds still strips it from the wire.
  const observation = redactSeeds(
    buildObservation(state, {
      seed: input.session.run.seed,
      catalog: input.session.run.catalog,
    }),
  );
  const record = asRecord(observation);
  const financeRecord = asRecord(record['finance']);
  const rounds = asRecord(record['rounds']);
  const max = input.maxRoundsPerPhase ?? PHASE_WINDOWS[input.phase].maxRounds;
  const used = asNumber(rounds['used']) ?? input.session.roundsUsed;
  const left = asNumber(rounds['left']) ?? Math.max(0, max - used);
  const navCents =
    asNumber(financeRecord['navCents']) ?? terminalNavCents(state, 'completed');
  const finance: FinanceView = {
    cashCents: asNumber(financeRecord['cashCents']) ?? state.finance.cashCents,
    debtCents: asNumber(financeRecord['debtCents']) ?? state.finance.debtCents,
    operatingLineCents:
      asNumber(financeRecord['operatingLineCents']) ??
      state.finance.operatingLineCents,
    navCents,
  };
  const tools: ToolView[] = listToolViews(input.session);
  const machineCatalog = new Map(
    input.session.run.catalog.equipment.machines.map((machine) => [
      machine.id,
      machine,
    ]),
  );
  const currentDayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const shop = shopFor(state);
  const sparePartsInStock = state.inventory.some(
    (lot) => lot.productId === 'spare-parts' && lot.quantity >= 1,
  );
  const machines = state.machinery.machines
    .map((machine) =>
      machineView(
        machine,
        machineCatalog,
        currentDayOrdinal,
        shop,
        pausedWorkOrderIdsForMachine(state.workOrders, machine.machineId),
        {
          seed: input.session.run.seed,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
        sparePartsInStock,
      ),
    )
    .sort((left, right) => left.name.localeCompare(right.name));
  const crewReadinessById = new Map(
    asArray(asRecord(record['readiness'])['crew'])
      .map(asRecord)
      .filter((entry) => typeof entry['workerId'] === 'string')
      .map((entry) => [entry['workerId'] as string, entry]),
  );
  const workers = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map((worker) => {
      const readiness = crewReadinessById.get(worker.id) ?? {};
      return {
        workerId: worker.id,
        name: `${worker.role} (${worker.id})`,
        role: worker.role,
        skill: worker.skill,
        wageCentsPerHour: worker.hourlyWageCents,
        fatigue: worker.fatigue,
        ...(worker.morale === undefined ? {} : { morale: worker.morale }),
        certifications: [...(worker.certifications ?? [])],
        ...(worker.timeOffDays === undefined
          ? {}
          : { timeOffDays: worker.timeOffDays }),
        ...(worker.injury === undefined ? {} : { injured: true }),
        ...(worker.injury === undefined
          ? {}
          : {
              injury: {
                kind: worker.injury.kind,
                severity: worker.injury.severity,
                daysRemaining: worker.injury.daysRemaining,
              },
            }),
        ...(worker.illness === undefined ? {} : { ill: true }),
        ...(worker.illness === undefined
          ? {}
          : {
              illness: { daysRemaining: worker.illness.daysRemaining },
            }),
        ...(readiness['specialty'] === undefined
          ? {}
          : { specialty: readiness['specialty'] }),
        ...(Array.isArray(readiness['qualifiedOperations'])
          ? {
              qualifiedOperations: readiness['qualifiedOperations'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(typeof readiness['hoursUsedToday'] === 'number'
          ? { hoursUsedToday: readiness['hoursUsedToday'] }
          : {}),
        ...(typeof readiness['shiftHours'] === 'number'
          ? { shiftHours: readiness['shiftHours'] }
          : {}),
        ...(typeof readiness['overtimeMultiplier'] === 'number'
          ? { overtimeMultiplier: readiness['overtimeMultiplier'] }
          : {}),
        ...(typeof readiness['noShowProb'] === 'number'
          ? { noShowProb: readiness['noShowProb'] }
          : {}),
        ...(typeof readiness['resignationRisk'] === 'number'
          ? { resignationRisk: readiness['resignationRisk'] }
          : {}),
        ...(typeof readiness['managerId'] === 'string'
          ? { managerId: readiness['managerId'] }
          : {}),
        ...(typeof readiness['payAccruedCents'] === 'number'
          ? { payAccruedCents: readiness['payAccruedCents'] }
          : {}),
        ...(typeof readiness['withheldPayCents'] === 'number'
          ? { withheldPayCents: readiness['withheldPayCents'] }
          : {}),
        ...(typeof readiness['withheldReason'] === 'string'
          ? { withheldReason: readiness['withheldReason'] }
          : {}),
        ...(typeof readiness['withheldTaskId'] === 'string' ||
        readiness['withheldTaskId'] === null
          ? {
              withheldTaskId: readiness['withheldTaskId'] as string | null,
            }
          : {}),
        ...(typeof readiness['withheldReleaseTool'] === 'string'
          ? { withheldReleaseTool: readiness['withheldReleaseTool'] }
          : {}),
        ...(typeof readiness['spanUsed'] === 'number'
          ? { spanUsed: readiness['spanUsed'] }
          : {}),
        ...(typeof readiness['spanLimit'] === 'number'
          ? { spanLimit: readiness['spanLimit'] }
          : {}),
        ...(typeof readiness['dutyStatus'] === 'string'
          ? { dutyStatus: readiness['dutyStatus'] }
          : {}),
        ...(typeof readiness['ppeEligible'] === 'boolean'
          ? { ppeEligible: readiness['ppeEligible'] }
          : {}),
        ...(typeof readiness['ppeFactor'] === 'number'
          ? { ppeFactor: readiness['ppeFactor'] }
          : {}),
        ...(typeof readiness['ppeStocked'] === 'boolean'
          ? { ppeStocked: readiness['ppeStocked'] }
          : {}),
        ...(typeof readiness['certAttempts'] === 'number'
          ? { certAttempts: readiness['certAttempts'] }
          : {}),
        ...(typeof readiness['nextAttemptDay'] === 'number' ||
        readiness['nextAttemptDay'] === null
          ? { nextAttemptDay: readiness['nextAttemptDay'] as number | null }
          : {}),
        ...(typeof readiness['spendLimitCents'] === 'number'
          ? { spendLimitCents: readiness['spendLimitCents'] }
          : {}),
        ...(Array.isArray(readiness['stockChoresQualified'])
          ? {
              stockChoresQualified: readiness['stockChoresQualified'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(typeof readiness['specialtyNote'] === 'string'
          ? { specialtyNote: readiness['specialtyNote'] }
          : {}),
        ...(typeof readiness['dutyCount'] === 'number'
          ? { dutyCount: readiness['dutyCount'] }
          : {}),
        ...(Array.isArray(readiness['overdueDutyIds'])
          ? {
              overdueDutyIds: readiness['overdueDutyIds'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(Array.isArray(readiness['blockedCapabilities'])
          ? {
              blockedCapabilities: readiness['blockedCapabilities'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(Array.isArray(readiness['alternatives'])
          ? {
              alternatives: readiness['alternatives'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(readiness['parlorQualified'] === true
          ? { parlorQualified: true }
          : {}),
        ...(typeof readiness['cdlExemptMiles'] === 'number'
          ? { cdlExemptMiles: readiness['cdlExemptMiles'] }
          : {}),
        ...(typeof readiness['payrollOverdueDays'] === 'number'
          ? { payrollOverdueDays: readiness['payrollOverdueDays'] }
          : {}),
        ...(typeof readiness['rampDaysRemaining'] === 'number'
          ? { rampDaysRemaining: readiness['rampDaysRemaining'] }
          : {}),
        ...(typeof readiness['nightExposureCount'] === 'number'
          ? { nightExposureCount: readiness['nightExposureCount'] }
          : {}),
        ...(readiness['flowerCutQualified'] === true
          ? { flowerCutQualified: true }
          : {}),
        ...(Array.isArray(readiness['qualifiedCareTasks'])
          ? {
              qualifiedCareTasks: readiness['qualifiedCareTasks'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(() => {
          const load = readiness['activeLoad'];
          if (load === null) return { activeLoad: null };
          const row = asRecord(load);
          const orderId = str(row['orderId']);
          if (orderId === undefined) return {};
          const usableFuelL = asNumber(row['usableFuelL']);
          const queueWaitHours = asNumber(row['queueWaitHours']);
          const queueIdleCostCents = asNumber(row['queueIdleCostCents']);
          return {
            activeLoad: {
              orderId,
              bushels: numberOr(row['bushels'], 0),
              weightLb: numberOr(row['weightLb'], 0),
              dest: str(row['dest']) ?? '',
              ...(usableFuelL === undefined ? {} : { usableFuelL }),
              ...(queueWaitHours === undefined ? {} : { queueWaitHours }),
              ...(queueIdleCostCents === undefined
                ? {}
                : { queueIdleCostCents }),
            },
          };
        })(),
        ...(Array.isArray(readiness['queuedHauls'])
          ? {
              queuedHauls: asArray(readiness['queuedHauls'])
                .slice(0, MAX_DESK_ARRAY)
                .flatMap((entry) => {
                  const row = asRecord(entry);
                  const orderId = str(row['orderId']);
                  if (orderId === undefined) return [];
                  return [
                    {
                      orderId,
                      bushels: numberOr(row['bushels'], 0),
                      dest: str(row['dest']) ?? '',
                      status: str(row['status']) ?? '',
                    },
                  ];
                }),
            }
          : {}),
        ...(Array.isArray(readiness['blockedHauls'])
          ? {
              blockedHauls: asArray(readiness['blockedHauls'])
                .slice(0, MAX_DESK_ARRAY)
                .flatMap((entry) => {
                  const row = asRecord(entry);
                  const orderId = str(row['orderId']);
                  if (orderId === undefined) return [];
                  return [
                    {
                      orderId,
                      code: str(row['code']) ?? '',
                      reasons: stringList(row['reasons']),
                      enablingTool: str(row['enablingTool']) ?? '',
                    },
                  ];
                }),
            }
          : {}),
        ...(Array.isArray(readiness['standingDuties'])
          ? {
              standingDuties: asArray(readiness['standingDuties'])
                .slice(0, MAX_DESK_ARRAY)
                .flatMap((entry) => {
                  const row = asRecord(entry);
                  const id = str(row['id']);
                  const task = str(row['task']);
                  if (id === undefined || task === undefined) return [];
                  const dueDay = asNumber(row['dueDay']);
                  const enablingTool = str(row['enablingTool']);
                  return [
                    {
                      id,
                      task,
                      intervalDays: numberOr(row['intervalDays'], 0),
                      ...(dueDay === undefined ? {} : { dueDay }),
                      ...(enablingTool === undefined ? {} : { enablingTool }),
                    },
                  ];
                }),
            }
          : {}),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
  const owner = asRecord(record['owner']);
  const ownerWorker = {
    workerId: 'W-owner',
    name: 'Owner (you)',
    role: 'owner',
    wageCentsPerHour: 0,
    fatigue: numberOr(owner['fatigue'], 0),
    certifications: [] as string[],
    owner: true,
    certificationExempt: true,
    ...(typeof owner['ownerHoursUsed'] === 'number'
      ? { hoursUsedToday: owner['ownerHoursUsed'] }
      : {}),
    ...(typeof owner['ownerHoursBudget'] === 'number'
      ? { hoursBudget: owner['ownerHoursBudget'] }
      : {}),
    ...(typeof owner['ownerHoursCap'] === 'number'
      ? { shiftHours: owner['ownerHoursCap'] }
      : {}),
    ...(typeof owner['ownerOvertimeHours'] === 'number'
      ? { overtimeHours: owner['ownerOvertimeHours'] }
      : {}),
    ...(typeof owner['spanUsed'] === 'number'
      ? { spanUsed: owner['spanUsed'] }
      : {}),
    ...(typeof owner['spanLimit'] === 'number'
      ? { spanLimit: owner['spanLimit'] }
      : {}),
    ...(typeof owner['directReports'] === 'number'
      ? { directReports: owner['directReports'] }
      : {}),
    ...(typeof owner['stress'] === 'number' ? { stress: owner['stress'] } : {}),
    ...(typeof owner['sleepDebt'] === 'number'
      ? { sleepDebt: owner['sleepDebt'] }
      : {}),
    ...(typeof owner['band'] === 'string'
      ? { wellbeingBand: owner['band'] }
      : {}),
    ...(owner['restDayRecommended'] === true
      ? { restDayRecommended: true }
      : {}),
  };
  const solarMjTodayValue = asNumber(asRecord(record['weather'])['solarMj']);
  const records = collectEntityRecords(state).map((entity) => {
    if (!/^energySite$/i.test(entity.kind)) return entity;
    if (solarMjTodayValue === undefined) return entity;
    const site = state.extendedSystems?.diversified?.energySites?.find(
      (entry) => entry.id === entity.id,
    );
    if (site === undefined) return entity;
    const capacityKw = site.capacityKw ?? 0;
    const performanceRatio = site.performanceRatio ?? 1;
    const todayKwh =
      site.technology === 'wind'
        ? undefined
        : Math.round(
            ((capacityKw * performanceRatio * solarMjTodayValue) / 3.6) * 100,
          ) / 100;
    return {
      ...entity,
      fields: {
        ...(entity.fields ?? {}),
        solarMjToday: Math.round(solarMjTodayValue * 100) / 100,
        ...(todayKwh === undefined ? {} : { todayKwh }),
      },
    };
  });
  const basePrices = state.market?.basePricesCents ?? {};
  // The day the close behind these quotes was actually struck. Using the farm
  // clock instead would mask a stale close as today's price.
  const lastClose = state.market?.lastClose;
  const priceQuoteYearIndex = lastClose?.yearIndex ?? state.clock.yearIndex;
  const priceQuoteDay = lastClose?.day ?? state.clock.day;
  const priceQuoteAgeDays = Math.max(
    0,
    (state.clock.yearIndex - priceQuoteYearIndex) * 365 +
      state.clock.day -
      priceQuoteDay,
  );
  const productUnits = new Map(
    input.session.run.catalog.products.products.map((product) => [
      product.id,
      product.base_price.unit,
    ]),
  );
  const marketPrices = Object.entries(state.market?.pricesCents ?? {})
    .map(([productId, priceCents]) => {
      const base = basePrices[productId];
      const unit = productUnits.get(productId);
      const provenance = state.market?.priceProvenance?.[marketCrop(productId)];
      return {
        productId,
        priceCents,
        day: priceQuoteDay,
        quoteAgeDays: priceQuoteAgeDays,
        ...(unit === undefined ? {} : { unit }),
        ...(base === undefined ? {} : { basePriceCents: base }),
        ...(base === undefined || base === priceCents
          ? {}
          : { changeCents: priceCents - base }),
        ...(provenance === undefined
          ? {}
          : {
              sourceId: provenance.sourceId,
              sourceLabel: provenance.sourceLabel,
              confidence: provenance.confidence,
              ...(provenance.citation === undefined
                ? {}
                : { citation: provenance.citation }),
            }),
      };
    })
    .sort((left, right) => left.productId.localeCompare(right.productId))
    .slice(0, 300);
  const inventory = pipe(
    state.inventory,
    filter((lot) => lot.quantity > 0),
    groupBy((lot) => `${lot.productId}\u0000${lot.unit}`),
    remedaEntries(),
    map(([, lots]) => ({
      productId: lots[0].productId,
      unit: lots[0].unit,
      quantity: Math.round(sumBy(lots, (lot) => lot.quantity) * 100) / 100,
      valueCents: sumBy(lots, (lot) => lot.valueCents),
      lots: lots.length,
    })),
    sort(
      (left, right) =>
        right.valueCents - left.valueCents ||
        left.productId.localeCompare(right.productId),
    ),
    take(200),
  );
  const weatherToday = asRecord(record['weather']);
  // The engine's own regime label for today, reused so the outlook rows and
  // the regime chip cannot disagree about which regime is in force.
  const publishedRegime = asRecord(weatherToday['forecastBand'])['regime'];
  const weatherRegime =
    publishedRegime === 'wet' || publishedRegime === 'dry'
      ? publishedRegime
      : 'normal';
  const outlookByDay = new Map<number, Record<string, unknown>>(
    asArray(weatherToday['forecastOutlook']).flatMap((entry) => {
      const row = asRecord(entry);
      return typeof row['targetDay'] === 'number'
        ? [[row['targetDay'], row] as const]
        : [];
    }),
  );
  const bandOf = (value: unknown): WeatherDayBandView | undefined => {
    const band = asRecord(value);
    const p10 = band['p10'];
    const p50 = band['p50'];
    const p90 = band['p90'];
    return typeof p10 === 'number' &&
      typeof p50 === 'number' &&
      typeof p90 === 'number'
      ? { p10, p50, p90 }
      : undefined;
  };
  const todayNumber = (key: string): number | undefined =>
    asNumber(weatherToday[key]);
  const weatherDays: WeatherDayView[] = Array.from(
    { length: 7 },
    (_, offset) => {
      const absoluteDay = state.clock.day + offset;
      const day = ((((absoluteDay - 1) % 365) + 365) % 365) + 1;
      // Same generator the engine uses, with the regime label it published;
      // the regime-aware temperature/solar shifts are not public, so later
      // rows stay labelled as a seeded outlook rather than a settled value.
      const weather = dailyWeather(input.session.run.seed, day, weatherRegime);
      const outlook = outlookByDay.get(day);
      const bandTMinC =
        outlook === undefined ? undefined : bandOf(outlook['tMinC']);
      const bandTMaxC =
        outlook === undefined ? undefined : bandOf(outlook['tMaxC']);
      const bandPrecipMm =
        outlook === undefined ? undefined : bandOf(outlook['precipMm']);
      // Only call today settled when the engine actually published it.
      const settled = offset === 0 && todayNumber('tMaxC') !== undefined;
      const engineBand = bandTMinC ?? bandTMaxC ?? bandPrecipMm;
      const tMinC = settled
        ? (todayNumber('tMinC') ?? bandTMinC?.p50 ?? weather.tMinC)
        : (bandTMinC?.p50 ?? weather.tMinC);
      const tMaxC = settled
        ? (todayNumber('tMaxC') ?? bandTMaxC?.p50 ?? weather.tMaxC)
        : (bandTMaxC?.p50 ?? weather.tMaxC);
      const precipMm = settled
        ? (todayNumber('precipMm') ?? bandPrecipMm?.p50 ?? weather.precipMm)
        : (bandPrecipMm?.p50 ?? weather.precipMm);
      const windMs = settled
        ? (todayNumber('windMs') ?? weather.windMs)
        : weather.windMs;
      const relativeHumidityPct = settled
        ? (todayNumber('relativeHumidityPct') ?? weather.relativeHumidityPct)
        : weather.relativeHumidityPct;
      const solarMj = settled
        ? (todayNumber('solarMj') ?? weather.solarMj)
        : weather.solarMj;
      return {
        offset,
        day,
        tMinC,
        tMaxC,
        precipMm,
        windMs,
        relativeHumidityPct,
        solarMj,
        leafWetnessHours: leafWetnessHours({
          precipMm,
          tMinC,
          tMaxC,
          humidityPct: relativeHumidityPct,
        }),
        ...(settled ? {} : { estimate: true as const }),
        basis: settled
          ? 'settled'
          : engineBand === undefined
            ? 'seeded-outlook'
            : 'engine-band',
        heatSpikeUpliftC: heatSpikeUpliftForDay(input.session.run.seed, day),
        convectiveCell: convectiveCellForDay(input.session.run.seed, day),
        ...(bandTMinC === undefined &&
        bandTMaxC === undefined &&
        bandPrecipMm === undefined
          ? {}
          : {
              band: {
                ...(bandTMinC === undefined ? {} : { tMinC: bandTMinC }),
                ...(bandTMaxC === undefined ? {} : { tMaxC: bandTMaxC }),
                ...(bandPrecipMm === undefined
                  ? {}
                  : { precipMm: bandPrecipMm }),
              },
            }),
      };
    },
  );
  const weather: WeatherView = {
    today: record['weather'] ?? null,
    days: weatherDays,
  };
  const calendarDate = calendarDateFromRunDay(state.clock.day);
  const calendar: CalendarView = {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    runDay: clockRunDay(state.clock),
    phase: state.clock.phase,
    season: seasonForRunDay(state.clock.day),
    month: calendarDate.month,
    dayOfMonth: calendarDate.day,
    weekday: weekdayForRunDay(state.clock.day, state.clock.yearIndex),
  };
  const handlingByCrop = new Map(
    input.session.run.catalog.grainHandling.profiles.map((profile) => [
      profile.crop_id,
      profile,
    ]),
  );
  // Marketing outlets per crop from the markets catalog, so the crop card can
  // name where a harvest can actually be sold instead of assuming an elevator.
  const outletsByCrop = new Map<
    string,
    { id: string; name: string; channelType: string }[]
  >();
  for (const channel of input.session.run.catalog.markets.channels) {
    for (const cropId of channel.crop_ids) {
      const rows = outletsByCrop.get(cropId) ?? [];
      rows.push({
        id: channel.id,
        name: channel.name,
        channelType: channel.channel_type,
      });
      outletsByCrop.set(cropId, rows);
    }
  }
  // Variety rows for the chooser: catalog traits and the seed-cost premium,
  // grouped by the crop they belong to. Nothing is ranked here; the client
  // compares the published numbers.
  const varietiesByCrop = new Map<
    string,
    {
      id: string;
      name: string;
      maturityOffsetDays: number;
      yieldPotentialPct: number;
      diseaseResistancePct: number;
      seedCostPremiumPct: number;
    }[]
  >();
  for (const variety of input.session.run.catalog.varieties.varieties) {
    const rows = varietiesByCrop.get(variety.crop_id) ?? [];
    rows.push({
      id: variety.id,
      name: variety.name,
      maturityOffsetDays: variety.maturity_offset_days,
      yieldPotentialPct: variety.yield_potential_pct,
      diseaseResistancePct: variety.disease_resistance_pct,
      seedCostPremiumPct: variety.seed_cost_premium_pct,
    });
    varietiesByCrop.set(variety.crop_id, rows);
  }
  const crops = input.session.run.catalog.crops.crops
    .map((crop) => {
      const rate = crop.planting.seed_rates[0];
      const handling = handlingByCrop.get(crop.id);
      const outlets = outletsByCrop.get(crop.id);
      const varieties = varietiesByCrop.get(crop.id);
      return {
        cropId: crop.id,
        name: crop.name,
        ...(crop.category === undefined ? {} : { category: crop.category }),
        ...(varieties === undefined ? {} : { varieties }),
        ...(rate === undefined
          ? {}
          : { seedRateQuantity: rate.quantity, seedRateUnit: rate.unit }),
        seedPopulation: seedPopulationForCrop(crop),
        ...(() => {
          const metadata = seedCountMetadataFor(crop.id);
          const poundsPerBushel = seedPoundsPerBushel(crop.id);
          return {
            seedCountBasis: {
              ...(metadata === undefined
                ? {}
                : { seedsPerPound: metadata.seedsPerPound }),
              ...(poundsPerBushel === null ? {} : { poundsPerBushel }),
            },
          };
        })(),
        legumeNCreditLbAc: legumeNCreditForCrop(crop.id),
        daysToMaturity: crop.gdd.to_maturity_c_days,
        ...(crop.base_price === null
          ? {}
          : {
              referencePriceCentsPerUnit: crop.base_price.amount_cents,
              referencePriceUnit: crop.base_price.unit,
              referencePriceBasis: crop.base_price.basis,
            }),
        ...(crop.yield_ceiling === null
          ? {}
          : { yieldCeiling: crop.yield_ceiling }),
        ...(crop.stand_life_years === undefined
          ? {}
          : { standLifeYears: crop.stand_life_years }),
        plantingWindow: crop.planting.window,
        harvestWindow: crop.harvest,
        ...(outlets === undefined ? {} : { marketOutlets: outlets }),
        ...(crop.pollination_effect === null
          ? {}
          : { pollinationEffect: crop.pollination_effect }),
        flags: crop.flags,
        ...(crop.planting.optimal_window === null
          ? {}
          : { optimalPlantingWindow: crop.planting.optimal_window }),
        ...(handling === undefined
          ? {}
          : {
              handling: {
                handlingClass: handling.handling_class,
                moistureKind: handling.moisture_kind,
                ...(handling.ideal_harvest_moisture_pct === null
                  ? {}
                  : {
                      idealHarvestMoisturePct:
                        handling.ideal_harvest_moisture_pct,
                    }),
                ...(handling.safe_storage_moisture_pct === null
                  ? {}
                  : {
                      safeStorageMoisturePct:
                        handling.safe_storage_moisture_pct,
                    }),
                ...(handling.elevator_severe_moisture_pct === null
                  ? {}
                  : {
                      severeMoisturePct: handling.elevator_severe_moisture_pct,
                    }),
                ...(handling.elevator_drying_gate_pct === null
                  ? {}
                  : { dryingGatePct: handling.elevator_drying_gate_pct }),
                ...(handling.field_drydown_rate_pct_per_day === null
                  ? {}
                  : {
                      drydownPctPerDay: handling.field_drydown_rate_pct_per_day,
                    }),
                ...(handling.test_weight_lb_per_bu === null
                  ? {}
                  : { testWeightLbPerBu: handling.test_weight_lb_per_bu }),
                ...(handling.short_term_holding_hours === null
                  ? {}
                  : {
                      shortTermHoldingHours: handling.short_term_holding_hours,
                    }),
              },
            }),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 200);
  const stockByProduct = new Map<string, number>();
  for (const lot of state.inventory) {
    if (lot.quantity <= 0) continue;
    stockByProduct.set(
      lot.productId,
      (stockByProduct.get(lot.productId) ?? 0) + lot.quantity,
    );
  }
  const products = input.session.run.catalog.products.products
    .map((product) => ({
      productId: product.id,
      name: product.name,
      category: product.category,
      basePriceCents: product.base_price.amount_cents,
      unit: product.base_price.unit,
      supplierId: product.supplier_id,
      stockQuantity:
        Math.round((stockByProduct.get(product.id) ?? 0) * 100) / 100,
      ...(product.category === 'seed'
        ? {
            seedDepositPct: SEED_ORDER_DEPOSIT_PCT,
            seedRestockingFeePct: SEED_ORDER_DEPOSIT_PCT,
          }
        : {}),
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 500);
  const flowerView = flowerEnterpriseView(record['flowerEnterprise']);
  const housings = (state.housings ?? []).map((housing) => ({
    housingId: housing.id,
    name: `${housing.kind} (${housing.id})`,
    capacityHead: housing.capacityHead,
    condition: housing.condition,
  }));
  // The engine shapes each herd row; the wire contract types the members the
  // Animals desk reads and keeps the rest readable through an index signature.
  // Gestation length and the body-condition trend are joined from engine
  // authorities here so the desk never has to re-derive them.
  const herdStateById = new Map(
    state.livestock.map((herd) => [herd.id, herd] as const),
  );
  const herds: HerdView[] = asArray(record['herds']).map((entry) => {
    const herd = asRecord(entry);
    const herdId = str(herd['id']);
    const live = herdId === undefined ? undefined : herdStateById.get(herdId);
    const breeding = asRecord(herd['breeding'] ?? live?.breeding);
    const breedClass =
      typeof breeding['species'] === 'string' ? breeding['species'] : undefined;
    const gestationDays =
      breedClass === undefined
        ? undefined
        : BREEDING_WINDOWS[breedClass]?.gestationDays;
    const history = live?.conditionScoreHistory;
    const evasion = live === undefined ? null : movementEvasionFromHerd(live);
    return {
      ...(herd as unknown as HerdView),
      ...(gestationDays === undefined ? {} : { gestationDays }),
      ...(evasion === null ? {} : { evasion }),
      ...(history === undefined || history.length === 0
        ? {}
        : {
            conditionHistory: [...history],
            bcsTrend: bcsTrend(history),
          }),
    } satisfies HerdView;
  });
  const livestock = input.session.run.catalog.animals.animals.map((animal) => ({
    speciesId: animal.id,
    name: animal.name,
    units: animal.units,
    ...(animal.starter_head === undefined
      ? {}
      : { starterHead: animal.starter_head }),
    housing: animal.housing,
    cycle: animal.cycle,
    products: [...animal.products],
    ...(animal.purchase_price_cents_per_head === undefined
      ? {}
      : { purchasePriceCentsPerHead: animal.purchase_price_cents_per_head }),
    ...(animal.purchase_age_days === undefined
      ? {}
      : { purchaseAgeDays: animal.purchase_age_days }),
    dailyFeedKgPerHead: animal.daily_feed_kg_per_head,
    dailyWaterLPerHead: animal.daily_water_l_per_head,
  }));
  const poultryNextActions = asArray(
    record['poultryNextActions'],
  ) as readonly PoultryNextActionView[];
  const parlourCrew = asArray(
    record['parlourCrew'],
  ) as readonly ParlourCrewView[];
  // Notices, domains and the cash/capacity projections are engine truth the
  // journal and Farm Desk read directly; the total is never recomputed from
  // the visible slice.
  const notices = asArray(record['notices']) as readonly NoticeView[];
  const noticeCount = asNumber(record['noticeCount']) ?? notices.length;
  const noticesDropped = asNumber(record['noticesDropped']);
  const actionableNotices = asNumber(record['actionableNotices']);
  const domains = asArray(record['domains']).filter(
    (entry): entry is string => typeof entry === 'string',
  );
  // The observation carries the engine's bounded opportunity slice; the
  // available candidate count comes from the engine's own ordered set, so the
  // footer reconciles without re-ranking anything.
  const availableOpportunities = visibleValidatedProfitOpportunities(state);
  const availableOpportunityIds = new Set(
    availableOpportunities.map((entry) => entry.id),
  );
  const opportunities = asArray(record['opportunities']).flatMap(
    (raw, index): OpportunityView[] => {
      const entry = asRecord(raw);
      const id = str(entry['id']);
      const label = str(entry['label']);
      const tool = str(entry['tool']);
      if (id === undefined || label === undefined || tool === undefined) {
        return [];
      }
      const requires = str(entry['requires']);
      const enablingTool = str(entry['enablingTool']);
      return [
        {
          id,
          label,
          tool,
          requires: requires ?? 'not published',
          ...(enablingTool === undefined ? {} : { enablingTool }),
          available: availableOpportunityIds.has(id),
          rank: index + 1,
        },
      ];
    },
  );
  const workOrderTruth = new Map(
    state.workOrders.map((order) => [order.id, order] as const),
  );
  const workOrders = asArray(record['workOrders']).map((raw): WorkOrderView => {
    const view = raw as WorkOrderView;
    const truth = workOrderTruth.get(view.id);
    if (truth === undefined) return view;
    let coverageInvariants: 'pass' | 'fail' = 'pass';
    let coverageInvariantsError: string | undefined;
    try {
      assertCoverageInvariants(truth);
    } catch (error) {
      coverageInvariants = 'fail';
      coverageInvariantsError =
        error instanceof Error ? error.message : String(error);
    }
    const coverageRuns = truth.coverage?.doneRuns.length;
    // Split-N staging is decided by the engine planner; forward its verdict
    // so the crop desk can compare the split before the pass is committed.
    const effect = truth.effectData;
    const split =
      effect?.kind === 'fertilize_soil'
        ? splitNStagingNotes(
            state,
            truth.fieldId,
            effect.growthStageAtApplication,
          )
        : undefined;
    return {
      ...view,
      ...(coverageRuns === undefined ? {} : { coverageRuns }),
      coverageInvariants,
      ...(coverageInvariantsError === undefined
        ? {}
        : { coverageInvariantsError }),
      ...(split === undefined
        ? {}
        : {
            splitStaging: {
              warnings: split.warnings,
              efficacyFactor: split.efficacyFactor,
              genuineSplit: split.genuineSplit,
              ...(split.splitNote === undefined
                ? {}
                : { note: split.splitNote }),
            },
          }),
    };
  });
  const pendingInputs = asArray(
    record['pendingInputs'],
  ) as readonly PendingInputView[];
  const cashFlowRecord = asRecord(record['cashFlow']);
  const cashFlow: CashFlowView | undefined =
    typeof cashFlowRecord['horizonDays'] !== 'number'
      ? undefined
      : {
          horizonDays: cashFlowRecord['horizonDays'],
          payableCents: numberOr(cashFlowRecord['payableCents'], 0),
          overdueCents: numberOr(cashFlowRecord['overdueCents'], 0),
          runwayDays:
            typeof cashFlowRecord['runwayDays'] === 'number'
              ? cashFlowRecord['runwayDays']
              : null,
          critical: cashFlowRecord['critical'] === true,
        };
  const capacityRecord = asRecord(record['capacity']);
  const capacityPhase = capacityRecord['phase'];
  const capacity: CapacityView | undefined =
    typeof capacityRecord['machineSlots'] !== 'number'
      ? undefined
      : {
          active: numberOr(capacityRecord['active'], 0),
          queued: numberOr(capacityRecord['queued'], 0),
          paused: numberOr(capacityRecord['paused'], 0),
          machineSlots: capacityRecord['machineSlots'],
          crewSlots: numberOr(capacityRecord['crewSlots'], 0),
          serviceableTrucks: numberOr(capacityRecord['serviceableTrucks'], 0),
          ...(capacityPhase === 'morning' ||
          capacityPhase === 'afternoon' ||
          capacityPhase === 'evening' ||
          capacityPhase === 'night'
            ? { phase: capacityPhase }
            : {}),
          ...pickNumbers(capacityRecord, [
            'windowHours',
            'daylightHours',
            'fieldHours',
            'overtimeHours',
            'crewHours',
            'machineHours',
            'truckHours',
            'truckSlots',
            'truckSlotsBound',
            'truckSlotsFree',
            'overheadReserveHours',
            'overheadReserveHoursPerDay',
            'totalMachines',
            'outOfServiceMachines',
            'lowConditionMachines',
          ]),
          ...(Array.isArray(capacityRecord['phases'])
            ? {
                phases: asArray(capacityRecord['phases'])
                  .slice(0, 4)
                  .flatMap((raw) => {
                    const row = asRecord(raw);
                    const phase = row['phase'];
                    if (
                      phase !== 'morning' &&
                      phase !== 'afternoon' &&
                      phase !== 'evening' &&
                      phase !== 'night'
                    ) {
                      return [];
                    }
                    return [
                      {
                        phase,
                        windowHours: numberOr(row['windowHours'], 0),
                        daylightHours: numberOr(row['daylightHours'], 0),
                        fieldHours: numberOr(row['fieldHours'], 0),
                        overtimeHours: numberOr(row['overtimeHours'], 0),
                        crewHours: numberOr(row['crewHours'], 0),
                        machineHours: numberOr(row['machineHours'], 0),
                        truckHours: numberOr(row['truckHours'], 0),
                      },
                    ];
                  }),
              }
            : {}),
        };
  const builtAtDay = asNumber(record['day']);
  const builtAtPhase = record['phase'];
  const builtAtTick = asNumber(record['tick']);
  const builtAt: ContextBuiltAtView | undefined =
    builtAtDay === undefined || typeof builtAtPhase !== 'string'
      ? undefined
      : { day: builtAtDay, phase: builtAtPhase, tick: builtAtTick ?? 0 };
  const spatial = spatialView(input.session);
  const nightClose = nightCloseView(record['yesterday']);
  const backlog = asRecord(record['reviewBacklog']);
  const criticalUnreviewed = asNumber(backlog['criticalUnreviewed']);
  const reviewBacklog =
    criticalUnreviewed === undefined || criticalUnreviewed === 0
      ? undefined
      : {
          criticalUnreviewed,
          taskIds: asArray(backlog['taskIds'])
            .filter((entry): entry is string => typeof entry === 'string')
            .slice(0, MAX_DESK_ARRAY),
        };
  const basis = basisDisclosureView(record);
  // Barley protein is the decisive malting gate. The persisted N program is
  // the truth; when it has not recorded a protein, the engine's own response
  // surface derives it from the planned N and soil supply. Non-barley fields
  // pass through untouched.
  const fieldStateById = new Map(
    state.fields.map((field) => [field.id, field] as const),
  );
  const fieldRows = asArray(record['fields']).map((entry) => {
    const field = asRecord(entry);
    const fieldId = str(field['id']);
    const live =
      fieldId === undefined ? undefined : fieldStateById.get(fieldId);
    if (live?.cropStand?.cropId !== 'barley') return entry;
    const recorded = live.proteinInputs?.proteinPct;
    const projected =
      recorded ??
      barleyProteinPctFromNitrogen({
        nitrogenRateLbAc: live.proteinInputs?.nitrogenRateLbAc ?? 0,
        ...(live.proteinInputs?.nitrogenTiming === undefined
          ? {}
          : { nitrogenTiming: live.proteinInputs.nitrogenTiming }),
        soilNSupplyLbAc: kgHaToLbAc(live.soil.nitrogenKgHa),
      });
    return {
      ...field,
      projectedGrainProteinPct: Math.round(projected * 100) / 100,
      maltingProteinBandPct: [
        MALTING_PROTEIN_BAND_PCT.min,
        MALTING_PROTEIN_BAND_PCT.max,
      ],
    };
  });
  // Deliberately not projected: `capabilities` (the domainCoverage desk
  // re-derives the same report from the public API), `systems` (engine
  // tick-system bookkeeping with no player action) and `lineage` (processing
  // provenance already indexed by the entity records desk).
  return {
    turnId: input.turnId,
    session: { ...input.sessionView, tick: state.clock.ticks },
    observation,
    alerts: asArray(record['alerts']),
    deadlines: asArray(record['deadlines']),
    notices,
    noticeCount,
    ...(noticesDropped === undefined || noticesDropped === 0
      ? {}
      : { noticesDropped }),
    ...(actionableNotices === undefined || actionableNotices === 0
      ? {}
      : { actionableNotices }),
    ...(domains.length === 0 ? {} : { domains }),
    ...(opportunities.length === 0 ? {} : { opportunities }),
    opportunityCandidates: availableOpportunities.length,
    opportunityCatalog: PROFIT_OPPORTUNITIES.length,
    ...(pendingInputs.length === 0 ? {} : { pendingInputs }),
    ...(cashFlow === undefined ? {} : { cashFlow }),
    ...(builtAt === undefined ? {} : { builtAt }),
    ...(spatial === undefined ? {} : { spatial }),
    ...(nightClose === undefined ? {} : { nightClose }),
    boundaryVerdicts: stateInvariantVerdicts(state),
    uniquenessChecks: stateUniquenessChecks(state),
    probeAudit: stateProbeAudit(state),
    ...(reviewBacklog === undefined ? {} : { reviewBacklog }),
    fields: fieldRows,
    herds,
    ...(poultryNextActions.length === 0 ? {} : { poultryNextActions }),
    ...(parlourCrew.length === 0 ? {} : { parlourCrew }),
    livestock,
    workOrders,
    ...(capacity === undefined ? {} : { capacity }),
    machines,
    workers: [ownerWorker, ...workers],
    housings,
    inventory,
    crops,
    products,
    records,
    marketPrices,
    weather,
    calendar,
    finance,
    desks: turnDesks({
      record,
      state,
      seed: input.session.run.seed,
      weather,
      flowerView,
      catalog: input.session.run.catalog,
    }),
    ...(basis === undefined ? {} : { basis }),
    tools,
    roundBudget: { used, left, max },
    ...(() => {
      const guards = guardStateView(input.session);
      return guards === undefined ? {} : { guards };
    })(),
  };
}
