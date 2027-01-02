/**
 * Per-zone commit effects for plant/fertilize/spray/harvest/irrigate, called
 * alongside the coverage loop: each `ZONE_COMPLETE` applies exactly one zone's
 * agronomy idempotently via `committedZones`, and zoned orders skip the legacy
 * whole-field path so effects are never double-applied.
 */
import grainHandlingCatalogData from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { janDayOfYearFromRunDay } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { protectedYieldFactor } from './protected-cultivation.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import { calibrationOverdue } from './calibration.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import {
  clampVarietyGddTarget,
  daysBeforeMaturityForStand,
  estimateHarvestMoisture,
  excessNitrogenHarvestOverlay,
  FALLBACK_SAFE_MOISTURE_PCT,
  flowerPreCutRainDamagePct,
  fungicideSprayedAtHead,
  HARVEST_BASE_LOSS_PCT,
  harvestDelayDays,
  harvestTestWeightLbPerBu,
  hasOpenContractForCrop,
  perCutGddTargetForCrop,
  plateMeterEstablishmentFactor,
  potatoBlightProtectantWindow,
  PRECISION_METER_ESTABLISHMENT_FACTOR,
  residueKgHaForHarvest,
  resolvePlanterStandEffects,
  resolvedSeedGerminationPct,
  STRAW_HARVEST_RECOVERY_FRACTION,
  STUBBLE_RESIDUE_FRACTION,
  seedLotEstablishmentFactor,
  settledSeedLotEstablishmentFactor,
} from './crop-completion.ts';
import {
  alfalfaPreCutRainDamagePct,
  completedHarvestSprays,
  fungicideHeadSprayRetention,
  harvestBeeHazardFactor,
  harvestPollinationValueFactor,
  harvestShatterFactor,
  maltingBarleyHarvestSettlement,
  sclerotiniaHarvestSettlement,
} from './crop-completion-harvest.ts';
import {
  markPrescriptionsApplied,
  plantingSeedbedFactor,
} from './crop-interventions.ts';
import {
  barleyProteinPctFromNitrogen,
  chopStrawNutrientReturnKgHa,
  settleCropNutrientsAtHarvest,
} from './crop-nutrients.ts';
import {
  nitrogenRetentionEfficacyForOrder,
  STRAW_BEDDING_CENTS_PER_KG,
  sprayDecisionWeather,
  ZERO_NUTRIENT_UPTAKE,
} from './crop-operations.ts';
import { withPostingFieldId } from './crop-plan.ts';
import {
  alfalfaEstablishmentFactor,
  canolaShatterPct,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  grainMoistureBandsForCrop,
  grainTestWeightBand,
  harvestQualityOverlay,
  oilseedLbPerBushel,
  potatoBlightTimingAdjustment,
  soilWaterFraction,
  solanaceousSuccessorPressure,
} from './crop-quality.ts';
import {
  abandonZone,
  harvestZone,
  isZoneHarvestReady,
  isZonePhiBlocked,
  plantZone,
  replantZone,
  terminateZoneCover,
  withZoneFlowerCutSkip,
  type ZoneWithCrop,
  zoneHarvestYieldPerAcre,
  zoneStandPlanterParity,
} from './crop-zones.ts';
import {
  type WetHoldingClockFields,
  wetHoldingClockAtHarvest,
} from './drying.ts';
import { isNitrogenFertilizerProductId } from './fertilizer.ts';
import {
  mergePriorCropHistoriesToField,
  withFieldZoneHistories,
  type ZoneHistoryContribution,
} from './field-history.ts';
import { flowerBunchesToPounds, isFlowerCropId } from './flower-contract.ts';
import { worstGrade } from './grade-discounts.ts';
import { type PenSpreadPlan, penManureZoneSpread } from './grazing.ts';
import {
  applyHarvestDowntime,
  boundMachineIdFor,
  type CombineSettingsInput,
  clampHarvestLossPct,
  combineLossFromSettings,
  effectHeaderMismatch,
  harvestGerminationPctForBarley,
  harvestImplementMachineFor,
  isCombineHarvestCrop,
  rockIngestionOutcome,
  SPROUT_NO3_GRADE_PCT,
  SPROUT_SAMPLE_GRADE_PCT,
  sproutDamagePctForHarvest,
} from './harvest.ts';
import {
  consumeCustomCrewCoverage,
  customCrewCovers,
  harvestStarvationLossPct,
  STRAW_GRAZE_REMOVAL_FRACTION,
} from './harvest-logistics.ts';
import { moistureCoupledHarvestLossPct } from './harvest-moisture.ts';
import { upsertHarvestSummary } from './harvest-summary.ts';
import {
  flowerCoolerCapacityGate,
  flowerHoldingTier,
} from './infrastructure-assets.ts';
import {
  flowerCutHoursForAcres,
  flowerCutHoursValueFactor,
  postFlowerCutLabour,
} from './labor.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  COMBINE_ROTOR_LOSS_BASE_PCT,
  dayOrdinal,
  withRecomputedResale,
} from './machinery.ts';
import type { SplitNStage } from './nutrient-timing.ts';
import {
  PEST_PROFILES,
  persistedProfileIdForGuild,
  pestSettledValueFactor,
  profileForCropState,
} from './pests.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  coverageColumnSlices,
  coverageGeometryForOrder,
  coverageGridForOrder,
} from './scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  applyNutrients,
  isStoneSensitiveCrop,
  limeStaleStatus,
  type NutrientApplication,
  plantAvailableWaterFraction,
  stoneBruiseDockagePct,
  stoneDamageProbability,
  stoneDockageSensitivityForCrop,
  updatePhosphorusStratification,
} from './soil.ts';
import {
  soilGradingQualityFactor,
  stoneBruiseRiskPct,
} from './soil-grading.ts';
import { latestAvailableSoilTest } from './soil-test.ts';
import {
  type GridWorld,
  gridHarvestQualityFactorFor,
  queueZoneCommitDelta,
} from './spatial/grid-tick.ts';
import {
  applyFertilizerToZones,
  applyLimeToZones,
  applyManureToZones,
  applySprayToZones,
  bufferMaskBlocked,
  spreadPestZoneToZone,
  type ZoneApplicationLogEntry,
  type ZonePlot,
} from './spatial-nutrients-spray-health.ts';
import type {
  InventoryLotState,
  InventoryStorageQualityState,
} from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractSettlementMode,
  ipBackedContractFactor,
} from './timing-curves.ts';
import {
  dailyWeather,
  driftSetbackDistanceM,
  fieldWeatherProfileForField,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';
import {
  birdDamagePctForExposure,
  wildlifeDamageRemainingForSpecies,
} from './wildlife.ts';
import {
  diseaseSeverityYieldFactor,
  lodgingPercentFromWeather,
} from './yield.ts';

/** Shared zone de ops constant used across crop zone commit calculations. */
export const ZONE_DE_OPS: ReadonlySet<string> = new Set([
  'plant',
  'fertilize',
  'spray',
  'harvest',
  'terminate_cover',
]);

/** True when D/E owns the per-zone effect for this operation. */
export function isZoneDEOp(operation: string): boolean {
  return ZONE_DE_OPS.has(operation);
}

type CatalogLike = Pick<CropCatalog, 'crops'>;

/** Deterministic 0..1 draw from a string (no RNG stream — isolation-safe). */
export function deterministicDraw01(key: string): number {
  let hash = 5381;
  for (let charIndex = 0; charIndex < key.length; charIndex += 1) {
    hash = ((hash << 5) + hash + key.charCodeAt(charIndex)) | 0;
  }
  return (Math.abs(hash) % 1000) / 1000;
}

function zoneReferencePrice(
  effectData: Record<string, unknown> | undefined,
  cropId: string,
  zone: ZoneWithCrop,
  crops?: CatalogLike,
): number {
  const fromOrder = effectData?.['referencePriceCentsPerUnit'];
  const candidates = [
    typeof fromOrder === 'number' ? fromOrder : undefined,
    zone.cropStand?.valuation?.referencePriceCentsPerUnit,
    crops?.crops.find((crop) => crop.id === cropId)?.base_price?.amount_cents,
  ];
  const price = candidates.find(
    (candidate): candidate is number =>
      candidate !== undefined && Number.isFinite(candidate) && candidate > 0,
  );
  return price ?? 0;
}

/**
 * Share of a zone the order's coverage mask actually worked (0..1). The mask
 * is the persisted truth (`coverage.doneRuns`) laid out on the order's coverage
 * grid with per-zone column slices; a polygon-clipped or partially worked pass
 * therefore settles at its real covered share instead of the completed-zone 1.
 * Falls back to `zoneProgress/100` when no mask was rasterized (legacy bands /
 * unsupported resolution).
 */
export function zoneWorkedFraction(
  order: WorkOrderState,
  zoneId: string,
  field?: FarmState['fields'][number],
): number | undefined {
  const coverage = order.coverage;
  const zones = order.zones;
  if (
    coverage !== undefined &&
    zones !== undefined &&
    zones.length > 0 &&
    coverage.doneRuns.length > 0
  ) {
    const geometry =
      field === undefined
        ? undefined
        : coverageGeometryForOrder(field, order.acres);
    const grid =
      geometry === undefined
        ? coverageGridForOrder(order)
        : coverageGridForOrder(order, geometry);
    const index = zones.findIndex((zone) => zone.id === zoneId);
    if (grid !== null && index >= 0) {
      const slices = coverageColumnSlices(grid, zones, order.acres);
      const slice = slices[index];
      if (slice !== undefined && slice.c1 > slice.c0) {
        let workedCells = 0;
        for (const run of coverage.doneRuns) {
          const rowOverlap = Math.min(run.r1, grid.rows) - Math.max(run.r0, 0);
          const colOverlap =
            Math.min(run.c1, slice.c1) - Math.max(run.c0, slice.c0);
          if (rowOverlap > 0 && colOverlap > 0) {
            workedCells += rowOverlap * colOverlap;
          }
        }
        const totalCells = grid.rows * (slice.c1 - slice.c0);
        if (totalCells > 0) {
          const fraction = Math.max(0, Math.min(1, workedCells / totalCells));
          // Grid rounding leaves a full pass a few cells short; snap those
          // to the complete-zone contract so 1-zone equals legacy exactly.
          return fraction >= 0.99 ? 1 : fraction;
        }
      }
    }
  }
  const progress = order.zoneProgress?.[zoneId];
  if (!Number.isFinite(progress) || (progress as number) < 0) return undefined;
  return Math.max(0, Math.min(1, (progress as number) / 100));
}

/** Applies a pen-manure spread plan to live zone soil through the E kernel. */
export function applyPenManureZoneSpread(
  state: FarmState,
  zoneId: string,
  input: Parameters<typeof penManureZoneSpread>[0],
  scope?: GridWorld | string,
  workedFraction?: number,
): { readonly state: FarmState; readonly plan: PenSpreadPlan } {
  const field = state.fields.find(
    (candidate) => candidate.id === input.fieldId,
  );
  const zones = field === undefined ? null : zonesOf(field);
  if (field === undefined || zones === null) {
    return { state, plan: penManureZoneSpread(input) };
  }
  const plan = penManureZoneSpread({
    ...input,
    targetZoneIds: input.targetZoneIds.includes(zoneId)
      ? input.targetZoneIds
      : [...input.targetZoneIds, zoneId],
  });
  const applied = applyManureToZones(
    toZonePlots(field, zones),
    plan.spreadInput,
  );
  return {
    state: writeZonePlots(
      state,
      field.id,
      zones,
      applied.zones,
      applied.log,
      scope,
      plan.spreadInput.workedFraction ?? workedFraction,
    ),
    plan,
  };
}

function zonesOf(field: FarmState['fields'][number]): ZoneWithCrop[] | null {
  const zones = field.zones as readonly ZoneWithCrop[] | undefined;
  if (zones === undefined || zones.length === 0) return null;
  return [...zones];
}

/**
 * One authority for growing-crop blockers on a field: the whole-field stand
 * plus every management-zone stand. Land-sale guards must use this helper so a
 * zoned stand cannot be destroyed with the field it occupies. A zone whose
 * status is failed/fallow/terminated is not a growing stand.
 */
export function standingCropOnField(field: FarmState['fields'][number]): {
  readonly wholeField: boolean;
  readonly zoneIds: readonly string[];
  readonly cropIds: readonly string[];
} {
  const zoneIds: string[] = [];
  const cropIds: string[] = [];
  for (const zone of zonesOf(field) ?? []) {
    if (
      zone.cropStand === undefined ||
      zone.standStatus === 'failed' ||
      zone.standStatus === 'fallow' ||
      zone.standStatus === 'terminated'
    ) {
      continue;
    }
    zoneIds.push(zone.id);
    if (zone.cropStand.cropId.length > 0) cropIds.push(zone.cropStand.cropId);
  }
  const wholeField = field.cropStand !== undefined;
  if (wholeField && field.cropStand?.cropId.length) {
    cropIds.push(field.cropStand.cropId);
  }
  return {
    wholeField,
    zoneIds,
    cropIds: [...new Set(cropIds)],
  };
}

function writeZones(
  state: FarmState,
  fieldId: string,
  zones: readonly ZoneWithCrop[],
): FarmState {
  // ZoneWithCrop is ZoneState, so no conversion is needed; the alias stays
  // explicit at the boundary to keep the frozen-contract import visible.
  const hasPriorHistory = zones.some(
    (zone) => (zone.priorCropHistory?.length ?? 0) > 0,
  );
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId
        ? {
            ...field,
            zones,
            ...(hasPriorHistory
              ? {
                  fieldHistory: mergePriorCropHistoriesToField(
                    zones,
                    field.fieldHistory,
                  ),
                }
              : {}),
          }
        : field,
    ),
  };
}

function mirrorHarvestZoneHistories(
  state: FarmState,
  fieldId: string,
  contributions: readonly ZoneHistoryContribution[],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId
        ? withFieldZoneHistories(field, contributions)
        : field,
    ),
  };
}

/** Shipped grain-handling profile for a crop (corn_early shares corn's row). */
function handlingProfileForCrop(
  cropId: string,
): GrainHandlingCatalog['profiles'][number] | undefined {
  const catalog = grainHandlingCatalogData as unknown as GrainHandlingCatalog;
  return catalog.profiles.find(
    (profile) =>
      profile.crop_id === cropId ||
      (cropId === 'corn_early' && profile.crop_id === 'corn'),
  );
}

/**
 * Lot fields a zoned harvest settles from one stand and its acres.
 * Purpose: makes the zoned settlement surface explicit and testable without a
 * second copy of the whole-field harvest function. Owner: zone harvest commit.
 * Sync: mirrors the fields `applyHarvestCompletion` stamps on a grain lot.
 */
