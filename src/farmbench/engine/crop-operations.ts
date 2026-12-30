/** Applies crop lifecycle and fertilizer work-order effects. */

import coverMixCatalog from '../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import { TICKS_PER_CROP_YEAR } from '../core/calendar.ts';
import { recordFallbackWarning } from '../core/fallback-warnings.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import {
  CROP_PROTECTION_LABELS,
  crossFieldResistanceUplift,
  firstTankMixConflict,
  hasRecentScouting,
  isRowCrop,
  mechanicalSeedbankAfter,
  reiUntilTickFromHours,
  resistanceStampAfterPass,
  scoutingEfficacyFactor,
  sprayerCoverageFactor,
  subLabelRateOutcome,
  tankMixAntagonismEfficacyFactor,
  weedPassTimingOutcome,
  weedStageFromSeedbank,
  weedToolDecision,
  weedToolForOrder,
} from './application-constraints.ts';
import { coloniesForagingField } from './bees.ts';
import {
  calibrationOverdue,
  sprayerAppliedRateErrorPct,
  sprayerOverapplyPct,
} from './calibration.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { applyHaulWorkOrder } from './crop-haul.ts';
import {
  applySprayDriftComplaints,
  applyTileRepairCompletion,
  markPrescriptionsApplied,
  sprayCoverageEfficacy,
  sprayRainWashoffFactor,
} from './crop-interventions.ts';
import { barleyProteinPctFromNitrogen } from './crop-nutrients.ts';
import { dynamicWaterFilledPoreSpace } from './crop-zones.ts';
import {
  fertilizerNutrientApplication,
  isNitrogenFertilizerProductId,
  nitrogenRetentionForApplication,
} from './fertilizer.ts';
import {
  hasHistoryRecordForCropYear,
  withFieldHistoryOncePerCropYear,
} from './field-history.ts';
import {
  applyForageWorkOrderCompletion,
  type ForageWorkOrderQuality,
} from './forage.ts';
import {
  applyStructureConstruction,
  CONSTRUCT_CONDITION_GAIN_PCT,
} from './infrastructure-assets.ts';
import { terminateIntercrop } from './intercropping.ts';
import { postLedgerEntry, SOIL_SERVICE_CREDIT_MEMO } from './ledger.ts';
import { machineWorkRateFactor } from './machinery.ts';
import type { CropNutrientAmounts } from './nutrient-demand.ts';
import {
  type SplitNStage,
  splitNitrogenEfficacy,
  ureaIncorporationEfficacy,
} from './nutrient-timing.ts';
import {
  COVER_MIX_FULL_BIOMASS_KG_HA,
  type CropStand,
  coverMixBiomassKgHa,
} from './phenology.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  acidificationPhDelta,
  applyLime,
  applyNutrients,
  compactionUplift,
  coverCropNitrogenCredit,
  type ResidueFate,
  residueFateCreditForBiomass,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
  updatePhosphorusStratification,
  withOrganicMatter,
} from './soil.ts';
import {
  SPRAY_OVER_RATE_TRIGGER,
  sprayDamageForDeposit,
} from './spatial-nutrients-spray-health.ts';
import {
  priceSprayStopBreach,
  sprayTicketDriftMultiplier,
  weatherForSprayStop,
} from './spray-ticket-terms.ts';
import {
  hygieneFor,
  pollinatorNoticeActive,
  recordContamination,
  recordSprayResidue,
  sprayEfficacyMultiplier,
} from './sprayer-hygiene.ts';
import type { FieldState } from './state/field-state.ts';
import { TILL_SETTINGS_DEFAULTS } from './state/foundation-seams.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { tillagePolicyFor } from './tillage-policy.ts';
import { ROLL_WINDOW_DAYS } from './timing-curves.ts';
import {
  type DailyWeather,
  dailyWeather,
  driftDepositionFactor,
  driftSetbackDistanceM,
  fieldLocationFromId,
  fieldWeather,
  fieldWeatherProfileForField,
} from './weather.ts';

// @lat: [[crop-operations#Crop operations#Operation handlers]]
/** Shared zero nutrient uptake constant used across crop operations calculations. */
export const ZERO_NUTRIENT_UPTAKE: CropNutrientAmounts = {
  nitrogenKgHa: 0,
  phosphorusKgHa: 0,
  potassiumKgHa: 0,
};
/** Provisional straw-bedding price (cents/kg); mirrors products/bedding.json. */
export const STRAW_BEDDING_CENTS_PER_KG = 12;

export const CULTIVATOR_DEPTH_SEEDBED_FACTOR = 0.8;

/** Provisional cost per rebook hour when a spray works through a stop cutoff. */
const SPRAY_STOP_HOURLY_COST_CENTS = 1500;

/** Minimum field residue (kg/ha) required to run the baler. Provisional. */
export const MIN_BALE_RESIDUE_KG_HA = 300;

export const CRUST_MAX_NIGHT_LOSS_PCT = 5;
export const CRUST_MIN_PRIOR_SURVIVAL_SHARE = 0.25;
export const CRUST_MAX_RECOVERY_RATIO = 1.25;

/** Provisional resistance-to-efficacy share for one stamped weed pass (estimate/low). */
export const WEED_RESISTANCE_EFFICACY_SHARE = 0.5;
/** Provisional stamp threshold that opens a scouting observation (estimate/low). */
export const WEED_RESISTANCE_OBSERVATION_THRESHOLD = 0.2;
/** Caller resistance labels that never set a stamp and are echoed as ignored. */
export const WEED_RESISTANCE_CALLER_KEYS: readonly string[] = [
  'moa',
  'modeOfAction',
  'resistance',
  'resistanceFactor',
  'resistanceLabel',
];

/** Persisted per-field resistance stamp written by one completed weed pass. */
export interface WeedResistanceStamp {
  readonly factor: number;
  readonly mode: 'weeder' | 'hoe';
  readonly sameModeStreak: number;
  readonly orderId: string;
  readonly machineId?: string;
  readonly yearIndex: number;
  readonly day: number;
}

declare module './state/field-state.ts' {
  interface FieldState {
    readonly weedResistance?: WeedResistanceStamp;
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    readonly ignoredArgs?: readonly string[];
  }
}

/**
 * Resolves one weed completion against the persisted field and machine truth.
 * Purpose: the same uncleaned machine carries resistance to the next field;
 * adjacency alone moves nothing. Repeated same-mode passes accrue through the
 * bounded helper, a rotated mode starts clean, and the caller's resistance
 * labels are echoed but never applied. Provisional magnitudes (estimate/low).
 */
function weedResistanceForOrder(
  state: FarmState,
  fields: readonly FieldState[],
  field: FieldState,
  order: WorkOrderState,
  tool: 'weeder' | 'hoe',
  completedClock: SimClock,
):
  | {
      readonly stamp: WeedResistanceStamp;
      readonly ignoredArgs: readonly string[];
    }
  | undefined {
  const prior = field.weedResistance;
  if (prior?.orderId === order.id) return undefined;
  const callerInput = order.effectData as
    | Readonly<Record<string, unknown>>
    | undefined;
  const ignoredArgs = WEED_RESISTANCE_CALLER_KEYS.filter(
    (key) => callerInput?.[key] !== undefined,
  );
  const mode = tool === 'hoe' ? 'hoe' : 'weeder';
  const machineId = order.lastMachineId ?? order.machineId ?? undefined;
  const sameMode =
    prior !== undefined &&
    prior.mode === mode &&
    prior.yearIndex === completedClock.yearIndex;
  const streak = sameMode && prior !== undefined ? prior.sameModeStreak + 1 : 1;
  const accrued =
    sameMode && prior !== undefined
      ? resistanceStampAfterPass(prior.factor, streak)
      : 0;
  const hygiene = hygieneFor(state);
  const cleanout = hygiene?.machines.find(
    (machine) => machine.machineId === machineId,
  );
  const cleanoutOrdinal =
    cleanout?.lastCleanoutYearIndex !== undefined &&
    cleanout.lastCleanoutDay !== undefined
      ? cropOrdinal(cleanout.lastCleanoutYearIndex, cleanout.lastCleanoutDay)
      : Number.NEGATIVE_INFINITY;
  const carrier = fields.find(
    (candidate) =>
      candidate.id !== field.id &&
      candidate.weedResistance !== undefined &&
      machineId !== undefined &&
      candidate.weedResistance.machineId === machineId &&
      candidate.weedResistance.orderId !== order.id &&
      cropOrdinal(
        candidate.weedResistance.yearIndex,
        candidate.weedResistance.day,
      ) > cleanoutOrdinal,
  );
  const uplift =
    carrier?.weedResistance === undefined
      ? 0
      : crossFieldResistanceUplift(carrier.weedResistance.factor, true);
  const factor =
    Math.round(Math.max(0, Math.min(1, accrued + uplift)) * 1000) / 1000;
  return {
    stamp: {
      factor,
      mode,
      sameModeStreak: streak,
      orderId: order.id,
      ...(machineId === undefined ? {} : { machineId }),
      yearIndex: completedClock.yearIndex,
      day: completedClock.day,
    },
    ignoredArgs,
  };
}

export interface CrustLossAccumulator {
  readonly lossPct: number;
  readonly rain48hMm: number;
  readonly lossPosted: boolean;
  readonly lastLossDay?: number;
  readonly lastLossYearIndex?: number;
  readonly lastLossTick?: number;
  readonly lossCount: number;
}

type CrustStandState = CropStand & {
  readonly crustLossPosted?: boolean;
  readonly crustLastLossDay?: number;
  readonly crustLastLossYearIndex?: number;
  readonly crustLastLossTick?: number;
  readonly crustLossCount?: number;
};

export function crustLossAccumulatorFor(
  stand: CropStand | undefined,
): CrustLossAccumulator {
  const stored = stand as CrustStandState | undefined;
  const lossPct = Math.max(
    0,
    Math.min(100, Math.round((stand?.crustLossPct ?? 0) * 100) / 100),
  );
  return {
    lossPct,
    rain48hMm: Math.max(0, stand?.crustRain48hMm ?? 0),
    lossPosted: stored?.crustLossPosted === true || lossPct > 0,
    ...(stored?.crustLastLossDay === undefined
      ? {}
      : { lastLossDay: stored.crustLastLossDay }),
    ...(stored?.crustLastLossYearIndex === undefined
      ? {}
      : { lastLossYearIndex: stored.crustLastLossYearIndex }),
    ...(stored?.crustLastLossTick === undefined
      ? {}
      : { lastLossTick: stored.crustLastLossTick }),
    lossCount: Math.max(0, stored?.crustLossCount ?? (lossPct > 0 ? 1 : 0)),
  };
}

