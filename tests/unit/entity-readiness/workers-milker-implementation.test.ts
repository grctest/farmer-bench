/** Implementation regressions for the milker entity-readiness fixes MILK-01..MILK-12. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  rollInjury,
  runNightDomainPasses,
} from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import { assertStandingDutiesState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  SKILL_REQUIRED_FOR_CARE_TASK,
  SPECIALTY_FOR_CARE_TASK,
  workerSpecialtyFor,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-milker]]
const SEED = 'workers-milker-impl';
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

function cowIds(count: number) {
  return Array.from({ length: count }, (_, index) => `C-${index + 1}`);
}

function withCows(
  count: number,
): readonly { readonly id: string; readonly herdId: string }[] {
  return cowIds(count).map((id) => ({ id, herdId: 'H-D01' }));
}

function withParlor(
  herdOverrides: Partial<HerdState> = {},
  parlorOverrides: Partial<MachineState> = {},
  base: FarmState = starter(),
): FarmState {
  return {
    ...base,
    machinery: {
      machines: [...base.machinery.machines, parlor(parlorOverrides)],
    },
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
  if (result.code !== 'OK') throw new Error(`hire failed: ${result.code}`);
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

function qualifiedState(
  herdOverrides: Partial<HerdState> = {},
  parlorOverrides: Partial<MachineState> = {},
  skill = 0.6,
): FarmState {
  const hired = hire(withParlor(herdOverrides, parlorOverrides), 'W-M1', skill);
  const assigned = assign(hired, 'W-M1', 'milker');
  if (assigned.code !== 'OK')
    throw new Error(`assign failed: ${assigned.code}`);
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

describe('MILK-01 a cow subset only draws its share of the milk bucket', () => {
  test('positive: six selected cows draw 6/40 of a 40-cow bucket', () => {
    const state = qualifiedState(
      { head: 40, individuals: withCows(40) },
      { parlorStalls: 6 },
    );
    const ids = cowIds(6);
    const result = collect(state, { workerId: 'W-M1', animalIds: ids });
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['quantity'])).toBe(60);
    expect(herdOf(result.state)?.productUnitsByProductId?.milk).toBe(340);
  });

  test('negative: a one-cow subset cannot drain the rest of the bucket', () => {
    const state = qualifiedState(
      { head: 40, individuals: withCows(40) },
      { parlorStalls: 6 },
    );
    const result = collect(state, { workerId: 'W-M1', animalIds: ['C-1'] });
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['quantity'])).toBe(10);
    expect(herdOf(result.state)?.productUnitsByProductId?.milk).toBe(390);
  });
});

describe('MILK-02 specialty accessor and mirror invariant', () => {
  test('positive: worker specialty is readable even when the seam is gone', () => {
    const state = qualifiedState();
    const stripped: FarmState = { ...state, workerSeams: [] };
    expect(workerSpecialtyFor(stripped, 'W-M1')).toBe('milker');
    expect(operatorQualifiedForOperation(stripped, 'W-M1', 'milking')).toBe(
      true,
    );
    const worker = stripped.labour?.workers.find(
      (entry) => entry.id === 'W-M1',
    );
    expect(worker?.specialty).toBe('milker');
  });

  test('negative: a mirror that disagrees with the seam fails the invariant', () => {
    const state = qualifiedState();
    const mismatched: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-M1'
            ? { ...worker, specialty: 'stockperson' }
            : worker,
        ),
      },
    };
    expect(() => assertStandingDutiesState(mismatched)).toThrow();
  });
});

describe('MILK-03 no phantom milking work order or chore ticket', () => {
  test('positive: start_work_order refuses milking and mints no order', () => {
    const state = withParlor();
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const result = invoke('start_work_order', state, {
      operation: 'milking',
      fieldId,
      acres: 5,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state.workOrders).toHaveLength(state.workOrders.length);
  });

  test('negative: assign_task milking routes to manage_livestock', () => {
    const state = qualifiedState();
    const result = invoke('assign_task', state, {
      kind: 'milking',
      workerId: 'W-M1',
      hours: 1,
      instructionText: 'Milk the herd in the morning round',
    });
    expect(result.code).toBe('USE_MANAGE_LIVESTOCK');
    expect(dataOf(result)['enablingTool']).toBe('manage_livestock');
  });
});

describe('MILK-04 standing-duty milking carries the specialty and skill floor', () => {
  test('positive: care-task maps gate milking at the 0.5 milker floor', () => {
    expect(SPECIALTY_FOR_CARE_TASK['milking']).toBe('milker');
    expect(SKILL_REQUIRED_FOR_CARE_TASK['milking']).toBe(0.5);
  });
});

describe('MILK-06 milkingQueued is surfaced and cleared', () => {
  test('positive: blocked collect raises an alert that clears after assignment', () => {
    const state = withParlor();
    const blocked = collect(state, { workerId: 'W-M1' });
    expect(blocked.code).toBe('SPECIALTY_REQUIRED');
    expect(herdOf(blocked.state)?.milkingQueued).toBe(true);
    const observation = buildObservation(blocked.state, { seed: SEED });
    const alert = observation.alerts.find(
      (entry) => entry.id === 'dairy:H-D01:milking_queued',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_workforce action=specialty');

    const hired = hire(blocked.state, 'W-M1', 0.6);
    const assigned = assign(hired, 'W-M1', 'milker');
    expect(assigned.code).toBe('OK');
    expect(herdOf(assigned.state)?.milkingQueued).toBe(false);
    const after = buildObservation(assigned.state, { seed: SEED });
    expect(
      after.alerts.some((entry) => entry.id === 'dairy:H-D01:milking_queued'),
    ).toBe(false);
  });
});

describe('MILK-07 milking feeds performance and coaching', () => {
  test('positive: clean sessions raise the score and unlock coaching', () => {
    let state = qualifiedState({ milkingsPerDay: 3 });
    const before = invoke('get_worker_performance', state, {
      workerId: 'W-M1',
    });
    for (let session = 0; session < 3; session += 1) {
      const result = collect(state, { workerId: 'W-M1' });
      expect(result.code).toBe('OK');
      state = replenishMilk(result.state);
    }
    const after = invoke('get_worker_performance', state, {
      workerId: 'W-M1',
    });
    const beforeData = dataOf(before)['performance'] as
      | { readonly score: number }
      | undefined;
    const afterData = dataOf(after)['performance'] as
      | { readonly score: number }
      | undefined;
    expect(afterData?.score ?? 0).toBeGreaterThan(beforeData?.score ?? 1);
    const coached = invoke('coach_worker', state, { workerId: 'W-M1' });
    expect(coached.code).toBe('OK');
    const warned = invoke('warn_worker', coached.state, { workerId: 'W-M1' });
    expect(warned.code).toBe('OK');
    const warnedScore = Number(dataOf(warned)['score']);
    const coachedScore = Number(dataOf(coached)['score']);
    expect(warnedScore).toBeLessThan(coachedScore);
  });
});

describe('MILK-08 fatigue and animal-handling injury hazard are live', () => {
  test('positive: a 3x 40-cow day raises worker fatigue', () => {
    const state = qualifiedState(
      { head: 40, milkingsPerDay: 3, individuals: withCows(40) },
      { parlorStalls: 6 },
    );
    const result = collect(state, { workerId: 'W-M1', animalIds: cowIds(6) });
    expect(result.code).toBe('OK');
    const worker = result.state.labour?.workers.find(
      (entry) => entry.id === 'W-M1',
    );
    expect(worker?.fatigue ?? 0).toBeGreaterThan(0);
  });

  test('positive: animal handling lowers the injury threshold', () => {
    const state = qualifiedState();
    const worker = state.labour?.workers.find((entry) => entry.id === 'W-M1');
    if (worker === undefined) throw new Error('missing worker');
    const tired = { ...worker, fatigue: 100 };
    let injured = false;
    for (let index = 0; index < 20_000 && !injured; index += 1) {
      const rolled = rollInjury(
        state,
        tired,
        5,
        `injury-seed-${index}`,
        1,
        0,
        1.6,
        5,
      );
      if (rolled !== undefined) injured = true;
    }
    expect(injured).toBe(true);
  });

  test('negative: without animal handling a 5-hour day cannot injure', () => {
    const state = qualifiedState();
    const worker = state.labour?.workers.find((entry) => entry.id === 'W-M1');
    if (worker === undefined) throw new Error('missing worker');
    expect(
      rollInjury(state, { ...worker, fatigue: 100 }, 5, SEED, 1, 0, 1.6),
    ).toBeUndefined();
  });
});

describe('MILK-10 owner milking charges owner hours and uses the owner factor', () => {
  test('positive: owner-only milking increments owner hours', () => {
    const state = withParlor();
    const result = collect(state, { workerId: 'W-owner' });
    expect(result.code).toBe('OK');
    expect(
      result.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThan(0);
  });

  test('negative: owner quality does not beat a fully trained milker', () => {
    const owner = collect(withParlor(), { workerId: 'W-owner' });
    const base = qualifiedState({}, {}, 1);
    const trained: FarmState = {
      ...base,
      workerSeams: (base.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-M1' ? { ...seam, performanceScore: 1 } : seam,
      ),
    };
    const milker = collect(trained, { workerId: 'W-M1' });
    expect(Number(dataOf(owner)['netPriceMultiplier'])).toBeLessThanOrEqual(
      Number(dataOf(milker)['netPriceMultiplier']),
    );
  });
});

describe('MILK-11 overtime applies when the day exceeds the shift', () => {
  test('positive: a long parlour day pays the overtime multiplier', () => {
    const state = qualifiedState(
      { head: 160, milkingsPerDay: 2 },
      { parlorStalls: 500 },
    );
    const workerBefore = state.labour?.workers.find(
      (entry) => entry.id === 'W-M1',
    );
    const result = collect(state, { workerId: 'W-M1' });
    expect(result.code).toBe('OK');
    const shift = workerBefore?.shiftHours ?? 8;
    const dayHours = Math.ceil(((160 * 2.5 * 2) / 40) * 100) / 100;
    const wage = workerBefore?.hourlyWageCents ?? 2_000;
    const expected = shift * wage + Math.max(0, dayHours - shift) * wage * 1.5;
    expect(Number(dataOf(result)['milkingWageCents'])).toBe(
      Math.round(expected),
    );
  });
});

describe('MILK-12 recovery anchors are exported', () => {
  test('positive: rollInjury and runNightDomainPasses are importable', () => {
    expect(typeof rollInjury).toBe('function');
    expect(typeof runNightDomainPasses).toBe('function');
  });
});
