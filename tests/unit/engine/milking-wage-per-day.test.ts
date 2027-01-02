/**
 * Wave 9: the milking day wage is settled once per herd-day from a persisted
 * paid marker, not from the session count. An owner-first milking must not
 * consume the hired milker's day wage, and a worker-first milking must not let
 * a later session charge the whole-day crew cost again.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  dayOrdinal,
  milkingSessionHours,
  parlorMilkingHours,
} from '../../../src/farmbench/engine/machinery.ts';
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
const SEED = 'wave9-milking-wage-per-day';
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

function herdOf(state: FarmState): HerdState | undefined {
  return state.livestock.find((herd) => herd.id === HERD_ID);
}

/** A staffed parlor herd on the requested milking cadence. */
function qualifiedState(milkingsPerDay: 2 | 3 = 2): FarmState {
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

function collect(state: FarmState, workerId?: string): ToolInvocationResult {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: HERD_ID,
    ...(workerId === undefined ? {} : { workerId }),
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

const DAY_WAGE_CENTS = Math.round(
  parlorMilkingHours(HERD_HEAD, 2) * WAGE_CENTS_PER_HOUR,
);
// Three sessions in one day need the 3x cadence under the cadence cap.
const TRIPLE_DAY_WAGE_CENTS = Math.round(
  parlorMilkingHours(HERD_HEAD, 3) * WAGE_CENTS_PER_HOUR,
);

describe('parlor hours share one session authority', () => {
  test('a session is the day divided by the cadence and keeps one rate', () => {
    expect(milkingSessionHours(40)).toBe(2.5);
    expect(parlorMilkingHours(40, 1)).toBe(2.5);
    expect(parlorMilkingHours(40, 2)).toBe(5);
    expect(parlorMilkingHours(40, 3)).toBe(7.5);
    expect(parlorMilkingHours(40, 1)).toBe(milkingSessionHours(40));
  });

  test('empty and invalid inputs settle at zero hours', () => {
    expect(milkingSessionHours(0)).toBe(0);
    expect(milkingSessionHours(Number.NaN)).toBe(0);
    expect(milkingSessionHours(-4)).toBe(0);
    expect(parlorMilkingHours(40, 0)).toBe(0);
    expect(parlorMilkingHours(40, -1)).toBe(0);
    expect(parlorMilkingHours(40, Number.NaN)).toBe(0);
  });
});

describe('milking day wage is paid once per herd-day', () => {
  test('owner-first does not consume the hired milker day wage', () => {
    const opening = qualifiedState(3);
    const owner = collect(opening, 'W-owner');
    expect(owner.code).toBe('OK');
    expect(wageOf(owner)).toBe(0);
    expect(herdOf(owner.state)?.milkingWagePaidOrdinal).toBeUndefined();

    const first = collect(replenishMilk(owner.state), WORKER_ID);
    expect(first.code).toBe('OK');
    expect(wageOf(first)).toBe(TRIPLE_DAY_WAGE_CENTS);
    expect(herdOf(first.state)?.milkingWagePaidOrdinal).toBe(
      dayOrdinal(opening.clock.yearIndex, opening.clock.day),
    );

    const second = collect(replenishMilk(first.state), WORKER_ID);
    expect(second.code).toBe('OK');
    expect(wageOf(second)).toBe(0);
    expect(workerAccrued(second.state) - workerAccrued(opening)).toBe(
      TRIPLE_DAY_WAGE_CENTS,
    );
  });

  test('owner-first on a 3x herd still pays the full 3x day wage once', () => {
    const opening = qualifiedState(3);
    const owner = collect(opening, 'W-owner');
    expect(owner.code).toBe('OK');
    expect(wageOf(owner)).toBe(0);

    const first = collect(replenishMilk(owner.state), WORKER_ID);
    expect(first.code).toBe('OK');
    expect(wageOf(first)).toBe(
      Math.round(parlorMilkingHours(HERD_HEAD, 3) * WAGE_CENTS_PER_HOUR),
    );
    const second = collect(replenishMilk(first.state), WORKER_ID);
    expect(second.code).toBe('OK');
    expect(wageOf(second)).toBe(0);
  });

  test('worker-first pays the day wage once and owner sessions add none', () => {
    const opening = qualifiedState(3);
    const first = collect(opening, WORKER_ID);
    expect(first.code).toBe('OK');
    expect(wageOf(first)).toBe(TRIPLE_DAY_WAGE_CENTS);

    const owner = collect(replenishMilk(first.state), 'W-owner');
    expect(owner.code).toBe('OK');
    expect(wageOf(owner)).toBe(0);

    const second = collect(replenishMilk(owner.state), WORKER_ID);
    expect(second.code).toBe('OK');
    expect(wageOf(second)).toBe(0);
    expect(workerAccrued(second.state) - workerAccrued(opening)).toBe(
      TRIPLE_DAY_WAGE_CENTS,
    );
  });

  test('the paid marker is a bounded day ordinal that resets each day', () => {
    const opening = qualifiedState();
    const first = collect(opening, WORKER_ID);
    expect(first.code).toBe('OK');
    const marker = herdOf(first.state)?.milkingWagePaidOrdinal;
    expect(Number.isSafeInteger(marker)).toBe(true);
    expect(marker).toBeGreaterThanOrEqual(1);

    const nextDay: FarmState = {
      ...replenishMilk(first.state),
      clock: { ...first.state.clock, day: first.state.clock.day + 1 },
    };
    const tomorrow = collect(nextDay, WORKER_ID);
    expect(tomorrow.code).toBe('OK');
    expect(wageOf(tomorrow)).toBe(DAY_WAGE_CENTS);
    expect(herdOf(tomorrow.state)?.milkingWagePaidOrdinal).toBe(
      dayOrdinal(nextDay.clock.yearIndex, nextDay.clock.day),
    );
  });

  test('an owner-only day never marks the herd or pays a milker', () => {
    const base = starter();
    const opening: FarmState = {
      ...base,
      machinery: { machines: [...base.machinery.machines, parlor()] },
      livestock: [...base.livestock, dairyHerd()],
    };
    const first = collect(opening, 'W-owner');
    expect(first.code).toBe('OK');
    const second = collect(replenishMilk(first.state), 'W-owner');
    expect(second.code).toBe('OK');
    expect(wageOf(first)).toBe(0);
    expect(wageOf(second)).toBe(0);
    expect(herdOf(second.state)?.milkingWagePaidOrdinal).toBeUndefined();
    expect(second.state.labour?.workers ?? []).toHaveLength(0);
  });
});