export function crustIncidentView(accumulator: CrustLossAccumulator): {
  readonly lossPosted: boolean;
  readonly lastLossDay?: number;
  readonly lastLossYearIndex?: number;
  readonly lossCount: number;
  readonly lossPct: number;
} {
  return {
    lossPosted: accumulator.lossPosted,
    ...(accumulator.lastLossDay === undefined
      ? {}
      : { lastLossDay: accumulator.lastLossDay }),
    ...(accumulator.lastLossYearIndex === undefined
      ? {}
      : { lastLossYearIndex: accumulator.lastLossYearIndex }),
    lossCount: accumulator.lossCount,
    lossPct: accumulator.lossPct,
  };
}

export function advanceCrustLossAccumulator(
  accumulator: CrustLossAccumulator,
  input: {
    readonly day: number;
    readonly yearIndex: number;
    readonly tick: number;
    readonly rainMm: number;
    readonly breaksCrust: boolean;
  },
): CrustLossAccumulator {
  if (accumulator.lastLossTick === input.tick) return accumulator;
  const rainMm = Math.max(0, input.rainMm);
  const rain48hMm =
    Math.round(
      Math.max(
        0,
        (input.breaksCrust
          ? accumulator.rain48hMm * 0.5
          : accumulator.rain48hMm + rainMm) * 1000,
      ),
    ) / 1000;
  const nightLossPct = Math.min(
    CRUST_MAX_NIGHT_LOSS_PCT,
    Math.round(rainMm * 100) / 100,
  );
  const lossPct = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (input.breaksCrust
          ? accumulator.lossPct * 0.5
          : accumulator.lossPct + nightLossPct) * 100,
      ) / 100,
    ),
  );
  const posted = !input.breaksCrust && nightLossPct > 0;
  return {
    lossPct,
    rain48hMm,
    lossPosted: accumulator.lossPosted || posted,
    lossCount: accumulator.lossCount + (posted ? 1 : 0),
    lastLossTick: input.tick,
    ...(posted
      ? { lastLossDay: input.day, lastLossYearIndex: input.yearIndex }
      : {
          ...(accumulator.lastLossDay === undefined
            ? {}
            : { lastLossDay: accumulator.lastLossDay }),
          ...(accumulator.lastLossYearIndex === undefined
            ? {}
            : { lastLossYearIndex: accumulator.lastLossYearIndex }),
        }),
  };
}

/** Crop-year ordinal for cross-season pass ordering. */
export function cropOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/**
 * Machine physics for a work order: effect fields first, then the bound
 * implement's stamped configure, then the power unit's. Factory-option weight on
 * an implement prices compaction even when the order binds the tractor, and the
 * optional `conditionFactor` is the implement's own work-rate band.
 */
export function machinePhysicsForOrder(
  state: FarmState,
  order: WorkOrderState,
): {
  readonly implementWeightKg?: number;
  readonly tyrePressureKpa?: number;
  readonly trafficLaneId?: string;
  readonly conditionFactor?: number;
} {
  const effect = order.effectData;
  const effectPhysics =
    effect !== undefined && 'implementWeightKg' in effect
      ? (effect as {
          readonly implementWeightKg?: number;
          readonly tyrePressureKpa?: number;
          readonly trafficLaneId?: string;
        })
      : {};
  const machine =
    order.machineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === order.machineId,
        );
  const attachment =
    order.configuredAttachmentId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) =>
            candidate.equipmentId === order.configuredAttachmentId ||
            candidate.machineId === order.configuredAttachmentId,
        );
  const configure = attachment?.configure ?? machine?.configure;
  return {
    ...(effectPhysics.implementWeightKg !== undefined
      ? { implementWeightKg: effectPhysics.implementWeightKg }
      : configure?.implementWeightKg !== undefined
        ? { implementWeightKg: configure.implementWeightKg }
        : {}),
    ...(effectPhysics.tyrePressureKpa !== undefined
      ? { tyrePressureKpa: effectPhysics.tyrePressureKpa }
      : configure?.tyrePressureKpa !== undefined
        ? { tyrePressureKpa: configure.tyrePressureKpa }
        : {}),
    ...(effectPhysics.trafficLaneId !== undefined
      ? { trafficLaneId: effectPhysics.trafficLaneId }
      : configure?.trafficLaneId !== undefined
        ? { trafficLaneId: configure.trafficLaneId }
        : {}),
    // An attached implement's own condition governs its soil work; the power
    // unit's condition only moves the tractor. Absent an attachment, legacy
    // callers keep their byte-for-byte result (factor 1).
    ...(attachment !== undefined
      ? { conditionFactor: machineWorkRateFactor(attachment.condition) }
      : {}),
  };
}

/**
 * Compaction after a machine pass. Live water-filled pore space drives both
 * the uplift and the flat wet base, so a field wet by stored water (but not by
 * static saturation) is still charged, and a dry field is not over-charged by
 * a stale saturation fraction.
 */
export function compactionAfterPass(input: {
  readonly soil: {
    readonly waterMm: number;
    readonly saturation: number;
    readonly fieldCapacityMm?: number;
    readonly wiltingPointMm?: number;
  };
  readonly compaction: number;
  readonly physics: {
    readonly implementWeightKg?: number;
    readonly tyrePressureKpa?: number;
    readonly trafficLaneId?: string;
  };
}): { readonly wetBase: number; readonly uplift: number } {
  const wfps = dynamicWaterFilledPoreSpace(input.soil);
  const capacity = input.soil.fieldCapacityMm;
  const wilting = input.soil.wiltingPointMm;
  const span =
    capacity !== undefined && wilting !== undefined ? capacity - wilting : 0;
  // Prefer the plant-available fraction the trafficability gate already uses,
  // so a saturated field is charged compaction on the same basis as the gate;
  // fall back to live WFPS for callers that pass only water/saturation.
  const pawFraction =
    span > 0 && wilting !== undefined
      ? Math.max(0, Math.min(1, (input.soil.waterMm - wilting) / span))
      : undefined;
  const wetness = pawFraction ?? wfps;
  const wet = wetness >= TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION;
  return {
    wetBase: wet ? input.compaction + 0.15 : input.compaction,
    uplift: compactionUplift({
      ...input.physics,
      saturation: input.soil.saturation,
      // One reachable wetness basis drives both the wet base and the uplift.
      waterFilledPoreSpace: wetness,
    }),
  };
}

/**
 * Combined nitrogen retention for a fertilize order: the booking-persisted
 * factor times split-N and urea-incorporation efficacy. Shared by the
 * whole-field and per-zone commit paths so both credit the same nitrogen.
 */
export interface NitrogenRetentionBreakdown {
  readonly retentionFactor: number;
  readonly splitNitrogenEfficacyFactor: number;
  readonly ureaIncorporationEfficacyFactor: number;
  readonly persistedRetentionFactor: number;
}

/**
 * Full retention breakdown for a fertilize order: booking-persisted factor
 * times split-N and urea-incorporation efficacy. Shared by the commit paths
 * and the order response so the effective delivered N is not hidden (F08).
 */
export function nitrogenRetentionBreakdownForOrder(input: {
  readonly state: FarmState;
  readonly order: WorkOrderState;
  readonly productId: string;
  readonly growthStageAtApplication?: SplitNStage | undefined;
  readonly incorporationPlanned?: boolean | undefined;
  readonly nitrogenForm?: string | undefined;
  readonly persistedRetentionFactor?: number | undefined;
}): NitrogenRetentionBreakdown {
  const isNitrogen = isNitrogenFertilizerProductId(input.productId);
  // Untagged N passes are treated as pre-plant rather than bypassing the
  // single-pass loss; only completed applications in this crop year count.
  const currentStage = input.growthStageAtApplication ?? 'pre_plant';
  const yearStartTick = input.state.clock.yearIndex * TICKS_PER_CROP_YEAR;
  const priorStages = input.state.workOrders
    .filter(
      (past) =>
        past.id !== input.order.id &&
        past.fieldId === input.order.fieldId &&
        past.status === 'complete' &&
        past.effectData?.kind === 'fertilize_soil' &&
        isNitrogenFertilizerProductId(past.effectData.productId) &&
        (past.lastProgressTick ?? past.createdTick) >= yearStartTick &&
        (past.lastProgressTick ?? past.createdTick) <
          yearStartTick + TICKS_PER_CROP_YEAR,
    )
    .map((past) =>
      past.effectData?.kind === 'fertilize_soil'
        ? (past.effectData.growthStageAtApplication ?? 'pre_plant')
        : 'pre_plant',
    );
  const splitEfficacy = isNitrogen
    ? splitNitrogenEfficacy([...priorStages, currentStage]).efficacyFactor
    : 1;
  const incorporationEfficacy =
    isNitrogen && input.incorporationPlanned === false
      ? ureaIncorporationEfficacy({
          form: input.nitrogenForm ?? 'urea',
          incorporationPlanned: false,
          rainMmBeforeIncorporation: 0,
        }).efficacyFactor
      : 1;
  const persistedRetentionFactor = input.persistedRetentionFactor ?? 1;
  const retentionFactor = nitrogenRetentionForApplication({
    ...(input.persistedRetentionFactor === undefined
      ? {}
      : { persistedRetentionFactor: input.persistedRetentionFactor }),
    splitNitrogenEfficacyFactor: splitEfficacy,
    ureaIncorporationEfficacyFactor: incorporationEfficacy,
  });
  return {
    retentionFactor,
    splitNitrogenEfficacyFactor: splitEfficacy,
    ureaIncorporationEfficacyFactor: incorporationEfficacy,
    persistedRetentionFactor,
  };
}

