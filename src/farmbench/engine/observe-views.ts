import { isStorageSensitiveCrop } from '../catalog/crops.ts';
import shippedApiaryCatalog from '../catalog/data/apiary/apiary.json' with {
  type: 'json',
};
import certificationCatalog from '../catalog/data/certifications/certifications.json' with {
  type: 'json',
};
import coverMixCatalog from '../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import ecosystemProgramsCatalog from '../catalog/data/ecosystem-markets/programs.json' with {
  type: 'json',
};
import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import marketsCatalog from '../catalog/data/markets/markets.json' with {
  type: 'json',
};
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import type { EcosystemProgram } from '../catalog/schemas.ts';
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  daylightHoursForRunDay,
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import {
  bearingAlignmentDeg,
  CROP_PROTECTION_LABELS,
  DEFAULT_WEED_SEEDBANK,
  isRowCrop,
  labeledProtectionProductsForCrop,
  RESISTANCE_SPRAY_GATE,
  sprayDriftDecision,
  weedPassTimingOutcome,
  weedStageFromSeedbank,
  windTowardSensitiveFromBearing,
} from './application-constraints.ts';
import { applicableChainIdsForState, chainAuditReport } from './chain-audit.ts';
import { resignationRisk } from './crew-morale.ts';
import {
  crustIncidentView,
  crustLossAccumulatorFor,
  type MechanicalResistanceView,
  mechanicalResistanceView,
} from './crop-operations.ts';
import {
  hasLienPayoff,
  hasLienRelease,
  isCollateralPledged,
  operatingLineDrawCeilingCents,
} from './lender.ts';
import { chainSeasonStage, LIFECYCLE_CHAINS } from './lifecycle-chains.ts';
import {
  boundSalesSlices,
  elevatorDockagePreview,
  grainStorageView,
  SALES_SLICE_LIMIT,
  type SalesSliceDraft,
} from './observe-views-slices.ts';
import { PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR } from './property-tax.ts';
import { spotSaleFrictionCents } from './transaction-friction.ts';
import {
  activeCompoundDisasters,
  compoundDisasterSchedule,
} from './weather-compound-disasters.ts';

/**
 * Run catalog binding for observation views.
 *
 * Observation views were built from shipped `../catalog/data/*.json` imports,
 * so a run using a custom bundle still published the shipped rows and lost the
 * run's provisional/uncertainty provenance. A run binds its loaded bundle once
 * (via `ObservationOptions.catalog` in `buildObservation`); the static imports
 * above remain only as a documented fallback for callers with no bundle. All
 * catalog-backed views below read through these resolvers, never the imports.
 */
let boundObservationCatalog: LoadedCatalogBundle | undefined;

export function bindObservationCatalog(
  catalog: LoadedCatalogBundle | undefined,
): void {
  boundObservationCatalog = catalog;
}

export function observationCatalogBundle(): LoadedCatalogBundle | undefined {
  return boundObservationCatalog;
}

function certificationRows() {
  const rows = boundObservationCatalog?.certifications ?? certificationCatalog;
  return {
    ...rows,
    certifications: certificationsWithTransitional(rows.certifications),
  };
}

function marketRows() {
  return boundObservationCatalog?.markets ?? marketsCatalog;
}

/**
 * Catalog base quote for a livestock product (cents per catalog unit). Milk is
 * priced off its settled component/SCC multiplier on top of this base, not the
 * grain market register, so the sale-lot readout must quote the same base the
 * sale path settles. Falls back to the published 19 c/lb milk base when no run
 * catalog is bound (offline observation callers).
 */
function livestockProductRow(productId: string):
  | {
      readonly id: string;
      readonly category: string;
      readonly base_price: {
        readonly amount_cents: number;
        readonly unit: string;
      };
    }
  | undefined {
  const rows =
    boundObservationCatalog?.products.products ??
    (
      livestockProductsCatalog as unknown as {
        readonly products: readonly {
          readonly id: string;
          readonly category: string;
          readonly base_price: {
            readonly amount_cents: number;
            readonly unit: string;
          };
        }[];
      }
    ).products;
  return rows.find((candidate) => candidate.id === productId);
}

/** Catalog row for any product in the run bundle (fallback: none). */
function anyCatalogProductRow(productId: string):
  | {
      readonly id: string;
      readonly category: string;
      readonly base_price: {
        readonly amount_cents: number;
        readonly unit: string;
      };
    }
  | undefined {
  return boundObservationCatalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
}

function livestockProductBasePriceCentsPerUnit(productId: string): number {
  const product = livestockProductRow(productId);
  if (product !== undefined) {
    return Math.max(0, product.base_price.amount_cents);
  }
  return productId === 'milk' ? 19 : productId === 'eggs' ? 320 : 0;
}

function grainHandlingRows(): GrainHandlingCatalog {
  return (boundObservationCatalog?.grainHandling ??
    grainHandlingCatalog) as unknown as GrainHandlingCatalog;
}

function coverMixRow() {
  return (
    boundObservationCatalog?.crops.crops.find(
      (crop) => crop.id === 'cover_mix',
    ) ?? coverMixCatalog
  );
}

function parcelDisplayName(parcelId: string): string {
  const parcel = boundObservationCatalog?.parcels.parcels.find(
    (candidate) => candidate.id === parcelId,
  );
  return parcel?.name ?? parcelId;
}

/** F56-02: ecosystem program terms, run bundle first, shipped rows as fallback. */
function ecosystemProgramRows(): readonly EcosystemProgram[] {
  return (
    boundObservationCatalog?.ecosystemMarkets?.programs ??
    (ecosystemProgramsCatalog.programs as unknown as readonly EcosystemProgram[])
  );
}

/**
 * Ecosystem programs for option pickers and the biodiversity programme card.
 * Derived from the same bound catalog rows the sales slice quotes from, so a
 * card never invents a price or term the enrollment does not charge.
 */
export function ecosystemProgramCatalogue() {
  return ecosystemProgramCatalogueRows(ecosystemProgramRows());
}

export const MAX_OBSERVED_NOTICES = 100;

/** Priority-first bound on the merged, de-duplicated observation alert list. */
export const MAX_OBSERVED_ALERTS = 100;

/** Payable wall horizon: obligations and scheduled items stay payables-only. */
export const NEAR_TERM_DEADLINE_DAYS = 3;

declare module './observe.ts' {
  interface DeadlineObservation {
    /** True when the due day has passed; late rows stay on the rail. */
    readonly overdue?: boolean;
  }
}

import livestockProductsCatalog from '../catalog/data/products/livestock.json' with {
  type: 'json',
};
import type { ClimateCatalog } from '../catalog/schemas.ts';
import { advancedReproductionAlerts } from './advanced-reproduction.ts';
import {
  DAYLIGHT_LATITUDE_DEG,
  fieldMoaResistance,
  fieldMoaResistanceDetail,
  photoperiodResponseClassForStand,
  sprayModeOfAction,
  WINTER_WHEAT_CHILLING_HOURS,
  WINTER_WHEAT_CRITICAL_DAY_HOURS,
  WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
  waterStressKyDiagnostics,
} from './agronomy.ts';
import { canonicalPollinationFactor } from './agronomy-field-weather.ts';
import {
  phaseAncillaryCapCents,
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from './ancillary-income.ts';
import {
  FISH_GRADE_MULTIPLIER,
  fishPondStatus,
  fishProvisionalPrice,
} from './animal-enterprises.ts';
import {
  bloomCalendarBands,
  cutBlackoutUntilDate,
  inSeasonWindow,
  nectarSeasonView,
} from './apiary-bloom.ts';
import { splitGate } from './apiary-gates.ts';
import { harvestCapacityPreview } from './apiary-harvest-capacity.ts';
import {
  assessHiveSiting,
  bloomBonusForField,
  buyerChannelCapacityLb,
  buyerStandingPremiumPct,
  buyerStandingPriceMultiplier,
  DEFAULT_BUYER_CHANNEL_LB,
  driftExposureForPlacement,
  FORAGE_CUT_NECTAR_WINDOW_DAYS,
  forageGateFactors,
  hiveSitingLandscape,
  honeyGradeFromHiveState,
  settlementForageIndex,
  varroaSeasonFactor,
} from './apiary-quality.ts';
import {
  automationAssetConditionAlerts,
  automationEconomicsForState,
  automationLabourHoursForState,
  automationLoadKw,
  automationLoadWithinBackup,
  automationServiceObservation,
  boundAssetIdsForRules,
  MAX_AUTOMATION_ASSETS,
  pausedAutomationAssetsForState,
} from './automation-assets.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_POWER_KW,
} from './automation-profiles.ts';
import {
  activePollinationContractColonyIds,
  apiaryAlerts,
  apiaryColonyBloom,
  COLONY_WATER_DEFAULT_L,
  colonyWaterDrawLPerTick,
  colonyWaterHaulCostCents,
  colonyWaterObservation,
  deriveWinterRisk,
  effectiveHivesForField,
  MITE_SEASONAL_GAIN,
  nextQueenCheckpoint,
  pollinationSensitivity,
  predictMiteThresholdDay,
  rentedHivesForField,
  requiredHivesPerAcre,
  WINTER_RISK_MITE_THRESHOLD,
} from './bees.ts';
import { binDustFireRisk } from './bin-entry.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import {
  htaLockFeeCentsPerBu,
  htaRollFeeCentsPerBu,
  htaShortfallCancellationFeeCentsPerBu,
} from './calibrated-finance.ts';
import {
  AMES_ANCHOR,
  amesAnchorGapForSeason,
  amesPrecipitationAnchorGapForSeason,
  amesSolarAnchorGapMm,
  DEFAULT_ENABLED_EXTREME_PACK,
  LIVE_NORMAL_ANNUAL_PRECIP_MM,
  weatherRegimeForClimateKind,
} from './calibrated-weather.ts';
import {
  CARE_TASKS,
  careStatus,
  careTaskForReason,
  damSideDystociaRisk,
  latestHerdDiagnostics,
  outstandingDisposalDeaths,
} from './care.ts';
import { herdCareNeed } from './care-need.ts';
import {
  activeCertifications,
  CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
  CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
  certificationActivationNote,
  certificationCoversCrop,
  certificationDaysRemaining,
  certificationEligibleAcres,
  certificationExpectedRecords,
  certificationPracticeReady,
  certificationPremiumValueUsed,
  certificationRecordsComplete,
  certificationStatusFromState,
  certificationsWithTransitional,
  certificationUnreachableThisRun,
  isLivestockProductCertification,
} from './certifications.ts';
import { clockAtTick, PHASES } from './clock.ts';
import {
  communityAlerts,
  communityConductScore,
  communityObservationBlock,
  communityStandingBand,
  DONATION_COUNTERPARTY_KINDS,
  driftComplaintRisk,
  NEIGHBOUR_BEARING_DEG,
  TOWN_DONATION_MAX_DISTANCE_KM,
} from './community.ts';
import { competitorArenaSummary } from './competitor-arena.ts';
import { consultationAlerts } from './consultation.ts';
import {
  CONTRACTOR_QUOTE_WEEKS,
  CONTRACTOR_SERVICE_IDS,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorAllocationFactor,
  contractorAvailableCrewDays,
  contractorContext,
  contractorFeeMultiplier,
  contractorPriceRateCents,
  contractorServiceEnablingTool,
  contractorWeekQuote,
  nextWeekWithCapacity,
  PEAK_WEEK,
} from './contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_CANCEL_STANDING,
  CONTRACTOR_BOOKING_SETTLE_STANDING,
  CONTRACTOR_CANCELLATION_PCT,
} from './contractor-terms.ts';
import {
  daysBeforeMaturityForStand,
  effectivePlantingSeedRate,
  estimateHarvestMoisture,
  excessNitrogenHarvestOverlay,
  FALLBACK_SAFE_MOISTURE_PCT,
  flowerPreCutRainDamagePct,
  fungicideSprayedAtHead,
  HARVEST_BASE_LOSS_PCT,
  harvestDelayDays,
  harvestTestWeightLbPerBu,
} from './crop-completion.ts';
import {
  completedHarvestSprays,
  fungicideHeadSprayRetention,
  harvestShatterFactor,
} from './crop-completion-harvest.ts';
import { haulBushelWeightLbForCrop } from './crop-haul.ts';
import { barleyProteinPctFromNitrogen } from './crop-nutrients.ts';
import {
  alfalfaStandAgeFactor,
  cropQualitySaleOverlay,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  harvestQualityOverlay,
  MALTING_PROTEIN_BAND_PCT,
  potatoFieldCureForecast,
} from './crop-quality.ts';
import {
  DEFAULT_FROST_DAY,
  floweringHeatGroup,
  harvestFloweringHeatFactor,
  representativeFieldStand,
} from './crop-zones.ts';
import {
  customJobOwnerHours,
  publishedCustomJobOffers,
} from './custom-job-market.ts';
import {
  bulkTankCapacityLFor,
  bulkTankObservation,
  bulkTankOccupancyLitres,
  coolerForHerdWithTank,
  deriveMilkComponents,
  type HerdCoolerState,
  milkComponentPricing,
  milkGrade,
  TANK_TEMP_FULL_DUMP_C,
  TANK_TEMP_SAFE_MAX_C,
  TANK_TEMP_TARGET_C,
} from './dairy-operations.ts';
import {
  FOREMAN_ALLOWED_OPERATIONS,
  FOREMAN_BLOCKED_OPERATIONS,
  FOREMAN_SPAN_OF_CONTROL,
  FOREMAN_TASK_ALLOWLIST,
  ORG_OWNER_ID,
  orgChart,
} from './delegation.ts';
import {
  channelAcceptsGrade,
  channelSaleUnit,
  directPremiumPct,
  directSalePriceCents,
} from './direct-channels.ts';
import { disasterRecoveryView } from './disaster-recovery-view.ts';
import {
  byproductSaleGate,
  DIGESTATE_PRODUCT_ID,
  ENERGY_GRID_EXPORT_SHARE,
  energyCapacityFactor,
  energyWeatherSeedForState,
} from './diversified-enterprises.ts';
import {
  AERATION_MAX_FAN_HOURS_PER_DAY,
  aerationEquilibriumMoisturePct,
  DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
  MAX_DRYING_AIR_TEMP_C,
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from './drying.ts';
import {
  ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
  ecosystemEnrollmentTermYears,
  ecosystemEvidenceSummaryForState,
  ecosystemProgramCatalogueRows,
  ecosystemSettlementCents,
} from './ecosystem-markets.ts';
import {
  eggGradeForHerd,
  eggHousingPremiumMultiplier,
  eggShellQualityMultiplier,
} from './egg-pricing.ts';
import {
  ELEVATOR_HANDLING_CENTS_PER_BU,
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  PROVISIONAL_FREIGHT_CENTS_PER_KM,
  queueIdleCostCents,
} from './elevator.ts';
import {
  INCIDENT_LATE_COST_MULTIPLIER,
  INCIDENT_PLAYBOOKS,
  incidentAlerts,
} from './emergency-response.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
import {
  activeHazardCount,
  compoundEventFactor,
  droughtActiveForState,
  HEAT_DOME_REQUIRED_HOT_DAYS,
  HEAT_DOME_TRIGGER_TEMP_C,
  heatDomeArmedForYear,
  hotDayStreak,
  isEventActive,
} from './events.ts';
import {
  failedPerimeterAssetIds,
  securityAlerts,
  securityStatusView,
  theftDeterrenceFactor,
  theftExposureFactor,
  theftUpliftForKind,
} from './farm-security.ts';
import { headlandAcres } from './field-zones.ts';
import { upcomingObligationItems } from './finance/obligations-night.ts';
import { customWorkBuyerStanding } from './finance.ts';
import { isFlowerCropId, isFlowerLot } from './flower-contract.ts';
import { flowerEnterpriseObservation } from './flower-enterprise.ts';
import { persistedFlowerSaleGrade } from './flower-quality.ts';
import {
  apiarySaleBlocked,
  livestockProductSpeciesIds,
  lotBinTemperatureC,
  traceabilityComplete,
  traceabilityLotId,
  UNSOUND_LOT_GRADES,
} from './food-safety.ts';
import {
  balingCuringWindowForState,
  type ForageBudgetClosure,
  forageAlerts,
  forageBudgetClosure,
  forageCoverDays,
  forageFor,
} from './forage.ts';
import {
  gradeDiscountLadder,
  gradeDiscountResolution,
} from './grade-discounts.ts';
import {
  droughtForageFactor,
  PADDOCK_REST_DAYS_REQUIRED,
  PARASITE_DECAY_PER_REST_DAY,
  paddockWaterShare,
  parasiteDaysToClean,
  RESIDUAL_MIN_CM,
  rotationGate,
} from './grazing.ts';
import {
  greenhouseAlerts,
  greenhouseEnergyRateForDay,
  greenhouseSettlementDiseaseFactor,
  STICKY_PEST_ALERT_THRESHOLD,
} from './greenhouse-climate.ts';
import {
  FIELD_DRYDOWN_FORECAST_DAYS,
  moistureSettlementPreview,
  readGrainLotQuality,
  sproutDamagePctForHarvest,
} from './harvest.ts';
import { harvestLogisticsAlerts } from './harvest-logistics.ts';
import { moistureCoupledHarvestLossPct } from './harvest-moisture.ts';
import { herdHealthAlerts } from './herd-health-programme.ts';
import { herdWorkAlerts } from './herd-work.ts';
import {
  auPerHeadForSpecies,
  type GrazingReserveView,
  grazeablePastureAcres,
  grazingReserveView,
  OVERSTOCKING_CONDITION_PENALTY_CAP,
  OVERSTOCKING_MORTALITY_UPLIFT_CAP,
  overstockingConditionPenalty,
  overstockingMortalityUplift,
  pastureGrazingGroups,
  stockingDensityAuHa,
  sustainableAuPerHaForSpecies,
} from './housing-grazing.ts';
import {
  imageryAdvice,
  imageryAlerts,
  imageryDaysToExpiry,
  imageryFresh,
} from './imagery.ts';
import { weatherSensorMultiplier } from './info-sensors.ts';
import { infoDate } from './info-state.ts';
import {
  floodProtectionActive,
  flowerCutNextEnablingTool,
  type InfrastructureAssetKind,
  storageDustStatus,
  structureSaleGrossCents,
} from './infrastructure-assets.ts';
import {
  infrastructureDaysUntilDue,
  infrastructureKindFactor,
  infrastructureOverdueDays,
  STRUCTURE_FAILED_CONDITION_PCT,
} from './infrastructure-service.ts';
import { seedAvailabilityForCrop } from './input-market.ts';
import { intercropAlerts, intercropSummaryFor } from './intercropping.ts';
import { workerAvailable } from './labor.ts';
import { ppeStatus } from './labour-compliance.ts';
import { landEnterpriseAlerts } from './land-enterprises.ts';
import { parcelSaleEstimate } from './land-sale.ts';
import {
  commodityCycleIndex,
  GRAZING_ACRES_PER_AUM,
  leaseAuctionReserveCentsPerAcre,
  neighbourAuctionBids,
} from './lease-engine.ts';
import { herdBreedingSpecies } from './livestock-breeding.ts';
import { cullClassForHerd } from './livestock-cohorts.ts';
import { herdHousingCapacityHead } from './livestock-constants.ts';
import { cullQuoteForHerdState } from './livestock-cull-quote.ts';
import {
  coldStressIndex,
  heatStressDanger,
  heatStressIndex,
  heatStressThresholdForHumidity,
  stressIsDangerous,
  THERMAL_ENABLING_TOOL,
} from './livestock-depth.ts';
import {
  annualDiseaseRisk,
  herdSharesWaterWith,
  neighbourIntroductionMultiplier,
  withinHerdContactFactor,
} from './livestock-disease.ts';
import {
  type ReplacementPressureView,
  replacementPressureView,
} from './livestock-genetics.ts';
import {
  SPECIES_GROWTH_CURVES,
  weanedSaleProductId,
} from './livestock-growth.ts';
import {
  processorPickupRiskPreview,
  withdrawalDaysRemaining,
  withdrawalTicksRemaining,
} from './livestock-health.ts';
import {
  ammoniaPpmForHerd,
  arrivalStandstill,
  BEDDING_DRY_DAYS,
  beddingAgeDays,
  beddingDryFor,
  FLY_WINDOW_DAYS,
  footbathOrdinalFor,
  herdLamenessScoreForState,
  husbandryPressureFor,
  isFlySeason,
  lamenessScoreForHerd,
  newbornAgeDaysFor,
  parasiteLoadForHerd,
  penConditionBand,
  shearReliefActive,
} from './livestock-husbandry.ts';
import { certificateForHerd } from './livestock-movements.ts';
import {
  COLOSTRUM_WINDOW_DAYS,
  colostrumStatus,
  dailyForageAllowanceKgPerHead,
} from './livestock-nutrition.ts';
import {
  PROCESSOR_PICKUP_DEFAULT_DAYS,
  processorCapacityForState,
  processorMeatProductId,
  processorQuoteForHerd,
} from './livestock-processing.ts';
import {
  assessColdWetNewborn,
  cullPriceCurve,
  HEAT_BANDS,
  heatBandsForSpecies,
  heatFactorForHerd,
  heatIntakeFactor,
  isRationProduct,
} from './livestock-ration.ts';
import { milkHoldStatus } from './livestock-reportable.ts';
import { waterFreezeFraction } from './livestock-reserves.ts';
import {
  farmWelfare,
  herdWelfare,
  transportWelfare,
  WELFARE_MAX_PREMIUM,
  WELFARE_MINIMUM_STANDARD,
  WELFARE_PREMIUM_FLOOR,
  welfarePremiumMultiplier,
} from './livestock-welfare.ts';
import {
  AUCTION_TRANSPORT_CENTS,
  auctionSettlement,
  coldStartFailureRisk,
  fullConditionValueCents,
  lowFuelReserveObservation,
  MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP,
  machineAgeYearsAt,
  machineBookValueCents,
  machineColdExposureComparator,
  machineGrounded,
  machineHoursUntilService,
  machineLaidUpForYear,
  machineLayUpWindowForState,
  machineNearServiceRateFactor,
  machineryAuctionQuoteFor,
  machineWorkRateFactor,
  realisticResaleValueCents,
  sprayerWaterFreezeRisk,
  terrainFuelUplift,
  weatherWearMultiplier,
} from './machinery.ts';
import {
  layUpCoverActive,
  machineryConditionRepairProjection,
} from './machinery-system.ts';
import { manureAlerts } from './manure-storage.ts';
import { adviceSignalView } from './market-advice.ts';
import { cashBidCents, marketRhythmAlerts } from './market-rhythm.ts';
import {
  cropShareReservedQuantity,
  gradeMultiplier,
  haulReservedQuantity,
  wetLotSettlementAdjustment,
} from './market-sale-paths.ts';
import {
  deliveryEnforcementEnabled,
  futuresMaintenanceFloorCents,
  futuresMarginAssetCents,
} from './market-system.ts';
import {
  appealEvidenceReady,
  BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
  BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
  BUYER_DEFAULT_HAIRCUT_PCT,
  buyerDefaultContractIds,
  contractFeeBandMenu,
} from './marketing-contracts.ts';
import {
  createMarketState,
  FUTURES_CARRY_BPS_PER_DAY,
  futuresMarkPriceCents,
  futuresQuoteCents,
  marketCrop,
  marketPrice,
  marketPriceForLot,
  marketPriceProvenance,
  marketPriceUnit,
  spotQuoteForLot,
} from './markets.ts';
import { negotiatedSaleBand } from './negotiation.ts';
import type {
  AlertObservation,
  ApiaryObservation,
  AssetWatchAffect,
  AssetWatchKind,
  AssetWatchServiceState,
  AssetWatchView,
  CrewReadinessObservation,
  DayEventObservation,
  DayPostingObservation,
  FieldExplainObservation,
  FieldYieldLimiterObservation,
  GrassFedCertificationObservation,
  HerdCareObservation,
  HerdDetailView,
  HerdObservation,
  NoticeObservation,
  ObservationOptions,
  PoultryBatchView,
  SaleableLotObservation,
  SalesObservation,
  WelfareCertificationObservation,
  WorkOrderObservation,
} from './observe.ts';
import {
  alertPriority,
  beneficialExpiryAlerts,
  byId,
  enterpriseAlerts,
  environmentalReadinessAlerts,
  forecastBandDay,
  herdPressureAlerts,
  labourComplianceObservation,
  labourReserveObservation,
  limeStalenessAlerts,
  mergeAlertsById,
  mergeNoticesById,
  NAMED_DEADLINE_HORIZON_DAYS,
  namedDeadlines,
  noticeEnablingTool,
  noticePriority,
  noticeSeverity,
  obligationDeadline,
  perennialPaybackAlerts,
  pestForecastAlerts,
  postharvestAlerts,
  previousDayResult,
  publishedForecastBand,
  resolveDate,
  salesAlertEnablingTool,
  scheduledDeadline,
  valueAddedAlerts,
  waterRightExpiryAlerts,
  weedManagementAlerts,
} from './observe-alerts.ts';
import { operationsLogAlerts } from './operations-log.ts';
import {
  optionIntrinsicValueCents,
  optionNightMark,
  optionTimeValueCents,
} from './options.ts';
import {
  parcelClosingCostsCents,
  parcelCostBasisCents,
  parcelSaleQuoteCents,
  startingLeaseBuyoutPricePerAcreCents,
} from './parcel-transfers.ts';
import { perennialBlockAlerts } from './perennial-blocks.ts';
import {
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  PEST_PROFILES,
  persistedProfileIdForGuild,
  pestCropValueCentsPerAcre,
  pestDegreeDayPressure,
  pestDegreeDayShare,
  pestLossBand,
  pestObservationAlerts,
  pestScoutingAccumulatedPressure,
  pestScoutingPressureComponents,
  pestTreatmentDecision,
  profileForCropState,
  projectResistanceTrajectory,
  sclerotiniaAffectsCrop,
  sclerotiniaDiseasePressure,
} from './pests.ts';
import {
  advanceStandDayWithClimate,
  alfalfaForageStageForGdd,
  CALIBRATED_DAILY_GDD,
  coverMixBiomassKgHa,
  coverMixGddFraction,
  coverMixStageForStand,
  frostEscapeProjectionFor,
  gddForDay,
  photoperiodFactor,
  predictedFloweringDayFor,
  projectedAnthesisDayPercentiles,
  STAGE_GDD_FRACTIONS,
  stageHoldForStand,
  vernalizationFraction,
} from './phenology.ts';
import { plantingMinSoilTempC } from './planting-soil-forecast.ts';
import {
  type GradedLotState,
  MAX_POSTHARVEST_LINES,
  POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
  postharvestLineCapacityKg,
  postharvestLineCondition,
  postharvestLineRemainingKg,
} from './postharvest.ts';
import { poultryAlerts, poultryNextActions } from './poultry.ts';
import {
  generatorReserveHoursForState,
  installedAutomationLoadKw,
  lowGeneratorReserveAlert,
  MAX_OUTAGE_DAYS,
  outageExtendBacked,
  powerAvailable,
  powerContinuitySummary,
  powerExportQuoteCents,
} from './power-system.ts';
import {
  predationAlerts,
  predationIntroductionMultiplier,
  predationLossWindowCents,
  predationRiskView,
} from './predation.ts';
import { visibleValidatedProfitOpportunities } from './profit-opportunities.ts';
import {
  PROTECTED_STRUCTURES,
  protectedCoverShare,
} from './protected-cultivation.ts';
import {
  zoneBriefingAlerts,
  zoneWorkOrderSlice,
} from './realism/zone-observation.ts';
import {
  COUNTERPARTY,
  landlordReputationKey,
  landlordReputationKeys,
  processorReputationKey,
  regulatorStandingView,
  reputationBand,
} from './reputation.ts';
import {
  bindingConstraintForCapacity,
  type CapacityMachineCatalog,
  capacityResourcesForState,
  capacityTruthView,
  type GoverningConstraint,
  handHarvestLabourRequirementForCrop,
  isTruckMachine,
  overheadReserveHoursForState,
  phaseCapacity,
  resolveOverheadReserveHours,
} from './scheduler/capacity.ts';
import {
  isPaused,
  OVERDUE_BUMP_CAP,
  overdueDays,
  pausedDays,
  schedulerFairnessSummary,
} from './scheduler/carry-over.ts';
import {
  boundTruckSlots,
  operatorQualifiedForOperation,
} from './scheduler/index.ts';
import { machineCapabilityVerdict } from './scheduler/machine-capability.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  allowedWorkOrderTransitions,
  assertCoverageInvariants,
  boundMachineIds,
  boundOperatorIds,
  coverageWorkedFraction,
  isResourceHoldingStatus,
  longestWaitingQueued,
  orderHoldsMachine,
  queueWaitTicks,
  STARVATION_WAIT_TICKS,
  TERMINAL_WORK_ORDER_STATUSES,
  WORK_ORDER_OPERATIONS,
  workOrderCoverageNote,
} from './scheduler/work-orders.ts';
import {
  environmentalQualityBreakdown,
  RESIDUE_NAV_BUCKET_CAP_CENTS,
  RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS,
  RESIDUE_NAV_PASS_CREDIT_CENTS,
} from './scoring.ts';
import {
  BASE_MOISTURE_ERROR_MM,
  moistureSensorCoverage,
  sensorIrrigationAdvice,
} from './sensor-irrigation.ts';
import { shopAlerts, shopFor } from './shop.ts';
import {
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  hydraulicConductivityMmPerHour,
  infiltrationCapacityMm,
  nitrateLeachingKgHa,
  plantAvailableWaterFraction,
  projectSoilTemperatureC as projectSoilTemperatureCSeries,
  projectWeedSeedbank,
  runoffDepthForEvent,
  runoffForField,
  saturationWaterMm,
  soilClassYieldMultiplier,
  soilTrafficabilityReason,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
  TRAFFICABILITY_MAX_WFPS,
  waterFilledPoreSpace,
  weedSeedbankProjectionBasis,
} from './soil.ts';
import { amendmentAlerts as soilAmendmentAlerts } from './soil-amendments.ts';
import {
  compactionSettlementUplift,
  compactionYieldFactor,
  deepCompactionLayerView,
  isStoneSensitiveCrop,
  limeStaleStatus,
  soilGradingQualityFactor,
  stoneBruiseDockagePct,
  stoneBruiseRiskPct,
  stoneCeilingByCrop,
  stoneDamageProbability,
  stoneDockageSensitivityForCrop,
} from './soil-grading.ts';
import {
  latestAvailableSoilTest,
  soilTestResultAvailable,
} from './soil-test.ts';
import {
  GRID_LOD_NOTICE_CODE,
  gridQualityFactorFor,
  zoneStripsForField,
} from './spatial/grid-tick.ts';
import {
  authoritativeApiaryBuyerBand,
  MAX_IP_PREMIUM_CENTS_PER_BU,
  SPECIALTY_PROGRAMME_TERMS,
  signedSpecialtyContractsFor,
  specialtyGateEnablingTool,
  specialtyGateEnablingTools,
  specialtyIdentityFailures,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
} from './specialty-contracts.ts';
import {
  sheepShearAlerts,
  speciesChoreAlerts,
  speciesChoreProjection,
  speciesChoreProjectionTruncated,
} from './species-husbandry.ts';
import { dryHoursSinceRainFor } from './spray-ticket-terms.ts';
import {
  pollinatorNoticeDaysRemaining,
  sprayerHygieneAlerts,
} from './sprayer-hygiene.ts';
import { FOUNDATION_BOUNDS, type TaskKind } from './state/foundation-seams.ts';
import {
  AUTOMATION_RULE_KINDS,
  type FarmState,
  type HerdState,
} from './state/types.ts';
import {
  FARM_CDL_EXEMPT_MILES,
  noShowProbFor,
  SPECIALTY_TASK_REQUIREMENTS,
  TASK_ASSIGNMENT_RETENTION_LIMIT,
  TASK_KIND_SPECS,
  TASK_OVERTIME_MULTIPLIER,
} from './task-assignments.ts';
import {
  stateDerivedTaxPosition,
  taxElectionState,
  taxYearIncomeCents,
} from './tax.ts';
import {
  DEFAULT_TILE_SYSTEM,
  effectiveDrainageCoefficientMmPerDay,
  fieldTrafficableForWork,
  TRAFFICABILITY_POND_MM,
  tileInstallationCostCents,
} from './tile-drainage.ts';
import {
  finalPlantingDayForCrop,
  floweringHeatRecordedFactor,
} from './timing-curves.ts';
import {
  TRANSPLANT_CROPS,
  TRANSPLANT_WINDOW_FORECAST_DAYS,
  transplantAlerts,
  transplantEstablishmentPreview,
  transplantNightForecast,
  transplantTargetPlantsPerAcre,
  transplantWeatherContextForField,
} from './transplants.ts';
import {
  finishedGoodPriceCentsPerKg,
  valueAddedDeadlineRowIsLive,
} from './value-added-processing.ts';
import {
  deadStockConditionSeverity,
  deadStockDeadlineHours,
} from './waste-system.ts';
import {
  controlledDrainageRetention,
  stockWaterHeated,
  waterOpsAlerts,
  waterSystemStatus,
} from './water-operations.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  BURST_REPAIR_WINDOW_DAYS,
  droughtSeverityForState,
  frostGuardActiveOn,
  frostPlantingGate,
  hasIrrigationSystem,
  pivotUniformityFactor,
  WINTERISATION_DEADLINE_DAY,
  winterisationStatus,
} from './water-rights.ts';
import {
  convectiveCellForDay,
  convectiveRainCorrelation,
  type DailyWeather,
  DRIFT_DEFAULT_BUFFER_M,
  dailyWeather,
  driftDepositionFactor,
  driftSetbackDistanceM,
  FORECAST_ADVISORY_BASIS,
  fieldWeather,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  frostHardinessForCrop,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_MIN_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  heatSpikeProbabilityForRegime,
  heatSpikeUpliftForDay,
  liveNormalDailyPrecipMm,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
  publishedFieldWeatherForField,
  REGIME_ET0_MULTIPLIER,
  REGIME_SOLAR_WIND,
  type SpikeProbabilityBand,
  weatherForField,
  weatherForStateRead,
  wetStateForDay,
} from './weather.ts';
import { wildlifeAlerts } from './wildlife.ts';
import {
  assessWorkWindow,
  effectiveWorkWindowSmokeIndex,
  SMOKE_RESTRICT_INDEX,
  workWindowAlerts,
  workWindowForDay,
} from './work-windows.ts';
import {
  taskReviewScore,
  workerPerformanceReport,
} from './worker-performance.ts';
import {
  CERT_EXAM_IDS,
  certExamPassProbability,
  GENERAL_CARE_MIN_SKILL,
  SKILL_REQUIRED_FOR_CARE_TASK,
  SPECIALTY_FOR_CARE_TASK,
  standingDutiesFor,
  standingDutyAlerts,
  WORKER_SPECIALTIES,
  workerSpecialtyFor,
} from './workforce.ts';
import {
  biologicalYield,
  continuousCornFactorForHistory,
  diseaseSeverityYieldFactor,
  harvestedYield,
  soilMemoryYieldFactor,
  WATERLOGGING_ONSET_WFPS,
} from './yield.ts';

/**
 * Surface pond depth for a field: the persisted drainage depth when a drainage
 * record exists, otherwise the WFPS-derived fallback shared by observations and
 * the field/drainage reads.
 */
export function fieldPondDepthMm(field: FarmState['fields'][number]): number {
  if (field.pondDepthMm !== undefined) {
    return field.pondDepthMm;
  }
  if (field.drainage?.pondDepthMm !== undefined) {
    return field.drainage.pondDepthMm;
  }
  return (
    Math.max(0, waterFilledPoreSpace(field.soil) - WATERLOGGING_ONSET_WFPS) *
    saturationWaterMm(field.soil)
  );
}

/**
 * Field-level trafficability reason. Purpose: a soil-only reason contradicts
 * `trafficable: false` while an active flood event or surface ponding blocks
 * work, so every read calls this single resolver.
 */
export function fieldTrafficabilityReason(
  state: FarmState,
  field: FarmState['fields'][number],
): string {
  const soilReason = soilTrafficabilityReason(field.soil);
  if (fieldTrafficableForWork(field, state.clock.day)) {
    if (isEventActive(state.events, 'flood', state.clock.ticks)) return 'flood';
    return 'trafficable';
  }
  if (soilReason === 'frozen') return soilReason;
  if (isEventActive(state.events, 'flood', state.clock.ticks)) return 'flood';
  if (fieldPondDepthMm(field) >= TRAFFICABILITY_POND_MM) return 'ponded';
  return soilReason;
}

export interface NectarWindowReadout {
  readonly bloomActive: boolean;
  readonly cutBlackoutUntilDay: number | null;
  readonly cutBlackoutUntilYearIndex: number | null;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface VernalizationReadout {
  readonly hours: number;
  readonly requiredHours: number;
  readonly shortfallHours: number;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface DrainageRetentionReadout {
  readonly fraction: number;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface PopulationBonusSplitReadout {
  readonly population: number;
  readonly target: number | null;
  readonly establishmentBonusPct: number;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface DriftGeometryReadout {
  readonly windMs: number;
  readonly windDirectionDeg: number;
  readonly bufferM: number;
  readonly setbackM: number;
  readonly nearestTargetDistanceM: number | null;
  readonly depositionFactor: number;
  readonly windTowardSensitive: boolean;
  readonly enablingTool: string;
}

export interface ApiaryDriftGeometryReadout {
  readonly placement: string | null;
  readonly nearestTargetDistanceKm: number | null;
  readonly exposureFactor: number;
  /** Today's wind speed the drift geometry is read against, m/s. */
  readonly windMs?: number;
  /** Today's wind direction in degrees, for the drift bearing. */
  readonly windDirectionDeg?: number;
  readonly basis: string;
  readonly enablingTool: string;
}

/** Rotation verdict published per paddock; READY is the only passing code. */
export type PaddockRotationCode =
  | 'READY'
  | 'FENCE_DOWN'
  | 'WATER_FROZEN'
  | 'PASTURE_REST_REQUIRED';

/** Parasite band from the rest days still needed to reach the clean floor. */
export type PaddockParasiteBand = 'clean' | 'low' | 'moderate' | 'high';

/** Residual sward band; `unknown` when the paddock has no persisted residual. */
export type PaddockResidualBand = 'ok' | 'low' | 'unknown';

export interface PaddockCleanReadout {
  readonly paddockId: string;
  readonly parasiteLoad: number;
  readonly parasiteLoadFloor: number;
  readonly daysToClean: number;
  readonly restDays: number;
  readonly restDaysRequired: number;
  readonly basis: string;
  readonly enablingTool: string;
  readonly acres?: number;
  readonly forageKgHa?: number;
  readonly residualCm?: number | null;
  readonly residualBand?: PaddockResidualBand;
  readonly parasiteBand?: PaddockParasiteBand;
  readonly fenceOk?: boolean;
  readonly waterHeated?: boolean;
  /** Usable drinking-water share on this paddock today. */
  readonly drinkableWaterShare?: number;
  /** Herd standing in the paddock, or null when it is empty. */
  readonly herdId?: string | null;
  /** Standing herd's last graze stamp (days-grazed signal), or null. */
  readonly lastGrazeDay?: number | null;
  readonly lastGrazeYearIndex?: number | null;
  /** Crop-year days since the standing herd last grazed, or null. */
  readonly daysSinceGraze?: number | null;
  /** Shared rotation gate verdict (fence, water freeze, rest). */
  readonly rotation?: {
    readonly ok: boolean;
    readonly code: PaddockRotationCode;
    readonly restDaysShort: number;
  };
}

/** One herd's stocking pressure against the shared pasture acres. */
export interface PastureStockingReadout {
  readonly herdId: string;
  readonly speciesId: string;
  readonly head: number;
  readonly animalUnits: number;
  /** Aggregate animal units sharing this herd's pasture/paddock. */
  readonly groupAnimalUnits?: number;
  readonly pastureAcres: number;
  readonly densityAuHa: number;
  readonly sustainableAuHa: number;
  readonly conditionPenalty: number;
  readonly mortalityUplift: number;
  /** Ceiling on the condition penalty, in condition points. */
  readonly conditionPenaltyCap: number;
  /** Ceiling on the daily mortality uplift, as a probability. */
  readonly mortalityUpliftCap: number;
  readonly overstocked: boolean;
  readonly basis: string;
  readonly enablingTool: string;
}

export interface CombustionRiskReadout {
  readonly lotId: string;
  readonly inventoryLotId: string;
  readonly fieldId: string;
  readonly combustionRiskPct: number;
  readonly riskBand: 'none' | 'low' | 'high';
  readonly basis: string;
  readonly enablingTool: string;
}

export interface EnvironmentalDerivedReadout {
  readonly nectarWindow: readonly NectarWindowReadout[];
  readonly vernalization: readonly VernalizationReadout[];
  readonly drainageRetention: readonly DrainageRetentionReadout[];
  readonly populationBonusSplit: readonly PopulationBonusSplitReadout[];
  readonly driftGeometry: readonly DriftGeometryReadout[];
  readonly graze: readonly PaddockCleanReadout[];
  /** Per-herd stocking pressure; empty when no pasture acres are assigned. */
  readonly stocking: readonly PastureStockingReadout[];
  /** Total assigned pasture acres across every field. */
  readonly pastureAcres: number;
  /** Grazing acres one animal-unit-month carries at sustainable stocking. */
  readonly acresPerAum: number;
  readonly combustion: readonly CombustionRiskReadout[];
  readonly spikeProbabilityBand: SpikeProbabilityBand;
  readonly waterStressed: boolean;
  readonly enablingTool: string;
  readonly forageBudgetClosure?: ForageBudgetClosure;
  readonly replacementPressure?: ReplacementPressureView;
  readonly grazingReserve?: GrazingReserveView & {
    readonly coverDays: number;
    readonly dailyForageDemandKg: number;
  };
}

export const PARASITE_CLEAN_FLOOR = 0.01;
export const HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = Math.round(
  HEAT_SPIKE_PROBABILITY * 100,
);
export const HEAT_SPIKE_PUBLISHED_MIN_UPLIFT_C = HEAT_SPIKE_MIN_UPLIFT_C;
export const HEAT_SPIKE_PUBLISHED_MAX_UPLIFT_C = HEAT_SPIKE_MAX_UPLIFT_C;

/** Published summer heat-spike envelope with the live regime and today's uplift. */
function spikeProbabilityBandReadout(
  state: FarmState,
  seed?: string,
): SpikeProbabilityBand {
  const regimeKind = state.climate?.regime?.kind ?? 'neutral';
  const heatSpikeEnabled = state.climate?.heatSpikeEnabled !== false;
  const upliftSeed = seed ?? state.runConfig?.weatherSeed;
  const todayUpliftC =
    upliftSeed === undefined
      ? undefined
      : heatSpikeUpliftForDay(
          upliftSeed,
          state.clock.day,
          regimeKind,
          heatSpikeEnabled,
        );
  return {
    probabilityPct: HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT,
    minUpliftC: HEAT_SPIKE_PUBLISHED_MIN_UPLIFT_C,
    maxUpliftC: HEAT_SPIKE_PUBLISHED_MAX_UPLIFT_C,
    activeMonths: [6, 7, 8],
    basis:
      'weather.ts#applyClimateRegime / weather.ts#applyClimateRegimeState seeded heat-spike draw for crop-year months 6-8 (dailyWeather is the base draw)',
    enablingTool: 'get_weather_forecast',
    regimeKind,
    regimeProbabilityPct: Math.round(
      heatSpikeProbabilityForRegime(regimeKind) * 100,
    ),
    ...(todayUpliftC === undefined ? {} : { todayUpliftC }),
    heatSpikeEnabled,
  };
}

declare module './observe.ts' {
  interface HerdCareObservation {
    readonly diagnostics?: readonly {
      readonly kind: string;
      readonly value: number;
      readonly basis: string;
      readonly yearIndex: number;
      readonly day: number;
    }[];
  }
  interface FieldObservation {
    readonly nectarWindow?: NectarWindowReadout;
    readonly vernalization?: VernalizationReadout;
    readonly drainageRetention?: DrainageRetentionReadout;
    readonly populationBonusSplit?: PopulationBonusSplitReadout;
    readonly driftGeometry?: DriftGeometryReadout;
  }
  interface ApiaryObservation {
    readonly nectarWindow?: NectarWindowReadout;
    readonly nectarSeason?: {
      readonly startDay: number;
      readonly endDay: number;
      readonly active: boolean;
      readonly dailyNectarFlowKg: number;
    };
    readonly driftGeometry?: ApiaryDriftGeometryReadout;
  }
}

function fieldNectarWindow(
  field: FarmState['fields'][number],
  clock: FarmState['clock'],
): NectarWindowReadout {
  const cutDay = field.lastForageCutDay;
  const cutOrdinal =
    cutDay === undefined
      ? undefined
      : (field.lastForageCutYearIndex ?? clock.yearIndex) * 365 + cutDay;
  const clockOrdinal = clock.yearIndex * 365 + clock.day;
  const inBlackout =
    cutOrdinal !== undefined &&
    clockOrdinal - cutOrdinal >= 0 &&
    clockOrdinal - cutOrdinal <= FORAGE_CUT_NECTAR_WINDOW_DAYS;
  const bonus = bloomBonusForField({
    ...(field.cropStand?.cropId === undefined
      ? {}
      : { cropId: field.cropStand.cropId }),
    hasStand: field.cropStand !== undefined,
    ...(field.cropStand?.stage === undefined
      ? {}
      : { stage: field.cropStand.stage }),
    ...(cutOrdinal === undefined ? {} : { cutOrdinal, clockOrdinal }),
  });
  const bloomActive = !inBlackout && bonus.blooming;
  const cutUntil =
    cutDay === undefined
      ? undefined
      : cutBlackoutUntilDate({
          cutYearIndex: field.lastForageCutYearIndex ?? clock.yearIndex,
          cutDay,
        });
  return {
    bloomActive,
    cutBlackoutUntilDay: cutUntil?.untilDay ?? null,
    cutBlackoutUntilYearIndex: cutUntil?.untilYearIndex ?? null,
    basis: inBlackout
      ? bonus.note
      : bloomActive
        ? bonus.note
        : 'no active nectar bloom on this field',
    enablingTool: inBlackout ? 'manage_forage' : 'manage_bees',
  };
}

function vernalizationReadout(
  stand: FarmState['fields'][number]['cropStand'],
): VernalizationReadout | undefined {
  if (stand === undefined) return undefined;
  // Chilling is a vernalizing-crop requirement; serving its band for every
  // stand made a corn or apple field look wheat-vernalized.
  if (stand.cropId !== 'winter_wheat' && stand.vernalizationIncluded !== true) {
    return undefined;
  }
  const hours = stand.vernalizationHours ?? 0;
  const requiredHours = WINTER_WHEAT_CHILLING_HOURS;
  return {
    hours,
    requiredHours,
    shortfallHours: Math.round(Math.max(0, requiredHours - hours) * 10) / 10,
    basis:
      hours >= requiredHours
        ? 'persisted chilling hours satisfy the winter-wheat requirement'
        : 'persisted chilling hours short of the winter-wheat requirement',
    enablingTool: 'get_field_status',
  };
}

export function drainageRetentionReadout(
  field: FarmState['fields'][number],
  clock: FarmState['clock'],
): DrainageRetentionReadout {
  const drainage = field.drainage;
  const fraction =
    Math.round(controlledDrainageRetention(drainage, clock.day) * 1000) / 1000;
  return {
    fraction,
    basis:
      drainage?.outletControl === 'controlled'
        ? `controlled outlet set on day ${drainage.outletSetDay ?? clock.day}${drainage.outletBlocked === true ? '; outlet blocked' : ''}`
        : 'free outlet: no water-table retention applied',
    enablingTool: 'manage_water_ops',
  };
}

function populationBonusSplitReadout(
  field: FarmState['fields'][number],
): PopulationBonusSplitReadout | undefined {
  const stand = field.cropStand;
  if (stand === undefined) return undefined;
  return {
    population: stand.emergedPlantsPerAcre ?? 0,
    target: stand.targetPlantsPerAcre ?? null,
    establishmentBonusPct: Math.max(
      field.establishmentBonusPct ?? 0,
      field.transplantBonusPct ?? 0,
    ),
    basis:
      'emerged plants are population truth; transplant establishment bonus is a separate persisted credit',
    enablingTool:
      field.transplantBonusPct === undefined
        ? 'get_field_status'
        : 'raise_transplants',
  };
}

function driftGeometryReadout(
  state: FarmState,
  field: FarmState['fields'][number],
  weatherView: { readonly windMs: number; readonly windDirectionDeg: number },
): DriftGeometryReadout {
  const sourceM = publishedFieldWeatherForField(field).locationM;
  const exposed = (state.neighbours ?? []).filter(
    (neighbour) =>
      neighbour.sensitiveCrop ||
      neighbour.kind === 'water_body' ||
      neighbour.kind === 'beekeeper',
  );
  let nearest:
    | { readonly distanceKm: number; readonly bearingDeg: number }
    | undefined;
  let mostAligned:
    | {
        readonly distanceKm: number;
        readonly bearingDeg: number;
        readonly alignmentDeg: number;
      }
    | undefined;
  for (const neighbour of exposed) {
    const bearingDeg = NEIGHBOUR_BEARING_DEG[neighbour.bearing];
    if (nearest === undefined || neighbour.distanceKm < nearest.distanceKm) {
      nearest = {
        distanceKm: neighbour.distanceKm,
        bearingDeg,
      };
    }
    const alignmentDeg = bearingAlignmentDeg(
      weatherView.windDirectionDeg,
      bearingDeg,
    );
    if (
      mostAligned === undefined ||
      alignmentDeg < mostAligned.alignmentDeg ||
      (alignmentDeg === mostAligned.alignmentDeg &&
        neighbour.distanceKm < mostAligned.distanceKm)
    ) {
      mostAligned = {
        distanceKm: neighbour.distanceKm,
        bearingDeg,
        alignmentDeg,
      };
    }
  }
  const sprayCropId = representativeFieldStand(field)?.cropId;
  const labelBufferM = Math.max(
    0,
    ...labeledProtectionProductsForCrop(sprayCropId ?? '')
      .map((productId) => CROP_PROTECTION_LABELS[productId]?.bufferM ?? 0)
      .filter((value) => Number.isFinite(value)),
  );
  const bufferM = labelBufferM > 0 ? labelBufferM : DRIFT_DEFAULT_BUFFER_M;
  const targetBearingDeg = mostAligned?.bearingDeg ?? 0;
  const alignmentDeg =
    mostAligned === undefined
      ? 0
      : bearingAlignmentDeg(weatherView.windDirectionDeg, targetBearingDeg);
  const setbackM = driftSetbackDistanceM({
    baseBufferM: bufferM,
    windMs: weatherView.windMs,
    alignmentDeg,
  });
  const depositionFactor =
    mostAligned === undefined
      ? 0
      : Math.round(
          driftDepositionFactor({
            windMs: weatherView.windMs,
            windDirectionDeg: weatherView.windDirectionDeg,
            sourceM,
            targetM: {
              xM:
                sourceM.xM +
                Math.sin((targetBearingDeg * Math.PI) / 180) *
                  mostAligned.distanceKm *
                  1000,
              yM:
                sourceM.yM +
                Math.cos((targetBearingDeg * Math.PI) / 180) *
                  mostAligned.distanceKm *
                  1000,
            },
            bufferM: setbackM,
          }) * 1000,
        ) / 1000;
  return {
    windMs: weatherView.windMs,
    windDirectionDeg: weatherView.windDirectionDeg,
    bufferM,
    setbackM,
    nearestTargetDistanceM:
      nearest === undefined ? null : Math.round(nearest.distanceKm * 1000),
    depositionFactor,
    windTowardSensitive:
      mostAligned !== undefined &&
      windTowardSensitiveFromBearing({
        windDirectionDeg: weatherView.windDirectionDeg,
        targetBearingDeg,
      }),
    enablingTool: 'get_drift_risk',
  };
}

function paddockCleanReadout(
  paddock: {
    readonly id: string;
    readonly acres?: number;
    readonly forageKgHa?: number;
    readonly parasiteLoad?: number;
    readonly restDays: number;
    readonly residualCm?: number;
    readonly fenceOk?: boolean;
    readonly waterHeated?: boolean;
  },
  context: {
    readonly tMinC: number;
    readonly clockOrdinal: number;
    readonly herdByPaddockId: ReadonlyMap<
      string,
      {
        readonly id: string;
        readonly lastGrazeDay?: number;
        readonly lastGrazeYearIndex?: number;
        /** The standing herd's own trough heater (herd/paddock/water-ops). */
        readonly waterHeated?: boolean;
      }
    >;
  },
): PaddockCleanReadout {
  const load = Math.max(0, paddock.parasiteLoad ?? 0);
  const decayPerDay = PARASITE_DECAY_PER_REST_DAY;
  const daysToClean = parasiteDaysToClean(load);
  const fenceOk = paddock.fenceOk ?? true;
  const herd = context.herdByPaddockId.get(paddock.id);
  const waterHeated =
    paddock.waterHeated === true || herd?.waterHeated === true;
  const gate = rotationGate({
    paddockId: paddock.id,
    restDays: paddock.restDays,
    fenceOk,
    waterHeated,
    tMinC: context.tMinC,
  });
  const rotationCode: PaddockRotationCode = gate.ok
    ? 'READY'
    : (gate.code ?? 'PASTURE_REST_REQUIRED');
  const residualCm = paddock.residualCm;
  const lastGrazeDay = herd?.lastGrazeDay ?? null;
  const lastGrazeYearIndex = herd?.lastGrazeYearIndex ?? null;
  const daysSinceGraze =
    lastGrazeDay === null || lastGrazeYearIndex === null
      ? null
      : Math.max(
          0,
          context.clockOrdinal - (lastGrazeYearIndex * 365 + lastGrazeDay),
        );
  return {
    paddockId: paddock.id,
    parasiteLoad: load,
    parasiteLoadFloor: PARASITE_CLEAN_FLOOR,
    daysToClean,
    restDays: paddock.restDays,
    restDaysRequired: PADDOCK_REST_DAYS_REQUIRED,
    basis: `geometric parasite decay at ${decayPerDay} per rest day toward floor ${PARASITE_CLEAN_FLOOR}; health penalty is nightly while condition score accrues over multiple weeks`,
    enablingTool: daysToClean === 0 ? 'check_rotation' : 'rotate_pasture',
    ...(paddock.acres === undefined ? {} : { acres: paddock.acres }),
    ...(paddock.forageKgHa === undefined
      ? {}
      : { forageKgHa: paddock.forageKgHa }),
    residualCm: residualCm ?? null,
    residualBand:
      residualCm === undefined
        ? 'unknown'
        : residualCm < RESIDUAL_MIN_CM
          ? 'low'
          : 'ok',
    parasiteBand:
      daysToClean === 0
        ? 'clean'
        : daysToClean <= 7
          ? 'low'
          : daysToClean <= PADDOCK_REST_DAYS_REQUIRED
            ? 'moderate'
            : 'high',
    fenceOk,
    waterHeated,
    drinkableWaterShare: paddockWaterShare({
      tMinC: context.tMinC,
      waterHeated,
    }),
    herdId: herd?.id ?? null,
    lastGrazeDay,
    lastGrazeYearIndex,
    daysSinceGraze,
    rotation: {
      ok: gate.ok,
      code: rotationCode,
      restDaysShort: gate.restDaysShort ?? 0,
    },
  };
}

function pastureStockingReadouts(
  state: FarmState,
  pastureAcres: number,
): PastureStockingReadout[] {
  if (pastureAcres <= 0) return [];
  const { byHerdId } = pastureGrazingGroups({
    herds: state.livestock,
    paddocks: state.paddocks,
    pastureAcres,
  });
  return state.livestock.flatMap((herd) => {
    const group = byHerdId.get(herd.id);
    if (group === undefined) return [];
    const head = Math.max(0, herd.head);
    if (head <= 0) return [];
    const densityHead = Number.isSafeInteger(head) ? head : Math.round(head);
    const auPerHead = auPerHeadForSpecies(herd.speciesId);
    const animalUnits = Math.round(densityHead * auPerHead * 1000) / 1000;
    const densityAuHa = stockingDensityAuHa(
      {
        head: group.animalUnits,
        animalUnitPerHead: 1,
        dailyForageKgPerAu: 0,
      },
      group.acres,
    );
    const sustainableAuHa = sustainableAuPerHaForSpecies(herd.speciesId);
    const conditionPenalty = overstockingConditionPenalty(
      densityAuHa,
      sustainableAuHa,
    );
    const mortalityUplift = overstockingMortalityUplift(
      densityAuHa,
      sustainableAuHa,
    );
    return [
      {
        herdId: herd.id,
        speciesId: herd.speciesId,
        head,
        animalUnits,
        groupAnimalUnits: Math.round(group.animalUnits * 1000) / 1000,
        pastureAcres: Math.round(group.acres * 100) / 100,
        densityAuHa: Math.round(densityAuHa * 1000) / 1000,
        sustainableAuHa,
        conditionPenalty: Math.round(conditionPenalty * 1000) / 1000,
        mortalityUplift: Math.round(mortalityUplift * 1_000_000) / 1_000_000,
        conditionPenaltyCap: OVERSTOCKING_CONDITION_PENALTY_CAP,
        mortalityUpliftCap: OVERSTOCKING_MORTALITY_UPLIFT_CAP,
        overstocked: densityAuHa > sustainableAuHa,
        basis:
          'shared animal units over the shared grazeable pasture acres, priced by the shared overstocking band',
        enablingTool: 'assign_pasture',
      },
    ];
  });
}

function combustionRiskReadouts(state: FarmState): CombustionRiskReadout[] {
  const lots = forageFor(state)?.lots ?? [];
  return lots
    .filter((lot) => (lot.combustionRiskPct ?? 0) > 0 && !lot.depleted)
    .map((lot) => {
      const pct = lot.combustionRiskPct ?? 0;
      return {
        lotId: lot.id,
        inventoryLotId: lot.inventoryLotId,
        fieldId: lot.fieldId,
        combustionRiskPct: pct,
        riskBand: pct >= 10 ? 'high' : pct >= 4 ? 'low' : 'none',
        basis: `persisted nightly combustion draw stamped at baling from ${lot.moisturePct}% moisture`,
        enablingTool: 'manage_storage',
      };
    });
}

export function projectEnvironmentalDerived(
  state: FarmState,
  weatherView: {
    readonly windMs: number;
    readonly windDirectionDeg: number;
    readonly tMaxC: number;
    readonly tMinC: number;
    readonly precipMm: number;
  },
): EnvironmentalDerivedReadout {
  const { clock } = state;
  const droughtActive = droughtActiveForState(state, clock);
  const droughtSeverity = droughtSeverityForState(state);
  const nectarWindow = state.fields.map((field) =>
    fieldNectarWindow(field, clock),
  );
  const vernalization = state.fields.flatMap((field) => {
    const readout = vernalizationReadout(
      field.cropStand ?? representativeFieldStand(field),
    );
    return readout === undefined ? [] : [readout];
  });
  const drainageRetention = state.fields.map((field) =>
    drainageRetentionReadout(field, clock),
  );
  const populationBonusSplit = state.fields.flatMap((field) => {
    const readout = populationBonusSplitReadout(field);
    return readout === undefined ? [] : [readout];
  });
  const driftGeometry = state.fields.map((field) =>
    driftGeometryReadout(state, field, weatherView),
  );
  const paddocks = [
    ...(state.paddocks ?? []),
    ...state.fields.flatMap((field) =>
      field.coverGrazingPaddock === undefined
        ? []
        : [field.coverGrazingPaddock],
    ),
  ];
  const herdByPaddockId = new Map<
    string,
    {
      readonly id: string;
      readonly lastGrazeDay?: number;
      readonly lastGrazeYearIndex?: number;
    }
  >();
  for (const herd of state.livestock) {
    if (herd.paddockId !== undefined) {
      herdByPaddockId.set(herd.paddockId, {
        id: herd.id,
        ...(herd.lastGrazeDay === undefined
          ? {}
          : { lastGrazeDay: herd.lastGrazeDay }),
        ...(herd.lastGrazeYearIndex === undefined
          ? {}
          : { lastGrazeYearIndex: herd.lastGrazeYearIndex }),
        waterHeated: stockWaterHeated(state, herd, clock.day),
      });
    }
  }
  const pastureAcres = grazeablePastureAcres(state.fields);
  return {
    nectarWindow,
    vernalization,
    drainageRetention,
    populationBonusSplit,
    driftGeometry,
    graze: paddocks.map((paddock) =>
      paddockCleanReadout(paddock, {
        tMinC: weatherView.tMinC,
        clockOrdinal: clock.yearIndex * 365 + clock.day,
        herdByPaddockId,
      }),
    ),
    stocking: pastureStockingReadouts(state, pastureAcres),
    pastureAcres: Math.round(pastureAcres * 100) / 100,
    acresPerAum: GRAZING_ACRES_PER_AUM,
    combustion: combustionRiskReadouts(state),
    spikeProbabilityBand: spikeProbabilityBandReadout(state),
    waterStressed: state.apiary.some(
      (entry) =>
        colonyWaterObservation(entry.colony, {
          tMaxC: weatherView.tMaxC,
          droughtSeverity: droughtActive ? droughtSeverity : 0,
        }).waterStressed,
    ),
    enablingTool: 'get_field_status',
    ...(forageFor(state)?.budget === undefined
      ? {}
      : { forageBudgetClosure: forageBudgetClosure(state) }),
    ...((state.genetics?.records?.length ?? 0) === 0
      ? {}
      : { replacementPressure: replacementPressureView(state) }),
    ...(state.fields.some((field) => (field.pastureAcres ?? 0) > 0)
      ? {
          grazingReserve: {
            ...grazingReserveView(state),
            coverDays: forageCoverDays(state),
            dailyForageDemandKg: forageDailyDemandKg(state),
          },
        }
      : {}),
  };
}

/** Daily grazed-forage demand across the herd, in kg/day. */
function forageDailyDemandKg(state: FarmState): number {
  const total = state.livestock.reduce(
    (sum, herd) =>
      sum +
      Math.max(0, herd.head) * dailyForageAllowanceKgPerHead(herd.speciesId),
    0,
  );
  return Math.round(total * 10) / 10;
}

/**
 * Welfare certification card from the same catalog definition and welfare
 * report every sale path reads. Purpose: the animals and certification desks
 * get program terms, covered livestock products, processor outlets, the
 * enrolled application and bounded per-herd standing without re-deriving any
 * of them. Absent when the farm has no herds and no enrolled application.
 */
export function welfareCertificationView(
  state: FarmState,
): WelfareCertificationObservation | undefined {
  const { clock } = state;
  const definitionRow = certificationRows().certifications.find(
    (row) => row.category === 'welfare',
  );
  if (definitionRow === undefined) return undefined;
  const application = (
    state.extendedSystems?.certifications?.applications ?? []
  ).find((candidate) => candidate.certificationId === definitionRow.id);
  const herds = farmWelfare(state, clock)
    .herds.slice(0, SALES_SLICE_LIMIT)
    .map((report) => ({
      herdId: report.herdId,
      speciesId: report.speciesId,
      score: report.score,
      band: report.band,
      meetsStandard: report.meetsMinimumStandard,
      premiumMultiplier: report.premiumMultiplier,
      issues: report.issues.slice(0, 4),
    }));
  if (herds.length === 0 && application === undefined) return undefined;
  const definition = definitionRow as Parameters<
    typeof certificationRecordsComplete
  >[1];
  const status =
    application === undefined
      ? 'not_enrolled'
      : certificationStatusFromState(application, clock);
  const recordsComplete =
    application !== undefined &&
    certificationRecordsComplete(application, definition, clock);
  const enablingTool =
    application === undefined
      ? undefined
      : status === 'suspended'
        ? 'reinstate_certification'
        : status === 'expired'
          ? 'apply_certification'
          : status === 'certified' && !recordsComplete
            ? 'log_certification_record'
            : 'get_certifications';
  return {
    certificationId: definitionRow.id,
    name: definitionRow.name,
    status,
    premiumPct: definitionRow.premium_pct,
    // The certification program pays its own premium (requires enrolment,
    // records and an audit); it is distinct from the score-based welfare
    // multiplier published below. Publish both explicitly so a reader cannot
    // mistake the 8% program premium for the score premium.
    certificationPremiumPct: definitionRow.premium_pct,
    welfareScorePremiumMaxPct: Math.round(WELFARE_MAX_PREMIUM * 100),
    feeCentsPerAcre: definitionRow.fee_cents_per_acre,
    auditChancePct: definitionRow.audit_probability_pct,
    annualRecordRequirement: definitionRow.annual_record_requirement,
    annualRecordDueDay: CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
    ...(enablingTool === undefined ? {} : { enablingTool }),
    transitionYears: definitionRow.transition_years,
    minimumStandard: WELFARE_MINIMUM_STANDARD,
    premiumFloor: WELFARE_PREMIUM_FLOOR,
    ...(application === undefined
      ? {}
      : {
          transitionStartedYearIndex: application.startedAt.yearIndex,
          transitionStartedDay: application.startedAt.day,
          ...(application.certifiedAt === undefined
            ? {}
            : {
                transitionCertifiedYearIndex: application.certifiedAt.yearIndex,
                transitionCertifiedDay: application.certifiedAt.day,
              }),
          transitionDaysRemaining: certificationDaysRemaining(
            application,
            definition,
            clock,
          ),
        }),
    premiumCarryoverOnly: certificationUnreachableThisRun(definition, clock, {
      ...(state.runConfig?.runHorizonDays === undefined
        ? {}
        : { runHorizonDays: state.runConfig.runHorizonDays }),
    }),
    activationNote: certificationActivationNote(definition, clock, {
      ...(state.runConfig?.runHorizonDays === undefined
        ? {}
        : { runHorizonDays: state.runConfig.runHorizonDays }),
    }),
    productIds: [...(definitionRow.product_ids ?? [])],
    processorOutlets: (marketRows().processors ?? []).map((processor) => ({
      id: processor.id,
      name: processor.name,
    })),
    recordsComplete,
    recordCount: application?.recordCount ?? 0,
    expectedRecords:
      application === undefined
        ? 0
        : certificationExpectedRecords(application, definition, clock),
    eligibleAcres: certificationEligibleAcres(definition, state),
    herds,
  };
}

/** Dated certification records carried into the grass-fed card. */
const GRASS_FED_RECORD_SLICE_LIMIT = 12;

/**
 * Grass-fed certification card from the same catalog definition, grazing state and
 * enrolment gate every sale path reads; absent with no grazing herds, pasture or
 * enrolled application.
 */
export function grassFedCertificationView(
  state: FarmState,
): GrassFedCertificationObservation | undefined {
  const { clock } = state;
  const definitionRow = certificationRows().certifications.find(
    (row) => row.category === 'grass_fed',
  );
  if (definitionRow === undefined) return undefined;
  const application = (
    state.extendedSystems?.certifications?.applications ?? []
  ).find((candidate) => candidate.certificationId === definitionRow.id);
  const grazingHerds = state.livestock
    .filter((herd) => herd.paddockId !== undefined || herd.housing === 'range')
    .slice(0, SALES_SLICE_LIMIT)
    .map((herd) => ({
      herdId: herd.id,
      speciesId: herd.speciesId,
      head: herd.head,
      housing: herd.housing ?? 'confined',
      paddockId: herd.paddockId ?? null,
    }));
  const pastureAcres =
    Math.round(grazeablePastureAcres(state.fields) * 100) / 100;
  const paddockCount = (state.paddocks ?? []).length;
  if (
    grazingHerds.length === 0 &&
    pastureAcres <= 0 &&
    paddockCount === 0 &&
    application === undefined
  ) {
    return undefined;
  }
  const definition = definitionRow as Parameters<
    typeof certificationRecordsComplete
  >[1];
  const eligibility = certificationPracticeReady(definition, state);
  const records = (application?.records ?? [])
    .slice(-GRASS_FED_RECORD_SLICE_LIMIT)
    .map((record) => ({
      herdId: record.herdId ?? null,
      fieldId: record.fieldId ?? null,
      kind: record.kind,
      day: record.day,
      yearIndex: record.yearIndex,
    }));
  const status =
    application === undefined
      ? 'not_enrolled'
      : certificationStatusFromState(application, clock);
  const recordsComplete =
    application !== undefined &&
    certificationRecordsComplete(application, definition, clock);
  const enablingTool =
    application === undefined
      ? undefined
      : status === 'suspended'
        ? 'reinstate_certification'
        : status === 'certified' && !recordsComplete
          ? 'log_certification_record'
          : 'get_certifications';
  return {
    certificationId: definitionRow.id,
    name: definitionRow.name,
    status,
    premiumPct: definitionRow.premium_pct,
    feeCentsPerAcre: definitionRow.fee_cents_per_acre,
    auditChancePct: definitionRow.audit_probability_pct,
    annualRecordRequirement: definitionRow.annual_record_requirement,
    annualRecordDueDay: CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
    transitionYears: definitionRow.transition_years,
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(application === undefined
      ? {}
      : {
          transitionStartedYearIndex: application.startedAt.yearIndex,
          transitionStartedDay: application.startedAt.day,
          ...(application.certifiedAt === undefined
            ? {}
            : {
                transitionCertifiedYearIndex: application.certifiedAt.yearIndex,
                transitionCertifiedDay: application.certifiedAt.day,
              }),
          transitionDaysRemaining: certificationDaysRemaining(
            application,
            definition,
            clock,
          ),
        }),
    premiumCarryoverOnly: certificationUnreachableThisRun(definition, clock, {
      ...(state.runConfig?.runHorizonDays === undefined
        ? {}
        : { runHorizonDays: state.runConfig.runHorizonDays }),
    }),
    activationNote: certificationActivationNote(definition, clock, {
      ...(state.runConfig?.runHorizonDays === undefined
        ? {}
        : { runHorizonDays: state.runConfig.runHorizonDays }),
    }),
    productIds: [...(definitionRow.product_ids ?? [])],
    recordsComplete,
    recordCount: application?.recordCount ?? 0,
    expectedRecords:
      application === undefined
        ? 0
        : certificationExpectedRecords(application, definition, clock),
    records,
    grazingHerds,
    pasture: { pastureAcres, paddockCount },
    eligibility,
    notModelled: [
      'per-animal diet and forage share are not tracked; the claim is farm-level',
      'grazing bouts are not kept as a season log; a herd keeps only its last graze day and a paddock its rest, residual and parasite state',
      'a grazing move alone does not corroborate a certification record; file a dated record against completed herd work',
    ],
  };
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/**
 * Welfare multiplier the livestock-product sale path will apply for this lot:
 * the head-weighted score of the source species' live herds, or the carried
 * processing-time score once the herd is gone. `null` when the product has no
 * welfare-bearing source herd.
 */
function livestockProductWelfareMultiplier(
  state: FarmState,
  productId: string,
  lot: FarmState['inventory'][number],
): number | null {
  const speciesIds = livestockProductSpeciesIds(productId);
  if (speciesIds.length === 0) return null;
  const herds = state.livestock.filter((herd) =>
    speciesIds.includes(herd.speciesId),
  );
  if (herds.length === 0) {
    const carried = (
      lot as { readonly processingQuality?: { readonly welfareScore?: number } }
    ).processingQuality?.welfareScore;
    return typeof carried === 'number' ? welfarePremiumMultiplier(carried) : 1;
  }
  const totalHead = herds.reduce(
    (total, herd) => total + Math.max(1, herd.head),
    0,
  );
  const score = Math.round(
    herds.reduce(
      (total, herd) =>
        total +
        herdWelfare(state, herd, state.clock).score * Math.max(1, herd.head),
      0,
    ) / Math.max(1, totalHead),
  );
  return welfarePremiumMultiplier(score);
}

/**
 * Saleable egg-lot quote that mirrors `sellLivestockProduct`: catalog base
 * (cents/dozen) x canonical grade discount x shell quality x housing premium x
 * welfare premium. Also publishes the spot friction preview where the sale
 * handler will post it.
 */
function buildEggSaleableLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
  pledge: {
    readonly pledged: boolean;
    readonly payoffReady: boolean;
    readonly lienReleased: boolean;
    readonly lienTool?: 'release_lien' | 'pay_off_lien';
  },
  quoteTime: {
    readonly quoteYearIndex: number;
    readonly quoteDay: number;
    readonly quoteAgeDays: number;
  },
): SaleableLotObservation {
  const origin = (lot as { readonly origin?: { readonly herdId?: string } })
    .origin;
  const sourceHerd =
    origin?.herdId === undefined
      ? undefined
      : state.livestock.find((herd) => herd.id === origin.herdId);
  const grade =
    typeof lot.grade === 'string' && lot.grade.length > 0
      ? lot.grade
      : sourceHerd === undefined
        ? null
        : eggGradeForHerd(state, sourceHerd);
  const gradeResolution =
    grade === null ? null : gradeDiscountResolution(grade);
  const gradeDiscountRate = gradeResolution?.rate ?? 0;
  const basePriceCentsPerUnit = livestockProductBasePriceCentsPerUnit('eggs');
  const shellMultiplier = eggShellQualityMultiplier(state, [lot]);
  const housingPremium = eggHousingPremiumMultiplier(state, sourceHerd);
  const welfareMultiplier =
    sourceHerd === undefined
      ? 1
      : welfarePremiumMultiplier(herdWelfare(state, sourceHerd).score);
  const quoteMultiplier = shellMultiplier * housingPremium * welfareMultiplier;
  const netQuoteCentsPerUnit = Math.max(
    1,
    Math.round(
      basePriceCentsPerUnit * (1 - gradeDiscountRate) * quoteMultiplier,
    ),
  );
  const expectedRevenueCents = Math.round(
    (basePriceCentsPerUnit *
      lot.quantity *
      (1 - gradeDiscountRate) *
      quoteMultiplier) /
      12,
  );
  const frictionPreviewCents =
    expectedRevenueCents > 0
      ? spotSaleFrictionCents({
          quantity: lot.quantity,
          bidUnitCents: Math.round(expectedRevenueCents / lot.quantity),
          askUnitCents: Math.round(expectedRevenueCents / lot.quantity),
          revenueCents: expectedRevenueCents,
        }).totalCents
      : 0;
  return {
    lotId: lot.id,
    cropId: lot.productId,
    quantity: lot.quantity,
    unit: lot.unit,
    quoteUnit: 'dozen',
    grade,
    basePriceCentsPerUnit,
    gradeDiscountRate,
    ...(gradeResolution !== null && !gradeResolution.known
      ? { unknownGrade: true }
      : {}),
    buyerStandingMultiplier: quoteMultiplier,
    netQuoteCentsPerUnit,
    proteinPct: null,
    testWeightLbPerBu: null,
    typicalTestWeightLbPerBu: null,
    moisturePct: null,
    grainTemperatureC: null,
    phiViolated: false,
    mycotoxinRiskIndex: null,
    sampleGradeSuspected: false,
    wetHoldingHours: 0,
    wetHoldingLimitHours: null,
    moistureDiscountCents: null,
    projectedMoisturePct: null,
    spotQuoteCentsPerUnit: basePriceCentsPerUnit,
    spotQuoteSource: 'market-grade',
    traceable: traceabilityComplete(lot),
    provenanceLotId: traceabilityLotId(lot),
    quoteYearIndex: quoteTime.quoteYearIndex,
    quoteDay: quoteTime.quoteDay,
    quoteAgeDays: quoteTime.quoteAgeDays,
    ...(pledge.pledged ? { pledged: true } : {}),
    ...(pledge.payoffReady ? { payoffReady: true } : {}),
    ...(pledge.lienReleased ? { lienReleased: true } : {}),
    ...(pledge.lienTool === undefined ? {} : { lienTool: pledge.lienTool }),
    eggShellQualityMultiplier: shellMultiplier,
    eggHousingPremiumMultiplier: housingPremium,
    eggWelfareMultiplier: welfareMultiplier,
    welfareMultiplier,
    welfareAdjustedQuoteCentsPerUnit: netQuoteCentsPerUnit,
    eggExpectedRevenueCents: expectedRevenueCents,
    frictionPreviewCents,
    netRevenuePreviewCents: Math.max(
      0,
      expectedRevenueCents - frictionPreviewCents,
    ),
    enablingTool: 'sell_product',
  };
}

export function buildSalesObservationSlices(
  state: FarmState,
  applyBudget = true,
): SalesObservation | undefined {
  const slices: SalesSliceDraft = {};
  // One delivery authority: the run-level mandate the sale handlers obey, so a
  // read can show the gate before a refused `sell_spot` call.
  const deliveryEnforced = deliveryEnforcementEnabled(state);
  slices.deliveryEnforcementEnabled = deliveryEnforced;
  if (deliveryEnforced) slices.deliveryEnablingTool = 'haul_load';
  const { clock } = state;
  const market = state.market;
  // The market close the quotes were struck on. Both the sale dialog and the
  // lot readout show how old a quote is instead of presenting an earlier
  // day's close as today's price.
  const quoteYearIndex = market?.lastClose?.yearIndex ?? clock.yearIndex;
  const quoteDay = market?.lastClose?.day ?? clock.day;
  const quoteAgeDays = Math.max(
    0,
    (clock.yearIndex - quoteYearIndex) * 365 + clock.day - quoteDay,
  );
  // The same blended standing the sale handlers use: raw reputation alone
  // shows a different quote after a delivery miss than settlement pays.
  const elevatorStanding = getBuyerStanding(state, COUNTERPARTY.elevator);
  const elevatorScore = elevatorStanding.score;
  const elevatorMultiplier = elevatorStanding.priceMultiplier;

  // Rank marketable/graded lots ahead of inert consumables so a harvested
  // grain lot is never hidden behind starter diesel/seed/parts rows. Inert
  // consumables still surface when no marketable lot fills the slice.
  const saleableCandidates = [...state.inventory].filter(
    (lot) => lot.quantity > 0,
  );
  const saleablePriority = (lot: FarmState['inventory'][number]): number => {
    // Hay/silage have their own RFV-aware outlet; keep them ahead of generic
    // inventory so the 4-row slice never hides the only forage lot.
    if (lot.productId === 'hay' || lot.productId === 'silage') return -2;
    // Milk, egg, honey and every other catalogued livestock product
    // (beef-calf, piglet, ...) trade on livestock-product quotes, not the
    // grain market: rank them first so opening grain/diesel rows cannot push
    // them out of the fixed sale slice before the agent can see or sell them.
    if (
      lot.productId === 'milk' ||
      lot.productId === 'eggs' ||
      lot.productId === 'honey_extracted' ||
      livestockProductRow(lot.productId)?.category === 'livestock'
    ) {
      return -1;
    }
    const hasGrade = typeof lot.grade === 'string' && lot.grade.length > 0;
    const quote = state.market?.pricesCents[lot.productId] ?? 0;
    const finished = finishedGoodPriceCentsPerKg(lot.productId) ?? 0;
    if (hasGrade || quote > 0 || finished > 0) return 0;
    if (typeof lot.valueCents === 'number' && lot.valueCents > 0) return 1;
    return 2;
  };
  const rankedSaleable = saleableCandidates.sort(
    (left, right) =>
      saleablePriority(left) - saleablePriority(right) || byId(left, right),
  );
  const saleable = rankedSaleable.slice(0, SALES_SLICE_LIMIT);
  const saleableLotsDropped = saleableCandidates.length - saleable.length;
  const collateralApplications = state.programsState?.applications ?? [];
  const pledgeState = (lotId: string) => {
    const lienReleased = hasLienRelease(collateralApplications, lotId);
    const pledged =
      isCollateralPledged(collateralApplications, lotId) && !lienReleased;
    return {
      pledged,
      payoffReady: hasLienPayoff(collateralApplications, lotId),
      lienReleased,
      lienTool: pledged
        ? hasLienPayoff(collateralApplications, lotId)
          ? ('release_lien' as const)
          : ('pay_off_lien' as const)
        : undefined,
    };
  };
  if (saleable.length > 0) {
    slices.saleableLots = saleable.map((lot) => {
      const pledge = pledgeState(lot.id);
      if (lot.productId === 'eggs') {
        return buildEggSaleableLot(state, lot, pledge, {
          quoteYearIndex,
          quoteDay,
          quoteAgeDays,
        });
      }
      const quality = readGrainLotQuality(lot);
      const handlingProfile = grainHandlingProfiles().find(
        (profile) =>
          profile.crop_id === lot.productId ||
          (lot.productId === 'corn_early' && profile.crop_id === 'corn'),
      );
      const catalogTestWeight = handlingProfile?.test_weight_lb_per_bu;
      const typicalTestWeightLbPerBu =
        catalogTestWeight === null || catalogTestWeight === undefined
          ? null
          : (catalogTestWeight.min + catalogTestWeight.max) / 2;
      const safeStorageMoisture = handlingProfile?.safe_storage_moisture_pct;
      // Finished goods settle at the engine register, not the grain market
      // register: quote the same price the sale ticket will pay.
      const finishedPriceCentsPerKg = finishedGoodPriceCentsPerKg(
        lot.productId,
      );
      const milkLot = lot.productId === 'milk';
      const honeyLot = lot.productId === 'honey_extracted';
      const fishLot = lot.productId === 'fish';
      const livestockProduct = livestockProductRow(lot.productId);
      // Livestock/fish lots trade on the livestock-product catalog (or the
      // provisional fish price), never on the grain market register: the old
      // fallback quoted them at 0c base / 1c net and pointed the agent at
      // sell_spot instead of sell_product / sell_fish.
      const animalProductLot =
        fishLot ||
        (livestockProduct?.category === 'livestock' && !milkLot && !honeyLot);
      const animalGrade =
        typeof lot.grade === 'string' && lot.grade.length > 0
          ? lot.grade
          : null;
      const animalGradeMultiplier = fishLot
        ? (FISH_GRADE_MULTIPLIER[animalGrade ?? ''] ?? 1)
        : gradeMultiplier(animalGrade);
      const animalBasePriceCentsPerUnit = fishLot
        ? fishProvisionalPrice().centsPerLb
        : animalProductLot
          ? Math.max(0, livestockProduct?.base_price.amount_cents ?? 0)
          : 0;
      const honeyBand = honeyLot ? authoritativeApiaryBuyerBand(state) : null;
      const honeyBandMultiplier = honeyLot
        ? buyerStandingPriceMultiplier(honeyBand)
        : 1;
      const milkBasePriceCentsPerUnit = milkLot
        ? livestockProductBasePriceCentsPerUnit('milk')
        : 0;
      const bulkProductBasePriceCentsPerUnit =
        lot.unit === 'kg' &&
        (lot.productId === 'manure' || lot.productId === 'straw-bedding')
          ? (anyCatalogProductRow(lot.productId)?.base_price.amount_cents ?? 0)
          : 0;
      const basePriceCentsPerUnit = animalProductLot
        ? animalBasePriceCentsPerUnit
        : milkLot
          ? milkBasePriceCentsPerUnit
          : honeyLot
            ? livestockProductBasePriceCentsPerUnit('honey_extracted')
            : (finishedPriceCentsPerKg ??
              market?.pricesCents[lot.productId] ??
              bulkProductBasePriceCentsPerUnit);
      const gradeResolution =
        animalProductLot ||
        milkLot ||
        finishedPriceCentsPerKg !== undefined ||
        quality.grade === null
          ? null
          : gradeDiscountResolution(quality.grade);
      const gradeDiscountRate = animalProductLot
        ? Math.round((1 - animalGradeMultiplier) * 1000) / 1000
        : (gradeResolution?.rate ?? 0);
      const milkNetMultiplier =
        milkLot && typeof lot.netPriceMultiplier === 'number'
          ? lot.netPriceMultiplier
          : undefined;
      const quoteMultiplier = animalProductLot
        ? 1
        : milkLot
          ? (milkNetMultiplier ?? 1)
          : honeyLot
            ? honeyBandMultiplier
            : finishedPriceCentsPerKg !== undefined
              ? 1
              : elevatorMultiplier;
      const netQuoteCentsPerUnit = animalProductLot
        ? Math.max(1, Math.round(basePriceCentsPerUnit * animalGradeMultiplier))
        : Math.max(
            1,
            Math.round(
              basePriceCentsPerUnit * (1 - gradeDiscountRate) * quoteMultiplier,
            ),
          );
      const mycotoxin =
        quality.moisturePct === null
          ? null
          : Math.round(
              mycotoxinRiskIndex(
                quality.moisturePct,
                lotBinTemperatureC(lot),
                lot.wetHoldingHours ?? 0,
                mycotoxinRiskContextForLot(lot),
              ),
            );
      const moisturePreview =
        quality.moisturePct === null ||
        basePriceCentsPerUnit <= 0 ||
        // Produce lots carry fruit water (85-90%), not grain moisture; the
        // harvest settlement skips grain moisture for produce, so the preview
        // must skip it too rather than docking a 4c/lb pumpkin lot by 6c.
        handlingProfile?.handling_class === 'produce'
          ? null
          : moistureSettlementPreview(
              basePriceCentsPerUnit,
              quality.moisturePct,
              handlingProfile?.elevator_drying_gate_pct ?? 15.5,
              FIELD_DRYDOWN_FORECAST_DAYS,
              rangeMidpoint(handlingProfile?.field_drydown_rate_pct_per_day) ??
                0.5,
            );
      // F61-01: an ornamental (flower) lot has no bushel spot quote and
      // `spotQuoteForLot` refuses it. Route it through the unit-aware lot price
      // authority so a flower read cannot throw and cannot borrow a grain price.
      const flowerLot = isFlowerLot(lot);
      // A flower/processed lot that a direct channel accepts routes through
      // `sell_direct`, not the grain spot path, so the observation names the
      // real enabling tool before any sale is attempted.
      const directOutletGrade = flowerLot
        ? persistedFlowerSaleGrade(lot)
        : typeof lot.grade === 'string'
          ? lot.grade
          : '';
      const directFlowerOutlet =
        flowerLot || lot.productId.startsWith('processed_')
          ? marketRows().channels.find(
              (channel) =>
                channel.channel_type === 'direct' &&
                (channel.crop_ids.includes(lot.productId) ||
                  (
                    channel as {
                      readonly product_ids?: readonly string[];
                    }
                  ).product_ids?.includes(lot.productId) === true ||
                  lot.productId.startsWith('processed_')) &&
                channelAcceptsGrade(channel, directOutletGrade),
            )
          : undefined;
      // A weight-unit grain/oilseed lot (e.g. sunflower pounds) whose direct
      // channel accepts the stored grade routes through `sell_direct`, not the
      // bushel spot path, so the observation names the real enabling tool.
      const directWeightOutlet =
        !flowerLot &&
        !lot.productId.startsWith('processed_') &&
        marketPriceUnit(lot.productId) !== 'bu'
          ? marketRows().channels.find(
              (channel) =>
                channel.channel_type === 'direct' &&
                channel.crop_ids.includes(lot.productId) &&
                channelSaleUnit(channel, lot.productId, lot.unit) ===
                  lot.unit &&
                channelAcceptsGrade(channel, directOutletGrade),
            )
          : undefined;
      const marketForLot = state.market ?? createMarketState();
      const flowerPriceCentsPerUnit = flowerLot
        ? marketPriceForLot(marketForLot, lot)
        : 0;
      // A flower lot pays through its matched direct channel (standing-scaled
      // premium, cull haircut included), so the read must quote what the sale
      // will actually pay instead of the premium-free market-grade number.
      const flowerOutletPriceCentsPerUnit =
        flowerLot && directFlowerOutlet !== undefined
          ? Math.max(
              1,
              Math.round(
                directSalePriceCents(
                  Math.max(1, flowerPriceCentsPerUnit),
                  directFlowerOutlet.price_premium_pct ?? 0,
                  getBuyerStanding(state, directFlowerOutlet.id).score,
                ) *
                  (1 - gradeDiscountRate),
              ),
            )
          : undefined;
      const authoritativeQuote = flowerLot
        ? {
            lotId: lot.id,
            crop: lot.productId,
            saleCropId: lot.productId,
            priceCentsPerUnit:
              flowerOutletPriceCentsPerUnit ?? flowerPriceCentsPerUnit,
            marketPriceCentsPerUnit: flowerPriceCentsPerUnit,
            gradeAdjustedMarketPriceCents:
              flowerOutletPriceCentsPerUnit ?? flowerPriceCentsPerUnit,
            // The settlement grade (worst label, snapshot decay included) is
            // the one the outlet pays; the read must not prefer a better one.
            grade: persistedFlowerSaleGrade(lot),
            buyerId: COUNTERPARTY.elevator,
            source: 'market-grade' as const,
          }
        : honeyLot || animalProductLot
          ? {
              lotId: lot.id,
              crop: lot.productId,
              saleCropId: lot.productId,
              priceCentsPerUnit: netQuoteCentsPerUnit,
              marketPriceCentsPerUnit: basePriceCentsPerUnit,
              gradeAdjustedMarketPriceCents: netQuoteCentsPerUnit,
              grade:
                (animalProductLot ? animalGrade : quality.grade) ?? 'US No. 1',
              buyerId: honeyLot ? 'apiary_buyer' : 'livestock_buyer',
              source: 'market-grade' as const,
            }
          : spotQuoteForLot(state, lot.id);
      const dockage = elevatorDockagePreview(state, lot);
      const harvestStoneLoad = lot.harvestReport?.stoneLoad;
      const stoneDockageShare =
        harvestStoneLoad === undefined
          ? null
          : Math.round(
              Math.min(
                1,
                stoneBruiseDockagePct(harvestStoneLoad) *
                  stoneDockageSensitivityForCrop(lot.productId),
              ) * 1000,
            ) / 1000;
      const stoneDockagePct =
        stoneDockageShare === null
          ? null
          : Math.round(stoneDockageShare * 1000) / 10;
      const cropQualityOutlook = cropQualitySaleOverlay(
        state,
        lot.id,
        'spot_elevator',
      );
      const saleGate = byproductSaleGate(lot.productId);
      // A flower lot is sellable only when a direct channel accepts its
      // state-derived grade; advertising `sellable: true` for a grade no
      // outlet accepts is the read that misleads a sale attempt.
      const flowerSellable = !flowerLot || directFlowerOutlet !== undefined;
      const lotSellable = saleGate.sellable && flowerSellable;
      const forageLot = lot.productId === 'hay' || lot.productId === 'silage';
      const bulkByproductLot =
        lot.unit === 'kg' &&
        (lot.productId === 'manure' || lot.productId === 'straw-bedding');
      // Forage settles through `sell_forage` at the RFV- and book-value-capped
      // quote, not the flat catalog market quote. Publish that same price as
      // the authoritative quote so the read cannot promise 18c/kg when the
      // engine pays 11-12c/kg.
      const publishedBasePriceCentsPerUnit = lotSellable
        ? basePriceCentsPerUnit
        : 0;
      const publishedNetQuoteCentsPerUnit = !lotSellable
        ? 0
        : flowerOutletPriceCentsPerUnit !== undefined
          ? flowerOutletPriceCentsPerUnit
          : forageLot
            ? authoritativeQuote.priceCentsPerUnit
            : netQuoteCentsPerUnit;
      const hasCropQualityOutlook =
        cropQualityOutlook.potatoCellarRotSharePct !== undefined ||
        cropQualityOutlook.sugarBeetStorability !== undefined ||
        cropQualityOutlook.germinationDecayPctPer30Days !== undefined ||
        cropQualityOutlook.daysStored !== undefined ||
        cropQualityOutlook.projectedGrade30d !== undefined;
      // Wet-lot settlement preview from the same `wetLotSettlementAdjustment`
      // and per-unit quote `settle_elevator` calls, so the orientation row
      // cannot quote a wet settlement the live cash path will not pay.
      const wetAdjustment = wetLotSettlementAdjustment({
        quantity: lot.quantity,
        moisturePct: quality.moisturePct,
        dryingGatePct: handlingProfile?.elevator_drying_gate_pct ?? null,
        dryingFeeCentsPerBuPerPoint: rangeMidpoint(
          handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
        ),
        shrinkPctPerMoisturePoint: rangeMidpoint(
          handlingProfile?.elevator_shrink_pct_per_moisture_point,
        ),
        dryingFeePaidCents:
          typeof (lot as { dryingFeePaidCents?: unknown })
            .dryingFeePaidCents === 'number'
            ? ((lot as { dryingFeePaidCents?: number }).dryingFeePaidCents ??
              null)
            : null,
        hasDryingService:
          handlingProfile?.handling_class === 'grain' ||
          handlingProfile?.handling_class === 'oilseed',
      });
      const settledUnitPrice =
        authoritativeQuote.priceCentsPerUnit > 0
          ? authoritativeQuote.priceCentsPerUnit
          : netQuoteCentsPerUnit;
      const settlementPreviewCents = lotSellable
        ? Math.max(
            0,
            Math.round(wetAdjustment.paidQuantityBu * settledUnitPrice) -
              wetAdjustment.dryingFeeCents,
          )
        : 0;
      const wetBookValueOverstatementCents =
        lotSellable &&
        wetAdjustment.dryingFeeStatus === 'charged' &&
        typeof lot.valueCents === 'number'
          ? Math.max(0, lot.valueCents - settlementPreviewCents)
          : null;
      const animalWelfareMultiplier =
        animalProductLot || milkLot
          ? livestockProductWelfareMultiplier(state, lot.productId, lot)
          : null;
      const quoteEnablingTool =
        directFlowerOutlet !== undefined
          ? 'sell_direct'
          : flowerLot
            ? 'dispose_flower_lot'
            : fishLot
              ? 'sell_fish'
              : animalProductLot || milkLot || honeyLot
                ? 'sell_product'
                : forageLot
                  ? 'sell_forage'
                  : bulkByproductLot
                    ? 'sell_bulk_lot'
                    : directWeightOutlet !== undefined && lotSellable
                      ? 'sell_direct'
                      : saleGate.sellable
                        ? 'sell_spot'
                        : (saleGate.enablingTool ?? 'sell_spot');
      // Under an enforced run the lot must reach the elevator before a spot
      // sale settles, so the read names `haul_load` as the real next step.
      const requiresDelivery =
        deliveryEnforced &&
        quoteEnablingTool === 'sell_spot' &&
        lot.storageStructureId !== 'elevator';
      return {
        lotId: lot.id,
        cropId: lot.productId,
        ...(() => {
          const varietyId = (lot as { readonly varietyId?: string | null })
            .varietyId;
          return typeof varietyId === 'string' && varietyId.length > 0
            ? { varietyId }
            : {};
        })(),
        quantity: lot.quantity,
        unit: lot.unit,
        grade: quality.grade,
        ...(lot.preProcessingGrade === undefined
          ? {}
          : { preProcessingGrade: lot.preProcessingGrade }),
        ...(flowerLot ? { flowerGrade: persistedFlowerSaleGrade(lot) } : {}),
        basePriceCentsPerUnit: publishedBasePriceCentsPerUnit,
        gradeDiscountRate,
        ...(gradeResolution !== null && !gradeResolution.known
          ? { unknownGrade: true }
          : {}),
        buyerStandingMultiplier: quoteMultiplier,
        netQuoteCentsPerUnit: publishedNetQuoteCentsPerUnit,
        ...(() => {
          const testedRfv = (lot as { readonly testedRfv?: number }).testedRfv;
          return typeof testedRfv === 'number' ? { testedRfv } : {};
        })(),
        ...(animalWelfareMultiplier === null
          ? {}
          : {
              welfareMultiplier: animalWelfareMultiplier,
              welfareAdjustedQuoteCentsPerUnit: saleGate.sellable
                ? Math.max(
                    1,
                    Math.round(
                      publishedNetQuoteCentsPerUnit * animalWelfareMultiplier,
                    ),
                  )
                : 0,
            }),
        sellable: lotSellable,
        ...(lotSellable
          ? {}
          : {
              blockedReason: saleGate.sellable
                ? 'no direct channel accepts this flower grade'
                : saleGate.reason,
              blockedTool: saleGate.sellable
                ? 'dispose_flower_lot'
                : saleGate.enablingTool,
            }),
        ...(flowerLot && directFlowerOutlet !== undefined
          ? { saleChannel: directFlowerOutlet.id }
          : {}),
        ...(flowerLot
          ? {
              dispositionEnablingTools: [
                'sell_direct',
                'manage_manure action=pile',
                'dispose_flower_lot',
              ],
            }
          : {}),
        proteinPct: milkLot
          ? typeof lot.milkProteinPct === 'number'
            ? lot.milkProteinPct
            : null
          : quality.proteinPct,
        ...(milkLot
          ? {
              milkGrade: typeof lot.grade === 'string' ? lot.grade : null,
              scc: typeof lot.scc === 'number' ? lot.scc : null,
              fatPct:
                typeof lot.milkFatPct === 'number' ? lot.milkFatPct : null,
              milkNetPriceMultiplier: milkNetMultiplier ?? null,
            }
          : {}),
        ...(lot.productId === 'barley'
          ? {
              maltingProteinBandPct: [
                MALTING_PROTEIN_BAND_PCT.min,
                MALTING_PROTEIN_BAND_PCT.max,
              ],
            }
          : {}),
        ...(typeof lot.germinationPct === 'number'
          ? { germinationPct: lot.germinationPct }
          : {}),
        testWeightLbPerBu: quality.testWeightLbPerBu,
        typicalTestWeightLbPerBu,
        moisturePct: quality.moisturePct,
        grainTemperatureC:
          typeof lot.grainTemperatureC === 'number'
            ? lot.grainTemperatureC
            : null,
        ...(safeStorageMoisture === null || safeStorageMoisture === undefined
          ? {}
          : {
              safeStorageMoistureMinPct: safeStorageMoisture.min,
              safeStorageMoistureMaxPct: safeStorageMoisture.max,
            }),
        phiViolated: quality.phiViolated,
        mycotoxinRiskIndex: mycotoxin,
        sampleGradeSuspected:
          mycotoxin !== null && mycotoxin >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
        wetHoldingHours: lot.wetHoldingHours ?? 0,
        wetHoldingLimitHours: lot.wetHoldingLimitHours ?? null,
        ...(lot.donRiskPct === undefined
          ? { donRiskPct: null }
          : { donRiskPct: lot.donRiskPct }),
        fusariumRejected: lot.fusariumRejected === true,
        ...(lot.sproutDamagePct === undefined
          ? { sproutDamagePct: null }
          : { sproutDamagePct: lot.sproutDamagePct }),
        ...(harvestStoneLoad === undefined
          ? {
              stoneLoad: null,
              stoneDockageShare: null,
              stoneDockagePct: null,
            }
          : {
              stoneLoad: harvestStoneLoad,
              stoneDockageShare,
              stoneDockagePct,
            }),
        moistureDiscountCents: moisturePreview?.moistureDiscountCents ?? null,
        ...(moisturePreview === null
          ? {}
          : { moistureDiscountAdvisory: true as const }),
        projectedMoisturePct: moisturePreview?.projectedMoisturePct ?? null,
        grossQuantityBu: lot.quantity,
        paidQuantityBu: wetAdjustment.paidQuantityBu,
        scaleShrinkPct: wetAdjustment.shrinkPct,
        scaleShrinkQuantityBu: wetAdjustment.shrinkQuantityBu,
        dryingFeeCents: wetAdjustment.dryingFeeCents,
        settlementPreviewCents,
        ...(wetBookValueOverstatementCents === null
          ? {}
          : { wetBookValueOverstatementCents }),
        spotQuoteCentsPerUnit: lotSellable
          ? authoritativeQuote.priceCentsPerUnit
          : 0,
        spotQuoteSource: authoritativeQuote.source,
        ...(() => {
          if (!lotSellable || authoritativeQuote.priceCentsPerUnit <= 0) {
            return {};
          }
          const cashBid = cashBidCents(
            state,
            lot.productId,
            state.runConfig?.weatherSeed ?? 'farmbench',
            authoritativeQuote.priceCentsPerUnit,
          );
          if (cashBid === null) return {};
          return {
            cashBidCents: cashBid,
            cashBidSpreadCents: cashBid - authoritativeQuote.priceCentsPerUnit,
            cashBidBasis: 'lot-quote' as const,
            cashBidEnablingTool: 'manage_markets' as const,
          };
        })(),
        ...(() => {
          if (animalProductLot) {
            return {
              priceSourceId: fishLot
                ? `provisional:${fishProvisionalPrice().constantId}`
                : `catalog:products/livestock.json#${lot.productId}`,
              priceSourceLabel: fishLot
                ? 'Provisional fish price'
                : 'Catalog livestock product',
              priceSourceConfidence: 'low' as const,
              provenanceRegistered: false,
            };
          }
          if (state.market === undefined) return {};
          const provenance = marketPriceProvenance(state.market, lot.productId);
          return {
            priceSourceId: provenance.sourceId,
            priceSourceLabel: provenance.sourceLabel,
            priceSourceConfidence: provenance.confidence,
            provenanceRegistered: provenance.provenanceRegistered === true,
          };
        })(),
        crackedGrainPct: dockage.crackedGrainPct,
        binMixingDockagePct: dockage.binMixingDockagePct,
        dockagePct: dockage.dockagePct,
        inspectionRecommended: dockage.inspectionRecommended,
        traceable: traceabilityComplete(lot),
        provenanceLotId: traceabilityLotId(lot),
        quoteYearIndex,
        quoteDay,
        quoteAgeDays,
        ...(pledge.pledged ? { pledged: true } : {}),
        ...(pledge.payoffReady ? { payoffReady: true } : {}),
        ...(pledge.lienReleased ? { lienReleased: true } : {}),
        ...(pledge.lienTool === undefined ? {} : { lienTool: pledge.lienTool }),
        ...(hasCropQualityOutlook ? { cropQualityOutlook } : {}),
        enablingTool: requiresDelivery ? 'haul_load' : quoteEnablingTool,
        ...(requiresDelivery ? { requiresDelivery: true } : {}),
      };
    });
  }
  if (saleableCandidates.length > 0) {
    slices.saleableLotsTotal = saleableCandidates.length;
    slices.gradeDiscountLadder = gradeDiscountLadder();
  }
  if (saleableLotsDropped > 0) {
    slices.saleableLotsDropped = saleableLotsDropped;
    slices.inventoryLookupTool = 'get_inventory';
  }

  // The negotiated-sale route must be discoverable before any sale exists:
  // each saleable lot publishes the same grade-adjusted mark and band the
  // negotiation opens on, and every live session names its next tool.
  const negotiationLots = saleable.map((lot) => {
    let markCents: number | null = null;
    try {
      const quote = spotQuoteForLot(state, lot.id);
      if (quote.refusal === undefined && quote.priceCentsPerUnit > 0) {
        markCents = quote.priceCentsPerUnit;
      }
    } catch {
      markCents = null;
    }
    if (markCents === null) {
      const commodityPremium = marketPrice(
        state.market ?? createMarketState(),
        marketCrop(lot.productId),
      );
      if (commodityPremium > 0) markCents = commodityPremium;
    }
    const band = markCents === null ? null : negotiatedSaleBand(markCents);
    return {
      lotId: lot.id,
      cropId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      markCents,
      acceptedBand: band,
      enablingTool: 'open_negotiation' as const,
    };
  });
  const negotiationSessions = (state.negotiation?.sessions ?? [])
    .filter(
      (session) => session.status === 'open' || session.status === 'accepted',
    )
    .map((session) => {
      const acceptedOffer = session.offers
        .slice()
        .reverse()
        .find((offer) => offer.by === 'farmer');
      return {
        sessionId: session.id,
        status: session.status,
        counterpartyId: session.counterpartyId,
        subjectId: session.subjectId ?? null,
        agreedPriceCents:
          session.status === 'accepted'
            ? (acceptedOffer?.priceCents ?? null)
            : null,
        expiresYearIndex: session.expiresYearIndex ?? null,
        expiresDay: session.expiresDay ?? null,
        enablingTool:
          session.status === 'accepted'
            ? session.subjectKind === 'input'
              ? ('settle_negotiated_input' as const)
              : ('settle_negotiated_sale' as const)
            : ('get_negotiation_status' as const),
      };
    });
  if (negotiationLots.length > 0 || negotiationSessions.length > 0) {
    slices.negotiation = {
      lots: negotiationLots,
      sessions: negotiationSessions,
      statusTool: 'get_negotiation_status',
      settlementTool: 'settle_negotiated_sale',
    };
  }

  const processorPickups = state.scheduled.filter(
    (item) => item.kind === 'processing',
  );
  if (processorPickups.length > 0) {
    slices.scheduledPickups = processorPickups.map((item) => {
      const dueYearIndex = item.dueYearIndex ?? clock.yearIndex;
      return {
        id: item.id,
        kind: item.kind,
        productId: item.productId ?? null,
        quantity: item.quantity ?? null,
        unit: item.unit ?? null,
        amountCents: item.amountCents,
        dueDay: item.dueDay,
        dueYearIndex,
        daysUntilDue:
          (dueYearIndex - clock.yearIndex) * 365 + item.dueDay - clock.day,
        enablingTool: 'manage_pickup',
      };
    });
  }

  const allFutures = (market?.positions ?? [])
    .filter((position) => position.quantityBu > 0)
    .sort(byId);
  const allOptions = (state.options?.positions ?? [])
    .filter((position) => position.status === 'open' && position.quantity > 0)
    .sort(byId);
  const futures = allFutures.slice(0, SALES_SLICE_LIMIT);
  const options = allOptions.slice(0, SALES_SLICE_LIMIT);
  if (futures.length > 0 || options.length > 0) {
    const marginAssetCents = futuresMarginAssetCents(state);
    slices.marketPositions = {
      futuresTotal: allFutures.length,
      optionsTotal: allOptions.length,
      futures: futures.map((position) => {
        const markCents = futuresMarkPriceCents(
          market ?? { pricesCents: {} },
          position,
          clock.yearIndex,
          clock.day,
        );
        const direction = position.side === 'long' ? 1 : -1;
        // Live mark, live P&L: a persisted Night `unrealizedCents` would sit
        // beside today's mark and floor, making equity, margin risk and the
        // liquidation price disagree with the quote the agent is looking at.
        const unrealizedCents = Math.round(
          (markCents - position.entryPriceCents) *
            position.quantityBu *
            direction,
        );
        const maintenanceFloor = futuresMaintenanceFloorCents(
          state,
          position,
          markCents,
        );
        const equityCents = position.marginCents + unrealizedCents;
        const daysToExpiry = Math.max(
          0,
          (position.expiryYearIndex - clock.yearIndex) * 365 +
            position.expiryDay -
            clock.day,
        );
        const nightlyCarryCents = Math.round(
          (markCents * position.quantityBu * FUTURES_CARRY_BPS_PER_DAY) /
            10_000,
        );
        // The broker closes the position once equity meets the maintenance
        // floor, so that floor is the worst-case exit price the position
        // publishes. An already-breached floor exits at today's mark.
        const remainingCushion = Math.max(0, equityCents - maintenanceFloor);
        const adverseMoveCentsPerUnit =
          position.quantityBu > 0 ? remainingCushion / position.quantityBu : 0;
        const liquidationPriceCents =
          position.side === 'long'
            ? Math.max(0, Math.round(markCents - adverseMoveCentsPerUnit))
            : Math.round(markCents + adverseMoveCentsPerUnit);
        const worstCaseLossCents = Math.max(
          0,
          Math.round(
            (position.side === 'long'
              ? position.entryPriceCents - liquidationPriceCents
              : liquidationPriceCents - position.entryPriceCents) *
              position.quantityBu,
          ),
        );
        const marginCallDaysLeft =
          position.marginCallDeadlineDay === undefined
            ? undefined
            : Math.max(
                0,
                (position.marginCallYearIndex ?? clock.yearIndex) * 365 +
                  position.marginCallDeadlineDay -
                  (clock.yearIndex * 365 + clock.day),
              );
        return {
          id: position.id,
          cropId: position.crop,
          side: position.side,
          quantityBu: position.quantityBu,
          entryPriceCents: position.entryPriceCents,
          markCents,
          unrealizedCents,
          marginCents: position.marginCents,
          marginAssetCents,
          maintenanceFloorCents: maintenanceFloor,
          equityCents,
          // Per-position cover against its own maintenance floor. The account
          // balance above is shared across positions and must never stand in
          // for one position's cover.
          marginCoveragePct:
            maintenanceFloor > 0
              ? Math.round((equityCents / maintenanceFloor) * 10000) / 100
              : null,
          marginCallAmountCents: Math.max(0, maintenanceFloor - equityCents),
          marginCallRisk: equityCents < maintenanceFloor,
          ...(position.marginCallDeadlineDay === undefined
            ? {}
            : { marginCallDeadlineDay: position.marginCallDeadlineDay }),
          ...(position.marginCallYearIndex === undefined
            ? {}
            : { marginCallYearIndex: position.marginCallYearIndex }),
          ...(marginCallDaysLeft === undefined ? {} : { marginCallDaysLeft }),
          ...(position.lastMarkYearIndex === undefined
            ? {}
            : { lastMarkYearIndex: position.lastMarkYearIndex }),
          ...(position.lastMarkDay === undefined
            ? {}
            : { lastMarkDay: position.lastMarkDay }),
          daysToExpiry,
          nightlyCarryCents,
          liquidationPriceCents,
          worstCaseLossCents,
          expiryDay: position.expiryDay,
          expiryYearIndex: position.expiryYearIndex,
          enablingTool:
            equityCents < maintenanceFloor
              ? 'deposit_futures_margin'
              : 'close_position',
          rollEnablingTool: 'roll_futures',
        };
      }),
      options: options.map((position) => {
        const underlyingPriceCents = marketPrice(
          market ?? { pricesCents: {} },
          position.underlyingCropId,
        );
        const mark =
          underlyingPriceCents > 0
            ? optionNightMark({
                position,
                underlyingPriceCents,
                yearIndex: clock.yearIndex,
                day: clock.day,
              })
            : null;
        const optionDaysToExpiry =
          position.expiresDay === undefined
            ? undefined
            : Math.max(
                0,
                ((position.expiresYearIndex ?? clock.yearIndex) -
                  clock.yearIndex) *
                  365 +
                  position.expiresDay -
                  clock.day,
              );
        const breakEvenCentsPerUnit =
          position.kind === 'call'
            ? position.strikeCentsPerUnit + position.premiumCentsPerUnit
            : Math.max(
                0,
                position.strikeCentsPerUnit - position.premiumCentsPerUnit,
              );
        const intrinsicValueCents =
          underlyingPriceCents > 0
            ? optionIntrinsicValueCents(position, underlyingPriceCents)
            : undefined;
        const timeValueCents =
          underlyingPriceCents > 0
            ? optionTimeValueCents(position, clock.yearIndex, clock.day)
            : undefined;
        return {
          id: position.id,
          cropId: position.underlyingCropId,
          kind: position.kind,
          side: position.side,
          quantity: position.quantity,
          strikeCentsPerUnit: position.strikeCentsPerUnit,
          premiumCentsPerUnit: position.premiumCentsPerUnit,
          markPriceCents: mark?.markPriceCents ?? null,
          markValueCents: mark?.markValueCents ?? null,
          status: position.status,
          ...(underlyingPriceCents > 0 ? { underlyingPriceCents } : {}),
          ...(optionDaysToExpiry === undefined
            ? {}
            : { daysToExpiry: optionDaysToExpiry }),
          breakEvenCentsPerUnit,
          ...(intrinsicValueCents === undefined ? {} : { intrinsicValueCents }),
          ...(timeValueCents === undefined ? {} : { timeValueCents }),
          ...(position.side === 'long'
            ? {
                maxLossCents: Math.round(
                  position.premiumCentsPerUnit * position.quantity,
                ),
              }
            : {}),
          ...(position.expiresDay === undefined
            ? {}
            : { expiresDay: position.expiresDay }),
          ...(position.expiresYearIndex === undefined
            ? {}
            : { expiresYearIndex: position.expiresYearIndex }),
          ...(position.pnlCents === undefined
            ? {}
            : { pnlCents: position.pnlCents }),
          ...(position.marginFloorCents === undefined
            ? {}
            : { marginFloorCents: position.marginFloorCents }),
          enablingTool: 'settle_option',
        };
      }),
    };
  }

  // Term-structure orientation: a compact near/deferred curve so the agent
  // sees the expiry basis and can call get_futures_curve before hedging.
  if (market !== undefined) {
    const curveCrop =
      ['corn', 'soybeans', 'wheat'].find(
        (candidate) => marketPrice(market, candidate) > 0,
      ) ??
      Object.keys(market.pricesCents ?? {}).find(
        (candidate) => marketPrice(market, candidate) > 0,
      );
    if (curveCrop !== undefined) {
      slices.futuresCurve = {
        crop: curveCrop,
        spotCents: marketPrice(market, curveCrop),
        quotes: [30, 90, 180].map((deliveryDay) => {
          const deliveryYearIndex =
            deliveryDay < clock.day ? clock.yearIndex + 1 : clock.yearIndex;
          return {
            deliveryDay,
            deliveryYearIndex,
            daysToExpiry: Math.max(
              0,
              (deliveryYearIndex - clock.yearIndex) * 365 +
                deliveryDay -
                clock.day,
            ),
            quoteCents: futuresQuoteCents(
              market,
              curveCrop,
              deliveryDay,
              clock.day,
              clock.yearIndex,
              deliveryYearIndex,
            ),
          };
        }),
        enablingTool: 'get_futures_curve',
      };
    }
  }

  const parked = state.scheduled
    .filter((item) => item.kind === 'limit_order' || item.kind === 'stop_order')
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  if (parked.length > 0) {
    // One lot-selection authority with the Night fill: a named lot must be
    // saleable and an unnamed order takes the first saleable lot of its
    // product, so the badge cannot quote a different lot than the executor.
    const saleableLots = state.inventory.filter(
      (candidate) =>
        candidate.quantity -
          cropShareReservedQuantity(state, candidate.id) -
          haulReservedQuantity(state, candidate.id) >
          1e-9 && candidate.unit === 'bu',
    );
    slices.parkedOrders = parked.map((item) => {
      const crop = item.productId ?? '';
      const parkedLot =
        item.inventoryLotId !== undefined
          ? saleableLots.find(
              (candidate) => candidate.id === item.inventoryLotId,
            )
          : item.productId === undefined
            ? undefined
            : saleableLots.find(
                (candidate) => candidate.productId === item.productId,
              );
      let engineQuoteCents =
        crop === '' ? 0 : marketPrice(market ?? { pricesCents: {} }, crop);
      if (parkedLot !== undefined) {
        try {
          engineQuoteCents = spotQuoteForLot(
            state,
            parkedLot.id,
            COUNTERPARTY.elevator,
          ).priceCentsPerUnit;
        } catch {
          // A lot with no spot quote (e.g. ornamental) keeps the close read.
        }
      }
      const lotMismatch =
        parkedLot !== undefined &&
        item.productId !== undefined &&
        parkedLot.productId !== item.productId;
      const limitCents = item.amountCents ?? 0;
      const availableQuantity =
        parkedLot === undefined
          ? 0
          : parkedLot.quantity -
            cropShareReservedQuantity(state, parkedLot.id) -
            haulReservedQuantity(state, parkedLot.id);
      const effectiveQuantity = Math.min(
        Math.max(0, availableQuantity),
        item.quantity ?? parkedLot?.quantity ?? 0,
      );
      const orderType = item.kind === 'stop_order' ? 'stop' : 'limit';
      return {
        id: item.id,
        cropId: crop === '' ? (parkedLot?.productId ?? '') : crop,
        orderType,
        inventoryLotId: parkedLot?.id ?? null,
        quantity: effectiveQuantity,
        requestedQuantity: item.quantity ?? null,
        limitCents,
        engineQuoteCents,
        crossing:
          parkedLot !== undefined &&
          !lotMismatch &&
          effectiveQuantity > 0 &&
          limitCents > 0 &&
          (orderType === 'stop'
            ? engineQuoteCents <= limitCents
            : engineQuoteCents >= limitCents),
        dueDay: item.dueDay,
        dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
        fillsAt: 'night_close' as const,
        enablingTool:
          orderType === 'stop' ? 'place_stop_order' : 'place_limit_order',
      };
    });
  }

  // The resting-order surface is discoverable before any order exists: the
  // observation names `place_limit_order` (plus the amend/cancel siblings)
  // and the Night-close fill contract, not just an already-parked order.
  slices.limitOrders = {
    placeTool: 'place_limit_order',
    amendTool: 'amend_limit_order',
    cancelTool: 'cancel_limit_order',
    fillsAt: 'night_close',
  };

  const allMachineListings = (state.machineAuctions ?? []).filter(
    (listing) =>
      listing.status === 'open' ||
      listing.status === 'relisted' ||
      listing.status === 'not_sold',
  );
  const machineListings = [...allMachineListings]
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  // Land auctions are surfaced from the catalog even before the agent has
  // bid (state.landAuctions is only written by a bid/settlement): the slice
  // unions recorded outcomes with the catalog lots and drops any parcel the
  // farm already holds (a bid there would only return ALREADY_HELD).
  const heldParcelIds = new Set(
    state.land.parcels.map((parcel) => parcel.parcelId),
  );
  const recordedLandLots = state.landAuctions?.lots ?? [];
  const recordedLandById = new Map(
    recordedLandLots.map((lot) => [lot.id, lot] as const),
  );
  const catalogLandAuctions =
    observationCatalogBundle()?.landAuctions?.auctions ?? [];
  const catalogAuctionIds = new Set(catalogLandAuctions.map((a) => a.id));
  const allLandLots = [
    ...catalogLandAuctions
      .filter((auction) => !heldParcelIds.has(auction.parcel_id))
      .map((auction) => {
        const recorded = recordedLandById.get(auction.id);
        if (recorded !== undefined) return recorded;
        const catalogParcel = observationCatalogBundle()?.parcels?.parcels.find(
          (candidate) => candidate.id === auction.parcel_id,
        );
        return {
          id: auction.id,
          parcelId: auction.parcel_id,
          kind: auction.kind,
          acres: catalogParcel?.acres ?? 0,
          openingBidCents: auction.opening_bid_cents,
          ...(auction.reserve_price_cents === null
            ? {}
            : { reservePriceCents: auction.reserve_price_cents }),
          ...(auction.rent_cents_per_acre === null
            ? {}
            : { rentCentsPerAcre: auction.rent_cents_per_acre }),
          opensYearIndex: 0,
          opensDay: auction.opens_day,
          closesYearIndex: 0,
          closesDay: auction.closes_day,
          status: 'open' as const,
        };
      }),
    // Recorded lots the catalog no longer carries (legacy/synthetic) keep
    // their state-derived row so a persisted outcome is never hidden.
    ...recordedLandLots.filter((lot) => !catalogAuctionIds.has(lot.id)),
  ].filter(
    (lot) =>
      (lot.status === 'open' || lot.status === 'closed') &&
      (() => {
        const nowOrdinal = clock.yearIndex * 365 + clock.day;
        const closesOrdinal = lot.closesYearIndex * 365 + lot.closesDay;
        return nowOrdinal <= closesOrdinal;
      })(),
  );
  const landLots = [...allLandLots].sort(byId).slice(0, SALES_SLICE_LIMIT);
  const machineListingsDropped =
    allMachineListings.length - machineListings.length;
  const auctionsDropped = allLandLots.length - landLots.length;
  if (machineListingsDropped > 0) {
    slices.machineListingsDropped = machineListingsDropped;
  }
  if (auctionsDropped > 0) {
    slices.auctionsDropped = auctionsDropped;
  }
  if (machineListings.length > 0 || landLots.length > 0) {
    const seed = energyWeatherSeedForState(state);
    const machineRows = machineListings.map((listing) => {
      const machine = state.machinery.machines.find(
        (candidate) => candidate.machineId === listing.machineId,
      );
      const quote =
        machine === undefined
          ? undefined
          : machineryAuctionQuoteFor(
              state,
              machine,
              seed,
              listing.relistCount ?? 0,
            );
      const reserveCents = listing.reservePriceCents ?? 0;
      return {
        listingId: listing.id,
        machineId: listing.machineId,
        status: listing.status,
        reserveCents,
        bookCents: quote?.bookCents ?? 0,
        grossEstimateCents: quote?.grossCents ?? 0,
        uncappedGrossEstimateCents: quote?.uncappedGrossCents ?? 0,
        cappedByAuthority: quote?.cappedByAuthority ?? false,
        reserveMet:
          quote === undefined ? false : quote.grossCents >= reserveCents,
        relistCostCents: listing.relistCostCents ?? 0,
        relistCount: listing.relistCount ?? 0,
        enablingTool:
          listing.status === 'not_sold'
            ? 'relist_machine_auction'
            : 'settle_machine_auction',
      };
    });
    // Machine listings always survive the sales budget: the compact
    // `machineAuctions` copy lives in the floor so a live lot cannot vanish
    // behind unrelated slices. The full `auctions` block stays budgeted.
    if (machineRows.length > 0) {
      slices.machineAuctions = machineRows;
    }
    const landRows = landLots.map((lot) => {
      const parcel = state.land.parcels.find(
        (candidate) => candidate.parcelId === lot.parcelId,
      );
      const definition =
        observationCatalogBundle()?.landAuctions?.auctions.find(
          (candidate) => candidate.id === lot.id,
        );
      const catalogParcel = observationCatalogBundle()?.parcels?.parcels.find(
        (candidate) => candidate.id === lot.parcelId,
      );
      const basisInput = {
        acres: lot.acres,
        ...(catalogParcel?.purchase_price_cents_per_acre === null ||
        catalogParcel?.purchase_price_cents_per_acre === undefined
          ? {}
          : {
              purchasePriceCentsPerAcre:
                catalogParcel.purchase_price_cents_per_acre,
            }),
        ...(parcel?.marketValueCents === undefined
          ? {}
          : { marketValueCents: parcel.marketValueCents }),
      };
      const nowOrdinal = clock.yearIndex * 365 + clock.day;
      const opensOrdinal = lot.opensYearIndex * 365 + lot.opensDay;
      const closesOrdinal = lot.closesYearIndex * 365 + lot.closesDay;
      const isRent = lot.kind === 'rent' || lot.kind === 'renewal';
      const acres = Math.max(1, lot.acres);
      const cycle = commodityCycleIndex(state.market);
      const engineReserveCentsPerAcre = (() => {
        if (!isRent) return undefined;
        const purchasePrice =
          catalogParcel?.purchase_price_cents_per_acre ?? null;
        const soilClass = catalogParcel?.soil_class ?? parcel?.soilClass;
        if (
          purchasePrice === null ||
          purchasePrice <= 0 ||
          soilClass === undefined
        ) {
          return undefined;
        }
        return leaseAuctionReserveCentsPerAcre({
          purchasePriceCentsPerAcre: purchasePrice,
          soilClass,
          commodityCycleIndex: cycle,
        });
      })();
      const reserveTotalCents =
        lot.reservePriceCents ??
        definition?.reserve_price_cents ??
        lot.openingBidCents;
      const reserveCentsPerAcre = isRent
        ? (engineReserveCentsPerAcre ??
          lot.rentCentsPerAcre ??
          definition?.rent_cents_per_acre)
        : Math.round(reserveTotalCents / acres);
      const previewReserveCents = isRent
        ? reserveCentsPerAcre
        : reserveTotalCents;
      const saleBookCents = isRent
        ? undefined
        : catalogParcel !== undefined
          ? parcelSaleQuoteCents({
              purchasePriceCentsPerAcre:
                catalogParcel.purchase_price_cents_per_acre,
              acres: catalogParcel.acres,
            })
          : undefined;
      const neighbourBids =
        definition === undefined ||
        previewReserveCents === undefined ||
        previewReserveCents <= 0
          ? []
          : neighbourAuctionBids({
              reserveCentsPerAcre: previewReserveCents,
              commodityCycleIndex: cycle,
              neighbours: (state.neighbours ?? []).map((neighbour) => ({
                id: neighbour.id,
                standing: neighbour.standing,
                distanceKm: neighbour.distanceKm,
                kind: neighbour.kind,
              })),
              neighbourBidIncrementPct: definition.neighbour_bid_increment_pct,
              ...(saleBookCents === undefined || !Number.isFinite(saleBookCents)
                ? {}
                : { neighbourBidCapCents: saleBookCents }),
            });
      const topNeighbour = neighbourBids[0];
      const topNeighbourBidCentsPerAcre =
        topNeighbour === undefined
          ? undefined
          : isRent
            ? topNeighbour.bidCentsPerAcre
            : Math.round(topNeighbour.bidCentsPerAcre / acres);
      const winAtCentsPerAcre = isRent
        ? Math.max(reserveCentsPerAcre ?? 0, topNeighbour?.bidCentsPerAcre ?? 0)
        : Math.ceil(
            Math.max(reserveTotalCents, topNeighbour?.bidCentsPerAcre ?? 0) /
              acres,
          );
      return {
        lotId: lot.id,
        parcelId: lot.parcelId,
        kind: lot.kind,
        status: lot.status,
        openingBidCents: lot.openingBidCents,
        reserveCents: reserveTotalCents,
        bookCents: (() => {
          const book = isRent
            ? parcelCostBasisCents(basisInput)
            : (saleBookCents ?? parcelCostBasisCents(basisInput));
          return Number.isFinite(book) ? book : 0;
        })(),
        reserveSource: isRent ? 'engine_soil_cycle' : 'catalog_land_value',
        opensDay: lot.opensDay,
        opensYearIndex: lot.opensYearIndex,
        closesDay: lot.closesDay,
        closesYearIndex: lot.closesYearIndex,
        isOpen:
          lot.status === 'open' &&
          nowOrdinal >= opensOrdinal &&
          nowOrdinal <= closesOrdinal,
        windowStatus:
          nowOrdinal < opensOrdinal
            ? 'upcoming'
            : nowOrdinal > closesOrdinal
              ? 'closed'
              : 'open',
        daysUntilOpen: Math.max(0, opensOrdinal - nowOrdinal),
        daysUntilClose: closesOrdinal - nowOrdinal,
        ...(reserveCentsPerAcre === undefined ? {} : { reserveCentsPerAcre }),
        ...(engineReserveCentsPerAcre === undefined
          ? {}
          : { engineReserveCentsPerAcre }),
        ...(definition === undefined
          ? {}
          : {
              neighbourBidIncrementPct: definition.neighbour_bid_increment_pct,
            }),
        ...(topNeighbour === undefined
          ? {}
          : {
              topNeighbourId: topNeighbour.neighbourId,
              topNeighbourBidCentsPerAcre,
            }),
        neighbourBidCount: neighbourBids.length,
        ...(winAtCentsPerAcre > 0 ? { winAtCentsPerAcre } : {}),
        enablingTool: 'bid_on_land_auction',
      };
    });
    slices.auctions = { machines: machineRows, land: landRows };
    if (landRows.length > 0) {
      slices.landAuctions = landRows.map((row) => ({
        lotId: row.lotId,
        parcelId: row.parcelId,
        kind: row.kind,
        status: row.status,
        openingBidCents: row.openingBidCents,
        reserveCents: row.reserveCents,
        ...(row.reserveCentsPerAcre === undefined
          ? {}
          : { reserveCentsPerAcre: row.reserveCentsPerAcre }),
        reserveSource: row.reserveSource,
        ...(Number.isFinite(row.bookCents) ? { bookCents: row.bookCents } : {}),
        isOpen: row.isOpen,
        windowStatus: row.windowStatus,
        daysUntilOpen: row.daysUntilOpen,
        daysUntilClose: row.daysUntilClose,
        ...(row.topNeighbourBidCentsPerAcre === undefined
          ? {}
          : { topNeighbourBidCentsPerAcre: row.topNeighbourBidCentsPerAcre }),
        ...(row.winAtCentsPerAcre === undefined
          ? {}
          : { winAtCentsPerAcre: row.winAtCentsPerAcre }),
        neighbourBidCount: row.neighbourBidCount,
        enablingTool: row.enablingTool,
      }));
    }
  }

  const culls = state.livestock
    .map((herd) => ({
      herd,
      assessment: cullClassForHerd(herd, {
        lamenessScore: herdLamenessScoreForState(state, herd),
      }),
    }))
    .filter((entry) => entry.assessment.cullClass !== 'prime')
    .sort((left, right) => byId(left.herd, right.herd))
    .slice(0, SALES_SLICE_LIMIT);
  if (culls.length > 0) {
    const spentHenPriceCents =
      livestockProductRow('spent-hens')?.base_price.amount_cents;
    slices.culls = culls.map(({ herd, assessment }) => {
      const quote = cullQuoteForHerdState(state, herd, {
        ...(typeof spentHenPriceCents === 'number' &&
        Number.isSafeInteger(spentHenPriceCents) &&
        spentHenPriceCents > 0
          ? { spentHenPriceCents }
          : {}),
        ...(boundObservationCatalog?.genetics === undefined
          ? {}
          : { geneticsCatalog: boundObservationCatalog.genetics }),
      });
      const curve = cullPriceCurve({
        cullClass: quote.cullClass,
        basePriceCentsPerHead: Math.max(0, quote.listedPriceCentsPerHead),
        monthsLate: quote.monthsLate,
      });
      const welfareScore = herdWelfare(state, herd, clock).score;
      const cullPriceCentsPerHead = Math.round(
        quote.priceCentsPerHead * welfarePremiumMultiplier(welfareScore),
      );
      const payoutMultiplier = transportWelfare({
        condition: 'standard',
        hours: 4,
        head: 1,
        welfareScore,
      }).payoutMultiplier;
      return {
        herdId: herd.id,
        speciesId: herd.speciesId,
        head: herd.head,
        cullClass: quote.cullClass,
        monthsLate: quote.monthsLate,
        reason: assessment.reason,
        readQuoteCentsPerHead: quote.priceCentsPerHead,
        cullLivestockPayoutCentsPerHead: Math.round(
          cullPriceCentsPerHead * payoutMultiplier,
        ),
        priceMultiplier: curve.multiplier,
        priceNote: curve.note,
        enablingTool: 'manage_livestock action:sell',
      };
    });
  }

  const disposal = state.livestock.flatMap((herd) => {
    const deaths = (herd.movements ?? []).filter(
      (movement) => movement.kind === 'death',
    );
    const outstanding = outstandingDisposalDeaths(herd);
    if (deaths.length === 0 && outstanding.length === 0) return [];
    const deathDay =
      outstanding.length > 0
        ? Math.min(...outstanding.map((death) => death.ordinal))
        : Math.max(
            ...deaths.map(
              (movement) => movement.yearIndex * 365 + movement.day,
            ),
          );
    const disposed = outstanding.length === 0;
    const severity = deadStockConditionSeverity({
      healthPct: herd.healthPct,
      diseaseSeverity: herd.disease?.severity,
    });
    const deadlineHours = deadStockDeadlineHours(severity);
    const daysSinceDeath = Math.max(
      0,
      Math.round((clock.yearIndex * 365 + clock.day - deathDay) * 10) / 10,
    );
    const hoursRemaining =
      Math.round((deadlineHours - daysSinceDeath * 24) * 10) / 10;
    return [
      {
        herdId: herd.id,
        deathDay,
        deadlineHours,
        disposed,
        outstandingCarcasses: outstanding.length,
        daysSinceDeath,
        hoursRemaining,
        overdue: !disposed && hoursRemaining <= 0,
        warningBand:
          disposed || hoursRemaining > 12
            ? ('ok' as const)
            : hoursRemaining > 0
              ? ('due' as const)
              : ('overdue' as const),
        enablingTool: 'husbandry_task action:dispose',
      },
    ];
  });
  if (disposal.length > 0)
    slices.disposal = disposal.slice(0, SALES_SLICE_LIMIT);

  // Every catalog program, enrolled or not, so the certification desk can list
  // what is available before an application exists (mirrors get_certifications).
  const availablePrograms = certificationRows().certifications.map(
    (definition) => {
      const unreachable = certificationUnreachableThisRun(definition, clock, {
        ...(state.runConfig?.runHorizonDays === undefined
          ? {}
          : { runHorizonDays: state.runConfig.runHorizonDays }),
      });
      const practice = certificationPracticeReady(definition, state);
      return {
        id: definition.id,
        name: definition.name,
        category: definition.category,
        transitionYears: definition.transition_years,
        premiumPct: definition.premium_pct,
        premiumCarryoverOnly: unreachable,
        feeCentsPerAcre: definition.fee_cents_per_acre,
        auditProbabilityPct: definition.audit_probability_pct,
        annualRecordRequirement: definition.annual_record_requirement,
        eligibleCrops: definition.crop_ids.filter((cropId) =>
          certificationCoversCrop(definition, cropId),
        ),
        eligibleProducts: [...(definition.product_ids ?? [])],
        eligibleAcres: certificationEligibleAcres(definition, state),
        practiceReady: practice.ready,
        practiceReason: practice.reason,
        reachableThisRun: !unreachable,
        // Published annual eligibility bound: crop programs pay the premium on
        // sale value up to this many cents per enrolled acre per crop year.
        premiumValueCapCentsPerAcre: isLivestockProductCertification(definition)
          ? null
          : CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
      };
    },
  );

  const certifications = (
    state.extendedSystems?.certifications?.applications ?? []
  )
    .slice(0, SALES_SLICE_LIMIT)
    .map((application) => {
      const definition = certificationRows().certifications.find(
        (item) => item.id === application.certificationId,
      );
      const expectedRecords =
        definition === undefined
          ? 0
          : certificationExpectedRecords(
              application,
              definition as Parameters<typeof certificationExpectedRecords>[1],
              clock,
            );
      const recordsComplete =
        definition !== undefined &&
        certificationRecordsComplete(
          application,
          definition as Parameters<typeof certificationRecordsComplete>[1],
          clock,
        );
      const status = certificationStatusFromState(application, clock);
      const livestock =
        definition !== undefined &&
        isLivestockProductCertification(
          definition as Parameters<typeof isLivestockProductCertification>[0],
        );
      const annualEligibleValueCents = livestock
        ? null
        : application.acres *
          CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE;
      const eligibleValueUsedCents = livestock
        ? 0
        : certificationPremiumValueUsed(state, application.id, clock.yearIndex);
      return {
        id: application.id,
        certificationId: application.certificationId,
        ...(definition === undefined ? {} : { name: definition.name }),
        status,
        acres: application.acres,
        feeCentsPaid: application.feeCents,
        annualEligibleValueCents,
        eligibleValueUsedCents,
        eligibleValueRemainingCents:
          annualEligibleValueCents === null
            ? null
            : Math.max(0, annualEligibleValueCents - eligibleValueUsedCents),
        recordCount: application.recordCount,
        expectedRecords,
        recordsComplete,
        recordDueDay: CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
        cropIds: [...(definition?.crop_ids ?? [])],
        ...(definition === undefined
          ? {}
          : {
              transitionYears: definition.transition_years,
              auditChancePct: definition.audit_probability_pct,
              transitionStartedYearIndex: application.startedAt.yearIndex,
              transitionStartedDay: application.startedAt.day,
              ...(application.certifiedAt === undefined
                ? {}
                : {
                    transitionCertifiedYearIndex:
                      application.certifiedAt.yearIndex,
                    transitionCertifiedDay: application.certifiedAt.day,
                  }),
              transitionDaysRemaining: certificationDaysRemaining(
                application,
                definition as Parameters<typeof certificationDaysRemaining>[1],
                clock,
              ),
            }),
        feeCentsPerAcre: definition?.fee_cents_per_acre ?? 0,
        premiumPct: definition?.premium_pct ?? 0,
        enablingTool:
          status === 'suspended'
            ? 'reinstate_certification'
            : status === 'expired'
              ? 'apply_certification'
              : status === 'certified' && !recordsComplete
                ? 'log_certification_record'
                : 'get_certifications',
      };
    });
  const identityProgrammeIdFor = (
    lot: FarmState['inventory'][number],
  ): string | null => {
    const identityProgramme = lot.specialtyIdentity?.programmeId;
    if (typeof identityProgramme === 'string' && identityProgramme.length > 0) {
      return identityProgramme;
    }
    const flatProgramme = (lot as { programmeId?: string }).programmeId;
    if (typeof flatProgramme === 'string' && flatProgramme.length > 0) {
      return flatProgramme;
    }
    return lot.grade === 'malting' ? 'malting_barley' : null;
  };
  const identityPreserved = state.inventory
    .map((lot) => ({ lot, programmeId: identityProgrammeIdFor(lot) }))
    .filter(
      (
        row,
      ): row is {
        lot: FarmState['inventory'][number];
        programmeId: string;
      } => row.programmeId !== null,
    )
    .slice(0, SALES_SLICE_LIMIT)
    .map(({ lot, programmeId }) => {
      const record = lot.specialtyIdentity;
      let gates: ReturnType<typeof specialtyIdentityGates> | null = null;
      let failed: readonly string[] | null = null;
      if (record !== undefined) {
        try {
          const computed = specialtyIdentityGates(programmeId, record);
          gates = computed;
          failed = specialtyIdentityFailures(computed);
        } catch {
          gates = null;
          failed = null;
        }
      }
      const enablingTools =
        failed === null || failed.length === 0
          ? {}
          : specialtyGateEnablingTools(failed);
      const enablingTool =
        failed === null || failed.length === 0
          ? 'settle_specialty_contract'
          : (specialtyGateEnablingTool(failed) ?? 'settle_specialty_contract');
      return {
        lotId: lot.id,
        programmeId,
        premiumCentsPerBu: Math.min(
          MAX_IP_PREMIUM_CENTS_PER_BU,
          specialtyProgrammePremiumCentsPerBu(programmeId),
        ),
        sampleId: record?.sampleId ?? null,
        cleanoutEvidence: record?.cleanoutEvidence ?? null,
        gates,
        failed,
        ...(failed === null || failed.length === 0 ? {} : { enablingTools }),
        enablingTool,
      };
    });
  const contractedSpecialty =
    signedSpecialtyContractsFor(state)?.contracts ?? [];
  const specialtyContracts = contractedSpecialty
    .slice(0, SALES_SLICE_LIMIT)
    .map((contract) => {
      const terms = SPECIALTY_PROGRAMME_TERMS.find(
        (entry) => entry.programmeId === contract.programmeId,
      );
      const required = terms?.documents ?? [];
      const filed = required.filter((document) =>
        contract.documents.includes(document),
      );
      const missing = required.filter(
        (document) => !contract.documents.includes(document),
      );
      const dueYearIndex = contract.deliveryYearIndex ?? clock.yearIndex;
      const dueDay = contract.deliveryDay ?? terms?.deliveryDay ?? null;
      const daysUntilDelivery =
        dueDay === null
          ? null
          : (dueYearIndex - clock.yearIndex) * 365 + dueDay - clock.day;
      const premium = Math.min(
        MAX_IP_PREMIUM_CENTS_PER_BU,
        contract.premiumCentsPerBu ??
          specialtyProgrammePremiumCentsPerBu(contract.programmeId),
      );
      return {
        contractId: contract.id,
        programmeId: contract.programmeId,
        status: contract.status,
        deliveryDay: dueDay,
        deliveryYearIndex: dueYearIndex,
        deliverySlot: contract.deliverySlot,
        ...(contract.buyer === undefined ? {} : { buyer: contract.buyer }),
        daysUntilDelivery,
        premiumCentsPerBu: premium,
        committedQuantity: contract.committedQuantity ?? null,
        committedPremiumCents:
          contract.committedQuantity === undefined
            ? null
            : Math.round(contract.committedQuantity * premium),
        deliveredQuantity: contract.deliveredQuantity ?? 0,
        remainingCommitment:
          contract.committedQuantity === undefined
            ? null
            : Math.max(
                0,
                contract.committedQuantity - (contract.deliveredQuantity ?? 0),
              ),
        recurring: contract.recurring === true,
        ...(contract.recurring === true &&
        contract.status === 'fulfilled' &&
        dueDay !== null
          ? { nextDueDay: dueDay, nextDueYearIndex: dueYearIndex + 1 }
          : {}),
        documentsFiled: filed,
        documentsMissing: missing,
        settledLotIds: [...contract.settledLotIds],
        enablingTool:
          missing.length > 0
            ? 'file_specialty_document'
            : contract.status === 'fulfilled' || contract.status === 'missed'
              ? 'sign_specialty_contract'
              : 'settle_specialty_contract',
      };
    });
  const chainReport = chainAuditReport(state);
  const chain = {
    complete: chainReport.summary.complete,
    missing: chainReport.summary.missing,
    waived: chainReport.summary.waived,
    total: chainReport.summary.total,
    traceable: chainReport.traceable,
    outstanding: chainReport.rows
      .filter((row) => row.status === 'missing')
      .map((row) => row.dutyId)
      .slice(0, SALES_SLICE_LIMIT),
    enablingTool: 'get_chain_audit',
  };
  const enrolledPrograms = state.programsState?.applications ?? [];
  if (enrolledPrograms.length > 0) {
    slices.programHints = enrolledPrograms
      .slice(0, SALES_SLICE_LIMIT)
      .map((application) => ({
        id: application,
        // A CRP enrolment is already live; its next useful action is the
        // program readout (rental day, remaining term), not re-enrolling.
        enablingTool: 'get_programs',
      }));
  }
  // Before any election, publish the ARC/PLC path for the farm's base-acre
  // crops so a fresh agent sees the programme exists and apply_grant opens it.
  if (
    !enrolledPrograms.some((entry) => entry.startsWith('arc_plc:')) &&
    Object.keys(state.programs.baseAcres).some(
      (crop) => (state.programs.baseAcres[crop] ?? 0) > 0,
    )
  ) {
    slices.programHints = [
      ...(slices.programHints ?? []),
      { id: 'fsa:arc_plc:election', enablingTool: 'apply_grant' },
    ];
  }
  if (
    certifications.length > 0 ||
    identityPreserved.length > 0 ||
    specialtyContracts.length > 0 ||
    chain !== null ||
    state.apiary.length > 0 ||
    availablePrograms.length > 0
  ) {
    const leadHive = state.apiary[0];
    const honey =
      leadHive === undefined
        ? null
        : honeyGradeFromHiveState({
            healthPct: leadHive.colony.healthPct,
            honeyMoisturePct: leadHive.honeyMoisturePct,
            honeyFloralPurityPct: leadHive.honeyFloralPurityPct,
            chemicalResidueViolation: (
              leadHive.colony as { chemicalResidueViolation?: boolean }
            ).chemicalResidueViolation,
            smokeTaintPct: leadHive.smokeTaintPct,
          });
    slices.credentials = {
      certifications,
      availablePrograms,
      identityPreserved,
      specialtyContracts,
      chain,
      honeySaleBlocked: apiarySaleBlocked(
        { clock: { ticks: clock.ticks }, apiary: state.apiary },
        'honey_extracted',
      ),
      honeyGrade:
        honey === null
          ? null
          : {
              grade: honey.grade,
              moisturePct: honey.moisturePct,
              priceMultiplier: honey.priceMultiplier,
              issues: [...honey.issues],
            },
      honeyBuyerPremiumPct:
        state.apiary.length === 0
          ? 0
          : buyerStandingPremiumPct(authoritativeApiaryBuyerBand(state)),
      honeyBuyer: (() => {
        if (state.apiary.length === 0) return null;
        const band = authoritativeApiaryBuyerBand(state);
        return {
          band,
          premiumPct: buyerStandingPremiumPct(band),
          priceMultiplier: buyerStandingPriceMultiplier(band),
          channelCapacityLb: buyerChannelCapacityLb(band),
          enablingTool: 'sell_product',
          extractionBookingTool: 'manage_bees action=stand_upkeep',
        };
      })(),
      honeyCapacity: (() => {
        const gates = harvestCapacityPreview(state).gates;
        return {
          extractionCapacityKg: gates.extractionCapacityKg,
          storageCapacityKg: gates.storageCapacityKg,
          harvestableKg: gates.harvestableKg,
          extractionBinding: gates.extractionBinding,
          storageBinding: gates.storageBinding,
          buyerChannelCapacityLb:
            state.apiary.length === 0
              ? DEFAULT_BUYER_CHANNEL_LB
              : buyerChannelCapacityLb(authoritativeApiaryBuyerBand(state)),
          extractionBookingTool: 'manage_bees action=stand_upkeep',
          note: gates.note,
        };
      })(),
      // The lead hive is only one colony's read; publish every colony's
      // stored grade so a lot's settled grade is not hidden behind hive 0.
      honeyGrades: state.apiary
        .map((hive) => {
          const grade = honeyGradeFromHiveState({
            healthPct: hive.colony.healthPct,
            honeyMoisturePct: hive.honeyMoisturePct,
            honeyFloralPurityPct: hive.honeyFloralPurityPct,
            chemicalResidueViolation: (
              hive.colony as { chemicalResidueViolation?: boolean }
            ).chemicalResidueViolation,
            smokeTaintPct: hive.smokeTaintPct,
          });
          return {
            colonyId: hive.colony.id,
            grade: grade.grade,
            moisturePct: grade.moisturePct,
            priceMultiplier: grade.priceMultiplier,
            issues: [...grade.issues],
          };
        })
        .sort((left, right) => compareCodeUnits(left.colonyId, right.colonyId)),
    };
  }

  const BUYER_STANDING_PRIORITY: readonly string[] = [
    COUNTERPARTY.elevator,
    COUNTERPARTY.processor,
    COUNTERPARTY.coop,
    COUNTERPARTY.coopContract,
    COUNTERPARTY.inputSupplier,
  ];
  const buyerStandingRank = (counterpartyId: string): number => {
    const index = BUYER_STANDING_PRIORITY.indexOf(counterpartyId);
    return index < 0 ? BUYER_STANDING_PRIORITY.length : index;
  };
  const counterparties = Object.entries(state.reputation?.counterparties ?? {})
    .sort(([left], [right]) => {
      const rank = buyerStandingRank(left) - buyerStandingRank(right);
      return rank !== 0 ? rank : compareCodeUnits(left, right);
    })
    .slice(0, SALES_SLICE_LIMIT)
    .map(([counterpartyId, record]) => {
      const applied = getBuyerStanding(state, counterpartyId);
      return {
        counterpartyId,
        score: applied.score,
        band: applied.band,
        priceMultiplier: applied.priceMultiplier,
        termsMultiplier: applied.termsMultiplier,
        reputationScore: applied.reputationScore,
        deliveryStanding: applied.deliveryStanding,
        blacklisted: applied.blacklisted,
        blacklistCause: applied.blacklistCause,
        rawScore: record.score,
        enablingTool: 'get_market_standing',
      };
    });
  if (counterparties.length > 0) {
    slices.buyerStanding = {
      counterparties,
      feeBands: [
        {
          kind: 'hta_lock',
          label: 'HTA lock fee',
          cents: htaLockFeeCentsPerBu(),
        },
        {
          kind: 'hta_roll',
          label: 'HTA roll fee',
          cents: htaRollFeeCentsPerBu(),
        },
        {
          kind: 'hta_shortfall',
          label: 'HTA shortfall cancellation fee',
          cents: htaShortfallCancellationFeeCentsPerBu(),
        },
      ],
    };
  }

  const digesters = state.extendedSystems?.diversified?.digesters ?? [];
  const digestateLots = state.inventory.filter(
    (lot) => lot.productId === DIGESTATE_PRODUCT_ID && lot.quantity > 0,
  );
  const exportQuote = powerExportQuoteCents(state);
  if (exportQuote.exportableKwh > 0 || digesters.length > 0) {
    const digesterAnnualRevenueCents = digesters.reduce(
      (total, digester) => total + Math.max(0, digester.annualRevenueCents),
      0,
    );
    const digestateKg = digestateLots.reduce(
      (total, lot) => total + lot.quantity,
      0,
    );
    const digestateNextTool = digesters.some(
      (digester) =>
        digester.lastSettledYearIndex === clock.yearIndex &&
        digestateLots.length > 0,
    )
      ? 'apply_digestate'
      : 'settle_biogas_revenue';
    slices.energyExport = {
      exportMeterKwh: exportQuote.exportableKwh,
      tariffCentsPerKwh: exportQuote.tariffCentsPerKwh,
      creditCents: exportQuote.creditCents,
      exportSharePct: Math.round(ENERGY_GRID_EXPORT_SHARE * 100),
      // Only installed digesters count; an absent digester omits the
      // revenue instead of borrowing the catalogue's nominal figure.
      ...(digesters.length === 0 ? {} : { digesterAnnualRevenueCents }),
      ...(digestateKg > 0 ? { digestateKg } : {}),
      ...(digestateLots.length === 0
        ? {}
        : {
            digestateLots: digestateLots
              .slice(0, SALES_SLICE_LIMIT)
              .map((lot) => ({
                lotId: lot.id,
                quantityKg: lot.quantity,
                valueCents: lot.valueCents,
              })),
          }),
      digesters: digesters.slice(0, SALES_SLICE_LIMIT).map((digester) => {
        const settledThisYear =
          digester.lastSettledYearIndex === clock.yearIndex;
        return {
          id: digester.id,
          installedYearIndex: digester.installedYearIndex,
          installedDay: digester.installedDay,
          capitalCents: digester.capitalCents,
          annualRevenueCents: digester.annualRevenueCents,
          ...(digester.decommissionLiabilityCents === undefined
            ? {}
            : {
                decommissionLiabilityCents: digester.decommissionLiabilityCents,
              }),
          ...(digester.lastSettledYearIndex === undefined
            ? {}
            : { lastSettledYearIndex: digester.lastSettledYearIndex }),
          settledThisYear,
          enablingTool:
            settledThisYear && digestateLots.length > 0
              ? 'apply_digestate'
              : 'settle_biogas_revenue',
        };
      }),
      enablingTool:
        (state.extendedSystems?.power?.outageDaysRemaining ?? 0) > 0
          ? // An export cannot settle while the grid is down; show the read
            // that explains the outage and generator instead.
            'get_power_status'
          : exportQuote.exportableKwh > 0
            ? 'settle_power_export'
            : digestateNextTool,
    };
  }

  const ecosystemPrograms = ecosystemProgramRows();
  const ecosystemRecords = (state.ecosystemMarkets?.records ?? [])
    .slice(0, SALES_SLICE_LIMIT)
    .map((record) => {
      const program = ecosystemPrograms.find(
        (candidate) => candidate.id === record.programId,
      );
      const evidenceSummary = ecosystemEvidenceSummaryForState(state, record);
      return {
        id: record.id,
        programId: record.programId,
        status: record.status,
        ...(record.creditsIssued === undefined
          ? {}
          : { creditsIssued: record.creditsIssued }),
        // F56-02: publish the program/settlement terms before enrollment and
        // the engine-authoritative quote plus filed-evidence count per record.
        terms: {
          program: program?.name ?? record.programId,
          kind: program?.kind ?? null,
          practice: record.practice,
          years: ecosystemEnrollmentTermYears(record),
          permanenceYears: record.permanenceYears ?? null,
          earlyExitClawbackMultiplier: ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
          priceCents: program?.credit_price_cents ?? null,
          unit: record.creditUnit ?? program?.credit_unit ?? null,
          feeCentsPerAcre: program?.registry_fee_cents_per_acre ?? null,
          acres: record.acres,
        },
        settlementQuoteCents: ecosystemSettlementCents(record, program),
        ...(record.measurementAdvisory === true
          ? { measurementAdvisory: true }
          : {}),
        evidenceLogged: evidenceSummary.evidenceLogged,
        requiredActions: evidenceSummary.requiredActions,
        ...(record.status === 'enrolled' || record.status === 'pending'
          ? { enablingTool: 'verify_ecosystem_credits' }
          : record.status === 'verified'
            ? { enablingTool: 'settle_ecosystem_credits' }
            : // `rejected`, `cancelled` and `expired` records all restart by
              // enrolling again on the same field.
              { enablingTool: 'enroll_ecosystem_market' }),
      };
    });
  if (ecosystemRecords.length > 0) {
    slices.ecosystem = {
      records: ecosystemRecords,
      verifiedCredits: ecosystemRecords.filter(
        (record) => record.status === 'verified',
      ).length,
    };
  }

  const coop = state.extendedSystems?.coop;
  if (coop !== undefined) {
    slices.coopPatronage = {
      cashPatronageCents: coop.cashPatronageCents ?? 0,
      // CP-08: scope to the current crop year; taxYearIncomeCents includes coop_patronage (cash and equity legs).
      taxableIncomeCents: taxYearIncomeCents(state),
      lastPatronageYearIndex: coop.lastPatronageYearIndex ?? null,
      enablingTool: 'get_coop_status',
    };
  }

  const ancillarySeam = state.extendedSystems?.ancillary;
  const ancillaryPhase = (clock.phase === 'night' ? 'evening' : clock.phase) as
    | 'morning'
    | 'afternoon'
    | 'evening';
  const sameAncillarySeason = ancillarySeam?.capYearIndex === clock.yearIndex;
  const sameAncillaryPhase =
    sameAncillarySeason &&
    ancillarySeam?.capPhase === ancillaryPhase &&
    ancillarySeam.capDay === clock.day;
  const recordedThisPhaseCents = sameAncillaryPhase
    ? (ancillarySeam?.recordedThisPhaseCents ?? 0)
    : 0;
  const phaseCapCents = phaseAncillaryCapCents(ancillaryPhase);
  const seasonIncomeCents = sameAncillarySeason
    ? (ancillarySeam?.incomeCents ?? 0)
    : 0;
  const remainingPhaseCapCents = Math.max(
    0,
    phaseCapCents - recordedThisPhaseCents,
  );
  const remainingSeasonCapCents =
    seasonAncillaryRemainingCents(seasonIncomeCents);
  const offers = publishedCustomJobOffers(state)
    .slice(0, SALES_SLICE_LIMIT)
    .map((offer) => ({
      offerId: offer.offerId,
      service: offer.service,
      source: offer.source,
      rateCents: offer.rateCents,
      units: offer.units,
      hoursPerUnit: offer.hoursPerUnit,
      ownerHours: customJobOwnerHours(offer),
      deadlineDay: offer.deadlineDay,
      deadlineYearIndex: offer.deadlineYearIndex,
      fieldId: offer.fieldId,
      siteStandStage: offer.siteStandStage,
      licenceRequired: offer.licenceRequired,
      enablingTool:
        offer.source === 'posted_offer'
          ? 'record_ancillary_income'
          : 'accept_custom_job',
    }));
  slices.customHire = {
    offers,
    buyerStanding: customWorkBuyerStanding(state),
    licenceHeld: (state.programsState?.applications ?? []).includes(
      'custom_work_licence',
    ),
    seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
    remainingSeasonCapCents,
    // Legacy field retained for desk clients; it always carries the remaining
    // season headroom rather than null before the first call.
    capCents: remainingSeasonCapCents,
    ancillary: {
      phase: ancillaryPhase,
      phaseCapCents,
      recordedThisPhaseCents,
      remainingPhaseCapCents,
      seasonIncomeCents,
      seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
      remainingSeasonCapCents,
      dominance:
        remainingPhaseCapCents === 0 || remainingSeasonCapCents === 0
          ? 'blocked'
          : recordedThisPhaseCents > 0 &&
              recordedThisPhaseCents >= phaseCapCents
            ? 'capped'
            : 'ok',
      enablingTool: 'record_ancillary_income',
    },
    enablingTool: 'post_custom_offer',
  };

  const catalogParcels = boundObservationCatalog?.parcels.parcels ?? [];
  const catalogParcelById = new Map(
    catalogParcels.map((parcel) => [parcel.id, parcel]),
  );
  const parcels = state.land.parcels
    .filter((parcel) => parcel.tenure === 'owned')
    .sort((left, right) => compareCodeUnits(left.parcelId, right.parcelId))
    .slice(0, SALES_SLICE_LIMIT)
    .map((parcel) => {
      const catalogParcel = catalogParcelById.get(parcel.parcelId);
      const estimate = parcelSaleEstimate(
        state,
        parcel,
        catalogParcel?.purchase_price_cents_per_acre,
      );
      const priced =
        Number.isSafeInteger(estimate.salePriceCents) &&
        estimate.salePriceCents > 0;
      return {
        parcelId: parcel.parcelId,
        acres: parcel.acres,
        quoteCents: priced ? estimate.salePriceCents : 0,
        landQuoteCents: Number.isFinite(estimate.landQuoteCents)
          ? estimate.landQuoteCents
          : 0,
        tileValueCents: estimate.tileValueCents,
        basisCents: Number.isFinite(estimate.basisCents)
          ? estimate.basisCents
          : 0,
        closingCostsCents: estimate.closingCostsCents,
        netCashCents: estimate.netCashCents,
        capitalGainCents: estimate.capitalGainCents,
        capitalLossCents: estimate.capitalLossCents,
        mortgagePayoffCents: estimate.mortgagePayoffCents,
        outstandingRentCents: estimate.outstandingRentCents,
        estimatedCashCents: estimate.estimatedCashCents,
        blockedByStand: estimate.standBlock !== undefined,
        ...(estimate.standBlock === undefined
          ? {}
          : {
              standBlock: {
                ...estimate.standBlock,
                enablingTool: 'terminate_crop',
                alternativeEnablingTool: 'harvest_field',
              },
            }),
        enablingTool: 'sell_land',
      };
    });
  // A starting-lease parcel has no owned row until it is bought out. Publish
  // the `buy_land` buyout quote so the route to an owned, sellable parcel is
  // discoverable at season start instead of only through the tool catalogue.
  const buyoutRoutes = state.land.parcels
    .filter(
      (parcel) =>
        parcel.tenure === 'leased' &&
        catalogParcelById.get(parcel.parcelId)?.starting_lease === true,
    )
    .sort((left, right) => compareCodeUnits(left.parcelId, right.parcelId))
    .flatMap((parcel) => {
      const catalogParcel = catalogParcelById.get(parcel.parcelId);
      const pricePerAcre =
        catalogParcel?.purchase_price_cents_per_acre ??
        (catalogParcel === undefined
          ? null
          : startingLeaseBuyoutPricePerAcreCents(catalogParcel));
      if (pricePerAcre === null || !Number.isFinite(pricePerAcre)) return [];
      const priceCents = Math.round(pricePerAcre * parcel.acres);
      if (!Number.isSafeInteger(priceCents) || priceCents <= 0) return [];
      const closingCostsCents = parcelClosingCostsCents(priceCents);
      return [
        {
          parcelId: parcel.parcelId,
          acres: parcel.acres,
          priceCents,
          closingCostsCents,
          totalCents: priceCents + closingCostsCents,
          enablingTool: 'buy_land',
          sellTool: 'sell_land',
        },
      ];
    });
  const structures = [...(state.structures ?? [])]
    .sort(byId)
    .map((structure) => {
      const settlement = auctionSettlement(
        structureSaleGrossCents(structure),
        AUCTION_TRANSPORT_CENTS,
      );
      return {
        id: structure.id,
        name: structure.name,
        resaleValueCents: structure.resaleValueCents,
        fullResaleValueCents:
          structure.fullResaleValueCents ?? structure.resaleValueCents,
        condition: structure.condition,
        saleGrossCents: settlement.grossCents,
        commissionCents: settlement.commissionCents,
        transportCents: settlement.transportCents,
        estimatedProceedsCents: settlement.netCents,
        enablingTool: 'sell_structure',
        statusTool: 'get_structure_status',
      };
    });
  const sortedMachines = [...state.machinery.machines].sort((left, right) =>
    compareCodeUnits(left.machineId, right.machineId),
  );
  const machinesDropped = Math.max(
    0,
    sortedMachines.length - SALES_SLICE_LIMIT,
  );
  const machines = sortedMachines.slice(0, SALES_SLICE_LIMIT).map((machine) => {
    const quoteCents = realisticResaleValueCents(
      machine,
      machine.condition,
      clock,
    );
    const netProceedsCents = auctionSettlement(quoteCents).netCents;
    // The published book basis matches the carrying value `sell_machine`
    // settles (own purchase cost, or full-condition value for the opening
    // fleet) so the agent can reconcile gain/loss before selling.
    const bookCents = machineBookValueCents(machine);
    return {
      machineId: machine.machineId,
      condition: machine.condition,
      engineHours: machine.engineHours ?? 0,
      fullConditionValueCents: fullConditionValueCents(machine),
      estimatedAgeYears: machineAgeYearsAt(machine, clock),
      quoteCents,
      saleQuoteCents: quoteCents,
      netProceedsCents,
      bookCents,
      gainCents: Math.max(0, netProceedsCents - bookCents),
      lossCents: Math.max(0, bookCents - netProceedsCents),
      enablingTool: 'sell_machine',
    };
  });
  if (
    parcels.length > 0 ||
    structures.length > 0 ||
    machines.length > 0 ||
    buyoutRoutes.length > 0
  ) {
    slices.assetSales = {
      parcels,
      structures,
      machines,
      ...(buyoutRoutes.length > 0 ? { buyoutRoutes } : {}),
      ...(machinesDropped > 0
        ? { machinesDropped, enablingTool: 'get_machinery_status' }
        : {}),
    };
  }

  const marketPaths = state.extendedSystems?.marketSalePaths;
  const defaultMarkers = buyerDefaultContractIds(state).slice(
    0,
    SALES_SLICE_LIMIT,
  );
  const appealEvidence = appealEvidenceReady(state);
  if (
    (marketPaths?.contracts ?? 0) > 0 ||
    (state.market?.contracts?.length ?? 0) > 0 ||
    defaultMarkers.length > 0 ||
    (marketPaths?.blacklistedBuyers?.length ?? 0) > 0 ||
    appealEvidence
  ) {
    const contractRows = [...(state.market?.contracts ?? [])]
      .sort((left, right) => compareCodeUnits(left.id, right.id))
      .slice(0, SALES_SLICE_LIMIT)
      .map((contract) => ({
        id: contract.id,
        buyer: contract.buyer,
        cropId: contract.cropId,
        quantity: contract.quantity,
        priceCentsPerUnit: contract.priceCentsPerUnit,
        deliveryDay: contract.deliveryDay,
        deliveryYearIndex: contract.deliveryYearIndex,
        status: contract.status,
        deliveredQuantity: contract.deliveredQuantity ?? 0,
        shortfallQuantity: contract.shortfallQuantity ?? 0,
        enablingTool: 'get_contract_terms',
      }));
    slices.contracts = {
      contracts: contractRows,
      feeBands: contractFeeBandMenu().map((band) => ({
        kind: band.kind,
        centsPerBu: band.centsPerBu,
        ...(band.centsPerBuPerMonth === undefined
          ? {}
          : { centsPerBuPerMonth: band.centsPerBuPerMonth }),
      })),
      settlementReceiptsCents: (state.elevator?.settlements ?? []).reduce(
        (total, settlement) => total + settlement.netCents,
        0,
      ),
      defaultMarkers,
      blacklistedBuyers: (marketPaths?.blacklistedBuyers ?? []).slice(
        0,
        SALES_SLICE_LIMIT,
      ),
      appealEvidenceReady: appealEvidence,
      enablingTool: 'get_market_standing',
    };
  }

  const slots = (state.competitors?.elevatorSlots ?? [])
    .slice()
    .sort((left, right) => compareCodeUnits(left.id, right.id))
    .slice(0, SALES_SLICE_LIMIT);
  if (slots.length > 0) {
    const summary = competitorArenaSummary(state.competitors);
    const deliverySlots = [
      ...(marketRows().channels.find(
        (channel) => channel.id === 'spot_elevator',
      )?.delivery_slots ?? []),
    ];
    const upcomingWaitDays = slots
      .map((slot) => slot.day - clock.day)
      .filter((waitDays) => waitDays > 0);
    const queueWaitDays =
      upcomingWaitDays.length === 0 ? null : Math.max(...upcomingWaitDays);
    slices.elevator = {
      slots: slots.map((slot) => {
        const waitDays = Math.max(0, slot.day - clock.day);
        return {
          slotId: slot.id,
          elevatorId: slot.elevatorId,
          day: slot.day,
          capacityUnits: slot.capacityUnits,
          bookedUnits: slot.bookedUnits,
          farmBookedUnits: slot.farmBookedUnits ?? 0,
          availableUnits: Math.max(
            0,
            slot.capacityUnits - slot.bookedUnits - (slot.farmBookedUnits ?? 0),
          ),
          ownerId: slot.ownerId ?? null,
          ...(slot.owners === undefined
            ? {}
            : {
                owners: slot.owners.map((owner) => ({
                  ownerId: owner.ownerId,
                  bookedUnits: owner.bookedUnits,
                })),
              }),
          queueWaitDays: waitDays,
          queueWaitHours: waitDays * ELEVATOR_OPERATING_HOURS_PER_DAY,
        };
      }),
      capacityUnits: summary.elevatorCapacityUnits,
      bookedUnits: summary.elevatorBookedUnits,
      bookedUnitsByOwner: summary.bookedUnitsByOwner,
      queueDays: Math.max(0, ...slots.map((slot) => slot.day - clock.day)),
      queueWaitDays,
      queueWaitHours:
        queueWaitDays === null
          ? null
          : queueWaitDays * ELEVATOR_OPERATING_HOURS_PER_DAY,
      operatingHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY,
      deliverySlots,
      handlingCentsPerBu: ELEVATOR_HANDLING_CENTS_PER_BU,
      freightCentsPerKm: PROVISIONAL_FREIGHT_CENTS_PER_KM,
      queueCostCentsPerHour: queueIdleCostCents(1),
      enablingTool: 'get_elevator_slots',
    };
  }

  const plan = state.marketingPlan;
  const forecasts = (state.forecasts ?? [])
    .slice()
    // Keep the rows a decision can still act on: unresolved first, then the
    // nearest horizon, then a stable topic/subject/id order. Sorting by id
    // alone let a resolved old forecast crowd out an open one.
    .sort(
      (left, right) =>
        (left.resolvedYearIndex === undefined ? 0 : 1) -
          (right.resolvedYearIndex === undefined ? 0 : 1) ||
        left.horizonDays - right.horizonDays ||
        compareCodeUnits(left.topic, right.topic) ||
        compareCodeUnits(left.subjectId ?? '', right.subjectId ?? '') ||
        compareCodeUnits(left.id, right.id),
    )
    .slice(0, SALES_SLICE_LIMIT);
  const adviceSignal = adviceSignalView(state);
  if (plan !== undefined || forecasts.length > 0 || adviceSignal !== null) {
    const enablingTool =
      adviceSignal?.topic === 'basis'
        ? 'sign_marketing_contract'
        : adviceSignal?.topic === 'hta'
          ? 'price_hta'
          : adviceSignal?.topic === 'price'
            ? 'sell_spot'
            : 'get_advice';
    slices.marketing = {
      planStatus: plan?.status ?? null,
      targets: plan?.targets.length ?? 0,
      adviceSignal,
      forecasts: forecasts.map((record) => ({
        id: record.id,
        topic: record.topic,
        subjectId: record.subjectId,
        forecastValue: record.forecastValue,
        ...(record.unit === undefined ? {} : { unit: record.unit }),
        yearIndex: record.yearIndex,
        day: record.day,
        p10: record.p10 ?? null,
        p90: record.p90 ?? null,
        horizonDays: record.horizonDays,
        resolved:
          record.resolvedYearIndex !== undefined &&
          record.resolvedDay !== undefined,
        ...(record.resolvedYearIndex === undefined
          ? {}
          : { resolvedYearIndex: record.resolvedYearIndex }),
        ...(record.resolvedDay === undefined
          ? {}
          : { resolvedDay: record.resolvedDay }),
        ...(record.realizedValue === undefined
          ? {}
          : { realizedValue: record.realizedValue }),
        error: record.error ?? null,
      })),
      enablingTool,
    };
  }

  // Buyer terms depend on the persisted buyer standing state, not on whether
  // any counterparty rows exist yet: a fresh run already has the elevator
  // score and its standing band, and the agent needs it before the first sale.
  if (elevatorScore !== undefined) {
    const processorKey = processorReputationKey(
      marketRows().processors?.[0]?.id,
    );
    const appliedProcessor = getBuyerStanding(state, processorKey);
    const buyerTerms = {
      standingBand: reputationBand(elevatorScore),
      blacklisted: (marketPaths?.blacklistedBuyers ?? []).slice(
        0,
        SALES_SLICE_LIMIT,
      ),
      priceMultiplier: elevatorMultiplier,
      processorStandingKey: processorKey,
      processorPriceMultiplier: appliedProcessor.priceMultiplier,
      processorTermsMultiplier: appliedProcessor.termsMultiplier,
      processorReputationScore: appliedProcessor.reputationScore,
      processorDeliveryStanding: appliedProcessor.deliveryStanding,
      // Published deferred-pay default economics: the haircut is a permanent
      // write-off today (recovery is 0), so the delay never posts cash.
      buyerDefaultHaircutPct: BUYER_DEFAULT_HAIRCUT_PCT,
      buyerDefaultCollectionDelayDays: BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
      buyerDefaultCollectionRecoveryPct: BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
      enablingTool: 'get_market_standing',
    };
    slices.buyerTerms = buyerTerms;
  }

  // Compact buyer-ranking pointer: the default observation names the top
  // elevator/co-op buyer and its pre-freight quote so an agent that only reads
  // `get_observation` learns the premium/basis ladder exists. `get_elevator_matrix`
  // remains the net-revenue authority (it subtracts freight, drying and queue).
  const rankingLot = saleable.find((lot) => {
    if (lot.unit !== 'bu') return false;
    const crop = lot.productId === 'corn_early' ? 'corn' : lot.productId;
    return (state.market?.pricesCents[crop] ?? 0) > 0;
  });
  if (rankingLot !== undefined) {
    const rankingCrop =
      rankingLot.productId === 'corn_early' ? 'corn' : rankingLot.productId;
    const quote = state.market?.pricesCents[rankingCrop] ?? 0;
    const channels =
      observationCatalogBundle()?.markets.channels ?? marketsCatalog.channels;
    const standingMap =
      state.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {};
    const rankedBuyers = channels
      .filter(
        (channel) =>
          channel.channel_type !== 'direct' &&
          channel.channel_type !== 'contract' &&
          (channel.crop_ids.includes(rankingCrop) ||
            channel.crop_ids.includes('*')),
      )
      .map((channel) => {
        const rawScore = standingMap[channel.id];
        const standingAdjustment =
          typeof rawScore === 'number' && Number.isFinite(rawScore)
            ? Math.round((rawScore - 70) * 2)
            : 0;
        const premiumCentsPerBu = Math.round(
          (quote * (channel.price_premium_pct ?? 0)) / 100,
        );
        const basisCentsPerBu =
          (typeof channel.basis_cents_per_bu === 'number'
            ? Math.round(channel.basis_cents_per_bu)
            : 0) + standingAdjustment;
        return {
          buyerId: channel.id,
          netQuoteCentsPerBu: quote + premiumCentsPerBu + basisCentsPerBu,
          premiumCentsPerBu,
          basisCentsPerBu,
        };
      })
      .sort(
        (left, right) =>
          right.netQuoteCentsPerBu - left.netQuoteCentsPerBu ||
          compareCodeUnits(left.buyerId, right.buyerId),
      );
    if (rankedBuyers.length > 0) {
      slices.buyerRanking = {
        lotId: rankingLot.id,
        cropId: rankingCrop,
        marketQuoteCentsPerBu: quote,
        topBuyerId: rankedBuyers[0]?.buyerId ?? '',
        topNetQuoteCentsPerBu: rankedBuyers[0]?.netQuoteCentsPerBu ?? 0,
        topPremiumCentsPerBu: rankedBuyers[0]?.premiumCentsPerBu ?? 0,
        topBasisCentsPerBu: rankedBuyers[0]?.basisCentsPerBu ?? 0,
        buyers: rankedBuyers.slice(0, SALES_SLICE_LIMIT),
        enablingTool: 'get_elevator_matrix',
        note: 'pre-freight buyer quote; call get_elevator_matrix for net revenue',
      };
    }
  }

  // Direct/CSA/food-hub terms paired with the same blended standing,
  // day-scoped capacity and certification gate the sale path reads, so an
  // observation-only agent can see the direct premium path before a sale.
  const directChannelCatalog = marketRows().channels.filter(
    (channel) => channel.channel_type === 'direct',
  ) as readonly {
    readonly id: string;
    readonly channel_type?: string;
    readonly crop_ids: readonly string[];
    readonly price_premium_pct?: number;
    readonly capacity_unit?: string;
    readonly unit_by_crop?: Readonly<Record<string, string>>;
    readonly daily_capacity_units?: number;
    readonly labour_minutes_per_unit?: number;
    readonly requires_certification?: string;
    readonly accepted_grades?: readonly string[];
  }[];
  if (directChannelCatalog.length > 0) {
    const salePaths = state.extendedSystems?.marketSalePaths;
    const sameDay =
      salePaths?.directSalesDay === clock.day &&
      salePaths?.directSalesYearIndex === clock.yearIndex;
    const directSales = sameDay ? (salePaths?.directSales ?? {}) : {};
    const directCertifications = activeCertifications(
      state.extendedSystems?.certifications,
      certificationRows().certifications,
      clock,
    );
    slices.directChannels = directChannelCatalog.map((channel) => {
      const buyerStanding = getBuyerStanding(state, channel.id).score;
      const headlinePremiumPct = channel.price_premium_pct ?? 0;
      const saleUnit = channelSaleUnit(channel, '*');
      const soldToday = Object.entries(directSales)
        .filter(([key]) => key.startsWith(`${channel.id}:`))
        .reduce(
          (total, [, value]) => total + (typeof value === 'number' ? value : 0),
          0,
        );
      const capacity = channel.daily_capacity_units;
      const requiredCertification = channel.requires_certification ?? null;
      const certEntries =
        requiredCertification === null
          ? []
          : directCertifications.filter(
              ({ definition }) => definition.id === requiredCertification,
            );
      const certified =
        requiredCertification === null || certEntries.length > 0;
      const recordsComplete =
        requiredCertification === null ||
        (certEntries.length > 0 &&
          certEntries.every(({ application, definition }) =>
            certificationRecordsComplete(application, definition, clock),
          ));
      const acceptedGrades = channel.accepted_grades ?? [];
      const unsoundOnly =
        acceptedGrades.length > 0 &&
        acceptedGrades.every((grade) =>
          UNSOUND_LOT_GRADES.has(grade.toLowerCase()),
        );
      return {
        channelId: channel.id,
        saleUnit,
        headlinePremiumPct,
        effectivePremiumPct: directPremiumPct(
          headlinePremiumPct,
          buyerStanding,
        ),
        buyerStanding,
        soldToday,
        dailyCapacityUnits: capacity ?? null,
        remainingCapacity:
          capacity === undefined ? null : Math.max(0, capacity - soldToday),
        labourMinutesPerUnit: channel.labour_minutes_per_unit ?? null,
        acceptedGrades: [...acceptedGrades],
        requiresCertification: requiredCertification,
        recordsComplete,
        gateSatisfied: certified && recordsComplete && !unsoundOnly,
        enablingTool: 'sell_direct',
      };
    });
  }

  // Pre-sale processor read: slot capacity, booked pickups, standing and the
  // dressed-value quote per herd. Independent of the elevator standing gate so
  // an agent can price a carcass delivery without holding a send response.
  const processingCapacity = processorCapacityForState(state);
  const processorStandingKey = processorReputationKey(
    marketRows().processors?.[0]?.id,
  );
  const processorStanding = getBuyerStanding(state, processorStandingKey);
  const bookedTotals = new Map<
    string,
    {
      yearIndex: number;
      day: number;
      head: number;
      receivableCents: number;
    }
  >();
  for (const item of state.scheduled) {
    if (item.kind !== 'processing') continue;
    const yearIndex = item.dueYearIndex ?? clock.yearIndex;
    const key = `${yearIndex}-${item.dueDay}`;
    const existing = bookedTotals.get(key) ?? {
      yearIndex,
      day: item.dueDay,
      head: 0,
      receivableCents: 0,
    };
    existing.head += Math.max(0, item.quantity ?? 0);
    existing.receivableCents += Math.max(0, item.amountCents ?? 0);
    bookedTotals.set(key, existing);
  }
  const bookedHeadByPickupDay = [...bookedTotals.values()].sort(
    (left, right) =>
      left.yearIndex * 365 + left.day - (right.yearIndex * 365 + right.day),
  );
  const animalSpecRows = (observationCatalogBundle()?.animals?.animals ??
    []) as readonly { readonly id: string; readonly weight_kg?: number }[];
  const processorQuotes = state.livestock
    .slice(0, SALES_SLICE_LIMIT)
    .map((herd) => {
      const meatProductId = processorMeatProductId(herd.speciesId);
      const specWeightKg = animalSpecRows.find(
        (candidate) => candidate.id === herd.speciesId,
      )?.weight_kg;
      const quote = processorQuoteForHerd({
        state,
        herd,
        priceCentsPerLb:
          meatProductId === undefined
            ? 0
            : livestockProductBasePriceCentsPerUnit(meatProductId),
        cullPriceCentsPerHead:
          herd.speciesId === 'layer'
            ? livestockProductBasePriceCentsPerUnit('spent-hens')
            : 0,
        processorPriceMultiplier: processorStanding.priceMultiplier,
        ...(typeof specWeightKg === 'number'
          ? { liveWeightKg: herd.avgWeightKg ?? specWeightKg }
          : {}),
      });
      return {
        herdId: herd.id,
        speciesId: quote.speciesId,
        head: quote.headCount,
        liveWeightKg: quote.liveWeightKg,
        dressingShare: quote.dressingShare,
        carcassWeightLb: quote.carcassWeightLb,
        carcassGrade: quote.carcassGrade,
        gradeMultiplier: quote.gradeMultiplier,
        welfareScore: quote.welfareScore,
        welfareMultiplier: quote.welfareMultiplier,
        transportPayoutMultiplier: quote.transportPayoutMultiplier,
        expectedPayoutCents: quote.expectedPayoutCents,
        payoutBasis: quote.payoutBasis,
        quoteAvailable: quote.quoteAvailable,
      };
    });
  slices.processing = {
    dailyCapacityHead: processingCapacity.dailyCapacityHead,
    usedToday: processingCapacity.usedToday,
    remainingToday: processingCapacity.remainingToday,
    capacityBasis: processingCapacity.basis,
    totalHerdHead: processingCapacity.totalHerdHead,
    bookedHeadByPickupDay,
    processorStanding: {
      key: processorStandingKey,
      score: processorStanding.score,
      band: processorStanding.band,
      priceMultiplier: processorStanding.priceMultiplier,
      termsMultiplier: processorStanding.termsMultiplier,
      deliveryStanding: processorStanding.deliveryStanding,
      settlementLagDays: Math.max(
        1,
        Math.round(
          PROCESSOR_PICKUP_DEFAULT_DAYS / processorStanding.termsMultiplier,
        ),
      ),
      blacklisted: processorStanding.blacklisted,
      blacklistCause: processorStanding.blacklistCause,
      nextEnablingTool: 'get_reputation',
    },
    quotes: processorQuotes,
    enablingTool: 'send_to_processing',
  };
  return applyBudget
    ? boundSalesSlices(slices)
    : Object.keys(slices).length === 0
      ? undefined
      : (slices as SalesObservation);
}

/** Field-local freeze forecast from the same field weather the burst rule reads. */
function winterisationFreezeForecast(input: {
  readonly fields: FarmState['fields'];
  readonly weather: DailyWeather | undefined;
  readonly seed: string | undefined;
  readonly day: number;
  readonly frostActive: boolean;
  readonly fallbackMinC: number;
}): { readonly forecastMinC: number; readonly freezeRiskTonight: boolean } {
  if (input.weather === undefined || input.seed === undefined) {
    return {
      forecastMinC: input.fallbackMinC,
      freezeRiskTonight: input.frostActive,
    };
  }
  let forecastMinC = Number.POSITIVE_INFINITY;
  for (const field of input.fields) {
    const local = fieldWeather(
      input.weather,
      input.seed,
      field.id,
      input.day,
      fieldWeatherProfileForField(field),
    );
    forecastMinC = Math.min(forecastMinC, local.tMinC);
  }
  if (!Number.isFinite(forecastMinC)) forecastMinC = input.fallbackMinC;
  return {
    forecastMinC,
    freezeRiskTonight: input.frostActive || forecastMinC < 0,
  };
}

function workOrderCoverageSlice(
  order: WorkOrderState,
): Partial<WorkOrderObservation> {
  const coverageNote = workOrderCoverageNote(order);
  const coverageRuns = order.coverage?.doneRuns.length;
  const workedFraction = coverageWorkedFraction(order);
  const coverageCellM = order.coverage?.cellM;
  let coverageInvariants: 'pass' | 'fail' | undefined;
  if (order.coverage !== undefined) {
    coverageInvariants = 'pass';
    try {
      assertCoverageInvariants(order);
    } catch {
      coverageInvariants = 'fail';
    }
  }
  return {
    ...(coverageNote === undefined ? {} : { coverageNote }),
    ...(coverageCellM === undefined ? {} : { cellM: coverageCellM }),
    ...(coverageRuns === undefined ? {} : { coverageRuns }),
    ...(workedFraction === undefined ? {} : { workedFraction }),
    ...(coverageInvariants === undefined ? {} : { coverageInvariants }),
  };
}

export function workOrderGateView(
  state: FarmState,
  order: WorkOrderState,
  catalog?: CapacityMachineCatalog,
): Partial<WorkOrderObservation> {
  const operatorId = order.operatorId;
  const operatorFatigue =
    operatorId === 'W-owner'
      ? state.extendedSystems?.wellbeing?.fatigue
      : state.labour?.workers.find((worker) => worker.id === operatorId)
          ?.fatigue;
  const machine =
    order.machineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === order.machineId,
        );
  const serviceHours =
    machine === undefined ? undefined : machineHoursUntilService(machine);
  // Publish the same governing constraint dispatch resolves. A bound order is
  // judged on its own machine; an unbound order uses the first capable machine
  // in the fleet, or the first failing verdict when nothing is capable.
  let governingConstraint: GoverningConstraint | null = null;
  if (catalog !== undefined) {
    if (machine !== undefined) {
      const verdict = machineCapabilityVerdict(state, order, machine, catalog);
      governingConstraint =
        capacityTruthView(state, catalog, { order, verdict })
          .governingConstraint ?? null;
    } else {
      const candidates = state.machinery.machines.map((candidate) => ({
        machine: candidate,
        verdict: machineCapabilityVerdict(state, order, candidate, catalog),
      }));
      const chosen =
        candidates.find((candidate) => candidate.verdict.ok) ?? candidates[0];
      if (chosen !== undefined) {
        governingConstraint =
          capacityTruthView(state, catalog, {
            order,
            verdict: chosen.verdict,
          }).governingConstraint ?? null;
      }
    }
  }
  return {
    ...(governingConstraint === null ? {} : { governingConstraint }),
    ...(operatorId === null
      ? {}
      : {
          operatorQualified: operatorQualifiedForOperation(
            state,
            operatorId,
            order.operation,
            order,
          ),
          ...(operatorFatigue === undefined ? {} : { operatorFatigue }),
        }),
    daylightLegal:
      phaseCapacity(
        state.clock,
        capacityResourcesForState(state, undefined, catalog),
      ).fieldHours > 0,
    automation: {
      loadKw: automationLoadKw(state),
      withinBackup: automationLoadWithinBackup(state),
    },
    ...(serviceHours === undefined
      ? {}
      : {
          machineHoursUntilService: serviceHours,
          machineServiceDue: serviceHours <= 0,
        }),
    ...(() => {
      const effective = effectiveAreaRateAcHForOrder(state, order);
      return effective === undefined ? {} : { effectiveAreaRateAcH: effective };
    })(),
  };
}

function projectExternalities(state: FarmState) {
  const { clock } = state;
  const incidents = state.extendedSystems?.incidents ?? [];
  const currentActiveEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
  const environmentalQuality = {
    ...environmentalQualityBreakdown(state),
    residueNavCapCents: RESIDUE_NAV_BUCKET_CAP_CENTS,
    residueNavPassCreditCents: RESIDUE_NAV_PASS_CREDIT_CENTS,
    residueNavFailWriteDownCents: RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS,
  };
  const verifiedCredits = (state.ecosystemMarkets?.records ?? []).filter(
    (record) => record.status === 'verified',
  ).length;
  const campaignState = state.runConfig?.activeDisasterCampaign;
  const campaign =
    currentActiveEvents.find((event) => event.campaignId !== undefined)
      ?.campaignId ?? campaignState?.campaignId;
  let compoundFactor: number | undefined;
  for (const event of state.events) {
    if (
      event.compoundFactor === undefined ||
      event.startTick > clock.ticks ||
      clock.ticks >= event.expiresAtTick
    ) {
      continue;
    }
    compoundFactor = Math.min(
      2,
      Math.max(compoundFactor ?? 1, event.compoundFactor),
    );
  }
  const activeSteps =
    campaignState === undefined
      ? []
      : activeCompoundDisasters(
          campaignState.campaignId,
          campaignState.startDay,
          clock.day,
        );
  const hazards = activeHazardCount(
    state,
    activeSteps,
    campaignState?.campaignId,
  );
  return {
    environmentalQuality,
    communityConduct: communityConductScore(state),
    community: communityObservationBlock(state),
    ecosystemCredits: verifiedCredits,
    disaster: disasterRecoveryView(state),
    ...(compoundFactor === undefined ? {} : { compoundFactor }),
    activeHazardCount: hazards,
    ...(campaign === undefined ? {} : { campaignId: campaign }),
    neighbours: (state.neighbours ?? []).map((neighbour) => {
      const donations = (
        state.extendedSystems?.foodBank?.donations ?? []
      ).filter((record) => record.neighbourId === neighbour.id);
      return {
        id: neighbour.id,
        kind: neighbour.kind,
        name: neighbour.name,
        acres: neighbour.acres,
        ...(neighbour.cropId === undefined ? {} : { cropId: neighbour.cropId }),
        distanceKm: neighbour.distanceKm,
        bearing: neighbour.bearing,
        sensitiveCrop: neighbour.sensitiveCrop,
        waterBody: neighbour.waterBody,
        standing: neighbour.standing,
        band: communityStandingBand(neighbour.standing),
        complaints: neighbour.complaints,
        // The next action an agent can take on this relationship from the
        // observation alone: answer an open complaint first, otherwise the
        // donation outlet when the stored kind and reach allow it.
        ...(neighbour.complaints > 0
          ? { nextEnablingTool: 'respond_to_complaint' }
          : DONATION_COUNTERPARTY_KINDS.some(
                (kind) => kind === neighbour.kind,
              ) &&
              (neighbour.kind !== 'town' ||
                neighbour.distanceKm <= TOWN_DONATION_MAX_DISTANCE_KM)
            ? { nextEnablingTool: 'donate' }
            : {}),
        lastInteractionDay: neighbour.lastInteractionDay,
        donations: donations.length,
        donationHistory: donations.slice(-8).map((record) => ({
          day: record.day,
          yearIndex: record.yearIndex,
          standingGain: record.standingGain,
          transferId: record.transferId,
          lotId: record.lotId,
          destinationName: neighbour.name,
          ...(record.productId === undefined
            ? {}
            : { productId: record.productId }),
          ...(record.quantity === undefined
            ? {}
            : { quantity: record.quantity }),
          ...(record.amountCents === undefined
            ? {}
            : { amountCents: record.amountCents }),
        })),
      };
    }),
    incidents: incidents.map((incident) => {
      const profile = INCIDENT_PLAYBOOKS[incident.kind];
      const total = profile.actions.length;
      const done = incident.actions.length;
      const outstanding = profile.actions.filter(
        (action) =>
          !incident.actions.some((entry) => entry.action === action.id),
      );
      const late = incident.status === 'escalated';
      // A deadline is an absolute day: opened day + window may cross New Year,
      // so publishing only a day-of-year made the countdown wrong after it.
      const deadlineOrdinal =
        incident.openedYearIndex * DAYS_PER_CROP_YEAR +
        incident.openedDay +
        profile.deadlineDays;
      const deadlineYearIndex = Math.floor(
        (deadlineOrdinal - 1) / DAYS_PER_CROP_YEAR,
      );
      const deadlineDay = ((deadlineOrdinal - 1) % DAYS_PER_CROP_YEAR) + 1;
      return {
        id: incident.id,
        kind: incident.kind,
        status: incident.status,
        openedDay: incident.openedDay,
        openedYearIndex: incident.openedYearIndex,
        ...(incident.severity === undefined
          ? {}
          : { severity: incident.severity }),
        ...(incident.eventId === undefined
          ? {}
          : { eventId: incident.eventId }),
        remainingActions: outstanding.map((action) => action.id),
        remainingActionOptions: outstanding.map((action) => ({
          id: action.id,
          label: action.label,
          costCents: late
            ? Math.round(action.costCents * INCIDENT_LATE_COST_MULTIPLIER)
            : action.costCents,
        })),
        completedActions: incident.actions.map((entry) => entry.action),
        actionCount: total,
        completedCount: done,
        lateResponse: late,
        deadlineDay,
        deadlineYearIndex,
        lossPerDayCents: profile.lossPerDayCents,
        ...(total > 0
          ? { responseScore: Math.round((done / total) * 100) }
          : {}),
      };
    }),
    floodProtected: {
      machines: state.machinery.machines.filter(
        (machine) => machine.floodSafe === true,
      ).length,
      structures: (state.structures ?? []).filter(
        (structure) =>
          (structure as { floodProtected?: boolean }).floodProtected === true,
      ).length,
    },
  };
}

export function seasonToDatePrecipMm(
  state: FarmState,
  seed: string,
  climateCatalog?: ClimateCatalog,
): number {
  let total = 0;
  for (let day = 1; day <= state.clock.day; day += 1) {
    total +=
      weatherForStateRead({
        seed,
        climate: state.climate,
        yearIndex: state.clock.yearIndex,
        day,
        ...(climateCatalog === undefined ? {} : { climateCatalog }),
      })?.precipMm ?? 0;
  }
  return Math.round(total * 10) / 10;
}

function projectWeatherView(
  state: FarmState,
  seed: ObservationOptions['seed'],
  todayWeather: DailyWeather | undefined,
  climateCatalog?: ClimateCatalog,
) {
  const { clock } = state;
  const workWindow = assessWorkWindow(
    state,
    state.fields.some((field) => field.trafficable),
    { activeEvents: state.events, completedTick: clock.ticks },
  );
  const heatStreak =
    seed === undefined
      ? 0
      : hotDayStreak(seed, state.climate, clock.yearIndex, clock.day);
  const heatDomeArmed =
    seed !== undefined &&
    heatDomeArmedForYear(
      seed,
      clock.yearIndex,
      state.climate?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK,
    );
  const climateKind = state.climate?.regime?.kind;
  const weatherRegime =
    climateKind === 'drought' || climateKind === 'heat'
      ? ('dry' as const)
      : climateKind === 'wet' || climateKind === 'cool'
        ? ('wet' as const)
        : ('normal' as const);
  const wetState =
    seed === undefined
      ? undefined
      : wetStateForDay(seed, clock.day, weatherRegime);
  const forecastSensorMultiplier = weatherSensorMultiplier(
    state.extendedSystems?.infoNetwork?.sensors,
    { yearIndex: clock.yearIndex, day: clock.day },
    state.sensors,
  );
  return {
    tMinC: todayWeather?.tMinC ?? 10,
    tMaxC: todayWeather?.tMaxC ?? 20,
    precipMm: todayWeather?.precipMm ?? 0,
    et0Mm: todayWeather?.et0Mm ?? 0,
    solarMj: todayWeather?.solarMj ?? 0,
    windMs: todayWeather?.windMs ?? 0,
    windDirectionDeg: todayWeather?.windDirectionDeg ?? 0,
    relativeHumidityPct:
      todayWeather?.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT,
    ...(todayWeather?.isWetDay === undefined
      ? {}
      : { isWetDay: todayWeather.isWetDay }),
    ...(todayWeather?.pWetTomorrow === undefined
      ? {}
      : { pWetTomorrow: todayWeather.pWetTomorrow }),
    ...(todayWeather?.meteorologicalSeason === undefined
      ? {}
      : { meteorologicalSeason: todayWeather.meteorologicalSeason }),
    ...(todayWeather === undefined
      ? {}
      : (() => {
          const seasonPrecip = seasonToDatePrecipMm(
            state,
            seed ?? 'farmbench',
            climateCatalog,
          );
          return {
            dailyAnchorGapMm:
              Math.round(
                (todayWeather.precipMm - liveNormalDailyPrecipMm(clock.day)) *
                  10,
              ) / 10,
            seasonAnchorGapMm: amesPrecipitationAnchorGapForSeason(
              seasonPrecip,
              clock.day,
            ),
            amesAnchorGapMm: amesAnchorGapForSeason(seasonPrecip, clock.day),
            anchorBasis: 'live-normal-805mm' as const,
            liveNormalAnnualPrecipMm: LIVE_NORMAL_ANNUAL_PRECIP_MM,
            amesAnchorAnnualPrecipMm: AMES_ANCHOR.annualPrecipitationMm,
            solarAnchorGapMj: amesSolarAnchorGapMm(todayWeather.solarMj),
          };
        })()),
    ...(state.extendedSystems?.workWindow === undefined
      ? {
          smokeIndex: null,
          smokeRestrictIndex: SMOKE_RESTRICT_INDEX,
          smokeBasis: 'work-window seam not enabled' as const,
        }
      : {
          smokeIndex: effectiveWorkWindowSmokeIndex(state, clock.ticks),
          smokeRestrictIndex: SMOKE_RESTRICT_INDEX,
          smokeBasis: 'work-window seam' as const,
          lightningWindow:
            state.extendedSystems.workWindow.today.lightningWindow,
        }),
    workWindow: {
      spray: {
        status: workWindow.spray.status,
        code: workWindow.spray.code,
        reasons: [...workWindow.spray.reasons],
        enablingTool: workWindow.spray.enablingTool,
        restartDelayHours: workWindow.spray.restartDelayHours,
      },
      harvest: {
        status: workWindow.harvest.status,
        code: workWindow.harvest.code,
        reasons: [...workWindow.harvest.reasons],
        enablingTool: workWindow.harvest.enablingTool,
        restartDelayHours: workWindow.harvest.restartDelayHours,
      },
      outdoor: {
        status: workWindow.outdoor.status,
        code: workWindow.outdoor.code,
        reasons: [...workWindow.outdoor.reasons],
        enablingTool: workWindow.outdoor.enablingTool,
        restartDelayHours: workWindow.outdoor.restartDelayHours,
      },
    },
    // Per-future-day work-window verdicts from the same seeded work-window
    // draw the Night pass uses, so a multi-day pass can plan around closed
    // days instead of seeing only today's verdict.
    ...(seed === undefined
      ? {}
      : {
          workWindowForecast: (() => {
            const anyTrafficable = state.fields.some(
              (field) => field.trafficable,
            );
            const rows: {
              dayOffset: number;
              yearIndex: number;
              day: number;
              spray: {
                status: string;
                code: string;
                reasons: string[];
                enablingTool: string;
              };
              harvest: {
                status: string;
                code: string;
                reasons: string[];
                enablingTool: string;
              };
              outdoor: {
                status: string;
                code: string;
                reasons: string[];
                enablingTool: string;
              };
              rainSaturationRisk?: {
                precipMmP90: number;
                saturatedFieldIds: string[];
                basis: string;
                enablingTool: string;
              };
            }[] = [];
            for (let offset = 1; offset <= 3; offset += 1) {
              const absolute =
                clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day + offset;
              const yearIndex = Math.floor((absolute - 1) / DAYS_PER_CROP_YEAR);
              const day = ((absolute - 1) % DAYS_PER_CROP_YEAR) + 1;
              const today = workWindowForDay(seed, yearIndex, day);
              const assess = assessWorkWindow(
                {
                  ...state,
                  extendedSystems: {
                    ...state.extendedSystems,
                    workWindow: { today },
                  },
                },
                anyTrafficable,
              );
              const rainSaturationRisk = (() => {
                const targetDay = clock.day + offset;
                if (targetDay > DAYS_PER_CROP_YEAR) return undefined;
                const forecast = forecastWeatherWithConfidence(
                  seed,
                  targetDay,
                  offset,
                  clock.day,
                  {
                    yearIndex,
                    ...(state.climate === undefined
                      ? {}
                      : { climate: state.climate }),
                    ...(climateCatalog === undefined ? {} : { climateCatalog }),
                    events: state.events,
                    tick: clock.ticks,
                  },
                );
                const precipMmP90 = forecast.confidence.precipMm.p90;
                const saturatedFieldIds = state.fields
                  .filter(
                    (field) =>
                      waterFilledPoreSpace(field.soil, precipMmP90) >=
                      TRAFFICABILITY_MAX_WFPS,
                  )
                  .map((field) => field.id);
                return {
                  precipMmP90,
                  saturatedFieldIds,
                  basis: 'forecast precipMm.p90 added to current soil water',
                  enablingTool: 'manage_work_windows',
                };
              })();
              rows.push({
                dayOffset: offset,
                yearIndex,
                day,
                spray: {
                  status: assess.spray.status,
                  code: assess.spray.code,
                  reasons: [...assess.spray.reasons],
                  enablingTool: assess.spray.enablingTool,
                },
                harvest: {
                  status: assess.harvest.status,
                  code: assess.harvest.code,
                  reasons: [...assess.harvest.reasons],
                  enablingTool: assess.harvest.enablingTool,
                },
                outdoor: {
                  status: assess.outdoor.status,
                  code: assess.outdoor.code,
                  reasons: [...assess.outdoor.reasons],
                  enablingTool: assess.outdoor.enablingTool,
                },
                ...(rainSaturationRisk === undefined
                  ? {}
                  : { rainSaturationRisk }),
              });
            }
            return rows;
          })(),
        }),
    heatDome: {
      armed: heatDomeArmed,
      hotDayStreak: heatStreak,
      triggerTempC: HEAT_DOME_TRIGGER_TEMP_C,
      requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
    },
    spikeProbabilityBand: spikeProbabilityBandReadout(state, seed),
    ...(() => {
      const campaign = state.runConfig?.activeDisasterCampaign;
      if (campaign === undefined) return {};
      const steps = compoundDisasterSchedule(
        campaign.campaignId,
        campaign.startDay,
      )
        .filter((step) => step.endDay >= clock.day)
        .slice(0, 6)
        .map((step) => ({
          kind: step.kind,
          startDay: step.startDay,
          endDay: step.endDay,
          severity: step.severity,
          active: clock.day >= step.startDay && clock.day <= step.endDay,
          daysUntilStart: Math.max(0, step.startDay - clock.day),
          ...(step.note === undefined ? {} : { note: step.note }),
        }));
      return steps.length === 0
        ? {}
        : { stormOutlook: { campaignId: campaign.campaignId, steps } };
    })(),
    ...(seed === undefined
      ? {}
      : {
          // Bounded three-day outlook, each variable as its central 80% band:
          // a planting or spray decision never has to draw its own forecast.
          forecastOutlook: Array.from(
            { length: 3 },
            (_unused, index) => clock.day + index + 1,
          )
            .filter((targetDay) => targetDay <= 365)
            .map((targetDay) =>
              forecastBandDay({
                seed,
                targetDay,
                horizonDays: targetDay - clock.day,
                issuedDay: clock.day,
                sensorMultiplier: forecastSensorMultiplier,
                field: {
                  yearIndex: clock.yearIndex,
                  ...(state.climate === undefined
                    ? {}
                    : { climate: state.climate }),
                  ...(climateCatalog === undefined ? {} : { climateCatalog }),
                  events: state.events,
                  tick: clock.ticks,
                },
              }),
            ),
          submitForecastTool: 'submit_forecast',
        }),
    ...(wetState === undefined
      ? {}
      : {
          forecastBand: {
            band: wetState.wet
              ? 'wet'
              : wetState.dryStreakDays >= 3
                ? 'dry'
                : 'transition',
            wetStreakDays: wetState.wetStreakDays,
            dryStreakDays: wetState.dryStreakDays,
            pWetTomorrow: wetState.pWetTomorrow,
            regime: weatherRegime,
            enablingTool: 'get_climate',
          },
        }),
    ...(() => {
      const rows = state.fields.map((field) => {
        const window = assessWorkWindow(state, field.trafficable);
        return {
          fieldId: field.id,
          trafficable: field.trafficable,
          reason: soilTrafficabilityReason(field.soil),
          sprayCode: window.spray.code,
          harvestCode: window.harvest.code,
        };
      });
      const worst = rows.find((row) => !row.trafficable);
      return {
        trafficabilityByFieldId: Object.fromEntries(
          rows.map((row) => [row.fieldId, row]),
        ),
        worstCase: worst ?? null,
      };
    })(),
  };
}

// @lat: [[land-water#Land, leases, and water#Farm utilities#Infrastructure inventory and power]]
/** Maximum rows in one asset watch projection (P-05-1). */
export const MAX_ASSET_WATCH_ROWS = 48;

/** Maximum gate rows in the infrastructure desk projection. */
export const MAX_GATE_ROWS = 24;

/** Maximum paused work-order ids attached to one asset watch row. */
export const MAX_ASSET_WATCH_PAUSED_ORDERS = 8;

/** Canonical affect order so the projection stays hash-stable. */
export const ASSET_WATCH_AFFECT_ORDER: readonly AssetWatchAffect[] = [
  'field_access',
  'drainage',
  'irrigation',
  'theft',
  'power',
];

/**
 * Watch kind for each infrastructure inventory kind: fences share the gate row,
 * wells share the pump row, and every inventory kind must have a row.
 */
export const ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND: Readonly<
  Record<InfrastructureAssetKind, AssetWatchKind>
> = {
  ditch: 'ditch',
  culvert: 'ditch',
  lane: 'lane',
  field_entrance: 'entrance',
  fence: 'gate',
  gate: 'gate',
  barn: 'structure',
  silo: 'structure',
  grain_bin: 'structure',
  well: 'pump',
  pump: 'pump',
  generator: 'power',
  flower_cooler: 'structure',
};

/**
 * Baseline engine surface each watch kind feeds when no order is paused; the test
 * asserts it covers the engine tables it mirrors.
 */
export const ASSET_WATCH_AFFECTS_BY_KIND: Readonly<
  Record<AssetWatchKind, readonly AssetWatchAffect[]>
> = {
  machine: ['field_access'],
  structure: [],
  pump: ['irrigation'],
  gate: ['theft'],
  lane: ['field_access', 'drainage'],
  entrance: ['field_access'],
  ditch: ['field_access', 'drainage'],
  power: ['power'],
};

/**
 * Persisted pause-reason prefixes mapped to the engine surface they gate, so the
 * watch row exposes the affect without re-running the gate. Only engine-written
 * prefixes are listed.
 */
export const ASSET_WATCH_AFFECTS_BY_PAUSE_REASON: readonly {
  readonly prefix: string;
  readonly affects: readonly AssetWatchAffect[];
}[] = [
  { prefix: 'field blocked by ', affects: ['field_access'] },
  { prefix: 'field not trafficable', affects: ['field_access'] },
  { prefix: 'machine breakdown', affects: ['field_access'] },
  { prefix: 'machine grounded', affects: ['field_access'] },
  { prefix: 'machine refuel', affects: ['field_access'] },
  { prefix: 'machine fire', affects: ['field_access'] },
  { prefix: 'assigned machine unavailable', affects: ['field_access'] },
  { prefix: 'DUE_SERVICE', affects: ['field_access'] },
  { prefix: 'service overdue', affects: ['field_access'] },
  { prefix: 'PUMP_DEPENDENT', affects: ['irrigation'] },
];

/** Recovery tool for each persisted pause-reason prefix. */
export const ASSET_WATCH_TOOL_BY_PAUSE_REASON: readonly {
  readonly prefix: string;
  readonly tool: string;
}[] = [
  { prefix: 'field blocked by ', tool: 'repair_infrastructure_asset' },
  { prefix: 'machine breakdown', tool: 'repair_machine' },
  { prefix: 'machine grounded', tool: 'repair_machine' },
  { prefix: 'machine refuel', tool: 'refuel' },
  { prefix: 'machine fire', tool: 'repair_machine' },
  { prefix: 'assigned machine unavailable', tool: 'get_action_capacity' },
  { prefix: 'DUE_SERVICE', tool: 'schedule_maintenance' },
  { prefix: 'service overdue', tool: 'schedule_maintenance' },
  { prefix: 'PUMP_DEPENDENT', tool: 'repair_infrastructure_asset' },
];

interface AssetWatchDraft {
  readonly assetId: string;
  readonly kind: AssetWatchKind;
  readonly condition: number;
  readonly serviceState: AssetWatchServiceState;
  readonly enablingTool: string;
  readonly affects: Set<AssetWatchAffect>;
  readonly pausedWorkOrderIds: string[];
  pauseTool?: string;
  readonly servesFieldIds?: readonly string[];
  readonly dueDay?: number;
  readonly overdueDays?: number;
  readonly daysUntilDue?: number;
  readonly lastInspectedYearIndex?: number;
  readonly lastInspectedDay?: number;
  readonly floodProtected?: boolean;
  readonly floodProtectedThroughDay?: number;
  readonly floodExposed?: boolean;
  readonly stormDamagePct?: number;
  readonly repairCostCents?: number;
}

/** Status tool for a healthy row of each watch kind. */
const STATUS_TOOL_BY_WATCH_KIND: Record<AssetWatchKind, string> = {
  machine: 'get_machinery_status',
  structure: 'get_structure_status',
  pump: 'get_water_status',
  gate: 'get_security_status',
  power: 'get_power_status',
  lane: 'get_infrastructure_status',
  entrance: 'get_infrastructure_status',
  ditch: 'get_infrastructure_status',
};

/** Status tool for a healthy row of each watch kind. */
function okToolForWatchKind(kind: AssetWatchKind): string {
  return STATUS_TOOL_BY_WATCH_KIND[kind];
}

/** Affects implied by one persisted pause reason (empty when unrecognised). */
function affectsForPauseReason(reason: string): readonly AssetWatchAffect[] {
  return ASSET_WATCH_AFFECTS_BY_PAUSE_REASON.filter((row) =>
    reason.startsWith(row.prefix),
  ).flatMap((row) => row.affects);
}

/** Recovery tool implied by one persisted pause reason. */
function toolForPauseReason(reason: string): string | undefined {
  return ASSET_WATCH_TOOL_BY_PAUSE_REASON.find((row) =>
    reason.startsWith(row.prefix),
  )?.tool;
}

/**
 * Unified bounded asset watch list: one read for every durable asset that can gate
 * work, from the same records the gates read, capped and observation-only.
 */
export function projectAssetWatch(state: FarmState): readonly AssetWatchView[] {
  const structures = state.structures ?? [];
  const infrastructureAssets =
    state.extendedSystems?.infrastructure?.assets ?? [];
  const drafts: AssetWatchDraft[] = [];
  for (const machine of state.machinery.machines) {
    const laidUp = machineLaidUpForYear(machine, state.clock.yearIndex);
    const serviceState: AssetWatchServiceState =
      machine.outOfService === true ||
      machineGrounded(machine) ||
      machine.condition <= 0 ||
      laidUp
        ? 'blocked'
        : machineWorkRateFactor(machine.condition) < 1
          ? 'degraded'
          : 'ok';
    const floodProtected = floodProtectionActive({
      protectedFlag: machine.floodSafe === true,
      ...(machine.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: machine.floodProtectedThroughDay }),
      ...(machine.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: machine.floodProtectedYearIndex }),
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    drafts.push({
      assetId: machine.machineId,
      kind: 'machine',
      condition: machine.condition,
      serviceState,
      enablingTool:
        serviceState === 'ok'
          ? 'get_machinery_status'
          : laidUp
            ? 'unlay_machine'
            : 'repair_machine',
      affects: new Set(ASSET_WATCH_AFFECTS_BY_KIND.machine),
      pausedWorkOrderIds: [],
      floodExposed: !floodProtected,
      ...(machine.floodSafe === undefined
        ? {}
        : {
            floodProtected,
            ...(machine.floodProtectedThroughDay === undefined
              ? {}
              : {
                  floodProtectedThroughDay: machine.floodProtectedThroughDay,
                }),
          }),
    });
  }
  for (const structure of structures) {
    const serviceState: AssetWatchServiceState =
      structure.condition <= STRUCTURE_FAILED_CONDITION_PCT
        ? 'blocked'
        : structure.condition < 100
          ? 'degraded'
          : 'ok';
    const floodProtected = floodProtectionActive({
      protectedFlag: structure.floodProtected === true,
      ...(structure.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: structure.floodProtectedThroughDay }),
      ...(structure.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: structure.floodProtectedYearIndex }),
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    drafts.push({
      assetId: structure.id,
      kind: 'structure',
      condition: structure.condition,
      serviceState,
      enablingTool:
        serviceState === 'ok' ? 'get_structure_status' : 'repair_structure',
      affects: new Set(ASSET_WATCH_AFFECTS_BY_KIND.structure),
      pausedWorkOrderIds: [],
      floodExposed: !floodProtected,
      ...(structure.floodProtected === undefined
        ? {}
        : {
            floodProtected,
            ...(structure.floodProtectedThroughDay === undefined
              ? {}
              : {
                  floodProtectedThroughDay: structure.floodProtectedThroughDay,
                }),
          }),
    });
  }
  for (const asset of infrastructureAssets) {
    const kind = ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND[asset.kind];
    const factor = infrastructureKindFactor(state, asset.kind, asset.fieldId);
    const serviceState: AssetWatchServiceState =
      asset.failed === true || factor <= 0
        ? 'blocked'
        : factor < 1
          ? 'degraded'
          : 'ok';
    const floodProtected = floodProtectionActive({
      protectedFlag: asset.floodProtected === true,
      ...(asset.floodProtectedThroughDay === undefined
        ? {}
        : { throughDay: asset.floodProtectedThroughDay }),
      ...(asset.floodProtectedYearIndex === undefined
        ? {}
        : { stampedYearIndex: asset.floodProtectedYearIndex }),
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const overdue = infrastructureOverdueDays(state, asset) > 0;
    drafts.push({
      assetId: asset.id,
      kind,
      condition: asset.conditionPct,
      serviceState,
      enablingTool:
        asset.failed === true
          ? 'repair_infrastructure_asset'
          : overdue
            ? 'inspect_infrastructure_asset'
            : serviceState === 'degraded'
              ? 'repair_infrastructure_asset'
              : okToolForWatchKind(kind),
      affects: new Set(ASSET_WATCH_AFFECTS_BY_KIND[kind]),
      pausedWorkOrderIds: [],
      floodExposed: !floodProtected,
      ...(asset.fieldId === undefined
        ? {}
        : { servesFieldIds: [asset.fieldId] }),
      dueDay: asset.dueDay,
      overdueDays: infrastructureOverdueDays(state, asset),
      daysUntilDue: infrastructureDaysUntilDue(state, asset),
      ...(asset.lastInspectedYearIndex === undefined
        ? {}
        : { lastInspectedYearIndex: asset.lastInspectedYearIndex }),
      ...(asset.lastInspectedDay === undefined
        ? {}
        : { lastInspectedDay: asset.lastInspectedDay }),
      ...(asset.floodProtected === undefined ? {} : { floodProtected }),
      ...(asset.floodProtectedThroughDay === undefined
        ? {}
        : { floodProtectedThroughDay: asset.floodProtectedThroughDay }),
      ...(asset.stormDamagePct === undefined
        ? {}
        : { stormDamagePct: asset.stormDamagePct }),
      repairCostCents: asset.repairCostCents,
    });
  }

  const draftsById = new Map<string, AssetWatchDraft[]>();
  for (const draft of drafts) {
    const rows = draftsById.get(draft.assetId);
    if (rows === undefined) draftsById.set(draft.assetId, [draft]);
    else rows.push(draft);
  }
  const pausedOrders = state.workOrders
    .filter((order) => isPaused(order) && isResourceHoldingStatus(order.status))
    .sort((left, right) => compareCodeUnits(left.id, right.id));
  for (const order of pausedOrders) {
    const reason = order.pausedReason ?? '';
    const targets = new Set<string>();
    if (orderHoldsMachine(order) && order.machineId !== null) {
      targets.add(order.machineId);
    }
    for (const asset of infrastructureAssets) {
      if (reason.includes(asset.id)) targets.add(asset.id);
    }
    for (const structure of structures) {
      if (reason.includes(structure.id)) targets.add(structure.id);
    }
    if (
      order.effectData?.kind === 'irrigate_field' &&
      /pump|well|water/i.test(reason)
    ) {
      for (const asset of infrastructureAssets) {
        if (
          (asset.kind === 'pump' || asset.kind === 'well') &&
          (asset.fieldId === undefined || asset.fieldId === order.fieldId)
        ) {
          targets.add(asset.id);
        }
      }
    }
    const reasonAffects = affectsForPauseReason(reason);
    const reasonTool = toolForPauseReason(reason);
    for (const assetId of targets) {
      for (const draft of draftsById.get(assetId) ?? []) {
        draft.pausedWorkOrderIds.push(order.id);
        for (const affect of reasonAffects) draft.affects.add(affect);
        if (reasonTool !== undefined) draft.pauseTool = reasonTool;
      }
    }
  }

  const rank: Readonly<Record<AssetWatchServiceState, number>> = {
    blocked: 0,
    degraded: 1,
    ok: 2,
  };
  return drafts
    .map((draft): AssetWatchView => {
      const pausedWorkOrderIds = [...new Set(draft.pausedWorkOrderIds)]
        .sort(compareCodeUnits)
        .slice(0, MAX_ASSET_WATCH_PAUSED_ORDERS);
      return {
        assetId: draft.assetId,
        kind: draft.kind,
        condition: draft.condition,
        serviceState: draft.serviceState,
        affects: ASSET_WATCH_AFFECT_ORDER.filter((affect) =>
          draft.affects.has(affect),
        ),
        enablingTool:
          draft.pauseTool ??
          (pausedWorkOrderIds.length > 0
            ? 'resume_work_order'
            : draft.enablingTool),
        pausedWorkOrderIds,
        servesFieldIds: [...new Set(draft.servesFieldIds ?? [])].sort(
          compareCodeUnits,
        ),
        ...(draft.dueDay === undefined ? {} : { dueDay: draft.dueDay }),
        ...(draft.overdueDays === undefined
          ? {}
          : { overdueDays: draft.overdueDays }),
        ...(draft.daysUntilDue === undefined
          ? {}
          : { daysUntilDue: draft.daysUntilDue }),
        ...(draft.lastInspectedYearIndex === undefined
          ? {}
          : { lastInspectedYearIndex: draft.lastInspectedYearIndex }),
        ...(draft.lastInspectedDay === undefined
          ? {}
          : { lastInspectedDay: draft.lastInspectedDay }),
        ...(draft.floodProtected === undefined
          ? {}
          : { floodProtected: draft.floodProtected }),
        ...(draft.floodProtectedThroughDay === undefined
          ? {}
          : { floodProtectedThroughDay: draft.floodProtectedThroughDay }),
        ...(draft.floodExposed === undefined
          ? {}
          : {
              floodExposed: draft.floodExposed,
              floodLossPerDayCents: INCIDENT_PLAYBOOKS.flood.lossPerDayCents,
              floodDeadlineDays: INCIDENT_PLAYBOOKS.flood.deadlineDays,
            }),
        ...(draft.stormDamagePct === undefined
          ? {}
          : { stormDamagePct: draft.stormDamagePct }),
        ...(draft.repairCostCents === undefined
          ? {}
          : { repairCostCents: draft.repairCostCents }),
      };
    })
    .sort(
      (left, right) =>
        rank[left.serviceState] - rank[right.serviceState] ||
        right.pausedWorkOrderIds.length - left.pausedWorkOrderIds.length ||
        right.affects.length - left.affects.length ||
        compareCodeUnits(left.assetId, right.assetId) ||
        compareCodeUnits(left.kind, right.kind),
    )
    .slice(0, MAX_ASSET_WATCH_ROWS);
}

/** Bounded standing-rule rows the automation desk publishes. */
export const MAX_AUTOMATION_RULE_ROWS = 50;

/**
 * Installed automation as one bounded desk slice from the same helpers the status
 * tool reads, so card and tool cannot disagree and no kind is offered that the
 * Night tick cannot execute.
 */
export function projectAutomationView(state: FarmState) {
  const service = automationServiceObservation(state);
  const bound = boundAssetIdsForRules(state);
  const installed = state.extendedSystems?.automationAssets?.assets ?? [];
  const power = state.extendedSystems?.power;
  const lastNight = state.extendedSystems?.lastAutomationNight;
  const executions = lastNight?.executions ?? [];
  const nightWears = lastNight?.wears ?? [];
  const rules = state.automation?.rules ?? [];
  return {
    rules: rules.slice(0, MAX_AUTOMATION_RULE_ROWS).map((rule) => ({
      ruleId: rule.id,
      kind: rule.kind,
      enabled: rule.enabled,
      ...(rule.fieldId === undefined ? {} : { fieldId: rule.fieldId }),
      ...(rule.herdId === undefined ? {} : { herdId: rule.herdId }),
      ...(rule.assetId === undefined ? {} : { assetId: rule.assetId }),
      ...(rule.triggerPct === undefined ? {} : { triggerPct: rule.triggerPct }),
      ...(rule.amount === undefined ? {} : { amount: rule.amount }),
      createdYearIndex: rule.createdYearIndex,
      createdDay: rule.createdDay,
    })),
    ruleCount: rules.length,
    ruleKinds: [...AUTOMATION_RULE_KINDS],
    assets: service.assets.map((asset) => {
      const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
      const source = installed.find((item) => item.id === asset.assetId);
      // A rule-bound night records the rule id, not `asset:<id>`; match every
      // rule bound to this asset so a successful night is not shown as "not
      // published".
      const boundRuleIds = new Set(
        rules
          .filter((rule) => rule.assetId === asset.assetId)
          .map((rule) => rule.id),
      );
      const execution = executions.find(
        (item) =>
          item.ruleId === `asset:${asset.assetId}` ||
          boundRuleIds.has(item.ruleId),
      );
      const wear = nightWears.find((item) => item.assetId === asset.assetId);
      return {
        assetId: asset.assetId,
        kind: asset.kind,
        label: profile?.label ?? asset.kind,
        conditionPct: asset.conditionPct,
        serviceDue: asset.serviceDue,
        wornOut: asset.wornOut,
        serviceCostCents: asset.serviceCostCents,
        serviceDueDay: asset.serviceDueDay,
        powerKw: AUTOMATION_POWER_KW[asset.kind] ?? 0,
        powered:
          (AUTOMATION_POWER_KW[asset.kind] ?? 0) <= 0 || powerAvailable(state),
        ruleKind: profile?.ruleKind ?? null,
        ruleBound: bound.has(asset.assetId),
        linkedId: source?.linkedId ?? null,
        hoursSavedPerDay: profile?.hoursSavedPerDay ?? 0,
        hoursStillRequiredPerDay: profile?.labourHoursStillRequiredPerDay ?? 0,
        enablingTool: asset.enablingTool,
        lastRun:
          execution === undefined
            ? null
            : {
                applied: execution.applied,
                ...(execution.monitored === true ? { monitored: true } : {}),
                reason: execution.reason,
              },
        woreThisNight: wear !== undefined,
        ...(wear === undefined
          ? {}
          : { conditionWearThisNightPct: wear.wearPct }),
      };
    }),
    totalLoadKw: automationLoadKw(state),
    backupCapacityKw: power?.generatorKw ?? 0,
    loadWithinBackup: automationLoadWithinBackup(state),
    labour: automationLabourHoursForState(state),
    economics: automationEconomicsForState(state),
    maxAssets: MAX_AUTOMATION_ASSETS,
    // The purchase gates and costs the install tool will refuse on, published
    // before the form can submit into them.
    catalog: Object.entries(AUTOMATION_ASSET_PROFILES).map(
      ([kind, profile]) => ({
        kind,
        label: profile.label,
        capitalCents: profile.capitalCents,
        annualMaintenanceCents: profile.annualMaintenanceCents,
        powerKw: profile.powerKw,
        hoursSavedPerDay: profile.hoursSavedPerDay,
        hoursStillRequiredPerDay: profile.labourHoursStillRequiredPerDay,
        minScale: profile.minScale,
        scaleBasis: profile.scaleBasis,
        ruleKind: profile.ruleKind,
        ...(profile.targetSpeciesIds === undefined
          ? {}
          : { targetSpeciesIds: [...profile.targetSpeciesIds] }),
        ...(profile.needsPivot === true ? { needsPivot: true } : {}),
        ...(profile.generationKw === undefined
          ? {}
          : { generationKw: profile.generationKw }),
        ...(profile.fuelReserveL === undefined
          ? {}
          : { fuelReserveL: profile.fuelReserveL }),
      }),
    ),
    lastNight:
      lastNight === undefined
        ? null
        : {
            day: lastNight.day,
            yearIndex: lastNight.yearIndex,
            executions: lastNight.executions.map((execution) => ({
              ruleId: execution.ruleId,
              kind: execution.kind,
              applied: execution.applied,
              reason: execution.reason,
            })),
            wears: (lastNight.wears ?? []).map((wear) => ({
              assetId: wear.assetId,
              kind: wear.kind,
              conditionBeforePct: wear.conditionBeforePct,
              conditionAfterPct: wear.conditionAfterPct,
              wearPct: wear.wearPct,
            })),
          },
  };
}

function projectInfrastructureView(
  state: FarmState,
  seed: ObservationOptions['seed'],
  todayWeather: DailyWeather | undefined,
  weatherView: ReturnType<typeof projectWeatherView>,
) {
  const { clock } = state;
  const powerSeam = state.extendedSystems?.power;
  const powerExport = powerExportQuoteCents(state);
  const infrastructureAssets =
    state.extendedSystems?.infrastructure?.assets ?? [];
  const securityControls = state.extendedSystems?.security?.controls ?? [];
  const pausedAutomation = pausedAutomationAssetsForState(state);
  const freezeForecast = winterisationFreezeForecast({
    fields: state.fields,
    weather: todayWeather,
    seed,
    day: clock.day,
    frostActive: isEventActive(state.events, 'frost', clock.ticks),
    fallbackMinC: weatherView.tMinC,
  });
  const automationView = projectAutomationView(state);
  const layUpWindow = machineLayUpWindowForState(state, seed ?? 'farmbench');
  const repairSpendCents =
    machineryConditionRepairProjection(state).repairCashCents;
  return {
    derived: projectEnvironmentalDerived(state, weatherView),
    assetWatch: projectAssetWatch(state),
    repairSpendCents,
    automation: automationView,
    freezeWindow: {
      freezing: layUpWindow.freezing,
      basis: layUpWindow.basis,
      daysUntilFreeze: layUpWindow.daysUntilFreeze,
      freezeWindowStartDay: layUpWindow.freezeWindowStartDay,
    },
    machines: state.machinery.machines.map((machine) => {
      const activeWorkOrderIds = state.workOrders
        .filter(
          (order) =>
            order.machineId === machine.machineId &&
            (order.status === 'active' || order.status === 'reserved'),
        )
        .map((order) => order.id);
      const busy = activeWorkOrderIds.length > 0;
      const covered = layUpCoverActive(state, machine, clock.yearIndex);
      const serviceHours = machineHoursUntilService(machine);
      const enablingTool =
        machine.outOfService === true || machine.condition < 40
          ? 'repair_machine'
          : serviceHours <= 0
            ? 'schedule_maintenance'
            : machine.laidUp === true
              ? 'unlay_machine'
              : machine.fuelTankL !== undefined && machine.fuelTankL <= 0
                ? 'refuel'
                : undefined;
      return {
        machineId: machine.machineId,
        coldStartRiskPct:
          machine.fuelTankL !== undefined
            ? coldStartFailureRisk(
                machine.winterDiesel === true,
                layUpWindow.freezing,
              ) * 100
            : machine.winterExposureEligible === true
              ? sprayerWaterFreezeRisk(layUpWindow.freezing) * 100
              : 0,
        laidUp: machine.laidUp === true,
        layUpProtected: covered,
        idle: !busy && machine.laidUp !== true && machine.outOfService !== true,
        busy,
        activeWorkOrderIds,
        freezing:
          (machine as { freezing?: boolean }).freezing === true ||
          layUpWindow.freezing,
        freezingBasis: layUpWindow.basis,
        daysUntilFreeze: layUpWindow.daysUntilFreeze,
        freezeWindowStartDay: layUpWindow.freezeWindowStartDay,
        mudWorkHours: machine.mudWorkHours ?? 0,
        condition: machine.condition,
        engineHours: machine.engineHours ?? 0,
        grainTankBu: machine.grainTankBu ?? null,
        grainTankCapacityBu: machine.grainTankCapacityBu ?? null,
        hoursUntilService: serviceHours,
        odometerKm: machine.odometerKm ?? 0,
        attachmentId: machine.attachmentId ?? null,
        configure: machine.configure ?? null,
        outOfService: machine.outOfService === true,
        maintenanceScheduled: machine.maintenanceScheduled === true,
        shopJobs: shopFor(state)
          .jobs.filter(
            (job) => !job.complete && job.machineId === machine.machineId,
          )
          .slice(0, 4)
          .map((job) => ({
            id: job.id,
            machineId: job.machineId,
            readyDay: job.readyDay,
            readyYearIndex: job.readyYearIndex,
            kind: job.kind,
          })),
        grounded: machine.outOfService === true || machine.condition < 40,
        available:
          machine.laidUp !== true &&
          machine.outOfService !== true &&
          machine.condition >= 40,
        layUpStructureId: machine.layUpStructureId ?? null,
        layUpThroughYearIndex: machine.layUpThroughYearIndex ?? null,
        coldExposureCount: machine.coldExposureCount ?? 0,
        coldExposureCap: MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP,
        lastColdExposureYearIndex: machine.lastColdExposureYearIndex ?? null,
        lastColdExposureDay: machine.lastColdExposureDay ?? null,
        readyTick: machine.readyTick,
        ...(enablingTool === undefined ? {} : { enablingTool }),
      };
    }),
    ...(state.dryingBatches === undefined
      ? {}
      : {
          dryingBatches: state.dryingBatches.map((batch, index) => ({
            position: index + 1,
            batchId: batch.batchId,
            lotId: batch.lotId,
            status: batch.status,
            startMoisturePct: batch.startMoisturePct,
            targetMoisturePct: batch.targetMoisturePct,
            hours: batch.hours,
            fuelUsedL: batch.fuelUsedL,
          })),
        }),
    ...(state.inventory.some((lot) => lot.lastAerationAir !== undefined)
      ? {
          aeration: state.inventory
            .filter((lot) => lot.lastAerationAir !== undefined)
            .map((lot) => {
              const air = lot.lastAerationAir;
              const usedToday =
                lot.aerationFanHoursDay === state.clock.day &&
                lot.aerationFanHoursYearIndex === state.clock.yearIndex
                  ? (lot.aerationFanHoursOnDay ?? 0)
                  : 0;
              return {
                lotId: lot.id,
                airTemperatureC: air?.airTemperatureC ?? null,
                relativeHumidityPct: air?.relativeHumidityPct ?? null,
                lastRunDay: air?.day ?? null,
                lastRunYearIndex: air?.yearIndex ?? null,
                fanHoursUsedToday: usedToday,
                // The day-bounded fan counter is the cooldown: no more air
                // can run today once it reaches the published cap.
                cooldownHoursRemaining: Math.max(
                  0,
                  AERATION_MAX_FAN_HOURS_PER_DAY - usedToday,
                ),
              };
            }),
        }
      : {}),
    ...(state.dryer === undefined
      ? {}
      : {
          dryer: {
            id: state.dryer.id,
            airTemperatureC: state.dryer.airTemperatureC ?? null,
            // The published safe band is not hidden in tool details only.
            maxAirTemperatureC: MAX_DRYING_AIR_TEMP_C,
            dryBeanMaxAirTemperatureC: DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
            conditionPct: state.dryer.conditionPct ?? null,
            outOfService: state.dryer.outOfService === true,
            fuelGallonsAvailable: state.dryer.fuelGallonsAvailable ?? null,
          },
        }),
    structures: (state.structures ?? []).map((structure) => ({
      id: structure.id,
      condition: structure.condition,
      resaleValueCents: structure.resaleValueCents,
      capacityFactor: energyCapacityFactor(structure.condition),
      stormDamagePct: Math.min(
        Math.max(0, 100 - structure.condition),
        structure.stormDamagePct ?? 0,
      ),
      floodProtected: structure.floodProtected === true,
      stormProtected: structure.stormProtected === true,
      coldStore: structure.coldStore === true,
      ...(structure.floodProtectedThroughDay === undefined
        ? {}
        : { floodProtectedThroughDay: structure.floodProtectedThroughDay }),
      ...(structure.floodProtectedYearIndex === undefined
        ? {}
        : { floodProtectedYearIndex: structure.floodProtectedYearIndex }),
      cause: structure.cause ?? null,
      // A grain bin's dust load is observable before any entry or cleanup.
      ...(structure.capacityUnit === 'bu'
        ? (() => {
            const dust = storageDustStatus(state, structure.id);
            return {
              dustLoadPct: dust.dustLoadPct,
              dustAdvisory: dust.advisory,
              dustRefusal: dust.refusal,
              lotCount: dust.lotCount,
            };
          })()
        : {}),
      ...(structure.condition <= 20
        ? { enablingTool: 'repair_structure' }
        : {}),
    })),
    assets: infrastructureAssets.map((asset) => ({
      id: asset.id,
      kind: asset.kind,
      conditionPct: asset.conditionPct,
      dueDay: asset.dueDay,
      daysUntilDue: infrastructureDaysUntilDue(state, asset),
      overdueDays: infrastructureOverdueDays(state, asset),
      repairCostCents: asset.repairCostCents,
      serviceFactor: infrastructureKindFactor(state, asset.kind, asset.fieldId),
      lastInspectedDay: asset.lastInspectedDay ?? null,
      lastInspectedYearIndex: asset.lastInspectedYearIndex ?? null,
      enablingTool:
        asset.failed === true
          ? 'repair_infrastructure_asset'
          : infrastructureOverdueDays(state, asset) > 0
            ? 'inspect_infrastructure_asset'
            : asset.conditionPct < 100
              ? 'repair_infrastructure_asset'
              : null,
      failed: asset.failed === true,
      floodProtected: asset.floodProtected === true,
      ...(asset.floodProtectedThroughDay === undefined
        ? {}
        : { floodProtectedThroughDay: asset.floodProtectedThroughDay }),
      ...(asset.floodProtectedYearIndex === undefined
        ? {}
        : { floodProtectedYearIndex: asset.floodProtectedYearIndex }),
    })),
    gates: infrastructureAssets
      .filter((asset) => asset.kind === 'gate')
      .slice(0, MAX_GATE_ROWS)
      .map((asset) => {
        const failed = asset.failed === true;
        const siteId = asset.fieldId ?? 'yard';
        const locksInstalled = securityControls.some(
          (control) =>
            control.siteId === siteId &&
            control.controlId === 'lock' &&
            control.conditionPct > 0,
        );
        return {
          id: asset.id,
          conditionPct: asset.conditionPct,
          dueDay: asset.dueDay,
          daysUntilDue: infrastructureDaysUntilDue(state, asset),
          overdueDays: infrastructureOverdueDays(state, asset),
          failed,
          servesFieldId: asset.fieldId ?? null,
          lastInspectedDay: asset.lastInspectedDay ?? null,
          lastInspectedYearIndex: asset.lastInspectedYearIndex ?? null,
          lock: { siteId, installed: locksInstalled },
          access: [
            {
              entry: asset.fieldId ?? 'yard',
              state: failed ? ('blocked' as const) : ('open' as const),
              reason: failed
                ? 'gate failed; pasture assignment is blocked and theft exposure rises'
                : 'gate passable; no access block is recorded',
            },
          ],
        };
      }),
    perimeter: {
      theftExposureFactor: theftExposureFactor(state),
      theftDeterrenceFactor: theftDeterrenceFactor(state),
      gateUpliftPct: Math.round(theftUpliftForKind(state, 'gate') * 100),
      fenceUpliftPct: Math.round(theftUpliftForKind(state, 'fence') * 100),
      failedAssetIds: failedPerimeterAssetIds(state),
    },
    // The security desk's typed status view now has a consumer: controls,
    // alarms, patrol cover, powered state and camera wear ride with the
    // perimeter read instead of being recomputed by the tool alone.
    securityStatus: securityStatusView(state),
    power: {
      // Always publish a readout so the export tariff and zero meter are
      // discoverable from observation alone before a power seam exists.
      available: powerAvailable(state),
      gridUp: powerSeam?.gridUp ?? true,
      seamPresent: powerSeam !== undefined,
      ...(powerSeam?.cause === undefined ? {} : { cause: powerSeam.cause }),
      outageDaysRemaining: powerSeam?.outageDaysRemaining ?? 0,
      ...(powerSeam?.outageNights === undefined
        ? {}
        : { outageNights: powerSeam.outageNights }),
      ...(powerSeam?.outageFuelUsedL === undefined
        ? {}
        : { outageFuelUsedL: powerSeam.outageFuelUsedL }),
      ...(powerSeam?.outageFuelCostCents === undefined
        ? {}
        : { outageFuelCostCents: powerSeam.outageFuelCostCents }),
      maxOutageDays: MAX_OUTAGE_DAYS,
      ...powerContinuitySummary(state),
      reportAgainExtends: outageExtendBacked(state),
      ...(powerSeam?.lastOutage === undefined
        ? {}
        : { lastOutage: powerSeam.lastOutage }),
      generatorFuelL: powerSeam?.generatorFuelL ?? 0,
      generatorKw: powerSeam?.generatorKw ?? 0,
      autoTransfer: powerSeam?.autoTransfer ?? false,
      installedAutomationLoadKw: installedAutomationLoadKw(state),
      generatorReserveHours: generatorReserveHoursForState(state),
      pausedAutomation,
      pausedAutomationAssetIds: pausedAutomation.map((asset) => asset.assetId),
      criticalLoads: automationView.assets
        .filter((asset) => asset.powerKw > 0)
        .map((asset) => ({
          assetId: asset.assetId,
          kind: asset.kind,
          label: asset.label,
          powerKw: asset.powerKw,
          powered: asset.powered,
          ruleBound: asset.ruleBound,
        })),
      // Engine-metered grid export: the same quote settle_power_export
      // pays, plus the settled totals when the seam tracks them.
      exportMeterKwh: powerExport.exportableKwh,
      exportTariffCentsPerKwh: powerExport.tariffCentsPerKwh,
      exportCreditCents: powerExport.creditCents,
      exportGridDown: powerExport.gridDown,
      ...(powerSeam?.exportedKwh === undefined
        ? {}
        : { exportedKwh: powerSeam.exportedKwh }),
      ...(powerSeam?.exportCreditTotalCents === undefined
        ? {}
        : { exportCreditTotalCents: powerSeam.exportCreditTotalCents }),
    },
    binDustRisk: state.inventory
      .filter(
        (lot) => lot.moisturePct !== undefined && lot.moisturePct !== null,
      )
      .map((lot) => {
        // Score the lot's recorded grain atmosphere when present (the same
        // basis the entry gates use), falling back to the day's air.
        const riskIndex = binDustFireRisk(
          lot,
          lot.grainTemperatureC ?? weatherView.tMaxC,
          lot.grainHumidityPct ?? weatherView.relativeHumidityPct,
        );
        return {
          lotId: lot.id,
          riskIndex,
          advisory: riskIndex > 40,
          lossRisk: riskIndex > 60,
        };
      }),
    winterisation: {
      basis: FORECAST_ADVISORY_BASIS,
      settlementInput: false as const,
      projectedFields: ['forecastMinC', 'freezeRiskTonight'],
      deadlineDay: WINTERISATION_DEADLINE_DAY,
      dueCount: state.fields.filter(
        (field) =>
          hasIrrigationSystem({
            ...(state.water === undefined ? {} : { water: state.water }),
            fieldId: field.id,
            ...(field.pivotUniformityPct === undefined
              ? {}
              : { pivotUniformityPct: field.pivotUniformityPct }),
            ...(field.parcelFeatures === undefined
              ? {}
              : { parcelFeatures: field.parcelFeatures }),
          }) &&
          winterisationStatus({
            ...(field.winterisedYearIndex === undefined
              ? {}
              : { winterisedYearIndex: field.winterisedYearIndex }),
            ...(field.winterisedDay === undefined
              ? {}
              : { winterisedDay: field.winterisedDay }),
            yearIndex: clock.yearIndex,
            day: clock.day,
          }).overdue,
      ).length,
      burstCostEstimateCents: BURST_PIPE_REPAIR_COST_CENTS,
      burstRepairWindowDays: BURST_REPAIR_WINDOW_DAYS,
      forecastMinC: freezeForecast.forecastMinC,
      freezeRiskTonight: freezeForecast.freezeRiskTonight,
      exposureBand: freezeForecast.freezeRiskTonight
        ? ('high' as const)
        : freezeForecast.forecastMinC <= 0
          ? ('moderate' as const)
          : ('low' as const),
    },
  };
}

// @lat: [[crops#Crops and soil#Yield and harvest#Observation and advisory views]]
/** Cap on the settlement-derived limiters in one field explain block. */
export const MAX_EXPLAIN_YIELD_LIMITERS = 8;

/** Weather-driven anthesis band for one field's stand. */
export interface FloweringProjectionObservation {
  readonly predictedFloweringDay: number;
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
  readonly assumedGddPerDay: number;
  readonly basis: string;
  readonly advisory: true;
}

/**
 * Weather-driven anthesis projection for a stand. Purpose: the planting-time
 * `predictedFloweringDay` is a static plan; this samples the field's own GDD
 * series from planting day and reports a p10/p50/p90 band so the agent can
 * decide against the hot-day forecast before the flowering window closes.
 */
export function floweringProjectionFor(
  field: FarmState['fields'][number],
  state: FarmState,
  seed: string | undefined,
): FloweringProjectionObservation | undefined {
  const stand = representativeFieldStand(field);
  if (stand === undefined) return undefined;
  if (
    !Number.isFinite(stand.plantingDay) ||
    stand.plantingDay < 1 ||
    stand.plantingDay > 365 ||
    !Number.isFinite(stand.gddTarget) ||
    stand.gddTarget <= 0
  ) {
    return undefined;
  }
  const elapsedDays =
    (state.clock.yearIndex - stand.plantingYear) * 365 +
    (state.clock.day - stand.plantingDay);
  const realizedRate =
    elapsedDays >= 3 && stand.gddAccrued > 0
      ? stand.gddAccrued / elapsedDays
      : undefined;
  const staticDay =
    stand.predictedFloweringDay ??
    predictedFloweringDayFor({
      plantingDay: stand.plantingDay,
      gddTarget: stand.gddTarget,
      ...(realizedRate === undefined ? {} : { dailyGdd: realizedRate }),
    });
  if (
    stand.stage === 'flowering' ||
    stand.stage === 'grain_fill' ||
    stand.stage === 'mature' ||
    stand.stage === 'failed'
  ) {
    return {
      predictedFloweringDay: staticDay,
      p10: staticDay,
      p50: staticDay,
      p90: staticDay,
      assumedGddPerDay: CALIBRATED_DAILY_GDD,
      basis: 'anthesis window reached or passed',
      advisory: true,
    };
  }
  if (seed === undefined) {
    return {
      predictedFloweringDay: staticDay,
      p10: staticDay,
      p50: staticDay,
      p90: staticDay,
      assumedGddPerDay: realizedRate ?? CALIBRATED_DAILY_GDD,
      basis:
        realizedRate === undefined
          ? 'flat-calibrated-rate from planting'
          : 'realized stand GDD rate from planting',
      advisory: true,
    };
  }
  const profile = fieldWeatherProfileForField(field);
  const startOrdinal = absoluteRunDay(stand.plantingYear, stand.plantingDay);
  const endOrdinal =
    absoluteRunDay(
      Math.max(state.clock.yearIndex, stand.plantingYear),
      Math.max(state.clock.day, stand.plantingDay),
    ) + 365;
  const length = Math.max(1, endOrdinal - startOrdinal + 1);
  const series = Array.from({ length }, (_, index) => {
    const ordinal = startOrdinal + index;
    const yearIndex = Math.floor(ordinal / 365);
    const day = (ordinal % 365) + 1;
    const weather = weatherForField({
      seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex,
      day,
      fieldId: field.id,
      profile,
    });
    return gddForDay(
      stand.baseTempC,
      weather.tMinC,
      weather.tMaxC,
      stand.upperTempC,
    );
  });
  // Scale the weather-driven thermal series to the stand's realized pace so a
  // photoperiod- or vernalization-slowed stand projects the date it will
  // actually reach flowering, not the light-blind thermal date.
  const realizedThermal = series
    .slice(0, Math.max(0, elapsedDays))
    .reduce((total, value) => total + value, 0);
  const paceScale =
    realizedThermal > 0 && stand.gddAccrued > 0
      ? Math.max(0.05, Math.min(2, stand.gddAccrued / realizedThermal))
      : 1;
  const pacedSeries =
    paceScale === 1 ? series : series.map((value) => value * paceScale);
  const samples = [0.85, 1, 1.15].map((scale) =>
    pacedSeries.map((value) => value * scale),
  );
  const projection = projectedAnthesisDayPercentiles({
    plantingDay: stand.plantingDay,
    gddTarget: stand.gddTarget,
    gddSamples: samples,
  });
  if (projection === null) {
    return {
      predictedFloweringDay: staticDay,
      p10: staticDay,
      p50: staticDay,
      p90: staticDay,
      assumedGddPerDay: CALIBRATED_DAILY_GDD,
      basis: 'fixed mean GDD/day from planting',
      advisory: true,
    };
  }
  return {
    predictedFloweringDay: projection.p50,
    p10: projection.p10,
    p50: projection.p50,
    p90: projection.p90,
    assumedGddPerDay: realizedRate ?? CALIBRATED_DAILY_GDD,
    basis:
      paceScale === 1
        ? 'weather-driven GDD sample from planting (0.85x/1.0x/1.15x)'
        : 'weather-driven GDD sample scaled to realized stand pace (0.85x/1.0x/1.15x)',
    advisory: true,
  };
}

/** Resolve handling profiles from the bound run catalog, static JSON as fallback. */
function grainHandlingProfiles(): GrainHandlingCatalog['profiles'] {
  return grainHandlingRows().profiles;
}

/** Midpoint of a published catalog range, or null when the range is absent. */
function rangeMidpoint(
  range: { readonly min: number; readonly max: number } | null | undefined,
): number | null {
  return range === null || range === undefined
    ? null
    : (range.min + range.max) / 2;
}

/**
 * Advisory stem/grade outlook for one standing ornamental stand: the projected
 * florist grade, stem length, bloom count and the crop's published cut
 * windows. Purpose: an agent planning a cut can see the grade it would earn
 * before it books the work order. Owner: engine/observe-views.ts. Sync: built
 * from the same `harvestQualityOverlay` (and `evaluateFlowerQuality`) helper
 * the actual cut settles with; advisory only, never mutates state.
 */
export interface FlowerOutlookView {
  readonly cropId: string;
  readonly stage: string;
  readonly grade: string;
  readonly stemLengthCm: number;
  readonly bloomCount: number;
  readonly turgorPct: number;
  readonly damagePct: number;
  readonly initialVaseLifeDays: number;
  readonly expectedCutsPerYear: number | null;
  readonly windows: readonly {
    readonly startMonth: number;
    readonly startDay: number;
    readonly endMonth: number;
    readonly endDay: number;
    readonly startRunDay: number;
    readonly endRunDay: number;
  }[];
  readonly nextEnablingTool: string;
}

export function flowerOutlookFor(
  state: FarmState,
  field: FarmState['fields'][number],
): FlowerOutlookView | null {
  const stand = field.cropStand;
  if (stand === undefined || !isFlowerCropId(stand.cropId)) return null;
  const { clock } = state;
  const gridFactor = gridQualityFactorFor(state, field.id);
  const settlementStand =
    gridFactor === 1
      ? stand
      : {
          ...stand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, stand.cumulativeQuality * gridFactor),
          ),
        };
  const quality = harvestQualityOverlay({
    cropId: stand.cropId,
    stand: settlementStand,
    field,
    daysDelayed: harvestDelayDays(settlementStand, clock),
    yearIndex: clock.yearIndex,
    day: clock.day,
    harvestMoisturePct: null,
    rainDamagePct: flowerPreCutRainDamagePct(state, field, clock),
    daysBeforeMaturity: 0,
  });
  const flower = quality.quality?.flowerQuality;
  if (flower === undefined) return null;
  const cutting = stand.flowerCutting;
  return {
    cropId: stand.cropId,
    stage: stand.stage,
    grade: flower.grade,
    stemLengthCm: flower.stemLengthCm,
    bloomCount: flower.bloomCount,
    turgorPct: flower.turgorPct,
    damagePct: flower.damagePct,
    initialVaseLifeDays: flower.initialVaseLifeDays,
    expectedCutsPerYear: cutting?.expectedCutsPerYear ?? null,
    windows: (cutting?.windows ?? []).map((window) => ({
      startMonth: window.start.month,
      startDay: window.start.day,
      endMonth: window.end.month,
      endDay: window.end.day,
      startRunDay: runDayFromCalendarDate(window.start.month, window.start.day),
      endRunDay: runDayFromCalendarDate(window.end.month, window.end.day),
    })),
    nextEnablingTool:
      cutting === undefined
        ? 'harvest_field'
        : flowerCutNextEnablingTool(state, stand, clock.day, clock.yearIndex),
  };
}

/**
 * Bounded settlement-derived explain block for one field: the harvest inputs from
 * the same helper harvest completion calls, observation-only.
 */
export function harvestExplainView(
  field: FarmState['fields'][number],
  state: FarmState,
  seed: string | undefined,
): FieldExplainObservation | undefined {
  const stand = field.cropStand ?? representativeFieldStand(field);
  if (stand === undefined) return undefined;
  // Repeat-cut flowers and cover crops settle through their own paths
  // (bunch grading / termination), so the grain explain block does not apply.
  if (isFlowerCropId(stand.cropId) || stand.cropId === 'cover_mix') {
    return undefined;
  }
  const { clock } = state;
  const cropId = stand.cropId;
  const handlingProfile = grainHandlingProfiles().find(
    (profile) =>
      profile.crop_id === cropId ||
      (cropId === 'corn_early' && profile.crop_id === 'corn'),
  );
  const resolvedProfile = fieldWeatherProfileForField(field);
  const explicitDrydownRate = (
    field as FarmState['fields'][number] & {
      readonly microclimate?: { readonly drydownRatePctPerDay?: number };
    }
  ).microclimate?.drydownRatePctPerDay;
  const drydownRateOverride =
    explicitDrydownRate !== undefined
      ? explicitDrydownRate
      : (resolvedProfile.drydownRatePctPerDay ?? 0) > 0
        ? resolvedProfile.drydownRatePctPerDay
        : undefined;
  // Grid truth enters settlement before the stand is read; apply it here with
  // the same helper so every downstream explain number matches the lot.
  const gridFactor = gridQualityFactorFor(state, field.id);
  const settlementStand = {
    ...(gridFactor === 1
      ? stand
      : {
          ...stand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, stand.cumulativeQuality * gridFactor),
          ),
        }),
    // Partial test fixtures may omit the history; the settlement helpers
    // iterate it, so publish the same empty history a fresh stand carries.
    qualityHistory: stand.qualityHistory ?? [],
  };
  const harvestMoisturePct = estimateHarvestMoisture(
    settlementStand,
    handlingProfile,
    clock,
    seed,
    drydownRateOverride,
    state.climate,
    field,
  );
  const overNOverlay = excessNitrogenHarvestOverlay({
    cropId,
    soilNitrogenKgHa: field.soil.nitrogenKgHa,
    soilUptakeNitrogenKgHa:
      settlementStand.soilNutrientUptakeKgHa?.nitrogenKgHa,
  });
  // Same rounding and over-N uplift harvest completion applies to the lot.
  const settledHarvestMoisturePct =
    harvestMoisturePct === null
      ? null
      : Math.round(
          Math.min(100, harvestMoisturePct + overNOverlay.moistureUpliftPct) *
            100,
        ) / 100;
  const daysDelayed = harvestDelayDays(settlementStand, clock);
  const harvestWeather = dailyWeather(seed ?? 'farmbench', clock.day);
  const rainDamagePct =
    cropId === 'alfalfa'
      ? Math.min(
          1,
          Array.from({ length: 4 }, (_, index) => {
            const day = ((((clock.day - index - 1) % 365) + 365) % 365) + 1;
            return dailyWeather(seed ?? 'farmbench', day).precipMm;
          }).reduce((total, mm) => total + mm, 0) / 30,
        )
      : 0;
  const frostNightsBelowMinusOne =
    cropId === 'pumpkin'
      ? Array.from({ length: 14 }, (_, index) => {
          const day = ((((clock.day - index - 1) % 365) + 365) % 365) + 1;
          return dailyWeather(seed ?? 'farmbench', day).tMinC;
        }).filter((tMinC) => tMinC < -1).length
      : 0;
  const quality = harvestQualityOverlay({
    cropId,
    stand: settlementStand,
    field,
    daysDelayed,
    yearIndex: clock.yearIndex,
    day: clock.day,
    harvestMoisturePct,
    rainDamagePct,
    daysBeforeMaturity:
      cropId === 'potato' || cropId === 'corn' || cropId === 'corn_early'
        ? daysBeforeMaturityForStand(settlementStand)
        : 0,
    ...(cropId === 'pumpkin' && frostNightsBelowMinusOne > 0
      ? { frostNightsBelowMinusOne }
      : {}),
  });
  const testWeight = harvestTestWeightLbPerBu(
    cropId,
    settlementStand.yieldUnit,
    settlementStand.cumulativeQuality,
  );
  // Projected grain protein rides the explain block so pre-harvest protein is
  // visible from the primary field observation, not only get_field_status.
  const projectedProteinPct =
    cropId !== 'barley'
      ? null
      : field.proteinInputs?.proteinPct !== undefined
        ? Math.round(field.proteinInputs.proteinPct * 100) / 100
        : barleyProteinPctFromNitrogen({
            nitrogenRateLbAc: field.proteinInputs?.nitrogenRateLbAc ?? 0,
            ...(field.proteinInputs?.nitrogenTiming === undefined
              ? {}
              : { nitrogenTiming: field.proteinInputs.nitrogenTiming }),
            soilNSupplyLbAc: field.soil.nitrogenKgHa / 1.12085,
          });
  const isProduceHarvest = handlingProfile?.handling_class === 'produce';
  const harvestLossPct =
    harvestMoisturePct === null || isProduceHarvest
      ? 0
      : moistureCoupledHarvestLossPct({
          moisturePct: harvestMoisturePct,
          safeMoisturePct:
            handlingProfile?.safe_storage_moisture_pct?.max ??
            FALLBACK_SAFE_MOISTURE_PCT,
          dryShatterMoisturePct: 0,
          daysDelayed,
          baseLossPct: HARVEST_BASE_LOSS_PCT,
        });
  const biologicalYieldPerAcre =
    biologicalYield(
      settlementStand.yieldPotentialPerAcre,
      settlementStand.cumulativeQuality,
    ) * harvestFloweringHeatFactor(settlementStand);
  const calibratedShatterFactor = harvestShatterFactor({
    cropId,
    harvestMoisturePct,
    daysDelayed,
    biologicalYieldPerAcre,
    isProduceHarvest,
    ...(settlementStand.shatterPct === undefined
      ? {}
      : { standingShatterPct: settlementStand.shatterPct }),
  });
  const harvestedYieldPerAcre = harvestedYield(
    biologicalYieldPerAcre,
    (1 - harvestLossPct / 100) * calibratedShatterFactor,
    1,
    { fieldHistory: field.fieldHistory, cropId },
  );
  const damagePct =
    biologicalYieldPerAcre > 0
      ? Math.round(
          (1 - harvestedYieldPerAcre / biologicalYieldPerAcre) * 1000,
        ) / 10
      : 0;
  const foragingIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    clock.yearIndex,
    clock.day,
  );
  const harvestSmokeIndex =
    effectiveWorkWindowSmokeIndex(state, clock.ticks) ?? 0;
  const harvestDroughtActive = droughtActiveForState(state, clock);
  const harvestDroughtSeverity = harvestDroughtActive
    ? droughtSeverityForState(state)
    : 0;
  const rawHarvestPollination = canonicalPollinationFactor({
    cropId,
    effectiveHives:
      effectiveHivesForField(state, field.id, foragingIds) +
      rentedHivesForField(state, field.id, clock.yearIndex, clock.day),
    acres: field.acres,
    tMinC: harvestWeather.tMinC,
    tMaxC: harvestWeather.tMaxC,
    windMs: harvestWeather.windMs,
    precipMm: harvestWeather.precipMm,
    smokeIndex: harvestSmokeIndex,
    droughtSeverity: harvestDroughtSeverity,
    floweringHeatFactor: (() => {
      const harvestHeatGroup = floweringHeatGroup(cropId);
      return harvestHeatGroup === undefined
        ? 1
        : floweringHeatRecordedFactor(
            harvestHeatGroup.crop,
            field.cropStand?.floweringHotDays ?? 0,
          );
    })(),
  });
  const harvestPollination =
    cropId === 'potato' || cropId === 'sugar_beet'
      ? Math.min(1, rawHarvestPollination)
      : rawHarvestPollination;

  const limiters: FieldYieldLimiterObservation[] = [];
  const pushLimiter = (
    factor: string,
    lossShare: number,
    source: string,
    extra: { readonly provisional?: true } = {},
  ): void => {
    const magnitudePct = Math.round(lossShare * 1000) / 10;
    if (!(magnitudePct > 0)) return;
    limiters.push({ factor, magnitudePct, source, ...extra });
  };
  pushLimiter(
    'stand-quality',
    1 - settlementStand.cumulativeQuality,
    'cropStand.cumulativeQuality (biologicalYield input)',
  );
  pushLimiter(
    'crusting',
    settlementStand.crustLossPct !== undefined
      ? Math.min(1, Math.max(0, settlementStand.crustLossPct / 100))
      : settlementStand.emergedPlantsPerAcre !== undefined &&
          settlementStand.targetPlantsPerAcre !== undefined &&
          settlementStand.targetPlantsPerAcre > 0
        ? Math.min(
            1,
            Math.max(
              0,
              1 -
                settlementStand.emergedPlantsPerAcre /
                  settlementStand.targetPlantsPerAcre,
            ),
          )
        : 0,
    'crop-zones.ts#cropWeatherStressForStand',
  );
  pushLimiter(
    'flowering-heat',
    1 - harvestFloweringHeatFactor(settlementStand),
    'crop-zones.ts#harvestFloweringHeatFactor',
  );
  pushLimiter(
    'harvest-moisture-loss',
    harvestLossPct / 100,
    'harvest-moisture.ts#moistureCoupledHarvestLossPct',
  );
  pushLimiter(
    'shatter-loss',
    1 - calibratedShatterFactor,
    'crop-completion-harvest.ts#harvestShatterFactor',
  );
  pushLimiter(
    'harvest-quality',
    1 - quality.valueFactor,
    'crop-quality.ts#harvestQualityOverlay',
  );
  pushLimiter(
    'continuous-corn',
    1 - continuousCornFactorForHistory(field.fieldHistory, cropId),
    'yield.ts#continuousCornFactorForHistory',
  );
  const latestSoilTest = latestAvailableSoilTest(
    field.soilTests,
    clock,
  )?.availableAt;
  const gradingFactor = soilGradingQualityFactor({
    soilClass: undefined,
    compaction: field.compaction ?? 0,
    ...(field.deepCompaction === undefined
      ? {}
      : { deepCompaction: field.deepCompaction }),
    ...(field.rootingDepthCm === undefined
      ? {}
      : { rootingDepthCm: field.rootingDepthCm }),
    stoneLoad: isStoneSensitiveCrop(cropId) ? field.stoneLoad : undefined,
    cropId,
    ...(field.lime?.status === undefined
      ? {}
      : {
          lime: limeStaleStatus({
            status: field.lime.status,
            ...(field.lime.appliedYearIndex === undefined
              ? {}
              : { appliedYearIndex: field.lime.appliedYearIndex }),
            ...(field.lime.appliedDay === undefined
              ? {}
              : { appliedDay: field.lime.appliedDay }),
            ...(latestSoilTest === undefined
              ? {}
              : {
                  lastSoilTestYearIndex: latestSoilTest.yearIndex,
                  lastSoilTestDay: latestSoilTest.day,
                }),
            clockYearIndex: clock.yearIndex,
            clockDay: clock.day,
          }),
        }),
    waterFilledPoreSpace: plantAvailableWaterFraction(field.soil),
    saturation: field.soil.saturation,
  });
  pushLimiter(
    'soil-grading',
    1 - gradingFactor,
    'soil-grading.ts#soilGradingQualityFactor',
  );
  if (pollinationSensitivity(cropId) > 0) {
    pushLimiter(
      'pollination',
      1 - harvestPollination,
      'agronomy-field-weather.ts#canonicalPollinationFactor',
    );
  }
  pushLimiter(
    'excess-nitrogen',
    1 - overNOverlay.valueFactor,
    'crop-completion.ts#excessNitrogenHarvestOverlay',
  );
  // Corn, soybean and the shared Sclerotinia hosts settle disease through
  // this helper/input pair; the Sclerotinia hosts use the wetness-shaped
  // pressure so the explain number matches the settled lot.
  const sclerotiniaHost = sclerotiniaAffectsCrop(cropId);
  const diseasePressure = sclerotiniaHost
    ? sclerotiniaDiseasePressure({
        infectionPressure: settlementStand.infectionPressure ?? null,
        leafWetnessHours: settlementStand.leafWetnessHours ?? null,
      })
    : cropId === 'corn' || cropId === 'corn_early' || cropId === 'soybean'
      ? Math.max(0, Math.min(1, settlementStand.infectionPressure ?? 0))
      : 0;
  let diseaseBlock:
    | {
        readonly pressurePct: number;
        readonly yieldFactor: number;
        readonly maxYieldLossPct?: number;
        readonly provisional?: true;
      }
    | undefined;
  if (diseasePressure > 0) {
    const persistedDiseaseProfileId = persistedProfileIdForGuild(
      field.cropQuality?.settledPestProfileId,
      'disease',
      cropId,
    );
    const candidate = sclerotiniaHost
      ? PEST_PROFILES['dry_bean_sclerotinia']
      : profileForCropState(
          cropId,
          { weeds: 0, insects: 0, disease: diseasePressure },
          persistedDiseaseProfileId === undefined
            ? {}
            : { persistedProfileId: persistedDiseaseProfileId },
        );
    const profile = candidate?.kind === 'disease' ? candidate : undefined;
    const yieldFactor = diseaseSeverityYieldFactor(
      diseasePressure,
      profile?.maxYieldLossPct,
    );
    diseaseBlock = {
      pressurePct: Math.round(diseasePressure * 100),
      yieldFactor: Math.round(yieldFactor * 1000) / 1000,
      ...(profile?.maxYieldLossPct === undefined
        ? {}
        : { maxYieldLossPct: profile.maxYieldLossPct }),
      ...(profile?.provisional === true ? { provisional: true } : {}),
    };
    pushLimiter(
      'disease-pressure',
      1 - yieldFactor,
      'yield.ts#diseaseSeverityYieldFactor',
      profile?.provisional === true ? { provisional: true } : {},
    );
  }
  // Wheat and barley settle head blight through `fusariumTimingAdjustment`
  // (a value-factor haircut, not the generic disease yield factor), so the
  // explain block prices the same helper and shows the settled loss source.
  if (cropId === 'winter_wheat' || cropId === 'barley') {
    const fusariumProfile = PEST_PROFILES['fusarium_head_blight'];
    const wetnessShare =
      settlementStand.leafWetnessHours === undefined
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              settlementStand.leafWetnessHours /
                Math.max(1, fusariumProfile?.leafWetnessThresholdHours ?? 15),
            ),
          );
    const blightPressure = Math.max(
      0,
      Math.min(1, (settlementStand.infectionPressure ?? 0) * wetnessShare),
    );
    const headingOrdinal =
      settlementStand.predictedFloweringDay === undefined
        ? undefined
        : settlementStand.plantingYear * 365 +
          settlementStand.predictedFloweringDay;
    const headSprays = completedHarvestSprays(
      state,
      field.id,
      settlementStand,
      clock,
      { ...(seed === undefined ? {} : { seed }), field },
    );
    const sprayedAtHead = fungicideSprayedAtHead({
      sprays: headSprays,
      ...(headingOrdinal === undefined ? {} : { headingOrdinal }),
    });
    const headSprayRetention = fungicideHeadSprayRetention({
      sprays: headSprays,
      ...(headingOrdinal === undefined ? {} : { headingOrdinal }),
    });
    const blightTiming = fusariumTimingAdjustment({
      cropId,
      sprayedAtHead,
      diseasePressure: blightPressure,
      ...(sprayedAtHead ? { headSprayRetention } : {}),
    });
    pushLimiter(
      'fusarium-head-blight',
      1 - blightTiming.valueFactor,
      'crop-quality.ts#fusariumTimingAdjustment',
    );
  }
  const sproutDamagePct =
    cropId === 'winter_wheat'
      ? sproutDamagePctForHarvest({
          moisturePct: harvestMoisturePct,
          daysDelayed,
          rainMm: harvestWeather.precipMm,
        })
      : 0;
  pushLimiter(
    'sprout-damage',
    Math.min(0.25, (sproutDamagePct / 100) * 2),
    'harvest.ts#sproutDamagePctForHarvest',
  );
  if (cropId === 'alfalfa') {
    pushLimiter(
      'forage-maturity',
      1 -
        forageMaturityFeedFactor({
          daysDelayed,
          cumulativeQuality: settlementStand.cumulativeQuality,
          standAgeYears: clock.yearIndex - settlementStand.plantingYear + 1,
        }),
      'crop-quality.ts#forageMaturityFeedFactor',
    );
  }
  limiters.sort(
    (left, right) =>
      right.magnitudePct - left.magnitudePct ||
      compareCodeUnits(left.factor, right.factor),
  );
  const advisory: FieldYieldLimiterObservation[] = [];
  // Partial fixtures may omit GDD; a missing thermal record is zero, never a
  // thrown observation.
  const standDegreeDays = Number.isFinite(settlementStand.gddAccrued)
    ? Math.max(0, settlementStand.gddAccrued)
    : 0;
  for (const profile of Object.values(PEST_PROFILES)) {
    if (profile.provisional === true) continue;
    if (!(profile.cropIds ?? []).includes(cropId)) continue;
    const share = pestDegreeDayShare(profile, standDegreeDays);
    if (!(share > 0)) continue;
    const pressure = pestDegreeDayPressure({
      profile,
      degreeDays: standDegreeDays,
      ...(settlementStand.leafWetnessHours === undefined
        ? {}
        : { leafWetnessHours: settlementStand.leafWetnessHours }),
    });
    const band = pestLossBand({
      profile,
      cropValueCentsPerAcre: 1,
      pressure,
    });
    advisory.push({
      factor: `${profile.id}-degree-day-band`,
      magnitudePct: Math.round(band.untreatedLossPct * 1000) / 10,
      source: `${profile.id} degree-day band (${profile.degreeDayThreshold} DD, ${Math.round(share * 100)}% accumulated) - advisory, never settlement`,
      advisoryOnly: true,
      ...(profile.provisional === true ? { provisional: true } : {}),
    });
  }
  const donRiskPct = (() => {
    if (cropId !== 'barley' && cropId !== 'winter_wheat') return undefined;
    const fusariumProfile = PEST_PROFILES['fusarium_head_blight'];
    const wetnessShare =
      settlementStand.leafWetnessHours === undefined
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              settlementStand.leafWetnessHours /
                Math.max(1, fusariumProfile?.leafWetnessThresholdHours ?? 15),
            ),
          );
    const pressure = Math.max(
      0,
      Math.min(1, (settlementStand.infectionPressure ?? 0) * wetnessShare),
    );
    return Math.round(pressure * 100);
  })();
  const drydown = (() => {
    const handlingClass = handlingProfile?.handling_class;
    if (handlingClass !== 'grain' && handlingClass !== 'oilseed') {
      return undefined;
    }
    if (settledHarvestMoisturePct === null) return undefined;
    const safe = handlingProfile?.safe_storage_moisture_pct ?? null;
    const rateBand = handlingProfile?.field_drydown_rate_pct_per_day ?? null;
    const rate =
      drydownRateOverride !== undefined && drydownRateOverride > 0
        ? drydownRateOverride
        : rateBand === null
          ? undefined
          : (rateBand.min + rateBand.max) / 2;
    const equilibriumPct = aerationEquilibriumMoisturePct(
      harvestWeather.tMaxC,
      harvestWeather.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT,
    );
    const series: { dayOffset: number; moisturePct: number }[] = [];
    if (rate !== undefined && rate > 0) {
      for (let offset = 0; offset <= 7; offset += 1) {
        series.push({
          dayOffset: offset,
          moisturePct:
            Math.round(
              Math.max(4, settledHarvestMoisturePct - offset * rate) * 100,
            ) / 100,
        });
      }
    }
    return {
      todayMoisturePct: settledHarvestMoisturePct,
      equilibriumPct: Math.round(equilibriumPct * 100) / 100,
      ...(rate === undefined ? {} : { drydownPctPerDay: rate }),
      ...(safe === null
        ? {}
        : { safeStorageMinPct: safe.min, safeStorageMaxPct: safe.max }),
      series,
    };
  })();
  const settlementLimiters = limiters.slice(
    0,
    Math.max(0, MAX_EXPLAIN_YIELD_LIMITERS - advisory.length),
  );
  const nextDayProjection = (() => {
    if (
      seed === undefined ||
      settlementStand.stage === 'failed' ||
      !Array.isArray(settlementStand.sensitivities)
    ) {
      return undefined;
    }
    const nextDay = (clock.day % 365) + 1;
    const forecast = dailyWeather(seed, nextDay);
    try {
      const projected = advanceStandDayWithClimate(
        settlementStand,
        forecast.tMinC,
        forecast.tMaxC,
        {
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          sensitivities: settlementStand.sensitivities,
        },
      );
      return {
        day: nextDay,
        stage: projected.stage,
        gddAccrued: projected.gddAccrued,
      };
    } catch {
      return undefined;
    }
  })();
  return {
    yieldLimiters: [...settlementLimiters, ...advisory],
    qualitySplit: {
      moisturePct: settledHarvestMoisturePct,
      testWeight,
      damagePct,
      proteinPct: projectedProteinPct,
      ...(cropId === 'barley'
        ? {
            maltingProteinBandPct: [
              MALTING_PROTEIN_BAND_PCT.min,
              MALTING_PROTEIN_BAND_PCT.max,
            ],
          }
        : {}),
    },
    harvestHaircut: {
      valueFactor: Math.round(quality.valueFactor * 10000) / 10000,
      quantityFactor: Math.round(quality.quantityFactor * 10000) / 10000,
      haircutPct: Math.round((1 - quality.valueFactor) * 1000) / 10,
      ...(quality.grade === null ? {} : { grade: quality.grade }),
      ...(harvestMoisturePct === undefined
        ? {}
        : { moisturePct: harvestMoisturePct }),
      daysDelayed,
      ...(rainDamagePct > 0 ? { rainDamagePct } : {}),
    },
    ...(pollinationSensitivity(cropId) > 0
      ? { pollinationPct: Math.round(harvestPollination * 10000) / 100 }
      : {}),
    ...(diseaseBlock === undefined ? {} : { disease: diseaseBlock }),
    ...(donRiskPct === undefined ? {} : { donRiskPct }),
    ...(drydown === undefined ? {} : { drydown }),
    ...(nextDayProjection === undefined ? {} : { nextDayProjection }),
  };
}

/**
 * Published final-planting day for the crop, from the one deadline authority
 * (`finalPlantingDayForCrop`). Purpose: RMA profiles only cover RMA crops, so
 * a NON_RMA crop such as barley must still publish the same deadline that
 * `get_crop_guide` shows. Owner: observation; Sync: `timing-curves`.
 */
function publishedFinalPlantingDay(cropId: string): number | undefined {
  const day = finalPlantingDayForCrop(cropId);
  return day === null ? undefined : day;
}

/**
 * Aggregated field-level risk & protection readout for one field: the same
 * engine inputs the client risk chips used to re-derive (pest pressure versus
 * its action threshold, and the same-mode spray resistance the agronomy pass
 * already applies). Every member is read from engine state; nothing is filled
 * in when the state carries no evidence.
 */
export interface FieldRiskAssessment {
  /** Same-mode spray resistance the agronomy pass applies on this field. */
  readonly resistanceRisk: {
    readonly sameModeResistance: number;
    readonly warn: boolean;
    readonly trip: boolean;
    readonly resistanceTrajectory: readonly number[];
  };
  /** Persisted mechanical weed-resistance stamp, when this field carries one. */
  readonly mechanicalResistance?: MechanicalResistanceView;
  /** Scouted pest pressure against the economic threshold. */
  readonly thresholdStatus?: {
    readonly pressure: number;
    readonly threshold: number;
    readonly economicThreshold: number;
    readonly actionThreshold: number;
    readonly ratio: number;
    readonly status: 'above' | 'near' | 'below';
    readonly profileId: string;
    readonly profileName: string;
    readonly kind: 'weed' | 'insect' | 'disease';
    readonly provisional: boolean;
    readonly bands: {
      readonly near: number;
      readonly above: number;
    };
  };
}

export function fieldRiskProjection(
  state: FarmState,
  field: FarmState['fields'][number],
  catalog?: LoadedCatalogBundle,
): FieldRiskAssessment {
  const resistanceDetail = fieldMoaResistanceDetail(state.workOrders, field.id);
  const sameModeResistance = Math.round(resistanceDetail.peak * 1000) / 1000;
  const resistanceRisk = {
    sameModeResistance,
    warn: sameModeResistance > 0,
    // Same threshold as the spray booking gate (RESISTANCE_SPRAY_GATE).
    trip: sameModeResistance >= RESISTANCE_SPRAY_GATE,
    resistanceTrajectory: projectResistanceTrajectory({
      initial: resistanceDetail.peak,
      seasons: 3,
      sameModeUsesPerSeason: 2,
    }),
  };
  const mechanicalResistance = mechanicalResistanceView(state, field);
  const mechanical =
    mechanicalResistance === undefined ? {} : { mechanicalResistance };
  const components = pestScoutingPressureComponents(
    field.scoutingHistory ?? [],
  );
  const hasPressure =
    components.weeds > 0 || components.insects > 0 || components.disease > 0;
  const profile = hasPressure
    ? profileForCropState(field.cropStand?.cropId ?? '', components, {
        ...(field.cropStand?.stage === undefined
          ? {}
          : { stage: field.cropStand.stage }),
        includeProvisional: true,
      })
    : undefined;
  if (profile === undefined || profile.actionThreshold <= 0) {
    return { resistanceRisk, ...mechanical };
  }
  const pressure =
    profile.kind === 'weed'
      ? components.weeds
      : profile.kind === 'insect'
        ? components.insects
        : components.disease;
  const crop = catalog?.crops.crops.find(
    (candidate) => candidate.id === (field.cropStand?.cropId ?? ''),
  );
  const cropValueCentsPerAcre =
    pestCropValueCentsPerAcre(crop) ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE;
  const stageSusceptible =
    profile.susceptibleStages === undefined ||
    field.cropStand?.stage === undefined ||
    profile.susceptibleStages.includes(field.cropStand.stage);
  const economic = pestTreatmentDecision({
    profile,
    pressure,
    cropValueCentsPerAcre,
    stageSusceptible,
    ...(field.cropStand?.cropId === undefined
      ? {}
      : { cropId: field.cropStand.cropId }),
  });
  const threshold = economic.economicThreshold;
  const ratio = Math.round((pressure / threshold) * 100) / 100;
  return {
    resistanceRisk,
    ...mechanical,
    thresholdStatus: {
      pressure: Math.round(pressure * 1000) / 1000,
      threshold,
      economicThreshold: threshold,
      actionThreshold: profile.actionThreshold,
      ratio,
      status: ratio >= 1 ? 'above' : ratio >= 0.8 ? 'near' : 'below',
      profileId: profile.id,
      profileName: profile.name,
      kind: profile.kind,
      provisional: profile.provisional === true,
      bands: {
        near: Math.round(threshold * 0.8 * 1000) / 1000,
        above: threshold,
      },
    },
  };
}

/**
 * Live pre-harvest interval (PHI) clock for a field: the latest completed
 * spray's label PHI, expressed as the day harvest opens plus days remaining.
 * Same authority as the harvest gate in crop-completion-harvest; absent when
 * no completed spray leaves an open PHI window.
 */
function fieldPhiClock(
  state: FarmState,
  field: FarmState['fields'][number],
):
  | {
      readonly productId: string;
      readonly phiDays: number;
      readonly opensYearIndex: number;
      readonly opensDay: number;
      readonly opensInDays: number;
    }
  | undefined {
  let latest:
    | {
        readonly productId: string;
        readonly phiDays: number;
        readonly opensOrdinal: number;
      }
    | undefined;
  for (const order of state.workOrders) {
    if (
      order.fieldId !== field.id ||
      order.operation !== 'spray' ||
      order.status !== 'complete' ||
      order.effectData?.kind !== 'spray_field' ||
      order.lastProgressTick === null ||
      order.lastProgressTick === undefined
    ) {
      continue;
    }
    const label = CROP_PROTECTION_LABELS[order.effectData.productId];
    if (label === undefined) continue;
    const appliedAt = clockAtTick(order.lastProgressTick);
    const opensOrdinal =
      appliedAt.yearIndex * DAYS_PER_CROP_YEAR + appliedAt.day + label.phiDays;
    if (latest === undefined || opensOrdinal > latest.opensOrdinal) {
      latest = {
        productId: order.effectData.productId,
        phiDays: label.phiDays,
        opensOrdinal,
      };
    }
  }
  if (latest === undefined) return undefined;
  const todayOrdinal =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day;
  const opensInDays = latest.opensOrdinal - todayOrdinal;
  if (opensInDays <= 0) return undefined;
  return {
    productId: latest.productId,
    phiDays: latest.phiDays,
    opensYearIndex: Math.floor(latest.opensOrdinal / DAYS_PER_CROP_YEAR),
    opensDay: latest.opensOrdinal % DAYS_PER_CROP_YEAR,
    opensInDays,
  };
}

export function imageryObservation(
  state: FarmState,
  field: FarmState['fields'][number],
  clock: FarmState['clock'],
) {
  const orders = (state.extendedSystems?.imagery?.orders ?? []).filter(
    (order) => order.fieldId === field.id,
  );
  if (orders.length === 0) return {};
  const latest = orders.reduce((best, order) =>
    order.orderedYearIndex * 365 + order.orderedDay >=
    best.orderedYearIndex * 365 + best.orderedDay
      ? order
      : best,
  );
  const current = infoDate(clock.yearIndex, clock.day);
  const fresh = imageryFresh(latest, current);
  const daysToExpiry = imageryDaysToExpiry(latest, current);
  const advice = imageryAdvice(latest);
  return {
    imagery: {
      orderId: latest.id,
      productId: latest.productId,
      orderedYearIndex: latest.orderedYearIndex,
      orderedDay: latest.orderedDay,
      validUntilDay: latest.validUntilDay,
      ...(latest.validUntilYearIndex === undefined
        ? {}
        : { validUntilYearIndex: latest.validUntilYearIndex }),
      confidence: latest.confidence,
      fresh,
      daysToExpiry,
      nitrogenFactor: advice.nitrogenFactor,
      irrigationFactor: advice.irrigationFactor,
      enablingTool: fresh ? 'apply_imagery_prescription' : 'order_imagery',
    },
  };
}

function projectFieldBlocks(
  state: FarmState,
  seed: ObservationOptions['seed'],
  weatherView: ReturnType<typeof projectWeatherView>,
  climateCatalog?: ClimateCatalog,
  catalog?: LoadedCatalogBundle,
) {
  const { clock } = state;
  const droughtSeverity = droughtSeverityForState(state);
  const forecastSensorMultiplier = weatherSensorMultiplier(
    state.extendedSystems?.infoNetwork?.sensors,
    { yearIndex: clock.yearIndex, day: clock.day },
    state.sensors,
  );
  return state.fields
    .map((rawField) => {
      // The default realism farm keeps the stand on `field.zones[]`; shadow the
      // field with a representative zone stand so every crop block, explain
      // limiter and alert reflects the real zoned stand.
      const zoneStand = representativeFieldStand(rawField);
      const field =
        rawField.cropStand === undefined && zoneStand !== undefined
          ? {
              ...rawField,
              cropStand: zoneStand,
              gddAccrued: zoneStand.gddAccrued,
            }
          : rawField;
      // An absent crust/erosion/replant seam is "not reported", never a
      // measured zero or false. Publishing them as 0/false hid missing data.
      const notReported: string[] = [];
      if (
        field.cropStand?.soilLostKgHa === undefined &&
        field.erosionLossKgHa === undefined
      ) {
        notReported.push('erosion');
      }
      if (field.cropStand?.crustLossPct === undefined) {
        notReported.push('crustLossPct');
      }
      if (field.cropStand?.replantRecommended === undefined) {
        notReported.push('replantRecommended');
      }
      const phiClock = fieldPhiClock(state, field);
      const irrigationAdvice = (() => {
        if (field.energyUse !== undefined) return undefined;
        const current = { yearIndex: clock.yearIndex, day: clock.day };
        const advice = sensorIrrigationAdvice(
          field,
          state.sensors,
          current,
          seed ?? 'farmbench',
        );
        const sensorCount = moistureSensorCoverage(
          state.sensors,
          field.id,
          current,
        );
        return {
          ...advice,
          sensorDerived: sensorCount > 0,
          sensorCount,
        };
      })();
      // The exact hidden field moisture is never published: the observation
      // carries only the sensor-informed reading's bounded error band, so a
      // soil probe is what narrows an irrigation decision.
      const soilWaterBandMm =
        irrigationAdvice === undefined
          ? undefined
          : (() => {
              const errorMm =
                BASE_MOISTURE_ERROR_MM * irrigationAdvice.noiseMultiplier;
              const observed = irrigationAdvice.observedMoistureMm;
              return {
                minMm: Math.max(0, Math.round((observed - errorMm) * 10) / 10),
                maxMm: Math.min(
                  field.soil.fieldCapacityMm,
                  Math.round((observed + errorMm) * 10) / 10,
                ),
                errorMm: Math.round(errorMm * 10) / 10,
                noiseMultiplier: irrigationAdvice.noiseMultiplier,
                sensorDerived: irrigationAdvice.sensorDerived,
              };
            })();
      const lodNotice = state.notices.find(
        (notice) =>
          notice.code === GRID_LOD_NOTICE_CODE &&
          notice.id === `NOTICE-GRID-LOD-${field.id}`,
      );
      const gridStrips = (() => {
        if (field.gridRef === undefined) return null;
        const zones = (field.zones ?? []).map((zone) => ({
          id: zone.id,
          acres: zone.acres,
        }));
        if (zones.length === 0) return null;
        const strips = zoneStripsForField(
          {
            grid: {
              rows: field.gridRef.heightCells,
              cols: field.gridRef.widthCells,
            },
          },
          field.acres,
          zones,
        );
        const zoneStrips = Object.fromEntries(
          zones.map((zone) => [
            zone.id,
            (strips[zone.id] ?? []).map((strip) => ({
              startRow: strip.startRow,
              startCol: strip.startCol,
              rows: strip.rows,
              cols: strip.cols,
              coveredCells: strip.rows * strip.cols,
            })),
          ]),
        );
        const coveredRows = Object.values(zoneStrips)
          .flat()
          .reduce((sum, strip) => sum + strip.rows, 0);
        return {
          zones: zoneStrips,
          headlandRows: field.gridRef.heightCells - coveredRows,
          headlandAcres: headlandAcres(field.acres, zones),
        };
      })();
      return {
        id: field.id,
        displayName: parcelDisplayName(field.parcelId),
        droughtSeverity,
        fieldRisk: fieldRiskProjection(state, field, catalog),
        ...imageryObservation(state, field, clock),
        organicMatterPct: field.soil.organicMatterPct,
        acres: field.acres,
        trafficable: field.trafficable,
        ...(field.gridRef === undefined
          ? {}
          : {
              grid: {
                cellM: field.gridRef.cellM,
                widthCells: field.gridRef.widthCells,
                heightCells: field.gridRef.heightCells,
                chunkCells: field.gridRef.chunkCells,
                chunks:
                  Math.ceil(
                    field.gridRef.widthCells / field.gridRef.chunkCells,
                  ) *
                  Math.ceil(
                    field.gridRef.heightCells / field.gridRef.chunkCells,
                  ),
                enabled: field.zones !== undefined,
                maxGridMB: field.gridMaxMB ?? null,
                lodDegraded: lodNotice !== undefined,
                ...(gridStrips === null ? {} : { strips: gridStrips }),
                ...(lodNotice === undefined
                  ? {}
                  : { lodWarning: lodNotice.message }),
              },
            }),
        ...(() => {
          const sprays = state.workOrders
            .filter(
              (order) =>
                order.fieldId === field.id &&
                order.operation === 'spray' &&
                order.status === 'complete' &&
                order.effectData?.kind === 'spray_field' &&
                typeof order.lastProgressTick === 'number',
            )
            .sort(
              (left, right) =>
                (right.lastProgressTick ?? 0) - (left.lastProgressTick ?? 0),
            )
            .slice(0, 12);
          if (sprays.length === 0) return {};
          return {
            sprayLog: sprays.map((order) => {
              const effect = order.effectData as Extract<
                NonNullable<typeof order.effectData>,
                { kind: 'spray_field' }
              >;
              const at = clockAtTick(order.lastProgressTick as number);
              return {
                orderId: order.id,
                productId: effect.productId,
                rateLPerAcre: effect.rateLPerAcre,
                modeOfAction: sprayModeOfAction(effect),
                yearIndex: at.yearIndex,
                day: at.day,
                ...(effect.tankMixIds !== undefined &&
                effect.tankMixIds.length > 0
                  ? { tankMixCount: effect.tankMixIds.length }
                  : {}),
                ...(effect.nozzleId === undefined
                  ? {}
                  : { nozzleId: effect.nozzleId }),
              };
            }),
          };
        })(),
        soilWaterBandMm: soilWaterBandMm === undefined ? null : soilWaterBandMm,
        soilTemperatureC: field.soil.temperatureC,
        gddAccrued: field.gddAccrued,
        ...(field.frostGuardOrdinal === undefined
          ? {}
          : {
              frostGuard: {
                ordinal: field.frostGuardOrdinal,
                yearIndex: Math.floor((field.frostGuardOrdinal - 1) / 365),
                day: ((field.frostGuardOrdinal - 1) % 365) + 1,
                survivalFactor: field.frostGuardSurvivalFactor ?? 1,
                armed: frostGuardActiveOn(
                  field.frostGuardOrdinal,
                  clock.yearIndex,
                  clock.day,
                ),
              },
            }),
        dayLengthHours: daylightHoursForRunDay(clock.day),
        latitudeDeg: DAYLIGHT_LATITUDE_DEG,
        ...(field.cropStand === undefined
          ? {}
          : {
              crop: {
                id: field.cropStand.cropId,
                stage: field.cropStand.stage,
                ...(field.cropStand.varietyId === undefined
                  ? {}
                  : { varietyId: field.cropStand.varietyId }),
              },
              baseTempC: field.cropStand.baseTempC,
              ...(field.cropStand.upperTempC === undefined
                ? {}
                : { upperTempC: field.cropStand.upperTempC }),
              ...(() => {
                const finalDay = publishedFinalPlantingDay(
                  field.cropStand.cropId,
                );
                return finalDay === undefined
                  ? {}
                  : { finalPlantingDay: finalDay };
              })(),
              ...(photoperiodResponseClassForStand(field.cropStand) ===
              'long_day'
                ? {
                    responseClass: 'long_day',
                    ...(field.cropStand.vernalizationIncluded === true ||
                    field.cropStand.cropId === 'winter_wheat'
                      ? {
                          vernalizationFraction: vernalizationFraction(
                            field.cropStand.vernalizationHours ?? 0,
                            WINTER_WHEAT_CHILLING_HOURS,
                          ),
                        }
                      : {}),
                  }
                : { responseClass: 'day_neutral' }),
              ...(sclerotiniaAffectsCrop(field.cropStand.cropId)
                ? (() => {
                    const pressure = sclerotiniaDiseasePressure({
                      infectionPressure: field.cropStand.infectionPressure,
                      leafWetnessHours: field.cropStand.leafWetnessHours,
                    });
                    return pressure > 0
                      ? { sclerotiniaPressurePct: Math.round(pressure * 100) }
                      : {};
                  })()
                : {}),
              ...(field.cropStand.gddTarget <= 0
                ? {}
                : {
                    gddCurve: {
                      targetGdd: field.cropStand.gddTarget,
                      accruedGdd: field.cropStand.gddAccrued,
                      dailyDemandGdd: CALIBRATED_DAILY_GDD,
                      dailyDemandBasis: 'flat-calibrated-rate' as const,
                      currentStage: field.cropStand.stage,
                      stages: (
                        Object.entries(STAGE_GDD_FRACTIONS) as [
                          string,
                          number,
                        ][]
                      ).map(([stage, fraction]) => ({
                        stage,
                        fraction,
                        gdd:
                          Math.round(
                            field.cropStand.gddTarget * fraction * 10,
                          ) / 10,
                      })),
                    },
                  }),
              ...(() => {
                const hold = stageHoldForStand(
                  field.cropStand,
                  field.cropStand.gddAccrued,
                  field.cropStand.gddTarget,
                  WINTER_WHEAT_CHILLING_HOURS,
                );
                return hold === undefined ? {} : { stageHold: hold };
              })(),
              ...(() => {
                const latest = field.cropStand.qualityHistory?.at(-1);
                if (latest === undefined) return {};
                const thermalQuality = (
                  latest as { readonly thermalQuality?: number }
                ).thermalQuality;
                if (
                  typeof thermalQuality !== 'number' ||
                  !Number.isFinite(thermalQuality)
                ) {
                  return {};
                }
                return {
                  heatQualityPct:
                    Math.round(
                      Math.max(0, Math.min(1, thermalQuality)) * 1000,
                    ) / 10,
                };
              })(),
              ...(photoperiodResponseClassForStand(field.cropStand) ===
              'long_day'
                ? {
                    photoperiodFactor: photoperiodFactor(
                      daylightHoursForRunDay(clock.day),
                      WINTER_WHEAT_CRITICAL_DAY_HOURS,
                      WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY,
                    ),
                  }
                : {}),
              standGddAccrued: field.cropStand.gddAccrued,
              frostHardinessC: frostHardinessForCrop(field.cropStand.cropId),
              gddFraction:
                field.cropStand.gddTarget > 0
                  ? Math.min(
                      1,
                      Math.max(
                        0,
                        field.cropStand.gddAccrued / field.cropStand.gddTarget,
                      ),
                    )
                  : 0,
              ...(field.cropStand.cropId === 'alfalfa'
                ? {
                    standAgeYears:
                      clock.yearIndex - field.cropStand.plantingYear + 1,
                    standAgeFactor: alfalfaStandAgeFactor(
                      clock.yearIndex - field.cropStand.plantingYear + 1,
                    ),
                    expectedCutsPerYear:
                      field.cropStand.valuation?.expectedCutsPerYear ?? null,
                    standLifeYears:
                      field.cropStand.valuation?.standLifeYears ?? null,
                    cutIndex: field.cropStand.cutIndex ?? 0,
                    forageStage:
                      field.cropStand.forageStage ??
                      alfalfaForageStageForGdd(
                        field.cropStand.gddAccrued,
                        field.cropStand.gddTarget,
                        field.cropStand.forageDormant ?? clock.day >= 330,
                      ),
                  }
                : {}),
              ...(field.cropStand.flowerCutting === undefined
                ? {}
                : (() => {
                    const requirement = handHarvestLabourRequirementForCrop(
                      field.cropStand.cropId,
                      field.acres,
                    );
                    const crewHours =
                      requirement === null
                        ? 0
                        : Math.round(
                            field.acres * requirement.hoursPerAcre * 100,
                          ) / 100;
                    return {
                      flowerCutting: {
                        cutsThisYear:
                          field.cropStand.flowerCutting.cutsThisYear,
                        expectedCutsPerYear:
                          field.cropStand.flowerCutting.expectedCutsPerYear,
                        gddToNextCut: Math.max(
                          0,
                          Math.round(
                            (field.cropStand.gddTarget *
                              STAGE_GDD_FRACTIONS.flowering -
                              field.cropStand.gddAccrued) *
                              10,
                          ) / 10,
                        ),
                        enablingTool: flowerCutNextEnablingTool(
                          state,
                          field.cropStand,
                          clock.day,
                          clock.yearIndex,
                        ),
                        ...(requirement === null
                          ? {}
                          : {
                              perCutLabour: {
                                crewSize: requirement.crewSize,
                                crewHours,
                                perHandHours:
                                  Math.round(
                                    (crewHours /
                                      Math.max(1, requirement.crewSize)) *
                                      100,
                                  ) / 100,
                                costCentsPerAcre: requirement.costCentsPerAcre,
                                costCents: Math.round(
                                  requirement.costCentsPerAcre * field.acres,
                                ),
                                enablingTool: 'manage_harvest',
                              },
                            }),
                      },
                    };
                  })()),
              ...(() => {
                const outlook = flowerOutlookFor(state, field);
                return outlook === null ? {} : { flowerOutlook: outlook };
              })(),
            }),
        ...(field.cropStand === undefined
          ? {}
          : (() => {
              const cropRow = boundObservationCatalog?.crops.crops.find(
                (candidate) => candidate.id === field.cropStand?.cropId,
              );
              const harvest = cropRow?.harvest as
                | {
                    readonly kind?: string;
                    readonly year_offset?: number;
                    readonly window?: {
                      readonly start: {
                        readonly month: number;
                        readonly day: number;
                      };
                      readonly end: {
                        readonly month: number;
                        readonly day: number;
                      };
                    };
                  }
                | undefined;
              if (harvest?.window === undefined) return {};
              const yearOffset = harvest.year_offset ?? 0;
              const plantingYear = field.cropStand?.plantingYear ?? 0;
              const startDayOfYear = runDayFromCalendarDate(
                harvest.window.start.month,
                harvest.window.start.day,
              );
              const endDayOfYear = runDayFromCalendarDate(
                harvest.window.end.month,
                harvest.window.end.day,
              );
              const harvestEndDay =
                endDayOfYear + yearOffset * DAYS_PER_CROP_YEAR;
              const runOffsetDays =
                (yearOffset + plantingYear) * DAYS_PER_CROP_YEAR;
              const runStartDay = startDayOfYear + runOffsetDays;
              const runEndDay = endDayOfYear + runOffsetDays;
              return {
                harvestWindow: {
                  kind: harvest.kind ?? 'date_range',
                  startMonth: harvest.window.start.month,
                  startDay: harvest.window.start.day,
                  endMonth: harvest.window.end.month,
                  endDay: harvest.window.end.day,
                  window: {
                    start: {
                      month: harvest.window.start.month,
                      day: harvest.window.start.day,
                    },
                    end: {
                      month: harvest.window.end.month,
                      day: harvest.window.end.day,
                    },
                  },
                  yearOffset,
                  runDays: { startDay: runStartDay, endDay: runEndDay },
                  enablingTool: 'harvest_field',
                },
                yearOffset,
                ...(harvestEndDay > DAYS_PER_CROP_YEAR
                  ? {
                      harvestHorizonNotice: {
                        code: 'HARVEST_OUTSIDE_HORIZON',
                        requiredAbsoluteDay: harvestEndDay,
                        enablingTool: 'season --days 730',
                      },
                    }
                  : {}),
              };
            })()),
        ...(field.tillageSystem === undefined
          ? {}
          : { tillageSystem: field.tillageSystem }),
        ...(field.tillageHistory === undefined
          ? {}
          : { tillageHistory: field.tillageHistory }),
        ...(field.compaction === undefined
          ? {}
          : {
              compaction: field.compaction,
              compactionSettlementUplift: compactionSettlementUplift({
                compaction: field.compaction,
                waterFilledPoreSpace: plantAvailableWaterFraction(field.soil),
                saturation: field.soil.saturation,
              }),
              compactionProjection: {
                compaction: field.compaction,
                band: (field.compaction >= 0.67
                  ? 'high'
                  : field.compaction >= 0.34
                    ? 'moderate'
                    : 'low') as 'low' | 'moderate' | 'high',
                yieldFactor:
                  Math.round(compactionYieldFactor(field.compaction) * 1000) /
                  1000,
                ...(field.lastTillageYearIndex === undefined
                  ? {}
                  : { lastTillageYearIndex: field.lastTillageYearIndex }),
                ...(field.lastTillageDay === undefined
                  ? {}
                  : { lastTillageDay: field.lastTillageDay }),
                basis: 'persisted-state' as const,
                settlementInput: true as const,
                enablingTool: 'get_soil_report',
              },
            }),
        ...(field.deepCompaction === undefined
          ? {}
          : { deepCompaction: field.deepCompaction }),
        ...(field.rootingDepthCm === undefined
          ? {}
          : { rootingDepthCm: field.rootingDepthCm }),
        deepCompactionLayer: deepCompactionLayerView(field),
        ...(field.soil.nitrateNitrogenKgHa === undefined
          ? {}
          : { soilNitrateKgHa: field.soil.nitrateNitrogenKgHa }),
        soilAmmoniumKgHa: field.soil.ammoniumNitrogenKgHa,
        activeOrganicNKgHa: field.soil.activeOrganicNitrogenKgHa,
        residueKgHa: Math.round((field.residueKgHa ?? 0) * 100) / 100,
        phosphorusStratification: field.phosphorusStratification ?? 0.2,
        soilMemoryMultiplier:
          Math.round(
            soilMemoryYieldFactor({
              ...(field.weedSeedbank === undefined
                ? {}
                : { weedSeedbank: field.weedSeedbank }),
              ...(field.herbicideCarryover === undefined
                ? {}
                : { herbicideCarryover: field.herbicideCarryover }),
              phosphorusStratification: field.phosphorusStratification ?? 0.2,
              ...(field.erosionLossKgHa === undefined
                ? {}
                : { erosionLossKgHa: field.erosionLossKgHa }),
              ...(field.cropStand?.soilLostKgHa === undefined
                ? {}
                : { soilLostKgHa: field.cropStand.soilLostKgHa }),
            }) * 10000,
          ) / 10000,
        ...(field.strawFate === undefined
          ? {}
          : { strawFate: field.strawFate }),
        ...(field.amendments === undefined
          ? {}
          : { amendmentCount: field.amendments.length }),
        ...(field.intercrop === undefined
          ? {}
          : {
              intercropCompanion: field.intercrop.companionId,
              intercrop: intercropSummaryFor(
                field,
                state,
                clock,
                seed ?? 'farmbench',
              ),
            }),
        ...(field.cropStand?.cropId === 'cover_mix'
          ? {
              coverMix: {
                forageKgHa:
                  field.forageKgHa ?? coverMixBiomassKgHa(field.cropStand),
                stage: coverMixStageForStand(field.cropStand, clock.day),
                gddAccrued: field.cropStand.gddAccrued,
                gddTarget: field.cropStand.gddTarget,
                gddFraction:
                  Math.round(coverMixGddFraction(field.cropStand) * 1000) /
                  1000,
                seededYearIndex: field.cropStand.plantingYear,
                seededDay: field.cropStand.plantingDay,
                seedSet:
                  field.cropStand.stage === 'mature' ||
                  coverMixGddFraction(field.cropStand) >= 1,
                frostThresholdC: frostHardinessForCrop('cover_mix'),
                frostRisk:
                  weatherView.tMinC <= frostHardinessForCrop('cover_mix'),
                nextTool: 'terminate_crop',
                serviceCreditCents: Math.round(
                  (coverMixRow().soil_service_credit_cents_ac ?? 0) *
                    field.acres,
                ),
                terminationWindow: {
                  season: 'spring',
                  startDay: 60,
                  endDay: 151,
                },
              },
            }
          : {}),
        soilClass: field.soilClass,
        soilClassMultiplier:
          Math.round(soilClassYieldMultiplier(field.soilClass) * 10000) / 10000,
        evidenceStatus: 'provisional' as const,
        ...(field.stoneLoad === undefined
          ? {}
          : { stoneLoad: field.stoneLoad }),
        ...(field.stoneLoad === undefined
          ? {}
          : (() => {
              const cropId = representativeFieldStand(field)?.cropId;
              const afterPick = Math.max(0, Math.min(3, field.stoneLoad) - 1);
              return {
                stoneCeiling: stoneCeilingByCrop(cropId),
                stoneBruiseRiskPct: stoneBruiseRiskPct(field.stoneLoad, cropId),
                stoneBruiseDockageShare: stoneBruiseDockagePct(field.stoneLoad),
                stoneStrikeOddsPct:
                  Math.round(stoneDamageProbability(field.stoneLoad) * 1000) /
                  10,
                stoneAfterPick: afterPick,
                stoneBruiseRiskAfterPickPct: stoneBruiseRiskPct(
                  afterPick,
                  cropId,
                ),
                // Discoverable pick hint: a text-only agent can link the
                // stone-risk read to the work-order operation and the machine
                // capability the pass needs.
                stonePick: {
                  enablingTool: 'start_work_order',
                  operation: 'stone_pick',
                  requiredMachineCapability: 'stone_pick',
                  requiredMachineKind: 'stone_picker',
                  machineOwned: state.machinery.machines.some(
                    (machine) => machine.equipmentId === 'stone_picker',
                  ),
                  picksOneLoadClass: true,
                },
              };
            })()),
        ...(field.plantBackUntilDay === undefined
          ? {}
          : {
              plantBackUntilDay: field.plantBackUntilDay,
              plantBackDaysRemaining:
                field.plantBackUntilYear === undefined
                  ? null
                  : (field.plantBackUntilYear - clock.yearIndex) * 365 +
                    field.plantBackUntilDay -
                    clock.day,
              ...(field.plantBackUntilYear === undefined
                ? {}
                : { plantBackUntilYear: field.plantBackUntilYear }),
            }),
        ...(field.cropQuality?.blightPressure === undefined &&
        field.cropQuality?.peakBlightPressure === undefined
          ? {}
          : {
              ...(field.cropQuality?.blightPressure === undefined
                ? {}
                : { blightPressure: field.cropQuality.blightPressure }),
              ...(field.cropQuality?.peakBlightPressure === undefined
                ? {}
                : {
                    peakBlightPressure: field.cropQuality.peakBlightPressure,
                  }),
              ...(field.cropQuality?.peakBlightDay === undefined
                ? {}
                : { peakBlightDay: field.cropQuality.peakBlightDay }),
            }),
        ...(field.cropStand?.cropId === 'potato'
          ? (() => {
              const stand = field.cropStand;
              if (stand === undefined) return {};
              let accrued = 0;
              let maturityOrdinal: number | null = null;
              for (const record of stand.qualityHistory ?? []) {
                accrued += record.growthGdd ?? 0;
                if (accrued >= stand.gddTarget * 0.95) {
                  maturityOrdinal = record.yearIndex * 365 + record.day;
                  break;
                }
              }
              const daysDelayed =
                maturityOrdinal === null
                  ? 0
                  : Math.max(
                      0,
                      clock.yearIndex * 365 + clock.day - maturityOrdinal,
                    );
              const forecast = potatoFieldCureForecast({
                soilTempC: field.soil.temperatureC,
                daysDelayed,
                blightPressure:
                  field.cropQuality?.peakBlightPressure ??
                  field.cropQuality?.blightPressure ??
                  Math.max(0, 1 - stand.cumulativeQuality),
                cumulativeQuality: stand.cumulativeQuality,
                ...(field.stoneLoad === undefined
                  ? {}
                  : { stoneLoad: field.stoneLoad }),
              });
              return {
                cureForecast: {
                  ...forecast,
                  ...(forecast.gradeRisk
                    ? {
                        enablingTools: ['harvest_field', 'store_root_crop'],
                      }
                    : {}),
                },
              };
            })()
          : {}),
        waterFilledPoreSpace:
          Math.round(waterFilledPoreSpace(field.soil) * 1000) / 1000,
        saturationBand:
          waterFilledPoreSpace(field.soil) >= 0.8
            ? 'saturated'
            : waterFilledPoreSpace(field.soil) >= WATERLOGGING_ONSET_WFPS
              ? 'wet'
              : waterFilledPoreSpace(field.soil) >= 0.35
                ? 'field capacity'
                : 'recharging',
        pondDepthMm:
          Math.round(
            (field.drainage?.pondDepthMm ??
              Math.max(
                0,
                waterFilledPoreSpace(field.soil) - WATERLOGGING_ONSET_WFPS,
              ) * saturationWaterMm(field.soil)) * 10,
          ) / 10,
        ...(field.drainage?.pondDepthMm === undefined
          ? {}
          : { pondedMm: field.drainage.pondDepthMm }),
        ...(() => {
          const burstUntilDay = (field as { readonly burstUntilDay?: number })
            .burstUntilDay;
          return typeof burstUntilDay !== 'number'
            ? {}
            : {
                burstUntilDay,
                burstRepairDaysRemaining: Math.max(
                  0,
                  burstUntilDay - clock.day,
                ),
                burstRepairEnablingTool: 'repair_burst_pipe',
              };
        })(),
        trafficabilityReason: fieldTrafficabilityReason(state, field),
        ...(() => {
          const wearContext = {
            waterFraction:
              field.soil.fieldCapacityMm > 0
                ? field.soil.waterMm / field.soil.fieldCapacityMm
                : undefined,
            plantAvailableWaterFraction: plantAvailableWaterFraction(
              field.soil,
            ),
            temperatureC: field.soil.temperatureC,
            trafficabilityReason: fieldTrafficabilityReason(state, field),
          };
          return {
            workWearMultiplier: weatherWearMultiplier(wearContext),
            terrainFuelUpliftPct: Math.round(
              terrainFuelUplift(wearContext) * 100,
            ),
          };
        })(),
        pendingSoilTest: (() => {
          const pending = (field.soilTests ?? [])
            .filter((test) => !soilTestResultAvailable(test, clock))
            .sort(
              (left, right) =>
                left.availableAt.yearIndex * 365 +
                left.availableAt.day -
                (right.availableAt.yearIndex * 365 + right.availableAt.day),
            );
          const next = pending[0];
          if (next === undefined) return undefined;
          return {
            testId: next.id,
            availableYearIndex: next.availableAt.yearIndex,
            availableDay: next.availableAt.day,
            daysUntilAvailable: Math.max(
              0,
              next.availableAt.yearIndex * 365 +
                next.availableAt.day -
                (clock.yearIndex * 365 + clock.day),
            ),
            ...(next.zoneId === undefined ? {} : { zoneId: next.zoneId }),
          };
        })(),
        weedRisk: (() => {
          const seedbank = field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK;
          const stage = weedStageFromSeedbank(seedbank);
          const carryover = field.herbicideCarryover ?? 0;
          const resistance = fieldMoaResistance(state.workOrders, field.id);
          const alerts: {
            code: string;
            detail: string;
            enablingTool: string;
          }[] = [];
          if (seedbank >= 0.5) {
            alerts.push({
              code: 'WEED_SEEDBANK_HIGH',
              detail: `seedbank ${seedbank.toFixed(2)} reached the ${stage} stage`,
              enablingTool: 'scout_field',
            });
          }
          if (resistance >= RESISTANCE_SPRAY_GATE) {
            alerts.push({
              code: 'WEED_RESISTANCE_LIMIT',
              detail: `same-mode resistance ${resistance.toFixed(2)} blocks another spray`,
              enablingTool: 'scout_field',
            });
          } else if (resistance >= 0.5) {
            alerts.push({
              code: 'WEED_RESISTANCE_BUILDING',
              detail: `same-mode resistance ${resistance.toFixed(2)} is approaching the spray gate`,
              enablingTool: 'scout_field',
            });
          }
          if (carryover >= 0.4) {
            alerts.push({
              code: 'HERBICIDE_CARRYOVER_HIGH',
              detail: `herbicide carryover ${carryover.toFixed(2)} may injure the following crop`,
              enablingTool: 'get_field_status',
            });
          }
          const mechanicalResistance = mechanicalResistanceView(state, field);
          return {
            seedbank,
            stage,
            carryover,
            resistance,
            projection: projectWeedSeedbank({
              initial: seedbank,
              seasons: 3,
              escapesPerSeason: 1,
              controlsPerSeason: 0,
            }),
            projectionBasis: weedSeedbankProjectionBasis({
              seasons: 3,
              escapesPerSeason: 1,
              controlsPerSeason: 0,
            }),
            ...(mechanicalResistance === undefined
              ? {}
              : { mechanicalResistance }),
            alerts,
            advisory: true,
          };
        })(),
        crustIncident: (() => {
          const accumulator = crustLossAccumulatorFor(field.cropStand);
          if (!accumulator.lossPosted && accumulator.lossCount <= 0) {
            return undefined;
          }
          return {
            ...crustIncidentView(accumulator),
            rain48hMm: accumulator.rain48hMm,
          };
        })(),
        trafficabilityMaxWfps: TRAFFICABILITY_MAX_WFPS,
        trafficabilityMaxWaterFraction:
          TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
        ...(irrigationAdvice === undefined ? {} : { irrigationAdvice }),
        ...(phiClock === undefined ? {} : { phiClock }),
        ...(() => {
          const records = field.scoutingHistory ?? [];
          if (records.length === 0) return { lastScouting: null };
          const ordinal = (row: { yearIndex: number; day: number }) =>
            row.yearIndex * DAYS_PER_CROP_YEAR + row.day;
          const last = records.reduce((left, right) =>
            ordinal(right) > ordinal(left) ? right : left,
          );
          return {
            lastScouting: {
              yearIndex: last.yearIndex,
              day: last.day,
              ...(last.focus === undefined ? {} : { focus: last.focus }),
              pressure: last.pressure,
              uncertainty: last.uncertainty,
              source: last.source,
              ageDays: Math.max(
                0,
                clock.yearIndex * DAYS_PER_CROP_YEAR +
                  clock.day -
                  ordinal(last),
              ),
            },
          };
        })(),
        ...(() => {
          const stage = weedStageFromSeedbank(
            field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK,
          );
          const rowSpacingM = field.zones?.find(
            (zone) => zone.rowSpacingM !== undefined,
          )?.rowSpacingM;
          const cropId = field.cropStand?.cropId;
          const injury = weedPassTimingOutcome({
            ...(field.cropStand?.stage === undefined
              ? {}
              : { cropStage: field.cropStand.stage }),
            ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
          });
          return {
            weedStage: stage,
            // A bounded stage band, never the hidden raw seedbank value.
            weedPressure:
              stage === 'small' ? 0.25 : stage === 'medium' ? 0.6 : 0.9,
            ...(cropId === undefined ? {} : { rowCrop: isRowCrop(cropId) }),
            ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
            hoeInjuryRisk: injury.injuryPct,
            ...(stage === 'large'
              ? {}
              : {
                  weedControl: {
                    nextEnablingTool: 'start_work_order',
                    activationTool: 'activate_work_order',
                  },
                }),
          };
        })(),
        ...(() => {
          const standLoss = field.cropStand?.soilLostKgHa;
          const fieldLoss = field.erosionLossKgHa;
          const soilLost = standLoss ?? fieldLoss;
          return soilLost === undefined
            ? { erosionReported: false as const }
            : {
                soilLostKgHa: soilLost,
                erosionReported: true as const,
                ...(standLoss === undefined
                  ? {}
                  : { standSoilLostKgHa: standLoss }),
                ...(fieldLoss === undefined
                  ? {}
                  : { fieldErosionLossKgHa: fieldLoss }),
              };
        })(),
        ...(() => {
          const runoff = runoffForField({
            field,
            precipMm: runoffDepthForEvent({ precipMm: weatherView.precipMm }),
          });
          return {
            runoffPKgHa: Math.round(runoff.phosphorusKgHa * 100) / 100,
            runoffKKgHa: Math.round(runoff.potassiumKgHa * 100) / 100,
            ...(field.lastNightlySoilLoss === undefined
              ? {}
              : { lastNightlySoilLoss: field.lastNightlySoilLoss }),
          };
        })(),
        tileInstalled: field.drainage?.tileInstalled ?? false,
        ...(field.drainage?.tileInstalled === true || !(field.acres > 0)
          ? {}
          : {
              tileInstallPreview: {
                costCents: tileInstallationCostCents(
                  field.acres,
                  DEFAULT_TILE_SYSTEM,
                ),
                drainageCoefficientMmPerDay:
                  DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
                enablingTool: 'install_tile',
                enablingArgs: { fieldId: field.id },
              },
            }),
        ...(field.drainage?.tileBlowout === undefined
          ? {}
          : { tileBlowout: field.drainage.tileBlowout }),
        ...(field.drainage?.tileBlowoutDetail === undefined
          ? {}
          : { tileBlowoutDetail: field.drainage.tileBlowoutDetail }),
        tileConditionPct: Math.round(
          (field.drainage?.tileCondition ?? 1) * 100,
        ),
        effectiveDrainageMmPerDay:
          field.drainage === undefined
            ? 0
            : Math.round(
                effectiveDrainageCoefficientMmPerDay(
                  field.drainage,
                  clock.day,
                ) * 10,
              ) / 10,
        waterwayConditionPct: Math.round(
          (field.drainage?.waterwayCondition ?? 1) * 100,
        ),
        ...(field.drainage === undefined
          ? {}
          : {
              waterwayFraction: field.drainage.waterwayFraction,
              wetSpotFraction: field.drainage.wetSpotFraction,
              ...(field.drainage.outletSetDay === undefined
                ? {}
                : { outletSetDay: field.drainage.outletSetDay }),
            }),
        ...(field.drainage?.outletBlocked === undefined
          ? {}
          : { outletBlocked: field.drainage.outletBlocked }),
        ...(field.drainage?.outletControl === undefined
          ? {}
          : { outletControl: field.drainage.outletControl }),
        ...(field.lime?.status === undefined
          ? {}
          : { limeStatus: field.lime.status }),
        rainMmLast24h: (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
        rainMmLast48h: (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0,
        seasonPrecipMm:
          (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
        seasonAnchorGapMm:
          Math.round(
            amesPrecipitationAnchorGapForSeason(
              (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
              clock.day,
            ) * 10,
          ) / 10,
        amesAnchorGapMm:
          Math.round(
            amesAnchorGapForSeason(
              (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
              clock.day,
            ) * 10,
          ) / 10,
        anchorBasis: 'live-normal-805mm' as const,
        solarMjToday: weatherView.solarMj,
        soilTexture: field.soil.texture,
        fieldCapacityMm: field.soil.fieldCapacityMm,
        wiltingPointMm: field.soil.wiltingPointMm,
        ...(field.pivotUniformityPct === undefined
          ? {}
          : (() => {
              const pivot = pivotUniformityFactor(field.pivotUniformityPct);
              return {
                pivotUniformityPct: field.pivotUniformityPct,
                pivotUniformityFactor: pivot.factor,
                pivotClogged: pivot.clogged,
              };
            })()),
        hydraulicConductivityMmPerHour:
          Math.round(
            hydraulicConductivityMmPerHour(
              field.soil.texture,
              field.soil.organicMatterPct,
            ) * 1000,
          ) / 1000,
        infiltrationCapacityMmPerHour:
          Math.round(
            infiltrationCapacityMm(
              field.soil.texture,
              field.soil.organicMatterPct,
            ) * 1000,
          ) / 1000,
        ...(() => {
          const soil = field.soil;
          const settled = soil.lastProcessFlux;
          const dailyScale =
            settled === undefined
              ? 1
              : 24 / Math.max(0.25, settled.hours ?? 24);
          const denitrificationKgHa =
            settled === undefined
              ? dailyDenitrificationLossKgHa({
                  nitrateNitrogenKgHa: soil.nitrateNitrogenKgHa,
                  soilTemperatureC: soil.temperatureC,
                  waterFilledPoreSpace: waterFilledPoreSpace(soil),
                })
              : settled.denitrificationKgHa * dailyScale;
          const drainageMm =
            settled === undefined
              ? field.drainage === undefined
                ? Math.max(
                    0,
                    (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
                  )
                : effectiveDrainageCoefficientMmPerDay(
                    field.drainage,
                    clock.day,
                  )
              : settled.drainageMm;
          const leachingKgHa =
            settled === undefined
              ? nitrateLeachingKgHa({
                  nitrateNitrogenKgHa: Math.max(0, soil.nitrateNitrogenKgHa),
                  drainageMm,
                  denitrificationKgHa,
                })
              : settled.leachingKgHa * dailyScale;
          return {
            leachingKgHa: Math.round(leachingKgHa * 1000) / 1000,
            nitrogenProcessFlux: {
              mineralizationKgHa:
                Math.round(
                  (settled === undefined
                    ? dailyNitrogenMineralizationKgHa({
                        activeOrganicNitrogenKgHa:
                          soil.activeOrganicNitrogenKgHa,
                        soilTemperatureC: soil.temperatureC,
                        waterContent: soil.waterMm / 1000,
                        wiltingPoint: soil.wiltingPointMm / 1000,
                        fieldCapacity: soil.fieldCapacityMm / 1000,
                        saturation: soil.saturation,
                      })
                    : settled.mineralizationKgHa * dailyScale) * 1000,
                ) / 1000,
              denitrificationKgHa:
                Math.round(denitrificationKgHa * 1000) / 1000,
              leachingKgHa: Math.round(leachingKgHa * 1000) / 1000,
            },
          };
        })(),
        ...(field.greenhouseClimate === undefined
          ? {}
          : (() => {
              const climate = field.greenhouseClimate;
              const weatherSeed = seed ?? 'farmbench';
              const weather =
                weatherForStateRead({
                  seed: weatherSeed,
                  climate: state.climate,
                  yearIndex: clock.yearIndex,
                  day: clock.day,
                  events: state.events,
                  tick: clock.ticks,
                  ...(climateCatalog === undefined ? {} : { climateCatalog }),
                }) ?? dailyWeather(weatherSeed, clock.day);
              const coverShare =
                field.protectedStructure === undefined
                  ? 1
                  : protectedCoverShare(field);
              const diseaseFactor =
                1 +
                (greenhouseSettlementDiseaseFactor(
                  weatherSeed,
                  clock.day,
                  climate,
                  weather,
                ) -
                  1) *
                  coverShare;
              return {
                greenhouse: {
                  humidityPct: climate.humidityPct,
                  mode: climate.mode,
                  setpointC: climate.setpointC,
                  targetHumidityPct: climate.targetHumidityPct ?? 70,
                  degreeHours: climate.degreeHours,
                  stickyCount: climate.stickyCount,
                  beneficialReleases: climate.beneficialReleases,
                  fault: climate.fault ?? null,
                  energyRateCentsPerNight: greenhouseEnergyRateForDay(
                    weatherSeed,
                    clock.day,
                    climate,
                    weather,
                  ),
                  diseaseFactor,
                  enablingTool:
                    climate.stickyCount >= STICKY_PEST_ALERT_THRESHOLD
                      ? 'manage_greenhouse action=beneficials'
                      : 'manage_greenhouse action=climate',
                },
              };
            })()),
        sprayStop: (() => {
          const window = assessWorkWindow(state, field.trafficable);
          const sprayCropId = representativeFieldStand(field)?.cropId;
          const drift = sprayDriftDecision({
            risk: driftComplaintRisk(
              state,
              {
                windMs: weatherView.windMs,
                windDirectionDeg: weatherView.windDirectionDeg,
              },
              sprayCropId,
              0,
              publishedFieldWeatherForField(field).locationM,
            ),
          });
          const labeledProducts = labeledProtectionProductsForCrop(
            sprayCropId ?? '',
          )
            .map((productId) => CROP_PROTECTION_LABELS[productId])
            .filter(
              (label): label is NonNullable<typeof label> =>
                label !== undefined,
            );
          const rainfastHours = Math.max(
            0,
            ...labeledProducts.map((label) => label.rainfastHours ?? 0),
          );
          const hoursSinceRain = dryHoursSinceRainFor({
            seed: seed ?? state.runConfig?.weatherSeed ?? 'farmbench',
            fieldId: field.id,
            day: clock.day,
            profile: fieldWeatherProfileForField(field),
          });
          const requiredBufferM = Math.max(
            0,
            ...labeledProducts.map((label) => label.bufferM ?? 0),
          );
          const windCapsMs = labeledProducts
            .map((label) => label.maxWindMs)
            .filter((value) => Number.isFinite(value));
          const windCapMs =
            windCapsMs.length === 0 ? undefined : Math.min(...windCapsMs);
          return {
            workWindowStatus: window.spray.status,
            workWindowCode: window.spray.code,
            enablingTool: window.spray.enablingTool ?? 'manage_work_windows',
            ...(windCapMs === undefined
              ? {}
              : {
                  windGate: {
                    capMs: windCapMs,
                    nowMs: weatherView.windMs,
                    headroomMs:
                      Math.round((windCapMs - weatherView.windMs) * 10) / 10,
                    exceeded: weatherView.windMs > windCapMs,
                    basis:
                      'lowest maxWindMs among the labeled products for this crop',
                  },
                }),
            driftBand: {
              risk: drift.risk,
              tolerance: drift.tolerance,
              band:
                drift.risk <= drift.tolerance * 0.5
                  ? ('low' as const)
                  : drift.risk <= drift.tolerance
                    ? ('moderate' as const)
                    : ('high' as const),
              requiredBufferM,
              enablingTool: 'get_drift_risk',
            },
            rainfastHours,
            hoursSinceRain,
            ...(seed === undefined
              ? {}
              : {
                  // Tomorrow's band beside the spray verdict, so a hold can be
                  // read against the uncertainty instead of a point value.
                  forecastBand: forecastBandDay({
                    seed,
                    targetDay: Math.min(365, clock.day + 1),
                    horizonDays: Math.min(365, clock.day + 1) - clock.day,
                    issuedDay: clock.day,
                    sensorMultiplier: forecastSensorMultiplier,
                    field: {
                      fieldId: field.id,
                      yearIndex: clock.yearIndex,
                      ...(state.climate === undefined
                        ? {}
                        : { climate: state.climate }),
                      ...(climateCatalog === undefined
                        ? {}
                        : { climateCatalog }),
                    },
                  }),
                }),
            ...(drift.proceed
              ? {}
              : {
                  driftDecision: {
                    proceed: false,
                    code: drift.code ?? 'DRIFT_RISK_EXCEEDED',
                    risk: drift.risk,
                    tolerance: drift.tolerance,
                    enablingTool: 'get_drift_risk',
                  },
                }),
          };
        })(),
        ...(() => {
          const profile = publishedFieldWeatherForField(field);
          return {
            locationM: { xM: profile.locationM.xM, yM: profile.locationM.yM },
            microclimate: {
              relativeElevationM: profile.relativeElevationM,
              frostPocketOffsetC: profile.frostPocketOffsetC,
              drydownRatePctPerDay: profile.drydownRatePctPerDay,
              hailRiskMultiplier: profile.hailRiskMultiplier,
              explicit: profile.explicit,
            },
          };
        })(),
        ...(() => {
          if (seed === undefined) return {};
          const profile = fieldWeatherProfileForField(field);
          const settled = weatherForField({
            seed,
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: clock.yearIndex,
            day: clock.day,
            fieldId: field.id,
            profile,
            events: state.events,
            tick: clock.ticks,
          });
          const forecast = forecastWeatherWithConfidence(
            seed,
            clock.day,
            0,
            clock.day,
            {
              fieldId: field.id,
              profile,
              ...(state.climate === undefined
                ? {}
                : { climate: state.climate }),
              yearIndex: clock.yearIndex,
              events: state.events,
              tick: clock.ticks,
            },
          );
          const point = forecast.point;
          const convectiveCell = convectiveCellForDay(seed, clock.day);
          const location = profile.locationM;
          const distanceKm =
            location === undefined
              ? undefined
              : Math.hypot(
                  location.xM - convectiveCell.xM,
                  location.yM - convectiveCell.yM,
                ) / 1000;
          return {
            weatherOutlook: {
              fieldId: field.id,
              day: clock.day,
              settled: {
                tMinC: settled.tMinC,
                tMaxC: settled.tMaxC,
                precipMm: settled.precipMm,
                relativeHumidityPct: settled.relativeHumidityPct,
              },
              forecast: {
                basis: FORECAST_ADVISORY_BASIS,
                settlementInput: false as const,
                tMinC: point.tMinC,
                tMaxC: point.tMaxC,
                precipMm: point.precipMm,
                relativeHumidityPct: point.relativeHumidityPct,
                // The point values above are the band's p50; every decision
                // reads this band, never a bare point.
                band: publishedForecastBand(forecast, forecastSensorMultiplier),
              },
              convectiveCellIntensity:
                Math.round(convectiveCell.intensity * 1000) / 1000,
              ...(distanceKm === undefined
                ? {}
                : {
                    convectiveCorrelation:
                      Math.round(convectiveRainCorrelation(distanceKm) * 1000) /
                      1000,
                  }),
              enablingTool: 'get_weather_forecast',
            },
          };
        })(),
        ...(() => {
          const stand = field.cropStand;
          if (stand === undefined) return {};
          return {
            ...(stand.crustLossPct === undefined
              ? {}
              : { crustLossPct: stand.crustLossPct }),
            ...(stand.emergedPlantsPerAcre === undefined
              ? {}
              : { emergedPlantsPerAcre: stand.emergedPlantsPerAcre }),
            ...(stand.replantRecommended === undefined
              ? {}
              : { replantRecommended: stand.replantRecommended }),
            ...(stand.leafWetnessHours === undefined
              ? {}
              : { leafWetnessHours: stand.leafWetnessHours }),
            ...(stand.infectionPressure === undefined
              ? {}
              : { infectionPressure: stand.infectionPressure }),
            ...(stand.hailDamagePct === undefined
              ? {}
              : {
                  hailDamagePct: stand.hailDamagePct,
                  hailDamageBand:
                    stand.hailDamagePct <= 0
                      ? ('none' as const)
                      : stand.hailDamagePct >= 0.35
                        ? ('severe' as const)
                        : stand.hailDamagePct >= 0.2
                          ? ('moderate' as const)
                          : ('light' as const),
                }),
            ...(stand.frostDamagePct === undefined
              ? {}
              : { frostDamagePct: stand.frostDamagePct }),
            ...(stand.floweringHotDays === undefined
              ? {}
              : { floweringHotDays: stand.floweringHotDays }),
            ...(() => {
              const projection = floweringProjectionFor(field, state, seed);
              if (projection === undefined) {
                return stand.predictedFloweringDay === undefined
                  ? {}
                  : { predictedFloweringDay: stand.predictedFloweringDay };
              }
              return {
                predictedFloweringDay: projection.predictedFloweringDay,
                floweringProjection: projection,
              };
            })(),
            // Projected maturity vs the published fall frost window, so the
            // field payload carries the frost-escape margin instead of making
            // the desk re-derive it.
            ...(() => {
              if (
                !Number.isFinite(stand.plantingDay) ||
                stand.plantingDay < 1 ||
                stand.plantingDay > 365 ||
                !Number.isFinite(stand.gddTarget) ||
                stand.gddTarget <= 0
              ) {
                return {};
              }
              const profile = publishedFieldWeatherForField(field);
              const projection = frostEscapeProjectionFor({
                plantingDay: stand.plantingDay,
                gddTarget: stand.gddTarget,
                frostDay: DEFAULT_FROST_DAY,
                frostPocketOffsetC: profile.frostPocketOffsetC,
                mature: stand.stage === 'mature',
              });
              return {
                frostEscape: {
                  ...projection,
                  basis: 'advisory-projection' as const,
                  settlementInput: false as const,
                },
              };
            })(),
            ...(stand.waterStressKyStage === undefined
              ? {}
              : { waterStressKyStage: stand.waterStressKyStage }),
            ...(() => {
              const ky = waterStressKyDiagnostics({
                cropId: stand.cropId,
                stage: stand.stage,
              });
              return {
                waterStressKy: ky.ky,
                kyStageFallback: ky.kyStageFallback,
              };
            })(),
            ...(() => {
              const demand = weatherView.et0Mm;
              const factor = stand.etDeficitFactor;
              return {
                etDemandMm: Math.round(demand * 10) / 10,
                etPotentialMm: Math.round(demand * 10) / 10,
                ...(factor === undefined
                  ? { etActualMm: null, etDeficitMm: null }
                  : {
                      etActualMm: Math.round(demand * factor * 1000) / 1000,
                      etDeficitMm:
                        Math.round(demand * (1 - factor) * 1000) / 1000,
                    }),
              };
            })(),
            ...(stand.deathCause === 'hail' ||
            Math.max(0, stand.hailDamagePct ?? 0) >= 0.35
              ? { hailReplantRecommended: true }
              : {}),
            ...(stand.etDeficitFactor === undefined
              ? {}
              : { etDeficitFactor: stand.etDeficitFactor }),
            ...(stand.targetPlantsPerAcre === undefined
              ? {}
              : { targetPlantsPerAcre: stand.targetPlantsPerAcre }),
            ...(stand.soilNutrientUptakeKgHa === undefined
              ? {}
              : {
                  nutrientUptakeKgHa: {
                    nitrogenKgHa: stand.soilNutrientUptakeKgHa.nitrogenKgHa,
                    phosphorusKgHa: stand.soilNutrientUptakeKgHa.phosphorusKgHa,
                    potassiumKgHa: stand.soilNutrientUptakeKgHa.potassiumKgHa,
                  },
                }),
          };
        })(),
        nectarWindow: fieldNectarWindow(field, clock),
        ...(() => {
          const explain = harvestExplainView(field, state, seed);
          return explain === undefined ? {} : { explain };
        })(),
        ...(() => {
          const readout = vernalizationReadout(
            field.cropStand ?? representativeFieldStand(field),
          );
          return readout === undefined ? {} : { vernalization: readout };
        })(),
        drainageRetention: drainageRetentionReadout(field, clock),
        ...(() => {
          const readout = populationBonusSplitReadout(field);
          return readout === undefined ? {} : { populationBonusSplit: readout };
        })(),
        driftGeometry: driftGeometryReadout(state, field, weatherView),
        ...(notReported.length > 0 ? { notReported } : {}),
      };
    })
    .sort(byId);
}

/** Days (rounded up) covered by a tick countdown; one day is four phases. */
export { withdrawalDaysRemaining };

// @lat: [[tools#Agent tools#Observations]]
/**
 * Active treatment withdrawal clocks for one herd, longest first, with the causing
 * treatment. It never decides whether a sale is allowed; the sale gate does.
 */
export function herdWithdrawalClocks(
  herd: HerdState,
  currentTick: number,
): readonly {
  readonly treatmentId: string;
  readonly product: string;
  readonly startedTick: number;
  readonly withdrawalUntilTick: number;
  readonly ticksRemaining: number;
  readonly daysRemaining: number;
  readonly animalIds?: readonly string[];
}[] {
  return (herd.treatments ?? [])
    .map((treatment) => {
      const ticksRemaining = withdrawalTicksRemaining(treatment, currentTick);
      return {
        treatmentId: treatment.id,
        product: treatment.product,
        startedTick: treatment.startedTick,
        withdrawalUntilTick: treatment.startedTick + treatment.withdrawalTicks,
        ticksRemaining,
        daysRemaining: withdrawalDaysRemaining(ticksRemaining),
        ...(treatment.animalIds === undefined
          ? {}
          : { animalIds: treatment.animalIds }),
      };
    })
    .filter((clock) => clock.ticksRemaining > 0)
    .sort(
      (left, right) =>
        right.ticksRemaining - left.ticksRemaining ||
        compareCodeUnits(left.treatmentId, right.treatmentId),
    );
}

// @lat: [[livestock#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
/**
 * Names the treatment behind a withdrawal refusal. The countdown is passed in
 * from the sale gate/observation, never recomputed here.
 */
export function withdrawalCauseView(
  herd: HerdState,
  ticksRemaining: number,
  treatmentId: string | null | undefined,
): {
  readonly treatmentId: string | null;
  readonly product: string | null;
  readonly ticksRemaining: number;
  readonly daysRemaining: number;
} {
  const treatments = herd.treatments ?? [];
  const treatment =
    treatmentId === null || treatmentId === undefined
      ? undefined
      : treatments.find((record) => record.id === treatmentId);
  return {
    treatmentId: treatment?.id ?? null,
    product: treatment?.product ?? null,
    ticksRemaining,
    daysRemaining: withdrawalDaysRemaining(ticksRemaining),
  };
}

/** Structured poultry batch rows copied from the herd's lifecycle seam. */
function poultryBatchViews(
  batches: readonly NonNullable<HerdState['poultryCycle']>['batches'][number][],
): readonly PoultryBatchView[] {
  return batches
    .map((batch) => ({
      id: batch.id,
      kind: batch.kind,
      phase: batch.phase,
      eggsSet: batch.eggsSet,
      hatched: batch.hatched,
      birdCount: batch.birdCount,
      ...(batch.setYearIndex === undefined
        ? {}
        : { setYearIndex: batch.setYearIndex }),
      ...(batch.setDay === undefined ? {} : { setDay: batch.setDay }),
      ...(batch.hatchYearIndex === undefined
        ? {}
        : { hatchYearIndex: batch.hatchYearIndex }),
      ...(batch.hatchDay === undefined ? {} : { hatchDay: batch.hatchDay }),
      ...(batch.placementYearIndex === undefined
        ? {}
        : { placementYearIndex: batch.placementYearIndex }),
      ...(batch.placementDay === undefined
        ? {}
        : { placementDay: batch.placementDay }),
      ...(batch.photoperiodHours === undefined
        ? {}
        : { photoperiodHours: batch.photoperiodHours }),
      ...(batch.moltYearIndex === undefined
        ? {}
        : { moltYearIndex: batch.moltYearIndex }),
      ...(batch.moltDay === undefined ? {} : { moltDay: batch.moltDay }),
      ...(batch.shellQualityPct === undefined
        ? {}
        : { shellQualityPct: batch.shellQualityPct }),
    }))
    .sort((left, right) => compareCodeUnits(left.id, right.id));
}

/**
 * Typed herd detail projection (P-04-1): copies only fields already present
 * on the herd observation, so absent source fields stay absent.
 */
export function herdDetailView(herd: HerdObservation): HerdDetailView {
  return {
    id: herd.id,
    speciesId: herd.speciesId,
    head: herd.head,
    ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
    ...(herd.daysSinceBirth === undefined
      ? {}
      : { daysSinceBirth: herd.daysSinceBirth }),
    ...(herd.cullClass === undefined ? {} : { cullClass: herd.cullClass }),
    ...(herd.monthsLate === undefined ? {} : { monthsLate: herd.monthsLate }),
    ...(herd.cullReason === undefined ? {} : { cullReason: herd.cullReason }),
    ...(herd.cullQuoteCentsPerHead === undefined
      ? {}
      : { cullQuoteCentsPerHead: herd.cullQuoteCentsPerHead }),
    ...(herd.feedReserveKg === undefined
      ? {}
      : { feedReserveKg: herd.feedReserveKg }),
    ...(herd.productUnits === undefined
      ? {}
      : { productUnits: herd.productUnits }),
    ...(herd.beddingDry === undefined ? {} : { beddingDry: herd.beddingDry }),
    ...(herd.ammoniaPpm === undefined ? {} : { ammoniaPpm: herd.ammoniaPpm }),
    ...(herd.heatDanger === undefined ? {} : { heatDanger: herd.heatDanger }),
    ...(herd.thermalThreshold === undefined
      ? {}
      : { thermalThreshold: herd.thermalThreshold }),
    ...(herd.heatCeilingC === undefined
      ? {}
      : { heatCeilingC: herd.heatCeilingC }),
    ...(herd.heatFertilityCeilingC === undefined
      ? {}
      : { heatFertilityCeilingC: herd.heatFertilityCeilingC }),
    ...(herd.welfare === undefined ? {} : { welfare: herd.welfare }),
    ...(herd.breeding === undefined ? {} : { breeding: herd.breeding }),
    ...(herd.calvingDue === undefined ? {} : { calvingDue: herd.calvingDue }),
    ...(herd.withdrawal === undefined ? {} : { withdrawal: herd.withdrawal }),
    ...(herd.capacityHead === undefined
      ? {}
      : { capacityHead: herd.capacityHead }),
    ...(herd.poultryBatches === undefined
      ? {}
      : { poultryBatches: herd.poultryBatches }),
    ...(herd.standstill === undefined ? {} : { standstill: herd.standstill }),
    ...(herd.mineral === undefined ? {} : { mineral: herd.mineral }),
    ...(herd.ration === undefined ? {} : { ration: herd.ration }),
    ...(herd.nutrition === undefined ? {} : { nutrition: herd.nutrition }),
    ...(herd.eggLay === undefined ? {} : { eggLay: herd.eggLay }),
    ...(herd.flock === undefined ? {} : { flock: herd.flock }),
    ...(herd.milk === undefined ? {} : { milk: herd.milk }),
    ...(herd.milkHold === undefined ? {} : { milkHold: herd.milkHold }),
    ...(herd.wool === undefined ? {} : { wool: herd.wool }),
    ...(herd.withdrawalClocks === undefined
      ? {}
      : { withdrawalClocks: herd.withdrawalClocks }),
    ...(herd.processorPickupId === undefined
      ? {}
      : { processorPickupId: herd.processorPickupId }),
    ...(herd.processorPickupRisk === undefined
      ? {}
      : { processorPickupRisk: herd.processorPickupRisk }),
    ...(herd.processorPickupMissProbability === undefined
      ? {}
      : {
          processorPickupMissProbability: herd.processorPickupMissProbability,
        }),
    ...(herd.processorPickupWeatherSeverity === undefined
      ? {}
      : {
          processorPickupWeatherSeverity: herd.processorPickupWeatherSeverity,
        }),
    ...(herd.processorPickupForcedMiss === undefined
      ? {}
      : { processorPickupForcedMiss: herd.processorPickupForcedMiss }),
    ...(herd.processorPickupShrinkPct === undefined
      ? {}
      : { processorPickupShrinkPct: herd.processorPickupShrinkPct }),
    ...(herd.processorPickupGradeDowngrade === undefined
      ? {}
      : { processorPickupGradeDowngrade: herd.processorPickupGradeDowngrade }),
    ...(herd.processorPickupHorizonDays === undefined
      ? {}
      : { processorPickupHorizonDays: herd.processorPickupHorizonDays }),
    ...(herd.processorPickupForecastAvailable === undefined
      ? {}
      : {
          processorPickupForecastAvailable:
            herd.processorPickupForecastAvailable,
        }),
  };
}

/**
 * Shared herd climate readout: THI, wind chill, danger bands and the heat
 * ceilings, from today's weather. Used by both the v6 herd block and the flat
 * herd observation so the Animals desk sees the same values.
 */
export function herdClimateProjection(input: {
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly relativeHumidityPct: number;
  readonly windMs: number;
  readonly speciesId?: string;
  readonly shelterKind?: string;
  readonly airflowHours?: number;
  readonly densityRatio?: number;
  readonly waterAvailable?: boolean;
}) {
  const thi = heatStressIndex(input.tMaxC, input.relativeHumidityPct);
  const windChillC = coldStressIndex(input.tMinC, input.windMs);
  const heatFactor = heatFactoredForProjection(input);
  return {
    thi,
    windChillC,
    heatDanger: heatStressDanger(input.tMaxC, input.relativeHumidityPct),
    coldDanger: stressIsDangerous(windChillC, 'cold'),
    thermalEnablingTool: THERMAL_ENABLING_TOOL,
    thermalThreshold: heatStressThresholdForHumidity(input.relativeHumidityPct),
    // The ceiling the intake and fertility curves reach, published so a desk
    // can show the full heat band, not only its onset.
    heatCeilingC: heatBandsForSpecies(input.speciesId).intakeFloorC,
    heatFertilityCeilingC: HEAT_BANDS.fertilityFloorC,
    // Current intake factor the tick will apply to this herd today, so the
    // Animals desk can reconcile rations and water against the heat rule.
    heatIntakeFactor: heatFactor,
    thermalFactor: heatFactor,
  };
}

function heatFactoredForProjection(input: {
  readonly tMaxC: number;
  readonly relativeHumidityPct: number;
  readonly speciesId?: string;
  readonly shelterKind?: string;
  readonly airflowHours?: number;
  readonly densityRatio?: number;
  readonly waterAvailable?: boolean;
}): number {
  if (input.speciesId === undefined) {
    return heatIntakeFactor({
      tMaxC: input.tMaxC,
      relativeHumidityPct: input.relativeHumidityPct,
    });
  }
  return heatFactorForHerd({
    speciesId: input.speciesId,
    tMaxC: input.tMaxC,
    relativeHumidityPct: input.relativeHumidityPct,
    ...(input.airflowHours === undefined
      ? {}
      : { airflowHours: input.airflowHours }),
    ...(input.densityRatio === undefined
      ? {}
      : { densityRatio: input.densityRatio }),
    ...(input.waterAvailable === undefined
      ? {}
      : { waterAvailable: input.waterAvailable }),
    ...(input.shelterKind === undefined
      ? {}
      : { shelterKind: input.shelterKind }),
  }).factor;
}

function projectHerdBlocks(
  state: FarmState,
  todayWeather: DailyWeather | undefined,
  weatherView: ReturnType<typeof projectWeatherView>,
  seed: ObservationOptions['seed'],
  climateCatalog?: ClimateCatalog,
) {
  const { clock } = state;
  const clockOrdinal = clock.yearIndex * 365 + clock.day;
  const riskViews = predationRiskView(state, seed ?? 'farmbench');
  const dairyHerds = state.livestock.filter(
    (herd) => herd.speciesId === 'dairy_cow',
  );
  const bulkTank = bulkTankObservation(dairyHerds);
  const bulkTankUsedL = bulkTankOccupancyLitres({
    lots: state.inventory,
    herds: state.livestock,
  });
  const bulkTankDairyCapacityL = bulkTankCapacityLFor(
    state.machinery.machines,
    dairyHerds.find((herd) => herd.tankMachineId !== undefined)?.tankMachineId,
  );
  const bulkTankHeadroomL = Math.max(0, bulkTankDairyCapacityL - bulkTankUsedL);
  return state.livestock
    .map((herd) => ({
      id: herd.id,
      speciesId: herd.speciesId,
      ...(() => {
        const curve = SPECIES_GROWTH_CURVES[herd.speciesId];
        return curve === undefined
          ? {}
          : {
              speciesWeights: {
                birthWeightKg: curve.birthWeightKg,
                weanWeightKg: curve.weanWeightKg,
                marketWeightKg: curve.marketWeightKg,
                daysToMarket: curve.daysToMarket,
                peakDailyGainKg: curve.peakDailyGainKg,
                feedConversionRatio: curve.feedConversionRatio,
              },
            };
      })(),
      head: herd.head,
      weanedHead:
        Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0
          ? Math.min(herd.head, herd.weanedHead ?? 0)
          : 0,
      weanedSaleProductId: weanedSaleProductId(herd.speciesId, herd),
      ...(() => {
        const parasite = parasiteLoadForHerd(state, herd);
        const daysToClean = parasiteDaysToClean(parasite.load);
        return {
          ...(herd.paddockId === undefined
            ? {}
            : { paddockId: herd.paddockId }),
          ...(herd.lastGrazeDay === undefined
            ? {}
            : { lastGrazeDay: herd.lastGrazeDay }),
          ...(herd.lastGrazeYearIndex === undefined
            ? {}
            : { lastGrazeYearIndex: herd.lastGrazeYearIndex }),
          ...(herd.lastGrazeDay === undefined ||
          herd.lastGrazeYearIndex === undefined
            ? {}
            : {
                daysSinceGraze: Math.max(
                  0,
                  clockOrdinal -
                    (herd.lastGrazeYearIndex * 365 + herd.lastGrazeDay),
                ),
              }),
          ...(parasite.paddockId === null
            ? {}
            : {
                paddockParasiteLoad: parasite.load,
                paddockParasiteDaysToClean: daysToClean,
                paddockParasiteBand:
                  daysToClean === 0
                    ? ('clean' as const)
                    : daysToClean <= 7
                      ? ('low' as const)
                      : daysToClean <= PADDOCK_REST_DAYS_REQUIRED
                        ? ('moderate' as const)
                        : ('high' as const),
              }),
        };
      })(),
      premisesId: herd.premisesId ?? `PREM-${herd.id}`,
      ...(herd.daysSinceBirth === undefined
        ? {}
        : { daysSinceBirth: herd.daysSinceBirth }),
      ...(herd.feedReserveKg === undefined
        ? {}
        : { feedReserveKg: herd.feedReserveKg }),
      ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
      ...(() => {
        const assessment = cullClassForHerd(herd, {
          lamenessScore: herdLamenessScoreForState(state, herd),
        });
        const spentHenPriceCents =
          livestockProductRow('spent-hens')?.base_price.amount_cents;
        const quote = cullQuoteForHerdState(state, herd, {
          ...(typeof spentHenPriceCents === 'number' &&
          Number.isSafeInteger(spentHenPriceCents) &&
          spentHenPriceCents > 0
            ? { spentHenPriceCents }
            : {}),
          ...(boundObservationCatalog?.genetics === undefined
            ? {}
            : { geneticsCatalog: boundObservationCatalog.genetics }),
        });
        return {
          cullClass: quote.cullClass,
          monthsLate: quote.monthsLate,
          cullReason: assessment.reason,
          cullQuoteCentsPerHead: quote.priceCentsPerHead,
        };
      })(),
      ...(herd.waterReserveL === undefined
        ? {}
        : { waterReserveL: herd.waterReserveL }),
      ...(herd.productUnits === undefined
        ? {}
        : { productUnits: herd.productUnits }),
      ...(herd.avgWeightKg === undefined
        ? {}
        : { avgWeightKg: herd.avgWeightKg }),
      ...(herd.lactationDay === undefined
        ? {}
        : { lactationDay: herd.lactationDay }),
      ...(herd.breeding === undefined ? {} : { breeding: herd.breeding }),
      ...(() => {
        const capacityHead = herdHousingCapacityHead(herd, state.housings);
        return {
          housingId: herd.housingId ?? null,
          housing: herd.housing ?? 'confined',
          shelterKind: herd.shelterKind ?? null,
          ...(capacityHead === undefined ? {} : { capacityHead }),
        };
      })(),
      ...(herd.poultryCycle === undefined
        ? {}
        : { poultryBatches: poultryBatchViews(herd.poultryCycle.batches) }),
      ...(() => {
        const clocks = herdWithdrawalClocks(herd, clock.ticks);
        return clocks.length === 0 ? {} : { withdrawalClocks: clocks };
      })(),
      ...(() => {
        const parturition = state.scheduled
          .filter(
            (item) =>
              item.kind === 'parturition' &&
              (item.sourceHerdId === herd.id ||
                item.id.startsWith(`BREED-${herd.id}-`)),
          )
          .reduce<(typeof state.scheduled)[number] | undefined>(
            (latest, item) => {
              if (latest === undefined) return item;
              const due =
                (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay;
              const latestDue =
                (latest.dueYearIndex ?? clock.yearIndex) * 365 + latest.dueDay;
              return due >= latestDue ? item : latest;
            },
            undefined,
          );
        return parturition === undefined
          ? {}
          : {
              calvingDue: {
                dueDay: parturition.dueDay,
                ...(parturition.dueYearIndex === undefined
                  ? {}
                  : { dueYearIndex: parturition.dueYearIndex }),
                ...(parturition.forecastOnly === true
                  ? { forecastOnly: true as const }
                  : {}),
              },
            };
      })(),
      ...(todayWeather === undefined
        ? {}
        : herdClimateProjection({
            tMaxC: weatherView.tMaxC,
            tMinC: weatherView.tMinC,
            relativeHumidityPct: weatherView.relativeHumidityPct,
            windMs: weatherView.windMs,
            speciesId: herd.speciesId,
            ...(herd.shelterKind === undefined
              ? {}
              : { shelterKind: herd.shelterKind }),
            ...(herd.ventilationAirflowHours === undefined
              ? {}
              : { airflowHours: herd.ventilationAirflowHours }),
            densityRatio:
              herd.head /
              Math.max(1, herdHousingCapacityHead(herd, state.housings)),
            waterAvailable: (herd.waterReserveL ?? 0) > 0,
          })),
      ...(() => {
        // Publish the current day's computed freeze share (same authority as
        // the tick), not only the value persisted by the last Night.
        const heatedNow = stockWaterHeated(state, herd, state.clock.day);
        const quality = herd.waterQuality?.qualityScore ?? 1;
        const frozen =
          todayWeather === undefined
            ? herd.waterQuality?.frozenFraction
            : waterFreezeFraction(weatherView.tMinC, heatedNow);
        const waterSystem = waterSystemStatus(
          state,
          herd,
          seed ?? 'farmbench',
          state.clock.day,
        );
        const drinkable =
          frozen === undefined
            ? undefined
            : Math.max(0, (herd.waterReserveL ?? 0) * (1 - frozen) * quality);
        return {
          ...(frozen === undefined ? {} : { frozenFraction: frozen }),
          waterSystem: {
            supplyL: waterSystem.supplyL,
            condition: waterSystem.condition,
            freezeFraction: waterSystem.freezeFraction,
            structureServiceFactor: waterSystem.structureServiceFactor,
            heaterEffective: waterSystem.heaterEffective,
            failed: waterSystem.failed,
            enablingTool:
              waterSystem.failed && waterSystem.failedPumpAssetIds.length > 0
                ? 'repair_infrastructure_asset'
                : waterSystem.failed || waterSystem.condition < 100
                  ? 'repair_structure'
                  : null,
          },
          ...(drinkable === undefined
            ? {}
            : {
                drinkableWaterL: Math.round(drinkable * 10) / 10,
                drinkableSharePct:
                  (herd.waterReserveL ?? 0) > 0
                    ? Math.round((drinkable / (herd.waterReserveL ?? 1)) * 100)
                    : 0,
              }),
          // One heater authority: the trough is effective only when the
          // shared stock-water round would treat it as heated.
          ...(heatedNow
            ? { heaterEffective: true }
            : herd.waterQuality?.heated === undefined
              ? {}
              : { heaterEffective: false }),
          ...(herd.ventilationAirflowHours === undefined
            ? {}
            : { ventilationAirflowHours: herd.ventilationAirflowHours }),
        };
      })(),
      ...(() => {
        const newborns = herd.colostrum?.newborns;
        const newbornHead = Math.max(newborns ?? 0, herd.newbornHead ?? 0);
        const daysSinceBedding = beddingAgeDays(herd, clockOrdinal);
        const beddingDry = beddingDryFor(herd, clockOrdinal);
        const beddingStale =
          daysSinceBedding === null || daysSinceBedding > BEDDING_DRY_DAYS;
        const newbornAge = newbornAgeDaysFor(herd, clockOrdinal);
        const newbornPresent =
          newbornHead > 0 || (newbornAge !== undefined && newbornAge <= 7);
        const coldWet =
          todayWeather === undefined
            ? undefined
            : assessColdWetNewborn({
                ...(herd.shelterKind === undefined
                  ? {}
                  : { shelterKind: herd.shelterKind }),
                beddingDry,
                tMinC: weatherView.tMinC,
                precipMm: weatherView.precipMm,
                windMs: weatherView.windMs,
                newborn: newbornPresent,
              });
        const creepAdequate =
          herd.speciesId !== 'swine' || herd.creepZoneWarmed === true;
        return {
          ...(newbornHead > 0 ? { newbornHead } : {}),
          beddingDry,
          beddingStale,
          coldWetExposure: coldWet?.code === 'COLD_WET_RISK',
          newbornColdWetRisk:
            coldWet?.code === 'COLD_WET_RISK' && newbornPresent,
          ...(coldWet === undefined
            ? {}
            : { coldWetRisk: coldWet.code === 'COLD_WET_RISK' }),
          ...(herd.creepZoneWarmed === undefined
            ? {}
            : { creepZoneWarmed: herd.creepZoneWarmed }),
          creepAdequate,
        };
      })(),
      ...(herd.speciesId === 'feedlot'
        ? {
            penConditionBand: penConditionBand(
              herd,
              todayWeather === undefined ? undefined : weatherView.tMinC,
            ),
            ammoniaPpm: Math.round(ammoniaPpmForHerd(herd) * 10) / 10,
          }
        : herd.speciesId === 'broiler' || herd.speciesId === 'layer'
          ? { ammoniaPpm: Math.round(ammoniaPpmForHerd(herd) * 10) / 10 }
          : {}),
      ...(herd.speciesId === 'dairy_cow'
        ? (() => {
            const boundTank =
              herd.tankMachineId === undefined
                ? undefined
                : state.machinery.machines.find(
                    (candidate) => candidate.machineId === herd.tankMachineId,
                  );
            const cooler = coolerForHerdWithTank({
              herd: herd as { readonly cooler?: HerdCoolerState },
              ...(boundTank === undefined ? {} : { tank: boundTank }),
              yearIndex: clock.yearIndex,
              day: clock.day,
            });
            const hold = milkHoldStatus(herd, clock.ticks);
            return {
              coolerWorking: cooler.working,
              coolerCapacityCPerTick: cooler.capacityCPerTick,
              dumpShare: bulkTank.dumpShare,
              tankTargetC: TANK_TEMP_TARGET_C,
              tankSafeMaxC: TANK_TEMP_SAFE_MAX_C,
              tankFullDumpC: TANK_TEMP_FULL_DUMP_C,
              bulkTankUsedL,
              bulkTankCapacityL: bulkTankDairyCapacityL,
              tankHeadroomL: bulkTankHeadroomL,
              ...(herd.milkFatPct === undefined &&
              herd.milkProteinPct === undefined &&
              herd.componentTestYearIndex === undefined &&
              herd.componentTestDay === undefined
                ? {}
                : {
                    milk: {
                      ...(herd.milkFatPct === undefined
                        ? {}
                        : { fatPct: herd.milkFatPct }),
                      ...(herd.milkProteinPct === undefined
                        ? {}
                        : { proteinPct: herd.milkProteinPct }),
                      ...(herd.componentTestYearIndex === undefined
                        ? {}
                        : { testedYearIndex: herd.componentTestYearIndex }),
                      ...(herd.componentTestDay === undefined
                        ? {}
                        : { testedDay: herd.componentTestDay }),
                    },
                  }),
              milkHold: {
                active: hold.active,
                untilTick: hold.untilTick,
                remainingTicks: hold.remainingTicks,
                daysRemaining: withdrawalDaysRemaining(hold.remainingTicks),
              },
              milkPricing: (() => {
                const sccForPricing = herd.scc ?? 100;
                const components = deriveMilkComponents({
                  daysInMilk: herd.lactationDay ?? 0,
                  scc: sccForPricing,
                  mastitisCases: herd.mastitis ?? 0,
                });
                const pricing = milkComponentPricing({
                  ...components,
                  scc: sccForPricing,
                  ...(herd.antibioticScreenPositive === undefined
                    ? {}
                    : {
                        antibioticScreenPositive: herd.antibioticScreenPositive,
                      }),
                });
                return {
                  grade: pricing.rejected
                    ? null
                    : milkGrade({
                        fatPct: pricing.fatPct,
                        proteinPct: pricing.proteinPct,
                        scc: sccForPricing,
                      }).grade,
                  componentMultiplier: pricing.componentMultiplier,
                  sccDiscount: pricing.sccDiscount,
                  netPriceMultiplier: pricing.netMultiplier,
                  rejected: pricing.rejected,
                };
              })(),
              milkSaleReadiness: (() => {
                const ordinal = clock.yearIndex * 365 + clock.day;
                const standstill = arrivalStandstill(
                  herd.movements,
                  ordinal,
                  herd.purchaseOnFile,
                );
                const certificateId = certificateForHerd(herd, ordinal);
                return {
                  allowed: !standstill.blocked && certificateId !== null,
                  standstillBlocked: standstill.blocked,
                  standstillDaysRemaining: standstill.daysRemaining,
                  standstillNote: standstill.note,
                  certificateRequired: certificateId === null,
                  enablingTool: standstill.blocked
                    ? 'manage_livestock action:standstill_status'
                    : certificateId === null
                      ? 'manage_livestock action:movement'
                      : 'manage_livestock action=collect',
                };
              })(),
            };
          })()
        : {}),
      ...(herdBreedingSpecies(herd.speciesId) !== null
        ? {
            dystociaRisk: (() => {
              const risk = damSideDystociaRisk(herd);
              return {
                sireWeightKnown: risk.sireWeightKnown,
                severity: risk.severity,
                score: risk.score,
                reasons: risk.reasons,
              };
            })(),
            colostrum: (() => {
              const status = colostrumStatus(herd, clock);
              const ratio =
                status.newborns > 0 ? status.calvesFed / status.newborns : null;
              return {
                windowOpen: status.windowOpen,
                windowHoursLeft:
                  status.ageDays === null
                    ? null
                    : Math.max(
                        0,
                        Math.round(
                          (COLOSTRUM_WINDOW_DAYS - status.ageDays) * 24,
                        ),
                      ),
                reading:
                  ratio === null
                    ? null
                    : ratio >= 0.9
                      ? ('adequate' as const)
                      : ratio > 0
                        ? ('partial' as const)
                        : ('missed' as const),
                reserveL: status.reserveL,
                youngFed: status.youngFed,
                youngMissed: status.youngMissed,
                youngTerm: status.youngTerm,
                calvesFed: status.calvesFed,
                calvesMissed: status.calvesMissed,
                newborns: status.newborns,
                ageDays: status.ageDays,
              };
            })(),
          }
        : {}),
      ...(() => {
        const risk = riskViews.find((view) => view.herdId === herd.id);
        if (risk === undefined) return {};
        const densityRatio =
          herd.head /
          Math.max(1, herdHousingCapacityHead(herd, state.housings));
        return {
          predationEnrolled: risk.enrolled,
          predationRiskBand: risk.riskBand,
          predationProtectionPct: risk.protection.avoidedRiskPct,
          predationRecoverySteps: risk.recovery.steps.map((step) => step.code),
          daysToPeak: risk.daysToPeak,
          historicalEvents: herd.predation?.events.length ?? 0,
          predationIntroductionMultiplier:
            predationIntroductionMultiplier(herd),
          predationDiseaseAnnualRiskPct:
            Math.round(
              annualDiseaseRisk({
                densityRatio,
                ranging: herd.housing === 'range',
                introductionMultiplier: predationIntroductionMultiplier(herd),
              }) * 1000,
            ) / 10,
          predationLossCents: herd.predationLossCents ?? 0,
          realizedLossCents: herd.realizedLossCents ?? 0,
          predationLossWindow7Cents: predationLossWindowCents(herd, clock, 7),
          predationLossWindow30Cents: predationLossWindowCents(herd, clock, 30),
        };
      })(),
      droughtForageFactor: droughtForageFactor(
        droughtActiveForState(state, clock),
      ),
      // The next processor pickup for this herd, priced with the same forecast
      // preview `get_herd_status` uses: never a peek at exact future weather.
      ...(() => {
        const nextPickup = state.scheduled
          .filter(
            (item) =>
              item.kind === 'processing' && item.productId === herd.speciesId,
          )
          .sort(
            (left, right) =>
              (left.dueYearIndex ?? 0) * 365 +
              left.dueDay -
              ((right.dueYearIndex ?? 0) * 365 + right.dueDay),
          )[0];
        if (nextPickup === undefined) return {};
        const preview = processorPickupRiskPreview({
          seed: seed ?? state.configId,
          yearIndex: clock.yearIndex,
          day: clock.day,
          dueDay: nextPickup.dueDay,
          ...(nextPickup.dueYearIndex === undefined
            ? {}
            : { dueYearIndex: nextPickup.dueYearIndex }),
          welfareScore: herdWelfare(state, herd, clock).score,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          ...(climateCatalog === undefined ? {} : { climateCatalog }),
          events: state.events,
          tick: state.clock.ticks,
        });
        return {
          processorPickupId: nextPickup.id,
          processorPickupRisk: preview.riskBand,
          processorPickupMissProbability: preview.missProbability,
          processorPickupWeatherSeverity: preview.weatherSeverity,
          processorPickupForcedMiss: preview.forced,
          processorPickupShrinkPct: preview.shrinkPct,
          processorPickupGradeDowngrade: preview.gradeDowngrade,
          processorPickupHorizonDays: preview.horizonDays,
          processorPickupForecastAvailable: preview.forecastAvailable,
        };
      })(),
      ...(herd.tankTempC === undefined
        ? {}
        : { tankTempC: bulkTank.tankTempC }),
      ...(todayWeather === undefined
        ? {}
        : (() => {
            const flySeason = isFlySeason(weatherView.tMaxC);
            const controlDay = herd.parasiteProgramme?.flyControlDay;
            const fresh =
              controlDay !== undefined &&
              clockOrdinal - controlDay >= 0 &&
              clockOrdinal - controlDay < FLY_WINDOW_DAYS;
            const band = !flySeason ? 'off' : fresh ? 'managed' : 'high';
            return {
              flyRiskBand: band,
              ...(band === 'high'
                ? { flyRiskEnablingTool: 'manage_livestock action=fly_control' }
                : {}),
              ...(controlDay === undefined
                ? {}
                : { flyControlValidThroughDay: controlDay + FLY_WINDOW_DAYS }),
            };
          })()),
      ...(() => {
        const capacityHead = herdHousingCapacityHead(herd, state.housings);
        const score = lamenessScoreForHerd(herd, clockOrdinal, {
          wet: todayWeather !== undefined && todayWeather.precipMm > 3,
          densityRatio:
            capacityHead !== undefined && capacityHead > 0
              ? herd.head / capacityHead
              : 0,
        });
        const lastFootbath = footbathOrdinalFor(herd);
        return {
          lamenessScore: score,
          lamenessBand:
            score === 0
              ? ('clear' as const)
              : score >= 2
                ? ('cull' as const)
                : ('watch' as const),
          ...(score >= 1 ? { lamenessEnablingTool: 'dip_footbath' } : {}),
          ...(lastFootbath === null
            ? {}
            : {
                daysSinceFootbath: Math.max(0, clockOrdinal - lastFootbath),
              }),
        };
      })(),
      shearReliefActive: shearReliefActive(herd, clockOrdinal),
      ...(herd.predation === undefined
        ? {}
        : {
            ...(herd.predation.beddingConditionPct === undefined
              ? {}
              : { beddingConditionPct: herd.predation.beddingConditionPct }),
            ...(herd.predation.pestCount === undefined
              ? {}
              : { pestCount: herd.predation.pestCount }),
            ...(herd.predation.lastHygieneDay === undefined
              ? {}
              : { lastHygieneDay: herd.predation.lastHygieneDay }),
            ...((herd.predation.beddingConditionPct ?? 90) < 60
              ? { hygieneEnablingTool: 'manage_predation action=hygiene' }
              : {}),
          }),
      ...(() => {
        const valuePerHeadCents =
          herd.head > 0 ? herd.valueCents / herd.head : 0;
        if (!(valuePerHeadCents > 0)) return {};
        const pressure = husbandryPressureFor(herd, {
          yearIndex: clock.yearIndex,
          clockOrdinal,
          tMaxC: weatherView.tMaxC,
          precipMm: todayWeather?.precipMm ?? 0,
        });
        if (pressure.healthPenaltyPerDay <= 0) return {};
        return {
          husbandryPressureCostCents: Math.round(
            pressure.healthPenaltyPerDay * herd.head * valuePerHeadCents * 0.02,
          ),
        };
      })(),
      ...(() => {
        const movements = herd.movements ?? [];
        if (movements.length === 0) return {};
        const latest = movements
          .slice()
          .sort(
            (left, right) =>
              right.yearIndex * 365 +
                right.day -
                (left.yearIndex * 365 + left.day) ||
              compareCodeUnits(left.id, right.id),
          )[0];
        if (latest === undefined) return {};
        // The certificate is a herd-level fact resolved from persisted
        // movements, not the newest row's label: a legal sale row carries no
        // certificateId while the certificate remains on file.
        const resolvedCertificateId =
          certificateForHerd(herd, clockOrdinal) ??
          latest.certificateId ??
          null;
        return {
          movementCertificate: {
            movementId: latest.id,
            kind: latest.kind,
            head: latest.head,
            ...(resolvedCertificateId === null
              ? {}
              : { certificateId: resolvedCertificateId }),
            hasCertificate: resolvedCertificateId !== null,
            ...(latest.premisesId === undefined
              ? {}
              : { premisesId: latest.premisesId }),
            ...(latest.counterpartyId === undefined
              ? {}
              : { counterpartyId: latest.counterpartyId }),
            yearIndex: latest.yearIndex,
            day: latest.day,
            daysSince: Math.max(
              0,
              clockOrdinal - (latest.yearIndex * 365 + latest.day),
            ),
          },
        };
      })(),
      coverDaysRemaining: forageCoverDays(state),
    }))
    .sort(byId);
}

function projectApiaryBlocks(
  state: FarmState,
  weatherView: ReturnType<typeof projectWeatherView>,
  seed?: string | undefined,
): readonly ApiaryObservation[] {
  const { clock } = state;
  const droughtActive = droughtActiveForState(state, clock);
  const droughtSeverity = droughtSeverityForState(state);
  const { smokeIndex: weatherSmokeIndex, ...weatherWithoutSmoke } = weatherView;
  const apiaryWeatherView =
    weatherSmokeIndex === null || weatherSmokeIndex === undefined
      ? weatherWithoutSmoke
      : { ...weatherWithoutSmoke, smokeIndex: weatherSmokeIndex };
  const apiaryRules =
    observationCatalogBundle()?.apiary.colony ?? shippedApiaryCatalog.colony;
  const nectarSeason = nectarSeasonView({
    day: clock.day,
    startDay: apiaryRules.nectar_season_start_day,
    endDay: apiaryRules.nectar_season_end_day,
    dailyNectarFlowKg: apiaryRules.daily_nectar_flow_kg,
  });
  const inNectarSeason = inSeasonWindow(
    clock.day,
    apiaryRules.nectar_season_start_day,
    apiaryRules.nectar_season_end_day,
  );
  const fieldById = new Map(state.fields.map((field) => [field.id, field]));
  const exposedDistances = (state.neighbours ?? [])
    .filter(
      (neighbour) =>
        neighbour.sensitiveCrop ||
        neighbour.kind === 'water_body' ||
        neighbour.kind === 'beekeeper',
    )
    .map((neighbour) => neighbour.distanceKm);
  const nearestTargetDistanceKm =
    exposedDistances.length === 0 ? null : Math.min(...exposedDistances);
  const rentedColonyIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    clock.yearIndex,
    clock.day,
  );
  const seamFieldByColony = new Map(
    (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam.fieldId]),
  );
  const seamByColony = new Map(
    (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam]),
  );
  return state.apiary.map((entry) => {
    const seam = seamByColony.get(entry.colony.id);
    const landscape = hiveSitingLandscape(state, seam, entry.placement);
    const assessment = assessHiveSiting(landscape.siteKind, {
      ...(nearestTargetDistanceKm === null
        ? {}
        : { neighbourDistanceKm: nearestTargetDistanceKm }),
      featureFactor: landscape.featureFactor,
    });
    const water = colonyWaterObservation(entry.colony, {
      tMaxC: weatherView.tMaxC,
      droughtSeverity: droughtActive ? droughtSeverity : 0,
    });
    const seamFieldId = seamFieldByColony.get(entry.colony.id);
    const seamField =
      seamFieldId === undefined ? undefined : fieldById.get(seamFieldId);
    const colonyBloom = apiaryColonyBloom({
      ...(seamFieldId === undefined ? {} : { seamFieldId }),
      fields: state.fields,
      day: clock.day,
      clockOrdinal: clock.yearIndex * 365 + clock.day,
      inNectarSeason,
    });
    const nectarWindow: NectarWindowReadout =
      seamField === undefined
        ? {
            bloomActive: colonyBloom.blooming,
            cutBlackoutUntilDay: null,
            cutBlackoutUntilYearIndex: null,
            basis:
              colonyBloom.source === 'outside_nectar_season'
                ? 'outside the nectar season'
                : colonyBloom.blooming
                  ? 'wildflower bloom calendar'
                  : 'outside calibrated wildflower bloom windows',
            enablingTool: 'manage_bees',
          }
        : fieldNectarWindow(seamField, clock);
    const exposureFactor = driftExposureForPlacement(
      entry.placement,
      nearestTargetDistanceKm ?? undefined,
    );
    // Coordination state for the field this colony is linked to: what the
    // agent needs after `manage_sprayer action=notify` to confirm coverage
    // without re-booking a spray. An unseamed colony falls back to the field
    // currently being sprayed, since that is the hazard in flight.
    const activeSprayFieldId = state.workOrders.find(
      (order) => order.operation === 'spray' && order.status === 'active',
    )?.fieldId;
    const noticeFieldId = seamFieldId ?? activeSprayFieldId;
    const noticeDaysRemaining =
      noticeFieldId === undefined
        ? null
        : pollinatorNoticeDaysRemaining(state, noticeFieldId, clock);
    const sprayInFlight =
      activeSprayFieldId !== undefined &&
      (seamFieldId === undefined || activeSprayFieldId === seamFieldId);
    const driftGeometry: ApiaryDriftGeometryReadout = {
      placement: entry.placement ?? null,
      nearestTargetDistanceKm,
      exposureFactor,
      windMs: weatherView.windMs,
      windDirectionDeg: weatherView.windDirectionDeg,
      basis:
        entry.placement === 'spray_adjacent'
          ? 'spray-adjacent siting: proximity-weighted drift exposure from persisted neighbour distance'
          : 'stock-proof siting: no drift exposure',
      enablingTool: 'manage_bees',
    };
    return {
      colonyId: entry.colony.id,
      enablingTool: 'manage_bees',
      qualityTool: 'get_apiary_quality',
      healthPct: entry.colony.healthPct,
      population: entry.colony.population,
      honeyKg: entry.colony.honeyKg,
      hiveValueCents: entry.valueCents,
      miteLevel: entry.colony.miteLevel,
      queenStatus: entry.queenStatus ?? null,
      ...(() => {
        const next = nextQueenCheckpoint({
          day: clock.day,
          yearIndex: clock.yearIndex,
          annualQueenFailureProbability:
            apiaryRules.annual_queen_failure_probability,
        });
        return {
          nextQueenCheckDay: next.day,
          nextQueenCheckYearIndex: next.yearIndex,
          queenCheckDaysUntil: next.daysUntil,
          queenFailureProbability: Math.round(next.probability * 10000) / 10000,
        };
      })(),
      feedEtaTicks: entry.beeFeedTicksRemaining ?? null,
      withdrawalActive:
        entry.honeyWithdrawalUntilTick !== undefined &&
        entry.honeyWithdrawalUntilTick > clock.ticks,
      buyerStanding: entry.buyerStanding?.band ?? null,
      placement: entry.placement ?? null,
      siteKind: landscape.siteKind,
      sitingCode: assessment.code,
      sitingLandscapeBasis: landscape.basis,
      inBloom: colonyBloom.blooming,
      maxColonies: apiaryRules.max_colonies ?? null,
      coloniesEstablished: state.apiary.length,
      creditedBlockId: seamFieldByColony.get(entry.colony.id) ?? null,
      rentedForPollination: rentedColonyIds.has(entry.colony.id),
      ...(noticeFieldId === undefined ? {} : { noticeFieldId }),
      pollinatorNoticeActive: noticeDaysRemaining !== null,
      noticeDaysRemaining,
      sprayInFlight,
      nectarWindow,
      nectarSeason,
      driftGeometry,
      ...(entry.smokeTaintPct === undefined
        ? {}
        : { smokeTaintPct: entry.smokeTaintPct }),
      sitingHazardFactor: entry.sitingHazardFactor ?? assessment.hazardFactor,
      ...(entry.driftExposureFactor === undefined
        ? {}
        : { driftExposureFactor: entry.driftExposureFactor }),
      ...(entry.storedGrade === undefined
        ? {}
        : { storedGrade: entry.storedGrade }),
      ...(entry.storageLossPct === undefined
        ? {}
        : { storageLossPct: entry.storageLossPct }),
      ...(entry.storageTempC === undefined
        ? {}
        : { storageTempC: entry.storageTempC }),
      ...(entry.storageHumidityPct === undefined
        ? {}
        : { storageHumidityPct: entry.storageHumidityPct }),
      ...(entry.winterLossAppliedYearIndex === undefined
        ? {}
        : { winterLossAppliedYearIndex: entry.winterLossAppliedYearIndex }),
      ...(entry.springSurvivors === undefined
        ? {}
        : { springSurvivors: entry.springSurvivors }),
      ...(entry.starvationTicks === undefined
        ? {}
        : { starvationTicks: entry.starvationTicks }),
      ...(entry.syrupReserveKg === undefined
        ? {}
        : { syrupReserveKg: entry.syrupReserveKg }),
      ...(entry.winterFeedDeficitKg === undefined
        ? {}
        : { winterFeedDeficitKg: entry.winterFeedDeficitKg }),
      varroaSeasonFactor:
        Math.round(varroaSeasonFactor(clock.day, weatherView.tMaxC) * 1000) /
        1000,
      splitReady: splitGate(entry, clock.ticks, apiaryRules).ready,
      splitBlockers: splitGate(entry, clock.ticks, apiaryRules).blockers,
      winterRisk: deriveWinterRisk(entry),
      // Same flight factor as settlement: bloom is published separately
      // (bloomCalendar/nectar window), never folded into this number.
      forageIndex:
        Math.round(
          settlementForageIndex({
            weather: apiaryWeatherView,
            ...(weatherSmokeIndex === null || weatherSmokeIndex === undefined
              ? {}
              : { smokeIndex: weatherSmokeIndex }),
            ...(droughtActive ? { droughtSeverity } : {}),
          }) * 1000,
        ) / 1000,
      // Gate breakdown behind the forage index so a zero-honey day names the
      // weather driver instead of a bare number.
      forageGates: forageGateFactors({
        tMaxC: weatherView.tMaxC,
        tMinC: weatherView.tMinC,
        windMs: weatherView.windMs,
        precipMm: weatherView.precipMm,
        blooming: colonyBloom.blooming,
        ...(weatherSmokeIndex === null || weatherSmokeIndex === undefined
          ? {}
          : { smokeIndex: weatherSmokeIndex }),
        ...(droughtActive ? { droughtSeverity } : {}),
      }),
      waterL: water.waterL,
      waterStressed: water.waterStressed,
      ...(() => {
        const waterCapacityL = COLONY_WATER_DEFAULT_L * 75;
        const waterDrawLPerDay =
          colonyWaterDrawLPerTick({
            population: entry.colony.population,
            tMaxC: weatherView.tMaxC,
            droughtSeverity: droughtActive ? droughtSeverity : 0,
          }) * PHASES_PER_DAY;
        const waterCoverDays =
          waterDrawLPerDay > 0
            ? Math.round((water.waterL / waterDrawLPerDay) * 10) / 10
            : 0;
        const waterRefillL = Math.max(0, waterCapacityL - water.waterL);
        return {
          waterCapacityL,
          waterDrawLPerDay,
          waterCoverDays,
          waterHaulCostCents: colonyWaterHaulCostCents(waterRefillL),
        };
      })(),
      ...(water.waterStressed
        ? { enablingTool: 'manage_bees action=water' }
        : {}),
      bloomCalendar: bloomCalendarBands(clock.day),
      miteDynamics: {
        accumulatedMiteGrowth: entry.miteTreatment?.accumulatedMiteGrowth ?? 0,
        predictedThresholdDay: predictMiteThresholdDay({
          startDay: clock.day,
          startMiteLevel: entry.colony.miteLevel,
          healthPct: entry.colony.healthPct,
          dailyMiteGrowth: apiaryRules.daily_mite_growth,
          yearIndex: clock.yearIndex,
          ...(seed === undefined ? {} : { seed }),
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          ...(state.events === undefined ? {} : { events: state.events }),
          tick: clock.ticks,
        }),
        catalogDailyMiteGrowth: apiaryRules.daily_mite_growth,
        seasonalGain: MITE_SEASONAL_GAIN,
        effectiveDailyMiteGrowth:
          Math.round(
            apiaryRules.daily_mite_growth *
              MITE_SEASONAL_GAIN *
              varroaSeasonFactor(clock.day, weatherView.tMaxC) *
              100000,
          ) / 100000,
        treatmentWindowOpen:
          entry.colony.miteLevel > WINTER_RISK_MITE_THRESHOLD &&
          (entry.honeyWithdrawalUntilTick === undefined ||
            entry.honeyWithdrawalUntilTick <= clock.ticks),
        withdrawalUntilTick: entry.honeyWithdrawalUntilTick ?? null,
        ...(entry.miteTreatment === undefined
          ? {}
          : { treatmentStartedAtTick: entry.miteTreatment.startedAtTick }),
      },
      ...(() => {
        const contracts = (state.apiaryContracts ?? []).filter((candidate) =>
          candidate.colonyIds.includes(entry.colony.id),
        );
        // A colony can appear in an old settled contract and a live one; the
        // live accepted contract is the one that governs today's read.
        const contract =
          contracts.find((candidate) => candidate.status === 'accepted') ??
          contracts[0];
        return contract === undefined
          ? {}
          : {
              contractId: contract.id,
              contractStatus: contract.status,
              contractDirection: contract.direction ?? null,
              ...(contract.fieldId === undefined
                ? {}
                : { contractFieldId: contract.fieldId }),
              ...(contract.cropId === undefined
                ? {}
                : { contractCropId: contract.cropId }),
              ...(contract.acres === undefined
                ? {}
                : { contractedAcres: contract.acres }),
              ...(contract.requiredHives === undefined
                ? {}
                : { requiredHives: contract.requiredHives }),
              ...(contract.cropId === undefined
                ? {}
                : {
                    requiredHivesPerAcre: requiredHivesPerAcre(contract.cropId),
                  }),
              contractEndDay: contract.endDay,
              ...(contract.fulfilledColonies === undefined
                ? {}
                : { fulfilledColonies: contract.fulfilledColonies }),
              colonyCount: contract.colonyIds.length,
              ...(contract.settlementKind === undefined
                ? {}
                : { settlementKind: contract.settlementKind }),
              ...(contract.settlementNote === undefined
                ? {}
                : { settlementNote: contract.settlementNote }),
              ...(contract.feePosted === undefined
                ? {}
                : { feePosted: contract.feePosted }),
              ...(contract.feeDepositCents === undefined
                ? {}
                : { feeDepositCents: contract.feeDepositCents }),
              ...(contract.depositAppliedCents === undefined
                ? {}
                : { depositAppliedCents: contract.depositAppliedCents }),
              ...(contract.settlementRiskFactor === undefined
                ? {}
                : { settlementRiskFactor: contract.settlementRiskFactor }),
              ...(contract.standFloweringDays === undefined
                ? {}
                : { standFloweringDays: contract.standFloweringDays }),
              ...(contract.coverageShortfall === undefined
                ? {}
                : { coverageShortfall: contract.coverageShortfall }),
              feeCentsPerHive: contract.feeCentsPerHive,
              feePayableCentsPerHive:
                contract.direction === 'internal'
                  ? 0
                  : contract.feeCentsPerHive,
              ...(contract.settlementCents === undefined
                ? {}
                : { settlementCents: contract.settlementCents }),
              ...(contract.feeFactor === undefined
                ? {}
                : { feeFactor: contract.feeFactor }),
              ...(contract.coverageFactor === undefined
                ? {}
                : { coverageFactor: contract.coverageFactor }),
              ...(contract.settlementFloorApplied === undefined
                ? {}
                : {
                    settlementFloorApplied: contract.settlementFloorApplied,
                  }),
              ...(contract.pollinationDelivered === undefined
                ? {}
                : { pollinationDelivered: contract.pollinationDelivered }),
              ...(contract.bloomOverlapDays === undefined
                ? {}
                : { bloomOverlapDays: contract.bloomOverlapDays }),
              ...(contract.deliveryBasis === undefined
                ? {}
                : { deliveryBasis: contract.deliveryBasis }),
              ...(contract.settlementRisk === undefined
                ? {}
                : { settlementRisk: contract.settlementRisk }),
              // A live contract needs a countdown; once its end day passes it
              // needs a settlement notice instead of a silent wait.
              ...(contract.status !== 'accepted'
                ? {}
                : (() => {
                    const daysRemaining =
                      contract.yearIndex * 365 +
                      contract.endDay -
                      (clock.yearIndex * 365 + clock.day);
                    return {
                      contractDaysRemaining: daysRemaining,
                      contractSettlementDue: daysRemaining <= 0,
                      ...(daysRemaining <= 0
                        ? {
                            contractSettlementNotice: `pollination contract ${contract.id} is past its end day and awaits Night settlement`,
                          }
                        : daysRemaining <= 7 &&
                            (contract.bloomOverlapDays ?? 0) <= 0
                          ? {
                              contractSettlementNotice: `pollination contract ${contract.id} closes in ${daysRemaining} day(s) with no flowering overlap recorded; settlement will fall back to the booking fee`,
                            }
                          : {}),
                    };
                  })()),
            };
      })(),
    };
  });
}

/**
 * Effective field rate an order will actually attain: the nameplate
 * `areaRateAcH` scaled by the bound machine's and attached implement's
 * condition and near-service rate factors, matching dispatch's
 * `productiveHours` formula. Used so a planning read of a worn unit does not
 * overstate its pace.
 */
function effectiveAreaRateAcHForOrder(
  state: FarmState,
  order: WorkOrderState,
): number | undefined {
  if (order.areaRateAcH === undefined) return undefined;
  const machine =
    order.machineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === order.machineId,
        );
  if (machine === undefined) return order.areaRateAcH;
  const attachmentId =
    order.configuredAttachmentId ??
    machine.attachmentId ??
    machine.configure?.attachmentId;
  const attachment =
    attachmentId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) =>
            candidate.machineId !== machine.machineId &&
            (candidate.machineId === attachmentId ||
              candidate.equipmentId === attachmentId),
        );
  const factor =
    machineWorkRateFactor(machine.condition) *
    machineNearServiceRateFactor(machine) *
    (attachment === undefined
      ? 1
      : machineWorkRateFactor(attachment.condition) *
        machineNearServiceRateFactor(attachment));
  return Math.round(order.areaRateAcH * factor * 1000) / 1000;
}

export function buildObservationContext(
  state: FarmState,
  options: ObservationOptions,
) {
  const { clock } = state;
  const externalities = projectExternalities(state);
  const seedForWeather = options.seed;
  const climateCatalog = options.catalog?.climate;
  const todayWeather = weatherForStateRead({
    seed: seedForWeather,
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
    events: state.events,
    tick: clock.ticks,
    ...(climateCatalog === undefined ? {} : { climateCatalog }),
  });
  const weatherView = projectWeatherView(
    state,
    seedForWeather,
    todayWeather,
    climateCatalog,
  );
  const climateRegime = state.climate?.regime;
  const climateView = {
    ...(climateRegime === undefined
      ? {}
      : (() => {
          const severity = Math.max(
            0,
            Math.min(1, climateRegime.severity ?? 1),
          );
          const solarWind =
            REGIME_SOLAR_WIND[climateRegime.kind] ?? REGIME_SOLAR_WIND.neutral;
          return {
            regime: {
              regimeId: climateRegime.regimeId,
              kind: climateRegime.kind,
              severity: climateRegime.severity,
              endsYearIndex: climateRegime.endsYearIndex,
              endsDay: climateRegime.endsDay,
              precipitationMultiplier: climateRegime.precipitationMultiplier,
              temperatureDeltaC: climateRegime.temperatureDeltaC,
              growingSeasonShiftDays: climateRegime.growingSeasonShiftDays,
              effectiveShifts: {
                precipitationMultiplier:
                  1 +
                  ((climateRegime.precipitationMultiplier ?? 1) - 1) * severity,
                temperatureDeltaC:
                  (climateRegime.temperatureDeltaC ?? 0) * severity,
                growingSeasonShiftDays:
                  climateRegime.growingSeasonShiftDays ?? 0,
                solarMultiplier: 1 + (solarWind.solarMultiplier - 1) * severity,
                windMultiplier: 1 + (solarWind.windMultiplier - 1) * severity,
                et0Multiplier:
                  1 +
                  ((REGIME_ET0_MULTIPLIER[climateRegime.kind] ?? 1) - 1) *
                    severity,
              },
            },
            enablingTool: 'get_climate',
          };
        })()),
    enabledExtremePack:
      state.climate?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK,
  };
  const infrastructureView = projectInfrastructureView(
    state,
    seedForWeather,
    todayWeather,
    weatherView,
  );
  const fields = projectFieldBlocks(
    state,
    seedForWeather,
    weatherView,
    climateCatalog,
    options.catalog,
  );
  const herds = projectHerdBlocks(
    state,
    todayWeather,
    weatherView,
    seedForWeather,
    climateCatalog,
  );
  const apiary = projectApiaryBlocks(state, weatherView, seedForWeather);
  const pendingInputs = state.scheduled
    .filter(
      (item) =>
        item.kind === 'input_delivery' &&
        typeof item.productId === 'string' &&
        (item.quantity ?? 0) > 0,
    )
    .map((item) => ({
      productId: item.productId ?? '',
      quantity: item.quantity ?? 0,
      dueDay: item.dueDay,
      dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
      enablingTool: 'cancel_input_order',
      statusTool: 'get_input_market',
      orderTool: 'order_input',
    }))
    .sort(
      (left, right) =>
        left.dueYearIndex - right.dueYearIndex ||
        left.dueDay - right.dueDay ||
        compareCodeUnits(left.productId, right.productId),
    );
  const orgNodes = orgChart(state);
  const managerById = new Map(
    orgNodes.map((node) => [node.workerId, node.managerId]),
  );
  const reportsById = new Map(
    orgNodes.map((node) => [node.workerId, node.directReports]),
  );
  const criticalUnreviewed = (state.taskAssignments ?? []).filter(
    (task) =>
      (task.status === 'accepted' || task.status === 'failed') &&
      task.reviewState === undefined &&
      TASK_KIND_SPECS[task.kind]?.critical === true,
  );
  const careTool = validateRegisteredToolReference('husbandry_task');
  const crewDutyTool = validateRegisteredToolReference('manage_workforce');
  const crewReadiness = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map((worker): CrewReadinessObservation => {
      const ppe = ppeStatus(state);
      const seam = state.workerSeams?.find(
        (entry) => entry.workerId === worker.id,
      );
      // A flower cutter is qualified for a `harvest` work order only when the
      // order carries a flower crop (`requiredSpecialtyForOperation` is
      // crop-aware), so the generic operation list alone would hide the cut
      // work from the crew readout.
      const flowerCutQualified =
        seam?.specialty === 'flower_cutter' &&
        worker.skill >= WORKER_SPECIALTIES.flower_cutter.minSkill &&
        worker.fatigue < 90 &&
        worker.injury === undefined &&
        worker.illness === undefined &&
        (worker.timeOffDays ?? 0) <= 0;
      const hoursUsedToday = state.workOrders.reduce((total, order) => {
        if (
          order.operatorId !== worker.id ||
          (order.status !== 'active' &&
            order.status !== 'paused_weather' &&
            order.status !== 'paused_operator')
        ) {
          return total;
        }
        return total + (order.lastProgressHours ?? 0);
      }, 0);
      const stockChoresQualified = (
        Object.entries(SPECIALTY_TASK_REQUIREMENTS) as [TaskKind, string][]
      )
        .filter(
          ([, required]) =>
            required === 'stockperson' && seam?.specialty === 'stockperson',
        )
        .map(([kind]) => kind);
      const roster = standingDutiesFor(state);
      const assignedDuties = (roster?.duties ?? []).filter((duty) =>
        duty.assignees.includes(worker.id),
      );
      // Care chores this hand is actually qualified to bind: same skill and
      // specialty gate `husbandry_task` applies, so crew readiness links each
      // hand to the herd chores it can clear.
      const qualifiedCareTasks = CARE_TASKS.filter((task) => {
        if (task === 'milking') return false;
        if (
          worker.skill <
          (SKILL_REQUIRED_FOR_CARE_TASK[task] ?? GENERAL_CARE_MIN_SKILL)
        ) {
          return false;
        }
        const needed = SPECIALTY_FOR_CARE_TASK[task];
        return needed === undefined || seam?.specialty === needed;
      });
      const nowAbsolute = state.clock.yearIndex * 365 + state.clock.day;
      const overdueDutyIds = assignedDuties
        .filter(
          (duty) =>
            nowAbsolute - (duty.lastDoneYearIndex * 365 + duty.lastDoneDay) >=
            duty.intervalDays,
        )
        .map((duty) => duty.id)
        .slice(0, 8);
      const lastHoursWorked = (state.taskAssignments ?? [])
        .filter(
          (task) =>
            task.workerId === worker.id &&
            task.yearIndex === state.clock.yearIndex &&
            task.day === state.clock.day,
        )
        .reduce((total, task) => total + (task.hours ?? 0), 0);
      const todayDuty = (roster?.completions ?? []).find(
        (entry) =>
          entry.workerId === worker.id &&
          entry.yearIndex === state.clock.yearIndex &&
          entry.day === state.clock.day,
      );
      const boundHauls = state.workOrders.filter(
        (order) =>
          order.operatorId === worker.id &&
          order.operation === 'haul' &&
          order.effectData?.kind === 'haul_grain',
      );
      const activeHaul = boundHauls.find((order) => order.status === 'active');
      const activeLoad =
        activeHaul?.effectData?.kind !== 'haul_grain'
          ? null
          : {
              orderId: activeHaul.id,
              bushels: activeHaul.effectData.bushels,
              weightLb: Math.ceil(
                activeHaul.effectData.bushels *
                  haulBushelWeightLbForCrop(
                    state.inventory.find(
                      (lot) => lot.id === activeHaul.effectData.lotId,
                    )?.productId,
                  ),
              ),
              dest: activeHaul.effectData.dest,
              queueWaitHours: activeHaul.effectData.queueWaitHours ?? 0,
              queueIdleCostCents: activeHaul.effectData.queueIdleCents ?? 0,
              ...(() => {
                const machine = state.machinery.machines.find(
                  (entry) => entry.machineId === activeHaul.machineId,
                );
                return machine === undefined
                  ? {}
                  : { usableFuelL: lowFuelReserveObservation(machine).usableL };
              })(),
            };
      const queuedHauls = boundHauls
        .filter(
          (order) => order.status === 'queued' || order.status === 'proposed',
        )
        .map((order) => ({
          orderId: order.id,
          bushels:
            order.effectData?.kind === 'haul_grain'
              ? order.effectData.bushels
              : 0,
          dest:
            order.effectData?.kind === 'haul_grain'
              ? order.effectData.dest
              : '',
          status: order.status,
        }))
        .sort((left, right) => compareCodeUnits(left.orderId, right.orderId));
      const blockedHauls = boundHauls
        .filter(
          (order) =>
            order.status.startsWith('paused_') &&
            (order.pausedReason ?? '').length > 0,
        )
        .map((order) => {
          const reason = order.pausedReason ?? '';
          const compliance =
            /frost|axle|gvw|gross weight|payload|overload|cdl|regulat/i.test(
              reason,
            );
          const code = /frost|axle/i.test(reason)
            ? 'AXLE_FROST_LIMIT'
            : /gvw|gross weight/i.test(reason)
              ? 'GVW_BREACH'
              : /payload|overload/i.test(reason)
                ? 'PAYLOAD_EXCEEDED'
                : /cdl|regulat/i.test(reason)
                  ? 'REGULATORY_BLOCK'
                  : 'WORK_ORDER_PAUSED';
          // Name the tool that actually clears this pause: a compliance breach
          // needs a smaller/rebooked load, a no-show needs a reassignment, and
          // exhaustion needs rest; the generic resume path is the fallback.
          const enablingTool = compliance
            ? 'haul_load'
            : /operator_no_show/i.test(reason)
              ? 'delegate_work_order'
              : /operator_exhausted|no longer qualified|unavailable/i.test(
                    reason,
                  )
                ? 'rest_worker'
                : order.status === 'paused_weather'
                  ? 'advance_one_day'
                  : 'resume_work_order';
          return {
            orderId: order.id,
            code,
            reasons: [reason],
            enablingTool,
          };
        })
        .sort((left, right) => compareCodeUnits(left.orderId, right.orderId));
      return {
        workerId: worker.id,
        ...(crewDutyTool.ok ? { enablingTool: crewDutyTool.tool } : {}),
        ppeEligible: ppe.eligibleWorkers > 0,
        ppeFactor: ppe.factor,
        ppeStocked: ppe.lines.some((line) => line.quantity > 0),
        role: worker.role,
        skill: worker.skill,
        fatigue: worker.fatigue,
        resignationRisk: resignationRisk(
          worker.fatigue,
          (state.labour?.payrollOverdueDays ?? 0) > 0,
        ),
        managerId: managerById.get(worker.id) ?? ORG_OWNER_ID,
        morale: worker.morale ?? 75,
        performance: workerPerformanceReport(state, worker.id),
        certifications: [...(worker.certifications ?? [])],
        certAttempts: seam?.certAttempts ?? 0,
        nextAttemptDay: seam?.nextAttemptDay ?? null,
        certExamPassProbabilities: Object.fromEntries(
          CERT_EXAM_IDS.filter(
            (id) => !(worker.certifications ?? []).includes(id),
          ).map((id) => [id, certExamPassProbability(id, worker.skill)]),
        ),
        spendLimitCents: seam?.spendLimitCents ?? null,
        specialty: workerSpecialtyFor(state, worker.id) ?? null,
        ...(workerSpecialtyFor(state, worker.id) === 'stockperson'
          ? {
              specialtyNote:
                'stockperson binding is governed by SPECIALTY_TASK_REQUIREMENTS and SPECIALTY_FOR_CARE_TASK, not a work-order specialty map',
            }
          : {}),
        stockChoresQualified,
        dutyCount: assignedDuties.length,
        overdueDutyIds,
        standingDuties: assignedDuties.slice(0, 8).map((duty) => {
          const due =
            duty.lastDoneYearIndex * 365 + duty.lastDoneDay + duty.intervalDays;
          const dueYearIndex = Math.floor(due / 365);
          return {
            id: duty.id,
            task: duty.task,
            intervalDays: duty.intervalDays,
            dueDay: due - dueYearIndex * 365,
            ...(crewDutyTool.ok ? { enablingTool: crewDutyTool.tool } : {}),
          };
        }),
        dutyStatus: todayDuty?.status ?? 'none',
        lastHoursWorked,
        nightExposureCount: seam?.nightExposureCount ?? 0,
        nightWorkExposure: worker.nightWorkExposure ?? 0,
        parlorQualified: operatorQualifiedForOperation(
          state,
          worker.id,
          'milking',
        ),
        hourlyWageCents: worker.hourlyWageCents,
        noShowProb: noShowProbFor(state, worker.id),
        hoursUsedToday,
        shiftHours: worker.shiftHours,
        timeOffDays: worker.timeOffDays ?? 0,
        available: workerAvailable(worker, worker.shiftHours),
        overtimeMultiplier: TASK_OVERTIME_MULTIPLIER,
        cdlExemptMiles: seam?.cdlExemptMiles ?? FARM_CDL_EXEMPT_MILES,
        activeLoad,
        queuedHauls,
        blockedHauls,
        ...(worker.injury === undefined ? {} : { injury: worker.injury }),
        ...(worker.illness === undefined ? {} : { illness: worker.illness }),
        flowerCutQualified,
        qualifiedOperations: WORK_ORDER_OPERATIONS.filter(
          (operation) =>
            operatorQualifiedForOperation(state, worker.id, operation) ||
            (operation === 'harvest' && flowerCutQualified),
        ),
        qualifiedCareTasks,
        directReports: [...(reportsById.get(worker.id) ?? [])],
        spanUsed: reportsById.get(worker.id)?.length ?? 0,
        spanLimit: worker.role === 'foreman' ? FOREMAN_SPAN_OF_CONTROL : 0,
        reviewThreshold: seam?.reviewThreshold ?? null,
        autoVerify: seam?.autoVerify ?? false,
        taskReviewScore: (() => {
          const pending = criticalUnreviewed.find(
            (task) =>
              task.managerId === worker.id || task.workerId === worker.id,
          );
          return pending === undefined ? null : taskReviewScore(state, pending);
        })(),
      };
    })
    .sort((left, right) => compareCodeUnits(left.workerId, right.workerId));
  const dayMinTempC = todayWeather?.tMinC;
  const careStatusFor = (herd: FarmState['livestock'][number]) => {
    const need = herdCareNeed(
      state,
      herd,
      dayMinTempC === undefined ? {} : { tMinC: dayMinTempC },
    );
    return careStatus(herd, clock, {
      feedKg: need.feedKg,
      waterL: need.waterL,
    });
  };
  const herdCare = state.livestock
    .filter(
      (herd) =>
        careStatusFor(herd).reasons.length > 0 ||
        (herd.healthPct ?? 100) < 70 ||
        (herd.feedReserveKg ?? 0) <= 0 ||
        (herd.waterReserveL ?? 0) <= 0 ||
        herd.disease !== undefined ||
        (herd.treatments?.length ?? 0) > 0,
    )
    .map((herd): HerdCareObservation => {
      const status = careStatusFor(herd);
      const presentBecause: string[] = [];
      if (status.reasons.length === 0) {
        if ((herd.healthPct ?? 100) < 70)
          presentBecause.push('health_below_70');
        if (herd.disease !== undefined) presentBecause.push('disease');
        if ((herd.treatments?.length ?? 0) > 0)
          presentBecause.push('treatment');
      }
      const dueTasks = new Set(
        status.reasons.map((reason) => careTaskForReason(reason) ?? reason),
      );
      const blockedCapabilities: string[] = [];
      const alternatives: string[] = [];
      if (dueTasks.has('water')) {
        const waterStructure = state.structures.find(
          (structure) => structure.id === 'water_system',
        );
        const waterStatus =
          waterStructure === undefined
            ? null
            : waterSystemStatus(
                state,
                herd,
                options.seed ?? 'farmbench',
                state.clock.day,
              );
        if (waterStructure === undefined || waterStatus?.failed === true) {
          blockedCapabilities.push('water_system');
          alternatives.push('repair_structure');
          if (
            waterStatus !== null &&
            (waterStatus.failedPumpAssetIds.length > 0 ||
              waterStatus.failedWellAssetIds.length > 0)
          ) {
            alternatives.push('repair_infrastructure_asset');
          }
        }
      }
      if (dueTasks.has('feed')) {
        const hasRationLot = state.inventory.some(
          (lot) =>
            lot.unit === 'kg' &&
            lot.quantity > 0 &&
            isRationProduct(lot.productId),
        );
        if (!hasRationLot) alternatives.push('order_input');
      }
      if (dueTasks.size > 0) {
        const employedWorkers = (state.labour?.workers ?? []).filter(
          (worker) => worker.employed,
        );
        const anyQualified = employedWorkers.some((worker) => {
          const specialty = state.workerSeams?.find(
            (seam) => seam.workerId === worker.id,
          )?.specialty;
          return [...dueTasks].some((task) => {
            if (
              worker.skill <
              (SKILL_REQUIRED_FOR_CARE_TASK[
                task as keyof typeof SKILL_REQUIRED_FOR_CARE_TASK
              ] ?? GENERAL_CARE_MIN_SKILL)
            ) {
              return false;
            }
            const needed =
              SPECIALTY_FOR_CARE_TASK[
                task as keyof typeof SPECIALTY_FOR_CARE_TASK
              ];
            return needed === undefined || specialty === needed;
          });
        });
        if (!anyQualified) {
          blockedCapabilities.push('qualified_crew');
          alternatives.push('hire_worker', 'assign_task');
        }
      }
      const diagnostics = latestHerdDiagnostics(herd).map(
        ({ kind, value, basis, yearIndex, day }) => ({
          kind,
          value,
          basis,
          yearIndex,
          day,
        }),
      );
      const housing =
        herd.housingId === undefined
          ? undefined
          : (state.housings ?? []).find(
              (candidate) => candidate.id === herd.housingId,
            );
      const assignedHead = state.livestock
        .filter((candidate) => candidate.housingId === herd.housingId)
        .reduce((total, candidate) => total + candidate.head, 0);
      return {
        herdId: herd.id,
        due: [...status.reasons],
        beddingAgeDays: status.lastBeddingDays,
        neglected: status.neglected,
        healthPenaltyPerDay: status.healthPenaltyPerDay,
        withdrawalTicks: Math.max(
          0,
          ...(herd.treatments ?? []).map((treatment) =>
            withdrawalTicksRemaining(treatment, clock.ticks),
          ),
        ),
        ...(herd.disease === undefined
          ? {}
          : {
              disease: {
                pathogen: herd.disease.pathogen,
                severity: herd.disease.severity,
                quarantined: herd.disease.quarantined,
                contactFactor: withinHerdContactFactor({
                  densityRatio:
                    herd.head /
                    Math.max(1, herdHousingCapacityHead(herd, state.housings)),
                  ranging: herd.housing === 'range',
                  sharedWater: herdSharesWaterWith(herd, state.livestock),
                }),
                neighbourPressure: neighbourIntroductionMultiplier(
                  herd,
                  state.livestock,
                  {
                    seed: options.seed ?? 'farmbench',
                    day: clock.day,
                    yearIndex: clock.yearIndex,
                    phase: clock.phase,
                  },
                ),
              },
            }),
        housingHeadroom:
          housing === undefined ? null : housing.capacityHead - assignedHead,
        ...(diagnostics.length > 0 ? { diagnostics } : {}),
        ...(presentBecause.length > 0 ? { presentBecause } : {}),
        ...(blockedCapabilities.length > 0 ? { blockedCapabilities } : {}),
        ...(alternatives.length > 0 ? { alternatives } : {}),
        ...(careTool.ok ? { enablingTool: careTool.tool } : {}),
      };
    })
    .sort((left, right) => compareCodeUnits(left.herdId, right.herdId));
  const longestWaiting = longestWaitingQueued(state.workOrders, clock.ticks);
  const workOrders = state.workOrders
    .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
    .map(
      (order): WorkOrderObservation => ({
        id: order.id,
        operation: order.operation,
        fieldId: order.fieldId,
        status: order.status,
        allowedTransitions: allowedWorkOrderTransitions(order.status),
        progressPct: order.progressPct,
        pausedReason: order.pausedReason,
        priority: order.priority,
        pausedDays: pausedDays(order, clock.day, clock.yearIndex),
        overdueDays: overdueDays(order, clock.day, clock.yearIndex),
        basePriority: order.priority - (order.overdueBumps ?? 0),
        overdueBumps: order.overdueBumps ?? 0,
        bumpCap: OVERDUE_BUMP_CAP,
        bumpsRemaining: Math.max(
          0,
          OVERDUE_BUMP_CAP - (order.overdueBumps ?? 0),
        ),
        nextBumpPriority:
          (order.overdueBumps ?? 0) < OVERDUE_BUMP_CAP
            ? order.priority + 1
            : null,
        ...(order.effectData?.kind === 'plant_crop'
          ? {
              cropId: order.effectData.cropId,
              seedUnits: order.effectData.seedUnits,
              seedUnit: order.effectData.seedUnit,
              ...(order.effectData.seedExpenseCents === undefined
                ? {}
                : { seedExpenseCents: order.effectData.seedExpenseCents }),
              seedSettled: order.effectData.seedSettled === true,
            }
          : {}),
        ...(order.areaRateAcH === undefined
          ? {}
          : { areaRateAcH: order.areaRateAcH }),
        ...(order.lastProgressHours === undefined
          ? {}
          : { lastProgressHours: order.lastProgressHours }),
        ...(order.lastProgressTick === undefined
          ? {}
          : { lastProgressTick: order.lastProgressTick }),
        ...(order.totalDistanceKm === undefined
          ? {}
          : { totalDistanceKm: order.totalDistanceKm }),
        ...(order.remainingDistanceKm === undefined
          ? {}
          : { remainingDistanceKm: order.remainingDistanceKm }),
        dueDay: order.dueDay,
        createdTick: order.createdTick,
        startedTick: order.startedTick,
        ...(order.createdTick === undefined
          ? {}
          : {
              createdDay:
                (Math.floor(order.createdTick / PHASES_PER_DAY) %
                  DAYS_PER_CROP_YEAR) +
                1,
              createdYearIndex: Math.floor(
                order.createdTick / (PHASES_PER_DAY * DAYS_PER_CROP_YEAR),
              ),
            }),
        ...(order.status === 'queued'
          ? (() => {
              const waitTicks = queueWaitTicks(order, clock.ticks);
              return {
                fairness: {
                  waitTicks,
                  waitDays: Math.round(waitTicks / PHASES_PER_DAY),
                  starvationWaitTicks: STARVATION_WAIT_TICKS,
                  longestWaiting: longestWaiting?.id === order.id,
                },
              };
            })()
          : {}),
        ...(order.dueYearIndex === undefined
          ? {}
          : { dueYearIndex: order.dueYearIndex }),
        pausedDay: order.pausedDay,
        pausedYearIndex: order.pausedYearIndex,
        ...(order.stale === undefined ? {} : { stale: order.stale }),
        ...(order.resumeConditions === undefined
          ? {}
          : { resumeConditions: order.resumeConditions }),
        machineId: order.machineId,
        operatorId: order.operatorId,
        acres: order.acres,
        ...workOrderGateView(state, order, options.catalog?.equipment),
        ...workOrderCoverageSlice(order),
        ...(order.domain === undefined ? {} : { domain: order.domain }),
        ...(order.enterpriseId === undefined
          ? {}
          : { enterpriseId: order.enterpriseId }),
        ...zoneWorkOrderSlice(order),
        enablingTool:
          order.status === 'proposed' || order.status.startsWith('paused_')
            ? 'activate_work_order'
            : 'get_work_order_resume',
      }),
    )
    .sort(byId);
  const activeEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick > clock.ticks,
  );
  const recentlyCompletedWorkOrders = state.workOrders
    .filter((order) => TERMINAL_WORK_ORDER_STATUSES.has(order.status))
    .slice(-10)
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      status: order.status,
      progressPct: order.progressPct,
      allowedTransitions: allowedWorkOrderTransitions(order.status),
    }));
  return {
    externalities,
    weatherView,
    climateView,
    infrastructureView,
    fields,
    herds,
    apiary,
    pendingInputs,
    criticalUnreviewed,
    crewReadiness,
    herdCare,
    workOrders,
    recentlyCompletedWorkOrders,
    activeEvents,
    todayWeather,
    foremanAllowlist: [...FOREMAN_TASK_ALLOWLIST],
    foremanChoreAllowlist: [...FOREMAN_TASK_ALLOWLIST],
    foremanAllowedOperations: [...FOREMAN_ALLOWED_OPERATIONS],
    foremanBlockedOperations: [...FOREMAN_BLOCKED_OPERATIONS],
    taskKindMinSkill: Object.fromEntries(
      Object.entries(TASK_KIND_SPECS).map(([kind, spec]) => [
        kind,
        spec.minSkill,
      ]),
    ) as Record<string, number>,
  };
}
// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
/** Missing lifecycle-duty rows on chains that are open or closing today. */
function chainAuditAlerts(state: FarmState): AlertObservation[] {
  const report = chainAuditReport(state);
  const applicable = applicableChainIdsForState(state);
  const openChains = LIFECYCLE_CHAINS.filter(
    (chain) =>
      applicable.has(chain.id) &&
      (chainSeasonStage(chain, state.clock.day) === 'open' ||
        chainSeasonStage(chain, state.clock.day) === 'closing'),
  );
  if (openChains.length === 0) return [];
  const openIds = new Set(openChains.map((chain) => chain.id));
  const missing = report.rows.filter(
    (row) => openIds.has(row.chainId) && row.status === 'missing',
  );
  if (missing.length === 0) return [];
  const closing = openChains.some(
    (chain) => chainSeasonStage(chain, state.clock.day) === 'closing',
  );
  return [
    {
      id: 'chain:audit_missing',
      kind: 'work_order',
      severity: closing ? 'high' : 'medium',
      message: closing
        ? `${missing.length} lifecycle duty row(s) missing while a chain window is closing — call get_chain_audit, then record_chain_audit before Night`
        : `${missing.length} lifecycle duty row(s) missing on open chains — call get_chain_audit, then record_chain_audit`,
      enablingTool: 'get_chain_audit',
      data: {
        missing: missing
          .map((row) => `${row.chainId}/${row.dutyId}`)
          .slice(0, 12),
        chains: [...openIds],
      },
    },
  ];
}

/** Builds the alert, deadline and remaining observation sections. */
export function buildObservationTail(
  state: FarmState,
  options: ObservationOptions,
  context: ReturnType<typeof buildObservationContext>,
) {
  const { clock } = state;
  const { todayWeather, activeEvents, criticalUnreviewed, workOrders } =
    context;
  const alerts: AlertObservation[] = [
    ...activeEvents.map((event) => ({
      id: `event:${event.id}`,
      kind: 'event' as const,
      message: event.name,
      severity: event.severity,
      expiresAtTick: event.expiresAtTick,
      enablingTool:
        event.eventId === 'price_spike' ? 'get_spot_quote' : 'get_events',
    })),
    ...workOrders
      .filter(
        (order) =>
          order.status === 'paused_weather' ||
          order.status === 'paused_operator' ||
          order.status === 'paused_zone_blocked' ||
          order.status === 'queued' ||
          order.status === 'proposed',
      )
      .map((order) => ({
        id: `work_order:${order.id}`,
        kind: 'work_order' as const,
        message:
          order.status === 'proposed'
            ? `${order.operation} order ${order.id} is proposed, not scheduled — call activate_work_order with machine_id and operator to run it`
            : order.status === 'paused_operator' &&
                order.pausedReason === 'machine breakdown'
              ? `${order.operation} order ${order.id} is paused by a machine breakdown — call repair_machine, then activate_work_order with machine_id and operator to resume`
              : order.status === 'paused_operator' &&
                  order.pausedReason?.startsWith('machine refuel') === true
                ? `${order.operation} order ${order.id} is paused with a dry tank — call refuel, then activate_work_order with machine_id and operator to resume`
                : order.status === 'paused_operator' &&
                    (order.pausedReason === 'operator_exhausted' ||
                      order.pausedReason === 'operator no longer qualified')
                  ? order.operatorId === 'W-owner'
                    ? `${order.operation} order ${order.id} is paused because the owner is unavailable — rest via advance_one_day, then call resume_work_order with operatorId W-owner to resume`
                    : `${order.operation} order ${order.id} is paused because the operator is unavailable — call rest_worker, then delegate_work_order to reassign and resume_work_order to continue`
                  : order.status === 'paused_zone_blocked'
                    ? `${order.operation} order ${order.id} is paused by a zone block — call get_zone_status and resume_work_order to continue`
                    : order.status === 'queued'
                      ? `${order.operation} order ${order.id} is queued (priority ${order.priority}, due ${order.dueDay ?? 'unscheduled'}) — free a machine/operator slot or call get_action_capacity`
                      : order.status === 'paused_weather'
                        ? `${order.operation} order ${order.id} is paused by weather — check conditions and call resume_work_order to re-validate gates`
                        : (order.pausedReason ?? order.status),
        status: order.status,
        ...(() => {
          const gates: string[] = [];
          if (order.operatorQualified === false)
            gates.push('operator not qualified');
          if (order.daylightLegal === false) gates.push('no field daylight');
          if (order.machineServiceDue === true)
            gates.push('machine service due');
          if (order.automation?.withinBackup === false) {
            gates.push('automation load exceeds backup');
          }
          if (order.resumeConditions !== undefined) gates.push('resume gates');
          return gates.length === 0 ? {} : { requires: gates.join('; ') };
        })(),
        ...(() => {
          const enablingTool =
            order.status === 'proposed'
              ? 'activate_work_order'
              : order.status === 'paused_operator' &&
                  order.pausedReason === 'machine breakdown'
                ? 'repair_machine'
                : order.status === 'paused_operator' &&
                    order.pausedReason?.startsWith('machine refuel') === true
                  ? 'refuel'
                  : order.status === 'paused_operator' &&
                      (order.pausedReason === 'operator_exhausted' ||
                        order.pausedReason === 'operator no longer qualified')
                    ? order.operatorId === 'W-owner'
                      ? 'advance_one_day'
                      : 'delegate_work_order'
                    : order.status === 'paused_zone_blocked'
                      ? 'get_zone_status'
                      : order.status === 'queued'
                        ? 'get_action_capacity'
                        : order.status === 'paused_weather'
                          ? 'resume_work_order'
                          : undefined;
          return enablingTool === undefined ? {} : { enablingTool };
        })(),
      })),
  ].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  const reviewBacklogAlert: AlertObservation[] =
    criticalUnreviewed.length > 0
      ? [
          {
            id: 'crew:review_backlog',
            kind: 'work_order',
            severity:
              (state.taskAssignments ?? []).length >=
              FOUNDATION_BOUNDS.maxTaskAssignments
                ? 'critical'
                : (state.taskAssignments ?? []).length >=
                    TASK_ASSIGNMENT_RETENTION_LIMIT
                  ? 'high'
                  : 'medium',
            message: `${criticalUnreviewed.length} critical delegated task(s) unreviewed; call verify_task before Night`,
            enablingTool: 'verify_task',
          },
        ]
      : [];
  const orgNodesForGates = orgChart(state);
  const managerByIdForGates = new Map(
    orgNodesForGates.map((node) => [node.workerId, node.managerId]),
  );
  const foremanIdsForGates = new Set(
    orgNodesForGates
      .filter((node) => node.role === 'foreman')
      .map((node) => node.workerId),
  );
  const foremanGatedOrders = workOrders.filter((order) => {
    if (order.status !== 'queued') return false;
    if (
      !(FOREMAN_BLOCKED_OPERATIONS as readonly string[]).includes(
        order.operation,
      )
    ) {
      return false;
    }
    const managerId =
      order.operatorId === null
        ? undefined
        : managerByIdForGates.get(order.operatorId);
    return managerId !== undefined && foremanIdsForGates.has(managerId);
  });
  const foremanBlockedAlert: AlertObservation[] =
    foremanGatedOrders.length > 0
      ? [
          {
            id: 'crew:foreman_blocked_order',
            kind: 'work_order',
            severity: 'medium',
            message: `${foremanGatedOrders.length} queued spray/harvest order(s) have only a foreman supervisor; the owner must delegate them`,
            enablingTool: 'delegate_work_order',
          },
        ]
      : [];
  const zoneAlerts = zoneBriefingAlerts(state);
  const generatorReserveAlert = lowGeneratorReserveAlert(state);
  const campaignAlert: AlertObservation[] = (() => {
    const campaign = state.runConfig?.activeDisasterCampaign;
    if (campaign === undefined) return [];
    const schedule = compoundDisasterSchedule(
      campaign.campaignId,
      campaign.startDay,
    );
    const lastStep = schedule[schedule.length - 1];
    if (lastStep === undefined || state.clock.day > lastStep.endDay) return [];
    const activeSteps = activeCompoundDisasters(
      campaign.campaignId,
      campaign.startDay,
      state.clock.day,
    );
    const nextStep = schedule.find((step) => step.startDay > state.clock.day);
    const hazards = activeHazardCount(state, activeSteps, campaign.campaignId);
    return [
      {
        id: `campaign:${campaign.campaignId}`,
        kind: 'event',
        severity: 'medium',
        message:
          nextStep === undefined
            ? `${campaign.campaignId} campaign active (${activeSteps.length} stage(s)); compound factor ${compoundEventFactor(hazards)}`
            : `${campaign.campaignId} campaign active; next stage ${nextStep.kind} on day ${nextStep.startDay}`,
        enablingTool: 'get_disaster_campaign',
        data: {
          campaignId: campaign.campaignId,
          startDay: campaign.startDay,
          compoundFactor: compoundEventFactor(hazards),
        },
      },
    ];
  })();
  const alertFanIn: AlertObservation[] = [
    ...alerts,
    ...reviewBacklogAlert,
    ...foremanBlockedAlert,
    ...campaignAlert,
    ...zoneAlerts,
    ...wildlifeAlerts(state).map((alert) => ({
      ...alert,
      basis: 'advisory-projection' as const,
      settlementInput: false as const,
    })),
    ...operationsLogAlerts(state),
    ...chainAuditAlerts(state),
    ...herdHealthAlerts(state),
    ...herdPressureAlerts(state, options.seed),
    ...incidentAlerts(state),
    ...perennialBlockAlerts(state),
    ...perennialPaybackAlerts(state),
    ...beneficialExpiryAlerts(state),
    ...securityAlerts(state),
    ...intercropAlerts(state),
    ...speciesChoreAlerts(state),
    ...sheepShearAlerts(state),
    ...imageryAlerts(state),
    ...advancedReproductionAlerts(state),
    ...landEnterpriseAlerts(state),
    ...sprayerHygieneAlerts(state),
    ...standingDutyAlerts(state),
    ...forageAlerts(state),
    ...consultationAlerts(state),
    ...manureAlerts(state),
    ...poultryAlerts(state),
    ...poultryNextActions(state),
    ...apiaryAlerts(state, observationCatalogBundle()?.apiary.colony),
    ...predationAlerts(state, options.seed),
    ...workWindowAlerts(state),
    ...greenhouseAlerts(state),
    ...transplantAlerts(state),
    ...waterOpsAlerts(state),
    ...waterRightExpiryAlerts(state),
    ...shopAlerts(state),
    ...marketRhythmAlerts(state),
    ...harvestLogisticsAlerts(state),
    ...herdWorkAlerts(state),
    ...valueAddedAlerts(state),
    ...postharvestAlerts(state),
    ...weedManagementAlerts(state),
    ...pestObservationAlerts(state, options.catalog),
    ...pestForecastAlerts(state, options.seed),
    ...soilAmendmentAlerts(state),
    ...limeStalenessAlerts(state),
    ...automationAssetConditionAlerts(state).map((alert) => ({
      ...alert,
      kind: 'event' as const,
    })),
    ...(generatorReserveAlert === undefined
      ? []
      : [{ ...generatorReserveAlert, kind: 'event' as const }]),
    ...enterpriseAlerts(state),
    ...communityAlerts(state),
    ...environmentalReadinessAlerts(state, todayWeather),
  ].map((alert) => {
    const typed = alert as AlertObservation;
    const inferred =
      typed.enablingTool ??
      salesAlertEnablingTool(typed) ??
      typed.requires ??
      /call ([a-z][a-z0-9_]*)/.exec(typed.message)?.[1];
    return {
      ...typed,
      ...(inferred === undefined ? {} : { enablingTool: inferred }),
    };
  });
  const allAlerts = mergeAlertsById(alertFanIn).sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  const catalogAuctionDeadlines: DeadlineObservation[] = (() => {
    const catalog = observationCatalogBundle();
    if (catalog === undefined) return [];
    const heldParcels = new Set(
      state.land.parcels.map((parcel) => parcel.parcelId),
    );
    const recordedAuctionById = new Map(
      (state.landAuctions?.lots ?? []).map((lot) => [lot.id, lot] as const),
    );
    const nowOrdinal = clock.yearIndex * 365 + clock.day;
    return catalog.landAuctions.auctions.flatMap((auction) => {
      if (heldParcels.has(auction.parcel_id)) return [];
      const recorded = recordedAuctionById.get(auction.id);
      if (recorded !== undefined && recorded.status !== 'open') return [];
      const closesOrdinal = auction.closes_day;
      if (nowOrdinal > closesOrdinal) return [];
      const daysUntil = closesOrdinal - nowOrdinal;
      if (daysUntil > NAMED_DEADLINE_HORIZON_DAYS) return [];
      return [
        {
          id: `auction:close:${auction.id}`,
          kind: 'auction_close',
          dueYearIndex: 0,
          dueDay: auction.closes_day,
          daysUntil,
          amountCents: null,
          enablingTool: 'bid_on_land_auction',
          severity:
            daysUntil <= 1
              ? ('high' as const)
              : daysUntil <= 3
                ? ('medium' as const)
                : ('low' as const),
        },
      ];
    });
  })();
  const named = [
    ...namedDeadlines(state, clock.yearIndex, clock.day),
    ...catalogAuctionDeadlines,
  ]
    .filter((deadline) => deadline.daysUntil <= NAMED_DEADLINE_HORIZON_DAYS)
    .map((deadline) =>
      deadline.daysUntil >= 0
        ? deadline
        : {
            ...deadline,
            daysUntil: Math.max(deadline.daysUntil, -7),
            overdue: true,
          },
    );
  const seenDeadlineIds = new Set<string>();
  const deadlines = [
    ...named,
    ...[
      ...state.obligations.map((obligation) =>
        obligationDeadline(obligation, clock.yearIndex, clock.day),
      ),
      ...state.scheduled
        .filter((item) => valueAddedDeadlineRowIsLive(state, item))
        .map((item) => scheduledDeadline(item, clock.yearIndex, clock.day)),
    ].filter((deadline) => deadline.daysUntil <= NEAR_TERM_DEADLINE_DAYS),
  ]
    .filter((deadline) => {
      if (seenDeadlineIds.has(deadline.id)) return false;
      seenDeadlineIds.add(deadline.id);
      return true;
    })
    .sort(
      (left, right) => left.daysUntil - right.daysUntil || byId(left, right),
    );
  const coldExposureNotices: NoticeObservation[] =
    state.machinery.machines.flatMap((machine) => {
      const comparator = machineColdExposureComparator({
        machineId: machine.machineId,
        yearIndex: clock.yearIndex,
        day: clock.day,
        temperatureC:
          ((context.todayWeather?.tMinC ?? 10) +
            (context.todayWeather?.tMaxC ?? 20)) /
          2,
        winterDiesel: machine.winterDiesel === true,
        ...(machine.fuelTankL === undefined
          ? {}
          : { fuelTankL: machine.fuelTankL }),
        ...(machine.winterExposureEligible === undefined
          ? {}
          : { winterExposureEligible: machine.winterExposureEligible }),
        laidUp: layUpCoverActive(state, machine, clock.yearIndex),
      });
      if (comparator === undefined) return [];
      return [
        {
          id: comparator.id,
          code: 'MACHINE_COLD_EXPOSURE_COMPARATOR',
          message: `${comparator.machineId} night ${comparator.yearIndex}:${comparator.day} at ${comparator.temperatureC.toFixed(1)} C: exposed loss ${comparator.exposedLossPct}% vs laid-up ${comparator.laidUpLossPct}% (avoided ${comparator.avoidedLossPct}%); enabling tool ${comparator.enablingTool}. Advisory only; no settlement change.`,
          day: comparator.day,
          yearIndex: comparator.yearIndex,
          phase: clock.phase,
          date: resolveDate(comparator.yearIndex, comparator.day, clock.phase),
          severity: noticeSeverity('MACHINE_COLD_EXPOSURE_COMPARATOR'),
          enablingTool: comparator.enablingTool,
        },
      ];
    });
  const allNotices = mergeNoticesById([
    ...state.notices.map((notice): NoticeObservation => {
      const resolved = noticeEnablingTool(notice);
      const enablingTool = resolved.enablingTool;
      return {
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex ?? state.clock.yearIndex,
        phase: notice.phase,
        date: resolveDate(state.clock.yearIndex, notice.day, notice.phase),
        severity: resolved.severity ?? noticeSeverity(notice.code),
        ...(enablingTool === undefined ? {} : { enablingTool }),
      };
    }),
    ...coldExposureNotices,
  ]);
  const bySeverityThenId = (
    left: NoticeObservation,
    right: NoticeObservation,
  ): number =>
    noticePriority(left) - noticePriority(right) || byId(left, right);
  const actionableNotices = allNotices
    .filter((notice) => notice.enablingTool !== undefined)
    .sort(bySeverityThenId);
  const passiveNotices = allNotices
    .filter((notice) => notice.enablingTool === undefined)
    .sort(bySeverityThenId);
  // Priority slice: pond notices carry a due day (stock at risk) and resolve
  // to manage/harvest tools, so they are kept ahead of generic actionable
  // notices when the 100-notice cap binds. Below the cap this keeps exactly
  // the same set as the plain tail slice.
  const priorityIds = new Set(
    actionableNotices
      .filter(
        (notice) =>
          notice.code.startsWith('POND_') ||
          notice.enablingTool === 'manage_fish_pond' ||
          notice.enablingTool === 'harvest_fish_pond',
      )
      .map((notice) => notice.id),
  );
  const keptPriority = actionableNotices.filter((notice) =>
    priorityIds.has(notice.id),
  );
  const keptOther = actionableNotices
    .filter((notice) => !priorityIds.has(notice.id))
    .slice(0, Math.max(0, MAX_OBSERVED_NOTICES - keptPriority.length));
  const keptActionable = [...keptPriority, ...keptOther].slice(
    0,
    MAX_OBSERVED_NOTICES,
  );
  const passiveRoom = MAX_OBSERVED_NOTICES - keptActionable.length;
  // LOD downgrades are a fidelity loss the agent must never lose to the cap:
  // keep them ahead of the passive filler even when there are 100+ notices.
  const priorityPassive = passiveNotices.filter(
    (notice) => notice.code === GRID_LOD_NOTICE_CODE,
  );
  const keptPassive = [
    ...priorityPassive,
    ...passiveNotices
      .filter((notice) => notice.code !== GRID_LOD_NOTICE_CODE)
      .slice(0, Math.max(0, passiveRoom - priorityPassive.length)),
  ].slice(0, Math.max(0, passiveRoom));
  const notices = [...keptActionable, ...keptPassive].sort(byId);
  const noticesDropped = allNotices.length - notices.length;

  const dayEvents = state.events
    .filter(
      (event) =>
        event.startTick <= clock.ticks &&
        event.yearIndex === clock.yearIndex &&
        event.day === clock.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const postings = state.ledger.postings
    .filter((posting) => {
      const postingClock = clockAtTick(posting.tick);
      return (
        posting.tick <= clock.ticks &&
        postingClock.yearIndex === clock.yearIndex &&
        postingClock.day === clock.day
      );
    })
    .map(
      (posting): DayPostingObservation => ({
        id: posting.id,
        memo: posting.memo,
        phase: posting.phase,
        tick: posting.tick,
        entries: posting.entries,
      }),
    );
  const yesterday =
    options.includeYesterday === false ? undefined : previousDayResult(state);
  const transcript =
    options.transcript === undefined
      ? undefined
      : options.transcript
          .filter(
            (entry) =>
              entry.tick <= clock.ticks &&
              clockAtTick(entry.tick).yearIndex === clock.yearIndex &&
              clockAtTick(entry.tick).day === clock.day,
          )
          .map((entry) => ({ ...entry, toolCalls: [...entry.toolCalls] }));

  const obligations = upcomingObligationItems(state, 14);
  // The operating line is available credit, not cash: a payable wall is only
  // real when cash plus undrawn line headroom cannot cover it. `project`,
  // `borrow_operating_line` and the Night auto-draw all read the one
  // `operatingLineDrawCeilingCents` authority so they cannot disagree.
  const lineHeadroomCents = Math.max(
    0,
    operatingLineDrawCeilingCents(state) - state.finance.debtCents,
  );
  const availableCoverCents = state.finance.cashCents + lineHeadroomCents;
  let cumulativePayables = 0;
  let runwayDays: number | null = null;
  const orderedItems = [...obligations.items].sort(
    (left, right) =>
      left.dueYearIndex * 365 +
      left.dueDay -
      (right.dueYearIndex * 365 + right.dueDay),
  );
  for (const item of orderedItems) {
    cumulativePayables += item.amountCents;
    if (cumulativePayables > availableCoverCents) {
      runwayDays = Math.max(
        0,
        (item.dueYearIndex - clock.yearIndex) * 365 + item.dueDay - clock.day,
      );
      break;
    }
  }
  const cashFlow = {
    horizonDays: 14,
    payableCents: obligations.totalCents,
    overdueCents: obligations.overdueCents,
    prepaidInTransitCents: obligations.prepaidInTransitCents,
    lineHeadroomCents,
    runwayDays:
      state.finance.cashCents < 0 && lineHeadroomCents === 0 ? 0 : runwayDays,
    critical: obligations.totalCents > availableCoverCents,
    enablingTool: 'project_cash_flow',
    obligationsTool: 'get_upcoming_obligations',
  };
  const cashFlowAlerts: AlertObservation[] = cashFlow.critical
    ? [
        {
          id: 'cash_flow:payable_wall',
          kind: 'finance' as const,
          // A payable wall is a solvency prompt: critical keeps it ahead of
          // routine high alerts when the prompt trims to its cap.
          severity: 'critical' as const,
          message: `Projected cash shortfall: ${obligations.totalCents - availableCoverCents} cents of payables due within 14 days exceed cash plus undrawn operating-line headroom; call project_cash_flow to plan cover`,
          enablingTool: 'project_cash_flow',
        },
      ]
    : [];

  const crewHired =
    state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
  const capacityResources = capacityResourcesForState(
    state,
    undefined,
    options.catalog?.equipment,
  );
  const currentPhaseCapacity = phaseCapacity(state.clock, capacityResources);
  const phaseCapacities = PHASES.map((phase) =>
    phaseCapacity({ ...state.clock, phase }, capacityResources),
  );
  const serviceableTrucks = state.machinery.machines.filter((machine) =>
    isTruckMachine(machine, clock.yearIndex, clock.day),
  ).length;
  const truckSlotsBound = boundTruckSlots(state.workOrders, state);
  const capacity = {
    active: workOrders.filter((order) => order.status === 'active').length,
    queued: workOrders.filter((order) => order.status === 'queued').length,
    paused: workOrders.filter((order) => order.status.startsWith('paused_'))
      .length,
    machineSlots: capacityResources.machines,
    powerUnitSlots: capacityResources.powerUnitSlots ?? null,
    crewSlots: capacityResources.crew ?? 1,
    phase: clock.phase,
    windowHours: currentPhaseCapacity.windowHours,
    daylightHours: currentPhaseCapacity.daylightHours,
    fieldHours: currentPhaseCapacity.fieldHours,
    overtimeHours: currentPhaseCapacity.overtimeHours,
    crewHours: currentPhaseCapacity.crewHours,
    machineHours: currentPhaseCapacity.machineHours,
    truckHours: currentPhaseCapacity.truckHours,
    truckSlots: capacityResources.trucks,
    truckSlotsBound,
    truckSlotsFree: Math.max(0, capacityResources.trucks - truckSlotsBound),
    phases: phaseCapacities.map((entry) => ({
      phase: entry.phase,
      windowHours: entry.windowHours,
      daylightHours: entry.daylightHours,
      fieldHours: entry.fieldHours,
      overtimeHours: entry.overtimeHours,
      crewHours: entry.crewHours,
      machineHours: entry.machineHours,
      truckHours: entry.truckHours,
    })),
    overheadReserveHours: resolveOverheadReserveHours(state, capacityResources),
    overheadReserveHoursPerDay: overheadReserveHoursForState(state),
    serviceableTrucks,
    totalMachines: state.machinery.machines.length,
    repairSpendCents: machineryConditionRepairProjection(state).repairCashCents,
    laidUpMachines: state.machinery.machines.filter((machine) =>
      machineLaidUpForYear(machine, clock.yearIndex),
    ).length,
    bindingConstraint: bindingConstraintForCapacity(
      capacityResources,
      boundMachineIds(state.workOrders).length,
      boundOperatorIds(state.workOrders).length,
      capacityResources.crew ?? 1,
    ),
    outOfServiceMachines: state.machinery.machines.filter(
      (machine) => machine.condition <= 0 || machine.outOfService === true,
    ).length,
    lowConditionMachines: state.machinery.machines.filter(
      (machine) => machine.condition > 0 && machine.condition < 50,
    ).length,
    enablingTool: 'get_action_capacity',
  };
  const visibleOpportunities = visibleValidatedProfitOpportunities(state);
  const salesView = buildSalesObservationSlices(state);
  const welfareCertification = welfareCertificationView(state);
  const grassFedCertification = grassFedCertificationView(state);
  const storageView = grainStorageView(
    state,
    context.todayWeather,
    isStorageSensitiveCrop,
  );
  const flowerEnterpriseView = flowerEnterpriseObservation(state);
  const dairyHerds = state.livestock.filter(
    (herd) => herd.speciesId === 'dairy_cow',
  );
  const bulkTank = bulkTankObservation(dairyHerds);
  const parlourCrew = dairyHerds
    .map((herd) => {
      const qualifiedCrew = (state.labour?.workers ?? []).filter(
        (worker) =>
          worker.employed &&
          operatorQualifiedForOperation(state, worker.id, 'milking'),
      );
      // An unstaffed parlour points at the real next step: hire a hand, assign
      // the milker specialty, train a below-floor hand, or rest a milker that
      // is currently unavailable. `delegate_work_order` cannot assign the
      // specialty and no milking work order exists, so it was a dead end.
      const employedWorkers = (state.labour?.workers ?? []).filter(
        (worker) => worker.employed,
      );
      const seamSpecialtyFor = (workerId: string): string | undefined =>
        (state.workerSeams ?? []).find((seam) => seam.workerId === workerId)
          ?.specialty;
      const hasMilker = employedWorkers.some(
        (worker) =>
          (worker.specialty ?? seamSpecialtyFor(worker.id)) === 'milker',
      );
      const hasFloorSkill = employedWorkers.some(
        (worker) => worker.skill >= WORKER_SPECIALTIES.milker.minSkill,
      );
      const unstaffedEnablingTool = !hasFloorSkill
        ? employedWorkers.length === 0
          ? 'hire_worker'
          : 'train_worker'
        : hasMilker
          ? 'rest_worker'
          : 'manage_workforce action=specialty';
      const due = herd.milkingsPerDay ?? 2;
      const done = herd.milkingsToday ?? 0;
      const withdrawalTicks =
        context.herdCare.find((row) => row.herdId === herd.id)
          ?.withdrawalTicks ?? 0;
      const parlorMachine =
        herd.milkingParlorMachineId === undefined
          ? undefined
          : state.machinery.machines.find(
              (machine) => machine.machineId === herd.milkingParlorMachineId,
            );
      const ordinal = clock.yearIndex * 365 + clock.day;
      const standstill = arrivalStandstill(
        herd.movements,
        ordinal,
        herd.purchaseOnFile,
      );
      const certificateId = certificateForHerd(herd, ordinal);
      return {
        herdId: herd.id,
        milkingsDue: due,
        milkingsDone: done,
        milkingsMissed: Math.max(0, due - done),
        tankTempC: bulkTank.tankTempC,
        scc: herd.scc ?? null,
        mastitisCases: herd.mastitis ?? 0,
        withdrawalTicks,
        qualifiedCrew: qualifiedCrew.length,
        milkSaleReadiness: {
          allowed: !standstill.blocked && certificateId !== null,
          standstillBlocked: standstill.blocked,
          standstillDaysRemaining: standstill.daysRemaining,
          standstillNote: standstill.note,
          certificateRequired: certificateId === null,
          enablingTool: standstill.blocked
            ? 'manage_livestock action:standstill_status'
            : certificateId === null
              ? 'manage_livestock action:movement'
              : 'manage_livestock action=collect',
        },
        ...(parlorMachine === undefined
          ? {}
          : {
              parlorMachine: {
                machineId: parlorMachine.machineId,
                ...(parlorMachine.equipmentId === undefined
                  ? {}
                  : { equipmentId: parlorMachine.equipmentId }),
                conditionPct: parlorMachine.condition,
                outOfService: parlorMachine.outOfService === true,
                maintenanceScheduled:
                  parlorMachine.maintenanceScheduled === true,
                serviceDue:
                  parlorMachine.maintenanceScheduled === true ||
                  parlorMachine.condition < 50,
                laidUp: parlorMachine.laidUp === true,
                layUpRequested: parlorMachine.layUpRequested === true,
                repairEnablingTool: 'repair_machine',
                layUpEnablingTool: 'lay_up_machine',
              },
            }),
        enablingTool:
          qualifiedCrew.length === 0
            ? unstaffedEnablingTool
            : withdrawalTicks > 0
              ? 'get_herd_status'
              : done < due
                ? 'manage_livestock action=collect'
                : 'sell_direct',
      };
    })
    .sort((left, right) => compareCodeUnits(left.herdId, right.herdId));
  const ponds =
    state.extendedSystems?.aquaculture === undefined
      ? undefined
      : state.extendedSystems.aquaculture.ponds.map((pond) => {
          const status = fishPondStatus(pond, clock);
          return {
            id: status.id,
            fieldId: status.fieldId,
            acres: status.acres,
            fingerlings: status.fingerlings,
            daysGrowing: status.daysGrowing,
            growthDays: status.growthDays,
            daysPastMaturity: status.daysPastMaturity,
            daysRemaining: status.daysRemaining,
            harvestReady: status.harvestReady,
            healthPct: status.healthPct,
            survivalPct: status.survivalPct,
            ration: status.ration,
            oxygenPct: status.oxygenPct,
            diseasePressurePct: status.diseasePressurePct,
            diseaseName: status.diseaseName,
            diseaseSeverityPct: status.diseaseSeverityPct,
            diseaseDaysRemaining: status.diseaseDaysRemaining,
            diseaseTreatmentDaysRemaining: status.diseaseTreatmentDaysRemaining,
            contaminationPct: status.contaminationPct,
            conditionPct: status.conditionPct,
            waterLPerAcreToday: status.waterLPerAcreToday,
            waterLToday: status.waterLToday,
            waterDeliveredLToday: status.waterDeliveredLToday,
            waterShortagePct: status.waterShortagePct,
            residueLb: status.residueLb,
            residueDisposalCents: status.residueDisposalCents,
            residueDigested: status.residueDigested,
            worstNightDeaths: status.worstNightDeaths,
            seasonStartDay: status.seasonStartDay,
            seasonEndDay: status.seasonEndDay,
            growthTargetDays: status.growthTargetDays,
            estimatedHarvestLb: status.estimatedHarvestLb,
            harvestEstimateBasis: status.harvestEstimateBasis,
            inSeason: status.inSeason,
            lateHarvestMortalityEstimatePct:
              status.lateHarvestMortalityEstimatePct,
            enablingTool: status.harvestReady
              ? 'harvest_fish_pond'
              : 'manage_fish_pond',
          };
        });
  const coop = state.extendedSystems?.coop;
  const activeLandlordKey = landlordReputationKey(state);
  const activeLandlordKeys = new Set(landlordReputationKeys(state));
  const reputation =
    state.reputation === undefined
      ? undefined
      : Object.entries(state.reputation.counterparties)
          // The pre-seeded abstract `landlord` row is a legacy placeholder; do
          // not publish a stale score beside the resolved named lessor.
          .filter(
            ([counterpartyId]) =>
              counterpartyId !== COUNTERPARTY.landlord ||
              activeLandlordKey === COUNTERPARTY.landlord,
          )
          .sort(([left], [right]) => compareCodeUnits(left, right))
          .map(([counterpartyId, record]) => ({
            counterpartyId,
            score: record.score,
            band: reputationBand(record.score),
            defaults: record.defaults,
            violations: record.violations,
            lastReason: record.lastReason,
            lastUpdateYearIndex: record.lastUpdateYearIndex,
            lastUpdateDay: record.lastUpdateDay,
            // A supplier standing entry names the tool that earns it back.
            ...(counterpartyId.startsWith('input_supplier')
              ? { nextEnablingTool: 'order_input' }
              : activeLandlordKeys.has(counterpartyId) ||
                  counterpartyId === COUNTERPARTY.landlord
                ? {
                    nextEnablingTool:
                      state.leases?.agreements?.some(
                        (agreement) =>
                          agreement.terminated !== true &&
                          (agreement.landlordId ?? COUNTERPARTY.landlord) ===
                            counterpartyId,
                      ) === true
                        ? 'request_rent_renegotiation'
                        : 'get_reputation',
                  }
                : {}),
          }));
  const marketRhythm = state.extendedSystems?.marketRhythm;
  const diversified = state.extendedSystems?.diversified;
  const contractorScore =
    state.reputation?.counterparties['contractor']?.score ?? 50;
  // The run's own seed falls back to the persisted weather seed so callers
  // that omit `options.seed` still quote the market this run actually has
  // instead of the default benchmark seed (CH-07).
  const observationSeed =
    options.seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
  const contractorBookings = state.scheduled
    .filter((item) => item.kind === 'contractor_booking')
    .map((item) => {
      const service = item.productId ?? '';
      // The written booking terms are the same ones the hire gate charges:
      // prefer the persisted week, crew days and rate over re-deriving them.
      const weekIndex =
        item.contractorSpec?.weekIndex ??
        Math.max(0, Math.floor(((item.dueDay ?? 1) - 1) / 7));
      const crewDays = item.contractorSpec?.crewDays ?? item.quantity ?? 0;
      const lockedRatePerAcreCents =
        item.contractorSpec?.ratePerAcreCents ?? item.ratePerAcreCents ?? null;
      const standStage =
        state.fields.find((field) => field.id === item.supplierId)?.cropStand
          ?.stage ?? null;
      const enablingApplied = state.workOrders.some(
        (order) =>
          order.status === 'complete' &&
          order.fieldId === item.supplierId &&
          (order.effectData?.kind === 'spray_field' ||
            order.effectData?.kind === 'plant_crop') &&
          order.effectData.bookingId === item.id,
      );
      const enablingTool =
        (service === 'combine_harvest' || service === 'potato_harvest') &&
        standStage !== 'mature'
          ? (noticeEnablingTool('CONTRACTOR_CROP_NOT_MATURE') ?? null)
          : service === 'plant' || service === 'drill'
            ? 'plant_field'
            : service === 'spraying' && !enablingApplied
              ? 'spray_field'
              : null;
      const recordedOnly =
        item.effectKind === 'recorded_only' ||
        (item.effectKind === undefined &&
          (service === 'baling' ||
            service === 'hauling' ||
            service === 'trucking'));
      const nextEnablingTool = recordedOnly
        ? (contractorServiceEnablingTool(service) ?? 'haul_load')
        : enablingTool;
      const bookingYearIndex = item.dueYearIndex ?? clock.yearIndex;
      const contractorQuote = CONTRACTOR_SERVICE_IDS.includes(
        service as ContractorService,
      )
        ? contractorWeekQuote(
            observationSeed,
            service as ContractorService,
            weekIndex,
            bookingYearIndex,
          )
        : undefined;
      const remainingCapacityPct =
        contractorQuote === undefined
          ? 100
          : contractorAdjustedRemainingPct(
              contractorQuote,
              contractorContext(state, service, weekIndex, bookingYearIndex),
            );
      // A multi-week window is attributed per week, exactly as the booking
      // gate and settlement spread its crew-days; the row stays one scheduled
      // item, but the readout no longer pretends every crew-day is in week 1.
      const spec = item.contractorSpec;
      const startDay = spec?.startDay ?? item.dueDay ?? 1;
      const endDay = spec?.endDay ?? Math.min(365, startDay + 7);
      const endWeek = Math.max(
        weekIndex,
        Math.floor((Math.max(startDay, endDay) - 1) / 7),
      );
      const weekCount = endWeek - weekIndex + 1;
      const perWeek = Math.floor(crewDays / weekCount);
      const remainder = crewDays % weekCount;
      const crewDaysByWeek = Array.from(
        { length: weekCount },
        (_unused, offset) => ({
          weekIndex: weekIndex + offset,
          crewDays: perWeek + (offset < remainder ? 1 : 0),
        }),
      );
      // Seed availability for a live plant/drill booking, derived from the
      // same inventory authority the enabling `plant_field` gate uses.
      const bookingCropId = item.contractorSpec?.cropId;
      const bookingSeedUnit = item.contractorSpec?.seedUnit;
      const bookingField = state.fields.find(
        (candidate) => candidate.id === item.supplierId,
      );
      const cropRow =
        bookingCropId === undefined
          ? undefined
          : options.catalog?.crops.crops.find(
              (candidate) => candidate.id === bookingCropId,
            );
      const requiredSeedUnits =
        item.contractorSpec?.seedUnits ??
        (cropRow === undefined
          ? undefined
          : Math.ceil(
              effectivePlantingSeedRate(cropRow).quantity *
                (item.acres ?? bookingField?.acres ?? 0),
            ));
      const seedSupply =
        (service === 'plant' || service === 'drill') &&
        bookingCropId !== undefined
          ? seedAvailabilityForCrop(state, {
              cropId: bookingCropId,
              ...(bookingSeedUnit === undefined
                ? {}
                : { seedUnit: bookingSeedUnit }),
              ...(item.contractorSpec?.seedLotId === undefined
                ? {}
                : { seedLotId: item.contractorSpec.seedLotId }),
            })
          : undefined;
      const seedReadiness =
        seedSupply === undefined
          ? undefined
          : {
              cropId: bookingCropId,
              productId: seedSupply.productId,
              requiredSeedUnits: requiredSeedUnits ?? null,
              availableSeedUnits: seedSupply.availableQuantity,
              seedAvailable:
                requiredSeedUnits === undefined
                  ? null
                  : seedSupply.availableQuantity + 1e-9 >= requiredSeedUnits,
              enablingTool:
                requiredSeedUnits !== undefined &&
                seedSupply.availableQuantity + 1e-9 < requiredSeedUnits
                  ? 'order_input'
                  : null,
            };
      return {
        ...(seedReadiness === undefined ? {} : { seedReadiness }),
        id: item.id,
        kind: item.kind,
        dueDay: item.dueDay,
        dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
        amountCents: item.amountCents,
        service: item.productId ?? null,
        fieldId: item.supplierId ?? null,
        weekIndex,
        weekEndIndex: endWeek,
        crewDays,
        crewDaysByWeek,
        ratePerAcre: item.ratePerAcreCents ?? null,
        status: 'locked',
        quotedRatePerAcre:
          lockedRatePerAcreCents ??
          (contractorQuote === undefined
            ? null
            : contractorPriceRateCents(
                contractorQuote,
                contractorContext(state, service, weekIndex, bookingYearIndex),
              )),
        lockedCostCents: item.amountCents ?? 0,
        standStage,
        enablingTool,
        nextEnablingTool,
        remainingCapacityPct,
        recordedOnly,
        cancellationPenaltyCents: cancellationPenaltyFromCostCents(
          item.amountCents ?? 0,
        ),
        standingOnSettle: CONTRACTOR_BOOKING_SETTLE_STANDING,
        standingOnCancel: CONTRACTOR_BOOKING_CANCEL_STANDING,
        enablingApplied,
      };
    });
  const sprayingSeed = observationSeed;
  // Project the warmest croppable field's soil temperature to each published
  // week so a capacity scan can also respect the seedbed gate.
  const firstWeekForSoil = Math.floor((clock.day - 1) / 7);
  const soilTempProjectionForWeek = (() => {
    const croppableFields = state.fields.filter(
      (field) => field.energyUse === undefined,
    );
    if (croppableFields.length === 0) return () => null as number | null;
    const maxDays = 56;
    const startOrdinal = clock.yearIndex * 365 + clock.day;
    const seriesByField = croppableFields.map((field) => {
      const profile = fieldWeatherProfileForField(field);
      const means = Array.from({ length: maxDays }, (_unused, offset) => {
        const ordinal = startOrdinal + offset + 1;
        const weather = weatherForField({
          seed: sprayingSeed,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: Math.floor(ordinal / 365),
          day: (ordinal % 365) + 1,
          fieldId: field.id,
          profile,
        });
        return (weather.tMinC + weather.tMaxC) / 2;
      });
      return { field, means };
    });
    return (weekIndex: number): number | null => {
      const span = Math.max(
        0,
        Math.min(maxDays, (weekIndex - firstWeekForSoil) * 7 + 1),
      );
      let warmest: number | null = null;
      for (const { field, means } of seriesByField) {
        const projected = projectSoilTemperatureCSeries(
          field.soil.temperatureC,
          means.slice(0, span),
        );
        if (warmest === null || projected > warmest) warmest = projected;
      }
      return warmest;
    };
  })();
  // One week-by-week quote strip for any service: the seeded pool, this run's
  // own bookings (scheduled spread plus immediate-hire markers) and the
  // standing/arena-adjusted capacity the booking gate enforces.
  const quoteWeeksFor = (service: ContractorService, firstWeek: number) =>
    Array.from({ length: CONTRACTOR_QUOTE_WEEKS }, (_unused, offset) => {
      const weekIndex = firstWeek + offset;
      const quote = contractorWeekQuote(
        sprayingSeed,
        service,
        weekIndex,
        clock.yearIndex,
      );
      const context = contractorContext(
        state,
        service,
        weekIndex,
        clock.yearIndex,
      );
      const adjusted = contractorAdjustedRemainingPct(quote, context);
      const projectedSoilTempC = soilTempProjectionForWeek(weekIndex);
      const minSoilTempC = plantingMinSoilTempC(undefined);
      return {
        ...quote,
        bookedCrewDays: quote.bookedCrewDays + (context.bookedCrewDays ?? 0),
        remainingCapacityPct: adjusted,
        quotedRateCents: contractorPriceRateCents(quote, context),
        availableCrewDays: contractorAvailableCrewDays(quote, context),
        minSoilTempC,
        projectedSoilTempC:
          projectedSoilTempC === null
            ? null
            : Math.round(projectedSoilTempC * 10) / 10,
        soilTempEligible:
          projectedSoilTempC === null
            ? true
            : projectedSoilTempC >= minSoilTempC,
      };
    });
  const firstBookableOffset = (
    weeks: readonly {
      readonly availableCrewDays: number;
      readonly soilTempEligible?: boolean;
    }[],
    requireSeedbed = false,
  ): number | null => {
    const offset = weeks.findIndex(
      (week) =>
        week.availableCrewDays >= 1 &&
        (!requireSeedbed || week.soilTempEligible !== false),
    );
    return offset < 0 ? null : offset;
  };
  const sprayingFirstWeek = Math.floor((clock.day - 1) / 7);
  const sprayingWeeks = quoteWeeksFor('spraying', sprayingFirstWeek);
  const sprayingNext = firstBookableOffset(sprayingWeeks);
  const harvestFirstWeek = sprayingFirstWeek;
  const harvestWeeks = quoteWeeksFor('combine_harvest', harvestFirstWeek);
  const harvestNext = firstBookableOffset(harvestWeeks);
  const drillFirstWeek = sprayingFirstWeek;
  const drillWeeks = quoteWeeksFor('drill', drillFirstWeek);
  const drillNext = firstBookableOffset(drillWeeks, true);
  const plantFirstWeek = sprayingFirstWeek;
  const plantWeeks = quoteWeeksFor('plant', plantFirstWeek);
  const plantNext = firstBookableOffset(plantWeeks, true);
  const tillFirstWeek = sprayingFirstWeek;
  const tillWeeks = quoteWeeksFor('till', tillFirstWeek);
  const tillNext = firstBookableOffset(tillWeeks);
  const haulingFirstWeek = sprayingFirstWeek;
  const haulingWeeks = quoteWeeksFor('hauling', haulingFirstWeek);
  const haulingNext = firstBookableOffset(haulingWeeks);
  const tilingFirstWeek = sprayingFirstWeek;
  const tilingWeeks = quoteWeeksFor('tiling', tilingFirstWeek);
  const tilingNext = firstBookableOffset(tilingWeeks);
  const balingFirstWeek = sprayingFirstWeek;
  const balingWeeks = quoteWeeksFor('baling', balingFirstWeek);
  const balingNext = firstBookableOffset(balingWeeks);
  const truckingFirstWeek = sprayingFirstWeek;
  const truckingWeeks = quoteWeeksFor('trucking', truckingFirstWeek);
  const truckingNext = firstBookableOffset(truckingWeeks);
  const customJobs = (() => {
    const accepted = new Set(
      state.extendedSystems?.customJobMarket?.acceptedOfferIds ?? [],
    );
    const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    return publishedCustomJobOffers(state).map((offer) => {
      const deadlineOrdinal = offer.deadlineYearIndex * 365 + offer.deadlineDay;
      const daysLate = Math.max(0, clockOrdinal - deadlineOrdinal);
      const isAccepted = accepted.has(offer.offerId);
      return {
        offerId: offer.offerId,
        clientId: offer.clientId,
        neighbourName: offer.neighbourName,
        service: offer.service,
        rateCents: offer.rateCents,
        units: offer.units,
        ownerHours: customJobOwnerHours(offer),
        siteAcres: offer.siteAcres,
        siteStandStage: offer.siteStandStage,
        deadlineDay: offer.deadlineDay,
        deadlineYearIndex: offer.deadlineYearIndex,
        daysLate,
        accepted: isAccepted,
        expired: daysLate > 0 && !isAccepted,
        source: offer.source,
        enablingTool: isAccepted ? null : 'accept_custom_job',
      };
    });
  })();
  const contractor = {
    bookings: contractorBookings,
    cancellationPct: CONTRACTOR_CANCELLATION_PCT,
    quotes: {
      spraying: {
        firstWeek: sprayingFirstWeek,
        weeks: sprayingWeeks,
        peakWeek: PEAK_WEEK.spraying,
        nextAvailableWeek:
          sprayingNext === null ? null : sprayingFirstWeek + sprayingNext,
        nextWeekWithCapacity:
          sprayingNext === null ? null : sprayingFirstWeek + sprayingNext,
        nextAction: 'spray_field',
        quotedOnDay: clock.day,
      },
      combineHarvest: {
        firstWeek: harvestFirstWeek,
        weeks: harvestWeeks,
        peakWeek: PEAK_WEEK.combine_harvest,
        nextWeekWithCapacity:
          harvestNext === null ? null : harvestFirstWeek + harvestNext,
        nextAction: 'hire_contractor',
        quotedOnDay: clock.day,
      },
      drill: {
        firstWeek: drillFirstWeek,
        weeks: drillWeeks,
        peakWeek: PEAK_WEEK.drill,
        nextAvailableWeek:
          drillNext === null ? null : drillFirstWeek + drillNext,
        nextAction: 'plant_field',
        quotedOnDay: clock.day,
      },
      plant: {
        firstWeek: plantFirstWeek,
        weeks: plantWeeks,
        peakWeek: PEAK_WEEK.plant,
        nextAvailableWeek:
          plantNext === null ? null : plantFirstWeek + plantNext,
        nextAction: 'plant_field',
        quotedOnDay: clock.day,
      },
      till: {
        firstWeek: tillFirstWeek,
        weeks: tillWeeks,
        peakWeek: PEAK_WEEK.till,
        nextAvailableWeek: tillNext === null ? null : tillFirstWeek + tillNext,
        nextAction: 'hire_contractor',
        quotedOnDay: clock.day,
      },
      hauling: {
        firstWeek: haulingFirstWeek,
        weeks: haulingWeeks,
        peakWeek: PEAK_WEEK.hauling,
        nextAvailableWeek:
          haulingNext === null ? null : haulingFirstWeek + haulingNext,
        nextAction: 'hire_contractor',
        quotedOnDay: clock.day,
      },
      tiling: {
        firstWeek: tilingFirstWeek,
        weeks: tilingWeeks,
        peakWeek: PEAK_WEEK.tiling,
        nextAvailableWeek:
          tilingNext === null ? null : tilingFirstWeek + tilingNext,
        nextAction: 'hire_contractor',
        quotedOnDay: clock.day,
      },
      baling: {
        firstWeek: balingFirstWeek,
        weeks: balingWeeks,
        peakWeek: PEAK_WEEK.baling,
        nextAvailableWeek:
          balingNext === null ? null : balingFirstWeek + balingNext,
        nextAction: 'manage_forage',
        recordedOnly: true,
        nextEnablingTool: 'manage_forage',
        curingWindow: balingCuringWindowForState(state, sprayingSeed),
        quotedOnDay: clock.day,
      },
      trucking: {
        firstWeek: truckingFirstWeek,
        weeks: truckingWeeks,
        peakWeek: PEAK_WEEK.trucking,
        nextAvailableWeek:
          truckingNext === null ? null : truckingFirstWeek + truckingNext,
        nextAction: 'hire_contractor',
        quotedOnDay: clock.day,
      },
    },
    contractorScore,
    contractorBand: reputationBand(contractorScore),
    contractorAllocationFactor: contractorAllocationFactor(contractorScore),
    contractorFeeMultiplier: contractorFeeMultiplier(contractorScore),
    bookingsRemainingCapacityPct:
      contractorBookings.length === 0
        ? 100
        : Math.min(
            ...contractorBookings.map((item) => item.remainingCapacityPct),
          ),
    npcContractorCapacityPct: competitorArenaSummary(state.competitors)
      .npcContractorCapacityPct,
  };
  const taxForm = stateDerivedTaxPosition(state);
  const ownedParcels = state.land.parcels.filter(
    (parcel) => parcel.tenure === 'owned',
  );
  const ownedAcres = ownedParcels.reduce(
    (sum, parcel) => sum + parcel.acres,
    0,
  );
  const accruedPropertyTaxCents = state.finance.propertyTaxAccruedCents ?? 0;
  const propertyTaxInstallmentsPaid =
    state.finance.propertyTaxInstallmentsPaid ?? 0;
  const firstInstallmentCents = Math.ceil(accruedPropertyTaxCents / 2);
  const secondInstallmentCents =
    accruedPropertyTaxCents - firstInstallmentCents;
  const propertyTaxPaidCents =
    propertyTaxInstallmentsPaid <= 0
      ? 0
      : propertyTaxInstallmentsPaid === 1
        ? firstInstallmentCents
        : accruedPropertyTaxCents;
  const propertyTaxUnpaidCents = Math.max(
    0,
    accruedPropertyTaxCents - propertyTaxPaidCents,
  );
  const propertyTax = {
    ownedAcres: Math.round(ownedAcres * 100) / 100,
    parcelIds: ownedParcels.map((parcel) => parcel.parcelId),
    assessmentCentsPerAcre: PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR,
    accruedCents: accruedPropertyTaxCents,
    installmentsPaid: propertyTaxInstallmentsPaid,
    installmentCount: 2,
    firstInstallmentCents,
    secondInstallmentCents,
    paidCents: propertyTaxPaidCents,
    unpaidCents: propertyTaxUnpaidCents,
    status:
      accruedPropertyTaxCents <= 0
        ? ('none' as const)
        : propertyTaxUnpaidCents <= 0
          ? ('paid' as const)
          : propertyTaxPaidCents > 0
            ? ('partial' as const)
            : ('unpaid' as const),
  };
  const tax = {
    incomeCents: taxForm.incomeCents,
    taxDueCents: taxForm.taxDueCents,
    prepaidCents: taxForm.prepaidCents,
    balanceDueCents: taxForm.balanceDueCents,
    refundCents: taxForm.refundCents,
    election: taxElectionState(state),
    propertyTax,
    filedThisYear: state.finance.taxLastFiled?.yearIndex === clock.yearIndex,
    extensionThisYear: (state.programsState?.applications ?? []).includes(
      `tax_extension:${clock.yearIndex}`,
    ),
  };
  const installedStructures = state.extendedSystems?.protectedStructures;
  const protectedView =
    installedStructures === undefined
      ? undefined
      : {
          structureCount: installedStructures.length,
          coveredFieldIds: [
            ...new Set(installedStructures.map((item) => item.fieldId)),
          ].sort(compareCodeUnits),
          // One row per installed structure with its published profile, so a
          // structure is more than a count: covered acres, yield lift, nightly
          // energy, season extension, capital and age are all state-derived.
          structures: installedStructures.map((item) => {
            const profile = PROTECTED_STRUCTURES[item.kind];
            const ageDays =
              (clock.yearIndex - item.installedYearIndex) * DAYS_PER_CROP_YEAR +
              clock.day -
              item.installedDay;
            return {
              id: item.id,
              fieldId: item.fieldId,
              kind: item.kind,
              label: profile.label,
              coveredAcres: profile.coveredAcres,
              yieldMultiplier: profile.yieldMultiplier,
              energyCentsPerNight: profile.energyCentsPerNight,
              seasonExtensionDays: profile.seasonExtensionDays,
              capitalCents: Math.round(
                profile.capitalCentsPerAcre * profile.coveredAcres,
              ),
              installedYearIndex: item.installedYearIndex,
              installedDay: item.installedDay,
              ageDays: Math.max(0, ageDays),
            };
          }),
          enablingTool: 'get_structure_status',
        };
  const postharvestSeam = state.extendedSystems?.postharvest;
  const postharvestView =
    postharvestSeam === undefined
      ? undefined
      : {
          lineCount: postharvestSeam.lines.length,
          maxLines: MAX_POSTHARVEST_LINES,
          processedKgToday: Object.values(
            postharvestSeam.processedKg?.[`${clock.yearIndex}:${clock.day}`] ??
              {},
          ).reduce((total, value) => total + (value || 0), 0),
          // Dated graded lots and per-line capacity are state-derived so an
          // agent can see a near-capacity line or a lot past its shelf life
          // before choosing the next processing or sale tool.
          lines: postharvestSeam.lines.map((line) => {
            const structure = state.structures.find(
              (candidate) => candidate.id === line.id,
            );
            return {
              id: line.id,
              kind: line.kind,
              conditionPct: postharvestLineCondition(line, structure),
              capacityKgPerDay: postharvestLineCapacityKg(line, structure),
              remainingKg: postharvestLineRemainingKg(
                line,
                structure,
                postharvestSeam.processedKg?.[
                  `${clock.yearIndex}:${clock.day}`
                ]?.[line.id] ?? 0,
              ),
            };
          }),
          flowerGradeCounts: state.inventory.reduce<Record<string, number>>(
            (counts, lot) => {
              if (!isFlowerLot(lot) || !(lot.quantity > 0)) return counts;
              const bunches = Math.floor(lot.quantity);
              if (bunches <= 0) return counts;
              const grade = persistedFlowerSaleGrade(lot);
              counts[grade] = (counts[grade] ?? 0) + bunches;
              return counts;
            },
            {},
          ),
          flowerUngradedBunches: state.inventory.reduce(
            (total, lot) =>
              isFlowerLot(lot) &&
              lot.quantity > 0 &&
              !lot.id.includes('-GRADED')
                ? total + Math.floor(lot.quantity)
                : total,
            0,
          ),
          flowerNextEnablingTool: state.inventory.some(
            (lot) =>
              isFlowerLot(lot) &&
              lot.quantity > 0 &&
              !lot.id.includes('-GRADED'),
          )
            ? 'process_harvest_lot'
            : 'sell_direct',
          gradedLots: state.inventory
            .filter((lot) => (lot as GradedLotState).gradedAtDay !== undefined)
            .slice(0, SALES_SLICE_LIMIT)
            .map((lot) => {
              const graded = lot as GradedLotState;
              return {
                lotId: graded.id,
                grade: graded.grade ?? null,
                ...(graded.preProcessingGrade === undefined
                  ? {}
                  : { preProcessingGrade: graded.preProcessingGrade }),
                ageDays: Math.max(
                  0,
                  (clock.yearIndex -
                    (graded.gradedAtYearIndex ?? clock.yearIndex)) *
                    365 +
                    clock.day -
                    (graded.gradedAtDay ?? clock.day),
                ),
                shelfLifeDays:
                  graded.gradedShelfLifeDays ??
                  POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
                quantity: graded.quantity,
                unit: graded.unit,
                valueCents: graded.valueCents,
                spoiled: graded.gradedSpoiled === true,
                enablingTool:
                  graded.gradedSpoiled === true
                    ? 'dispose_expired_finished_good'
                    : 'sell_direct',
              };
            }),
        };
  const transplantSeam = state.extendedSystems?.transplants;
  const transplantBatches = transplantSeam?.batches ?? [];
  const transplantNow = clock.yearIndex * 365 + clock.day;
  const transplantSeed = options.seed;
  const transplantBaseContext = {
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    ...(options.catalog?.climate === undefined
      ? {}
      : { climateCatalog: options.catalog.climate }),
  };
  const transplantNight =
    transplantSeed === undefined
      ? undefined
      : transplantEstablishmentPreview(
          {},
          transplantSeed,
          clock.day,
          clock.yearIndex,
          transplantBaseContext,
        );
  const transplantView = {
    batchCount: transplantBatches.length,
    readyBatches: transplantBatches.filter((batch) => {
      const now = transplantNow;
      const ready = batch.readyYearIndex * 365 + batch.readyDay;
      const through = batch.readyThroughYearIndex * 365 + batch.readyThroughDay;
      return now >= ready && now <= through;
    }).length,
    ...(transplantNight === undefined
      ? {}
      : {
          nightMinC: Math.round(transplantNight.nightMinC * 10) / 10,
          weatherFactor: transplantNight.weatherFactor,
          establishmentBasis:
            'seeded night minimum times batch health; the same estimate is banked at hand-off settlement',
        }),
    batches: transplantBatches.map((batch) => {
      const now = transplantNow;
      const ready = batch.readyYearIndex * 365 + batch.readyDay;
      const through = batch.readyThroughYearIndex * 365 + batch.readyThroughDay;
      const context = {
        ...transplantBaseContext,
        ...transplantWeatherContextForField(state, batch.fieldId),
      };
      const preview =
        transplantSeed === undefined
          ? undefined
          : transplantEstablishmentPreview(
              batch,
              transplantSeed,
              clock.day,
              clock.yearIndex,
              context,
            );
      const frost =
        preview === undefined
          ? undefined
          : frostPlantingGate({
              cropId: batch.cropId,
              forecastMinC: preview.nightMinC,
            });
      const targetPlantsPerAcre = transplantTargetPlantsPerAcre(batch.cropId);
      return {
        batchId: batch.id,
        cropId: batch.cropId,
        nurseryFieldId: batch.fieldId,
        cells: batch.cells,
        costCents:
          batch.cells * TRANSPLANT_CROPS[batch.cropId].costPerCellCents,
        healthPct: batch.healthPct ?? 100,
        ...(targetPlantsPerAcre === null
          ? {}
          : {
              targetPlantsPerAcre,
              coverageAcres:
                targetPlantsPerAcre > 0
                  ? Math.round((batch.cells / targetPlantsPerAcre) * 100) / 100
                  : null,
            }),
        readyYearIndex: batch.readyYearIndex,
        readyDay: batch.readyDay,
        readyThroughYearIndex: batch.readyThroughYearIndex,
        readyThroughDay: batch.readyThroughDay,
        readyNow: now >= ready && now <= through,
        daysToReady: Math.max(0, ready - now),
        windowDaysRemaining: Math.max(0, through - now),
        ...(preview === undefined
          ? {}
          : {
              nightMinC: Math.round(preview.nightMinC * 10) / 10,
              nightWeatherFactor: preview.weatherFactor,
              expectedEstablishmentPct: Math.round(
                preview.effectiveFactor * 100,
              ),
              ...(frost === undefined
                ? {}
                : {
                    frostGated: frost.gated,
                    frostRequiresOverride: frost.requiresOverride,
                    frostFailedStandRisk: frost.failedStandRisk,
                    frostWarnings: frost.warnings,
                    frostBasis:
                      'open-ground planting gate at the seeded night low; a protected destination field adds its own frost buffer at hand-off',
                  }),
            }),
        ...(transplantSeed === undefined
          ? {}
          : {
              windowForecast: transplantNightForecast(
                batch,
                transplantSeed,
                clock.yearIndex,
                clock.day,
                TRANSPLANT_WINDOW_FORECAST_DAYS,
                context,
              ).map((night) => {
                const nightFrost = frostPlantingGate({
                  cropId: batch.cropId,
                  forecastMinC: night.nightMinC,
                });
                return {
                  dayOffset: night.dayOffset,
                  yearIndex: night.yearIndex,
                  day: night.day,
                  nightMinC: Math.round(night.nightMinC * 10) / 10,
                  weatherFactor: night.weatherFactor,
                  expectedEstablishmentPct: Math.round(
                    night.effectiveFactor * 100,
                  ),
                  frostGated: nightFrost.gated,
                  frostRequiresOverride: nightFrost.requiresOverride,
                  frostFailedStandRisk: nightFrost.failedStandRisk,
                };
              }),
            }),
      };
    }),
    alerts: transplantAlerts(state)
      .slice(0, 8)
      .map((alert) => {
        const batch = transplantBatches.find(
          (entry) => alert.id === `transplant:${entry.id}`,
        );
        return {
          ...alert,
          deadlineDay:
            batch === undefined
              ? clock.day
              : batch.readyThroughYearIndex * 365 + batch.readyThroughDay,
          freshAsOfDay: clock.day,
        };
      }),
  };
  const schedulerFairness = schedulerFairnessSummary(
    state.workOrders,
    state.extendedSystems?.resumeTelemetry,
    clock.ticks,
  );
  return {
    cashFlow,
    schedulerFairness,
    cashFlowAlerts,
    allAlerts,
    deadlines,
    notices,
    allNotices,
    noticeCount: allNotices.length,
    noticesDropped,
    actionableNotices: actionableNotices.length,
    storageView,
    dayEvents,
    postings,
    yesterday,
    transcript,
    capacity,
    crewHired,
    visibleOpportunities,
    salesView,
    welfareCertification,
    grassFedCertification,
    flowerEnterpriseView,
    parlourCrew,
    ponds,
    coop,
    reputation,
    regulatorStanding: regulatorStandingView(state),
    marketRhythm,
    diversified,
    contractor,
    customJobs,
    tax,
    protectedView,
    postharvestView,
    transplantView,
    speciesChoreView: {
      due: speciesChoreAlerts(state).length,
      chores: speciesChoreProjection(state),
      truncated: speciesChoreProjectionTruncated(state),
    },
    labourComplianceView: labourComplianceObservation(state),
    labourReserveView: labourReserveObservation(state),
  };
}
