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
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import { calibrationOverdue } from './calibration.ts';
import type { SimClock } from './clock.ts';
import {
  clampVarietyGddTarget,
  daysBeforeMaturityForStand,
  estimateHarvestMoisture,
  excessNitrogenHarvestOverlay,
  FALLBACK_SAFE_MOISTURE_PCT,
  fungicideSprayedAtHead,
  HARVEST_BASE_LOSS_PCT,
  harvestDelayDays,
  harvestTestWeightLbPerBu,
  hasOpenContractForCrop,
  potatoBlightProtectantWindow,
  residueKgHaForHarvest,
  resolvedSeedGerminationPct,
  STRAW_HARVEST_RECOVERY_FRACTION,
  STUBBLE_RESIDUE_FRACTION,
  seedLotEstablishmentFactor,
} from './crop-completion.ts';
import {
  completedHarvestSprays,
  harvestBeeHazardFactor,
  harvestPollinationValueFactor,
  harvestShatterFactor,
  maltingBarleyHarvestSettlement,
  sclerotiniaHarvestSettlement,
} from './crop-completion-harvest.ts';
import { settleCropNutrientsAtHarvest } from './crop-nutrients.ts';
import {
  nitrogenRetentionEfficacyForOrder,
  STRAW_BEDDING_CENTS_PER_KG,
  ZERO_NUTRIENT_UPTAKE,
} from './crop-operations.ts';
import {
  canolaShatterPct,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  grainMoistureBandsForCrop,
  grainTestWeightBand,
  harvestQualityOverlay,
  oilseedLbPerBushel,
  potatoBlightTimingAdjustment,
  solanaceousSuccessorPressure,
} from './crop-quality.ts';
import {
  abandonZone,
  harvestZone,
  isZoneHarvestReady,
  isZonePhiBlocked,
  legumeNCreditForCrop,
  plantZone,
  replantZone,
  terminateZoneCover,
  type ZoneWithCrop,
  zoneHarvestYieldPerAcre,
} from './crop-zones.ts';
import {
  type WetHoldingClockFields,
  wetHoldingClockAtHarvest,
} from './drying.ts';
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
  type CombineSettingsInput,
  combineLossFromSettings,
  effectHeaderMismatch,
  isCombineHarvestCrop,
  rockIngestionOutcome,
  SPROUT_NO3_GRADE_PCT,
  SPROUT_SAMPLE_GRADE_PCT,
  sproutDamagePctForHarvest,
} from './harvest.ts';
import { moistureCoupledHarvestLossPct } from './harvest-moisture.ts';
import { upsertHarvestSummary } from './harvest-summary.ts';
import {
  COOLING_REQUIRED_CODE,
  flowerCoolingGate,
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
  pestSettledValueFactor,
  profileForCropState,
} from './pests.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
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
} from './soil.ts';
import { soilGradingQualityFactor } from './soil-grading.ts';
import { latestAvailableSoilTest } from './soil-test.ts';
import { queueZoneCommitDelta } from './spatial/grid-tick.ts';
import {
  applyFertilizerToZones,
  applyLimeToZones,
  applyManureToZones,
  applySprayToZones,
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
  'irrigate_run',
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

function zoneWorkedFraction(
  order: WorkOrderState,
  zoneId: string,
): number | undefined {
  const progress = order.zoneProgress?.[zoneId];
  if (!Number.isFinite(progress) || (progress as number) < 0) return undefined;
  return Math.max(0, Math.min(1, (progress as number) / 100));
}

/** Applies a pen-manure spread plan to live zone soil through the E kernel. */
export function applyPenManureZoneSpread(
  state: FarmState,
  zoneId: string,
  input: Parameters<typeof penManureZoneSpread>[0],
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
    state: writeZonePlots(state, field.id, zones, applied.zones, applied.log),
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
}): ZonedHarvestSettlement {
  const { state, order, field, zone, stand, crop, acres, clock } = input;
  const cropId = stand.cropId;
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
  const harvestMachine = state.machinery.machines.find(
    (machine) => machine.machineId === order.machineId,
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
  const rockOutcome = rockIngestionOutcome({
    trapEngaged:
      order.machineId === 'CONTRACTOR' ||
      ((effectData as { readonly rockTrapEngaged?: boolean } | undefined)
        ?.rockTrapEngaged ??
        harvestMachine?.rockTrap?.engaged ??
        false),
    rockPresent: (field.stoneLoad ?? 0) > 0,
  });
  const isCombine =
    (contractorCombine && isCombineHarvestCrop(cropId)) ||
    (harvestMachine !== undefined &&
      (harvestMachine.equipmentId?.includes('combine') === true ||
        harvestMachine.combineSettings !== undefined ||
        harvestMachine.calibrationDays?.['combine'] !== undefined));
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
  const lodgingPct = lodgingPercentFromWeather({
    windMs: cutWeather.windMs,
    precipMm: cutWeather.precipMm,
    cropId,
    stage: 'mature',
    ...(zoneSoil.nitrogenKgHa === undefined
      ? {}
      : { nitrogenKgHa: zoneSoil.nitrogenKgHa }),
  });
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
              stand.blightPressure ??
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
    rainDamagePct: 0,
    daysBeforeMaturity:
      cropId === 'potato' ? daysBeforeMaturityForStand(stand) : 0,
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
  const harvestSprays = completedHarvestSprays(state, field.id, stand, clock);
  if (cropId === 'winter_wheat' || cropId === 'barley') {
    sprayedAtHead = fungicideSprayedAtHead({
      sprays: harvestSprays,
      ...(stand.predictedFloweringDay === undefined
        ? {}
        : {
            headingOrdinal:
              stand.plantingYear * 365 + stand.predictedFloweringDay,
          }),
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
    });
    diseaseValueFactor = timing.valueFactor;
    diseaseGrade = timing.grade;
    donRiskPct =
      diseasePressure > 0 ? Math.round(diseasePressure * 100) : undefined;
    if (cropId === 'barley') fusariumRejected = timing.grade === 'sample';
  } else if (cropId === 'potato') {
    const blightPressure =
      zonedBlightPressure ?? field.cropQuality?.blightPressure ?? 0;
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
  } else if (cropId === 'dry_bean' || cropId === 'sunflower') {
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
    const candidate = profileForCropState(
      cropId,
      { weeds: 0, insects: 0, disease: diseasePressure },
      {
        ...(stand.stage === undefined ? {} : { stage: stand.stage }),
        ...(field.cropQuality?.settledPestProfileId === undefined
          ? {}
          : { persistedProfileId: field.cropQuality.settledPestProfileId }),
      },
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
  const settlementProfile = profileForCropState(
    cropId,
    { weeds: 0, insects: 0, disease: diseasePressure },
    {
      ...(stand.stage === undefined ? {} : { stage: stand.stage }),
      ...(field.cropQuality?.settledPestProfileId === undefined
        ? {}
        : { persistedProfileId: field.cropQuality.settledPestProfileId }),
    },
  );
  const pestValueFactor =
    settlementProfile === undefined ||
    settlementProfile.kind === 'disease' ||
    diseasePressure <= 0
      ? 1
      : pestSettledValueFactor({
          profile: settlementProfile,
          pressure: diseasePressure,
        });
  // Malting barley and perennial-forage maturity are the two remaining value
  // channels a zoned harvest used to drop. Both reuse the whole-field helpers.
  const zonedSeedLot =
    typeof zone.seedLotId === 'string'
      ? state.inventory.find((lot) => lot.id === zone.seedLotId)?.seedLot
      : undefined;
  const germinationPct = resolvedSeedGerminationPct(zonedSeedLot, clock);
  // Zones carry no separate protein-program seam, so the state-derived soil N
  // supply is the only authority; callers cannot mint a malting premium here.
  const zoneProteinInputs =
    cropId === 'barley' && zoneSoil.nitrogenKgHa !== undefined
      ? {
          nitrogenRateLbAc: 0,
          soilNSupplyLbAc:
            Math.round((zoneSoil.nitrogenKgHa / 1.12085) * 10) / 10,
        }
      : undefined;
  const malting = maltingBarleyHarvestSettlement({
    cropId,
    ...(zoneProteinInputs === undefined
      ? {}
      : { proteinInputs: zoneProteinInputs }),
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
    cropId === 'winter_wheat'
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
  const { harvestedYieldPerAcre } = zoneHarvestYieldPerAcre(stand, {
    daysDelayed,
    combineLossPct,
    fieldLossPct,
  });
  const nutrientSettlement = settleCropNutrientsAtHarvest({
    soil: zoneSoil,
    cropId,
    soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE,
    harvestedYieldPerAcre,
    yieldUnit: stand.yieldUnit,
  });
  const priorCropId =
    zone.priorCropHistory?.at(-1)?.cropId ?? field.fieldHistory?.at(-1)?.cropId;
  const legumeCreditLbAc =
    cropId === 'soybean' && priorCropId !== 'soybean'
      ? (crop?.nitrogen_credit_lb_ac ?? legumeNCreditForCrop(cropId))
      : 0;
  const legumeCreditKgHa = legumeCreditLbAc * 1.12085;
  const isStubbleCrop = crop?.flags.includes('stubble_crop') === true;
  const harvestResidueKgHa = residueKgHaForHarvest(
    cropId,
    harvestedYieldPerAcre,
    stand.yieldUnit,
    isStubbleCrop ? STUBBLE_RESIDUE_FRACTION : undefined,
  );
  const strawKg =
    crop?.flags.includes('straw_yielding') === true
      ? Math.floor(
          (harvestResidueKgHa * acres * STRAW_HARVEST_RECOVERY_FRACTION) /
            2.47105,
        )
      : 0;
  return {
    moisturePct,
    testWeightLbPerBu,
    daysDelayed,
    combineLossPct,
    crackedGrainPct: combineLoss.crackedGrainPct,
    dockageCentsPerUnit,
    fieldLossPct,
    valueFactor,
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
    shatterFactor,
    headerMismatch: effectHeaderMismatch(order.effectData ?? {}),
    harvestResidueKgHa,
    strawKg,
    nutrientSettlement,
    legumeCreditKgHa,
    stoneDockage,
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
): FarmState {
  if (!isFlowerCropId(cropId) || cut === undefined) return state;
  const cutLabour = postFlowerCutLabour(state, {
    cropId,
    yearIndex: clock.yearIndex,
    cut,
    acres: zoneAcres,
    workerId: order.operatorId ?? '',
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
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Flower cut labour (${order.id}) ${cropId}`,
    [
      { accountId: 'labor', direction: 'debit', amountCents: cutLabourCents },
      { accountId: 'cash', direction: 'credit', amountCents: cutLabourCents },
    ],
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
  completedClock: SimClock,
  seed: string | undefined,
): FarmState {
  if (outcome.damageCostCents <= 0 && outcome.downtimeDays <= 0) return state;
  let next = state;
  if (outcome.downtimeDays > 0) {
    const machines = applyHarvestDowntime(
      next.machinery.machines,
      order.machineId,
      completedClock.ticks,
      outcome.downtimeDays,
    );
    if (machines !== next.machinery.machines) {
      next = { ...next, machinery: { ...next.machinery, machines } };
    }
  }
  let ledger = next.ledger;
  let machinery = next.machinery;
  if (outcome.damageCostCents > 0 && isStoneSensitiveCrop(cropId)) {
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
      ledger = postLedgerEntry(
        ledger,
        completedClock,
        `Harvester stone damage (${order.id}) ${field.id}`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: repairCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: repairCents },
        ],
      );
      const lossPct = Math.min(
        6,
        Math.max(1, 2 * Math.max(1, field.stoneLoad ?? 1)),
      );
      machinery = {
        ...machinery,
        machines: machinery.machines.map((machine) =>
          machine.machineId === order.machineId
            ? withRecomputedResale(machine, machine.condition - lossPct)
            : machine,
        ),
      };
    }
  }
  if (outcome.damageCostCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      completedClock,
      `Rock ingestion repair (${order.id}) ${field.id}`,
      [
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
      ],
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

export function applyZoneDECommit(
  state: FarmState,
  order: WorkOrderState,
  zoneId: string,
  completedClock: SimClock,
  crops?: CatalogLike,
  seed?: string,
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
        catalogCrop?.stand_life_years ?? (perennial ? 4 : 1);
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
              catalogCrop.gdd.to_maturity_c_days,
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
                : 1) * seedLotEstablishmentFactor(seedLot, completedClock),
            ),
          );
      const rawTransplantHealthFactor = effectData['transplantHealthFactor'];
      const transplantHealthFactor =
        typeof rawTransplantHealthFactor === 'number'
          ? Math.max(0, Math.min(1, rawTransplantHealthFactor))
          : 1;
      const rawPopulationFactor = effectData['populationFactor'];
      const populationFactor =
        typeof rawPopulationFactor === 'number'
          ? Math.max(
              0,
              Math.min(1, rawPopulationFactor * transplantHealthFactor),
            )
          : undefined;
      const rawTransplantBonusPct = effectData['transplantBonusPct'];
      const transplantBonusPct =
        typeof rawTransplantBonusPct === 'number'
          ? Math.max(0, rawTransplantBonusPct)
          : 0;
      const effectiveSeedQuality = Math.min(
        1,
        seedQuality * (1 + transplantBonusPct / 100),
      );
      const varietyYieldFactor =
        typeof effectData['varietyYieldFactor'] === 'number'
          ? effectData['varietyYieldFactor']
          : undefined;
      const varietyId =
        typeof effectData['varietyId'] === 'string'
          ? effectData['varietyId']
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
                ...(varietyYieldFactor === undefined
                  ? {}
                  : { varietyYieldFactor }),
                ...(isFlowerCropId(cropId) && catalogCrop?.cutting !== undefined
                  ? { cuttingPlan: catalogCrop.cutting }
                  : {}),
                ...(populationFactor === undefined ? {} : { populationFactor }),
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
                ...(varietyYieldFactor === undefined
                  ? {}
                  : { varietyYieldFactor }),
                ...(isFlowerCropId(cropId) && catalogCrop?.cutting !== undefined
                  ? { cuttingPlan: catalogCrop.cutting }
                  : {}),
                ...(populationFactor === undefined ? {} : { populationFactor }),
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
      // Fan-out skip: only ready/unblocked zones harvest; the rest stay.
      if (
        !isZoneHarvestReady(zone, completedClock.day, completedClock.yearIndex)
      ) {
        return state;
      }
      if (
        isZonePhiBlocked(zone, completedClock.day, completedClock.yearIndex)
      ) {
        return state;
      }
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
            daysDelayed: 0,
            yearIndex: completedClock.yearIndex,
            day: completedClock.day,
            harvestMoisturePct: null,
            rainDamagePct: 0,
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
      // Purpose: a zoned flower cut must honour the same serviceable-cooler
      // gate as the whole-field cut so no path can mint a bunch lot without
      // cooling. Owner: zone harvest commit. Sync: mirror the whole-field
      // queueing branch (`applyFlowerHarvestCompletion`).
      if (isFlowerCropId(cropId)) {
        const cooling = flowerCoolingGate(state);
        if (!cooling.ok) {
          return {
            ...state,
            workOrders: state.workOrders.map((candidate) =>
              candidate.id === order.id
                ? {
                    ...candidate,
                    status: 'queued' as const,
                    machineId: null,
                    operatorId: null,
                    pausedReason: COOLING_REQUIRED_CODE,
                    pausedDay: completedClock.day,
                    pausedYearIndex: completedClock.yearIndex,
                  }
                : candidate,
            ),
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-${COOLING_REQUIRED_CODE}-${order.id}-${zoneId}-${completedClock.yearIndex}-${completedClock.day}`,
                  state.notices,
                ),
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: COOLING_REQUIRED_CODE,
                message:
                  `Harvest ${order.id} on ${field.id} zone ${zoneId} needs a ` +
                  `serviceable flower cooler; ${cooling.data.reason}; ` +
                  'order queued with the zone stand intact',
                enablingTool: cooling.data.enablingTool,
              },
            ],
          };
        }
      }
      // Purpose: the zoned D/E commit must settle the same harvest surface as
      // the whole-field path (moisture, grade, sprout, DON, combine, contract,
      // storage, straw, nutrient export) from this zone's own stand and acres.
      // Owner: zone harvest commit. Flow behaviour stays on its overlay branch.
      try {
        const settlement =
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
                ...(seed === undefined ? {} : { seed }),
              });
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
            : settlement.legumeCreditKgHa > 0
              ? // Bank the legume credit half nitrate / half ammonium so the
                // soil invariant nitrogen = nitrate + ammonium still holds.
                {
                  ...applyNutrients(settlement.nutrientSettlement.soil, {
                    nitrogenKgHa: settlement.legumeCreditKgHa,
                  }),
                  nitrateNitrogenKgHa:
                    (settlement.nutrientSettlement.soil.nitrateNitrogenKgHa ??
                      0) +
                    settlement.legumeCreditKgHa * 0.5,
                  ammoniumNitrogenKgHa:
                    (settlement.nutrientSettlement.soil.ammoniumNitrogenKgHa ??
                      0) +
                    settlement.legumeCreditKgHa * 0.5,
                }
              : settlement.nutrientSettlement.soil;
        const withResidue: FarmState = {
          ...next,
          fields: next.fields.map((candidate) =>
            candidate.id === field.id
              ? {
                  ...candidate,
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
                }
              : candidate,
          ),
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
          }),
        };
        if (settlement !== undefined) {
          next = settleZonedRockIngestion(
            next,
            order,
            field,
            cropId,
            settlement.rockOutcome,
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
        );
      } catch (error) {
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (harvest): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'terminate_cover': {
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined || zone.cropStand === undefined) return state;
      const cropId = zone.cropStand.cropId;
      const terminated =
        cropId === 'cover_mix'
          ? terminateZoneCover(zones, zoneId)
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
        const spread = applyPenManureZoneSpread(next, zoneId, {
          speciesId,
          head,
          housing:
            (effectData['housing'] as 'confined' | 'range') ?? 'confined',
          storageDays,
          fieldId: field.id,
          workOrderId: order.id,
          targetZoneIds: [zoneId],
          targetAcres:
            order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 0,
          fieldAcres: field.acres,
          applicationMethod:
            applicationMethod as PenSpreadPlan['spreadInput']['applicationMethod'],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          ...(typeof effectData['workedFraction'] === 'number'
            ? { workedFraction: effectData['workedFraction'] as number }
            : {}),
          ...(groundFrozen === undefined ? {} : { groundFrozen }),
          ...(groundSaturated === undefined ? {} : { groundSaturated }),
          ...(snowCoverCm === undefined ? {} : { snowCoverCm }),
          ...(effectNumber('distanceToWaterM') === undefined
            ? {}
            : { distanceToWaterM: effectNumber('distanceToWaterM') as number }),
          ...(effectNumber('distanceToWellM') === undefined
            ? {}
            : { distanceToWellM: effectNumber('distanceToWellM') as number }),
          ...(effectNumber('distanceToHouseM') === undefined
            ? {}
            : { distanceToHouseM: effectNumber('distanceToHouseM') as number }),
          ...(effectNumber('hoursToIncorporation') === undefined
            ? {}
            : {
                hoursToIncorporation: effectNumber(
                  'hoursToIncorporation',
                ) as number,
              }),
        });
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
        const workedFraction = zoneWorkedFraction(order, zoneId);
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
        next = writeZonePlots(next, field.id, zones, limed, log);
        return applySpilloverProducer(next, field.id, completedClock, seed);
      }
      const productId = effectData['productId'] as string;
      const rateLbPerAcre = effectData['rateLbPerAcre'] as number;
      if (!Number.isFinite(rateLbPerAcre) || rateLbPerAcre <= 0) return state;
      // Nitrogen products use the E kernel; unknown products still book.
      const plots = toZonePlots(field, zones);
      const workedFraction = zoneWorkedFraction(order, zoneId);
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
      try {
        const { zones: fed, log } = applyFertilizerToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          productId: productId as never,
          rateLbPerAcre,
          targetZoneIds: [zoneId],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          nitrogenEfficacy,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        next = writeZonePlots(next, field.id, zones, fed, log);
        next = consumeFertilizer(next, productId, rateLbPerAcre, zoneId, order);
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
      const workedFraction = zoneWorkedFraction(order, zoneId);
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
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
      next = writeZonePlots(next, field.id, zones, sprayed, sprayLog);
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
      next = consumeSpray(next, productId, rateLPerAcre, zoneId, order);
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'irrigate_run': {
      if (effectData?.kind !== 'irrigate_field') return state;
      const mm = effectData['mm'] as number;
      if (!Number.isFinite(mm) || mm <= 0) return state;
      const target = next.fields.find(
        (candidateField) => candidateField.id === field.id,
      );
      if (target === undefined) return state;
      const zoneSoils = target.zoneSoils ?? {};
      const prior = zoneSoils[zoneId] ?? target.soil;
      const watered = {
        ...prior,
        waterMm: (prior.waterMm ?? 0) + mm,
        saturation: Math.max(
          0,
          Math.min(1, (prior.saturation ?? 0) + mm / 100),
        ),
      };
      next = {
        ...next,
        fields: next.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                zoneSoils: {
                  ...(candidate.zoneSoils ?? {}),
                  [zoneId]: watered,
                },
              }
            : candidate,
        ),
      };
      return applySpilloverProducer(next, field.id, completedClock, seed);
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
): void {
  if (field.gridRef === undefined) return;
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
      queueZoneCommitDelta(delta);
    }
  }
  for (const entry of log) {
    if (entry.kind !== 'spray') continue;
    const label = CROP_PROTECTION_LABELS[entry.productId];
    if (label === undefined || !(label.maxRateLPerAcre > 0)) continue;
    const applied = entry.depositLPerAcre ?? entry.ratePerAcre;
    if (!(applied > 0)) continue;
    queueZoneCommitDelta({
      fieldId,
      zoneId: entry.zoneId,
      sprayDeposit: applied / label.maxRateLPerAcre,
    });
  }
}

