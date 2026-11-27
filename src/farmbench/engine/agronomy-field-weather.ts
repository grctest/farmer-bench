/** Per-field weather, tile-hazard, and soil-water settlement for the agronomy tick. */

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
}): number {
  return pollinationFactor({
    cropId: input.cropId,
    effectiveHives: input.effectiveHives,
    acres: input.acres,
    forageWeather: forageWeatherFactor({
      precipMm: Number.isFinite(input.precipMm) ? input.precipMm : 0,
      tMinC: Number.isFinite(input.tMinC) ? input.tMinC : 0,
      tMaxC: Number.isFinite(input.tMaxC) ? input.tMaxC : 0,
      windMs: Number.isFinite(input.windMs) ? input.windMs : 0,
    }),
  });
}

import { uniform } from '../core/rng.ts';
import { forageWeatherFactor, pollinationFactor } from './bees.ts';
import { planOperation } from './physics.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  infiltrationCapacityMm,
  phosphorusPotassiumRunoffKgHa,
  updateSoilWithFlux,
} from './soil.ts';
import type { FarmState, NoticeState } from './state/types.ts';
import type { TickSystemContext } from './tick.ts';
import {
  applyTileBlowout,
  pondDepthMmForField,
  stormTileBlowoutProbability,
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
  fieldWeatherProfileForField,
  frostPocketOffsetForProfile,
  weatherForField,
  type weatherForRunDay,
} from './weather.ts';

/** Prefix of the agronomy per-field settlement that derives weather and soil state. */
// @lat: [[weather#Field weather#Per-field weather and soil settlement]]
export function settleFieldWeatherAndSoil(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly weather: ReturnType<typeof weatherForRunDay>;
  readonly seed: string;
  readonly context: TickSystemContext;
  readonly drought: boolean;
  readonly frost: boolean;
  readonly notices: NoticeState[];
  readonly repairOrders: WorkOrderState[];
  readonly burstRepairs: BurstRepairRecord[];
  readonly nextWorkOrderNumber: number;
}) {
  const {
    state,
    field,
    weather,
    seed,
    context,
    drought,
    frost,
    notices,
    repairOrders,
    burstRepairs,
  } = input;
  let { nextWorkOrderNumber } = input;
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
  const managedField =
    field.cropStand !== undefined ||
    field.residueKgHa !== undefined ||
    field.erosionLossKgHa !== undefined;
  const settledTillage = tillagePolicySettlement(field);
  const slopePct = field.soilClass.startsWith('C')
    ? 6
    : field.soilClass.startsWith('B')
      ? 3
      : 1;
  let drainage = field.drainage;
  if (
    drainage?.tileInstalled === true &&
    drainage.tile !== null &&
    drainage.tileBlowout !== true
  ) {
    const repairPending =
      state.workOrders.some(
        (order) =>
          order.fieldId === field.id &&
          order.effectData?.kind === 'repair_tile' &&
          !['complete', 'cancelled', 'failed'].includes(order.status),
      ) || repairOrders.some((order) => order.fieldId === field.id);
    if (!repairPending) {
      const probability = stormTileBlowoutProbability({
        rainMm: drought ? 0 : localWeather.precipMm,
        windMs: localWeather.windMs,
        slopePct,
        tileCondition: drainage.tileCondition ?? 1,
        outletBlocked: drainage.outletBlocked === true,
      });
      const roll = uniform(
        seed,
        'weather',
        context.completedClock.yearIndex * 365 + context.completedClock.day,
        `tile-blowout:${field.id}`,
        0,
      );
      if (probability > 0 && roll < probability) {
        const blown = applyTileBlowout(drainage);
        drainage = blown.field;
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
            message: `Storm blew out tile on ${field.id}; repair work queued`,
          });
        }
        const repairPlan = planOperation(
          {
            acres: field.acres,
            widthM: field.widthM,
            lengthM: field.lengthM,
          },
          {
            implementWidthM: 6,
            speedKmh: 6,
            baseEfficiency: 0.8,
          },
        );
        repairOrders.push(
          createWorkOrder({
            id: `WO-${String(nextWorkOrderNumber++).padStart(3, '0')}`,
            operation: 'construct',
            fieldId: field.id,
            acres: field.acres,
            plan: repairPlan,
            createdTick: context.completedClock.ticks,
            effectData: {
              kind: 'repair_tile',
              repairCostCents: blown.repairCostCents,
            },
          }),
        );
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
      });
    }
  }
  const coverPct =
    (field.cropStand === undefined ? 0.1 : 0.6) +
    Math.min(0.2, (settledTillage.residueKgHa ?? 0) / 20000);
  const precipitationMm = drought ? 0 : localWeather.precipMm / 4;
  const drainageRetentionFactor = controlledDrainageRetention(
    field.drainage,
    context.completedClock.day,
  );
  const tileDrainageMm =
    drainage === undefined
      ? 0
      : tileDrainageForSoilWater({
          field: drainage,
          waterMm: field.soil.waterMm + precipitationMm,
          fieldCapacityMm: field.soil.fieldCapacityMm,
          drainageRetentionFactor,
        });
  const soilWeatherFlux = updateSoilWithFlux(field.soil, {
    precipMm: precipitationMm,
    et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4,
    airTempC: fieldAirTemp,
    drainageRetentionFactor,
    tileDrainageMm,
  });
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
  const runoffDepthMm = Math.max(
    drought ? 0 : localWeather.precipMm / 4,
    soilWeatherFlux.waterFlux.runoffMm,
  );
  const runoff = managedField
    ? phosphorusPotassiumRunoffKgHa({
        phosphorusKgHa: soilAfterWeather.phosphorusKgHa,
        potassiumKgHa: soilAfterWeather.potassiumKgHa,
        precipMm: runoffDepthMm,
        slopePct,
        coverPct,
      })
    : { phosphorusKgHa: 0, potassiumKgHa: 0 };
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
        );
  if (drainage !== undefined) {
    drainage = { ...drainage, pondDepthMm };
  }
  return {
    microclimate,
    localWeather,
    frostKillMinC,
    fieldAirTemp,
    managedField,
    settledTillage,
    slopePct,
    drainage,
    coverPct,
    soilWeatherFlux,
    soilAfterRunoff,
    runoffDepthMm,
    tileDrainageMm,
    pondDepthMm,
    nextWorkOrderNumber,
  };
}
