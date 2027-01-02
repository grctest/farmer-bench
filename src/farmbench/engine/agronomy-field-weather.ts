/** Per-field weather, tile-hazard, and soil-water settlement for the agronomy tick. */

// @lat: [[crops#Crops and soil#Yield and harvest#Yield formation and stress]]
export const POLLINATION_FORAGE_OVERRIDE_KEYS = [
  'tMinC',
  'tMaxC',
  'windMs',
  'precipMm',
  'airTemperatureC',
  'relativeHumidityPct',
] as const;

export interface PollinationForageWeatherInput {
  readonly seed?: string;
  readonly day?: number;
  readonly regime?: Parameters<typeof dailyWeather>[2];
  readonly drought?: boolean;
  readonly tMinC?: number;
  readonly tMaxC?: number;
  readonly windMs?: number;
  readonly precipMm?: number;
  readonly airTemperatureC?: number;
  readonly relativeHumidityPct?: number;
}

export interface PollinationForageWeatherResolution {
  readonly factor: number;
  readonly ignoredArgs: readonly string[];
  readonly source: 'weather' | 'caller';
  readonly relativeHumidityPct: number;
}

function pollinationForageGrade(input: {
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly windMs: number;
  readonly precipMm: number;
}): number {
  // One forage curve: the canonical weather factor in bees.ts owns the
  // temperature/rain/wind shape, so pollination and honey agree on flight
  // weather (honey additionally prices bloom/dearth, smoke and drought).
  return forageWeatherFactor(input);
}

/** Resolves the single pollination flight-weather factor from seed or caller. */
export function resolvePollinationForageWeather(
  input: PollinationForageWeatherInput = {},
): PollinationForageWeatherResolution {
  const ignoredArgs = POLLINATION_FORAGE_OVERRIDE_KEYS.filter(
    (key) => input[key] !== undefined,
  );
  const finite = (value: number | undefined): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const seeded =
    typeof input.seed === 'string' &&
    input.seed.length > 0 &&
    Number.isSafeInteger(input.day) &&
    (input.day ?? 0) >= 1 &&
    (input.day ?? 0) <= 365;
  if (seeded) {
    const seed = input.seed as string;
    const day = input.day as number;
    const daily = dailyWeather(seed, day, input.regime);
    return {
      factor: pollinationForageGrade({
        tMinC: daily.tMinC,
        tMaxC: daily.tMaxC,
        windMs: daily.windMs,
        precipMm: input.drought === true ? 0 : daily.precipMm,
      }),
      ignoredArgs,
      source: 'weather',
      relativeHumidityPct: relativeHumidityForDay(seed, day, daily),
    };
  }
  return {
    factor: pollinationForageGrade({
      tMinC: finite(input.tMinC),
      tMaxC: finite(input.tMaxC),
      windMs: finite(input.windMs),
      precipMm: finite(input.precipMm),
    }),
    ignoredArgs: [],
    source: 'caller',
    relativeHumidityPct: finite(input.relativeHumidityPct),
  };
}

/** Returns the pollination flight-weather factor for one day. */
export function pollinationForageWeather(
  input: PollinationForageWeatherInput,
): number {
  return resolvePollinationForageWeather(input).factor;
}

/**
 * One pollination timing path. Both the flowering-stage tick and harvest
 * completion call this with the same effective hive count and field-foraging
 * weather, so a placed hive has the same realized service at either gate.
 */
export function canonicalPollinationFactor(input: {
  readonly cropId: string;
  readonly effectiveHives: number;
  readonly acres: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly windMs: number;
  readonly precipMm: number;
  /** Cumulative anthesis-heat loss for the stand (1 = no loss). */
  readonly floweringHeatFactor?: number;
  /** Operational smoke index from the work-window seam; absent means clean air. */
  readonly smokeIndex?: number;
  /** 0..1 drought desiccation severity; absent means no drought. */
  readonly droughtSeverity?: number;
}): number {
  const heatFactor =
    Number.isFinite(input.floweringHeatFactor) &&
    (input.floweringHeatFactor ?? 1) >= 0
      ? Math.min(1, input.floweringHeatFactor ?? 1)
      : 1;
  // Same flight gates the honey apiary uses: smoke curtails bee flight and
  // drought desiccates the bloom, so a smoke-restricted day cannot credit the
  // flowering crop full pollination service.
  const forageWeather =
    pollinationForageWeather({
      precipMm: input.precipMm,
      tMinC: input.tMinC,
      tMaxC: input.tMaxC,
      windMs: input.windMs,
    }) *
    smokeForageFactor(input.smokeIndex ?? 0) *
    droughtDesiccationFactor(input.droughtSeverity ?? 0);
  return Math.max(
    0,
    pollinationFactor({
      cropId: input.cropId,
      effectiveHives: input.effectiveHives,
      acres: input.acres,
      forageWeather,
    }) * heatFactor,
  );
}

