import certificationCatalog from '../catalog/data/certifications/certifications.json' with {
  type: 'json',
};
import coverMixCatalog from '../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import marketsCatalog from '../catalog/data/markets/markets.json' with {
  type: 'json',
};
import { compareCodeUnits } from '../core/canonical.ts';
import {
  isRowCrop,
  weedPassTimingOutcome,
  weedStageFromSeedbank,
} from './application-constraints.ts';

export const MAX_OBSERVED_NOTICES = 100;

/** Payable wall horizon: obligations and scheduled items stay payables-only. */
export const NEAR_TERM_DEADLINE_DAYS = 3;

export const TERMINAL_WORK_ORDER_STATUSES = new Set([
  'complete',
  'cancelled',
  'failed',
]);

import { advancedReproductionAlerts } from './advanced-reproduction.ts';
import { seasonAncillaryRemainingCents } from './ancillary-income.ts';
import { fishPondStatus } from './animal-enterprises.ts';
import { splitGate } from './apiary-gates.ts';
import {
  buyerStandingPremiumPct,
  forageIndex,
  honeyGradeFromHiveState,
  varroaSeasonFactor,
} from './apiary-quality.ts';
import {
  automationAssetConditionAlerts,
  automationLoadKw,
  automationLoadWithinBackup,
} from './automation-assets.ts';
import {
  apiaryAlerts,
  apiaryBloomActive,
  deriveWinterRisk,
  WINTER_RISK_MITE_THRESHOLD,
} from './bees.ts';
import { binDustFireRisk } from './bin-entry.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import {
  htaLockFeeCentsPerBu,
  htaRollFeeCentsPerBu,
  htaShortfallCancellationFeeCentsPerBu,
} from './calibrated-finance.ts';
import { APIARY_BLOOM_CALENDAR } from './calibrated-livestock.ts';
import {
  amesPrecipitationAnchorGapForSeason,
  amesSolarAnchorGapMm,
} from './calibrated-weather.ts';
import { careStatus } from './care.ts';
import { certificationStatusFromState } from './certifications.ts';
import { clockAtTick } from './clock.ts';
import {
  communityAlerts,
  communityConductScore,
  communityObservationBlock,
} from './community.ts';
import { competitorArenaSummary } from './competitor-arena.ts';
import { consultationAlerts } from './consultation.ts';
import {
  CONTRACTOR_SERVICE_IDS,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorQuotedRateCents,
  contractorWeekQuote,
  nextWeekWithCapacity,
  nextWeekWithCapacityFor,
} from './contractor-capacity.ts';
import {
  alfalfaStandAgeFactor,
  potatoFieldCureForecast,
  rootHoldingWindowStatus,
} from './crop-quality.ts';
import { tankDumpShare } from './dairy-operations.ts';
import {
  FOREMAN_BLOCKED_OPERATIONS,
  FOREMAN_SPAN_OF_CONTROL,
  FOREMAN_TASK_ALLOWLIST,
  ORG_OWNER_ID,
  orgChart,
} from './delegation.ts';
import {
  DIGESTER_ANNUAL_REVENUE_CENTS,
  digesterNavDeltaCents,
  energyWeatherSeedForState,
} from './diversified-enterprises.ts';
import {
  grainStorageRiskReadout,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from './drying.ts';
import {
  canonicalGradeDiscountRate,
  DEFAULT_BUSHEL_WEIGHT_LB,
  ELEVATOR_HANDLING_CENTS_PER_BU,
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  PROVISIONAL_FREIGHT_CENTS_PER_KM,
  queueIdleCostCents,
} from './elevator.ts';
import { INCIDENT_PLAYBOOKS, incidentAlerts } from './emergency-response.ts';
import {
  droughtActiveForState,
  HEAT_DOME_REQUIRED_HOT_DAYS,
  HEAT_DOME_TRIGGER_TEMP_C,
  heatDomeArmedForYear,
  hotDayStreak,
  isEventActive,
} from './events.ts';
import { securityAlerts } from './farm-security.ts';
import { upcomingObligationItems } from './finance/obligations-night.ts';
import { taxableIncomeIncludingPatronageCents } from './finance/transfers-night.ts';
import {
  customWorkBuyerStanding,
  publishedCustomWorkOffers,
} from './finance.ts';
import { FLOWER_SALE_UNIT, isFlowerLot } from './flower-contract.ts';
import {
  apiarySaleBlocked,
  traceabilityComplete,
  traceabilityLotId,
} from './food-safety.ts';
import { forageAlerts, forageCoverDays } from './forage.ts';
import { droughtForageFactor } from './grazing.ts';
import {
  greenhouseAlerts,
  greenhouseDiseaseFactor,
  STICKY_PEST_ALERT_THRESHOLD,
} from './greenhouse-climate.ts';
import { moistureSettlementPreview, readGrainLotQuality } from './harvest.ts';
import { harvestLogisticsAlerts } from './harvest-logistics.ts';
import { herdHealthAlerts } from './herd-health-programme.ts';
import { herdWorkAlerts } from './herd-work.ts';
import { imageryAlerts } from './imagery.ts';
import { RMA_INSURANCE_DEADLINES } from './insurance-engine.ts';
import { intercropAlerts } from './intercropping.ts';
import { landEnterpriseAlerts } from './land-enterprises.ts';
import { lettersAlerts } from './letters.ts';
import { defaultCullPriceCentsPerHead } from './livestock-breeding.ts';
import { cullClassForHerd } from './livestock-cohorts.ts';
import {
  coldStressIndex,
  heatStressDanger,
  heatStressIndex,
  heatStressThresholdForHumidity,
  stressIsDangerous,
} from './livestock-depth.ts';
import { withdrawalTicksRemaining } from './livestock-health.ts';
import {
  BEDDING_DRY_DAYS,
  FLY_WINDOW_DAYS,
  isFlySeason,
} from './livestock-husbandry.ts';
import { assessColdWetNewborn, cullPriceCurve } from './livestock-ration.ts';
import {
  auctionHammerWithReserve,
  lowFuelReserveObservation,
  machineBookValueCents,
  machineHoursUntilService,
  realisticResaleValueCents,
} from './machinery.ts';
import { manureAlerts } from './manure-storage.ts';
import { adviceSignalView } from './market-advice.ts';
import { marketRhythmAlerts } from './market-rhythm.ts';
import { futuresMarginAssetCents } from './market-system.ts';
import { contractFeeBandMenu } from './marketing-contracts.ts';
import {
  FUTURES_MAINTENANCE_MARGIN_RATE,
  futuresMarkPriceCents,
  marketPrice,
  spotQuoteForLot,
} from './markets.ts';
import type {
  AlertObservation,
  ApiaryObservation,
  CrewReadinessObservation,
  DayEventObservation,
  DayPostingObservation,
  HerdCareObservation,
  NoticeObservation,
  ObservationOptions,
  SalesObservation,
  StorageObservation,
  WorkOrderObservation,
} from './observe.ts';
import {
  alertPriority,
  byId,
  daysUntilYearDay,
  enterpriseAlerts,
  environmentalReadinessAlerts,
  NAMED_DEADLINE_HORIZON_DAYS,
  namedDeadlines,
  noticeEnablingTool,
  obligationDeadline,
  perennialPaybackAlerts,
  postharvestAlerts,
  previousDayResult,
  resolveDate,
  salesAlertEnablingTool,
  scheduledDeadline,
  valueAddedAlerts,
  weedManagementAlerts,
} from './observe-alerts.ts';
import { operationsLogAlerts } from './operations-log.ts';
import { optionNightMark } from './options.ts';
import {
  parcelCostBasisCents,
  parcelSaleNetCashCents,
  parcelSaleQuoteCents,
} from './parcel-transfers.ts';
import { perennialBlockAlerts } from './perennial-blocks.ts';
import { pestObservationAlerts } from './pests.ts';
import {
  alfalfaForageStageForGdd,
  coverMixBiomassKgHa,
  coverMixStageForStand,
} from './phenology.ts';
import {
  type GradedLotState,
  POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
  POSTHARVEST_LINES,
} from './postharvest.ts';
import { poultryAlerts } from './poultry.ts';
import {
  installedAutomationLoadKw,
  lowGeneratorReserveAlert,
  powerExportQuoteCents,
} from './power-system.ts';
import { predationAlerts, predationRiskView } from './predation.ts';
import { visibleValidatedProfitOpportunities } from './profit-opportunities.ts';
import {
  zoneBriefingAlerts,
  zoneWorkOrderSlice,
} from './realism/zone-observation.ts';
import {
  COUNTERPARTY,
  reputationBand,
  reputationPriceMultiplier,
} from './reputation.ts';
import {
  capacityResourcesForState,
  isTruckMachine,
  phaseCapacity,
} from './scheduler/capacity.ts';
import { operatorQualifiedForOperation } from './scheduler/index.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import { WORK_ORDER_OPERATIONS } from './scheduler/work-orders.ts';
import { environmentalQualityBreakdown } from './scoring.ts';
import { shopAlerts } from './shop.ts';
import {
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  hydraulicConductivityMmPerHour,
  infiltrationCapacityMm,
  phosphorusPotassiumRunoffKgHa,
  saturationWaterMm,
  soilTrafficabilityReason,
  waterFilledPoreSpace,
} from './soil.ts';
import { amendmentAlerts as soilAmendmentAlerts } from './soil-amendments.ts';
import { stoneBruiseRiskPct, stoneCeilingByCrop } from './soil-grading.ts';
import { specialtyProgrammePremiumCentsPerBu } from './specialty-contracts.ts';
import { speciesChoreAlerts } from './species-husbandry.ts';
import { sprayerHygieneAlerts } from './sprayer-hygiene.ts';
import type { TaskKind } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';
import {
  binPrepFreshDaysRemaining,
  isRootWeightUnit,
  rootQuantityCwt,
} from './storage-logistics.ts';
import {
  FARM_CDL_EXEMPT_MILES,
  noShowProbFor,
  SPECIALTY_TASK_REQUIREMENTS,
  TASK_KIND_SPECS,
} from './task-assignments.ts';
import { stateDerivedTaxPosition } from './tax.ts';
import { effectiveDrainageCoefficientMmPerDay } from './tile-drainage.ts';
import {
  deadStockConditionSeverity,
  deadStockDeadlineHours,
} from './waste-system.ts';
import { waterOpsAlerts } from './water-operations.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  WINTERISATION_DEADLINE_DAY,
  winterisationStatus,
} from './water-rights.ts';
import {
  dailyWeather,
  fieldWeather,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  NEUTRAL_RELATIVE_HUMIDITY_PCT,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';
import { wildlifeAlerts } from './wildlife.ts';
import { assessWorkWindow, workWindowAlerts } from './work-windows.ts';
import {
  taskReviewScore,
  workerPerformanceReport,
} from './worker-performance.ts';
import { standingDutiesFor, standingDutyAlerts } from './workforce.ts';
import { WATERLOGGING_ONSET_WFPS } from './yield.ts';

/** Maximum rows surfaced in the bounded grain-storage slice. */
const MAX_STORAGE_SLICE_ROWS = 25;

/** Maximum rows surfaced in any one sales decision slice. */
const SALES_SLICE_LIMIT = 4;

/**
 * Hard character budget for the whole sales projection. The prompt builder
 * cannot trim this new section, so the builder prunes it here to keep every
 * observation inside the shared context window.
 */
const SALES_SLICE_CHAR_BUDGET = 900;

/** Prune least persona-critical slices first when the budget is exceeded. */
const SALES_SLICE_PRUNE_ORDER: readonly (keyof SalesObservation)[] = [
  'buyerTerms',
  'marketing',
  'contracts',
  'elevator',
  'assetSales',
  'buyerStanding',
  'saleableLots',
  'parkedOrders',
  'auctions',
  'customHire',
  'coopPatronage',
  'ecosystem',
  'energyExport',
  'disposal',
  'culls',
  'marketPositions',
  'credentials',
];

/** Mutable build shape for the read-only published observation slices. */
type SalesSliceDraft = {
  -readonly [K in keyof SalesObservation]?: SalesObservation[K];
} & {
  programHints?: readonly {
    readonly id: string;
    readonly enablingTool: string;
  }[];
};

/** Applies the bounded, deterministic sales-slice character budget. */
function boundSalesSlices(
  slices: SalesSliceDraft,
): SalesObservation | undefined {
  for (const key of SALES_SLICE_PRUNE_ORDER) {
    if (JSON.stringify(slices).length <= SALES_SLICE_CHAR_BUDGET) break;
    delete slices[key];
  }
  return Object.keys(slices).length === 0
    ? undefined
    : (slices as SalesObservation);
}

/**
 * Projects grain-storage structures and assigned lots into a bounded slice.
 * Absence of the storage domain is reported explicitly instead of silently
 * omitting the section.
 */
function grainStorageView(state: FarmState): StorageObservation {
  const structures = state.structures ?? [];
  const lots = state.inventory ?? [];
  const structureRows = structures
    .slice(0, MAX_STORAGE_SLICE_ROWS)
    .map((structure) => {
      const assigned = lots.filter(
        (lot) =>
          lot.storageStructureId === structure.id &&
          lot.unit === structure.capacityUnit,
      );
      const used = assigned.reduce((total, lot) => total + lot.quantity, 0);
      const rootStructure = isRootWeightUnit(structure.capacityUnit);
      const usedCwt = rootStructure
        ? assigned.reduce(
            (total, lot) => total + rootQuantityCwt(lot.quantity, lot.unit),
            0,
          )
        : undefined;
      const capacityCwt = rootStructure
        ? rootQuantityCwt(structure.capacity, structure.capacityUnit)
        : undefined;
      const readouts = assigned.map((lot) =>
        grainStorageRiskReadout(lot, lot.grainTemperatureC ?? 25),
      );
      return {
        id: structure.id,
        name: structure.name,
        capacity: structure.capacity,
        capacityUnit: structure.capacityUnit,
        used,
        free: Math.max(0, structure.capacity - used),
        condition: structure.condition,
        ...(structure.binBaited === undefined
          ? {}
          : { binBaited: structure.binBaited }),
        ...(usedCwt === undefined || capacityCwt === undefined
          ? {}
          : {
              usedCwt,
              freeCwt: Math.max(0, capacityCwt - usedCwt),
              capacityCwt,
            }),
        prepFreshDaysRemaining: binPrepFreshDaysRemaining(
          structure,
          state.clock,
        ),
        ...(structure.stormDamagePct === undefined
          ? {}
          : { stormDamagePct: structure.stormDamagePct }),
        ...(structure.floodProtected === undefined
          ? {}
          : { floodProtected: structure.floodProtected }),
        riskSummary: {
          heating: readouts.some((readout) => readout.siloHeatingRisk),
          sampleGradeSuspected: readouts.some(
            (readout) => readout.sampleGradeSuspected,
          ),
          wetHolding: readouts.some(
            (readout) => readout.wetHoldingLimitHours !== null,
          ),
        },
        enablingTool: rootStructure ? 'store_root_crop' : 'store_grain',
      };
    });
  const storedLots = lots.filter((lot) => lot.storageStructureId !== undefined);
  const lotRows = storedLots.slice(0, MAX_STORAGE_SLICE_ROWS).map((lot) => {
    const quality = lot.storageQuality;
    const rootLot = quality !== undefined && isRootWeightUnit(lot.unit);
    const flowerLot = isFlowerLot(lot);
    const holding = rootLot
      ? rootHoldingWindowStatus(lot, state.clock)
      : undefined;
    const grainReadout =
      !rootLot && !flowerLot
        ? grainStorageRiskReadout(lot, lot.grainTemperatureC ?? 25)
        : undefined;
    const flower = flowerLot ? quality?.flowerQuality : undefined;
    return {
      lotId: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      storageStructureId: lot.storageStructureId as string,
      ...(lot.moisturePct === undefined
        ? {}
        : { moisturePct: lot.moisturePct }),
      ...(lot.grade === undefined ? {} : { grade: lot.grade }),
      ...(quality === undefined || !rootLot
        ? {}
        : {
            storability: quality.storability,
            curingDays: quality.curingDays,
            storageLossPct: quality.storageLossPct,
            holdingTempC: quality.holdingTempC,
            holdingRhPct: quality.holdingRhPct,
            ventilationOn: quality.ventilationOn,
          }),
      ...(holding === undefined
        ? {}
        : {
            elapsedHoldingDays: holding.elapsedDays,
            holdingWindowDays: holding.windowDays,
            holdingWindowExceeded: holding.exceeded,
          }),
      ...(grainReadout === undefined
        ? {}
        : {
            wetHoldingHours: grainReadout.wetHoldingHours,
            mycotoxinRiskIndex: grainReadout.mycotoxinRiskIndex,
            sampleGradeSuspected: grainReadout.sampleGradeSuspected,
            siloHeatingRisk: grainReadout.siloHeatingRisk,
            enablingTool: grainReadout.siloHeatingRisk
              ? 'manage_storage'
              : grainReadout.sampleGradeSuspected
                ? 'sell_spot'
                : 'store_grain',
          }),
      ...(flowerLot
        ? {
            flowerGrade: flower?.grade ?? lot.grade ?? null,
            vaseLifeDaysRemaining: flower?.remainingVaseLifeDays ?? null,
            turgorPct: flower?.turgorPct ?? null,
            damagePct: flower?.damagePct ?? null,
            flowerUnit: FLOWER_SALE_UNIT,
            enablingTool:
              quality === undefined
                ? 'hold_flowers'
                : 'process_value_added_batch',
          }
        : {}),
    };
  });
  const rootAlerts = storedLots.flatMap((lot) => {
    const status = rootHoldingWindowStatus(lot, state.clock);
    if (!status.exceeded) return [];
    return [
      {
        id: `root-storage-window:${lot.id}`,
        code: 'ROOT_HOLDING_WINDOW_EXCEEDED',
        message:
          `${lot.productId} lot ${lot.id} held ${status.elapsedDays}d past its ` +
          `${status.windowDays}d catalog window; sell before further loss`,
        enablingTool: 'sell_spot',
      },
    ];
  });
  return {
    active: structures.length > 0,
    structures: structureRows,
    lots: lotRows,
    ...(rootAlerts.length === 0 ? {} : { alerts: rootAlerts }),
    ...(structures.length === 0
      ? { note: 'no storage structures (storage domain inactive)' }
      : {}),
  };
}

/**
 * Projects live sales/valuation seams into bounded persona decision slices.
 * Only state-derived quotes and status are exposed; no ledger secrets, caller
 * prices or future data reach the observation.
 */
/**
 * Pre-delivery dockage preview that mirrors the elevator settlement dockage
 * math. Purpose: an agent planning a sale sees the cracked/mixing defects the
 * ticket will charge, before committing the lot. Owner: observation views.
 * Sync: the cracked share and mixing spread formulas must match
 * `crackedGrainDockageCents` / `binMixingDockageCents` in engine/elevator.ts.
 */
function elevatorDockagePreview(
  state: FarmState,
  lot: FarmState['inventory'][number],
): {
  readonly crackedGrainPct: number | null;
  readonly binMixingDockagePct: number;
  readonly dockagePct: number;
  readonly inspectionRecommended: boolean;
} {
  const crackedGrainPct =
    typeof lot.harvestReport?.crackedGrainPct === 'number'
      ? lot.harvestReport.crackedGrainPct
      : null;
  const origin =
    (lot as { originStructureId?: unknown }).originStructureId ??
    lot.storageStructureId;
  let spread = 0;
  if (origin !== undefined && typeof lot.moisturePct === 'number') {
    for (const mate of state.inventory) {
      if (mate.id === lot.id) continue;
      const mateOrigin =
        (mate as { originStructureId?: unknown }).originStructureId ??
        mate.storageStructureId;
      if (mateOrigin !== origin || typeof mate.moisturePct !== 'number') {
        continue;
      }
      spread = Math.max(spread, Math.abs(lot.moisturePct - mate.moisturePct));
    }
  }
  const spreadPts = Math.round(spread * 10) / 10;
  const binMixingDockagePct =
    spreadPts <= 2 ? 0 : Math.min(0.25, (spreadPts - 2) * 0.04);
  const dockagePct =
    Math.round(((crackedGrainPct ?? 0) * 0.5 + binMixingDockagePct) * 10_000) /
    10_000;
  const risk =
    typeof lot.moisturePct === 'number'
      ? mycotoxinRiskIndex(lot.moisturePct, 20, lot.wetHoldingHours ?? 0, {
          donRiskPct: lot.donRiskPct,
        })
      : 0;
  return {
    crackedGrainPct,
    binMixingDockagePct,
    dockagePct,
    inspectionRecommended:
      risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD ||
      (crackedGrainPct ?? 0) > 0.08 ||
      spreadPts > 2,
  };
}

export function buildSalesObservationSlices(
  state: FarmState,
  applyBudget = true,
): SalesObservation | undefined {
  const slices: SalesSliceDraft = {};
  const { clock } = state;
  const market = state.market;
  // The same blended standing the sale handlers use: raw reputation alone
  // shows a different quote after a delivery miss than settlement pays.
  const elevatorStanding = getBuyerStanding(state, COUNTERPARTY.elevator);
  const elevatorScore = elevatorStanding.score;
  const elevatorMultiplier = elevatorStanding.priceMultiplier;

  const saleable = [...state.inventory]
    .filter((lot) => lot.quantity > 0)
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  if (saleable.length > 0) {
    slices.saleableLots = saleable.map((lot) => {
      const quality = readGrainLotQuality(lot);
      const basePriceCentsPerUnit = market?.pricesCents[lot.productId] ?? 0;
      const gradeDiscountRate =
        quality.grade === null ? 0 : canonicalGradeDiscountRate(quality.grade);
      const netQuoteCentsPerUnit = Math.max(
        1,
        Math.round(
          basePriceCentsPerUnit * (1 - gradeDiscountRate) * elevatorMultiplier,
        ),
      );
      const mycotoxin =
        quality.moisturePct === null
          ? null
          : Math.round(
              mycotoxinRiskIndex(
                quality.moisturePct,
                20,
                lot.wetHoldingHours ?? 0,
                { donRiskPct: lot.donRiskPct },
              ),
            );
      const moisturePreview =
        quality.moisturePct === null || basePriceCentsPerUnit <= 0
          ? null
          : moistureSettlementPreview(
              basePriceCentsPerUnit,
              quality.moisturePct,
            );
      const authoritativeQuote = spotQuoteForLot(state, lot.id);
      const dockage = elevatorDockagePreview(state, lot);
      return {
        lotId: lot.id,
        cropId: lot.productId,
        quantity: lot.quantity,
        unit: lot.unit,
        grade: quality.grade,
        basePriceCentsPerUnit,
        gradeDiscountRate,
        buyerStandingMultiplier: elevatorMultiplier,
        netQuoteCentsPerUnit,
        proteinPct: quality.proteinPct,
        testWeightLbPerBu: quality.testWeightLbPerBu,
        moisturePct: quality.moisturePct,
        phiViolated: quality.phiViolated,
        mycotoxinRiskIndex: mycotoxin,
        sampleGradeSuspected:
          mycotoxin !== null && mycotoxin >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
        wetHoldingHours: lot.wetHoldingHours ?? 0,
        wetHoldingLimitHours: lot.wetHoldingLimitHours ?? null,
        moistureDiscountCents: moisturePreview?.moistureDiscountCents ?? null,
        projectedMoisturePct: moisturePreview?.projectedMoisturePct ?? null,
        spotQuoteCentsPerUnit: authoritativeQuote.priceCentsPerUnit,
        spotQuoteSource: authoritativeQuote.source,
        crackedGrainPct: dockage.crackedGrainPct,
        binMixingDockagePct: dockage.binMixingDockagePct,
        dockagePct: dockage.dockagePct,
        inspectionRecommended: dockage.inspectionRecommended,
        traceable: traceabilityComplete(lot),
        provenanceLotId: traceabilityLotId(lot),
        enablingTool: 'sell_spot',
      };
    });
  }

  const futures = (market?.positions ?? [])
    .filter((position) => position.quantityBu > 0)
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  const options = (state.options?.positions ?? [])
    .filter((position) => position.status === 'open' && position.quantity > 0)
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  if (futures.length > 0 || options.length > 0) {
    const marginAssetCents = futuresMarginAssetCents(state);
    slices.marketPositions = {
      futures: futures.map((position) => {
        const markCents = futuresMarkPriceCents(
          market ?? { pricesCents: {} },
          position,
          clock.yearIndex,
          clock.day,
        );
        const direction = position.side === 'long' ? 1 : -1;
        const unrealizedCents =
          position.unrealizedCents ??
          Math.round(
            (markCents - position.entryPriceCents) *
              position.quantityBu *
              direction,
          );
        const maintenanceFloor = Math.round(
          position.entryPriceCents *
            position.quantityBu *
            FUTURES_MAINTENANCE_MARGIN_RATE,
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
          marginCallRisk:
            position.marginCents + unrealizedCents < maintenanceFloor,
          expiryDay: position.expiryDay,
          expiryYearIndex: position.expiryYearIndex,
          enablingTool: 'buy_futures',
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
          enablingTool: 'settle_option',
        };
      }),
    };
  }

  const parked = state.scheduled
    .filter((item) => item.kind === 'limit_order')
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  if (parked.length > 0) {
    slices.parkedOrders = parked.map((item) => {
      const crop = item.productId ?? '';
      const engineQuoteCents =
        crop === '' ? 0 : marketPrice(market ?? { pricesCents: {} }, crop);
      const limitCents = item.amountCents ?? 0;
      return {
        id: item.id,
        cropId: crop,
        quantity: item.quantity ?? 0,
        limitCents,
        engineQuoteCents,
        crossing: limitCents > 0 && engineQuoteCents >= limitCents,
        dueDay: item.dueDay,
        dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
        enablingTool: 'place_limit_order',
      };
    });
  }

  const machineListings = (state.machineAuctions ?? [])
    .filter((listing) => listing.status === 'open')
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  const landLots = (state.landAuctions?.lots ?? [])
    .filter((lot) => lot.status === 'open')
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT);
  if (machineListings.length > 0 || landLots.length > 0) {
    const seed = energyWeatherSeedForState(state);
    slices.auctions = {
      machines: machineListings.map((listing) => {
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === listing.machineId,
        );
        const bookCents =
          machine === undefined ? 0 : machineBookValueCents(machine);
        const hammer = auctionHammerWithReserve({
          bookCents,
          condition: machine?.condition ?? 100,
          engineHours: machine?.engineHours ?? null,
          seed,
          yearIndex: clock.yearIndex,
          day: clock.day,
          machineId: listing.machineId,
          reservePriceCents: listing.reservePriceCents ?? null,
        });
        return {
          listingId: listing.id,
          machineId: listing.machineId,
          status: listing.status,
          reserveCents: listing.reservePriceCents ?? 0,
          bookCents,
          grossEstimateCents: hammer.grossCents,
          reserveMet: hammer.reserveMet,
          enablingTool: 'settle_machine_auction',
        };
      }),
      land: landLots.map((lot) => {
        const parcel = state.land.parcels.find(
          (candidate) => candidate.parcelId === lot.parcelId,
        );
        const basisInput = {
          acres: lot.acres,
          ...(parcel?.marketValueCents === undefined
            ? {}
            : { marketValueCents: parcel.marketValueCents }),
        };
        return {
          lotId: lot.id,
          parcelId: lot.parcelId,
          kind: lot.kind,
          status: lot.status,
          openingBidCents: lot.openingBidCents,
          reserveCents: lot.reservePriceCents ?? 0,
          bookCents: parcelCostBasisCents(basisInput),
          enablingTool: 'bid_on_land_auction',
        };
      }),
    };
  }

  const culls = state.livestock
    .map((herd) => ({ herd, assessment: cullClassForHerd(herd) }))
    .filter((entry) => entry.assessment.cullClass !== 'prime')
    .sort((left, right) => byId(left.herd, right.herd))
    .slice(0, SALES_SLICE_LIMIT);
  if (culls.length > 0) {
    slices.culls = culls.map(({ herd, assessment }) => {
      const listed = defaultCullPriceCentsPerHead({
        speciesId: herd.speciesId,
        ...(herd.avgWeightKg === undefined
          ? {}
          : { avgWeightKg: herd.avgWeightKg }),
        ...(herd.conditionScore === undefined
          ? {}
          : { conditionScore: herd.conditionScore }),
      });
      const curve = cullPriceCurve({
        cullClass: assessment.cullClass,
        basePriceCentsPerHead: Math.max(0, listed),
        monthsLate: assessment.monthsLate,
      });
      return {
        herdId: herd.id,
        speciesId: herd.speciesId,
        head: herd.head,
        cullClass: assessment.cullClass,
        monthsLate: assessment.monthsLate,
        reason: assessment.reason,
        readQuoteCentsPerHead:
          curve.cullClass === 'prime' ? listed : curve.priceCentsPerHead,
        enablingTool: 'manage_livestock action:sell',
      };
    });
  }

  const disposal = state.livestock.flatMap((herd) => {
    const deaths = (herd.movements ?? []).filter(
      (movement) => movement.kind === 'death',
    );
    if (deaths.length === 0) return [];
    const deathDay = Math.max(
      ...deaths.map((movement) => movement.yearIndex * 365 + movement.day),
    );
    const disposed = (herd.care?.recentTasks ?? []).some(
      (task) =>
        task.task === 'dispose' && task.yearIndex * 365 + task.day >= deathDay,
    );
    const severity = deadStockConditionSeverity({
      healthPct: herd.healthPct,
      diseaseSeverity: herd.disease?.severity,
    });
    return [
      {
        herdId: herd.id,
        deathDay,
        deadlineHours: deadStockDeadlineHours(severity),
        disposed,
        daysSinceDeath: Math.max(
          0,
          Math.round((clock.yearIndex * 365 + clock.day - deathDay) * 10) / 10,
        ),
        enablingTool: 'manage_livestock',
      },
    ];
  });
  if (disposal.length > 0)
    slices.disposal = disposal.slice(0, SALES_SLICE_LIMIT);

  const certifications = (
    state.extendedSystems?.certifications?.applications ?? []
  )
    .slice(0, SALES_SLICE_LIMIT)
    .map((application) => {
      const definition = certificationCatalog.certifications.find(
        (item) => item.id === application.certificationId,
      );
      const expectedRecords = definition?.annual_record_requirement ?? 0;
      const recordsComplete = application.recordCount >= expectedRecords;
      return {
        id: application.id,
        certificationId: application.certificationId,
        status: certificationStatusFromState(application, clock),
        recordCount: application.recordCount,
        expectedRecords,
        recordsComplete,
        cropIds: [...(definition?.crop_ids ?? [])],
        feeCentsPerAcre: definition?.fee_cents_per_acre ?? 0,
        premiumPct: definition?.premium_pct ?? 0,
        enablingTool: recordsComplete
          ? 'get_certifications'
          : 'log_certification_record',
      };
    });
  const identityPreserved = state.inventory
    .filter(
      (lot) =>
        (lot as { programmeId?: string }).programmeId !== undefined ||
        lot.grade === 'malting',
    )
    .slice(0, SALES_SLICE_LIMIT)
    .map((lot) => ({
      lotId: lot.id,
      programmeId:
        (lot as { programmeId?: string }).programmeId ??
        (lot.grade === 'malting' ? 'malting_barley' : null),
      premiumCentsPerBu: specialtyProgrammePremiumCentsPerBu(
        (lot as { programmeId?: string }).programmeId,
      ),
      enablingTool: 'settle_specialty_contract',
    }));
  const chainRecords = state.chainAudit?.records ?? [];
  const chain =
    chainRecords.length === 0
      ? null
      : {
          complete: chainRecords.filter(
            (record) => record.status === 'complete',
          ).length,
          missing: chainRecords.filter((record) => record.status === 'missing')
            .length,
          waived: chainRecords.filter((record) => record.status === 'waived')
            .length,
          outstanding: chainRecords
            .filter((record) => record.status === 'missing')
            .map((record) => record.dutyId)
            .slice(0, SALES_SLICE_LIMIT),
          enablingTool: 'get_chain_audit',
        };
  const enrolledPrograms = state.programsState?.applications ?? [];
  if (enrolledPrograms.length > 0) {
    slices.programHints = enrolledPrograms
      .slice(0, SALES_SLICE_LIMIT)
      .map((application) => ({
        id: application,
        enablingTool: application.startsWith('crp:')
          ? 'enroll_crp'
          : 'get_programs',
      }));
  }
  if (
    certifications.length > 0 ||
    identityPreserved.length > 0 ||
    chain !== null ||
    state.apiary.length > 0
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
      identityPreserved,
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
            },
      honeyBuyerPremiumPct: buyerStandingPremiumPct(
        leadHive?.buyerStanding?.band,
      ),
    };
  }

  const counterparties = Object.entries(state.reputation?.counterparties ?? {})
    .sort(([left], [right]) => compareCodeUnits(left, right))
    .slice(0, SALES_SLICE_LIMIT)
    .map(([counterpartyId, record]) => ({
      counterpartyId,
      score: record.score,
      band: reputationBand(record.score),
      priceMultiplier: reputationPriceMultiplier(record.score),
      enablingTool: 'get_market_standing',
    }));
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

  const exportQuote = powerExportQuoteCents(state);
  if (exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0) {
    slices.energyExport = {
      exportMeterKwh: exportQuote.exportableKwh,
      tariffCentsPerKwh: exportQuote.tariffCentsPerKwh,
      creditCents: exportQuote.creditCents,
      digesterAnnualRevenueCents:
        state.extendedSystems?.diversified?.digesters?.[0]
          ?.annualRevenueCents ?? DIGESTER_ANNUAL_REVENUE_CENTS,
      enablingTool: 'settle_power_export',
    };
  }

  const ecosystemRecords = (state.ecosystemMarkets?.records ?? [])
    .slice(0, SALES_SLICE_LIMIT)
    .map((record) => ({
      id: record.id,
      programId: record.programId,
      status: record.status,
      creditsIssued: record.creditsIssued ?? 0,
      settlementQuoteCents: 0,
      evidenceLogged: 0,
      enablingTool: 'settle_ecosystem_credits',
    }));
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
      taxableIncomeCents: taxableIncomeIncludingPatronageCents(state),
      lastPatronageYearIndex: coop.lastPatronageYearIndex ?? null,
      enablingTool: 'get_coop_status',
    };
  }

  const offers = publishedCustomWorkOffers(state)
    .slice(0, SALES_SLICE_LIMIT)
    .map((offer) => ({
      offerId: offer.offerId,
      rateCents: offer.rateCents,
      units: offer.units,
      licenceRequired: offer.licenceRequired,
      enablingTool: 'record_ancillary_income',
    }));
  if (offers.length > 0) {
    slices.customHire = {
      offers,
      buyerStanding: customWorkBuyerStanding(state),
      capCents: (() => {
        const ancillary = state.extendedSystems?.ancillary;
        return ancillary === undefined
          ? null
          : seasonAncillaryRemainingCents(ancillary.incomeCents);
      })(),
      enablingTool: 'post_custom_offer',
    };
  }

  const parcels = state.land.parcels
    .filter((parcel) => parcel.tenure === 'owned')
    .sort((left, right) => compareCodeUnits(left.parcelId, right.parcelId))
    .slice(0, SALES_SLICE_LIMIT)
    .map((parcel) => {
      const basisInput = {
        acres: parcel.acres,
        ...(parcel.marketValueCents === undefined
          ? {}
          : { marketValueCents: parcel.marketValueCents }),
      };
      const quote = parcelSaleQuoteCents(basisInput);
      return {
        parcelId: parcel.parcelId,
        acres: parcel.acres,
        quoteCents: Number.isFinite(quote) ? quote : 0,
        basisCents: parcelCostBasisCents(basisInput),
        netCashCents:
          Number.isFinite(quote) && quote >= 0
            ? parcelSaleNetCashCents(quote)
            : 0,
        enablingTool: 'sell_land',
      };
    });
  const structures = [...(state.structures ?? [])]
    .sort(byId)
    .slice(0, SALES_SLICE_LIMIT)
    .map((structure) => ({
      id: structure.id,
      resaleValueCents: structure.resaleValueCents,
      condition: structure.condition,
      enablingTool: 'get_structure_status',
    }));
  const machines = [...state.machinery.machines]
    .sort((left, right) => compareCodeUnits(left.machineId, right.machineId))
    .slice(0, SALES_SLICE_LIMIT)
    .map((machine) => ({
      machineId: machine.machineId,
      quoteCents: realisticResaleValueCents(machine, machine.condition, clock),
      bookCents: machineBookValueCents(machine),
      enablingTool: 'sell_machine',
    }));
  if (parcels.length > 0 || structures.length > 0 || machines.length > 0) {
    slices.assetSales = { parcels, structures, machines };
  }

  const marketPaths = state.extendedSystems?.marketSalePaths;
  const applications = state.programsState?.applications ?? [];
  const defaultMarkers = applications
    .filter((entry) => entry.startsWith('buyer_default:'))
    .map((entry) => entry.slice('buyer_default:'.length))
    .slice(0, SALES_SLICE_LIMIT);
  const appealEvidenceReady =
    applications.some(
      (entry) =>
        entry.startsWith('buyer_default:') ||
        entry.startsWith('safety_inspection_done:'),
    ) ||
    state.notices.some((notice) => notice.code === 'SAFETY_INSPECTION_DONE') ||
    (state.forceMajeure?.filed === true &&
      state.forceMajeure.zeroTicks >= state.forceMajeure.windowTicks);
  if (
    (marketPaths?.contracts ?? 0) > 0 ||
    defaultMarkers.length > 0 ||
    appealEvidenceReady
  ) {
    slices.contracts = {
      feeBands: contractFeeBandMenu().map((band) => ({
        kind: band.kind,
        centsPerBu: band.centsPerBu,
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
      appealEvidenceReady,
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
      ...(marketsCatalog.channels.find(
        (channel) => channel.id === 'spot_elevator',
      )?.delivery_slots ?? []),
    ];
    slices.elevator = {
      slots: slots.map((slot) => ({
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
      })),
      capacityUnits: summary.elevatorCapacityUnits,
      bookedUnits: summary.elevatorBookedUnits,
      queueDays: Math.max(0, ...slots.map((slot) => slot.day - clock.day)),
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
    .sort((left, right) => compareCodeUnits(left.id, right.id))
    .slice(0, SALES_SLICE_LIMIT);
  if (plan !== undefined || forecasts.length > 0) {
    slices.marketing = {
      planStatus: plan?.status ?? null,
      targets: plan?.targets.length ?? 0,
      adviceSignal: adviceSignalView(state),
      forecasts: forecasts.map((record) => ({
        id: record.id,
        topic: record.topic,
        subjectId: record.subjectId,
        forecastValue: record.forecastValue,
        horizonDays: record.horizonDays,
        resolved:
          record.resolvedYearIndex !== undefined &&
          record.resolvedDay !== undefined,
        error: record.error ?? null,
      })),
      enablingTool: 'sell_spot',
    };
  }

  if (elevatorScore !== undefined && counterparties.length > 0) {
    slices.buyerTerms = {
      standingBand: reputationBand(elevatorScore),
      blacklisted: (marketPaths?.blacklistedBuyers ?? []).slice(
        0,
        SALES_SLICE_LIMIT,
      ),
      priceMultiplier: elevatorMultiplier,
      enablingTool: 'get_market_standing',
    };
  }

  return applyBudget
    ? boundSalesSlices(slices)
    : Object.keys(slices).length === 0
      ? undefined
      : (slices as SalesObservation);
}

/** Field-local freeze forecast from the same field weather the burst rule reads. */
function winterisationFreezeForecast(input: {
  readonly fields: FarmState['fields'];
  readonly weather: ReturnType<typeof dailyWeather> | undefined;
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

function workOrderGateView(
  state: FarmState,
  order: WorkOrderState,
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
  return {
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
      phaseCapacity(state.clock, capacityResourcesForState(state)).fieldHours >
      0,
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
  };
}

function projectExternalities(state: FarmState) {
  const { clock } = state;
  const incidents = state.extendedSystems?.incidents ?? [];
  const currentActiveEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
  const environmentalQuality = environmentalQualityBreakdown(state);
  const verifiedCredits = (state.ecosystemMarkets?.records ?? []).filter(
    (record) => record.status === 'verified',
  ).length;
  const campaign =
    currentActiveEvents.find((event) => event.campaignId !== undefined)
      ?.campaignId ?? state.runConfig?.activeDisasterCampaign?.campaignId;
  const compoundFactor = currentActiveEvents.find(
    (event) => event.compoundFactor !== undefined,
  )?.compoundFactor;
  return {
    environmentalQuality,
    communityConduct: communityConductScore(state),
    community: communityObservationBlock(state),
    ecosystemCredits: verifiedCredits,
    ...(compoundFactor === undefined ? {} : { compoundFactor }),
    activeHazardCount:
      currentActiveEvents.length +
      incidents.filter((incident) => incident.status !== 'contained').length,
    ...(campaign === undefined ? {} : { campaignId: campaign }),
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      id: neighbour.id,
      kind: neighbour.kind,
      name: neighbour.name,
      distanceKm: neighbour.distanceKm,
      bearing: neighbour.bearing,
      sensitiveCrop: neighbour.sensitiveCrop,
      standing: neighbour.standing,
      lastInteractionDay: neighbour.lastInteractionDay,
      donations: (state.extendedSystems?.foodBank?.donations ?? []).filter(
        (record) => record.neighbourId === neighbour.id,
      ).length,
    })),
    incidents: incidents.map((incident) => {
      const profile = INCIDENT_PLAYBOOKS[incident.kind];
      const total = profile.actions.length;
      const done = incident.actions.length;
      return {
        id: incident.id,
        kind: incident.kind,
        status: incident.status,
        remainingActions: profile.actions
          .filter(
            (action) =>
              !incident.actions.some((entry) => entry.action === action.id),
          )
          .map((action) => action.id),
        deadlineDay: incident.openedDay + profile.deadlineDays,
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

function seasonToDatePrecipMm(state: FarmState, seed: string): number {
  let total = 0;
  for (let day = 1; day <= state.clock.day; day += 1) {
    let precipMm: number;
    try {
      precipMm = weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: state.clock.yearIndex,
        day,
      }).precipMm;
    } catch {
      precipMm = dailyWeather(seed, day).precipMm;
    }
    total += precipMm;
  }
  return Math.round(total * 10) / 10;
}

function projectWeatherView(
  state: FarmState,
  seed: ObservationOptions['seed'],
  todayWeather: ReturnType<typeof dailyWeather> | undefined,
) {
  const { clock } = state;
  const workWindow = assessWorkWindow(
    state,
    state.fields.some((field) => field.trafficable),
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
      state.climate?.enabledExtremePack ?? [],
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
      : {
          dailyAnchorGapMm: amesPrecipitationAnchorGapForSeason(
            todayWeather.precipMm,
            1,
          ),
          seasonAnchorGapMm: amesPrecipitationAnchorGapForSeason(
            seasonToDatePrecipMm(state, seed ?? 'farmbench'),
            clock.day,
          ),
          solarAnchorGapMj: amesSolarAnchorGapMm(todayWeather.solarMj),
        }),
    ...(state.extendedSystems?.workWindow === undefined
      ? {}
      : {
          smokeIndex: state.extendedSystems.workWindow.today.smokeIndex,
          lightningWindow:
            state.extendedSystems.workWindow.today.lightningWindow,
        }),
    workWindow: {
      spray: { status: workWindow.spray.status, code: workWindow.spray.code },
      harvest: {
        status: workWindow.harvest.status,
        code: workWindow.harvest.code,
      },
      outdoor: {
        status: workWindow.outdoor.status,
        code: workWindow.outdoor.code,
      },
    },
    heatDome: {
      armed: heatDomeArmed,
      hotDayStreak: heatStreak,
      triggerTempC: HEAT_DOME_TRIGGER_TEMP_C,
      requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
    },
  };
}

function projectInfrastructureView(
  state: FarmState,
  seed: ObservationOptions['seed'],
  todayWeather: ReturnType<typeof dailyWeather> | undefined,
  weatherView: ReturnType<typeof projectWeatherView>,
) {
  const { clock } = state;
  const powerSeam = state.extendedSystems?.power;
  const freezeForecast = winterisationFreezeForecast({
    fields: state.fields,
    weather: todayWeather,
    seed,
    day: clock.day,
    frostActive: isEventActive(state.events, 'frost', clock.ticks),
    fallbackMinC: weatherView.tMinC,
  });
  return {
    machines: state.machinery.machines.map((machine) => ({
      machineId: machine.machineId,
      coldStartRiskPct: machine.coldStartRiskPct ?? 0,
      laidUp: machine.laidUp === true,
      freezing:
        (machine as { freezing?: boolean }).freezing === true ||
        (todayWeather !== undefined && todayWeather.tMinC < 0),
      mudWorkHours: machine.mudWorkHours ?? 0,
      condition: machine.condition,
      grounded: machine.outOfService === true || machine.condition < 40,
      available:
        machine.laidUp !== true &&
        machine.outOfService !== true &&
        machine.condition >= 40,
      layUpStructureId: machine.layUpStructureId ?? null,
      readyTick: machine.readyTick,
      ...(machine.outOfService === true || machine.condition < 40
        ? { enablingTool: 'repair_machine' }
        : {}),
    })),
    structures: (state.structures ?? []).map((structure) => ({
      id: structure.id,
      condition: structure.condition,
      resaleValueCents: structure.resaleValueCents,
      stormDamagePct: Math.min(
        Math.max(0, 100 - structure.condition),
        structure.stormDamagePct ?? 0,
      ),
      floodProtected: structure.floodProtected === true,
      cause: structure.cause ?? null,
      ...(structure.condition <= 20
        ? { enablingTool: 'repair_structure' }
        : {}),
    })),
    power:
      powerSeam === undefined
        ? null
        : {
            gridUp: powerSeam.gridUp,
            ...(powerSeam.cause === undefined
              ? {}
              : { cause: powerSeam.cause }),
            outageDaysRemaining: powerSeam.outageDaysRemaining,
            generatorFuelL: powerSeam.generatorFuelL,
            installedAutomationLoadKw: installedAutomationLoadKw(state),
          },
    binDustRisk: state.inventory
      .filter(
        (lot) => lot.moisturePct !== undefined && lot.moisturePct !== null,
      )
      .map((lot) => {
        const riskIndex = binDustFireRisk(
          lot,
          weatherView.tMaxC,
          weatherView.relativeHumidityPct,
        );
        return {
          lotId: lot.id,
          riskIndex,
          advisory: riskIndex > 40,
        };
      }),
    winterisation: {
      deadlineDay: WINTERISATION_DEADLINE_DAY,
      dueCount: state.fields.filter(
        (field) =>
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
      forecastMinC: freezeForecast.forecastMinC,
      freezeRiskTonight: freezeForecast.freezeRiskTonight,
    },
  };
}

function projectFieldBlocks(
  state: FarmState,
  seed: ObservationOptions['seed'],
  weatherView: ReturnType<typeof projectWeatherView>,
) {
  const { clock } = state;
  return state.fields
    .map((field) => ({
      id: field.id,
      acres: field.acres,
      trafficable: field.trafficable,
      soilWaterMm: field.soil.waterMm,
      soilTemperatureC: field.soil.temperatureC,
      gddAccrued: field.gddAccrued,
      ...(field.cropStand === undefined
        ? {}
        : {
            crop: {
              id: field.cropStand.cropId,
              stage: field.cropStand.stage,
            },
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
                  forageStage: alfalfaForageStageForGdd(
                    field.cropStand.gddAccrued,
                    field.cropStand.gddTarget,
                    clock.day >= 330,
                  ),
                }
              : {}),
          }),
      ...(field.tillageSystem === undefined
        ? {}
        : { tillageSystem: field.tillageSystem }),
      ...(field.compaction === undefined
        ? {}
        : { compaction: field.compaction }),
      ...(field.deepCompaction === undefined
        ? {}
        : { deepCompaction: field.deepCompaction }),
      ...(field.rootingDepthCm === undefined
        ? {}
        : { rootingDepthCm: field.rootingDepthCm }),
      ...(field.soil.nitrateNitrogenKgHa === undefined
        ? {}
        : { soilNitrateKgHa: field.soil.nitrateNitrogenKgHa }),
      soilAmmoniumKgHa: field.soil.ammoniumNitrogenKgHa,
      activeOrganicNKgHa: field.soil.activeOrganicNitrogenKgHa,
      ...(field.residueKgHa === undefined
        ? {}
        : { residueKgHa: field.residueKgHa }),
      ...(field.strawFate === undefined ? {} : { strawFate: field.strawFate }),
      ...(field.amendments === undefined
        ? {}
        : { amendmentCount: field.amendments.length }),
      ...(field.intercrop === undefined
        ? {}
        : { intercropCompanion: field.intercrop.companionId }),
      ...(field.cropStand?.cropId === 'cover_mix'
        ? {
            coverMix: {
              forageKgHa:
                field.forageKgHa ?? coverMixBiomassKgHa(field.cropStand),
              stage: coverMixStageForStand(field.cropStand, clock.day),
              nextTool: 'terminate_crop',
              serviceCreditCents: Math.round(
                (coverMixCatalog.soil_service_credit_cents_ac ?? 0) *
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
      ...(field.stoneLoad === undefined ? {} : { stoneLoad: field.stoneLoad }),
      ...(field.stoneLoad === undefined
        ? {}
        : (() => {
            const cropId = field.cropStand?.cropId;
            const afterPick = Math.max(0, Math.min(3, field.stoneLoad) - 1);
            return {
              stoneCeiling: stoneCeilingByCrop(cropId),
              stoneBruiseRiskPct: stoneBruiseRiskPct(field.stoneLoad, cropId),
              stoneAfterPick: afterPick,
              stoneBruiseRiskAfterPickPct: stoneBruiseRiskPct(
                afterPick,
                cropId,
              ),
            };
          })()),
      ...(field.cropStand?.cropId === 'potato'
        ? (() => {
            const stand = field.cropStand;
            if (stand === undefined) return {};
            let accrued = 0;
            let maturityOrdinal: number | null = null;
            for (const record of stand.qualityHistory) {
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
      pondDepthMm:
        Math.round(
          (field.drainage?.pondDepthMm ??
            Math.max(
              0,
              waterFilledPoreSpace(field.soil) - WATERLOGGING_ONSET_WFPS,
            ) * saturationWaterMm(field.soil)) * 10,
        ) / 10,
      trafficabilityReason: soilTrafficabilityReason(field.soil),
      ...(field.weedSeedbank === undefined
        ? {}
        : (() => {
            const stage = weedStageFromSeedbank(field.weedSeedbank ?? 0.15);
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
          })()),
      ...(() => {
        const soilLost = field.cropStand?.soilLostKgHa ?? field.erosionLossKgHa;
        return soilLost === undefined ? {} : { soilLostKgHa: soilLost };
      })(),
      ...(() => {
        const slopePct = field.soilClass.startsWith('C')
          ? 6
          : field.soilClass.startsWith('B')
            ? 3
            : 1;
        const coverPct =
          (field.cropStand === undefined ? 0.1 : 0.6) +
          Math.min(0.2, (field.residueKgHa ?? 0) / 20000);
        const runoff = phosphorusPotassiumRunoffKgHa({
          phosphorusKgHa: field.soil.phosphorusKgHa,
          potassiumKgHa: field.soil.potassiumKgHa,
          precipMm: weatherView.precipMm,
          slopePct,
          coverPct,
        });
        return {
          runoffPKgHa: Math.round(runoff.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(runoff.potassiumKgHa * 100) / 100,
        };
      })(),
      tileInstalled: field.drainage?.tileInstalled ?? false,
      ...(field.drainage?.tileBlowout === undefined
        ? {}
        : { tileBlowout: field.drainage.tileBlowout }),
      tileConditionPct: Math.round((field.drainage?.tileCondition ?? 1) * 100),
      effectiveDrainageMmPerDay:
        field.drainage === undefined
          ? 0
          : Math.round(
              effectiveDrainageCoefficientMmPerDay(field.drainage) * 10,
            ) / 10,
      waterwayConditionPct: Math.round(
        (field.drainage?.waterwayCondition ?? 1) * 100,
      ),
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
      solarMjToday: weatherView.solarMj,
      soilTexture: field.soil.texture,
      fieldCapacityMm: field.soil.fieldCapacityMm,
      wiltingPointMm: field.soil.wiltingPointMm,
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
      nitrogenProcessFlux: (() => {
        const soil = field.soil;
        return {
          mineralizationKgHa:
            Math.round(
              dailyNitrogenMineralizationKgHa({
                activeOrganicNitrogenKgHa: soil.activeOrganicNitrogenKgHa,
                soilTemperatureC: soil.temperatureC,
                waterContent: soil.waterMm / 1000,
                wiltingPoint: soil.wiltingPointMm / 1000,
                fieldCapacity: soil.fieldCapacityMm / 1000,
                saturation: soil.saturation,
              }) * 1000,
            ) / 1000,
          denitrificationKgHa:
            Math.round(
              dailyDenitrificationLossKgHa({
                nitrateNitrogenKgHa: soil.nitrateNitrogenKgHa,
                soilTemperatureC: soil.temperatureC,
                waterFilledPoreSpace: waterFilledPoreSpace(soil),
              }) * 1000,
            ) / 1000,
        };
      })(),
      ...(field.greenhouseClimate === undefined
        ? {}
        : {
            greenhouse: {
              humidityPct: field.greenhouseClimate.humidityPct,
              mode: field.greenhouseClimate.mode,
              setpointC: field.greenhouseClimate.setpointC,
              targetHumidityPct:
                field.greenhouseClimate.targetHumidityPct ?? 70,
              degreeHours: field.greenhouseClimate.degreeHours,
              stickyCount: field.greenhouseClimate.stickyCount,
              beneficialReleases: field.greenhouseClimate.beneficialReleases,
              diseaseFactor: greenhouseDiseaseFactor({
                humidityPct: field.greenhouseClimate.humidityPct,
                beneficialReleases: field.greenhouseClimate.beneficialReleases,
              }),
              enablingTool:
                field.greenhouseClimate.stickyCount >=
                STICKY_PEST_ALERT_THRESHOLD
                  ? 'manage_greenhouse action=beneficials'
                  : 'manage_greenhouse action=climate',
            },
          }),
      sprayStop: (() => {
        const window = assessWorkWindow(state, field.trafficable);
        return {
          workWindowStatus: window.spray.status,
          workWindowCode: window.spray.code,
          enablingTool: window.spray.enablingTool ?? 'manage_work_windows',
        };
      })(),
      ...(() => {
        const profile = fieldWeatherProfileForField(field);
        const location = profile.locationM;
        const explicit = (
          field as {
            microclimate?: {
              readonly relativeElevationM?: number;
              readonly frostPocketOffsetC?: number;
              readonly drydownRatePctPerDay?: number;
              readonly hailRiskMultiplier?: number;
            };
          }
        ).microclimate;
        return {
          ...(location === undefined
            ? {}
            : { locationM: { xM: location.xM, yM: location.yM } }),
          ...(explicit === undefined
            ? {}
            : {
                microclimate: {
                  ...(explicit.relativeElevationM === undefined
                    ? {}
                    : { relativeElevationM: explicit.relativeElevationM }),
                  ...(explicit.frostPocketOffsetC === undefined
                    ? {}
                    : { frostPocketOffsetC: explicit.frostPocketOffsetC }),
                  ...(explicit.drydownRatePctPerDay === undefined
                    ? {}
                    : { drydownRatePctPerDay: explicit.drydownRatePctPerDay }),
                  ...(explicit.hailRiskMultiplier === undefined
                    ? {}
                    : { hailRiskMultiplier: explicit.hailRiskMultiplier }),
                },
              }),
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
        });
        const forecast = forecastWeatherWithConfidence(
          seed,
          clock.day,
          0,
          clock.day,
          {
            fieldId: field.id,
            profile,
            ...(state.climate === undefined ? {} : { climate: state.climate }),
            yearIndex: clock.yearIndex,
          },
        ).point;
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
              tMinC: forecast.tMinC,
              tMaxC: forecast.tMaxC,
              precipMm: forecast.precipMm,
              relativeHumidityPct: forecast.relativeHumidityPct,
            },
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
            : { hailDamagePct: stand.hailDamagePct }),
          ...(stand.frostDamagePct === undefined
            ? {}
            : { frostDamagePct: stand.frostDamagePct }),
          ...(stand.floweringHotDays === undefined
            ? {}
            : { floweringHotDays: stand.floweringHotDays }),
          ...(stand.predictedFloweringDay === undefined
            ? {}
            : { predictedFloweringDay: stand.predictedFloweringDay }),
          ...(stand.waterStressKyStage === undefined
            ? {}
            : { waterStressKyStage: stand.waterStressKyStage }),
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
    }))
    .sort(byId);
}

function projectHerdBlocks(
  state: FarmState,
  todayWeather: ReturnType<typeof dailyWeather> | undefined,
  weatherView: ReturnType<typeof projectWeatherView>,
  seed: ObservationOptions['seed'],
) {
  const { clock } = state;
  const riskViews = predationRiskView(state, seed ?? 'farmbench');
  return state.livestock
    .map((herd) => ({
      id: herd.id,
      speciesId: herd.speciesId,
      head: herd.head,
      ...(herd.feedReserveKg === undefined
        ? {}
        : { feedReserveKg: herd.feedReserveKg }),
      ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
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
        const parturition = state.scheduled.find(
          (item) =>
            item.kind === 'parturition' &&
            item.id.startsWith(`BREED-${herd.id}-`),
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
        : (() => {
            const thi = heatStressIndex(
              weatherView.tMaxC,
              weatherView.relativeHumidityPct,
            );
            const windChillC = coldStressIndex(
              weatherView.tMinC,
              weatherView.windMs,
            );
            return {
              thi,
              windChillC,
              heatDanger: heatStressDanger(
                weatherView.tMaxC,
                weatherView.relativeHumidityPct,
              ),
              coldDanger: stressIsDangerous(windChillC, 'cold'),
              thermalThreshold: heatStressThresholdForHumidity(
                weatherView.relativeHumidityPct,
              ),
            };
          })()),
      ...(() => {
        const frozen = herd.waterQuality?.frozenFraction;
        const quality = herd.waterQuality?.qualityScore ?? 1;
        const drinkable =
          frozen === undefined
            ? undefined
            : Math.max(0, (herd.waterReserveL ?? 0) * (1 - frozen) * quality);
        return {
          ...(frozen === undefined ? {} : { frozenFraction: frozen }),
          ...(drinkable === undefined
            ? {}
            : {
                drinkableWaterL: Math.round(drinkable * 10) / 10,
                drinkableSharePct:
                  (herd.waterReserveL ?? 0) > 0
                    ? Math.round((drinkable / (herd.waterReserveL ?? 1)) * 100)
                    : 0,
              }),
          ...(herd.waterQuality?.heated === undefined
            ? {}
            : { heaterEffective: herd.waterQuality.heated }),
        };
      })(),
      ...(() => {
        const newborns = herd.colostrum?.newborns;
        const beddingDay = herd.care?.lastBeddingDay;
        const daysSinceBedding =
          beddingDay === undefined ? null : clock.day - beddingDay;
        const beddingDry =
          daysSinceBedding === null
            ? undefined
            : daysSinceBedding <= BEDDING_DRY_DAYS;
        const beddingStale =
          daysSinceBedding === null
            ? undefined
            : daysSinceBedding > BEDDING_DRY_DAYS;
        const coldWet =
          todayWeather === undefined
            ? undefined
            : assessColdWetNewborn({
                ...(herd.shelterKind === undefined
                  ? {}
                  : { shelterKind: herd.shelterKind }),
                ...(beddingDry === undefined ? {} : { beddingDry }),
                tMinC: weatherView.tMinC,
                precipMm: weatherView.precipMm,
                newborn: newborns !== undefined && newborns > 0,
              });
        return {
          ...(newborns === undefined ? {} : { newbornHead: newborns }),
          ...(beddingDry === undefined ? {} : { beddingDry }),
          ...(beddingStale === undefined ? {} : { beddingStale }),
          ...(coldWet === undefined
            ? {}
            : { coldWetRisk: coldWet.code === 'COLD_WET_RISK' }),
        };
      })(),
      ...(herd.speciesId === 'dairy_cow'
        ? (() => {
            const cooler = (
              herd as {
                readonly cooler?: {
                  capacityCPerTick: number;
                  working: boolean;
                };
              }
            ).cooler;
            return {
              coolerWorking: cooler?.working ?? true,
              coolerCapacityCPerTick: cooler?.capacityCPerTick ?? 0,
              dumpShare: tankDumpShare(herd.tankTempC ?? 3),
            };
          })()
        : {}),
      ...(() => {
        const risk = riskViews.find((view) => view.herdId === herd.id);
        if (risk === undefined) return {};
        return {
          predationRiskBand:
            risk.nightlyRiskPct >= 2
              ? 'high'
              : risk.nightlyRiskPct >= 1
                ? 'medium'
                : 'low',
          daysToPeak: risk.daysToPeak,
          historicalEvents: herd.predation?.events.length ?? 0,
        };
      })(),
      droughtForageFactor: droughtForageFactor(
        droughtActiveForState(state, clock),
      ),
      ...(herd.tankTempC === undefined ? {} : { tankTempC: herd.tankTempC }),
      ...(todayWeather === undefined
        ? {}
        : (() => {
            const flySeason = isFlySeason(weatherView.tMaxC);
            const controlDay = herd.parasiteProgramme?.flyControlDay;
            const fresh =
              controlDay !== undefined &&
              clock.day - controlDay >= 0 &&
              clock.day - controlDay < FLY_WINDOW_DAYS;
            return {
              flyRiskBand: !flySeason ? 'off' : fresh ? 'managed' : 'high',
            };
          })()),
      coverDaysRemaining: forageCoverDays(state),
    }))
    .sort(byId);
}

function projectApiaryBlocks(
  state: FarmState,
  weatherView: ReturnType<typeof projectWeatherView>,
): readonly ApiaryObservation[] {
  const { clock } = state;
  const droughtActive = droughtActiveForState(state, clock);
  return state.apiary.map((entry) => ({
    colonyId: entry.colony.id,
    healthPct: entry.colony.healthPct,
    population: entry.colony.population,
    honeyKg: entry.colony.honeyKg,
    miteLevel: entry.colony.miteLevel,
    queenStatus: entry.queenStatus ?? null,
    feedEtaTicks: entry.beeFeedTicksRemaining ?? null,
    withdrawalActive:
      entry.honeyWithdrawalUntilTick !== undefined &&
      entry.honeyWithdrawalUntilTick > clock.ticks,
    buyerStanding: entry.buyerStanding?.band ?? null,
    placement: entry.placement ?? null,
    inBloom: apiaryBloomActive(clock.day),
    ...(entry.smokeTaintPct === undefined
      ? {}
      : { smokeTaintPct: entry.smokeTaintPct }),
    ...(entry.sitingHazardFactor === undefined
      ? {}
      : { sitingHazardFactor: entry.sitingHazardFactor }),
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
    varroaSeasonFactor: Math.round(varroaSeasonFactor(clock.day) * 1000) / 1000,
    splitReady: splitGate(entry, clock.ticks).ready,
    splitBlockers: splitGate(entry, clock.ticks).blockers,
    winterRisk: deriveWinterRisk(entry),
    forageIndex:
      Math.round(
        forageIndex({
          tMaxC: weatherView.tMaxC,
          tMinC: weatherView.tMinC,
          windMs: weatherView.windMs,
          precipMm: weatherView.precipMm,
          blooming: apiaryBloomActive(clock.day),
          ...(weatherView.smokeIndex === undefined
            ? {}
            : { smokeIndex: weatherView.smokeIndex }),
          ...(droughtActive ? { droughtSeverity: 0.5 } : {}),
        }) * 1000,
      ) / 1000,
    bloomCalendar: APIARY_BLOOM_CALENDAR.map((window) => {
      const startDay = (window.startMonth - 1) * 30 + window.startDay;
      const endDay = (window.endMonth - 1) * 30 + window.endDay;
      return {
        startDay,
        endDay,
        active:
          startDay <= endDay
            ? clock.day >= startDay && clock.day <= endDay
            : clock.day >= startDay || clock.day <= endDay,
      };
    }),
    miteDynamics: {
      accumulatedMiteGrowth: entry.miteTreatment?.accumulatedMiteGrowth ?? 0,
      predictedThresholdDay: null,
      treatmentWindowOpen:
        entry.colony.miteLevel > WINTER_RISK_MITE_THRESHOLD &&
        (entry.honeyWithdrawalUntilTick === undefined ||
          entry.honeyWithdrawalUntilTick <= clock.ticks),
      withdrawalUntilTick: entry.honeyWithdrawalUntilTick ?? null,
    },
    ...(() => {
      const contract = (state.apiaryContracts ?? []).find((candidate) =>
        candidate.colonyIds.includes(entry.colony.id),
      );
      return contract === undefined
        ? {}
        : {
            ...(contract.bloomOverlapDays === undefined
              ? {}
              : { bloomOverlapDays: contract.bloomOverlapDays }),
            ...(contract.deliveryBasis === undefined
              ? {}
              : { deliveryBasis: contract.deliveryBasis }),
            ...(contract.settlementRisk === undefined
              ? {}
              : { settlementRisk: contract.settlementRisk }),
          };
    })(),
  }));
}

export function buildObservationContext(
  state: FarmState,
  options: ObservationOptions,
) {
  const { clock } = state;
  const externalities = projectExternalities(state);
  const seedForWeather = options.seed;
  let todayWeather: ReturnType<typeof dailyWeather> | undefined;
  if (seedForWeather === undefined) {
    todayWeather = undefined;
  } else {
    try {
      // Settlement prices solar with weatherForRunDay (regime-adjusted); the
      // observation must publish that same signal so solarMjToday explains the
      // energy payout. A seeded run without a resolvable regime falls back to
      // the raw daily curve.
      todayWeather = weatherForRunDay({
        seed: seedForWeather,
        climate: state.climate,
        yearIndex: clock.yearIndex,
        day: clock.day,
      });
    } catch {
      try {
        todayWeather = dailyWeather(seedForWeather, clock.day);
      } catch {
        todayWeather = undefined;
      }
    }
  }
  const weatherView = projectWeatherView(state, seedForWeather, todayWeather);
  const climateRegime = state.climate?.regime;
  const climateView = {
    ...(climateRegime === undefined
      ? {}
      : {
          regime: {
            regimeId: climateRegime.regimeId,
            kind: climateRegime.kind,
            severity: climateRegime.severity,
            endsYearIndex: climateRegime.endsYearIndex,
            endsDay: climateRegime.endsDay,
          },
        }),
    enabledExtremePack: state.climate?.enabledExtremePack ?? [],
  };
  const infrastructureView = projectInfrastructureView(
    state,
    seedForWeather,
    todayWeather,
    weatherView,
  );
  const fields = projectFieldBlocks(state, seedForWeather, weatherView);
  const herds = projectHerdBlocks(
    state,
    todayWeather,
    weatherView,
    seedForWeather,
  );
  const apiary = projectApiaryBlocks(state, weatherView);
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
      task.status === 'accepted' &&
      task.reviewState === undefined &&
      TASK_KIND_SPECS[task.kind]?.critical === true,
  );
  const crewReadiness = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map((worker): CrewReadinessObservation => {
      const seam = state.workerSeams?.find(
        (entry) => entry.workerId === worker.id,
      );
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
                activeHaul.effectData.bushels * DEFAULT_BUSHEL_WEIGHT_LB,
              ),
              dest: activeHaul.effectData.dest,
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
          const code = /frost|axle/i.test(reason)
            ? 'AXLE_FROST_LIMIT'
            : /gvw|gross weight/i.test(reason)
              ? 'GVW_BREACH'
              : /payload|overload/i.test(reason)
                ? 'PAYLOAD_EXCEEDED'
                : /cdl|regulat/i.test(reason)
                  ? 'REGULATORY_BLOCK'
                  : 'WORK_ORDER_PAUSED';
          return {
            orderId: order.id,
            code,
            reasons: [reason],
            enablingTool: 'activate_work_order',
          };
        })
        .sort((left, right) => compareCodeUnits(left.orderId, right.orderId));
      return {
        workerId: worker.id,
        role: worker.role,
        skill: worker.skill,
        fatigue: worker.fatigue,
        managerId: managerById.get(worker.id) ?? ORG_OWNER_ID,
        morale: worker.morale ?? 75,
        performance: workerPerformanceReport(state, worker.id),
        certifications: [...(worker.certifications ?? [])],
        certAttempts: seam?.certAttempts ?? 0,
        nextAttemptDay: seam?.nextAttemptDay ?? null,
        spendLimitCents: seam?.spendLimitCents ?? null,
        specialty: seam?.specialty ?? null,
        stockChoresQualified,
        dutyCount: assignedDuties.length,
        overdueDutyIds,
        standingDuties: assignedDuties.slice(0, 8).map((duty) => ({
          id: duty.id,
          task: duty.task,
          intervalDays: duty.intervalDays,
        })),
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
        cdlExemptMiles: seam?.cdlExemptMiles ?? FARM_CDL_EXEMPT_MILES,
        activeLoad,
        queuedHauls,
        blockedHauls,
        ...(worker.injury === undefined ? {} : { injury: worker.injury }),
        qualifiedOperations: WORK_ORDER_OPERATIONS.filter((operation) =>
          operatorQualifiedForOperation(state, worker.id, operation),
        ),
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
  const herdCare = state.livestock
    .filter(
      (herd) =>
        careStatus(herd, clock).reasons.length > 0 ||
        (herd.healthPct ?? 100) < 70 ||
        (herd.feedReserveKg ?? 0) <= 0 ||
        (herd.waterReserveL ?? 0) <= 0 ||
        herd.disease !== undefined ||
        (herd.treatments?.length ?? 0) > 0,
    )
    .map((herd): HerdCareObservation => {
      const status = careStatus(herd, clock);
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
              },
            }),
        housingHeadroom:
          housing === undefined ? null : housing.capacityHead - assignedHead,
      };
    })
    .sort((left, right) => compareCodeUnits(left.herdId, right.herdId));
  const workOrders = state.workOrders
    .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
    .map(
      (order): WorkOrderObservation => ({
        id: order.id,
        operation: order.operation,
        fieldId: order.fieldId,
        status: order.status,
        progressPct: order.progressPct,
        pausedReason: order.pausedReason,
        priority: order.priority,
        dueDay: order.dueDay,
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
        ...workOrderGateView(state, order),
        ...(order.domain === undefined ? {} : { domain: order.domain }),
        ...(order.enterpriseId === undefined
          ? {}
          : { enterpriseId: order.enterpriseId }),
        ...zoneWorkOrderSlice(order),
      }),
    )
    .sort(byId);
  const activeEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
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
    activeEvents,
    todayWeather,
    foremanAllowlist: [...FOREMAN_TASK_ALLOWLIST],
    foremanBlockedOperations: [...FOREMAN_BLOCKED_OPERATIONS],
    taskKindMinSkill: Object.fromEntries(
      Object.entries(TASK_KIND_SPECS).map(([kind, spec]) => [
        kind,
        spec.minSkill,
      ]),
    ) as Record<string, number>,
  };
}
// @lat: [[entity-readiness-implementation#Cross-cutting provider and observation sweep]]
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
                  ? `${order.operation} order ${order.id} is paused because the operator is unavailable — call rest_worker, then delegate_work_order to reassign and resume_work_order to continue`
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
                    ? 'delegate_work_order'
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
            severity: 'medium',
            message: `${criticalUnreviewed.length} critical delegated task(s) unreviewed; call get_task_queue and verify_task before Night`,
            enablingTool: 'get_task_queue',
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
  const allAlerts: AlertObservation[] = [
    ...alerts,
    ...reviewBacklogAlert,
    ...foremanBlockedAlert,
    ...zoneAlerts,
    ...wildlifeAlerts(state),
    ...operationsLogAlerts(state),
    ...herdHealthAlerts(state),
    ...incidentAlerts(state),
    ...perennialBlockAlerts(state),
    ...perennialPaybackAlerts(state),
    ...securityAlerts(state),
    ...intercropAlerts(state),
    ...speciesChoreAlerts(state),
    ...imageryAlerts(state),
    ...advancedReproductionAlerts(state),
    ...landEnterpriseAlerts(state),
    ...lettersAlerts(state),
    ...sprayerHygieneAlerts(state),
    ...standingDutyAlerts(state),
    ...forageAlerts(state),
    ...consultationAlerts(state),
    ...manureAlerts(state),
    ...poultryAlerts(state),
    ...apiaryAlerts(state),
    ...predationAlerts(state),
    ...workWindowAlerts(state),
    ...greenhouseAlerts(state),
    ...waterOpsAlerts(state),
    ...shopAlerts(state),
    ...marketRhythmAlerts(state),
    ...harvestLogisticsAlerts(state),
    ...herdWorkAlerts(state),
    ...valueAddedAlerts(state),
    ...postharvestAlerts(state),
    ...weedManagementAlerts(state),
    ...pestObservationAlerts(state),
    ...soilAmendmentAlerts(state),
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
  ]
    .map((alert) => {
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
    })
    .sort(
      (left, right) =>
        alertPriority(left) - alertPriority(right) || byId(left, right),
    );
  const dec10CutoffDay = RMA_INSURANCE_DEADLINES.dec10CutoffDay;
  const named = namedDeadlines(state, clock.yearIndex, clock.day).filter(
    (deadline) =>
      deadline.daysUntil >= -7 &&
      deadline.daysUntil <= NAMED_DEADLINE_HORIZON_DAYS,
  );
  const deadlines = [
    ...[
      ...state.obligations.map((obligation) =>
        obligationDeadline(obligation, clock.yearIndex, clock.day),
      ),
      ...state.scheduled.map((item) =>
        scheduledDeadline(item, clock.yearIndex, clock.day),
      ),
    ].filter((deadline) => deadline.daysUntil <= NEAR_TERM_DEADLINE_DAYS),
    ...named,
    ...(named.some((deadline) => deadline.id === 'insurance:rma:dec10_cutoff')
      ? []
      : [
          {
            id: 'insurance:rma:dec10_cutoff',
            kind: 'insurance_claim_cutoff',
            dueYearIndex: clock.yearIndex,
            dueDay: dec10CutoffDay,
            daysUntil: daysUntilYearDay(
              clock.yearIndex,
              dec10CutoffDay,
              clock.yearIndex,
              clock.day,
            ),
            amountCents: null,
            enablingTool: 'report_crop_loss',
          },
        ]),
  ].sort(
    (left, right) => left.daysUntil - right.daysUntil || byId(left, right),
  );
  const allNotices = state.notices.map((notice): NoticeObservation => {
    const enablingTool = noticeEnablingTool(notice.code);
    return {
      id: notice.id,
      code: notice.code,
      message: notice.message,
      day: notice.day,
      yearIndex: notice.yearIndex ?? state.clock.yearIndex,
      phase: notice.phase,
      date: resolveDate(state.clock.yearIndex, notice.day, notice.phase),
      ...(enablingTool === undefined ? {} : { enablingTool }),
    };
  });
  const actionableNotices = allNotices.filter(
    (notice) => notice.enablingTool !== undefined,
  );
  const passiveNotices = allNotices.filter(
    (notice) => notice.enablingTool === undefined,
  );
  const keptActionable = actionableNotices.slice(-MAX_OBSERVED_NOTICES);
  const passiveRoom = MAX_OBSERVED_NOTICES - keptActionable.length;
  const notices = [
    ...keptActionable,
    ...(passiveRoom > 0 ? passiveNotices.slice(-passiveRoom) : []),
  ].sort(byId);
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
    if (cumulativePayables > state.finance.cashCents) {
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
    runwayDays: state.finance.cashCents < 0 ? 0 : runwayDays,
    critical: obligations.totalCents > state.finance.cashCents,
  };
  const cashFlowAlerts: AlertObservation[] = cashFlow.critical
    ? [
        {
          id: 'cash_flow:payable_wall',
          kind: 'finance' as const,
          severity: 'high' as const,
          message: `Projected cash shortfall: ${obligations.totalCents - state.finance.cashCents} cents of payables due within 14 days exceed cash on hand; call project_cash_flow to plan cover`,
          enablingTool: 'project_cash_flow',
        },
      ]
    : [];

  const crewHired =
    state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
  const capacityResources = capacityResourcesForState(state);
  const capacity = {
    active: workOrders.filter((order) => order.status === 'active').length,
    queued: workOrders.filter((order) => order.status === 'queued').length,
    paused: workOrders.filter((order) => order.status.startsWith('paused_'))
      .length,
    machineSlots: capacityResources.machines,
    crewSlots: capacityResources.crew,
    serviceableTrucks: state.machinery.machines.filter((machine) =>
      isTruckMachine(machine, clock.yearIndex, clock.day),
    ).length,
  };
  const visibleOpportunities = visibleValidatedProfitOpportunities(state);
  const salesView = buildSalesObservationSlices(state);
  const storageView = grainStorageView(state);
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
            daysRemaining: status.daysRemaining,
            harvestReady: status.harvestReady,
            healthPct: status.healthPct,
          };
        });
  const coop = state.extendedSystems?.coop;
  const reputation =
    state.reputation === undefined
      ? undefined
      : Object.entries(state.reputation.counterparties)
          .sort(([left], [right]) => compareCodeUnits(left, right))
          .map(([counterpartyId, record]) => ({
            counterpartyId,
            score: record.score,
            band: reputationBand(record.score),
          }));
  const marketRhythm = state.extendedSystems?.marketRhythm;
  const diversified = state.extendedSystems?.diversified;
  const contractorScore =
    state.reputation?.counterparties['contractor']?.score ?? 50;
  const contractorBookings = state.scheduled
    .filter((item) => item.kind === 'contractor_booking')
    .map((item) => {
      const service = item.productId ?? '';
      const weekIndex = Math.max(0, Math.floor(((item.dueDay ?? 1) - 1) / 7));
      const standStage =
        state.fields.find((field) => field.id === item.supplierId)?.cropStand
          ?.stage ?? null;
      const enablingTool =
        service === 'combine_harvest' && standStage !== 'mature'
          ? (noticeEnablingTool('CONTRACTOR_CROP_NOT_MATURE') ?? null)
          : service === 'plant' || service === 'drill'
            ? 'plant_field'
            : null;
      const recordedOnly =
        item.effectKind === 'recorded_only' ||
        (item.effectKind === undefined &&
          (service === 'baling' ||
            service === 'hauling' ||
            service === 'trucking'));
      const nextEnablingTool = recordedOnly ? 'haul_load' : enablingTool;
      const remainingCapacityPct = CONTRACTOR_SERVICE_IDS.includes(
        service as ContractorService,
      )
        ? contractorAdjustedRemainingPct(
            contractorWeekQuote(
              'farmbench',
              service as ContractorService,
              weekIndex,
            ),
            { bookedCrewDays: item.quantity ?? 0, contractorScore },
          )
        : 100;
      return {
        id: item.id,
        kind: item.kind,
        dueDay: item.dueDay,
        dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
        amountCents: item.amountCents,
        service: item.productId ?? null,
        fieldId: item.supplierId ?? null,
        weekIndex,
        crewDays: item.quantity ?? 0,
        ratePerAcre: item.ratePerAcreCents ?? null,
        status: 'locked',
        quotedRatePerAcre: CONTRACTOR_SERVICE_IDS.includes(
          service as ContractorService,
        )
          ? contractorWeekQuote(
              options.seed ?? 'farmbench',
              service as ContractorService,
              weekIndex,
            ).quotedRateCents
          : null,
        lockedCostCents: item.amountCents ?? 0,
        standStage,
        enablingTool,
        nextEnablingTool,
        remainingCapacityPct,
        recordedOnly,
        cancellationPenaltyCents: cancellationPenaltyFromCostCents(
          item.amountCents ?? 0,
        ),
        enablingApplied: state.workOrders.some(
          (order) =>
            order.status === 'complete' &&
            order.fieldId === item.supplierId &&
            (order.effectData?.kind === 'spray_field' ||
              order.effectData?.kind === 'plant_crop') &&
            order.effectData.bookingId === item.id,
        ),
      };
    });
  const sprayingSeed = options.seed ?? 'farmbench';
  const sprayingFirstWeek = Math.floor((clock.day - 1) / 7);
  const sprayingWeeks = Array.from({ length: 8 }, (_unused, offset) => {
    const weekIndex = sprayingFirstWeek + offset;
    const quote = contractorWeekQuote(sprayingSeed, 'spraying', weekIndex);
    const bookedCrewDays = contractorBookings
      .filter(
        (booking) =>
          booking.service === 'spraying' && booking.weekIndex === weekIndex,
      )
      .reduce((total, booking) => total + booking.crewDays, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays,
      contractorScore,
    });
    return {
      ...quote,
      remainingCapacityPct: adjusted,
      quotedRateCents:
        adjusted > 0
          ? contractorQuotedRateCents(quote.baseRateCents, adjusted)
          : 0,
    };
  });
  const harvestFirstWeek = Math.floor((clock.day - 1) / 7);
  const harvestWeeks = Array.from({ length: 8 }, (_unused, offset) => {
    const weekIndex = harvestFirstWeek + offset;
    const quote = contractorWeekQuote(
      sprayingSeed,
      'combine_harvest',
      weekIndex,
      clock.yearIndex,
    );
    const bookedCrewDays = contractorBookings
      .filter(
        (booking) =>
          booking.service === 'combine_harvest' &&
          booking.weekIndex === weekIndex,
      )
      .reduce((total, booking) => total + booking.crewDays, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays,
      contractorScore,
    });
    return {
      ...quote,
      remainingCapacityPct: adjusted,
      quotedRateCents:
        adjusted > 0
          ? contractorQuotedRateCents(quote.baseRateCents, adjusted)
          : 0,
    };
  });
  const harvestNext = nextWeekWithCapacity(
    harvestWeeks.map((week) => week.remainingCapacityPct),
    0,
  );
  const drillFirstWeek = Math.floor((clock.day - 1) / 7);
  const drillWeeks = Array.from({ length: 8 }, (_unused, offset) => {
    const weekIndex = drillFirstWeek + offset;
    const quote = contractorWeekQuote(
      sprayingSeed,
      'drill',
      weekIndex,
      clock.yearIndex,
    );
    const bookedCrewDays = contractorBookings
      .filter(
        (booking) =>
          booking.service === 'drill' && booking.weekIndex === weekIndex,
      )
      .reduce((total, booking) => total + booking.crewDays, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays,
      contractorScore,
    });
    return {
      ...quote,
      remainingCapacityPct: adjusted,
      quotedRateCents:
        adjusted > 0
          ? contractorQuotedRateCents(quote.baseRateCents, adjusted)
          : 0,
    };
  });
  const drillNext = nextWeekWithCapacityFor(drillWeeks, 0, 1, {
    contractorScore,
  });
  const plantFirstWeek = Math.floor((clock.day - 1) / 7);
  const plantWeeks = Array.from({ length: 8 }, (_unused, offset) => {
    const weekIndex = plantFirstWeek + offset;
    const quote = contractorWeekQuote(
      sprayingSeed,
      'plant',
      weekIndex,
      clock.yearIndex,
    );
    const bookedCrewDays = contractorBookings
      .filter(
        (booking) =>
          booking.service === 'plant' && booking.weekIndex === weekIndex,
      )
      .reduce((total, booking) => total + booking.crewDays, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays,
      contractorScore,
    });
    return {
      ...quote,
      remainingCapacityPct: adjusted,
      quotedRateCents:
        adjusted > 0
          ? contractorQuotedRateCents(quote.baseRateCents, adjusted)
          : 0,
    };
  });
  const plantNext = nextWeekWithCapacityFor(plantWeeks, 0, 1, {
    contractorScore,
  });
  const tillFirstWeek = Math.floor((clock.day - 1) / 7);
  const tillWeeks = Array.from({ length: 8 }, (_unused, offset) => {
    const weekIndex = tillFirstWeek + offset;
    const quote = contractorWeekQuote(
      sprayingSeed,
      'till',
      weekIndex,
      clock.yearIndex,
    );
    const bookedCrewDays = contractorBookings
      .filter(
        (booking) =>
          booking.service === 'till' && booking.weekIndex === weekIndex,
      )
      .reduce((total, booking) => total + booking.crewDays, 0);
    const adjusted = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays,
      contractorScore,
    });
    return {
      ...quote,
      bookedCrewDays: quote.bookedCrewDays + bookedCrewDays,
      remainingCapacityPct: adjusted,
      quotedRateCents:
        adjusted > 0
          ? contractorQuotedRateCents(quote.baseRateCents, adjusted)
          : 0,
      availableCrewDays: Math.floor((adjusted / 100) * quote.poolCrewDays),
    };
  });
  const tillNext = nextWeekWithCapacityFor(tillWeeks, 0, 1, {
    contractorScore,
  });
  const contractor = {
    bookings: contractorBookings,
    quotes: {
      spraying: {
        firstWeek: sprayingFirstWeek,
        weeks: sprayingWeeks,
        nextAction: 'spray_field',
      },
      combineHarvest: {
        firstWeek: harvestFirstWeek,
        weeks: harvestWeeks,
        nextWeekWithCapacity:
          harvestNext === null ? null : harvestFirstWeek + harvestNext,
        nextAction: 'hire_contractor',
      },
      drill: {
        firstWeek: drillFirstWeek,
        weeks: drillWeeks,
        nextAvailableWeek:
          drillNext === null ? null : drillFirstWeek + drillNext,
        nextAction: 'plant_field',
      },
      plant: {
        firstWeek: plantFirstWeek,
        weeks: plantWeeks,
        nextAvailableWeek:
          plantNext === null ? null : plantFirstWeek + plantNext,
        nextAction: 'plant_field',
      },
      till: {
        firstWeek: tillFirstWeek,
        weeks: tillWeeks,
        nextAvailableWeek: tillNext === null ? null : tillFirstWeek + tillNext,
        nextAction: 'hire_contractor',
      },
    },
    contractorScore,
    contractorBand: reputationBand(contractorScore),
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
  const tax = {
    incomeCents: taxForm.incomeCents,
    taxDueCents: taxForm.taxDueCents,
    prepaidCents: taxForm.prepaidCents,
    balanceDueCents: taxForm.balanceDueCents,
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
        };
  const postharvestSeam = state.extendedSystems?.postharvest;
  const postharvestView =
    postharvestSeam === undefined
      ? undefined
      : {
          lineCount: postharvestSeam.lines.length,
          processedKgToday: Object.values(
            postharvestSeam.processedKg?.[`${clock.yearIndex}:${clock.day}`] ??
              {},
          ).reduce((total, value) => total + (value || 0), 0),
          // Dated graded lots and per-line capacity are state-derived so an
          // agent can see a near-capacity line or a lot past its shelf life
          // before choosing the next processing or sale tool.
          lines: postharvestSeam.lines.map((line) => ({
            id: line.id,
            kind: line.kind,
            capacityKgPerDay:
              POSTHARVEST_LINES[line.kind]?.capacityKgPerDay ?? 0,
            remainingKg: Math.max(
              0,
              (POSTHARVEST_LINES[line.kind]?.capacityKgPerDay ?? 0) -
                (postharvestSeam.processedKg?.[
                  `${clock.yearIndex}:${clock.day}`
                ]?.[line.id] ?? 0),
            ),
          })),
          gradedLots: state.inventory
            .filter((lot) => (lot as GradedLotState).gradedAtDay !== undefined)
            .slice(0, SALES_SLICE_LIMIT)
            .map((lot) => {
              const graded = lot as GradedLotState;
              return {
                lotId: graded.id,
                grade: graded.grade ?? null,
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
                spoiled: graded.gradedSpoiled === true,
                enablingTool: 'sell_direct',
              };
            }),
        };
  const transplantSeam = state.extendedSystems?.transplants;
  const transplantView =
    transplantSeam === undefined
      ? undefined
      : {
          batchCount: transplantSeam.batches.length,
          readyBatches: transplantSeam.batches.filter(
            (batch) =>
              batch.readyYearIndex < clock.yearIndex ||
              (batch.readyYearIndex === clock.yearIndex &&
                batch.readyDay <= clock.day),
          ).length,
        };
  return {
    cashFlow,
    cashFlowAlerts,
    allAlerts,
    deadlines,
    notices,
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
    ponds,
    coop,
    reputation,
    marketRhythm,
    diversified,
    contractor,
    tax,
    protectedView,
    postharvestView,
    transplantView,
  };
}
