/**
 * Wave 8: dairy milking wages follow the herd's persisted 2x/3x cadence.
 * A 3x routine costs 1.5x the crew hours of a 2x routine, and the day's crew
 * cost is settled once rather than repeated on every session.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { parlorMilkingHours } from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-milker]]
const catalog = await loadCatalogBundle();
const SEED = 'wave8-milking-wage';
const HERD_ID = 'H-D01';
const PARLOR_ID = 'M-PARLOR';
const WORKER_ID = 'W-M1';
const WAGE_CENTS_PER_HOUR = 2_000;
const HERD_HEAD = 4;

function starter(): FarmState {
  return buildStartingState(catalog);
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: PARLOR_ID,
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    purchaseCostCents: 9_000_000,
    parlorStalls: 6,
    ...overrides,
  };
}

function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: HERD_ID,
    speciesId: 'dairy_cow',
    head: HERD_HEAD,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 10_000,
    productUnitsByProductId: { milk: 400 },
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** A staffed parlor herd on the requested milking cadence. */
function qualifiedState(milkingsPerDay: 2 | 3): FarmState {
  const base = starter();
  const primed: FarmState = {
    ...base,
    machinery: { machines: [...base.machinery.machines, parlor()] },
    livestock: [...base.livestock, dairyHerd({ milkingsPerDay })],
  };
  const hired = invoke('hire_worker', primed, {
    workerId: WORKER_ID,
    role: 'operator',
    skill: 0.6,
    hourlyWageCents: WAGE_CENTS_PER_HOUR,
  });
  if (hired.code !== 'OK') throw new Error(`hire failed: ${hired.code}`);
  const assigned = invoke('manage_workforce', hired.state, {
    action: 'specialty',
    workerId: WORKER_ID,
    specialty: 'milker',
  });
  if (assigned.code !== 'OK')
    throw new Error(`assign failed: ${assigned.code}`);
  return assigned.state;
}

function replenishMilk(state: FarmState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === HERD_ID
        ? {
            ...herd,
            productUnitsByProductId: {
              ...(herd.productUnitsByProductId ?? {}),
              milk: 400,
            },
          }
        : herd,
    ),
  };
}

function collect(state: FarmState): ToolInvocationResult {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: HERD_ID,
    workerId: WORKER_ID,
  });
}

function wageOf(result: ToolInvocationResult): number {
  return Number(dataOf(result)['milkingWageCents'] ?? 0);
}

function workerAccrued(state: FarmState): number {
  return (
    state.labour?.workers.find((worker) => worker.id === WORKER_ID)
      ?.payAccruedCents ?? 0
  );
}

/** Runs one full day of sessions and sums the wages the milker accrues. */
function milkFullDay(milkingsPerDay: 2 | 3): {
  totalWageCents: number;
  accruedCents: number;
} {
  const opening = qualifiedState(milkingsPerDay);
  let state = opening;
  let totalWageCents = 0;
  for (let session = 0; session < milkingsPerDay; session += 1) {
    const result = collect(state);
    expect(result.code).toBe('OK');
    totalWageCents += wageOf(result);
    state = replenishMilk(result.state);
  }
  return {
    totalWageCents,
    accruedCents: workerAccrued(state) - workerAccrued(opening),
  };
}

describe('milking wage scales with the herd cadence', () => {
  test('the first session prices the whole 2x or 3x day, not one flat session', () => {
    const twice = collect(qualifiedState(2));
    const thrice = collect(qualifiedState(3));
    expect(twice.code).toBe('OK');
    expect(thrice.code).toBe('OK');
    expect(wageOf(twice)).toBe(
      Math.round(parlorMilkingHours(HERD_HEAD, 2) * WAGE_CENTS_PER_HOUR),
    );
    expect(wageOf(thrice)).toBe(
      Math.round(parlorMilkingHours(HERD_HEAD, 3) * WAGE_CENTS_PER_HOUR),
    );
    expect(wageOf(thrice)).toBeGreaterThan(wageOf(twice));
  });

  test('a full 3x day accrues 1.5x the wages of a full 2x day', () => {
    const twice = milkFullDay(2);
    const thrice = milkFullDay(3);
    const twiceExpected = Math.round(
      parlorMilkingHours(HERD_HEAD, 2) * WAGE_CENTS_PER_HOUR,
    );
    const thriceExpected = Math.round(
      parlorMilkingHours(HERD_HEAD, 3) * WAGE_CENTS_PER_HOUR,
    );
    expect(twice.totalWageCents).toBe(twiceExpected);
    expect(thrice.totalWageCents).toBe(thriceExpected);
    expect(thrice.totalWageCents * 2).toBe(twice.totalWageCents * 3);
    // The worker's accrual matches the reported wage exactly once per day.
    expect(twice.accruedCents).toBe(twiceExpected);
    expect(thrice.accruedCents).toBe(thriceExpected);
  });

  test('a 3x herd milked twice still pays the scheduled 3x crew cost', () => {
    let state = qualifiedState(3);
    let totalWageCents = 0;
    for (let session = 0; session < 2; session += 1) {
      const result = collect(state);
      expect(result.code).toBe('OK');
      totalWageCents += wageOf(result);
      state = replenishMilk(result.state);
    }
    expect(totalWageCents).toBe(
      Math.round(parlorMilkingHours(HERD_HEAD, 3) * WAGE_CENTS_PER_HOUR),
    );
  });
});