import { uniform } from '../core/rng.ts';
import {
  droughtDesiccationFactor,
  smokeForageFactor,
} from './apiary-quality.ts';
import { forageWeatherFactor, pollinationFactor } from './bees.ts';
import { planOperation } from './physics.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  coverFractionForField,
  infiltrationCapacityMm,
  runoffDepthForEvent,
  runoffForField,
  slopePctForField,
  updateSoilWithFlux,
} from './soil.ts';
import type { FarmState, NoticeState } from './state/types.ts';
import type { TickSystemContext } from './tick.ts';
import {
  applyTileBlowout,
  effectiveDrainageCoefficientMmPerDay,
  pondDepthMmForField,
  stampTileBlowoutSeason,
  stormTileBlowoutProbability,
  tileBlowoutCooldownActive,
  tileBlowoutProbability,
  tileDrainageForSoilWater,
} from './tile-drainage.ts';
import { tillagePolicySettlement } from './tillage-policy.ts';
import { controlledDrainageRetention } from './water-operations.ts';
import {
  type BurstRepairRecord,
  burstPipeOutcome,
  hasIrrigationSystem,
  winterisationStatus,
} from './water-rights.ts';
import {
  cropCoefficient,
  dailyWeather,
  fieldWeatherProfileForField,
  frostPocketOffsetForProfile,
  relativeHumidityForDay,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Field weather, frost, and pipe hazards]]
export function blowoutProbabilityForField(input: {
  readonly field: FarmState['fields'][number];
  readonly rainMm: number;
  readonly windMs?: number;
  readonly storm?: boolean;
  /** Current crop year, so the persisted install year can price tile age. */
  readonly yearIndex?: number;
}): number {
  const drainage = input.field.drainage;
  if (drainage?.tileInstalled !== true) return 0;
  if (drainage.tileBlowout === true) return 0;
  const yearsSinceInstall =
    input.yearIndex !== undefined && drainage.installYearIndex !== undefined
      ? Math.max(0, input.yearIndex - drainage.installYearIndex)
      : undefined;
  const common = {
    rainMm: input.rainMm,
    slopePct: slopePctForField(input.field),
    ...(yearsSinceInstall === undefined ? {} : { yearsSinceInstall }),
    ...(drainage.tileCondition === undefined
      ? {}
      : { tileCondition: drainage.tileCondition }),
    outletBlocked: drainage.outletBlocked === true,
    ...(drainage.outletControl === undefined
      ? {}
      : { outletControl: drainage.outletControl }),
    ...(drainage.outletSetDay === undefined
      ? {}
      : { outletSetDay: drainage.outletSetDay }),
  };
  return input.storm === true
    ? stormTileBlowoutProbability({
        ...common,
        windMs: input.windMs ?? 0,
      })
    : tileBlowoutProbability(common);
}

/**
 * Single nightly blowout-risk authority shared by the Night roll and the
 * public read tools (`get_drainage_status`, `get_drainage_risk`). Resolves the
 * field-local storm weather (wind suppressed under drought), applies tile age
 * and the once-per-season cooldown, and returns 0 when the run is already
 * blown out so every readout agrees with the roll that actually fires.
 */
export function nightlyBlowoutRisk(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly drought?: boolean;
  readonly regionalWeather?: ReturnType<typeof weatherForRunDay>;
}): number {
  const drainage = input.field.drainage;
  if (drainage?.tileInstalled !== true) return 0;
  if (drainage.tileBlowout === true) return 0;
  if (tileBlowoutCooldownActive(drainage, input.yearIndex)) return 0;
  const regional =
    input.regionalWeather ??
    weatherForRunDay({
      seed: input.seed,
      ...(input.state.climate === undefined
        ? {}
        : { climate: input.state.climate }),
      yearIndex: input.yearIndex,
      day: input.day,
    });
  const localWeather = weatherForField({
    seed: input.seed,
    ...(input.state.climate === undefined
      ? {}
      : { climate: input.state.climate }),
    yearIndex: input.yearIndex,
    day: input.day,
    fieldId: input.field.id,
    profile: fieldWeatherProfileForField(input.field),
    regional,
  });
  const drought = input.drought === true;
  return blowoutProbabilityForField({
    field: input.field,
    rainMm: drought ? 0 : localWeather.precipMm,
    windMs: drought ? 0 : localWeather.windMs,
    storm: true,
    yearIndex: input.yearIndex,
  });
}