export interface ZonedHarvestSettlement {
  readonly moisturePct: number | null;
  readonly testWeightLbPerBu: number | null;
  readonly daysDelayed: number;
  readonly combineLossPct: number;
  readonly crackedGrainPct: number;
  readonly dockageCentsPerUnit: number;
  readonly fieldLossPct: number;
  readonly valueFactor: number;
  /** Harvest-time pollination factor (hive service and bloom weather). */
  readonly pollinationFactor?: number;
  /** State-derived multiplier persisted on root lots for settlement. */
  readonly settledValueFactor?: number;
  /** Malting protein/germination and DON refusal stamped on the zoned lot. */
  readonly proteinPct: number | undefined;
  readonly germinationPct: number | undefined;
  readonly fusariumRejected: boolean;
  /** Forage maturity feed factor at a perennial forage cut. */
  readonly forageFeedFactor: number;
  readonly diseasePressure: number;
  readonly sprayedAtHead: boolean;
  readonly sprayedProtectant: boolean;
  readonly beeHazardLoss: boolean;
  readonly gradeCeiling: string | null;
  readonly gradeCeilingPct: number;
  readonly minTestWeightLbPerBu: number;
  readonly topGradeFloorLbPerBu: number;
  readonly sproutDamagePct: number;
  readonly donRiskPct: number | undefined;
  readonly storageQuality: InventoryStorageQualityState | undefined;
  readonly wetHolding: WetHoldingClockFields | undefined;
  readonly harvestedYieldPerAcre: number;
  /** Settled combine-starvation loss share (percent) from the cart assignment. */
  readonly starvationLossPct: number;
  /** Calibrated shatter multiplier folded into the field-loss share. */
  readonly shatterFactor: number;
  /** Acknowledged wrong-header pass: priced like the whole-field path. */
  readonly headerMismatch: boolean;
  readonly harvestResidueKgHa: number;
  readonly strawKg: number;
  readonly nutrientSettlement: ReturnType<typeof settleCropNutrientsAtHarvest>;
  readonly legumeCreditKgHa: number;
  /** Stone-bruise dockage fraction applied to the zoned lot quantity. */
  readonly stoneDockage: number;
  /** Handling/stone bruise sample (percent) stamped on the zoned lot. */
  readonly bruisePct: number;
  /** Whether the bound harvester carries an engaged rock trap. */
  readonly rockTrapEngaged: boolean;
  /** Rock-trap outcome priced on this zone's harvest. */
  readonly rockOutcome: ReturnType<typeof rockIngestionOutcome>;
}

// @lat: [[spatial-realism#Spatial realism#Field zones]]
/**
 * Settles one harvested zone's lot fields from persisted stand truth, pricing the
 * same moisture, grade, sprout, DON, combine, contract, storage, straw and
 * nutrient-export facts as whole-field settlement through the same shared helpers.
 */
