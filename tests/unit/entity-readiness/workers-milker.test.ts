/** Acceptance regressions for the milker entity-readiness fixes (MK-01..MK-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import { WORK_ORDER_OPERATIONS } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  SPECIALTY_TASK_REQUIREMENTS,
  TASK_KIND_SPECS,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { WORKER_SPECIALTIES } from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-milker]]
const SEED = 'workers-milker';
const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = { catalog, seed: SEED };

function starter(): FarmState {
  return buildStartingState(catalog);
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: 'M-PARLOR',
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
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 4,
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

function withParlor(
  herdOverrides: Partial<HerdState> = {},
  base: FarmState = starter(),
): FarmState {
  return {
    ...base,
    machinery: { machines: [...base.machinery.machines, parlor()] },
    livestock: [...base.livestock, dairyHerd(herdOverrides)],
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function herdOf(state: FarmState): HerdState | undefined {
  return state.livestock.find((herd) => herd.id === 'H-D01');
}

function hire(
  state: FarmState,
  workerId: string,
  skill = 0.6,
  wage = 2_000,
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role: 'operator',
    skill,
    hourlyWageCents: wage,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function assign(
  state: FarmState,
  workerId: string,
  specialty: string,
): ToolInvocationResult {
  return invoke('manage_workforce', state, {
    action: 'specialty',
    workerId,
    specialty,
  });
}

function qualifiedState(skill = 0.6, specialty = 'milker'): FarmState {
  const hired = hire(withParlor(), 'W-M1', skill);
  const assigned = assign(hired, 'W-M1', specialty);
  expect(assigned.code).toBe('OK');
  return assigned.state;
}

function collect(state: FarmState, args: Record<string, unknown> = {}) {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: 'H-D01',
    ...args,
  });
}

function replenishMilk(state: FarmState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-D01'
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

function milkLot(state: FarmState) {
  return state.inventory.find(
    (lot) => lot.productId === 'milk' && 'netPriceMultiplier' in lot,
  ) as
    | (FarmState['inventory'][number] & {
        readonly netPriceMultiplier: number;
        readonly grade: string;
      })
    | undefined;
}

function nightTick(state: FarmState): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(
    { ...state, clock: { ...state.clock, phase: 'night' as const } },
    { completedClock: { ...state.clock, phase: 'night' as const }, seed: SEED },
  ) as FarmState;
}

describe('MK-01 / MK-10 milking is a real specialty-gated operation', () => {
  test('positive: a skilled rested milker binds the collect and drives quality', () => {
    expect(WORK_ORDER_OPERATIONS).toContain('milking');
    expect(SPECIALTY_TASK_REQUIREMENTS['milking']).toBe('milker');
    expect(TASK_KIND_SPECS['milking']?.minSkill).toBe(0.5);
    const state = qualifiedState(0.6);
    expect(operatorQualifiedForOperation(state, 'W-M1', 'milking')).toBe(true);
    const result = collect(state, { workerId: 'W-M1' });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['workerId']).toBe('W-M1');
    expect(milkLot(result.state)).toBeDefined();
    expect(herdOf(result.state)?.milkingQueued).toBe(false);
  });

  test('negative: a stockperson cannot bind milking and no lot is minted', () => {
    const state = qualifiedState(0.8, 'stockperson');
    expect(operatorQualifiedForOperation(state, 'W-M1', 'milking')).toBe(false);
    const result = collect(state, { workerId: 'W-M1' });
    expect(result.code).toBe('SPECIALTY_REQUIRED');
    expect(isKnownToolCode(result.code)).toBe(true);
    expect(dataOf(result)['requiredSpecialty']).toBe('milker');
    expect(dataOf(result)['enablingTool']).toBe(
      'manage_workforce action=specialty',
    );
    expect(milkLot(result.state)).toBeUndefined();
    expect(herdOf(result.state)?.milkingQueued).toBe(true);
  });

  test('negative: sub-floor skill and fabricated ids are rejected at assignment', () => {
    const low = hire(withParlor(), 'W-LOW', 0.4);
    expect(assign(low, 'W-LOW', 'milker').code).toBe('SKILL_TOO_LOW');
    const none = assign(starter(), 'W-GHOST', 'milker');
    expect(none.code).toBe('UNKNOWN_WORKER');
    expect(WORKER_SPECIALTIES.milker.minSkill).toBe(0.5);
  });

  test('negative: owner and non-specialty operations keep their behavior', () => {
    const state = withParlor();
    expect(operatorQualifiedForOperation(state, 'W-owner', 'milking')).toBe(
      true,
    );
    expect(operatorQualifiedForOperation(state, 'W-owner', 'spray')).toBe(true);
    const ownerCollect = collect(state, { workerId: 'W-owner' });
    expect(ownerCollect.code).toBe('OK');
    expect(milkLot(ownerCollect.state)).toBeDefined();
  });
});

describe('MK-02 cadence consumes crew hours and charges the bound hand', () => {
  test('positive: a 3x day reserves more hours and accrues more wages than 2x', () => {
    const twice = collect(qualifiedState(), { workerId: 'W-M1' });
    const thriceState = qualifiedState();
    const thrice = collect(
      {
        ...thriceState,
        livestock: thriceState.livestock.map((herd) =>
          herd.id === 'H-D01' ? { ...herd, milkingsPerDay: 3 as const } : herd,
        ),
      },
      { workerId: 'W-M1' },
    );
    expect(thrice.code).toBe('OK');
    expect(Number(dataOf(thrice)['milkingWageCents'])).toBeGreaterThan(
      Number(dataOf(twice)['milkingWageCents']),
    );
    const twiceCapacity = findTool('get_action_capacity')!.invoke(
      twice.state,
      {},
      context,
    );
    const thriceCapacity = findTool('get_action_capacity')!.invoke(
      thrice.state,
      {},
      context,
    );
    const twiceData = dataOf(twiceCapacity);
    const thriceData = dataOf(thriceCapacity);
    expect(Number(thriceData['milkingHoursReserved'])).toBeGreaterThan(
      Number(twiceData['milkingHoursReserved']),
    );
    expect(Number(thriceData['crewHours'])).toBeLessThan(
      Number(twiceData['crewHours']),
    );
    const worker = twice.state.labour?.workers.find((w) => w.id === 'W-M1');
    expect(worker?.payAccruedCents).toBeGreaterThan(0);
  });

  test('negative: an unstaffed parlor queues the milking with no wage accrual', () => {
    const state = withParlor();
    const blocked = collect(state, { workerId: 'W-M1' });
    expect(blocked.code).toBe('SPECIALTY_REQUIRED');
    expect(herdOf(blocked.state)?.milkingQueued).toBe(true);
    expect(blocked.state.labour?.workers ?? []).toHaveLength(0);
    const hired = hire(state, 'W-NEW', 0.7);
    const assigned = assign(hired, 'W-NEW', 'milker');
    expect(assigned.code).toBe('OK');
    const retry = collect(assigned.state, { workerId: 'W-NEW' });
    expect(retry.code).toBe('OK');
    expect(herdOf(retry.state)?.milkingQueued).toBe(false);
  });
});

describe('MK-03 injured / exhausted hands leave the parlor', () => {
  test('positive: an injured milker blocks collect and a rested replacement clears it', () => {
    const hired = hire(withParlor(), 'W-M1', 0.6);
    const assigned = assign(hired, 'W-M1', 'milker');
    const injured: FarmState = {
      ...assigned.state,
      labour: {
        ...(assigned.state.labour ?? { wagesPayableCents: 0 }),
        workers: (assigned.state.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-M1'
            ? {
                ...worker,
                injury: {
                  kind: 'sprain' as const,
                  severity: 'minor' as const,
                  daysRemaining: 2,
                },
              }
            : worker,
        ),
      },
    };
    const blocked = collect(injured, { workerId: 'W-M1' });
    expect(blocked.code).toBe('WORKER_UNAVAILABLE');
    expect(milkLot(blocked.state)).toBeUndefined();
    expect(herdOf(blocked.state)?.milkingQueued).toBe(true);
    const restedHire = hire(injured, 'W-M2', 0.8);
    const rested = assign(restedHire, 'W-M2', 'milker');
    const cleared = collect(rested.state, { workerId: 'W-M2' });
    expect(cleared.code).toBe('OK');
    expect(herdOf(cleared.state)?.milkingQueued).toBe(false);
  });

  test('negative: a caller-supplied workerAvailable flag cannot clear the gate', () => {
    const state = qualifiedState();
    const exhausted: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-M1' ? { ...worker, fatigue: 95 } : worker,
        ),
      },
    };
    const blocked = collect(exhausted, {
      workerId: 'W-M1',
      workerAvailable: true,
    });
    expect(blocked.code).toBe('WORKER_UNAVAILABLE');
    expect(dataOf(blocked)['enablingTool']).toBe('rest_worker');
    expect(milkLot(blocked.state)).toBeUndefined();
  });
});

describe('MK-04 parlor readiness is observable', () => {
  test('positive: observation and dairy status expose specialty and recovery tools', () => {
    const before = buildObservation(withParlor(), { seed: SEED });
    expect(before.readiness.crew[0]?.specialty ?? null).toBeNull();
    const state = qualifiedState();
    const after = buildObservation(state, { seed: SEED });
    expect(after.readiness.crew[0]).toMatchObject({
      specialty: 'milker',
      parlorQualified: true,
    });
    const status = invoke('manage_dairy', state, {
      action: 'get_dairy_status',
      herdId: 'H-D01',
    });
    expect(status.code).toBe('OK');
    expect(dataOf(status)).toMatchObject({
      milkingsPerDay: 2,
      missedMilkings: 0,
      milkingsToday: 0,
      scc: 100,
      mastitis: 0,
    });
    expect(dataOf(status)['enablingTool']).toBe(
      'manage_workforce action=specialty',
    );
  });

  test('negative: a non-milker never reports parlorQualified and withdrawal publishes ticks', () => {
    const stock = qualifiedState(0.8, 'stockperson');
    const crew = buildObservation(stock, { seed: SEED }).readiness.crew[0];
    expect(crew?.specialty).toBe('stockperson');
    expect(crew?.parlorQualified).toBe(false);
    const treated: FarmState = {
      ...stock,
      livestock: stock.livestock.map((herd) =>
        herd.id === 'H-D01'
          ? {
              ...herd,
              treatments: [
                {
                  id: 'TREAT-1',
                  groupId: 'H-D01',
                  product: 'antibiotic',
                  startedTick: stock.clock.ticks,
                  withdrawalTicks: 48,
                },
              ],
            }
          : herd,
      ),
    };
    const status = invoke('manage_dairy', treated, {
      action: 'get_dairy_status',
      herdId: 'H-D01',
    });
    expect(Number(dataOf(status)['withdrawalTicksRemaining'])).toBeGreaterThan(
      0,
    );
    expect(dataOf(status)['enablingTool']).toBe(
      'manage_livestock action=treat',
    );
  });
});

describe('MK-05 skill and performance price milk quality', () => {
  test('positive: a coached hand settles above a neutral hand', () => {
    const neutral = collect(qualifiedState(), { workerId: 'W-M1' });
    const base = qualifiedState();
    const coached: FarmState = {
      ...base,
      workerSeams: (base.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-M1' ? { ...seam, performanceScore: 1 } : seam,
      ),
    };
    const priced = collect(coached, { workerId: 'W-M1' });
    expect(Number(dataOf(priced)['netPriceMultiplier'])).toBeGreaterThan(
      Number(dataOf(neutral)['netPriceMultiplier']),
    );
  });

  test('negative: caller-supplied skillFactor cannot change settlement', () => {
    const state = qualifiedState();
    const plain = collect(state, { workerId: 'W-M1' });
    const forged = collect(state, { workerId: 'W-M1', skillFactor: 2 });
    expect(dataOf(forged)['netPriceMultiplier']).toBe(
      dataOf(plain)['netPriceMultiplier'],
    );
  });
});

describe('MK-06 specialty requires a live employee', () => {
  test('positive: a resigned hand cannot take a specialty and keeps no seam write', () => {
    const hired = hire(withParlor(), 'W-M1', 0.6);
    const assigned = assign(hired, 'W-M1', 'milker');
    expect(assigned.code).toBe('OK');
    const resigned: FarmState = {
      ...assigned.state,
      labour: {
        ...(assigned.state.labour ?? { wagesPayableCents: 0 }),
        workers: (assigned.state.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-M1'
            ? { ...worker, employed: false, resignedDay: 3 }
            : worker,
        ),
      },
    };
    const rejected = assign(resigned, 'W-M1', 'stockperson');
    expect(rejected.code).toBe('WORKER_NOT_EMPLOYED');
    expect(isKnownToolCode(rejected.code)).toBe(true);
    expect(
      rejected.state.workerSeams?.find((seam) => seam.workerId === 'W-M1')
        ?.specialty,
    ).toBe('milker');
  });

  test('negative: a fabricated worker id stays UNKNOWN_WORKER', () => {
    expect(assign(starter(), 'W-NOPE', 'milker').code).toBe('UNKNOWN_WORKER');
  });
});

describe('MK-07 grade and components are frozen on the lot', () => {
  test('positive: a later SCC rise cannot reprice a collected lot', () => {
    const collected = collect(qualifiedState(), { workerId: 'W-M1' });
    const lot = milkLot(collected.state);
    expect(lot).toBeDefined();
    const elevated: FarmState = {
      ...collected.state,
      livestock: collected.state.livestock.map((herd) =>
        herd.id === 'H-D01' ? { ...herd, scc: 650 } : herd,
      ),
    };
    const forged = invoke('sell_product', elevated, {
      product: 'milk',
      qty: 1,
      grade: 'premium',
    });
    const clean = invoke('sell_product', collected.state, {
      product: 'milk',
      qty: 1,
    });
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['milkNetPriceMultiplier']).toBe(
      dataOf(clean)['milkNetPriceMultiplier'],
    );
    expect(dataOf(forged)['milkGrade']).toBe(dataOf(clean)['milkGrade']);
  });

  test('negative: caller-supplied milkFatPct cannot upgrade a lot at sale', () => {
    const collected = collect(qualifiedState(), { workerId: 'W-M1' });
    const plain = invoke('sell_product', collected.state, {
      product: 'milk',
      qty: 1,
    });
    const overridden = invoke('sell_product', collected.state, {
      product: 'milk',
      qty: 1,
      milkFatPct: 9,
      netPriceMultiplier: 4,
    });
    expect(dataOf(overridden)['milkNetPriceMultiplier']).toBe(
      dataOf(plain)['milkNetPriceMultiplier'],
    );
  });
});

describe('MK-08 positive antibiotic screens are persisted and enforced', () => {
  test('positive: a positive screen blocks both collect and sale', () => {
    const screened = invoke('manage_livestock', qualifiedState(), {
      action: 'milk_screen',
      herdId: 'H-D01',
      result: 'positive',
    });
    expect(screened.code).toBe('OK');
    expect(dataOf(screened)['ignoredArgs']).toContain('result');
    const collected = collect(qualifiedState(), { workerId: 'W-M1' });
    const held: FarmState = {
      ...collected.state,
      livestock: collected.state.livestock.map((herd) =>
        herd.id === 'H-D01'
          ? { ...herd, antibioticScreenPositive: true }
          : herd,
      ),
    };
    expect(collect(held, { workerId: 'W-M1' }).code).toBe(
      'ANTIBIOTIC_SCREEN_POSITIVE',
    );
    expect(invoke('sell_product', held, { product: 'milk', qty: 1 }).code).toBe(
      'ANTIBIOTIC_SCREEN_POSITIVE',
    );
  });

  test('negative: a caller false flag cannot clear a persisted positive hold', () => {
    const screened = invoke('manage_livestock', qualifiedState(), {
      action: 'milk_screen',
      herdId: 'H-D01',
      result: 'positive',
    });
    expect(dataOf(screened)['ignoredArgs']).toContain('result');
    const held: FarmState = {
      ...screened.state,
      livestock: screened.state.livestock.map((herd) =>
        herd.id === 'H-D01'
          ? { ...herd, antibioticScreenPositive: true }
          : herd,
      ),
    };
    const attempted = collect(held, {
      workerId: 'W-M1',
      antibioticScreenPositive: false,
    });
    expect(attempted.code).toBe('ANTIBIOTIC_SCREEN_POSITIVE');
    expect(milkLot(attempted.state)).toBeUndefined();
  });
});

describe('MK-09 missed milkings are session-granular', () => {
  test('positive: two of three sessions leave one missed session at Night', () => {
    let state = qualifiedState(0.6);
    state = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'H-D01' ? { ...herd, milkingsPerDay: 3 as const } : herd,
      ),
    };
    state = collect(state, { workerId: 'W-M1' }).state;
    state = collect(replenishMilk(state), { workerId: 'W-M1' }).state;
    expect(herdOf(state)?.milkingsToday).toBe(2);
    const afterNight = nightTick(state);
    expect(herdOf(afterNight)?.missedMilkings).toBe(1);
  });

  test('negative: a complete 2x routine is never penalised', () => {
    let state = qualifiedState();
    state = collect(state, { workerId: 'W-M1' }).state;
    state = collect(replenishMilk(state), { workerId: 'W-M1' }).state;
    expect(herdOf(state)?.milkingsToday).toBe(2);
    expect(herdOf(nightTick(state))?.missedMilkings).toBe(0);
  });

  test('negative: caller-supplied milkingsToday cannot overwrite the counter', () => {
    const state = collect(qualifiedState(), {
      workerId: 'W-M1',
      milkingsToday: 9,
    }).state;
    expect(herdOf(state)?.milkingsToday).toBe(1);
  });
});

describe('MK-11 specialty read-back through manage_workforce', () => {
  test('positive: status echoes the assignment and skill floor', () => {
    const assigned = assign(hire(withParlor(), 'W-M1', 0.6), 'W-M1', 'milker');
    expect(assigned.code).toBe('OK');
    const status = invoke('manage_workforce', assigned.state, {
      action: 'status',
      workerId: 'W-M1',
    });
    expect(status.code).toBe('OK');
    expect(dataOf(status)).toMatchObject({
      workerId: 'W-M1',
      specialty: 'milker',
      minSkill: 0.5,
      skill: 0.6,
    });
    expect(status.state).toBe(assigned.state);
  });

  test('negative: status is read-only and rejects unknown workers', () => {
    const state = qualifiedState();
    const status = invoke('manage_workforce', state, {
      action: 'status',
      workerId: 'W-GHOST',
    });
    expect(status.code).toBe('UNKNOWN_WORKER');
    expect(status.state).toBe(state);
    expect(findTool('manage_workforce')).toBeDefined();
  });
});