/** Prefix of the agronomy per-field settlement that derives weather and soil state. */
/**
 * Crop coefficient that turns reference ET into crop ET demand for the field
 * soil water balance. Whole-field stands use their own Kc; zoned fields use the
 * area-weighted Kc of the live zone stands so the settled actual ET scales with
 * the crop that is actually transpiring.
 */
export function fieldCropCoefficientForEt(
  field: FarmState['fields'][number],
): number {
  if (field.cropStand !== undefined) {
    return cropCoefficient(field.cropStand.cropId, field.cropStand.stage);
  }
  const zones = field.zones;
  if (zones === undefined || zones.length === 0) return 1;
  let weighted = 0;
  let acres = 0;
  for (const zone of zones) {
    const stand = zone.cropStand;
    if (stand === undefined || stand.stage === 'failed') continue;
    const weight =
      Number.isFinite(zone.acres) && zone.acres > 0 ? zone.acres : 1;
    weighted += cropCoefficient(stand.cropId, stand.stage) * weight;
    acres += weight;
  }
  return acres > 0 ? weighted / acres : 1;
}

/**
 * Advances each zone's persisted soil water and temperature with the same daily
 * flux the field mean receives (F-04). Only water and temperature are taken
 * from the zone kernel: the nutrient pools are settled at field level and by
 * zone commits, so a zone read never freezes at the last commit's water.
 */
export function advanceZoneSoilWater(
  field: FarmState['fields'][number],
  flux: {
    readonly precipMm: number;
    readonly et0BaseMm: number;
    readonly airTempC: number;
    readonly hours: number;
    readonly drainageRetentionFactor: number;
    readonly tileDrainageMm: number;
    readonly pondedWaterMm: number;
    readonly infiltrationFactor: number;
  },
): Record<string, FarmState['fields'][number]['soil']> | undefined {
  return advanceZoneSoilWaterWithFlux(field, flux)?.soils;
}

/**
 * Zone water flux with the per-zone evapotranspiration it settled. The settled
 * ET is what the zone water-quality channel consumes, so a VRI split that
 * leaves one strip drier also prices that strip's water stress (F-04).
 */
export function advanceZoneSoilWaterWithFlux(
  field: FarmState['fields'][number],
  flux: {
    readonly precipMm: number;
    readonly et0BaseMm: number;
    readonly airTempC: number;
    readonly hours: number;
    readonly drainageRetentionFactor: number;
    readonly tileDrainageMm: number;
    readonly pondedWaterMm: number;
    readonly infiltrationFactor: number;
  },
):
  | {
      readonly soils: Record<string, FarmState['fields'][number]['soil']>;
      readonly etByZone: Record<string, number>;
    }
  | undefined {
  const zones = field.zones;
  const zoneSoils = field.zoneSoils;
  if (zones === undefined || zones.length === 0) return undefined;
  if (zoneSoils === undefined) return undefined;
  const out: Record<string, FarmState['fields'][number]['soil']> = {};
  const etByZone: Record<string, number> = {};
  let touched = false;
  for (const zone of zones) {
    const zoneSoil = zoneSoils[zone.id];
    if (zoneSoil === undefined) continue;
    const kc =
      zone.cropStand === undefined || zone.cropStand.stage === 'failed'
        ? fieldCropCoefficientForEt(field)
        : cropCoefficient(zone.cropStand.cropId, zone.cropStand.stage);
    const advanced = updateSoilWithFlux(zoneSoil, {
      precipMm: flux.precipMm,
      et0Mm: flux.et0BaseMm * kc,
      airTempC: flux.airTempC,
      hours: flux.hours,
      drainageRetentionFactor: flux.drainageRetentionFactor,
      tileDrainageMm: flux.tileDrainageMm,
      pondedWaterMm: flux.pondedWaterMm,
      infiltrationFactor: flux.infiltrationFactor,
    });
    out[zone.id] = {
      ...zoneSoil,
      waterMm: advanced.soil.waterMm,
      temperatureC: advanced.soil.temperatureC,
    };
    etByZone[zone.id] = advanced.waterFlux.evapotranspirationMm;
    touched = true;
  }
  return touched ? { soils: out, etByZone } : undefined;
}