export function settleZonedHarvest(input: {
  readonly state: FarmState;
  readonly order: WorkOrderState;
  readonly field: FarmState['fields'][number];
  readonly zone: ZoneWithCrop;
  readonly stand: NonNullable<ZoneWithCrop['cropStand']>;
  readonly crop: CropCatalog['crops'][number] | undefined;
  readonly acres: number;
  readonly referencePriceCentsPerUnit: number;
  readonly clock: SimClock;
  readonly seed?: string;
  /** Grid season quality residual; recomputed from state when omitted. */
  readonly gridQualityFactor?: number;
}): ZonedHarvestSettlement {
  const { state, order, field, zone, crop, acres, clock } = input;
  const cropId = input.stand.cropId;
  // Canonical grid truth enters the zoned settlement exactly as it enters the
  // whole-field path: the zone's season-mean q_day residual scales the stand's
  // cumulative quality and biological yield before any lot field is priced.
  const gridFactor =
    input.gridQualityFactor ??
    gridHarvestQualityFactorFor(state, field.id, zone.id);
  const stand =
    gridFactor === 1
      ? input.stand
      : {
          ...input.stand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, input.stand.cumulativeQuality * gridFactor),
          ),
          ...(input.stand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  input.stand.biologicalYieldPerAcre * gridFactor,
              }),
        };
  const zoneSoil = field.zoneSoils?.[zone.id] ?? field.soil;
  const profile = handlingProfileForCrop(cropId);
  const daysDelayed = harvestDelayDays(stand, clock);
  const microclimate = (
    field as FarmState['fields'][number] & {
      readonly microclimate?: { readonly drydownRatePctPerDay?: number };
    }
  ).microclimate;
  const weatherProfile = fieldWeatherProfileForField(field);
  const drydownRateOverride =
    microclimate?.drydownRatePctPerDay !== undefined
      ? microclimate.drydownRatePctPerDay
      : (weatherProfile.drydownRatePctPerDay ?? 0) > 0
        ? weatherProfile.drydownRatePctPerDay
        : undefined;
  const rawMoisturePct = estimateHarvestMoisture(
    stand,
    profile,
    clock,
    input.seed,
    drydownRateOverride,
    state.climate,
    field,
  );
  const overN = excessNitrogenHarvestOverlay({
    cropId,
    soilNitrogenKgHa: zoneSoil.nitrogenKgHa,
    soilUptakeNitrogenKgHa: stand.soilNutrientUptakeKgHa?.nitrogenKgHa,
  });
  const moisturePct =
    rawMoisturePct === null
      ? null
      : Math.round(
          Math.min(100, rawMoisturePct + overN.moistureUpliftPct) * 100,
        ) / 100;
  const harvestMachineId = boundMachineIdFor(order);
  const harvestMachine =
    harvestImplementMachineFor(order, state.machinery.machines) ??
    state.machinery.machines.find(
      (machine) => machine.machineId === harvestMachineId,
    );
  const effectData = order.effectData as unknown as
    | (CombineSettingsInput & { readonly contractorCombine?: boolean })
    | undefined;
  const contractorCombine = effectData?.contractorCombine === true;
  const stoneLoadForZone = isStoneSensitiveCrop(cropId)
    ? field.stoneLoad
    : undefined;
  const stoneDockage =
    stoneLoadForZone === undefined
      ? 0
      : stoneBruiseDockagePct(stoneLoadForZone) *
        stoneDockageSensitivityForCrop(cropId);
  const bruisePct = clampHarvestLossPct(
    cropId === 'potato' || cropId === 'pumpkin'
      ? 2 +
          stoneBruiseRiskPct(stoneLoadForZone, cropId) +
          (cropId === 'potato' &&
          harvestMachine?.equipmentId !== undefined &&
          !harvestMachine.equipmentId.includes('potato')
            ? 8
            : 0) +
          (daysDelayed > 7 ? 2 : 0)
      : 0,
  );
  const isCombine =
    (contractorCombine && isCombineHarvestCrop(cropId)) ||
    (harvestMachine !== undefined &&
      (harvestMachine.equipmentId?.includes('combine') === true ||
        harvestMachine.combineSettings !== undefined ||
        harvestMachine.calibrationDays?.['combine'] !== undefined));
  const rockTrapEngaged =
    harvestMachineId === 'CONTRACTOR' ||
    ((effectData as { readonly rockTrapEngaged?: boolean } | undefined)
      ?.rockTrapEngaged ??
      harvestMachine?.rockTrap?.engaged ??
      false);
  // Rotor ingestion is combine physics: root lifters keep only the seeded
  // stones.damage roll, so a potato/sugar-beet lift is not billed the combine
  // rock-ingestion repair and downtime.
  const rockOutcome = rockIngestionOutcome({
    trapEngaged: rockTrapEngaged,
    rockPresent:
      (isCombineHarvestCrop(cropId) || isCombine) && (field.stoneLoad ?? 0) > 0,
  });
  const baseRotorLossPct =
    isCombine &&
    calibrationOverdue(
      'combine',
      harvestMachine?.calibrationDays?.['combine'],
      dayOrdinal(clock.yearIndex, clock.day),
    )
      ? COMBINE_ROTOR_LOSS_BASE_PCT
      : 0;
  const cutWeather = dailyWeather(input.seed ?? 'farmbench', clock.day);
  const weatherLodgingPct = lodgingPercentFromWeather({
    windMs: cutWeather.windMs,
    precipMm: cutWeather.precipMm,
    cropId,
    stage: 'mature',
    ...(zoneSoil.nitrogenKgHa === undefined
      ? {}
      : { nitrogenKgHa: zoneSoil.nitrogenKgHa }),
  });
  const lodgingPct = stand.lodgingPct ?? weatherLodgingPct;
  const oilseedLbPerBu = oilseedLbPerBushel(cropId);
  const combineLoss = isCombine
    ? combineLossFromSettings(
        {
          ...(harvestMachine?.combineSettings ?? {}),
          ...(effectData ?? {}),
          lodgingPct,
        },
        oilseedLbPerBu === undefined
          ? input.referencePriceCentsPerUnit
          : Math.round(input.referencePriceCentsPerUnit * oilseedLbPerBu),
      )
    : { rotorLossPct: 0, crackedGrainPct: 0, dockageCentsPerBu: 0 };
  const combineLossPct = Math.min(
    25,
    combineLoss.rotorLossPct + baseRotorLossPct,
  );
  const dockageCentsPerUnit =
    oilseedLbPerBu === undefined
      ? combineLoss.dockageCentsPerBu
      : Math.round(combineLoss.dockageCentsPerBu / oilseedLbPerBu);
  // Pumpkin frost fruit-injury: count sub -1 C nights in the fortnight before
  // the cut from the seeded weather path, exactly as the whole-field harvest
  // does, so a frosted zone is graded on the same evidence.
  const frostNightsBelowMinusOne =
    cropId === 'pumpkin'
      ? Array.from({ length: 14 }, (_, index) => {
          const day = ((((clock.day - index - 1) % 365) + 365) % 365) + 1;
          return dailyWeather(input.seed ?? 'farmbench', day).tMinC;
        }).filter((tMinC) => tMinC < -1).length
      : 0;
  const zonedBlightPressure =
    cropId === 'potato'
      ? Math.max(
          0,
          Math.min(
            1,
            Math.max(
              stand.infectionPressure ??
                stand.blightPressure ??
                field.cropQuality?.peakBlightPressure ??
                field.cropQuality?.blightPressure ??
                Math.max(0, 1 - stand.cumulativeQuality),
              solanaceousSuccessorPressure(field.fieldHistory) * 0.5,
            ),
          ),
        )
      : undefined;
  const overlayField =
    zonedBlightPressure === undefined
      ? field
      : {
          ...field,
          cropQuality: {
            ...(field.cropQuality ?? {}),
            cropId: 'potato',
            blightPressure: zonedBlightPressure,
          },
        };
  const quality = harvestQualityOverlay({
    cropId,
    stand,
    field: overlayField,
    daysDelayed,
    yearIndex: clock.yearIndex,
    day: clock.day,
    harvestMoisturePct: moisturePct,
    rainDamagePct:
      cropId === 'alfalfa'
        ? alfalfaPreCutRainDamagePct(input.seed, clock.day)
        : 0,
    daysBeforeMaturity:
      cropId === 'potato' || cropId === 'corn' || cropId === 'corn_early'
        ? daysBeforeMaturityForStand(stand)
        : 0,
    ...(cropId === 'potato'
      ? {
          ...(harvestMachine?.equipmentId === undefined
            ? {}
            : { diggerTypeId: harvestMachine.equipmentId }),
          stoneStatePct: stoneBruiseRiskPct(stoneLoadForZone, cropId),
        }
      : {}),
    ...(cropId === 'pumpkin' && frostNightsBelowMinusOne > 0
      ? { frostNightsBelowMinusOne }
      : {}),
  });
  // Exposure-driven quantity and grade losses the whole-field harvest prices:
  // sunflower bird damage past maturity (netting reduces it) and canola pod
  // shatter with delay and wet nights. Both are state-derived and bounded.
  const nettingRemaining =
    cropId === 'sunflower'
      ? 1 - wildlifeDamageRemainingForSpecies(field, 'crow', clock)
      : 0;
  const birdDamagePct =
    cropId === 'sunflower'
      ? Math.max(
          0,
          Math.min(
            100,
            Math.max(
              stand.birdDamagePct ?? 0,
              birdDamagePctForExposure({
                cropId,
                daysPastMaturity: daysDelayed,
                nettingRemaining,
              }),
            ),
          ),
        )
      : 0;
  const canolaShatter = canolaShatterPct({
    cropId,
    daysDelayed,
    wetNights: Math.round((stand.leafWetnessHours ?? 0) / 12),
  });
  const exposureQuantityFactor =
    (1 - birdDamagePct / 100) * (1 - canolaShatter / 100);
  const birdGrade =
    cropId === 'sunflower' && birdDamagePct >= 20 ? 'US No. 2' : null;
  const shatterGrade =
    cropId === 'canola' && canolaShatter >= 20 ? 'US No. 2' : null;
  let diseasePressure = 0;
  let diseaseValueFactor = 1;
  let diseaseGrade: string | null = null;
  let donRiskPct: number | undefined;
  let sprayedAtHead = false;
  let sprayedProtectant = false;
  let fusariumRejected = false;
  const harvestSprays = completedHarvestSprays(state, field.id, stand, clock, {
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    field,
  });
  if (cropId === 'winter_wheat' || cropId === 'barley') {
    const headingOrdinal =
      stand.predictedFloweringDay === undefined
        ? undefined
        : stand.plantingYear * 365 + stand.predictedFloweringDay;
    sprayedAtHead = fungicideSprayedAtHead({
      sprays: harvestSprays,
      ...(headingOrdinal === undefined ? {} : { headingOrdinal }),
    });
    const headSprayRetention = fungicideHeadSprayRetention({
      sprays: harvestSprays,
      ...(headingOrdinal === undefined ? {} : { headingOrdinal }),
    });
    const wetnessShare =
      stand.leafWetnessHours === undefined
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              stand.leafWetnessHours /
                (PEST_PROFILES['fusarium_head_blight']
                  ?.leafWetnessThresholdHours ?? 15),
            ),
          );
    diseasePressure = Math.max(
      0,
      Math.min(1, (stand.infectionPressure ?? 0) * wetnessShare),
    );
    const timing = fusariumTimingAdjustment({
      cropId,
      sprayedAtHead,
      diseasePressure,
      ...(sprayedAtHead ? { headSprayRetention } : {}),
    });
    diseaseValueFactor = timing.valueFactor;
    diseaseGrade = timing.grade;
    donRiskPct =
      diseasePressure > 0 ? Math.round(diseasePressure * 100) : undefined;
    if (cropId === 'barley') fusariumRejected = timing.grade === 'sample';
  } else if (cropId === 'potato') {
    const settledDiseaseId = persistedProfileIdForGuild(
      field.cropQuality?.settledPestProfileId,
      'disease',
      cropId,
    );
    const settledDisease =
      settledDiseaseId === undefined
        ? undefined
        : PEST_PROFILES[settledDiseaseId];
    if (
      settledDisease?.provisional === true &&
      (stand.infectionPressure ?? 0) > 0
    ) {
      diseasePressure = Math.max(0, Math.min(1, stand.infectionPressure ?? 0));
      diseaseValueFactor = diseaseSeverityYieldFactor(
        diseasePressure,
        settledDisease.maxYieldLossPct,
      );
      diseaseGrade = diseaseValueFactor < 0.92 ? 'US No. 2' : null;
    } else {
      const blightPressure =
        zonedBlightPressure ??
        field.cropQuality?.peakBlightPressure ??
        field.cropQuality?.blightPressure ??
        0;
      const blightTiming = potatoBlightProtectantWindow({
        sprays: harvestSprays,
        ...(stand.predictedFloweringDay === undefined
          ? {}
          : {
              floweringOrdinal:
                stand.plantingYear * 365 + stand.predictedFloweringDay,
            }),
        blightPressure,
      });
      sprayedProtectant = blightTiming.sprayedProtectant;
      diseasePressure = blightPressure;
      const timing = potatoBlightTimingAdjustment({
        sprayedProtectant,
        blightPressure,
        sprayDayOrdinal: blightTiming.sprayDayOrdinal,
        pressureWindowStartDay: blightTiming.pressureWindowStartDay,
        pressureWindowEndDay: blightTiming.pressureWindowEndDay,
      });
      diseaseValueFactor = timing.valueFactor;
      if (timing.grade === 'sample' || timing.grade === 'US No. 2') {
        diseaseGrade = timing.grade;
      }
    }
  } else if (
    cropId === 'dry_bean' ||
    cropId === 'sunflower' ||
    cropId === 'canola'
  ) {
    // Sclerotinia settles on the zoned path exactly as on the whole field:
    // same profile band, same protectant window, same grade ceiling.
    const sclerotinia = sclerotiniaHarvestSettlement({
      cropId,
      stand,
      sprays: harvestSprays,
    });
    sprayedProtectant = sclerotinia.sprayedProtectant;
    diseasePressure = sclerotinia.diseasePressure;
    diseaseValueFactor = sclerotinia.diseaseFactor;
    diseaseGrade = sclerotinia.diseaseGrade;
  } else if (
    (cropId === 'corn' || cropId === 'corn_early' || cropId === 'soybean') &&
    (stand.infectionPressure ?? 0) > 0
  ) {
    // Humidity-driven leaf disease reaches a zoned corn/soybean lot exactly as
    // it reaches the whole-field lot: same pressure, profile and grade ceiling.
    diseasePressure = Math.max(0, Math.min(1, stand.infectionPressure ?? 0));
    const persistedDiseaseProfileId = persistedProfileIdForGuild(
      field.cropQuality?.settledPestProfileId,
      'disease',
      cropId,
    );
    const candidate = profileForCropState(
      cropId,
      { weeds: 0, insects: 0, disease: diseasePressure },
      persistedDiseaseProfileId === undefined
        ? {}
        : { persistedProfileId: persistedDiseaseProfileId },
    );
    const diseaseProfile =
      candidate?.kind === 'disease' ? candidate : undefined;
    diseaseValueFactor = diseaseSeverityYieldFactor(
      diseasePressure,
      diseaseProfile?.maxYieldLossPct,
    );
    diseaseGrade = diseaseValueFactor < 0.92 ? 'US No. 2' : null;
  }
  // A bloom insecticide with colonies foraging destroys pollination on both
  // paths; fold it into the same disease factor the whole-field path uses.
  const beeHazard = harvestBeeHazardFactor({
    state,
    sprays: harvestSprays,
    clock,
    fieldId: field.id,
  });
  const beeHazardLoss = beeHazard.beeHazardLoss;
  diseaseValueFactor *= beeHazard.factor;
  const persistedSettlementProfileId =
    diseasePressure > 0
      ? persistedProfileIdForGuild(
          field.cropQuality?.settledPestProfileId,
          'disease',
          cropId,
        )
      : field.cropQuality?.settledPestProfileId;
  const settlementProfile =
    diseasePressure > 0
      ? profileForCropState(
          cropId,
          { weeds: 0, insects: 0, disease: diseasePressure },
          persistedSettlementProfileId === undefined
            ? {}
            : { persistedProfileId: persistedSettlementProfileId },
        )
      : profileForCropState(
          cropId,
          { weeds: 0, insects: 0, disease: diseasePressure },
          {
            ...(stand.stage === undefined ? {} : { stage: stand.stage }),
            ...(persistedSettlementProfileId === undefined
              ? {}
              : { persistedProfileId: persistedSettlementProfileId }),
          },
        );
  // Same pressure authority as the whole-field harvest: disease profiles read
  // the infection pressure, insect and weed profiles read the guild pressure
  // stamped at Night so a zoned rootworm lot prices its own pressure.
  const settledPestPressure =
    settlementProfile === undefined
      ? 0
      : settlementProfile.kind === 'disease'
        ? diseasePressure
        : Math.max(
            0,
            Math.min(1, field.cropQuality?.settledPestPressure ?? 0),
          );
  const pestValueFactor =
    settlementProfile === undefined ||
    settlementProfile.kind === 'disease' ||
    settledPestPressure <= 0
      ? 1
      : pestSettledValueFactor({
          profile: settlementProfile,
          pressure: settledPestPressure,
        });
  // Malting barley and perennial-forage maturity are the two remaining value
  // channels a zoned harvest used to drop. Both reuse the whole-field helpers.
  const zonedSeedLot =
    typeof zone.seedLotId === 'string'
      ? state.inventory.find((lot) => lot.id === zone.seedLotId)?.seedLot
      : undefined;
  const zonedSeedGerminationPct = resolvedSeedGerminationPct(
    zonedSeedLot,
    clock,
  );
  // Harvest germination is harvest-time grain truth for barley: a late/wet
  // harvest loses germination energy even when the planted seed was sound.
  const germinationPct =
    cropId === 'barley'
      ? harvestGerminationPctForBarley({
          seedGerminationPct: zonedSeedGerminationPct,
          daysDelayed,
          rainMm: cutWeather.precipMm,
          sproutDamagePct: sproutDamagePctForHarvest({
            moisturePct,
            daysDelayed,
            rainMm: cutWeather.precipMm,
          }),
        })
      : zonedSeedGerminationPct;
  // The field-level N program is the recorded authority; the zone soil N is
  // only the fallback for a field with no recorded pass. A zoned barley lot
  // therefore consumes the same program a whole-field harvest would.
  const zoneSoilNSupplyLbAc =
    zoneSoil.nitrogenKgHa === undefined
      ? undefined
      : Math.round((zoneSoil.nitrogenKgHa / 1.12085) * 10) / 10;
  const zonedProteinInputs =
    field.proteinInputs?.yearIndex === undefined ||
    field.proteinInputs.yearIndex === clock.yearIndex
      ? field.proteinInputs
      : undefined;
  const malting = maltingBarleyHarvestSettlement({
    cropId,
    ...(zonedProteinInputs === undefined
      ? zoneSoilNSupplyLbAc === undefined
        ? {}
        : { soilNSupplyLbAc: zoneSoilNSupplyLbAc }
      : { proteinInputs: zonedProteinInputs }),
    harvestMoisturePct: moisturePct,
    germinationPct,
    cumulativeQuality: stand.cumulativeQuality,
  });
  let maltingFactor = malting.factor;
  let maltingGrade = malting.grade;
  if (fusariumRejected) {
    maltingGrade = 'feed';
    maltingFactor = Math.min(maltingFactor, 0.7);
  }
  const forageFeedFactor =
    cropId === 'alfalfa'
      ? forageMaturityFeedFactor({
          daysDelayed,
          cumulativeQuality: stand.cumulativeQuality,
          standAgeYears: clock.yearIndex - stand.plantingYear + 1,
        })
      : 1;
  const sproutDamagePct =
    cropId === 'winter_wheat' || cropId === 'soybean'
      ? sproutDamagePctForHarvest({
          moisturePct,
          daysDelayed,
          rainMm: cutWeather.precipMm,
        })
      : 0;
  const sproutGrade =
    sproutDamagePct >= SPROUT_SAMPLE_GRADE_PCT
      ? 'sprout_damaged'
      : sproutDamagePct >= SPROUT_NO3_GRADE_PCT
        ? 'US No. 3'
        : null;
  const sproutFactor = 1 - Math.min(0.25, (sproutDamagePct / 100) * 2);
  const testWeightBand = grainTestWeightBand(cropId, stand.cumulativeQuality);
  const testWeightLbPerBu = harvestTestWeightLbPerBu(
    cropId,
    stand.yieldUnit,
    stand.cumulativeQuality,
  );
  const moistureBands = grainMoistureBandsForCrop(cropId);
  const hasContract = hasOpenContractForCrop(state, cropId);
  const settlementMode = contractSettlementMode(cropId, hasContract);
  const contractFactor =
    (settlementMode === 'contract' ? 1 : CONTRACT_FALLBACK_FACTOR) *
    ipBackedContractFactor(
      cropId,
      field.specialtyIdentity?.programmeId,
      hasContract,
    );
  // The zone carries the same hive service and bloom weather as the field it
  // sits in. Hive density is priced over the whole field, so two zones cannot
  // each claim the full apiary.
  // Pollination at zone harvest reads the same field-resolved, regime-aware
  // weather as the flowering gate; cutWeather still prices moisture/lodging.
  const pollinationWeather = weatherForField({
    seed: input.seed ?? 'farmbench',
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: clock.yearIndex,
    day: clock.day,
    fieldId: field.id,
    profile: weatherProfile,
    regional: weatherForRunDay({
      seed: input.seed ?? 'farmbench',
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day: clock.day,
    }),
  });
  const pollinationFactor = harvestPollinationValueFactor({
    state,
    fieldId: field.id,
    cropId,
    acres: field.acres,
    clock,
    weather: pollinationWeather,
  });
  const latestSoilTest = latestAvailableSoilTest(
    field.soilTests,
    clock,
  )?.availableAt;
  // Same grading fold the whole-field harvest uses, so stone dockage,
  // compaction and stale lime settle once on both paths.
  const gradingFactor = soilGradingQualityFactor({
    soilClass: undefined,
    compaction: field.compaction ?? 0,
    ...(field.deepCompaction === undefined
      ? {}
      : { deepCompaction: field.deepCompaction }),
    ...(field.rootingDepthCm === undefined
      ? {}
      : { rootingDepthCm: field.rootingDepthCm }),
    stoneLoad: stoneLoadForZone,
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
  const valueFactor =
    quality.valueFactor *
    diseaseValueFactor *
    sproutFactor *
    overN.valueFactor *
    contractFactor *
    pollinationFactor *
    pestValueFactor *
    maltingFactor *
    forageFeedFactor *
    gradingFactor;
  const gradeCeiling = worstGrade([
    quality.grade,
    diseaseGrade,
    sproutGrade,
    birdGrade,
    shatterGrade,
    maltingGrade,
  ]);
  const grainStorageQuality =
    moisturePct !== null &&
    moistureBands.safeMaxPct !== null &&
    moisturePct > moistureBands.safeMaxPct
      ? {
          cropId,
          storedYearIndex: clock.yearIndex,
          storedDay: clock.day,
          handlingClass:
            profile?.handling_class === 'oilseed'
              ? ('oilseed' as const)
              : ('grain' as const),
          storability: Math.max(
            0.3,
            Math.round(
              (1 - (moisturePct - moistureBands.safeMaxPct) * 0.1) * 100,
            ) / 100,
          ),
          storageLossPct: 0,
        }
      : undefined;
  const storageQuality = quality.quality ?? grainStorageQuality;
  const wetHolding = wetHoldingClockAtHarvest({
    moisturePct,
    safeStorageMoisturePct: profile?.safe_storage_moisture_pct?.max ?? null,
    shortTermHoldingHoursMin: profile?.short_term_holding_hours?.min ?? null,
  });
  const moistureLossPct =
    moisturePct === null || profile?.handling_class === 'produce'
      ? 0
      : moistureCoupledHarvestLossPct({
          moisturePct,
          safeMoisturePct:
            profile?.safe_storage_moisture_pct?.max ??
            FALLBACK_SAFE_MOISTURE_PCT,
          dryShatterMoisturePct: 0,
          daysDelayed,
          baseLossPct: HARVEST_BASE_LOSS_PCT,
        });
  // The shatter denominator is the same biological yield the zoned lot mints
  // from, so the calibrated soybean curve prices identically on both paths.
  const biologicalYieldPerAcre =
    zoneHarvestYieldPerAcre(stand).biologicalYieldPerAcre;
  const shatterFactor = harvestShatterFactor({
    cropId,
    harvestMoisturePct: rawMoisturePct,
    daysDelayed,
    biologicalYieldPerAcre,
    isProduceHarvest: profile?.handling_class === 'produce',
    ...(stand.shatterPct === undefined
      ? {}
      : { standingShatterPct: stand.shatterPct }),
  });
  const fieldLossPct =
    100 *
    (1 - (1 - moistureLossPct / 100) * shatterFactor * exposureQuantityFactor);
  const { harvestedYieldPerAcre: grossYieldPerAcre } = zoneHarvestYieldPerAcre(
    stand,
    {
      daysDelayed,
      combineLossPct,
      fieldLossPct,
      protectedYieldFactor: protectedYieldFactor(field),
      ...(zone.priorCropHistory === undefined &&
      field.fieldHistory === undefined
        ? {}
        : {
            fieldHistory: zone.priorCropHistory ?? field.fieldHistory ?? [],
          }),
      cropId,
    },
  );
  // Cart starvation reduces a zoned lot exactly like the whole-field path.
  const starvationLossPct = harvestStarvationLossPct(state, order.id);
  const harvestedYieldPerAcre =
    grossYieldPerAcre * (1 - starvationLossPct / 100);
  const baseNutrientSettlement = settleCropNutrientsAtHarvest({
    soil: zoneSoil,
    cropId,
    soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE,
    harvestedYieldPerAcre,
    yieldUnit: stand.yieldUnit,
    ...(stand.fixedNitrogenKgHa === undefined
      ? {}
      : { fixedNitrogenKgHa: stand.fixedNitrogenKgHa }),
  });
  // SB-01: the legume credit is the fixed nitrogen returned after export by
  // the single nutrient settlement authority, never a flat minted add.
  const legumeCreditKgHa = baseNutrientSettlement.fixedNitrogenCreditKgHa;
  const isStubbleCrop = crop?.flags.includes('stubble_crop') === true;
  const rawHarvestResidueKgHa = residueKgHaForHarvest(
    cropId,
    harvestedYieldPerAcre,
    stand.yieldUnit,
    isStubbleCrop ? STUBBLE_RESIDUE_FRACTION : undefined,
  );
  const strawFate = field.strawFate;
  const harvestResidueKgHa =
    strawFate === 'graze'
      ? rawHarvestResidueKgHa * (1 - STRAW_GRAZE_REMOVAL_FRACTION)
      : rawHarvestResidueKgHa;
  const recoversStraw =
    strawFate === 'bale' ||
    (strawFate === undefined &&
      crop?.flags.includes('straw_yielding') === true);
  const strawKg = recoversStraw
    ? Math.floor(
        (rawHarvestResidueKgHa * acres * STRAW_HARVEST_RECOVERY_FRACTION) /
          2.47105,
      )
    : 0;
  const chopReturn =
    strawFate === 'chop'
      ? chopStrawNutrientReturnKgHa(harvestResidueKgHa)
      : null;
  const nutrientSettlement =
    chopReturn === null
      ? baseNutrientSettlement
      : {
          ...baseNutrientSettlement,
          soil: {
            ...applyNutrients(baseNutrientSettlement.soil, chopReturn),
            nitrateNitrogenKgHa:
              (baseNutrientSettlement.soil.nitrateNitrogenKgHa ?? 0) +
              chopReturn.nitrogenKgHa * 0.5,
            ammoniumNitrogenKgHa:
              (baseNutrientSettlement.soil.ammoniumNitrogenKgHa ?? 0) +
              chopReturn.nitrogenKgHa * 0.5,
          },
          returnedKgHa: {
            nitrogenKgHa:
              baseNutrientSettlement.returnedKgHa.nitrogenKgHa +
              chopReturn.nitrogenKgHa,
            phosphorusKgHa:
              baseNutrientSettlement.returnedKgHa.phosphorusKgHa +
              chopReturn.phosphorusKgHa,
            potassiumKgHa:
              baseNutrientSettlement.returnedKgHa.potassiumKgHa +
              chopReturn.potassiumKgHa,
          },
        };
  return {
    moisturePct,
    testWeightLbPerBu,
    daysDelayed,
    combineLossPct,
    crackedGrainPct: combineLoss.crackedGrainPct,
    dockageCentsPerUnit,
    fieldLossPct,
    valueFactor,
    pollinationFactor,
    ...(crop?.flags.includes('root_crop') === true
      ? { settledValueFactor: valueFactor }
      : {}),
    proteinPct: malting.proteinPct,
    germinationPct: malting.germinationPct,
    fusariumRejected,
    forageFeedFactor,
    diseasePressure,
    sprayedAtHead,
    sprayedProtectant,
    beeHazardLoss,
    gradeCeiling,
    gradeCeilingPct: moistureBands.gradeCeilingPct,
    minTestWeightLbPerBu: testWeightBand.minTestWeightLbPerBu,
    topGradeFloorLbPerBu: testWeightBand.topGradeFloorLbPerBu,
    sproutDamagePct,
    donRiskPct,
    storageQuality,
    wetHolding,
    harvestedYieldPerAcre,
    starvationLossPct,
    shatterFactor,
    headerMismatch: effectHeaderMismatch(order.effectData ?? {}),
    harvestResidueKgHa,
    strawKg,
    nutrientSettlement,
    legumeCreditKgHa,
    stoneDockage,
    bruisePct,
    rockTrapEngaged,
    rockOutcome,
  };
}

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/**
 * Applies one zone's D/E effect for a completed zone. Idempotent: callers
 * guarantee `zoneId` is newly completed (commit-bit-first); re-entry with an
 * already-applied stand is a no-op.
 */
/**
 * Books one zoned flower cut's labour with the same authority as the whole-field
 * path; the per-zone scope keeps each cut distinct instead of deduping into the
 * first zone's posting.
 */
function settleZoneFlowerCutLabour(
  state: FarmState,
  order: WorkOrderState,
  fieldId: string,
  zoneId: string,
  zoneAcres: number,
  cropId: string,
  cut: number | undefined,
  clock: SimClock,
  bunches?: number,
): FarmState {
  if (!isFlowerCropId(cropId) || cut === undefined) return state;
  // A booked `manage_harvest` crew already paid for this cut: skip the labour
  // settlement (no double charge) and consume the booking's priced acres.
  const cutRequirement = handHarvestLabourRequirementForCrop(cropId, zoneAcres);
  if (
    cutRequirement !== null &&
    customCrewCovers(
      state,
      cropId,
      clock.day,
      cutRequirement.crewSize,
      zoneAcres,
      clock.yearIndex,
    )
  ) {
    return consumeCustomCrewCoverage(
      state,
      cropId,
      clock.day,
      cutRequirement.crewSize,
      zoneAcres,
      clock.yearIndex,
    );
  }
  const cutLabour = postFlowerCutLabour(state, {
    cropId,
    yearIndex: clock.yearIndex,
    cut,
    acres: zoneAcres,
    ...(bunches === undefined ? {} : { bunches }),
    // The completed order released its live binding into `lastOperatorId`.
    workerId: order.operatorId ?? order.lastOperatorId ?? 'W-owner',
    scope: `${fieldId}:${zoneId}`,
  });
  if (cutLabour.posting !== undefined) return cutLabour.state;
  const labourRequirement = handHarvestLabourRequirementForCrop(
    cropId,
    zoneAcres,
  );
  const bookedHours = flowerCutHoursForAcres(cropId, zoneAcres);
  const bookedHoursFactor = flowerCutHoursValueFactor(bookedHours);
  const cutLabourCents =
    labourRequirement === null
      ? 0
      : Math.max(
          1,
          Math.round(
            (labourRequirement.costCentsPerAcre * zoneAcres) /
              Math.max(0.5, bookedHoursFactor),
          ),
        );
  if (cutLabourCents <= 0) return state;
  const ledger = withPostingFieldId(
    postLedgerEntry(
      state.ledger,
      clock,
      `Flower cut labour (${order.id}) ${cropId}`,
      [
        { accountId: 'labor', direction: 'debit', amountCents: cutLabourCents },
        { accountId: 'cash', direction: 'credit', amountCents: cutLabourCents },
      ],
    ),
    state.ledger.postings.length,
    fieldId,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Applies the same rock-ingestion and stone-damage consequences the whole-field
 * harvest posts: un-trapped rock puts the combine out of service, adds the
 * repair bill and (on a seeded strike) condition loss. Purpose: a zoned harvest
 * on stony ground must cost what a whole-field harvest would (F-04-12).
 */
function settleZonedRockIngestion(
  state: FarmState,
  order: WorkOrderState,
  field: FarmState['fields'][number],
  cropId: string,
  outcome: ReturnType<typeof rockIngestionOutcome>,
  trapEngaged: boolean,
  completedClock: SimClock,
  seed: string | undefined,
): FarmState {
  // One rock strike per work order, not per zone: the per-zone commit re-enters
  // this settlement for every harvested zone, so the ledger posting is the
  // once-per-order key that keeps a two-zone field from paying 2 x 25,000c.
  const rockMemo = `Rock ingestion repair (${order.id}) ${field.id}`;
  const stoneMemo = `Harvester stone damage (${order.id}) ${field.id}`;
  const rockAlreadyPosted = state.ledger.postings.some(
    (posting) => posting.memo === rockMemo,
  );
  const stoneAlreadyPosted = state.ledger.postings.some(
    (posting) => posting.memo === stoneMemo,
  );
  const rockDue = outcome.damageCostCents > 0 && !rockAlreadyPosted;
  const downtimeDue = outcome.downtimeDays > 0 && !rockAlreadyPosted;
  const stoneDue =
    !trapEngaged &&
    isStoneSensitiveCrop(cropId) &&
    (field.stoneLoad ?? 0) > 0 &&
    !stoneAlreadyPosted;
  if (!rockDue && !downtimeDue && !stoneDue) return state;
  let next = state;
  if (downtimeDue) {
    const machines = applyHarvestDowntime(
      next.machinery.machines,
      boundMachineIdFor(order),
      completedClock.ticks,
      outcome.downtimeDays,
    );
    if (machines !== next.machinery.machines) {
      next = { ...next, machinery: { ...next.machinery, machines } };
    }
  }
  let ledger = next.ledger;
  let machinery = next.machinery;
  if (stoneDue) {
    const damageProb = stoneDamageProbability(field.stoneLoad);
    const roll = uniform(
      seed ?? 'farmbench',
      'stones.damage',
      completedClock.day,
      rngPhaseCoordinate(
        completedClock.yearIndex,
        'harvest',
        'field',
        field.id,
      ),
      0,
    );
    if (roll < damageProb) {
      const repairCents = 8_500 * Math.max(1, field.stoneLoad ?? 1);
      const stoneBefore = ledger.postings.length;
      ledger = withPostingFieldId(
        postLedgerEntry(ledger, completedClock, stoneMemo, [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: repairCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: repairCents },
        ]),
        stoneBefore,
        field.id,
      );
      const lossPct = Math.min(
        6,
        Math.max(1, 2 * Math.max(1, field.stoneLoad ?? 1)),
      );
      const stoneDamageMachineId =
        harvestImplementMachineFor(order, machinery.machines)?.machineId ??
        boundMachineIdFor(order);
      const damagedMachines = machinery.machines.map((machine) =>
        machine.machineId === stoneDamageMachineId
          ? withRecomputedResale(machine, machine.condition - lossPct)
          : machine,
      );
      machinery = {
        ...machinery,
        machines: applyHarvestDowntime(
          damagedMachines,
          stoneDamageMachineId,
          completedClock.ticks,
          1,
        ),
      };
    }
  }
  if (rockDue) {
    const rockBefore = ledger.postings.length;
    ledger = withPostingFieldId(
      postLedgerEntry(ledger, completedClock, rockMemo, [
        {
          accountId: 'repairs',
          direction: 'debit',
          amountCents: outcome.damageCostCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: outcome.damageCostCents,
        },
      ]),
      rockBefore,
      field.id,
    );
  }
  if (ledger === next.ledger && machinery === next.machinery) return next;
  return {
    ...next,
    ledger,
    machinery,
    finance:
      ledger === next.ledger
        ? next.finance
        : { ...next.finance, cashCents: accountBalanceCents(ledger, 'cash') },
  };
}

/**
 * Persists an explained missed-cut record on one zone so later parity
 * invariants can distinguish a deliberate skip from silent divergence.
 */
export function recordZoneHarvestSkip(
  state: FarmState,
  fieldId: string,
  zoneId: string,
  code: string,
  detail: string,
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return state;
  const zones = zonesOf(field);
  if (zones === null) return state;
  const zone = zones.find((candidate) => candidate.id === zoneId);
  const cutting = zone?.cropStand?.flowerCutting;
  if (cutting === undefined) return state;
  const skipped = withZoneFlowerCutSkip(zones, zoneId, {
    yearIndex: cutting.cycleStartYearIndex,
    cut: cutting.cutsThisYear + 1,
    code,
    detail,
  });
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === fieldId
        ? { ...candidate, zones: skipped as never }
        : candidate,
    ),
  };
}