/** Writes E-kernel plot truth back to zone soils/spray maps + audit log. */
function writeZonePlots(
  state: FarmState,
  fieldId: string,
  zones: readonly ZoneWithCrop[],
  plots: readonly ZonePlot[],
  log: readonly ZoneApplicationLogEntry[],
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
  queueZoneRasterDeltas(field, fieldId, plots, log);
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
  next = {
    ...next,
    fields: next.fields.map((candidate) =>
      candidate.id === fieldId
        ? {
            ...candidate,
            soil: fieldSoil,
            zoneSoils,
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

function consumeFertilizer(
  state: FarmState,
  productId: string,
  rateLbPerAcre: number,
  zoneId: string,
  order: WorkOrderState,
): FarmState {
  const zoneAcres = order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 1;
  const required = rateLbPerAcre * zoneAcres;
  let remaining = required;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (lot.productId !== productId || lot.unit !== 'lb' || remaining <= 1e-9) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    const valueTaken =
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }
  if (remaining > 1e-7) return state; // booked without stock: priced later, not blocked
  return { ...state, inventory };
}

function consumeSpray(
  state: FarmState,
  productId: string,
  rateLPerAcre: number,
  zoneId: string,
  order: WorkOrderState,
): FarmState {
  const zoneAcres = order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 1;
  const required = rateLPerAcre * zoneAcres;
  let remaining = required;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (lot.productId !== productId || lot.unit !== 'L' || remaining <= 1e-9) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    const valueTaken =
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }
  if (remaining > 1e-7) return state;
  return { ...state, inventory };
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