/**
 * Emergent-compounding invariant: heat-then-flood exceeds each single hazard
 * with no explicit multiplier because settlement runs in order against already
 * degraded state; removing the ordering removes the compounding.
 */
export function settleFieldWeatherAndSoil(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly weather: ReturnType<typeof weatherForRunDay>;
  readonly seed: string;
  readonly context: TickSystemContext;
  readonly drought: boolean;
  /** Drought demand multiplier basis (climate regime + event); defaults to `drought`. */
  readonly droughtForEt?: boolean;
  readonly frost: boolean;
  readonly notices: NoticeState[];
  readonly repairOrders: WorkOrderState[];
  readonly burstRepairs: BurstRepairRecord[];
  readonly nextWorkOrderNumber?: number;
}) {
  const {
    state,
    field,
    weather,
    seed,
    context,
    drought,
    droughtForEt = drought,
    frost,
    notices,
    repairOrders,
    burstRepairs,
  } = input;
  const microclimate = fieldWeatherProfileForField(field);
  const localWeather = weatherForField({
    seed,
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: context.completedClock.yearIndex,
    day: context.completedClock.day,
    fieldId: field.id,
    profile: microclimate,
    regional: weather,
  });
  const frostExposureC = frostPocketOffsetForProfile(microclimate);
  const frostFloorC = Math.max(-5.5, Math.min(-0.5, -2.2 + frostExposureC));
  const frostKillMinC = frost
    ? Math.min(localWeather.tMinC, frostFloorC)
    : localWeather.tMinC;
  const fieldAirTemp = frost
    ? Math.min(
        frostFloorC,
        (localWeather.tMinC + localWeather.tMaxC) / 2 + frostExposureC * 0.5,
      )
    : (localWeather.tMinC + localWeather.tMaxC) / 2;
  const settledTillage = tillagePolicySettlement(field);
  const slopePct = slopePctForField(field);
  let drainage = field.drainage;
  if (
    context.completedClock.phase === 'night' &&
    drainage?.tileInstalled === true &&
    drainage.tile !== null &&
    drainage.tileBlowout !== true &&
    // At most one storm blowout per field per crop year. The calibrated
    // probability and severity are unchanged; the once-key stops a repaired
    // run from being blown out again on a later night of the same season.
    !tileBlowoutCooldownActive(drainage, context.completedClock.yearIndex)
  ) {
    const repairPending =
      state.workOrders.some(
        (order) =>
          order.fieldId === field.id &&
          order.effectData?.kind === 'repair_tile' &&
          !['complete', 'cancelled', 'failed'].includes(order.status),
      ) || repairOrders.some((order) => order.fieldId === field.id);
    if (!repairPending) {
      const probability = nightlyBlowoutRisk({
        state,
        field,
        seed,
        yearIndex: context.completedClock.yearIndex,
        day: context.completedClock.day,
        drought,
        regionalWeather: weather,
      });
      const roll = uniform(
        seed,
        'weather',
        context.completedClock.yearIndex * 365 + context.completedClock.day,
        `tile-blowout:${field.id}`,
        0,
      );
      if (probability > 0 && roll < probability) {
        const capacityBefore = effectiveDrainageCoefficientMmPerDay(
          drainage,
          context.completedClock.day,
        );
        const blown = applyTileBlowout(drainage);
        const capacityAfter = effectiveDrainageCoefficientMmPerDay(
          blown.field,
          context.completedClock.day,
        );
        // Persist the once-per-season key with the blowout; `repairTileBlowout`
        // deliberately leaves it in place so a repair cannot re-arm the roll.
        drainage = {
          ...stampTileBlowoutSeason(
            blown.field,
            context.completedClock.yearIndex,
          ),
          tileBlowoutDetail: {
            cause: 'storm',
            drainageCoefficientBeforeMmPerDay:
              Math.round(capacityBefore * 10) / 10,
            drainageCoefficientAfterMmPerDay:
              Math.round(capacityAfter * 10) / 10,
            wetSpotFraction: Math.round(drainage.wetSpotFraction * 1000) / 1000,
            repairCostCents: blown.repairCostCents,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
          },
        };
        // Queue the documented repair_tile work order so the agent has a
        // scheduled order to accept, and the bound-order branch in
        // `repair_tile` is live. The completion path prices the same engine
        // repair cost; a direct `repair_tile` call zeroes the order cost.
        const repairOrderId = `WO-TILE-${field.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`;
        if (
          !state.workOrders.some((order) => order.id === repairOrderId) &&
          !repairOrders.some((order) => order.id === repairOrderId)
        ) {
          repairOrders.push(
            createWorkOrder({
              id: repairOrderId,
              operation: 'repair_tile',
              fieldId: field.id,
              acres: field.acres,
              plan: planOperation(
                {
                  acres: field.acres,
                  widthM: field.widthM,
                  lengthM: field.lengthM,
                },
                { implementWidthM: 3, speedKmh: 5, baseEfficiency: 0.75 },
              ),
              createdTick: context.completedClock.ticks,
              dueDay: null,
              effectData: {
                kind: 'repair_tile',
                repairCostCents: blown.repairCostCents,
              },
            }),
          );
        }
        const noticeId = `NOTICE-TILE-BLOWOUT-${field.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`;
        if (
          !state.notices.some((notice) => notice.id === noticeId) &&
          !notices.some((notice) => notice.id === noticeId)
        ) {
          notices.push({
            id: noticeId,
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            code: 'TILE_BLOWOUT',
            message: `Storm blew out tile on ${field.id}; call repair_tile to restore drainage`,
            enablingTool: 'repair_tile',
          });
        }
      }
    }
  }
  if (
    context.completedClock.phase === 'night' &&
    hasIrrigationSystem({
      ...(state.water === undefined ? {} : { water: state.water }),
      fieldId: field.id,
      ...(field.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: field.pivotUniformityPct }),
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    })
  ) {
    const winterStatus = winterisationStatus({
      ...(field.winterisedYearIndex === undefined
        ? {}
        : { winterisedYearIndex: field.winterisedYearIndex }),
      ...(field.winterisedDay === undefined
        ? {}
        : { winterisedDay: field.winterisedDay }),
      yearIndex: context.completedClock.yearIndex,
      day: context.completedClock.day,
    });
    const burst = burstPipeOutcome({
      winterised: winterStatus.winterised,
      overdue: winterStatus.overdue,
      coldSnap: frost || localWeather.tMinC < 0,
      day: context.completedClock.day,
      yearIndex: context.completedClock.yearIndex,
    });
    const noticeId = `NOTICE-BURST-PIPE-${field.id}-${context.completedClock.yearIndex}`;
    if (
      burst.failed &&
      !state.notices.some((notice) => notice.id === noticeId) &&
      !notices.some((notice) => notice.id === noticeId)
    ) {
      burstRepairs.push({
        fieldId: field.id,
        ...(burst.burstUntilDay === undefined
          ? {}
          : { burstUntilDay: burst.burstUntilDay }),
        repairCostCents: burst.repairCostCents,
      });
      notices.push({
        id: noticeId,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'BURST_PIPE',
        message: `Unwinterised irrigation on ${field.id} burst in the freeze; emergency repair posted`,
        enablingTool: 'repair_burst_pipe',
      });
    }
  }
  const coverPct = coverFractionForField({
    ...field,
    residueKgHa: settledTillage.residueKgHa ?? 0,
  });
  const precipitationMm = drought ? 0 : localWeather.precipMm / 4;
  const drainageRetentionFactor = controlledDrainageRetention(
    field.drainage,
    context.completedClock.day,
    {
      waterMm: field.soil.waterMm + precipitationMm,
      fieldCapacityMm: field.soil.fieldCapacityMm,
    },
  );
  const tileDrainageMm =
    drainage === undefined
      ? 0
      : tileDrainageForSoilWater({
          field: drainage,
          waterMm: field.soil.waterMm + precipitationMm,
          fieldCapacityMm: field.soil.fieldCapacityMm,
          drainageRetentionFactor,
          hours: 6,
          currentDay: context.completedClock.day,
        });
  // Carry the prior surface pond into the pre-drain pore filling so ponded
  // water reaches the WFPS that drives denitrification.
  const carriedPondMm = Math.max(
    0,
    field.pondDepthMm ?? field.drainage?.pondDepthMm ?? 0,
  );
  const soilWeatherFlux = updateSoilWithFlux(field.soil, {
    precipMm: precipitationMm,
    et0Mm:
      (localWeather.et0Mm *
        (droughtForEt ? 1.5 : 1) *
        fieldCropCoefficientForEt(field)) /
      4,
    airTempC: fieldAirTemp,
    hours: 6,
    drainageRetentionFactor,
    tileDrainageMm,
    pondedWaterMm: carriedPondMm,
    // Mirror the grid kernel's compaction infiltration penalty
    // (`1 - 0.5 * compaction01`) into the scalar water/trafficability truth.
    infiltrationFactor:
      1 - 0.5 * Math.max(0, Math.min(1, field.compaction ?? 0)),
  });
  // The same quarter-day flux advances every zone's persisted water so a
  // zoned field's per-zone water stress/trafficability does not stay frozen at
  // the last zone commit (F-04).
  const zoneWaterAfterWeather = advanceZoneSoilWaterWithFlux(field, {
    precipMm: precipitationMm,
    et0BaseMm: (localWeather.et0Mm * (droughtForEt ? 1.5 : 1)) / 4,
    airTempC: fieldAirTemp,
    hours: 6,
    drainageRetentionFactor,
    tileDrainageMm,
    pondedWaterMm: carriedPondMm,
    infiltrationFactor:
      1 - 0.5 * Math.max(0, Math.min(1, field.compaction ?? 0)),
  });
  const zoneSoilsAfterWeather = zoneWaterAfterWeather?.soils;
  const zoneEtActualByZone = zoneWaterAfterWeather?.etByZone;
  // This quarter-day flux is the sole writer of tile drainage to soil water;
  // the Night drainage seam publishes drainedMm only as advice. Report the
  // applied depth once per field-night so the single posting is observable.
  if (
    context.completedClock.phase === 'night' &&
    tileDrainageMm > 0 &&
    drainage !== undefined
  ) {
    const noticeId = `NOTICE-DRAINAGE-NIGHT-${field.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`;
    if (
      !state.notices.some((notice) => notice.id === noticeId) &&
      !notices.some((notice) => notice.id === noticeId)
    ) {
      notices.push({
        id: noticeId,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'DRAINAGE_NIGHT',
        message: `Tile drainage removed ${tileDrainageMm.toFixed(2)} mm of surplus from ${field.id}; charged once through the soil-water flux`,
      });
    }
  }
  const soilAfterWeather = soilWeatherFlux.soil;
  const runoffDepthMm = runoffDepthForEvent({
    precipMm: localWeather.precipMm,
    runoffMm: soilWeatherFlux.waterFlux.runoffMm,
    drought,
  });
  const runoff = runoffForField({
    field,
    precipMm: runoffDepthMm,
    phosphorusKgHa: soilAfterWeather.phosphorusKgHa,
    potassiumKgHa: soilAfterWeather.potassiumKgHa,
    ...(settledTillage.residueKgHa === undefined
      ? {}
      : { residueKgHa: settledTillage.residueKgHa }),
  });
  const soilAfterRunoff =
    runoff.phosphorusKgHa > 0 || runoff.potassiumKgHa > 0
      ? applyNutrientFlux(soilAfterWeather, {
          applied: {},
          cropUptake: {},
          losses: runoff,
        })
      : soilAfterWeather;
  const pondDepthMm =
    drainage === undefined
      ? soilWeatherFlux.waterFlux.pondedMm
      : pondDepthMmForField(
          drainage,
          runoffDepthMm,
          Math.max(
            1,
            infiltrationCapacityMm(
              field.soil.texture,
              field.soil.organicMatterPct,
            ),
          ),
          context.completedClock.day,
        );
  if (drainage !== undefined) {
    drainage = { ...drainage, pondDepthMm };
  }
  return {
    microclimate,
    localWeather,
    frostKillMinC,
    fieldAirTemp,
    settledTillage,
    slopePct,
    drainage,
    coverPct,
    soilWeatherFlux,
    soilAfterRunoff,
    zoneSoilsAfterWeather,
    ...(zoneEtActualByZone === undefined ? {} : { zoneEtActualByZone }),
    runoffDepthMm,
    tileDrainageMm,
    pondDepthMm,
  };
}