export function nitrogenRetentionEfficacyForOrder(input: {
  readonly state: FarmState;
  readonly order: WorkOrderState;
  readonly productId: string;
  readonly growthStageAtApplication?: SplitNStage | undefined;
  readonly incorporationPlanned?: boolean | undefined;
  readonly nitrogenForm?: string | undefined;
  readonly persistedRetentionFactor?: number | undefined;
}): number {
  return nitrogenRetentionBreakdownForOrder(input).retentionFactor;
}

/** Applies fertilizer, consumes its inventory, and recognizes its expense. */
export function applyFertilizerWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'fertilize_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  if (
    order.operation !== 'fertilize' ||
    !Number.isFinite(effectData.rateLbPerAcre) ||
    effectData.rateLbPerAcre <= 0 ||
    order.acres <= 0
  ) {
    throw new TypeError(`fertilizer work order ${order.id} is invalid`);
  }
  const fieldIndex = state.fields.findIndex(
    (candidateField) => candidateField.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || order.acres > field.acres) {
    throw new TypeError(
      `fertilizer work order ${order.id} references an invalid field area`,
    );
  }
  const quantityLb = effectData.rateLbPerAcre * order.acres;
  const consumed = consumeFertilizerInventory(
    state,
    effectData.productId,
    quantityLb,
    order.id,
  );
  const isNitrogen = isNitrogenFertilizerProductId(effectData.productId);
  // Untagged N passes are treated as pre-plant for the barley protein program.
  const currentStage = effectData.growthStageAtApplication ?? 'pre_plant';
  const nitrogenRetention = nitrogenRetentionEfficacyForOrder({
    state,
    order,
    productId: effectData.productId,
    growthStageAtApplication: effectData.growthStageAtApplication,
    incorporationPlanned: effectData.incorporationPlanned,
    nitrogenForm: effectData.nitrogenForm,
    persistedRetentionFactor: effectData.nitrogenRetentionFactor,
  });
  const baseApplication = fertilizerNutrientApplication(
    effectData.productId,
    effectData.rateLbPerAcre,
    order.acres / field.acres,
    nitrogenRetention,
  );
  const soil = applyNutrients(field.soil, baseApplication);
  // Synthetic nitrogen acidifies: heavy N programs drift pH down over the
  // years until lime is needed. Provisional rate; floor at 4.5.
  const acidified =
    isNitrogenFertilizerProductId(effectData.productId) && soil.ph > 4.5
      ? {
          ...soil,
          ph: Math.max(
            4.5,
            soil.ph -
              acidificationPhDelta(
                effectData.rateLbPerAcre * (order.acres / field.acres),
              ),
          ),
        }
      : soil;
  const ledger =
    consumed.valueCents === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Apply ${effectData.productId} (${order.id})`,
          [
            {
              accountId: 'fertilizer',
              direction: 'debit',
              amountCents: consumed.valueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: consumed.valueCents,
            },
          ],
        );
  const fields = [...state.fields];
  // N→protein link: accumulate the barley N program across passes so a split
  // application is scored on the whole cheque (persisted protein is the
  // malting gate at harvest). Timing uplifts must match
  // barleyProteinPctFromNitrogen so a summed program equals a single
  // application.
  const proteinInputs =
    isNitrogen && field.cropStand?.cropId === 'barley'
      ? (() => {
          const timing = currentStage ?? 'pre_plant';
          const prior = field.proteinInputs;
          // Reuse the first pass's soil supply so later split passes do not
          // count the same fertilizer twice through a rising soil N pool.
          const soilNSupplyLbAc =
            prior?.soilNSupplyLbAc ??
            Math.round((field.soil.nitrogenKgHa / 1.12085) * 10) / 10;
          const passes = [
            ...(prior?.passes ?? []),
            { rateLbAc: effectData.rateLbPerAcre, timing },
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
            nitrogenRateLbAc:
              (prior?.nitrogenRateLbAc ?? 0) + effectData.rateLbPerAcre,
            ...(currentStage === undefined
              ? prior?.nitrogenTiming === undefined
                ? {}
                : { nitrogenTiming: prior.nitrogenTiming }
              : { nitrogenTiming: currentStage }),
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
    ...field,
    soil: acidified,
    ...(effectData.productId === 'fertilizer-p2o5'
      ? {
          phosphorusStratification: updatePhosphorusStratification({
            current: field.phosphorusStratification ?? 0.2,
            surfaceApplied: true,
            tillage: false,
          }),
        }
      : {}),
    ...(proteinInputs === undefined ? {} : { proteinInputs }),
  };
  fields[fieldIndex] = markPrescriptionsApplied(
    spreadField,
    effectData.productId,
    effectData.prescriptionIds,
    completedClock,
  );
  return { ...state, fields, inventory: consumed.inventory, ledger };
}

/** Applies lime, consumes its inventory, and recognizes its expense. */
export function applyLimeWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'lime_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || order.acres > field.acres) {
    throw new TypeError(
      `lime work order ${order.id} references an invalid field area`,
    );
  }
  const tons = effectData.tonsPerAcre * order.acres;
  let remaining = tons;
  let valueTaken = 0;
  const inventory: InventoryLotState[] = [];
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
    valueTaken +=
      lot.quantity <= take + 1e-9
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents:
          lot.valueCents -
          (lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity)),
      });
    }
  }
  if (remaining > 1e-7) {
    throw new TypeError(
      `lime work order ${order.id} exceeded reserved inventory by ${remaining} t`,
    );
  }
  // Lime incorporation: surface-applied lime without an incorporation pass
  // earns only ~30% of the pH correction now and waits pending; the tillage
  // pass takes full credit. Consumed tonnage is `tonsPerAcre * order.acres`,
  // so the pH response scales to the treated share, not every acre.
  const treatedShare = order.acres / field.acres;
  const pendingIncorporation = effectData.incorporationPlanned === false;
  const appliedRate = effectData.tonsPerAcre * treatedShare;
  const soil =
    appliedRate <= 0
      ? field.soil
      : applyLime(
          field.soil,
          pendingIncorporation ? appliedRate * 0.3 : appliedRate,
        );
  const ledger =
    valueTaken === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Apply lime (${order.id})`,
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
        );
  const fields = [...state.fields];
  // Lime incorporation lifecycle: surface-applied lime without a planned
  // incorporation pass waits pending; incorporated lime takes full credit.
  fields[fieldIndex] = {
    ...field,
    soil,
    lime: {
      status:
        effectData.incorporationPlanned === false
          ? 'applied_pending_incorporation'
          : 'incorporated',
      appliedYearIndex: completedClock.yearIndex,
      appliedDay: completedClock.day,
      ...(effectData.spreaderId === undefined
        ? {}
        : { spreaderId: effectData.spreaderId }),
    },
  };
  return { ...state, fields, inventory, ledger };
}