/**
 * Pre-commit readiness check for a zoned harvest. Purpose: the scheduler must
 * not stamp the zone commit bit when the zone lost flowering/entered PHI before
 * the D/E commit, so the order stays retryable instead of completing silently.
 */
export function zoneHarvestCommitBlock(
  state: FarmState,
  order: WorkOrderState,
  zoneId: string,
  completedClock: SimClock,
): {
  readonly code: string;
  readonly message: string;
  readonly enablingTool: string;
} | null {
  if (order.operation !== 'harvest') return null;
  if (order.effectData?.kind !== 'harvest_crop') return null;
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  if (field === undefined) return null;
  const zones = zonesOf(field);
  if (zones === null) return null;
  const zone = zones.find((candidate) => candidate.id === zoneId);
  if (zone === undefined) return null;
  if (isZoneHarvestReady(zone, completedClock.day, completedClock.yearIndex)) {
    return null;
  }
  return {
    code: 'ZONE_NOT_MATURE',
    message:
      `Harvest ${order.id} zone ${zoneId} on ${field.id} is not ready at commit ` +
      `(stage ${zone.cropStand?.stage ?? 'unknown'}, gdd ` +
      `${Math.round(zone.cropStand?.gddAccrued ?? 0)}/${zone.cropStand?.gddTarget ?? 0}); ` +
      'no lot minted, order left open for retry',
    enablingTool: 'get_zone_detail',
  };
}

