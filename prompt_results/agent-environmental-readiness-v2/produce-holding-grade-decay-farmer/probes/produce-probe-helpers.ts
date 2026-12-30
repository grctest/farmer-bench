/**
 * Shared fixed-seed helpers for the produce-holding grade-decay probes
 * (prompt 74). No model provider is called; every value comes from the
 * deterministic engine on seed "1".
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import type { FarmState, InventoryLotState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';

export const SEED = '1';
export const PUMPKIN_LOT_ID = 'L-PROBE-PUMPKIN';
export const HARVEST_DAY = 280; // inside the pumpkin harvest window (Oct 1-20)
export const LOT_QUANTITY_LB = 5000;
export const LOT_UNIT_VALUE_CENTS_PER_LB = 4; // pumpkin spot_reference cents/lb

export type Catalog = Awaited<ReturnType<typeof loadCatalogBundle>>;

export interface ProduceLotOptions {
  readonly id?: string;
  readonly storedDay?: number;
  readonly temperatureC?: number;
  readonly relativeHumidityPct?: number;
  readonly grade?: string | null;
  readonly quantity?: number;
  readonly storageLossPct?: number;
  readonly bruisePct?: number;
  readonly withQuality?: boolean;
}

/**
 * Builds a harvested pumpkin lot that mirrors what `harvestQualityOverlay`
 * stamps on a sound mature pumpkin at harvest: handlingClass produce,
 * storability 1, storageLossPct 0, holding temp/RH at the catalog midpoint,
 * and no grade string (a sound produce lot carries grade null).
 */
export function makeProduceLot(
  options: ProduceLotOptions = {},
): InventoryLotState {
  const quantity = options.quantity ?? LOT_QUANTITY_LB;
  const storedDay = options.storedDay ?? HARVEST_DAY;
  const base: InventoryLotState = {
    id: options.id ?? PUMPKIN_LOT_ID,
    productId: 'pumpkin',
    quantity,
    unit: 'lb',
    valueCents: quantity * LOT_UNIT_VALUE_CENTS_PER_LB,
    grade: options.grade === undefined ? null : options.grade,
    ...(options.bruisePct === undefined ? {} : { bruisePct: options.bruisePct }),
    ...(options.withQuality === false
      ? {}
      : {
          storageQuality: {
            cropId: 'pumpkin',
            handlingClass: 'produce' as const,
            storability: 1,
            storageLossPct: options.storageLossPct ?? 0,
            holdingTempC: options.temperatureC ?? 11.5,
            holdingRhPct: options.relativeHumidityPct ?? 72.5,
            storedYearIndex: 0,
            storedDay,
          },
        }),
  };
  return base;
}

export async function sessionWithLot(
  catalog: Catalog,
  lot: InventoryLotState,
  day: number,
  phase: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning',
): Promise<ToolSession> {
  const created = await createRun({ seed: SEED, catalog });
  const state: FarmState = {
    ...created.state,
    clock: {
      ...created.state.clock,
      yearIndex: 0,
      day,
      phase,
      ticks: (day - 1) * 4 + ['morning', 'afternoon', 'evening', 'night'].indexOf(phase),
    },
    inventory: [
      ...created.state.inventory.filter((candidate) => candidate.id !== lot.id),
      lot,
    ],
  };
  return createSession({ ...created, state });
}

export function lotOf(session: ToolSession, lotId = PUMPKIN_LOT_ID): InventoryLotState | undefined {
  return session.run.state.inventory.find((lot) => lot.id === lotId);
}

/**
 * Runs the real simulation tick for the given day's Night close. `runTick`
 * advances the phase, so the clock is pinned at `night` before the call to
 * make `completedClock.phase === 'night'` for the decay writers.
 */
export function runNightTick(
  session: ToolSession,
  day: number,
): void {
  const pinned: FarmState = {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      yearIndex: 0,
      day,
      phase: 'night',
      ticks: (day - 1) * 4 + 3,
    },
  };
  session.run = {
    ...session.run,
    state: runTick(pinned, session.systems, { seed: SEED }, undefined, { validate: false }),
  };
}

export async function invoke(session: ToolSession, name: string, args: Record<string, unknown>) {
  return invokeTool(session, name, args);
}

export function round(value: number | undefined | null, places = 6): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return value === undefined ? null : null;
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

export function summarizeLot(lot: InventoryLotState | undefined): Record<string, unknown> | null {
  if (lot === undefined) return null;
  const quality = lot.storageQuality;
  return {
    id: lot.id,
    productId: lot.productId,
    quantity: lot.quantity,
    unit: lot.unit,
    valueCents: lot.valueCents,
    grade: lot.grade,
    storageLossPct: round(quality?.storageLossPct),
    chillingPct: round(quality?.chillingPct),
    holdingTempC: quality?.holdingTempC ?? null,
    holdingRhPct: quality?.holdingRhPct ?? null,
    clampCondition: quality?.clampCondition ?? null,
    storedDay: quality?.storedDay ?? null,
    storedYearIndex: quality?.storedYearIndex ?? null,
  };
}
