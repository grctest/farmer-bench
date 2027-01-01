/** Settles field weather, soil water and trafficability before the scheduler.
 *
 * Purpose: the scheduler gates work on the current tick's trafficability and
 * soil state, so the producer must run before the consumer. This slot settles
 * each field's weather/soil flux, computes trafficability, writes
 * `field.trafficable` plus the writer tick, and caches the settlement so the
 * crop-evolution pass in `agronomy` does not settle the same field twice.
 * Owner: engine/field-conditions.ts. Sync: `fieldConditions` must sit after
 * `events` and before `scheduler` in `CANONICAL_SYSTEM_ORDER` and
 * `standardSystemNames`.
 */
// @lat: [[simulation#Simulation core#Tick ordering]]
import { settleFieldWeatherAndSoil } from './agronomy-field-weather.ts';
import { droughtActiveForState, isEventActive } from './events.ts';
import {
  highestWorkOrderSequence,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import type { FarmState, NoticeState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem, TickSystemContext } from './tick.ts';
import { fieldTrafficableForWork } from './tile-drainage.ts';
import { advanceWaterOpsNight } from './water-operations.ts';
import type { BurstRepairRecord } from './water-rights.ts';
import { weatherForRunDay } from './weather.ts';
import { advanceWorkWindowNight } from './work-windows.ts';

/** One field's settled weather/soil output, reused by the agronomy crop pass. */
export interface FieldConditionsSettlement {
  readonly settlement: ReturnType<typeof settleFieldWeatherAndSoil>;
  readonly trafficable: boolean;
}

/** Tick-scoped settlement cache shared between `fieldConditions` and `agronomy`. */
export interface FieldConditionsCache {
  readonly tick: number;
  readonly seed: string;
  readonly byField: Map<string, FieldConditionsSettlement>;
  readonly burstRepairs: readonly BurstRepairRecord[];
}

const FIELD_CONDITIONS_CACHE_KEY = '__farmbenchFieldConditionsCache';

/** Reads the settlement produced earlier in this same tick, when present. */
export function readFieldConditionsCache(
  context: Readonly<Record<string, unknown>>,
  tick: number,
): FieldConditionsCache | undefined {
  const cache = (
    context as { readonly [FIELD_CONDITIONS_CACHE_KEY]?: FieldConditionsCache }
  )[FIELD_CONDITIONS_CACHE_KEY];
  if (cache === undefined || cache.tick !== tick) return undefined;
  return cache;
}

function attachFieldConditionsCache(
  context: Readonly<Record<string, unknown>>,
  cache: FieldConditionsCache,
): void {
  (
    context as {
      [FIELD_CONDITIONS_CACHE_KEY]?: FieldConditionsCache;
    }
  )[FIELD_CONDITIONS_CACHE_KEY] = cache;
}

/**
 * Builds the pre-scheduler field-conditions system.
 *
 * Runs the field weather/soil settle for every field (including the classes
 * `agronomy` skips, so no field keeps an untested creation-default
 * trafficability), persists `trafficable` + `trafficabilityWrittenTick`, and
 * refreshes the upcoming-day work-window cache on the Night-close tick so the
 * scheduler reads the new day's window in the same tick.
 */
export function createFieldConditionsSystem(): TickSystem {
  return {
    name: 'fieldConditions',
    run: (rawState, context) => {
      const seed = systemSeed(context);
      const completedClock = context.completedClock;
      const armedState =
        completedClock.phase === 'night'
          ? advanceWaterOpsNight(rawState, completedClock, seed)
          : rawState;
      // Cache the upcoming day's flags before the scheduler reads them: the
      // Night-close tick is where the next morning's window is established.
      const state =
        completedClock.phase === 'night'
          ? advanceWorkWindowNight(armedState, completedClock, seed, {
              activeEvents: armedState.events,
              completedTick: completedClock.ticks,
            })
          : armedState;
      const weather = weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        events: state.events,
        tick: completedClock.ticks,
      });
      const drought = isEventActive(
        state.events,
        'drought',
        completedClock.ticks,
      );
      const droughtForEt = droughtActiveForState(state, completedClock);
      const frost = isEventActive(state.events, 'frost', completedClock.ticks);
      const floodActive = isEventActive(
        state.events,
        'flood',
        completedClock.ticks,
      );
      const notices: NoticeState[] = [];
      const repairOrders: WorkOrderState[] = [];
      const burstRepairs: BurstRepairRecord[] = [];
      const byField = new Map<string, FieldConditionsSettlement>();
      const writtenTick = state.clock.ticks;
      const fields = state.fields.map((field) => {
        const settlement = settleFieldWeatherAndSoil({
          state,
          field,
          weather,
          seed,
          context,
          drought,
          droughtForEt,
          frost,
          notices,
          repairOrders,
          burstRepairs,
        });
        const soilTrafficable = fieldTrafficableForWork(
          {
            ...field,
            soil: settlement.soilAfterRunoff,
            ...(settlement.drainage === undefined
              ? {}
              : { drainage: settlement.drainage }),
          },
          completedClock.day,
        );
        const trafficable =
          !floodActive &&
          (soilTrafficable ||
            (field as unknown as { readonly trafficOverride?: boolean })
              .trafficOverride === true);
        byField.set(field.id, { settlement, trafficable });
        return {
          ...field,
          ...(settlement.drainage === field.drainage
            ? {}
            : { drainage: settlement.drainage }),
          ...(Math.abs(settlement.pondDepthMm - (field.pondDepthMm ?? 0)) < 1e-9
            ? {}
            : { pondDepthMm: settlement.pondDepthMm }),
          ...(settlement.settledTillage.residueKgHa === undefined ||
          settlement.settledTillage.residueKgHa === field.residueKgHa
            ? {}
            : { residueKgHa: settlement.settledTillage.residueKgHa }),
          soil: settlement.soilAfterRunoff,
          trafficable,
          trafficabilityWrittenTick: writtenTick,
        };
      });
      const next: FarmState = {
        ...state,
        fields,
        ...(repairOrders.length === 0
          ? {}
          : {
              workOrderIdSequence: Math.max(
                state.workOrderIdSequence ?? 0,
                highestWorkOrderSequence([
                  ...state.workOrders,
                  ...repairOrders,
                ]),
              ),
              workOrders: [...state.workOrders, ...repairOrders],
            }),
        ...(notices.length === 0
          ? {}
          : { notices: [...state.notices, ...notices] }),
      };
      attachFieldConditionsCache(context, {
        tick: writtenTick,
        seed,
        byField,
        burstRepairs,
      });
      return next;
    },
  };
}