export function applyZoneDECommit(
  state: FarmState,
  order: WorkOrderState,
  zoneId: string,
  completedClock: SimClock,
  crops?: CatalogLike,
  seed?: string,
  scope?: GridWorld | string,
): FarmState {
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  if (field === undefined) return state;
  const zones = zonesOf(field);
  if (zones === null) return state; // standard path untouched
  if (!isZoneDEOp(order.operation)) return state;
  if (
    order.zones !== undefined &&
    !order.zones.some((zone) => zone.id === zoneId)
  ) {
    return state;
  }
  const effectData = order.effectData as
    | { readonly kind: string; readonly [key: string]: unknown }
    | undefined;
  let next = state;
  switch (order.operation) {
    case 'plant': {
      if (effectData?.kind !== 'plant_crop') return state;
      const cropId = effectData['cropId'] as string;
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined) return state;
      const replant = (effectData['replant'] as boolean | undefined) === true;
      const transplantScaled =
        effectData['transplantBatchSnapshot'] !== undefined ||
        effectData['transplantHealthFactor'] !== undefined;
      // Idempotent: an active stand means this zone already committed, unless
      // it is a recommended replant replacing a crust-thinned stand.
      if (
        zone.cropStand !== undefined &&
        zone.standStatus !== 'failed' &&
        zone.standStatus !== 'fallow' &&
        zone.standStatus !== 'terminated' &&
        !(replant && zone.cropStand.replantRecommended === true)
      ) {
        return state;
      }
      const catalogCrop = crops?.crops.find((crop) => crop.id === cropId);
      const catalogMaxYield =
        typeof catalogCrop?.yield_ceiling?.quantity === 'number'
          ? catalogCrop.yield_ceiling.quantity
          : 100;
      // Derive stand kind, cut count, stand life and sale unit from the crop
      // definition exactly as the whole-field planter does. Without these, a
      // zoned alfalfa was annual/one-cut/fallow-after-harvest and a zoned dry
      // bean was minted in bushels instead of the catalog's pounds.
      const isFlower = isFlowerCropId(cropId);
      const perennial = catalogCrop?.gdd.basis === 'per_cut' && !isFlower;
      const standKind: 'annual' | 'perennial' = perennial
        ? 'perennial'
        : 'annual';
      const catalogYieldUnit =
        catalogCrop?.yield_ceiling?.unit.split('/')[0] ??
        catalogCrop?.yield_ceiling?.unit ??
        (isFlower ? 'bunch' : 'lb');
      const expectedCutsPerYear = isFlower
        ? (catalogCrop?.cutting?.expected_cuts_per_year ?? 1)
        : perennial && catalogCrop?.harvest.kind === 'months'
          ? catalogCrop.harvest.months.length
          : 1;
      const standLifeYears =
        catalogCrop?.stand_life_years ?? (perennial ? 6 : 1);
      const referencePrice = zoneReferencePrice(
        effectData,
        cropId,
        zone,
        crops,
      );
      const establishmentCostCentsPerAcre = perennial
        ? Math.round(catalogMaxYield * referencePrice * 0.5)
        : 0;
      // Same catalog authority the whole-field planter prices into its realised
      // ceiling; null means the crop publishes no establishment haircut.
      const finalStandFraction =
        catalogCrop?.planting.typical_final_stand_fraction;
      const gddTarget =
        catalogCrop === undefined
          ? undefined
          : clampVarietyGddTarget(
              typeof effectData['varietyGddTarget'] === 'number'
                ? effectData['varietyGddTarget']
                : undefined,
              perCutGddTargetForCrop(catalogCrop),
            );
      const baseTempC = catalogCrop?.gdd.base_c;
      const upperTempC = catalogCrop?.gdd.upper_c;
      const zoneAcres =
        order.zones?.find((zoneRow) => zoneRow.id === zoneId)?.acres ??
        zone.acres;
      const seedLot =
        typeof effectData['seedLotId'] === 'string'
          ? state.inventory.find((lot) => lot.id === effectData['seedLotId'])
              ?.seedLot
          : undefined;
      const seedLotFactor =
        (typeof effectData['seedLotFactor'] === 'number'
          ? effectData['seedLotFactor']
          : undefined) ??
        settledSeedLotEstablishmentFactor(state, order.id, completedClock) ??
        seedLotEstablishmentFactor(seedLot, completedClock);
      const rawSeedQuality = effectData['seedQuality'];
      const frostStandFailed = effectData['frostStandFailed'] === true;
      const seedQuality = frostStandFailed
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              (typeof rawSeedQuality === 'number' &&
              Number.isFinite(rawSeedQuality)
                ? rawSeedQuality
                : 1) * seedLotFactor,
            ),
          );
      const rawTransplantHealthFactor = effectData['transplantHealthFactor'];
      const transplantHealthFactor =
        typeof rawTransplantHealthFactor === 'number'
          ? Math.max(0, Math.min(1, rawTransplantHealthFactor))
          : 1;
      // Planter calibration, precision meter and no-till coulter consequences
      // are priced on the zoned stand exactly as on the whole-field path.
      const planterEffects = resolvePlanterStandEffects({
        state,
        order,
        effectData: {
          ...(typeof effectData['seedPlateId'] === 'string'
            ? { seedPlateId: effectData['seedPlateId'] }
            : {}),
        },
        cropId,
        completedClock,
        ...(field.residueKgHa === undefined
          ? {}
          : { residueKgHa: field.residueKgHa }),
      });
      const rawPopulationFactor = effectData['populationFactor'];
      const populationFactor =
        typeof rawPopulationFactor === 'number'
          ? Math.max(
              0,
              Math.min(
                1,
                rawPopulationFactor *
                  (1 - planterEffects.seedErrorPct) *
                  transplantHealthFactor,
              ),
            )
          : undefined;
      const rawTransplantBonusPct = effectData['transplantBonusPct'];
      const transplantBonusPct =
        typeof rawTransplantBonusPct === 'number'
          ? Math.max(0, rawTransplantBonusPct)
          : 0;
      // `transplantBonusPct` is already a fraction of yield potential (e.g.
      // 0.02), matching the whole-field `establishmentBonusPct` contract.
      const effectiveSeedQuality = Math.min(
        1,
        seedQuality *
          (1 - planterEffects.emergencePenalty) *
          (1 + transplantBonusPct),
      );
      const varietyYieldFactor =
        typeof effectData['varietyYieldFactor'] === 'number'
          ? effectData['varietyYieldFactor']
          : undefined;
      const varietyId =
        typeof effectData['varietyId'] === 'string'
          ? effectData['varietyId']
          : undefined;
      const expectedTargetPopulation =
        typeof effectData['targetPopulationPerAcre'] === 'number'
          ? effectData['targetPopulationPerAcre']
          : undefined;
      const expectedPlanterDepth =
        typeof effectData['planterDepthIn'] === 'number'
          ? effectData['planterDepthIn']
          : undefined;
      const expectedDownForce =
        typeof effectData['downForcePsi'] === 'number'
          ? effectData['downForcePsi']
          : undefined;
      // Same establishment terms the whole-field planter prices: seedbed/down
      // force factor plus the plate/meter/tender setup factor. A zoned stand
      // must not escape the caller's planter tuning.
      const zoneSeedUnit =
        typeof effectData['seedUnit'] === 'string'
          ? effectData['seedUnit']
          : undefined;
      const seedbedFactor = plantingSeedbedFactor({
        cropId,
        acres: order.acres > 0 ? order.acres : zoneAcres,
        effectData: effectData as unknown as Parameters<
          typeof plantingSeedbedFactor
        >[0]['effectData'],
        ...(zoneSeedUnit === undefined ? {} : { seedRateUnit: zoneSeedUnit }),
        saturation: field.soil.saturation,
        ...(field.seedbedPrepared === true ? { seedbedPrepared: true } : {}),
        ...(field.seedbedQuality === undefined
          ? {}
          : { seedbedQuality: field.seedbedQuality }),
        ...(field.seedbedYearIndex === undefined
          ? {}
          : { seedbedYearIndex: field.seedbedYearIndex }),
        currentYearIndex: completedClock.yearIndex,
      });
      const zoneMeterSetting =
        typeof effectData['meterSetting'] === 'string'
          ? effectData['meterSetting']
          : undefined;
      const zoneSetupFactor =
        plateMeterEstablishmentFactor(
          cropId,
          planterEffects.effectivePlate,
          zoneMeterSetting,
        ) *
        (planterEffects.precisionMeterFitted
          ? PRECISION_METER_ESTABLISHMENT_FACTOR
          : 1) *
        (effectData['tenderCleanoutVerified'] === false ? 0.97 : 1);
      // The whole-field planter prices alfalfa's population/seedbed-moisture/date
      // establishment curve; a zoned alfalfa stand must not escape it.
      const zoneSoilForPlant = field.zoneSoils?.[zoneId] ?? field.soil;
      const alfalfaEstablishment =
        cropId === 'alfalfa'
          ? alfalfaEstablishmentFactor({
              populationFactor: populationFactor ?? 1,
              soilWaterFraction: soilWaterFraction({
                ...field,
                soil: zoneSoilForPlant,
              }),
              plantingDay: janDayOfYearFromRunDay(completedClock.day),
            })
          : 1;
      const establishmentFactor =
        seedbedFactor *
        planterEffects.noTillCoulterResidueFactor *
        zoneSetupFactor *
        alfalfaEstablishment;
      const zoneSeedSkuId =
        typeof effectData['seedSkuId'] === 'string'
          ? effectData['seedSkuId']
          : undefined;
      try {
        const planted =
          replant === true
            ? replantZone(zones, {
                fieldId: field.id,
                zoneId,
                cropId,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                zoneAcres,
                soilTempC: field.soil.temperatureC,
                catalogMaxYield,
                ...(varietyId === undefined ? {} : { varietyId }),
                referencePriceCentsPerUnit: referencePrice,
                yieldUnit: catalogYieldUnit,
                kind: standKind,
                standLifeYears,
                establishmentCostCentsPerAcre,
                expectedCutsPerYear,
                ...(gddTarget === undefined ? {} : { gddTarget }),
                ...(baseTempC === undefined ? {} : { baseTempC }),
                ...(upperTempC === undefined ? {} : { upperTempC }),
                ...(catalogCrop?.gdd.vernalization_included === true
                  ? { vernalizationIncluded: true }
                  : {}),
                ...(catalogCrop?.gdd.photoperiod_response === undefined
                  ? {}
                  : {
                      photoperiodResponseClass:
                        catalogCrop.gdd.photoperiod_response,
                    }),
                ...(varietyYieldFactor === undefined
                  ? {}
                  : { varietyYieldFactor }),
                ...(isFlowerCropId(cropId) && catalogCrop?.cutting !== undefined
                  ? { cuttingPlan: catalogCrop.cutting }
                  : {}),
                ...(populationFactor === undefined ? {} : { populationFactor }),
                ...(expectedTargetPopulation === undefined
                  ? {}
                  : { targetPopulationPerAcre: expectedTargetPopulation }),
                ...(expectedPlanterDepth === undefined
                  ? {}
                  : { planterDepthIn: expectedPlanterDepth }),
                ...(expectedDownForce === undefined
                  ? {}
                  : { downForcePsi: expectedDownForce }),
                establishmentFactor,
                ...(zoneSeedSkuId === undefined
                  ? {}
                  : { seedSkuId: zoneSeedSkuId }),
                ...(transplantScaled ? { transplantScaled: true } : {}),
                ...(finalStandFraction === null ||
                finalStandFraction === undefined
                  ? {}
                  : { finalStandFraction }),
                seedQuality: effectiveSeedQuality,
                ...(typeof effectData['seedLotId'] === 'string'
                  ? { seedLotId: effectData['seedLotId'] }
                  : {}),
                ...(typeof effectData['rowSpacingM'] === 'number'
                  ? { rowSpacingM: effectData['rowSpacingM'] }
                  : {}),
                ...(zone.priorCropHistory === undefined
                  ? {}
                  : { priorHistory: zone.priorCropHistory as never }),
                ...(field.plantBackUntilDay === undefined
                  ? {}
                  : { plantBackUntilDay: field.plantBackUntilDay }),
                ...(field.plantBackUntilYear === undefined
                  ? {}
                  : { plantBackUntilYear: field.plantBackUntilYear }),
              })
            : plantZone(zones, {
                fieldId: field.id,
                zoneId,
                cropId,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                zoneAcres,
                soilTempC: field.soil.temperatureC,
                catalogMaxYield,
                ...(varietyId === undefined ? {} : { varietyId }),
                referencePriceCentsPerUnit: referencePrice,
                yieldUnit: catalogYieldUnit,
                kind: standKind,
                standLifeYears,
                establishmentCostCentsPerAcre,
                expectedCutsPerYear,
                ...(gddTarget === undefined ? {} : { gddTarget }),
                ...(baseTempC === undefined ? {} : { baseTempC }),
                ...(upperTempC === undefined ? {} : { upperTempC }),
                ...(catalogCrop?.gdd.vernalization_included === true
                  ? { vernalizationIncluded: true }
                  : {}),
                ...(catalogCrop?.gdd.photoperiod_response === undefined
                  ? {}
                  : {
                      photoperiodResponseClass:
                        catalogCrop.gdd.photoperiod_response,
                    }),
                ...(varietyYieldFactor === undefined
                  ? {}
                  : { varietyYieldFactor }),
                ...(isFlowerCropId(cropId) && catalogCrop?.cutting !== undefined
                  ? { cuttingPlan: catalogCrop.cutting }
                  : {}),
                ...(populationFactor === undefined ? {} : { populationFactor }),
                ...(expectedTargetPopulation === undefined
                  ? {}
                  : { targetPopulationPerAcre: expectedTargetPopulation }),
                ...(expectedPlanterDepth === undefined
                  ? {}
                  : { planterDepthIn: expectedPlanterDepth }),
                ...(expectedDownForce === undefined
                  ? {}
                  : { downForcePsi: expectedDownForce }),
                establishmentFactor,
                ...(zoneSeedSkuId === undefined
                  ? {}
                  : { seedSkuId: zoneSeedSkuId }),
                ...(transplantScaled ? { transplantScaled: true } : {}),
                ...(finalStandFraction === null ||
                finalStandFraction === undefined
                  ? {}
                  : { finalStandFraction }),
                seedQuality: effectiveSeedQuality,
                ...(typeof effectData['seedLotId'] === 'string'
                  ? { seedLotId: effectData['seedLotId'] }
                  : {}),
                ...(typeof effectData['rowSpacingM'] === 'number'
                  ? { rowSpacingM: effectData['rowSpacingM'] }
                  : {}),
                ...(zone.priorCropHistory === undefined
                  ? {}
                  : { priorHistory: zone.priorCropHistory as never }),
                ...(field.plantBackUntilDay === undefined
                  ? {}
                  : { plantBackUntilDay: field.plantBackUntilDay }),
                ...(field.plantBackUntilYear === undefined
                  ? {}
                  : { plantBackUntilYear: field.plantBackUntilYear }),
              });
        const plantedZone = planted.find(
          (candidate) => candidate.id === zoneId,
        );
        if (
          plantedZone?.cropStand !== undefined &&
          !zoneStandPlanterParity({
            stand: plantedZone.cropStand,
            expected: {
              ...(expectedTargetPopulation === undefined
                ? {}
                : { targetPopulationPerAcre: expectedTargetPopulation }),
              ...(expectedPlanterDepth === undefined
                ? {}
                : { planterDepthIn: expectedPlanterDepth }),
              ...(expectedDownForce === undefined
                ? {}
                : { downForcePsi: expectedDownForce }),
            },
          })
        ) {
          throw new Error(
            `planter parity mismatch on zone ${zoneId}: persisted stand population/depth/down-force disagrees with the order`,
          );
        }
        next = writeZones(
          next,
          field.id,
          frostStandFailed
            ? planted.map((candidate) =>
                candidate.id === zoneId
                  ? {
                      ...candidate,
                      standStatus: 'failed' as const,
                      ...(candidate.cropStand === undefined
                        ? {}
                        : {
                            cropStand: {
                              ...candidate.cropStand,
                              stage: 'failed' as const,
                            },
                          }),
                    }
                  : candidate,
              )
            : planted,
        );
      } catch (error) {
        // Fail loudly: swallowing this would turn a programming error into a silently
        // unplanted zone while the order still books. Expected skips return early above.
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (plant): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'harvest': {
      if (effectData?.kind !== 'harvest_crop') return state;
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined) return state;
      // Fan-out skip: only ready zones harvest; the rest stay and the refusal
      // is persisted (notice + zone skip record) so the order can be retried.
      if (
        !isZoneHarvestReady(zone, completedClock.day, completedClock.yearIndex)
      ) {
        const cutting = zone.cropStand?.flowerCutting;
        const skippedZones =
          cutting === undefined
            ? zones
            : withZoneFlowerCutSkip(zones, zoneId, {
                yearIndex: cutting.cycleStartYearIndex,
                cut: cutting.cutsThisYear + 1,
                code: 'ZONE_NOT_MATURE',
                detail:
                  `zone ${zoneId} stage ${zone.cropStand?.stage ?? 'unknown'} ` +
                  `gdd ${Math.round(zone.cropStand?.gddAccrued ?? 0)}/${zone.cropStand?.gddTarget ?? 0}`,
              });
        return {
          ...state,
          fields:
            cutting === undefined
              ? state.fields
              : state.fields.map((candidate) =>
                  candidate.id === field.id
                    ? { ...candidate, zones: skippedZones as never }
                    : candidate,
                ),
          notices: [
            ...state.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-ZONE_NOT_MATURE-${order.id}-${zoneId}-${completedClock.yearIndex}-${completedClock.day}`,
                state.notices,
              ),
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'ZONE_NOT_MATURE',
              message:
                `Harvest ${order.id} zone ${zoneId} on ${field.id} was not ready at commit ` +
                `(stage ${zone.cropStand?.stage ?? 'unknown'}, gdd ` +
                `${Math.round(zone.cropStand?.gddAccrued ?? 0)}/${zone.cropStand?.gddTarget ?? 0}); ` +
                'no lot minted, order left open',
              enablingTool: 'get_zone_detail',
            },
          ],
        };
      }
      // A zone inside a spray's pre-harvest interval still harvests, but the
      // lot is forced to sample grade and a spray_label violation is recorded,
      // matching the whole-field harvest path.
      const phiViolated = isZonePhiBlocked(
        zone,
        completedClock.day,
        completedClock.yearIndex,
      );
      const cropId =
        (effectData['cropId'] as string | undefined) ?? zone.cropStand?.cropId;
      if (cropId === undefined) return state;
      const catalogCrop = crops?.crops.find((crop) => crop.id === cropId);
      const referencePrice =
        zone.cropStand?.valuation?.referencePriceCentsPerUnit ??
        catalogCrop?.base_price?.amount_cents ??
        0;
      if (!Number.isFinite(referencePrice) || referencePrice <= 0) return state;
      // Purpose: zoned ornamental cuts stamp the same quality overlay as a
      // whole-field cut, and fail closed if the agent's ornaments-only branch
      // is missing. Owner: zone harvest commit. Sync: grade and handling class
      // come from the overlay, never from work-order arguments.
      const flowerHarvest = isFlowerCropId(cropId)
        ? harvestQualityOverlay({
            cropId,
            stand: zone.cropStand as NonNullable<typeof zone.cropStand>,
            field,
            daysDelayed: harvestDelayDays(
              zone.cropStand as NonNullable<typeof zone.cropStand>,
              completedClock,
            ),
            yearIndex: completedClock.yearIndex,
            day: completedClock.day,
            harvestMoisturePct: null,
            rainDamagePct: flowerPreCutRainDamagePct(
              state,
              field,
              completedClock,
            ),
            daysBeforeMaturity: 0,
          })
        : undefined;
      const flowerQuality = flowerHarvest?.quality?.flowerQuality;
      // Same value basis as the whole-field flower cut: quality overlay plus
      // the cut-hours affordability haircut so a zoned cut cannot book more
      // than its booked labour supports.
      const flowerValueFactor = isFlowerCropId(cropId)
        ? (flowerHarvest?.valueFactor ?? 1) *
          flowerCutHoursValueFactor(flowerCutHoursForAcres(cropId, zone.acres))
        : undefined;
      if (
        flowerHarvest !== undefined &&
        (flowerQuality === undefined ||
          flowerHarvest.moisturePct !== null ||
          flowerHarvest.testWeight !== null)
      ) {
        return state;
      }
      const zoneAcres = zone.acres;
      // Purpose: zoned and whole-field flower cuts share one holding tier, so
      // an ambient grower settles both paths without a cooler prerequisite.
      // Owner: zone harvest commit. Sync: uses `flowerHoldingTier` and stamps
      // the same persisted holding mode as the whole-field path.
      const flowerHolding = isFlowerCropId(cropId)
        ? flowerHoldingTier(state)
        : undefined;
      // Cooler capacity is respected on the zoned cut too; a zone cut larger
      // than the cooler's remaining room holds what fits and reports the
      // overflow, and a completely full cooler refuses the zone cut outright.
      let flowerCoolerEfficiency: number | undefined;
      let flowerCoolerOverflowNotice:
        | {
            readonly id: string;
            readonly day: number;
            readonly yearIndex: number;
            readonly phase: FarmState['clock']['phase'];
            readonly code: string;
            readonly message: string;
            readonly enablingTool: string;
          }
        | undefined;
      // Purpose: the zoned D/E commit must settle the same harvest surface as
      // the whole-field path (moisture, grade, sprout, DON, combine, contract,
      // storage, straw, nutrient export) from this zone's own stand and acres.
      // Owner: zone harvest commit. Flow behaviour stays on its overlay branch.
      if (isFlowerCropId(cropId) && zone.cropStand !== undefined) {
        const preview = zoneHarvestYieldPerAcre(zone.cropStand, {
          protectedYieldFactor: protectedYieldFactor(field),
          ...(zone.priorCropHistory === undefined &&
          field.fieldHistory === undefined
            ? {}
            : {
                fieldHistory: zone.priorCropHistory ?? field.fieldHistory ?? [],
              }),
        });
        const bunchPreview = Math.round(
          preview.harvestedYieldPerAcre * zoneAcres,
        );
        if (bunchPreview < 1) {
          return {
            ...state,
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-NO_MARKETABLE_YIELD-${order.id}-${zoneId}-${completedClock.yearIndex}-${completedClock.day}`,
                  state.notices,
                ),
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: 'NO_MARKETABLE_YIELD',
                message:
                  `Harvest ${order.id} zone ${zoneId} on ${field.id} rounds to ` +
                  '0 bunches; no zero-quantity lot was minted',
                enablingTool: 'get_zone_detail',
              },
            ],
          };
        }
        // Cooler capacity is a real refusal on the zoned cut too: a zone cut
        // with no remaining room mints nothing until the cooler drains with
        // sell_direct or a second cooler is built; a partial overflow holds
        // what fits and reports the remainder.
        if (flowerHolding?.mode === 'cooler') {
          const capacityGate = flowerCoolerCapacityGate(state, bunchPreview);
          if (!capacityGate.ok) {
            const remaining = Math.max(
              0,
              Math.floor(capacityGate.data.remainingBunches ?? 0),
            );
            if (remaining <= 0) {
              return {
                ...state,
                notices: [
                  ...state.notices,
                  {
                    id: uniqueNoticeId(
                      `NOTICE-${capacityGate.code}-${order.id}-${zoneId}-${completedClock.yearIndex}-${completedClock.day}`,
                      state.notices,
                    ),
                    day: completedClock.day,
                    yearIndex: completedClock.yearIndex,
                    phase: completedClock.phase,
                    code: capacityGate.code,
                    message: `Harvest ${order.id} zone ${zoneId} on ${field.id} was refused: ${capacityGate.data.reason}`,
                    enablingTool: capacityGate.data.enablingTool,
                  },
                ],
              };
            }
            flowerCoolerEfficiency = Math.min(
              1,
              remaining / Math.max(1, bunchPreview),
            );
            const overflow = Math.max(0, bunchPreview - remaining);
            flowerCoolerOverflowNotice = {
              id: uniqueNoticeId(
                `NOTICE-${capacityGate.code}-${order.id}-${zoneId}-${completedClock.yearIndex}-${completedClock.day}`,
                state.notices,
              ),
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: capacityGate.code,
              message: `Harvest ${order.id} zone ${zoneId} on ${field.id} held ${remaining} of ${bunchPreview} bunches; ${overflow} bunch(es) exceeded cooler capacity and were left uncut`,
              enablingTool: capacityGate.data.enablingTool,
            };
          }
        }
      }
      try {
        // One grid residual feeds both the lot mint and the settlement numbers,
        // so a burned zone cannot mint a clean-yield lot.
        const gridQualityFactor = gridHarvestQualityFactorFor(
          state,
          field.id,
          zoneId,
        );
        const rawSettlement =
          zone.cropStand === undefined || isFlowerCropId(cropId)
            ? undefined
            : settleZonedHarvest({
                state,
                order,
                field,
                zone,
                stand: zone.cropStand,
                crop: catalogCrop,
                acres: zoneAcres,
                referencePriceCentsPerUnit: referencePrice,
                clock: completedClock,
                gridQualityFactor,
                ...(seed === undefined ? {} : { seed }),
              });
        // PHI inside the window forces the zoned lot to sample grade, exactly
        // as the whole-field harvest path does; the violation is recorded
        // after the lot is minted.
        const settlement =
          rawSettlement === undefined
            ? undefined
            : phiViolated
              ? { ...rawSettlement, gradeCeiling: 'sample' as const }
              : rawSettlement;
        const {
          zones: harvested,
          lot,
          zoneHistoryContributions,
        } = harvestZone(zones, {
          fieldId: field.id,
          zoneId,
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          referencePriceCentsPerUnit: referencePrice,
          gridQualityFactor,
          protectedYieldFactor: protectedYieldFactor(field),
          ...(flowerCoolerEfficiency === undefined
            ? {}
            : { harvestEfficiency: flowerCoolerEfficiency }),
          ...(field.fieldHistory === undefined
            ? {}
            : { fieldHistory: field.fieldHistory }),
          ...(flowerHolding?.mode === 'no_cooler'
            ? { holdingMode: 'no_cooler' as const }
            : {}),
          ...(settlement === undefined
            ? {}
            : {
                moisturePct: settlement.moisturePct,
                testWeight: settlement.testWeightLbPerBu,
                combineLossPct: settlement.combineLossPct,
                crackedGrainPct: settlement.crackedGrainPct,
                fieldLossPct: settlement.fieldLossPct,
                daysDelayed: settlement.daysDelayed,
                gradeCeilingPct: settlement.gradeCeilingPct,
                minTestWeightLbPerBu: settlement.minTestWeightLbPerBu,
                topGradeFloorLbPerBu: settlement.topGradeFloorLbPerBu,
                gradeCeiling: settlement.gradeCeiling,
                valueFactor: settlement.valueFactor,
                ...(settlement.settledValueFactor === undefined
                  ? {}
                  : { settledValueFactor: settlement.settledValueFactor }),
                dockageCentsPerUnit: settlement.dockageCentsPerUnit,
                ...(settlement.storageQuality === undefined
                  ? {}
                  : { storageQuality: settlement.storageQuality }),
                ...(settlement.sproutDamagePct > 0
                  ? { sproutDamagePct: settlement.sproutDamagePct }
                  : {}),
                ...(settlement.donRiskPct === undefined
                  ? {}
                  : { donRiskPct: settlement.donRiskPct }),
                ...(settlement.proteinPct === undefined
                  ? {}
                  : { proteinPct: settlement.proteinPct }),
                ...(settlement.germinationPct === undefined
                  ? {}
                  : { germinationPct: settlement.germinationPct }),
                ...(settlement.fusariumRejected
                  ? { fusariumRejected: true }
                  : {}),
                ...(settlement.forageFeedFactor === 1
                  ? {}
                  : { forageFeedFactor: settlement.forageFeedFactor }),
                ...(settlement.diseasePressure > 0
                  ? { diseasePressure: settlement.diseasePressure }
                  : {}),
                ...(settlement.sprayedAtHead ? { sprayedAtHead: true } : {}),
                ...(settlement.sprayedProtectant
                  ? { sprayedProtectant: true }
                  : {}),
                ...(settlement.beeHazardLoss ? { beeHazardLoss: true } : {}),
                ...(settlement.shatterFactor >= 1
                  ? {}
                  : { shatterFactor: settlement.shatterFactor }),
                ...(settlement.headerMismatch ? { headerMismatch: true } : {}),
                ...(settlement.bruisePct > 0
                  ? { bruisePct: settlement.bruisePct }
                  : {}),
                ...(isStoneSensitiveCrop(cropId) &&
                field.stoneLoad !== undefined
                  ? { stoneLoad: field.stoneLoad }
                  : {}),
                ...(settlement.rockOutcome.downtimeDays > 0
                  ? {
                      rockIngestionDowntimeDays:
                        settlement.rockOutcome.downtimeDays,
                    }
                  : {}),
                ...(settlement.legumeCreditKgHa > 0
                  ? {
                      nitrogenCreditKgHa:
                        Math.round(settlement.legumeCreditKgHa * 100) / 100,
                      nitrogenCreditSource: cropId,
                    }
                  : {}),
              }),
          ...(flowerValueFactor === undefined
            ? {}
            : { valueFactor: flowerValueFactor }),
          ...(flowerQuality === undefined
            ? {}
            : {
                flowerGrade: flowerHarvest?.grade ?? null,
                flowerQuality,
              }),
        });
        next = writeZones(next, field.id, harvested);
        next = mirrorHarvestZoneHistories(
          next,
          field.id,
          zoneHistoryContributions,
        );
        const lotUnit = (lot as { readonly unit?: string }).unit ?? 'bu';
        const lotQuantity =
          (lot as { readonly quantity?: number }).quantity ?? 0;
        // Purpose: a bunch lot is a count, not a ton. Mass-based residue math
        // receives the flower net-weight pounds so no generic ton fallback can
        // mint residue from a florist bunch. Owner: zone harvest commit. Sync:
        // conversion uses the same flower contract as whole-field settlement.
        const isFlowerLot = isFlowerCropId(cropId);
        const massYieldPerAcre = isFlowerLot
          ? flowerBunchesToPounds(cropId, lotQuantity) / zoneAcres
          : lotQuantity / zoneAcres;
        const residue =
          settlement?.harvestResidueKgHa ??
          residueKgHaForHarvest(
            cropId,
            Number.isFinite(massYieldPerAcre) ? massYieldPerAcre : 0,
            isFlowerLot ? 'lb' : lotUnit,
          );
        // Baled straw leaves the field, so it is not carried as surface residue.
        const strawRemovedKgHa =
          settlement === undefined || settlement.strawKg <= 0
            ? 0
            : (settlement.strawKg * 2.47105) / zoneAcres;
        const residueAddedKgHa = Math.max(0, residue - strawRemovedKgHa);
        const settlementSoil =
          settlement === undefined
            ? undefined
            : settlement.nutrientSettlement.soil;
        const withResidue: FarmState = {
          ...next,
          fields: next.fields.map((candidate) => {
            if (candidate.id !== field.id) return candidate;
            // The straw fate is consumed by the harvest that applied it.
            const { strawFate: _consumedStrawFate, ...harvestedCandidate } =
              candidate;
            return {
              ...harvestedCandidate,
              residueKgHa:
                (candidate.residueKgHa ?? 0) +
                residueAddedKgHa * (zoneAcres / candidate.acres),
              ...(settlementSoil === undefined
                ? {}
                : {
                    zoneSoils: {
                      ...(candidate.zoneSoils ?? {}),
                      [zoneId]: settlementSoil,
                    },
                  }),
            };
          }),
          inventory: [
            ...next.inventory,
            ...(settlement === undefined || settlement.strawKg <= 0
              ? []
              : [
                  {
                    id: `L-${order.id}-STRAW-${zoneId}`,
                    productId: 'straw-bedding',
                    quantity: settlement.strawKg,
                    unit: 'kg',
                    valueCents: settlement.strawKg * STRAW_BEDDING_CENTS_PER_KG,
                    incomePostedStamp: null,
                  },
                ]),
            {
              id: lot.id,
              productId: cropId,
              quantity: lot.quantity,
              unit: lot.unit,
              valueCents: lot.valueCents,
              ...(lot.grade === undefined ? {} : { grade: lot.grade }),
              ...(lot.moisturePct === undefined
                ? {}
                : { moisturePct: lot.moisturePct }),
              ...(lot.testWeight === undefined
                ? {}
                : { testWeight: lot.testWeight }),
              ...(lot.storageQuality === undefined
                ? {}
                : { storageQuality: lot.storageQuality }),
              fieldId: lot.fieldId,
              zoneId: lot.zoneId,
              ...(lot.cutNumber === undefined
                ? {}
                : { cutNumber: lot.cutNumber }),
              ...(lot.sproutDamagePct === undefined
                ? {}
                : { sproutDamagePct: lot.sproutDamagePct }),
              ...(lot.donRiskPct === undefined
                ? {}
                : { donRiskPct: lot.donRiskPct }),
              ...(lot.fusariumRejected === undefined
                ? {}
                : { fusariumRejected: lot.fusariumRejected }),
              ...(lot.germinationPct === undefined
                ? {}
                : { germinationPct: lot.germinationPct }),
              ...(lot.harvestReport === undefined
                ? {}
                : { harvestReport: lot.harvestReport }),
              ...(settlement?.wetHolding === undefined
                ? {}
                : {
                    wetHoldingHours: settlement.wetHolding.wetHoldingHours,
                    wetHoldingLimitHours:
                      settlement.wetHolding.wetHoldingLimitHours,
                  }),
            },
          ],
          harvestLog: [
            ...(next.harvestLog ?? []),
            {
              cropId,
              fieldId: field.id,
              yearIndex: completedClock.yearIndex,
              day: completedClock.day,
              bushels:
                (lot as { readonly unit?: string }).unit === 'bu'
                  ? lot.quantity
                  : 0,
              acres: zoneAcres,
            },
          ],
        };
        next = withResidue;
        const zoneCrustingShare =
          zone.cropStand?.crustLossPct === undefined
            ? undefined
            : Math.min(1, Math.max(0, zone.cropStand.crustLossPct / 100));
        next = {
          ...next,
          harvestSummaries: upsertHarvestSummary(next.harvestSummaries ?? [], {
            fieldId: field.id,
            cropId,
            yearIndex: completedClock.yearIndex,
            day: completedClock.day,
            orderId: `${order.id}:${zoneId}`,
            acres: zoneAcres,
            bushels: lotUnit === 'bu' ? lotQuantity : 0,
            quantity: lotQuantity,
            unit: lotUnit,
            moisturePct: lot.moisturePct ?? null,
            grade: lot.grade ?? null,
            ...(lot.testWeight === undefined || lot.testWeight === null
              ? {}
              : { testWeightLbPerBu: lot.testWeight }),
            revenueCents: lot.valueCents,
            costCents: Math.round(
              lotQuantity *
                (zone.cropStand?.valuation?.harvestCostCentsPerUnit ?? 0),
            ),
            ...(zoneCrustingShare === undefined
              ? {}
              : { crustingLossShare: zoneCrustingShare }),
            ...(settlement === undefined || settlement.starvationLossPct <= 0
              ? {}
              : { starvationLossPct: settlement.starvationLossPct }),
          }),
        };
        if (settlement !== undefined) {
          next = settleZonedRockIngestion(
            next,
            order,
            field,
            cropId,
            settlement.rockOutcome,
            settlement.rockTrapEngaged,
            completedClock,
            seed,
          );
        }
        next = settleZoneFlowerCutLabour(
          next,
          order,
          field.id,
          zoneId,
          zoneAcres,
          cropId,
          (lot as { readonly cutNumber?: number }).cutNumber,
          completedClock,
          lotQuantity,
        );
      } catch (error) {
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (harvest): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      if (phiViolated) {
        next = recordViolation(next, {
          kind: 'spray_label',
          fieldId: field.id,
        });
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-ZONE_PHI_SAMPLE-${order.id}-${zoneId}-${completedClock.yearIndex}-${completedClock.day}`,
                next.notices,
              ),
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'ZONE_PHI_SAMPLE',
              message:
                `Harvest ${order.id} zone ${zoneId} on ${field.id} cut inside ` +
                'a spray pre-harvest interval; lot forced to sample grade and ' +
                'a spray_label violation recorded',
              enablingTool: 'get_field_status',
            },
          ],
        };
      }
      if (flowerCoolerOverflowNotice !== undefined) {
        next = {
          ...next,
          notices: [...next.notices, flowerCoolerOverflowNotice],
        };
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'terminate_cover': {
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined || zone.cropStand === undefined) return state;
      const cropId = zone.cropStand.cropId;
      const terminated =
        cropId === 'cover_mix'
          ? terminateZoneCover(zones, zoneId, {
              yearIndex: completedClock.yearIndex,
            })
          : abandonZone(zones, zoneId);
      next = writeZones(next, field.id, terminated);
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'fertilize': {
      if (
        effectData?.kind !== 'fertilize_soil' &&
        effectData?.kind !== 'lime_soil' &&
        effectData?.kind !== 'manure_soil'
      ) {
        return state;
      }
      if (effectData.kind === 'manure_soil') {
        const speciesId = effectData['speciesId'];
        const head = effectData['head'];
        const storageDays = effectData['storageDays'];
        const applicationMethod = effectData['applicationMethod'];
        if (
          typeof speciesId !== 'string' ||
          typeof head !== 'number' ||
          typeof storageDays !== 'number' ||
          typeof applicationMethod !== 'string'
        ) {
          return state;
        }
        const effectNumber = (key: string): number | undefined => {
          const value = effectData[key];
          return typeof value === 'number' &&
            Number.isFinite(value) &&
            value >= 0
            ? value
            : undefined;
        };
        const effectBoolean = (key: string): boolean | undefined => {
          const value = effectData[key];
          return typeof value === 'boolean' ? value : undefined;
        };
        const groundFrozen = effectBoolean('groundFrozen');
        const groundSaturated = effectBoolean('groundSaturated');
        const snowCoverCm = effectNumber('snowCoverCm');
        const maskWorkedFraction =
          typeof effectData['workedFraction'] === 'number'
            ? (effectData['workedFraction'] as number)
            : zoneWorkedFraction(order, zoneId, field);
        const spread = applyPenManureZoneSpread(
          next,
          zoneId,
          {
            speciesId,
            head,
            housing:
              (effectData['housing'] as 'confined' | 'range') ?? 'confined',
            storageDays,
            fieldId: field.id,
            workOrderId: order.id,
            targetZoneIds: [zoneId],
            targetAcres:
              order.zones?.find((zone) => zone.id === zoneId)?.acres ??
              zones.find((zone) => zone.id === zoneId)?.acres ??
              0,
            fieldAcres: field.acres,
            applicationMethod:
              applicationMethod as PenSpreadPlan['spreadInput']['applicationMethod'],
            yearIndex: completedClock.yearIndex,
            day: completedClock.day,
            ...(maskWorkedFraction === undefined
              ? {}
              : { workedFraction: maskWorkedFraction }),
            ...(groundFrozen === undefined ? {} : { groundFrozen }),
            ...(groundSaturated === undefined ? {} : { groundSaturated }),
            ...(snowCoverCm === undefined ? {} : { snowCoverCm }),
            ...(effectNumber('distanceToWaterM') === undefined
              ? {}
              : {
                  distanceToWaterM: effectNumber('distanceToWaterM') as number,
                }),
            ...(effectNumber('distanceToWellM') === undefined
              ? {}
              : { distanceToWellM: effectNumber('distanceToWellM') as number }),
            ...(effectNumber('distanceToHouseM') === undefined
              ? {}
              : {
                  distanceToHouseM: effectNumber('distanceToHouseM') as number,
                }),
            ...(effectNumber('hoursToIncorporation') === undefined
              ? {}
              : {
                  hoursToIncorporation: effectNumber(
                    'hoursToIncorporation',
                  ) as number,
                }),
          },
          scope,
        );
        return applySpilloverProducer(
          spread.state,
          field.id,
          completedClock,
          seed,
        );
      }
      // One rate across zones; per-zone E kernels price each zone independently.
      if (effectData.kind === 'lime_soil') {
        const tonsPerAcre = effectData['tonsPerAcre'] as number;
        if (!Number.isFinite(tonsPerAcre) || tonsPerAcre <= 0) return state;
        const plots = toZonePlots(field, zones);
        const workedFraction = zoneWorkedFraction(order, zoneId, field);
        const incorporationPlanned =
          (effectData['incorporationPlanned'] as boolean | undefined) ?? true;
        const { zones: limed, log } = applyLimeToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          tonsPerAcre,
          targetZoneIds: [zoneId],
          incorporationPlanned,
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        next = writeZonePlots(
          next,
          field.id,
          zones,
          limed,
          log,
          scope,
          workedFraction,
        );
        // Zoned completion must settle like the whole-field path: consume this
        // zone's lime inventory, post the fertiliser expense and stamp
        // `field.lime` on the final zone (F-LP-01).
        next = settleZonedLime(next, order, zones, zoneId, tonsPerAcre, {
          incorporationPlanned,
          spreaderId:
            typeof effectData['spreaderId'] === 'string'
              ? (effectData['spreaderId'] as string)
              : undefined,
          completedClock,
        });
        return applySpilloverProducer(next, field.id, completedClock, seed);
      }
      const productId = effectData['productId'] as string;
      const rateLbPerAcre = effectData['rateLbPerAcre'] as number;
      if (!Number.isFinite(rateLbPerAcre) || rateLbPerAcre <= 0) return state;
      // Nitrogen products use the E kernel; unknown products still book.
      const plots = toZonePlots(field, zones);
      const workedFraction = zoneWorkedFraction(order, zoneId, field);
      // Same retention as the whole-field path: a zoned pass must not credit
      // full nitrogen when the booking persisted a wet-spring or split-N loss.
      const nitrogenEfficacy = nitrogenRetentionEfficacyForOrder({
        state: next,
        order,
        productId,
        growthStageAtApplication: effectData['growthStageAtApplication'] as
          | SplitNStage
          | undefined,
        incorporationPlanned: effectData['incorporationPlanned'] as
          | boolean
          | undefined,
        nitrogenForm: effectData['nitrogenForm'] as string | undefined,
        persistedRetentionFactor: effectData['nitrogenRetentionFactor'] as
          | number
          | undefined,
      });
      // A worn spreader meters less than the planned rate; the persisted
      // uniformity factor scales the delivered N on both settlement paths.
      const spreaderFactor =
        typeof effectData['spreaderUniformityFactor'] === 'number' &&
        Number.isFinite(effectData['spreaderUniformityFactor']) &&
        effectData['spreaderUniformityFactor'] > 0 &&
        effectData['spreaderUniformityFactor'] <= 1
          ? (effectData['spreaderUniformityFactor'] as number)
          : 1;
      try {
        const { zones: fed, log } = applyFertilizerToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          productId: productId as never,
          rateLbPerAcre: rateLbPerAcre * spreaderFactor,
          targetZoneIds: [zoneId],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          nitrogenEfficacy,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        next = writeZonePlots(
          next,
          field.id,
          zones,
          fed,
          log,
          scope,
          workedFraction,
        );
        next = settleZonedFertilizer(
          next,
          order,
          zones,
          zoneId,
          productId,
          rateLbPerAcre,
          {
            completedClock,
            growthStageAtApplication: effectData['growthStageAtApplication'] as
              | SplitNStage
              | undefined,
            prescriptionIds: effectData['prescriptionIds'] as
              | readonly string[]
              | undefined,
          },
        );
      } catch (error) {
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (fertilize): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'spray': {
      if (effectData?.kind !== 'spray_field') return state;
      const productId = effectData['productId'] as string;
      const rateLPerAcre = effectData['rateLPerAcre'] as number;
      if (!Number.isFinite(rateLPerAcre) || rateLPerAcre <= 0) return state;
      const plots = toZonePlots(field, zones);
      const workedFraction = zoneWorkedFraction(order, zoneId, field);
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      // Same local weather authority the whole-field spray path uses, so the
      // zone log's sprayDamage/rate agrees with the wind-reduced raster delta.
      const localWeather = sprayDecisionWeather(
        field,
        seed ?? 'farmbench',
        completedClock.day,
        {
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: completedClock.yearIndex,
        },
      );
      const labelBufferM = CROP_PROTECTION_LABELS[productId]?.bufferM ?? 0;
      const setbackM = driftSetbackDistanceM({
        baseBufferM: labelBufferM,
        windMs: localWeather.windMs,
      });
      let sprayed: readonly ZonePlot[];
      let sprayLog: readonly ZoneApplicationLogEntry[];
      try {
        const result = applySprayToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          productId,
          rateLPerAcre,
          targetZoneIds: [zoneId],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          windMs: localWeather.windMs,
          ...(Array.isArray(effectData['tankMixIds'])
            ? { tankMixIds: effectData['tankMixIds'] as readonly string[] }
            : {}),
          ...(field.distanceToWaterM === undefined
            ? {}
            : { distanceToSensitiveM: field.distanceToWaterM }),
          bufferM: setbackM,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        sprayed = result.zones;
        sprayLog = result.log;
      } catch (error) {
        // Fail loudly: swallowing this converts a programming error into a
        // silently untreated zone while the order still books. Expected skips
        // return early above; only unexpected failures reach here.
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (spray): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      next = writeZonePlots(
        next,
        field.id,
        zones,
        sprayed,
        sprayLog,
        scope,
        workedFraction,
      );
      // PHI block per zone (legal-mirror): neighbors harvest while this zone waits.
      const label = CROP_PROTECTION_LABELS[productId];
      if (label !== undefined && zone !== undefined) {
        const untilDay = completedClock.day + label.phiDays;
        const untilYear =
          untilDay > 365
            ? completedClock.yearIndex + 1
            : completedClock.yearIndex;
        const normalizedDay = untilDay > 365 ? untilDay - 365 : untilDay;
        const current = (next.fields.find(
          (candidateField) => candidateField.id === field.id,
        )?.zones ?? []) as ZoneWithCrop[];
        next = writeZones(
          next,
          field.id,
          current.map((zoneRow) =>
            zoneRow.id !== zoneId
              ? zoneRow
              : {
                  ...zoneRow,
                  pesticidePhiUntilDay: normalizedDay,
                  pesticidePhiUntilYear: untilYear,
                },
          ),
        );
      }
      // Chemistry and its ledger entry settle once at field level in
      // `applyZonedSprayFieldSettlement`; consuming per zone here would drop
      // the crop_protection expense and bypass the standing multiplier.
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'irrigate_run': {
      // Irrigation settles once per order through `applyIrrigateCompletion`
      // (water right, well capacity, energy, stage/VRI/soil water), so zoned
      // fields must not settle it per zone. This branch is unreachable because
      // `irrigate_run` is not part of ZONE_DE_OPS; kept as a defensive no-op.
      return state;
    }
    default: {
      throw new RangeError(
        `unsupported zone operation: ${String(order.operation)}`,
      );
    }
  }
}

/** Builds E-kernel plots from persisted zone soils (fallback: field soil). */
function toZonePlots(
  field: FarmState['fields'][number],
  zones: readonly ZoneWithCrop[],
): ZonePlot[] {
  return zones.map((zone) => {
    const soil = field.zoneSoils?.[zone.id] ?? field.soil;
    // The persisted per-zone spray truth carries the crop-year annual rate
    // accounting, MOA resistance and REI/PHI stamps; a commit that starts from
    // a blank plot would reset the annual ceiling on every pass (F-02).
    const prior = field.zoneSpray?.[zone.id];
    return {
      id: zone.id,
      acres: zone.acres,
      soil,
      ...(zone.weedSeedbank === undefined
        ? {}
        : { weedSeedbank: zone.weedSeedbank }),
      ...(zone.sprayDamage === undefined
        ? {}
        : { sprayDamage: zone.sprayDamage }),
      ...(prior === undefined
        ? {}
        : {
            ...(prior.sprayApplications === undefined
              ? {}
              : { sprayApplications: prior.sprayApplications }),
            ...(prior.sprayRateByProduct === undefined
              ? {}
              : { sprayRateByProduct: prior.sprayRateByProduct }),
            ...(prior.sprayRateYearIndex === undefined
              ? {}
              : { sprayRateYearIndex: prior.sprayRateYearIndex }),
            ...(prior.resistanceByMoa === undefined
              ? {}
              : { resistanceByMoa: prior.resistanceByMoa }),
            ...(prior.resistanceStreakByMoa === undefined
              ? {}
              : { resistanceStreakByMoa: prior.resistanceStreakByMoa }),
            ...(prior.lastResistanceMoa === undefined
              ? {}
              : { lastResistanceMoa: prior.lastResistanceMoa }),
            ...(prior.reiUntilTick === undefined
              ? {}
              : { reiUntilTick: prior.reiUntilTick }),
            ...(prior.phiUntilDay === undefined
              ? {}
              : { phiUntilDay: prior.phiUntilDay }),
            ...(prior.plantBackUntilDay === undefined
              ? {}
              : { plantBackUntilDay: prior.plantBackUntilDay }),
          }),
    };
  });
}

/**
 * Emits the per-zone soil/spray delta a commit produced into the grid tick's
 * pending queue, so N/P/K, pH/OM and spray deposit reach the rasters the burn
 * and phytotoxicity kernels read. Only grid-enabled fields queue; a standard
 * field has no raster truth to feed.
 */
function queueZoneRasterDeltas(
  field: FarmState['fields'][number],
  fieldId: string,
  plots: readonly ZonePlot[],
  log: readonly ZoneApplicationLogEntry[],
  scope?: GridWorld | string,
  workedFraction?: number,
): void {
  if (field.gridRef === undefined) return;
  if (workedFraction !== undefined && !(workedFraction > 0)) return;
  const maskFraction =
    workedFraction === undefined || workedFraction >= 1
      ? undefined
      : workedFraction;
  for (const plot of plots) {
    const prior = field.zoneSoils?.[plot.id] ?? field.soil;
    const delta = {
      fieldId,
      zoneId: plot.id,
      nitrogenKgHa: plot.soil.nitrogenKgHa - prior.nitrogenKgHa,
      phosphorusKgHa: plot.soil.phosphorusKgHa - prior.phosphorusKgHa,
      potassiumKgHa: plot.soil.potassiumKgHa - prior.potassiumKgHa,
      ph: plot.soil.ph - prior.ph,
      organicMatterPct: plot.soil.organicMatterPct - prior.organicMatterPct,
    };
    if (
      delta.nitrogenKgHa !== 0 ||
      delta.phosphorusKgHa !== 0 ||
      delta.potassiumKgHa !== 0 ||
      delta.ph !== 0 ||
      delta.organicMatterPct !== 0
    ) {
      queueZoneCommitDelta(
        maskFraction === undefined
          ? delta
          : { ...delta, workedFraction: maskFraction },
        scope,
      );
    }
  }
  for (const entry of log) {
    if (entry.kind !== 'spray') continue;
    const label = CROP_PROTECTION_LABELS[entry.productId];
    if (label === undefined || !(label.maxRateLPerAcre > 0)) continue;
    const applied = entry.depositLPerAcre ?? entry.ratePerAcre;
    if (!(applied > 0)) continue;
    queueZoneCommitDelta(
      {
        fieldId,
        zoneId: entry.zoneId,
        sprayDeposit: applied / label.maxRateLPerAcre,
        ...(maskFraction === undefined ? {} : { workedFraction: maskFraction }),
      },
      scope,
    );
  }
}

/** Writes E-kernel plot truth back to zone soils/spray maps + audit log. */
function writeZonePlots(
  state: FarmState,
  fieldId: string,
  zones: readonly ZoneWithCrop[],
  plots: readonly ZonePlot[],
  log: readonly ZoneApplicationLogEntry[],
  scope?: GridWorld | string,
  workedFraction?: number,
): FarmState {
  const byId = new Map(plots.map((plot) => [plot.id, plot]));
  const nextZones = zones.map((zone) => {
    const plot = byId.get(zone.id);
    if (plot === undefined) return zone;
    return {
      ...zone,
      ...(plot.weedSeedbank === undefined
        ? {}
        : { weedSeedbank: plot.weedSeedbank }),
      ...(plot.sprayDamage === undefined
        ? {}
        : { sprayDamage: plot.sprayDamage }),
    };
  });
  let next = writeZones(state, fieldId, nextZones);
  const field = next.fields.find(
    (candidateField) => candidateField.id === fieldId,
  );
  if (field === undefined) return next;
  queueZoneRasterDeltas(field, fieldId, plots, log, scope, workedFraction);
  const zoneSoils: Record<string, FarmState['fields'][number]['soil']> = {
    ...(field.zoneSoils ?? {}),
  };
  for (const plot of plots) {
    zoneSoils[plot.id] = plot.soil;
  }
  const zoneApplicationLogs = field.zoneApplicationLogs ?? {};
  const appliedDelta: {
    nitrogenKgHa?: number;
    phosphorusKgHa?: number;
    potassiumKgHa?: number;
  } = {};
  let phosphorusDelta = 0;
  let potassiumDelta = 0;
  let phDelta = 0;
  const plotById = new Map(plots.map((plot) => [plot.id, plot]));
  for (const zone of zones) {
    const plot = plotById.get(zone.id);
    const before = field.zoneSoils?.[zone.id];
    if (plot === undefined || before === undefined) continue;
    const share = field.acres > 0 ? zone.acres / field.acres : 0;
    if (share <= 0) continue;
    appliedDelta.nitrogenKgHa =
      (appliedDelta.nitrogenKgHa ?? 0) +
      (plot.soil.nitrogenKgHa - before.nitrogenKgHa) * share;
    phosphorusDelta +=
      (plot.soil.phosphorusKgHa - before.phosphorusKgHa) * share;
    potassiumDelta += (plot.soil.potassiumKgHa - before.potassiumKgHa) * share;
    phDelta += (plot.soil.ph - before.ph) * share;
  }
  // Keep the field-level pool consistent with the zone commits so every
  // whole-field read (get_nutrient_status, get_field_status, observation)
  // sees the same applied nutrients instead of mineralisation drift (F02).
  const nitrogenDelta = appliedDelta.nitrogenKgHa ?? 0;
  const appliedPositive: NutrientApplication = {
    ...(nitrogenDelta > 0 ? { nitrogenKgHa: nitrogenDelta } : {}),
    ...(phosphorusDelta > 0 ? { phosphorusKgHa: phosphorusDelta } : {}),
    ...(potassiumDelta > 0 ? { potassiumKgHa: potassiumDelta } : {}),
  };
  const syncedSoil =
    Object.keys(appliedPositive).length === 0
      ? field.soil
      : applyNutrientFlux(field.soil, {
          applied: appliedPositive,
          cropUptake: {},
          losses: {},
        });
  const fieldSoil =
    Math.abs(phDelta) > 1e-9
      ? {
          ...syncedSoil,
          ph: Math.max(4.5, Math.min(8.5, syncedSoil.ph + phDelta)),
        }
      : syncedSoil;
  const appended: Record<string, readonly never[]> = {};
  void appended;
  // Per-zone spray/pest truth (annual rate by product, MOA resistance, REI/PHI)
  // is the only source the label gate reads for a zone's annual ceiling, so a
  // zone commit must persist it beside the zone soil (F-02).
  const zoneSpray: Record<string, ZonePlot> = {
    ...(field.zoneSpray ?? {}),
  };
  for (const plot of plots) {
    zoneSpray[plot.id] = plot;
  }
  next = {
    ...next,
    fields: next.fields.map((candidate) =>
      candidate.id === fieldId
        ? {
            ...candidate,
            soil: fieldSoil,
            zoneSoils,
            zoneSpray,
            zoneApplicationLogs: {
              ...zoneApplicationLogs,
              ...Object.fromEntries(
                log.map((entry) => [
                  `${entry.workOrderId}:${entry.zoneId}`,
                  [entry],
                ]),
              ),
            },
          }
        : candidate,
    ),
  };
  return next;
}

/**
 * Zoned lime settlement (F-LP-01): consumes this zone's share of lime
 * inventory, posts the field-tagged `fertilizer`/`inventory` expense once per
 * (order, zone), and stamps `field.lime` on the final zone so the zoned path
 * matches `applyLimeWorkOrder`.
 */
function settleZonedLime(
  state: FarmState,
  order: WorkOrderState,
  zones: readonly ZoneWithCrop[],
  zoneId: string,
  tonsPerAcre: number,
  details: {
    readonly incorporationPlanned: boolean;
    readonly spreaderId: string | undefined;
    readonly completedClock: SimClock;
  },
): FarmState {
  const onceKey = `lime:${order.id}:${zoneId}`;
  if (state.ledger.postings.some((posting) => posting.onceKey === onceKey)) {
    return state;
  }
  const zoneAcres =
    order.zones?.find((zone) => zone.id === zoneId)?.acres ??
    zones.find((zone) => zone.id === zoneId)?.acres ??
    order.acres;
  let remaining = tonsPerAcre * zoneAcres;
  let valueTaken = 0;
  const inventory: FarmState['inventory'][number][] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== 'lime' ||
      lot.unit !== 't' ||
      lot.quantity <= 1e-9 ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    const lotValue =
      lot.quantity <= take + 1e-9
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
    valueTaken += lotValue;
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - lotValue,
      });
    }
  }
  const fieldId = order.fieldId;
  let next: FarmState = state;
  if (valueTaken > 0) {
    const beforeCount = next.ledger.postings.length;
    const ledger = postLedgerEntry(
      next.ledger,
      details.completedClock,
      `Apply lime (${order.id}) ${zoneId}`,
      [
        {
          accountId: 'fertilizer',
          direction: 'debit',
          amountCents: valueTaken,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: valueTaken,
        },
      ],
      onceKey,
    );
    next = {
      ...next,
      inventory,
      ledger: withPostingFieldId(ledger, beforeCount, fieldId),
    };
  } else {
    next = { ...next, inventory };
  }
  const finalZone = (() => {
    if (order.zones !== undefined && order.zones.length > 0) {
      const committed = new Set(order.committedZones ?? []);
      committed.add(zoneId);
      return order.zones.every((zone) => committed.has(zone.id));
    }
    const lastZone = zones[zones.length - 1];
    return lastZone === undefined || lastZone.id === zoneId;
  })();
  if (!finalZone) return next;
  const fields = [...next.fields];
  const fieldIndex = fields.findIndex((candidate) => candidate.id === fieldId);
  const current = fields[fieldIndex];
  if (current === undefined) return next;
  fields[fieldIndex] = {
    ...current,
    lime: {
      status: details.incorporationPlanned
        ? 'incorporated'
        : 'applied_pending_incorporation',
      appliedYearIndex: details.completedClock.yearIndex,
      appliedDay: details.completedClock.day,
      ...(details.spreaderId === undefined
        ? {}
        : { spreaderId: details.spreaderId }),
      ...(details.incorporationPlanned
        ? {}
        : { pendingTonsPerAcre: tonsPerAcre }),
    },
  };
  return { ...next, fields };
}

/**
 * Zoned fertilizer settlement (F-N2/F-N3): consumes this zone's share of the
 * fertilizer inventory, posts the `fertilizer`/`inventory` expense once per
 * (order, zone), and stamps the field-level crop effects (barley protein
 * program, P stratification, prescription marking) on the final zone so the
 * zoned path matches `applyFertilizerWorkOrder`.
 */
function settleZonedFertilizer(
  state: FarmState,
  order: WorkOrderState,
  zones: readonly ZoneWithCrop[],
  zoneId: string,
  productId: string,
  rateLbPerAcre: number,
  details: {
    readonly completedClock: SimClock;
    readonly growthStageAtApplication: SplitNStage | undefined;
    readonly prescriptionIds: readonly string[] | undefined;
  },
): FarmState {
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  const zoneAcres =
    field?.zones?.find((zone) => zone.id === zoneId)?.acres ??
    order.zones?.find((zone) => zone.id === zoneId)?.acres ??
    order.acres;
  const required = Math.round(rateLbPerAcre * zoneAcres);
  let next = state;
  const onceKey = `fertilizer:${order.id}:${zoneId}`;
  if (!state.ledger.postings.some((posting) => posting.onceKey === onceKey)) {
    let remaining = required;
    let valueTaken = 0;
    const inventory: InventoryLotState[] = [];
    for (const lot of state.inventory) {
      if (
        lot.productId !== productId ||
        lot.unit !== 'lb' ||
        remaining <= 1e-9
      ) {
        inventory.push(lot);
        continue;
      }
      const take = Math.min(lot.quantity, remaining);
      remaining -= take;
      const lotValue =
        lot.quantity <= 1e-9
          ? 0
          : lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity);
      valueTaken += lotValue;
      if (lot.quantity - take > 1e-9) {
        inventory.push({
          ...lot,
          quantity: lot.quantity - take,
          valueCents: lot.valueCents - lotValue,
        });
      }
    }
    if (remaining > 1e-7) return state; // booked without stock: priced later, not blocked
    if (valueTaken > 0) {
      const beforeCount = next.ledger.postings.length;
      const ledger = postLedgerEntry(
        next.ledger,
        details.completedClock,
        `Apply ${productId} (${order.id}) ${zoneId}`,
        [
          {
            accountId: 'fertilizer',
            direction: 'debit',
            amountCents: valueTaken,
          },
          {
            accountId: 'inventory',
            direction: 'credit',
            amountCents: valueTaken,
          },
        ],
        onceKey,
      );
      next = {
        ...next,
        inventory,
        ledger: withPostingFieldId(ledger, beforeCount, order.fieldId),
      };
    } else {
      next = { ...next, inventory };
    }
  }
  // Field-level crop effects land once per order on the final zone, matching
  // the whole-field settlement instead of multiplying by the zone count.
  const committedZones = new Set(order.committedZones ?? []);
  committedZones.add(zoneId);
  const finalZone =
    order.zones !== undefined && order.zones.length > 0
      ? order.zones.every((zone) => committedZones.has(zone.id))
      : (() => {
          const lastZone = zones[zones.length - 1];
          return lastZone === undefined || lastZone.id === zoneId;
        })();
  if (!finalZone) return next;
  const fieldIndex = next.fields.findIndex(
    (candidate) => candidate.id === order.fieldId,
  );
  const current = next.fields[fieldIndex];
  if (current === undefined) return next;
  const fieldShare =
    current.acres > 0 ? Math.min(1, order.acres / current.acres) : 0;
  const fieldRate = rateLbPerAcre * fieldShare;
  const isNitrogen = isNitrogenFertilizerProductId(productId);
  const standCropIds = [
    ...(current.cropStand === undefined ? [] : [current.cropStand.cropId]),
    ...(current.zones ?? []).flatMap((zone) =>
      zone.cropStand === undefined ? [] : [zone.cropStand.cropId],
    ),
  ];
  const barleyProgramTarget =
    standCropIds.length === 0 || standCropIds.includes('barley');
  const proteinInputs =
    isNitrogen && barleyProgramTarget
      ? (() => {
          const timing = details.growthStageAtApplication ?? 'pre_plant';
          const priorRaw = current.proteinInputs;
          const prior =
            priorRaw?.yearIndex === undefined ||
            priorRaw.yearIndex === next.clock.yearIndex
              ? priorRaw
              : undefined;
          const soilNSupplyLbAc =
            prior?.soilNSupplyLbAc ??
            Math.round((current.soil.nitrogenKgHa / 1.12085) * 10) / 10;
          const passes = [
            ...(prior?.passes ?? []),
            { rateLbAc: fieldRate, timing },
          ];
          const effectiveN = passes.reduce(
            (total, pass) =>
              total +
              pass.rateLbAc *
                (pass.timing === 'top_dress'
                  ? 1.6
                  : pass.timing === 'side_dress'
                    ? 1.2
                    : 1),
            0,
          );
          return {
            yearIndex: next.clock.yearIndex,
            nitrogenRateLbAc: (prior?.nitrogenRateLbAc ?? 0) + fieldRate,
            ...(details.growthStageAtApplication === undefined
              ? prior?.nitrogenTiming === undefined
                ? {}
                : { nitrogenTiming: prior.nitrogenTiming }
              : { nitrogenTiming: details.growthStageAtApplication }),
            soilNSupplyLbAc,
            proteinPct: barleyProteinPctFromNitrogen({
              nitrogenRateLbAc: effectiveN,
              soilNSupplyLbAc,
            }),
            passes,
          };
        })()
      : undefined;
  const spreadField = {
    ...current,
    ...(productId === 'fertilizer-p2o5'
      ? {
          phosphorusStratification: updatePhosphorusStratification({
            current: current.phosphorusStratification ?? 0.2,
            surfaceApplied: true,
            tillage: false,
          }),
        }
      : {}),
    ...(proteinInputs === undefined ? {} : { proteinInputs }),
  };
  const fields = [...next.fields];
  fields[fieldIndex] = markPrescriptionsApplied(
    spreadField,
    productId,
    details.prescriptionIds,
    details.completedClock,
  );
  return { ...next, fields };
}

/**
 * Spillover producer: feeds `spreadPestZoneToZone` outputs into per-zone
 * pest/disease truth. Deterministic hash draws (no RNG stream) keep
 * `rng-isolation` green; the cap in the kernel prevents chaotic compounding.
 */
export function applySpilloverProducer(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  seed?: string,
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  const zones = field?.zones as ZoneWithCrop[] | undefined;
  if (field === undefined || zones === undefined || zones.length < 2) {
    return state;
  }
  const keyBase = `${seed ?? 'farmbench'}:${fieldId}:${clock.yearIndex}:${clock.day}`;
  const nextZones = zones.map((zone) => {
    let pest = zone.pestLevel ?? 0;
    let disease = zone.diseaseLevel ?? 0;
    for (const other of zones) {
      if (other.id === zone.id) continue;
      const draw = deterministicDraw01(`${keyBase}:${other.id}>${zone.id}`);
      pest = spreadPestZoneToZone({
        fromPressure: other.pestLevel ?? 0,
        toPressure: pest,
        seededDraw01: draw,
        windAlignment01: 0.5,
      });
      const diseaseDraw = deterministicDraw01(
        `${keyBase}:d:${other.id}>${zone.id}`,
      );
      disease = spreadPestZoneToZone({
        fromPressure: other.diseaseLevel ?? 0,
        toPressure: disease,
        seededDraw01: diseaseDraw,
        windAlignment01: 0.5,
      });
    }
    if (
      pest === (zone.pestLevel ?? 0) &&
      disease === (zone.diseaseLevel ?? 0)
    ) {
      return zone;
    }
    return { ...zone, pestLevel: pest, diseaseLevel: disease };
  });
  return writeZones(state, fieldId, nextZones);
}