/** Consumes available fertilizer lots in order, preserving remaining book value. */
function consumeFertilizerInventory(
  state: FarmState,
  productId: string,
  requiredQuantityLb: number,
  orderId: string,
): { readonly inventory: FarmState['inventory']; readonly valueCents: number } {
  let remainingQuantityLb = requiredQuantityLb;
  let consumedValueCents = 0;
  const inventory: FarmState['inventory'][number][] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== productId ||
      lot.unit !== 'lb' ||
      lot.quantity <= 1e-9 ||
      remainingQuantityLb <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }

    const consumesEntireLot = remainingQuantityLb >= lot.quantity - 1e-9;
    const quantityTaken = consumesEntireLot
      ? lot.quantity
      : Math.min(lot.quantity, remainingQuantityLb);
    const valueTaken = consumesEntireLot
      ? lot.valueCents
      : Math.round((lot.valueCents * quantityTaken) / lot.quantity);
    remainingQuantityLb = Math.max(0, remainingQuantityLb - quantityTaken);
    consumedValueCents += valueTaken;
    const quantityRemaining = lot.quantity - quantityTaken;
    if (quantityRemaining > 1e-9) {
      inventory.push({
        ...lot,
        quantity: quantityRemaining,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }

  if (remainingQuantityLb > 1e-7) {
    throw new TypeError(
      `fertilizer work order ${orderId} exceeded reserved inventory by ${remainingQuantityLb} lb`,
    );
  }
  return { inventory, valueCents: consumedValueCents };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
/**
 * Field weather authority for spray decisions: regional weather composed with
 * the field's own microclimate. Booking label checks and settlement must both
 * read this rather than the regional series.
 */
export function sprayDecisionWeather(
  field: FarmState['fields'][number],
  seed: string,
  day: number,
): DailyWeather {
  return fieldWeather(
    dailyWeather(seed, day),
    seed,
    field.id,
    day,
    fieldWeatherProfileForField(field),
  );
}

/** Consumes spray inventory when a spray order completes; efficacy is read from completed orders by agronomy. */
function applySprayWorkOrderCore(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'spray_field' }
  >,
  completedClock: SimClock,
  seed?: string,
  sprayStandingMultiplier?: number,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  if (fieldIndex < 0) return state;
  // An overdue sprayer deposits more chemistry than the ticket booked. The
  // extra chemical bill is posted by the machinery night pass; this applies the
  // same state-derived over-rate to crop damage, carryover and resistance so
  // the booked rate and the deposited rate cannot disagree.
  const boundMachineId = order.lastMachineId ?? order.machineId;
  const boundMachine =
    boundMachineId === null || boundMachineId === undefined
      ? undefined
      : state.machinery.machines.find(
          (machine) => machine.machineId === boundMachineId,
        );
  const stampedOverapplyPct =
    effectData.overapplyPct === undefined
      ? undefined
      : Math.max(0, effectData.overapplyPct);
  const appliedRateLPerAcre =
    stampedOverapplyPct !== undefined
      ? effectData.rateLPerAcre * (1 + stampedOverapplyPct)
      : boundMachine !== undefined &&
          calibrationOverdue(
            'sprayer',
            boundMachine.calibrationDays?.['sprayer'],
            cropOrdinal(completedClock.yearIndex, completedClock.day),
          )
        ? effectData.rateLPerAcre *
          (1 +
            sprayerAppliedRateErrorPct({
              targetRateLbPerAcre: effectData.rateLPerAcre,
              actualRateLbPerAcre:
                effectData.rateLPerAcre * (1 + sprayerOverapplyPct(true)),
            }))
        : effectData.rateLPerAcre;
  const quantityL = Math.max(0, Math.round(appliedRateLPerAcre * order.acres));
  let remaining = quantityL;
  let valueTaken = 0;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== effectData.productId ||
      lot.unit !== 'L' ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    valueTaken +=
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents:
          lot.valueCents -
          (lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity)),
      });
    }
  }
  const standingMultiplier = Math.max(0, sprayStandingMultiplier ?? 1);
  const pricedHandlingCents = Math.round(valueTaken * standingMultiplier);
  const standingDeltaCents = pricedHandlingCents - valueTaken;
  // The pass can deposit more than the lots on hand cover (calibration
  // over-application). The consumed lots price the excess; the booking stamp is
  // the fallback when no lot was consumed. The shortfall becomes a payable so
  // the applied chemistry is never free and the ledger stays balanced.
  const takenL = quantityL - remaining;
  const shortfallUnitCents =
    takenL > 1e-9
      ? valueTaken / takenL
      : (effectData.sprayUnitValueCentsPerL ?? 0);
  const shortfallCents =
    remaining > 1e-9 ? Math.round(remaining * shortfallUnitCents) : 0;
  const ledger =
    valueTaken === 0 && shortfallCents === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Spray ${effectData.productId} (${order.id})`,
          [
            {
              accountId: 'crop_protection',
              direction: 'debit',
              amountCents: pricedHandlingCents + shortfallCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: valueTaken,
            },
            ...(shortfallCents > 0
              ? [
                  {
                    accountId: 'accounts_payable' as const,
                    direction: 'credit' as const,
                    amountCents: shortfallCents,
                  },
                ]
              : []),
            ...(standingDeltaCents > 0
              ? [
                  {
                    accountId: 'cash',
                    direction: 'credit' as const,
                    amountCents: standingDeltaCents,
                  },
                ]
              : standingDeltaCents < 0
                ? [
                    {
                      accountId: 'cash',
                      direction: 'debit' as const,
                      amountCents: -standingDeltaCents,
                    },
                  ]
                : []),
          ],
        );
  const fields = state.fields.map((field, index) => {
    if (index !== fieldIndex) return field;
    // Over-rate phytotoxicity: beyond 1.5x the label rate, tissue burns
    // proportionally to the excess (cap 0.5). Free will, priced.
    const label = CROP_PROTECTION_LABELS[effectData.productId];
    const overRate =
      label === undefined ? 1 : appliedRateLPerAcre / label.maxRateLPerAcre;
    const priorRates =
      field.sprayRateYearIndex === completedClock.yearIndex
        ? (field.sprayRateByProduct ?? {})
        : {};
    const plantBackDays = label?.plantBackDays ?? 0;
    const plantBackTarget =
      completedClock.day + plantBackDays > 365
        ? {
            day: completedClock.day + plantBackDays - 365,
            year: completedClock.yearIndex + 1,
          }
        : {
            day: completedClock.day + plantBackDays,
            year: completedClock.yearIndex,
          };
    // Sub-label dosing: shaving the rate trains resistance, weakens control
    // and forces a full re-spray. Keep over-rate burn where it already was.
    const subLabel =
      label === undefined
        ? {
            underDosed: false,
            efficacyFactor: 1,
            resistanceIncrement: 0,
            needsRetreatment: false,
          }
        : subLabelRateOutcome(appliedRateLPerAcre, label.maxRateLPerAcre);
    // Streaky coverage from the sprayer setup turns into per-field efficacy
    // loss; drift geometry steals deposit off target via the same helpers the
    // label checker uses. Blind sprays without recent scouting waste chemistry.
    const setupFactor = sprayerCoverageFactor({
      nozzleId: effectData.nozzleId,
      pressurePsi: effectData.pressurePsi,
      boomHeightM: effectData.boomHeightM,
      waterVolumeLPerAc: effectData.waterVolumeLPerAc,
    });
    const scouted = hasRecentScouting(
      field.scoutingHistory,
      completedClock.yearIndex,
      completedClock.day,
    );
    const scoutingFactor = scoutingEfficacyFactor(scouted);
    // Drift-geometry deposit loss: off-target drift measured through the same
    // deposition helper the complaint path uses reduces retained deposit.
    // A downwind target at 2x the label buffer estimates what leaves the swath.
    let driftFactor = 0;
    try {
      const local = sprayDecisionWeather(
        field,
        seed ?? 'farmbench',
        completedClock.day,
      );
      const labelBufferM = driftSetbackDistanceM({
        baseBufferM: label?.bufferM ?? 0,
        windMs: local.windMs,
      });
      const sourceM = fieldLocationFromId(field.id);
      const distM = Math.max(100, labelBufferM * 2);
      const rad = (local.windDirectionDeg * Math.PI) / 180;
      const targetM = {
        xM: sourceM.xM + Math.sin(rad) * distM,
        yM: sourceM.yM + Math.cos(rad) * distM,
      };
      driftFactor = driftDepositionFactor({
        windMs: local.windMs,
        windDirectionDeg: local.windDirectionDeg,
        sourceM,
        targetM,
        bufferM: labelBufferM,
        maxDistanceM: Math.max(2000, distM * 2),
      });
    } catch (error) {
      driftFactor = 0;
      recordFallbackWarning({
        code: 'SPRAY_DRIFT_FALLBACK',
        source: 'engine/crop-operations.ts',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    const stockEfficacy = sprayEfficacyMultiplier(
      state,
      effectData.productId,
      order.fieldId,
      completedClock,
      boundMachineId ?? undefined,
    );
    const pollinatorCovered = pollinatorNoticeActive(
      state,
      order.fieldId,
      completedClock,
      order.id,
    );
    const bloomWithoutNotice =
      coloniesForagingField(state, order.fieldId) &&
      field.cropStand?.stage === 'flowering' &&
      !pollinatorCovered;
    // Post-application rain inside the rainfast window washes the product off;
    // the published helper is the one authority for that share.
    const washoffFactor = sprayRainWashoffFactor({
      seed: seed ?? 'farmbench',
      fieldId: field.id,
      day: completedClock.day,
      rainfastHours: label?.rainfastHours ?? 6,
      profile: fieldWeatherProfileForField(field),
    });
    // An antagonistic tank mix loses efficacy; the published helpers are the
    // one authority for the conflict and its multiplier.
    const tankMixConflict = firstTankMixConflict(
      effectData.productId,
      effectData.tankMixIds,
    );
    const efficacyFactor = sprayCoverageEfficacy({
      baseEfficacy:
        stockEfficacy *
        (bloomWithoutNotice ? 0.9 : 1) *
        tankMixAntagonismEfficacyFactor(tankMixConflict !== null),
      setupFactor,
      driftFactor,
      scoutingFactor,
      subLabelFactor: subLabel.efficacyFactor ?? 1,
      washoffFactor,
    });
    const resistanceBump =
      (subLabel.resistanceIncrement ?? 0) + (efficacyFactor < 0.85 ? 0.05 : 0);
    // Extra selections count as extra completed passes for the resistance
    // model in agronomy (sprayApplications * 0.05, cap 0.5).
    const resistancePasses = resistanceBump > 0 ? 1 : 0;
    // Weed-ladder pricing: spraying large/control-failure weeds works but
    // carries a yield/cleanup penalty — the cheapest-effective-tool wedge.
    // Small weeds suit the free mechanical weeder; large weeds cost chemical
    // plus escapes.
    const preSprayStage = weedStageFromSeedbank(field.weedSeedbank ?? 0.15);
    const isHerbicide = effectData.productId
      .toLowerCase()
      .includes('herbicide');
    const largeWeedPenalty =
      preSprayStage === 'large' && isHerbicide ? 0.08 : 0;
    // REI block: the field closes to people for the label interval. Dispatch
    // inside the window needs supervisor override with logged consent.
    const reiHours = 12;
    const reiUntilTick = reiUntilTickFromHours(completedClock.ticks, reiHours);
    const reiUntilDay = completedClock.day + (reiHours > 6 ? 1 : 0);
    const broadSpectrumInsecticide = effectData.productId
      .toLowerCase()
      .startsWith('insecticide-');
    const survivingBeneficials = broadSpectrumInsecticide
      ? (field.beneficials ?? []).filter(
          (release) =>
            release.releasedYearIndex !== completedClock.yearIndex ||
            release.untilDay < completedClock.day,
        )
      : (field.beneficials ?? []);
    return {
      ...field,
      sprayApplications: (field.sprayApplications ?? 0) + 1 + resistancePasses,
      sprayRateYearIndex: completedClock.yearIndex,
      sprayRateByProduct: {
        ...priorRates,
        [effectData.productId]:
          (priorRates[effectData.productId] ?? 0) + appliedRateLPerAcre,
      },
      ...(survivingBeneficials.length >= (field.beneficials ?? []).length
        ? {}
        : { beneficials: survivingBeneficials }),
      ...(broadSpectrumInsecticide && field.greenhouseClimate !== undefined
        ? {
            greenhouseClimate: {
              ...field.greenhouseClimate,
              beneficialReleases: 0,
              beneficialReleaseRecords: [],
            },
          }
        : {}),
      rei: {
        untilTick: reiUntilTick,
        untilDay: reiUntilDay > 365 ? reiUntilDay - 365 : reiUntilDay,
        untilYearIndex:
          reiUntilDay > 365
            ? completedClock.yearIndex + 1
            : completedClock.yearIndex,
      },
      ...(plantBackDays > 0
        ? {
            plantBackUntilDay: Math.max(
              plantBackTarget.day,
              field.plantBackUntilDay ?? 0,
            ),
            plantBackUntilYear: Math.max(
              plantBackTarget.year,
              field.plantBackUntilYear ?? 0,
            ),
            plantBackAppliedDay: completedClock.day,
            plantBackAppliedYear: completedClock.yearIndex,
            plantBackRequiredDays: Math.max(
              plantBackDays,
              field.plantBackRequiredDays ?? 0,
            ),
          }
        : {}),
      ...(label === undefined
        ? {}
        : {
            herbicideCarryover: Math.min(
              1,
              (field.herbicideCarryover ?? 0) +
                (appliedRateLPerAcre / label.maxRateLPerAcre) * 0.25 +
                (subLabel.underDosed ? 0.1 : 0),
            ),
          }),
      ...(overRate <= SPRAY_OVER_RATE_TRIGGER && largeWeedPenalty <= 0
        ? {}
        : {
            sprayDamage: sprayDamageForDeposit({
              depositLPerAcre: appliedRateLPerAcre,
              labelMaxRateLPerAcre: label?.maxRateLPerAcre,
              ...(field.sprayDamage === undefined
                ? {}
                : { priorDamage: field.sprayDamage }),
              largeWeedPenalty,
            }),
          }),
      // Under-dosed and streaky sprays leave the seedbank standing: the
      // escape compounds instead of clearing, so retreatment is forced.
      // Large-weed herbicide passes also leave escapes even at full rate.
      ...(subLabel.underDosed || efficacyFactor < 0.85
        ? {
            weedSeedbank: Math.min(
              1,
              (field.weedSeedbank ?? 0.15) + 0.08 * (1 - efficacyFactor + 0.5),
            ),
          }
        : preSprayStage === 'large' && isHerbicide
          ? {
              weedSeedbank: Math.min(
                1,
                Math.max(
                  0.35,
                  (field.weedSeedbank ?? 0.15) * (1 - 0.3 * efficacyFactor),
                ),
              ),
            }
          : isHerbicide
            ? {
                weedSeedbank: Math.max(
                  0,
                  (field.weedSeedbank ?? 0.15) * (1 - 0.5 * efficacyFactor),
                ),
              }
            : {}),
    };
  });
  const sprayedField = fields[fieldIndex];
  if (sprayedField === undefined) {
    return { ...state, inventory, ledger, fields };
  }
  // Ticket precision halves/quarters drift odds, and a wind-scaled setback
  // governs both efficacy and complaints. A worked-through stop cutoff is
  // priced through the existing violation/complaint path plus a real rebook
  // debit, so breaching a rain/wind cutoff is never score-neutral.
  const ticketMultiplier = sprayTicketDriftMultiplier({
    fieldId: order.fieldId,
    effectData,
  });
  const stopWeather =
    seed === undefined
      ? undefined
      : weatherForSprayStop({
          seed,
          fieldId: order.fieldId,
          day: completedClock.day,
          profile: fieldWeatherProfileForField(sprayedField),
        });
  const stopPricing = priceSprayStopBreach({
    state: { ...state, inventory, ledger, fields },
    order,
    field: sprayedField,
    effectData,
    completedClock,
    seed,
    ...(stopWeather === undefined ? {} : { weather: stopWeather }),
    driftMultiplier: ticketMultiplier,
  });
  const stopPenaltyCents = stopPricing.breached
    ? stopPricing.stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS
    : 0;
  let priced = stopPricing.breached
    ? stopPricing.state
    : applySprayDriftComplaints(
        { ...state, inventory, ledger, fields },
        order,
        sprayedField,
        effectData,
        completedClock,
        seed,
        ticketMultiplier,
      );
  if (stopPricing.breached) {
    const noticeId = `NOTICE-SPRAY-STOP-BREACH-${order.id}`;
    if (!priced.notices.some((notice) => notice.id === noticeId)) {
      priced = {
        ...priced,
        notices: [
          ...priced.notices,
          {
            id: noticeId,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'SPRAY_STOP_BREACH',
            message: `Spray ${order.id} worked through ${stopPricing.reasons.join(', ')} cutoff on ${order.fieldId}`,
          },
        ],
      };
    }
    const stopLedger = postLedgerEntry(
      priced.ledger,
      completedClock,
      `Spray stop breach rebook (${order.id})`,
      [
        {
          accountId: 'crop_protection',
          direction: 'debit',
          amountCents: stopPenaltyCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: stopPenaltyCents,
        },
      ],
    );
    priced = {
      ...priced,
      ledger: stopLedger,
      finance: {
        ...priced.finance,
        cashCents: priced.finance.cashCents - stopPenaltyCents,
      },
    };
  }
  const drifted = priced;
  // Expired-stock violation: the booking gate blocks by default, but a
  // supervisor override still applies expired chemistry — the label violation
  // is recorded at completion instead of silently clearing.
  if (effectData.expiredStockOverride === true) {
    const flagged = recordViolation(drifted, {
      kind: 'spray_label',
      fieldId: order.fieldId,
    });
    const noticeId = `NOTICE-EXPIRED-STOCK-${order.id}`;
    if (flagged.notices.some((notice) => notice.id === noticeId))
      return flagged;
    return {
      ...flagged,
      notices: [
        ...flagged.notices,
        {
          id: noticeId,
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'EXPIRED_STOCK_APPLIED',
          message: `Expired product applied on ${order.fieldId} under supervisor override`,
        },
      ],
    };
  }
  return drifted;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Spray tools and settlement]]
/**
 * Settles a spray order, then writes cross-load residue on a registered
 * sprayer. Runs without the hygiene seam are unchanged.
 */
export function applySprayWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'spray_field' }
  >,
  completedClock: SimClock,
  seed?: string,
  sprayStandingMultiplier?: number,
): FarmState {
  const settled = applySprayWorkOrderCore(
    state,
    order,
    effectData,
    completedClock,
    seed,
    sprayStandingMultiplier ?? order.sprayStandingMultiplier,
  );
  const bookedMachineId = (effectData as { sprayerMachineId?: string })
    .sprayerMachineId;
  // The implement bound at activation is the sprayer when the effect did not
  // stamp one, so residue and contamination target the unit that applied the
  // load instead of the power unit.
  const machineId =
    bookedMachineId ?? order.configuredAttachmentId ?? order.machineId;
  const contaminated =
    effectData.uncleanOverride === true
      ? recordContamination(
          settled,
          order.fieldId,
          completedClock,
          seed ?? 'farmbench',
          machineId ?? undefined,
        )
      : settled;
  if (machineId === null || machineId === undefined || machineId.length === 0) {
    return contaminated;
  }
  return recordSprayResidue(
    contaminated,
    machineId,
    effectData.productId,
    completedClock,
  );
}

/** Applies crop-specific consequences when a planting or harvest order completes. */

/**
 * Applies non-crop work-order consequences when tillage, residue, weed, or
 * hauling orders complete. Previously these operations burned fuel and wear
 * with zero field effect; they now move residue mass, clear failed stands,
 * and relocate grain to elevator storage.
 */
/** Banks cover nitrogen through the invariant-preserving nutrient flux. */
function applyCoverTerminationNitrogen(
  soil: FarmState['fields'][number]['soil'],
  nitrogenKgHa: number,
): FarmState['fields'][number]['soil'] {
  return nitrogenKgHa > 0 ? applyNutrients(soil, { nitrogenKgHa }) : soil;
}

/**
 * Cover-mix economics from the catalog row, not from a caller label.
 * Purpose: single authority for the N and soil-service credits used by both
 * whole-field and zoned termination. Owner: catalog/data/crops/cover_mix.json;
 * Sync: provenance stays `estimate`/`low` in that row, so these remain
 * provisional until the crop is calibrated.
 */
const COVER_MIX_NITROGEN_CREDIT_LB_AC =
  coverMixCatalog.nitrogen_credit_lb_ac ?? 0;
const COVER_MIX_SERVICE_CREDIT_CENTS_AC =
  coverMixCatalog.soil_service_credit_cents_ac ?? 0;

/** Acre-weighted soil N credit from the zones a terminate order targets. */
function zonedCoverTerminationNitrogenKgHa(
  field: FarmState['fields'][number],
  order: WorkOrderState,
  clock: SimClock,
): number {
  const targetIds =
    order.zones?.map((zone) => zone.id) ??
    (order.zoneId === undefined ? undefined : [order.zoneId]);
  const zones = (field.zones ?? []).filter(
    (zone) => targetIds === undefined || targetIds.includes(zone.id),
  );
  if (zones.length === 0 || !(field.acres > 0)) return 0;
  let weightedCredit = 0;
  let creditedAcres = 0;
  for (const zone of zones) {
    if (!(zone.acres > 0)) continue;
    const creditLbAc =
      zone.standStatus === 'terminated'
        ? (zone.priorCropHistory ?? []).find(
            (entry) =>
              entry.cropId === 'cover_mix' &&
              entry.yearIndex === clock.yearIndex,
          )?.yieldPerAcre
        : zone.cropStand?.cropId === 'cover_mix'
          ? COVER_MIX_NITROGEN_CREDIT_LB_AC
          : undefined;
    if (creditLbAc === undefined || creditLbAc <= 0) continue;
    weightedCredit += creditLbAc * 1.12085 * zone.acres;
    creditedAcres += zone.acres;
  }
  return creditedAcres <= 0
    ? 0
    : Math.round((weightedCredit / field.acres) * 100) / 100;
}

/** Terminating a cover crop returns biomass N and residue to the field. */
function applyCoverTermination(
  state: FarmState,
  order: WorkOrderState,
  fieldIndex: number,
  completedClock: SimClock,
  residueFate?: ResidueFate,
): FarmState {
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const stand = field.cropStand;
  const wholeFieldCover =
    stand !== undefined &&
    (stand.cropId === 'cover_mix' || stand.cropId === 'alfalfa');
  const isCoverMix = stand !== undefined && stand.cropId === 'cover_mix';
  const zonedCredit = wholeFieldCover
    ? 0
    : zonedCoverTerminationNitrogenKgHa(field, order, completedClock);
  if (!wholeFieldCover && zonedCredit <= 0) return state;
  // Standing cover biomass comes from the stand's own accumulated thermal
  // time (or the nightly accumulator), never from unrelated prior residue.
  const biomassKgHa = isCoverMix
    ? Math.max(
        0,
        Math.min(
          COVER_MIX_FULL_BIOMASS_KG_HA,
          field.forageKgHa ?? coverMixBiomassKgHa(stand),
        ),
      )
    : wholeFieldCover
      ? Math.max(0, field.forageKgHa ?? field.residueKgHa ?? 0)
      : 0;
  const biomassFraction =
    isCoverMix && COVER_MIX_FULL_BIOMASS_KG_HA > 0
      ? Math.max(0, Math.min(1, biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA))
      : 0;
  const residueCredit =
    residueFate === undefined
      ? undefined
      : residueFateCreditForBiomass(biomassKgHa, residueFate);
  const nitrogenKgHa = isCoverMix
    ? Math.round(COVER_MIX_NITROGEN_CREDIT_LB_AC * 1.12085 * biomassFraction)
    : wholeFieldCover
      ? (residueCredit?.nitrogenCreditKgHa ??
        coverCropNitrogenCredit(biomassKgHa))
      : zonedCredit;
  const { cropStand: _removed, ...rest } = field;
  void _removed;
  const coverCreditAlreadyPosted = hasHistoryRecordForCropYear(
    field.fieldHistory,
    'cover_mix',
    completedClock.yearIndex,
  );
  const creditedField = isCoverMix
    ? withFieldHistoryOncePerCropYear(
        rest,
        'cover_mix',
        completedClock.yearIndex,
        Math.round(COVER_MIX_NITROGEN_CREDIT_LB_AC * biomassFraction),
      )
    : rest;
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...creditedField,
    soil: applyCoverTerminationNitrogen(field.soil, nitrogenKgHa),
    residueKgHa: Math.round(
      (field.residueKgHa ?? 0) +
        (wholeFieldCover ? biomassKgHa * 0.6 : zonedCredit * 20),
    ),
    ...(wholeFieldCover
      ? {
          weedSeedbank:
            (field.weedSeedbank ?? 0.15) *
            (residueCredit?.weedSeedbankFactor ?? 0.85),
        }
      : {}),
  };
  let next: FarmState = { ...state, fields };
  // The one-time 5,000¢/ac ecological service posts to cash/other_income
  // once per field-year. The field watermark blocks duplicate terminations
  // and repeated phase/year settlement from re-posting the headline credit.
  if (
    isCoverMix &&
    COVER_MIX_SERVICE_CREDIT_CENTS_AC > 0 &&
    !coverCreditAlreadyPosted
  ) {
    const creditCents = Math.round(
      COVER_MIX_SERVICE_CREDIT_CENTS_AC * field.acres,
    );
    const cashCents = state.finance.cashCents + creditCents;
    if (
      Number.isSafeInteger(creditCents) &&
      creditCents > 0 &&
      Number.isSafeInteger(cashCents)
    ) {
      const ledger = postLedgerEntry(
        state.ledger,
        completedClock,
        `${SOIL_SERVICE_CREDIT_MEMO}: ${field.id} year ${completedClock.yearIndex}`,
        [
          {
            accountId: 'cash',
            direction: 'debit' as const,
            amountCents: creditCents,
          },
          {
            accountId: 'other_income',
            direction: 'credit' as const,
            amountCents: creditCents,
          },
        ],
      );
      const marked = fields[fieldIndex];
      if (marked !== undefined) {
        fields[fieldIndex] = {
          ...marked,
          serviceCreditPostedYearIndex: completedClock.yearIndex,
        };
      }
      next = {
        ...state,
        fields,
        ledger,
        finance: { ...state.finance, cashCents },
      };
    }
  }
  return next;
}

/**
 * Seedbed quality from a cultivation pass. Owner: crop-operations (the till
 * completion is the sole writer of the seedbed seam). Sync: depth is cm in
 * 0..20 and passes in 1..3; a 10 cm single pass is a fair seedbed (0.5), a
 * 20 cm three-pass job is the ceiling (1). Planting reads this only for the
 * same crop year via `seedbedYearIndex`.
 */
export function tillPassQuality(depthCm: number, passes: number): number {
  const depth = Math.max(0, Math.min(20, depthCm)) / 20;
  const passFactor = 0.7 + 0.15 * (Math.max(1, Math.min(3, passes)) - 1);
  return Math.round(Math.min(1, depth * passFactor) * 10_000) / 10_000;
}

/** Weed-seedbank multiplier for a till pass; deeper/multiple passes cut more. */
export function tillWeedMultiplier(depthCm: number, passes: number): number {
  const quality = tillPassQuality(depthCm, passes);
  return Math.round(Math.max(0.6, 0.97 - quality * 0.07) * 10_000) / 10_000;
}

// @lat: [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]]
export function applyFieldOperationCompletion(
  state: FarmState,
  order: WorkOrderState,
  completedClock: SimClock,
  seed = 'farmbench',
  forageQuality?: ForageWorkOrderQuality,
  residueFate?: ResidueFate,
): FarmState {
  const effectData = order.effectData;
  if (order.operation === 'construct') {
    if (effectData?.kind !== 'construct_structure') return state;
    return applyStructureConstruction(state, {
      structureId: effectData.structureId,
      conditionGain: effectData.conditionGain ?? CONSTRUCT_CONDITION_GAIN_PCT,
      machineId: order.lastMachineId ?? order.machineId,
      workOrderId: order.id,
      clock: completedClock,
    }).state;
  }
  if (effectData?.kind === 'haul_grain') {
    return applyHaulWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData?.kind === 'repair_tile') {
    return applyTileRepairCompletion(state, order, effectData, completedClock);
  }
  if (order.operation === 'terminate_cover') {
    const covered = applyCoverTermination(
      state,
      order,
      state.fields.findIndex((field) => field.id === order.fieldId),
      completedClock,
      residueFate,
    );
    const coverField = covered.fields.find(
      (field) => field.id === order.fieldId,
    );
    if (
      coverField?.intercrop !== undefined &&
      coverField.intercrop.terminatedYearIndex === undefined
    ) {
      const ended = terminateIntercrop(covered, order.fieldId, completedClock);
      return ended.ok && ended.state !== undefined ? ended.state : covered;
    }
    return covered;
  }
  if (
    order.effectData?.kind === 'forage_field' &&
    (order.operation === 'mow_forage' ||
      order.operation === 'rake_forage' ||
      order.operation === 'bale_forage')
  ) {
    return applyForageWorkOrderCompletion(
      state,
      order,
      order.effectData,
      completedClock,
      seed,
      forageQuality,
    );
  }
  if (
    order.operation !== 'till' &&
    order.operation !== 'mulch' &&
    order.operation !== 'roll' &&
    order.operation !== 'weed' &&
    order.operation !== 'stone_pick' &&
    order.operation !== 'bale_straw'
  ) {
    return state;
  }
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const fields = [...state.fields];
  if (order.operation === 'weed') {
    // B4.2 ladder: the tool is read from the bound attachment when present,
    // else the cheapest effective default. Small weeds suit the weeder,
    // medium row-crop weeds suit the hoe, large weeds need herbicide.
    const tool: 'weeder' | 'hoe' | 'herbicide' = weedToolForOrder(state, order);
    const cropId = field.cropStand?.cropId ?? 'corn';
    const stage = weedStageFromSeedbank(field.weedSeedbank ?? 0.15);
    const decision = weedToolDecision({ tool, stage, cropId });
    const rowSpacingM = field.zones?.find(
      (zone) => zone.rowSpacingM !== undefined,
    )?.rowSpacingM;
    const operatorSkill =
      order.operatorId == null || order.operatorId === 'W-owner'
        ? undefined
        : state.labour?.workers.find((worker) => worker.id === order.operatorId)
            ?.skill;
    const timing = weedPassTimingOutcome({
      ...(field.cropStand?.stage === undefined
        ? {}
        : { cropStage: field.cropStand.stage }),
      ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
      ...(operatorSkill === undefined ? {} : { operatorSkill }),
    });
    const resistance = weedResistanceForOrder(
      state,
      state.fields,
      field,
      order,
      tool,
      completedClock,
    );
    const stamp = resistance?.stamp;
    const stampPatch = stamp === undefined ? {} : { weedResistance: stamp };
    const efficacyShare =
      stamp === undefined
        ? 1
        : 1 - stamp.factor * WEED_RESISTANCE_EFFICACY_SHARE;
    const notice =
      stamp !== undefined &&
      (stamp.factor >= WEED_RESISTANCE_OBSERVATION_THRESHOLD ||
        (resistance?.ignoredArgs.length ?? 0) > 0)
        ? {
            id: uniqueNoticeId(
              `NOTICE-WEED-RESISTANCE-${order.id}`,
              state.notices,
            ),
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'WEED_RESISTANCE_STAMPED',
            enablingTool: 'manage_sprayer clean',
            ignoredArgs: resistance?.ignoredArgs ?? [],
            message:
              `Weed pass ${order.id} on ${field.id} stamped ${stamp.mode} resistance ` +
              `${stamp.factor.toFixed(3)} (streak ${stamp.sameModeStreak}); ` +
              'uncleaned shared equipment carries resistance, adjacency alone does not. ' +
              'Use manage_sprayer clean before switching fields.',
          }
        : undefined;
    const withNotice = (next: FarmState): FarmState =>
      notice === undefined ||
      next.notices.some((entry) => entry.id === notice.id)
        ? next
        : { ...next, notices: [...next.notices, notice] };
    const tightRows =
      rowSpacingM !== undefined &&
      Number.isFinite(rowSpacingM) &&
      rowSpacingM < 0.3;
    let extraNotice:
      | {
          id: string;
          day: number;
          yearIndex: number;
          phase: SimClock['phase'];
          code: string;
          message: string;
          enablingTool?: string;
        }
      | undefined;
    if (!decision.allowed) {
      extraNotice = {
        id: uniqueNoticeId(`NOTICE-WEED-REJECTED-${order.id}`, state.notices),
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
        phase: completedClock.phase,
        code: decision.code ?? 'WEED_TOOL_REJECTED',
        enablingTool: 'spray_field',
        message:
          `${decision.detail} on ${field.id}; seed spread and stand damage booked - ` +
          'use spray_field for chemical control',
      };
    } else if (timing.injuryPct > 0) {
      const bookedInjury = Math.min(
        0.5,
        Math.max(0, field.sprayDamage ?? 0) + timing.injuryPct,
      );
      extraNotice = {
        id: uniqueNoticeId(`NOTICE-WEED-INJURY-${order.id}`, state.notices),
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
        phase: completedClock.phase,
        code: 'WEED_PASS_INJURY',
        enablingTool: timing.lowSkill ? 'train_worker' : 'manage_work_windows',
        message:
          `Weed pass ${order.id} on ${field.id} injured the stand ` +
          `(spray damage now ${bookedInjury.toFixed(2)}) from ` +
          `${[
            ...(timing.lateCanopy ? ['late canopy'] : []),
            ...(timing.lowSkill ? ['low operator skill'] : []),
            ...(tightRows ? ['tight rows'] : []),
          ].join(', ')}; ` +
          (timing.lowSkill
            ? 'train the operator or use a gentler implement'
            : 'plan the pass earlier in the season'),
      };
    }
    const withExtraNotice = (next: FarmState): FarmState =>
      extraNotice === undefined ||
      next.notices.some((entry) => entry.id === extraNotice.id)
        ? next
        : { ...next, notices: [...next.notices, extraNotice] };
    if (!decision.allowed) {
      // Oversized weeds or hoe on broadcast: the pass spreads seed and
      // damages the stand (yield penalty via sprayDamage-like compaction).
      fields[fieldIndex] = {
        ...field,
        weedSeedbank: mechanicalSeedbankAfter(
          field.weedSeedbank ?? 0.15,
          0,
          true,
        ),
        sprayDamage: Math.min(
          0.5,
          Math.max(0, field.sprayDamage ?? 0) +
            (tool === 'hoe' && !isRowCrop(cropId) ? 0.15 : 0.08),
        ),
        ...stampPatch,
      };
      return withExtraNotice(withNotice({ ...state, fields }));
    }
    fields[fieldIndex] = {
      ...field,
      weedSeedbank: mechanicalSeedbankAfter(
        field.weedSeedbank ?? 0.15,
        decision.efficacy * timing.efficacyFactor * efficacyShare,
        false,
      ),
      ...(timing.injuryPct > 0
        ? {
            sprayDamage: Math.min(
              0.5,
              Math.max(0, field.sprayDamage ?? 0) + timing.injuryPct,
            ),
          }
        : {}),
      ...stampPatch,
    };
    return withExtraNotice(withNotice({ ...state, fields }));
  }
  if (order.operation === 'till') {
    // lane-aware compaction. Tillage loosens (relief) but wet
    // passes with heavy implements smear; controlled-traffic lanes confine it.
    const physics = machinePhysicsForOrder(state, order);
    const { wetBase, uplift } = compactionAfterPass({
      soil: field.soil,
      compaction: field.compaction ?? 0,
      physics,
    });
    const policy = tillagePolicyFor(field);
    const tillEffect =
      effectData?.kind === 'till_soil' ? effectData : undefined;
    const depthCm = tillEffect?.depthCm ?? 10;
    const passes = tillEffect?.passes ?? 1;
    const boundMachineId = order.lastMachineId ?? order.machineId;
    const boundMachine =
      boundMachineId === null || boundMachineId === undefined
        ? undefined
        : state.machinery.machines.find(
            (candidate) => candidate.machineId === boundMachineId,
          );
    const workingMachineId =
      order.configuredAttachmentId ?? boundMachine?.attachmentId;
    const tillMachine =
      workingMachineId === undefined
        ? boundMachine
        : (state.machinery.machines.find(
            (candidate) =>
              candidate.machineId === workingMachineId ||
              candidate.equipmentId === workingMachineId,
          ) ?? boundMachine);
    const depthGaugeOverdue =
      tillMachine !== undefined &&
      calibrationOverdue(
        'cultivator_depth',
        tillMachine.calibrationDays?.['cultivator_depth'],
        cropOrdinal(completedClock.yearIndex, completedClock.day),
      );
    const seedbedQuality =
      tillEffect === undefined
        ? 0
        : Math.round(
            tillPassQuality(depthCm, passes) *
              (depthGaugeOverdue ? CULTIVATOR_DEPTH_SEEDBED_FACTOR : 1) *
              10_000,
          ) / 10_000;
    const conditionFactor =
      typeof physics.conditionFactor === 'number' ? physics.conditionFactor : 1;
    const weedMultiplier = Math.min(
      1,
      Math.max(
        0.6,
        (tillEffect === undefined ? 0.9 : tillWeedMultiplier(depthCm, passes)) +
          (1 - conditionFactor) * 0.05,
      ),
    );
    const residueRetention = Math.max(
      0,
      Math.min(
        1,
        policy.residueRetention +
          (1 - conditionFactor) * (1 - policy.residueRetention) * 0.5 -
          seedbedQuality * 0.1,
      ),
    );
    // The 0.7 term is how much compaction *survives* the pass, so a worn
    // plow retains more of it. Wet smear stays in the unscaled base: bad
    // conditions still bite even when the implement is fresh.
    const compactionRetention = Math.min(
      1,
      0.7 - seedbedQuality * 0.15 + (1 - conditionFactor) * 0.15,
    );
    const phosphorusRetention = Math.max(0, 1 - 0.3 * conditionFactor);
    const seedbedStamp =
      tillEffect === undefined
        ? {}
        : {
            seedbedPrepared: depthCm >= 10 && passes >= 1,
            seedbedQuality,
            seedbedYearIndex: completedClock.yearIndex,
          };
    // Deep-rip seam: only a validated `deep_till` setting changes the subsoil
    // layer. Legacy and shallow seedbed passes keep their prior surface relief.
    const deepTill = effectData?.kind === 'deep_till' ? effectData : undefined;
    const workingDepthCm =
      deepTill?.workingDepthCm ?? TILL_SETTINGS_DEFAULTS.workingDepthCm;
    const shankSpacingCm =
      deepTill?.shankSpacingCm ?? TILL_SETTINGS_DEFAULTS.shankSpacingCm;
    const depthFactor =
      deepTill === undefined
        ? 1
        : Math.min(
            1.5,
            Math.max(
              0.2,
              workingDepthCm / TILL_SETTINGS_DEFAULTS.workingDepthCm,
            ),
          );
    const deepReach =
      deepTill === undefined
        ? 0
        : Math.max(0, Math.min(1, (workingDepthCm - 25) / 20));
    const spacingFactor = Math.max(
      0.5,
      Math.min(1.5, TILL_SETTINGS_DEFAULTS.shankSpacingCm / shankSpacingCm),
    );
    const deepRelief = deepReach * spacingFactor;
    const deepCompaction = Math.max(
      0,
      Math.min(
        1,
        (field.deepCompaction ?? field.compaction ?? 0) *
          (1 - 0.55 * deepRelief) +
          uplift * 0.15,
      ),
    );
    const rootingDepthCm = Math.round(
      Math.min(200, Math.max(field.rootingDepthCm ?? 60, 60 + deepRelief * 60)),
    );
    // `compactionRetention` is the share that survives the pass: a deeper
    // verified reach leaves less of it behind, a shallow pass leaves more.
    const relieved =
      wetBase * (compactionRetention / depthFactor) * policy.compactionFactor;
    const compacted = Math.min(1, relieved + uplift);
    // tillage incorporates pending lime toward full credit.
    const incorporatesLime =
      field.lime?.status === 'applied_pending_incorporation';
    const incorporatedSoil = incorporatesLime
      ? {
          ...withOrganicMatter(field.soil, (field.residueKgHa ?? 0) * 0.00002),
          ph:
            Math.round(
              Math.max(
                4.5,
                Math.min(8.5, field.soil.ph + (6.8 - field.soil.ph) * 0.2),
              ) * 1000,
            ) / 1000,
        }
      : withOrganicMatter(field.soil, (field.residueKgHa ?? 0) * 0.00002);
    if (field.cropStand?.stage === 'failed') {
      const { cropStand: _removed, ...cleared } = field;
      fields[fieldIndex] = {
        ...cleared,
        residueKgHa: (field.residueKgHa ?? 0) * residueRetention * 0.6,
        // Roots and residue work in: small organic-matter bump, compaction relief.
        soil: incorporatedSoil,
        compaction: compacted,
        deepCompaction,
        rootingDepthCm,
        weedSeedbank: (field.weedSeedbank ?? 0.15) * weedMultiplier,
        phosphorusStratification:
          (field.phosphorusStratification ?? 0.2) * phosphorusRetention,
        lastTillageYearIndex: completedClock.yearIndex,
        lastTillageDay: completedClock.day,
        ...seedbedStamp,
        ...(incorporatesLime
          ? {
              lime: {
                ...field.lime,
                status: 'incorporated' as const,
              },
            }
          : {}),
      };
      return { ...state, fields };
    }
    const clearedPlow =
      field.plowRequiredNext === true
        ? (() => {
            const {
              plowRequiredNext: _next,
              plowRequiredSinceYearIndex: _year,
              plowRequiredSinceDay: _day,
              ...rest
            } = field;
            void _next;
            void _year;
            void _day;
            return {
              ...rest,
              plowRequiredNext: false as const,
            };
          })()
        : field;
    fields[fieldIndex] = {
      ...clearedPlow,
      residueKgHa: (field.residueKgHa ?? 0) * residueRetention,
      soil: incorporatedSoil,
      weedSeedbank: (field.weedSeedbank ?? 0.15) * weedMultiplier,
      phosphorusStratification:
        (field.phosphorusStratification ?? 0.2) * phosphorusRetention,
      ...(compacted > 0 ? { compaction: compacted } : {}),
      deepCompaction,
      rootingDepthCm,
      lastTillageYearIndex: completedClock.yearIndex,
      lastTillageDay: completedClock.day,
      ...seedbedStamp,
      ...(incorporatesLime
        ? {
            lime: {
              ...field.lime,
              status: 'incorporated' as const,
            },
          }
        : {}),
    };
    return { ...state, fields };
  }
  if (order.operation === 'stone_pick') {
    // picking removes one stone-load class (0..3 bounded).
    // Driving over a young stand to fix a job that should have been done
    // first costs stand health.
    const picked = Math.max(0, Math.min(3, field.stoneLoad ?? 0) - 1);
    const stand = field.cropStand;
    const trampled =
      stand !== undefined &&
      (stand.stage === 'planted' ||
        stand.stage === 'emergence' ||
        stand.stage === 'vegetative');
    // Wet or frozen ground turns the pass into a compaction event: the stone
    // class is still removed, but the soil is penalised like the mulch pass.
    const saturation = field.soil.saturation;
    const temperatureC = field.soil.temperatureC;
    const saturated = saturation > 0.85;
    const frozen = typeof temperatureC === 'number' && temperatureC <= 0;
    const compactionDelta = (saturated ? 0.05 : 0) + (frozen ? 0.03 : 0);
    const conditions = [
      ...(saturated
        ? [`saturated soil (${Math.round(saturation * 100)}%)`]
        : []),
      ...(frozen ? [`frozen soil (${temperatureC}C)`] : []),
    ];
    const compaction =
      compactionDelta > 0
        ? Math.min(
            1,
            Math.round(((field.compaction ?? 0) + compactionDelta) * 10000) /
              10000,
          )
        : field.compaction;
    fields[fieldIndex] = {
      ...field,
      stoneLoad: picked,
      ...(compaction === undefined ? {} : { compaction }),
      ...(trampled
        ? {
            cropStand: {
              ...stand,
              yieldPotentialPerAcre: stand.yieldPotentialPerAcre * 0.97,
            },
          }
        : {}),
    };
    if (conditions.length === 0) return { ...state, fields };
    const notice = {
      id: uniqueNoticeId(
        `NOTICE-STONE-PICK-POOR-CONDITION-${completedClock.yearIndex}-${completedClock.day}-${field.id}`,
        state.notices,
      ),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'STONE_PICK_POOR_CONDITION',
      enablingTool: 'manage_work_windows',
      message:
        `Stone pick on ${field.id} removed a stone class but added compaction ` +
        `because of ${conditions.join(', ')}; use manage_work_windows to pick a drier window`,
    };
    return { ...state, fields, notices: [...state.notices, notice] };
  }
  if (order.operation === 'mulch') {
    const saturation = field.soil.saturation;
    const temperatureC = field.soil.temperatureC;
    const stoneLoad = field.stoneLoad ?? 0;
    const saturated = saturation > 0.85;
    const frozen = typeof temperatureC === 'number' && temperatureC <= 0;
    const stony = stoneLoad >= 2;
    let incorporation = 0.6;
    let compactionDelta = 0;
    const conditions: string[] = [];
    if (saturated) {
      incorporation *= 0.8;
      compactionDelta += 0.05;
      conditions.push(`saturated soil (${Math.round(saturation * 100)}%)`);
    }
    if (frozen) {
      incorporation *= 0.75;
      compactionDelta += 0.03;
      conditions.push(`frozen soil (${temperatureC}C)`);
    }
    if (stony) {
      incorporation *= 0.85;
      conditions.push(`stone load ${stoneLoad}`);
    }
    const residueFactor = Math.round(incorporation * 1000) / 1000;
    const compaction =
      compactionDelta > 0
        ? Math.min(
            1,
            Math.round(((field.compaction ?? 0) + compactionDelta) * 10000) /
              10000,
          )
        : field.compaction;
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * residueFactor,
      ...(compaction === undefined ? {} : { compaction }),
      lastMulchYearIndex: completedClock.yearIndex,
      lastMulchDay: completedClock.day,
    };
    return {
      ...state,
      fields,
      ...(conditions.length === 0
        ? {}
        : {
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-MULCH-POOR-CONDITION-${completedClock.yearIndex}-${completedClock.day}-${field.id}`,
                  state.notices,
                ),
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: 'MULCH_POOR_CONDITION',
                message: `Mulch on ${field.id} incorporated less residue and added compaction because of ${conditions.join(', ')}`,
              },
            ],
          }),
    };
  }
  if (order.operation === 'roll') {
    // Rolling: the yield leg needs a post-sowing pass inside its window on fit
    // soil (wet ground caps/crusts and costs emergence). The roll leg is
    // single-use per stand: the pass stamps lastRollYearIndex/Day
    // unconditionally, so repeat passes settle residue but never double-dip.
    const stand = field.cropStand;
    const tooWet = field.soil.saturation > 0.85;
    const inWindow =
      stand !== undefined &&
      stand.stage !== 'mature' &&
      stand.stage !== 'failed' &&
      cropOrdinal(completedClock.yearIndex, completedClock.day) -
        cropOrdinal(stand.plantingYear, stand.plantingDay) >=
        0 &&
      cropOrdinal(completedClock.yearIndex, completedClock.day) -
        cropOrdinal(stand.plantingYear, stand.plantingDay) <=
        ROLL_WINDOW_DAYS;
    const lastRollOrdinal =
      field.lastRollYearIndex !== undefined && field.lastRollDay !== undefined
        ? cropOrdinal(field.lastRollYearIndex, field.lastRollDay)
        : null;
    const rollLegAvailable =
      stand === undefined ||
      lastRollOrdinal === null ||
      lastRollOrdinal < cropOrdinal(stand.plantingYear, stand.plantingDay);
    const earnsBonus = inWindow && !tooWet && rollLegAvailable;
    const crustPenalty = inWindow && tooWet && rollLegAvailable;
    // Rolling works the surface itself: a fit pass breaks the crust and its
    // 48-hour rain accumulator, letting emerged plants recover; a wet pass
    // caps the surface and adds both. All inputs are persisted stand truth.
    const accumulator = crustLossAccumulatorFor(stand);
    const crustActive = stand !== undefined && (earnsBonus || crustPenalty);
    const repeatedTick = accumulator.lastLossTick === completedClock.ticks;
    const advanced = crustActive
      ? advanceCrustLossAccumulator(accumulator, {
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          tick: completedClock.ticks,
          rainMm: 5,
          breaksCrust: earnsBonus,
        })
      : accumulator;
    const view = crustIncidentView(advanced);
    const newRain = advanced.rain48hMm;
    const newLossPct = advanced.lossPct;
    const priorSurvival = Math.max(0, 1 - accumulator.lossPct / 100);
    const denominator = Math.max(CRUST_MIN_PRIOR_SURVIVAL_SHARE, priorSurvival);
    const nextSurvival = Math.max(0, 1 - newLossPct / 100);
    const recoveryRatio = Math.min(
      CRUST_MAX_RECOVERY_RATIO,
      Math.max(0, nextSurvival / denominator),
    );
    const emerged = stand?.emergedPlantsPerAcre;
    const recoveredEmerged =
      emerged === undefined
        ? undefined
        : Math.max(
            0,
            Math.min(
              Math.min(
                emerged / denominator,
                stand?.targetPlantsPerAcre === undefined
                  ? Number.POSITIVE_INFINITY
                  : Math.max(emerged, stand.targetPlantsPerAcre),
              ),
              Math.round(emerged * recoveryRatio),
            ),
          );
    const crustPatch =
      crustActive && !repeatedTick
        ? {
            crustRain48hMm: newRain,
            crustLossPct: newLossPct,
            ...(recoveredEmerged === undefined
              ? {}
              : { emergedPlantsPerAcre: recoveredEmerged }),
          }
        : {};
    const crustStandPatch: Record<string, unknown> = {
      ...stand,
      ...crustPatch,
      crustLossPosted: view.lossPosted,
      ...(view.lastLossDay === undefined
        ? {}
        : { crustLastLossDay: view.lastLossDay }),
      ...(view.lastLossYearIndex === undefined
        ? {}
        : { crustLastLossYearIndex: view.lastLossYearIndex }),
      ...(advanced.lastLossTick === undefined
        ? {}
        : { crustLastLossTick: advanced.lastLossTick }),
      crustLossCount: view.lossCount,
      yieldPotentialPerAcre:
        Math.round(
          (stand?.yieldPotentialPerAcre ?? 0) *
            (earnsBonus ? 1.025 : 0.97) *
            1000,
        ) / 1000,
    };
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * 0.9,
      lastRollYearIndex: completedClock.yearIndex,
      lastRollDay: completedClock.day,
      ...(crustActive && !repeatedTick
        ? {
            cropStand: crustStandPatch as unknown as CropStand,
          }
        : {}),
    };
    // A pass the crop cannot use is never silent: the notice carries the
    // window bounds and the enabling tool, and a pre-plant pass states that
    // its +2.5% leg is claimed at sowing instead.
    const disclosure =
      stand === undefined
        ? {
            code: 'ROLL_PRE_PLANT',
            message:
              `Pre-plant roll on ${field.id} firms the seedbed and settles residue; ` +
              `the establishment leg is claimed at sowing if planting is within ${ROLL_WINDOW_DAYS} days`,
          }
        : !inWindow
          ? {
              code: 'ROLL_WINDOW_CLOSED',
              message: `Roll on ${field.id} fell outside the ${ROLL_WINDOW_DAYS}-day post-sowing window starting day ${stand.plantingDay} of year ${stand.plantingYear}; use manage_work_windows to plan the next pass`,
            }
          : undefined;
    return {
      ...state,
      fields,
      ...(disclosure === undefined
        ? {}
        : {
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-ROLL-${disclosure.code}-${completedClock.yearIndex}-${completedClock.day}-${field.id}`,
                  state.notices,
                ),
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: disclosure.code,
                message: disclosure.message,
              },
            ],
          }),
    };
  }
  // bale_straw: convert field residue into straw-bedding inventory.
  const residueKgHa = field.residueKgHa ?? 0;
  if (residueKgHa < MIN_BALE_RESIDUE_KG_HA) return state;
  // residueKgHa is kg per hectare; acres / ACRES_PER_HECTARE gives the field's
  // hectares, so the product is total kg. 85% is recovered as straw and the
  // remaining 15% stays on the field as residue.
  const baledKg = Math.floor(((residueKgHa * field.acres) / 2.47105) * 0.85);
  if (baledKg <= 0) return state;
  const valueCents = baledKg * STRAW_BEDDING_CENTS_PER_KG;
  fields[fieldIndex] = {
    ...field,
    residueKgHa: Math.round(residueKgHa * 0.15 * 100) / 100,
  };
  return {
    ...state,
    fields,
    inventory: [
      ...state.inventory,
      {
        id: `L-${order.id}-STRAW`,
        productId: 'straw-bedding',
        quantity: baledKg,
        unit: 'kg',
        valueCents,
        incomePostedStamp: null,
      },
    ],
  };
}
