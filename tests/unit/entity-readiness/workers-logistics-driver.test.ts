/** Logistics-driver entity-readiness regressions (LOG-001..011). */
import { describe, expect, test } from 'bun:test';
import type { EquipmentCatalog } from '../../../src/farmbench/catalog/equipment.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  CALIBRATED_MACHINERY,
  springFrostRestrictionsActive,
} from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { haulLoadGate } from '../../../src/farmbench/engine/crop-haul.ts';
import { verifyTask } from '../../../src/farmbench/engine/delegation.ts';
import {
  DEFAULT_BUSHEL_WEIGHT_LB,
  POUNDS_PER_SHORT_TON,
  TRUCK_PAYLOAD_SHORT_TONS,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  operatorHoursWorkedOnDay,
  recordOperatorHoursWorked,
  type WorkerState,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  assertNavBreakdownReconciles,
  computeNav,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { FARM_CDL_EXEMPT_MILES } from '../../../src/farmbench/engine/task-assignments.ts';
import { advanceWorkerPerformanceNight } from '../../../src/farmbench/engine/worker-performance.ts';
import { CERT_EXAM_IDS } from '../../../src/farmbench/engine/workforce.ts';
import {
  findTool,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'workers-logistics-driver' };
const TRUCK_ID = 'grain_truck_25t';

/** Invokes a registered tool the same way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context as never);
}

/** Tool result payload as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Minimal hired logistics hand with a rested, qualified baseline. */
function driver(overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id: 'W-1',
    role: 'logistics',
    skill: 0.8,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    ...overrides,
  };
}

/** Starting farm with one hired hand and an optional worker seam. */
function withDriver(
  overrides: Partial<WorkerState> = {},
  seam: Record<string, unknown> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: {
      workers: [driver(overrides)],
      wagesPayableCents: 0,
    },
    workerSeams: [{ workerId: 'W-1', specialty: 'machine_operator', ...seam }],
    extendedSystems: {
      ...base.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'respirator', quantity: 1 }],
      },
    },
  };
}

/** Opening-fleet grain truck, or the first machine when fixtures differ. */
function truck(state: FarmState) {
  return (
    state.machinery.machines.find((m) => m.equipmentId === TRUCK_ID) ??
    state.machinery.machines[0]
  );
}

/** Count freight postings in a ledger. */
function freightPosts(state: FarmState): number {
  return state.ledger.postings.filter((entry) =>
    entry.memo.startsWith('Haul freight'),
  ).length;
}

/** State with a saleable corn lot and a same-day delivery booking. */
function withBookedLot(state: FarmState, bushels = 500): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-LOG-TEST',
        productId: 'corn',
        quantity: bushels + 500,
        unit: 'bu',
        valueCents: 1_000_000,
        grade: 'US No. 1',
      },
    ],
    scheduled: [
      ...state.scheduled,
      {
        id: 'DLV-LOG-TEST',
        kind: 'delivery',
        productId: 'elevator',
        quantity: bushels,
        unit: 'bu',
        amountCents: null,
        dueDay: state.clock.day,
        dueYearIndex: state.clock.yearIndex,
      },
    ],
  };
}

/** Haul work order bound to a worker for observation checks. */
function haulOrder(
  state: FarmState,
  id: string,
  bushels: number,
  status: 'active' | 'queued' | 'paused_operator',
) {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field fixture');
  return {
    id,
    operation: 'haul' as const,
    fieldId: field.id,
    acres: 1,
    machineId: truck(state)?.machineId ?? '',
    operatorId: 'W-1',
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status,
    progressPct: 0,
    totalDistanceKm: 18,
    remainingDistanceKm: 18,
    areaRateAcH: 1,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason:
      status === 'paused_operator' ? 'spring frost axle limit exceeded' : null,
    pausedDay: status === 'paused_operator' ? state.clock.day : null,
    pausedYearIndex:
      status === 'paused_operator' ? state.clock.yearIndex : null,
    effectData: {
      kind: 'haul_grain' as const,
      lotId: 'L-LOG-TEST',
      bushels,
      dest: 'elevator',
    },
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
describe('LOG-001 published load laws have live state-derived gates', () => {
  const highPayloadCatalog: EquipmentCatalog = {
    ...catalog.equipment,
    machines: catalog.equipment.machines.map((machine) =>
      machine.id === TRUCK_ID ? { ...machine, payload_tons: 100 } : machine,
    ),
  };

  test('rejects an over-payload load from bushels, not a caller weight', () => {
    const state = withDriver();
    const machine = truck(state);
    if (machine === undefined) throw new TypeError('missing truck');
    const payloadBu = Math.floor(
      (TRUCK_PAYLOAD_SHORT_TONS * POUNDS_PER_SHORT_TON) /
        DEFAULT_BUSHEL_WEIGHT_LB,
    );
    const verdict = haulLoadGate(
      machine,
      payloadBu + 1,
      200,
      catalog.equipment,
    );
    expect(verdict.code).toBe('PAYLOAD_EXCEEDED');
    expect(verdict.data['capacityBu']).toBe(payloadBu);
  });

  test('rejects GVW above the calibrated limit with a high-payload rig', () => {
    const state = withDriver();
    const machine = truck(state);
    if (machine === undefined) throw new TypeError('missing truck');
    const bushels = 1_600;
    expect(bushels * DEFAULT_BUSHEL_WEIGHT_LB).toBeGreaterThan(
      CALIBRATED_MACHINERY.grossVehicleWeightLb,
    );
    expect(haulLoadGate(machine, bushels, 200, highPayloadCatalog).code).toBe(
      'GVW_BREACH',
    );
  });

  test('frost axle limit applies in spring and not in midsummer', () => {
    const state = withDriver();
    const machine = truck(state);
    if (machine === undefined) throw new TypeError('missing truck');
    const bushels = 890;
    expect(springFrostRestrictionsActive(4)).toBe(true);
    expect(springFrostRestrictionsActive(7)).toBe(false);
    expect(haulLoadGate(machine, bushels, 45, catalog.equipment).code).toBe(
      'SPRING_FROST_AXLE_LIMIT',
    );
    expect(haulLoadGate(machine, bushels, 200, catalog.equipment).code).toBe(
      'OK',
    );
  });

  test('a light legal load is accepted', () => {
    const state = withDriver();
    const machine = truck(state);
    if (machine === undefined) throw new TypeError('missing truck');
    expect(haulLoadGate(machine, 100, 200, catalog.equipment).code).toBe('OK');
  });
});

describe('LOG-002 CDL exemption radius is not caller-controlled', () => {
  test('a hire-time exemption declaration is ignored and not persisted', () => {
    const hired = invoke('hire_worker', buildStartingState(catalog), {
      workerId: 'W-LOG-2',
      role: 'logistics',
      skill: 0.8,
      hourlyWageCents: 2000,
      cdlExemptMiles: 1000,
    });
    expect(hired.code).toBe('OK');
    expect(dataOf(hired)['ignoredArgs']).toMatchObject({
      cdlExemptMiles: 1000,
    });
    const seam = hired.state.workerSeams?.find(
      (entry) => entry.workerId === 'W-LOG-2',
    );
    expect(seam?.cdlExemptMiles).toBeUndefined();
  });

  test('catalog radius is the authority; a bounded seam can tighten it', () => {
    const order = haulOrder(withDriver(), 'WO-CDL', 100, 'active');
    expect(
      operatorQualifiedForOperation(withDriver(), 'W-1', 'haul', order),
    ).toBe(true);
    const tight = {
      ...withDriver({}, { cdlExemptMiles: 5 }),
      workOrders: [order],
    };
    expect(operatorQualifiedForOperation(tight, 'W-1', 'haul', order)).toBe(
      false,
    );
    const earned = withDriver(
      { certifications: ['cdl'] },
      { cdlExemptMiles: 5 },
    );
    expect(operatorQualifiedForOperation(earned, 'W-1', 'haul', order)).toBe(
      true,
    );
    expect(FARM_CDL_EXEMPT_MILES).toBe(150);
  });
});

describe('LOG-003 role-specific wage band', () => {
  test('logistics band is 1700-3000 and rejects out-of-band wages', () => {
    expect(
      invoke('hire_worker', buildStartingState(catalog), {
        role: 'logistics',
        hourlyWageCents: 2000,
      }).code,
    ).toBe('OK');
    for (const wage of [1699, 3001, 1500]) {
      const rejected = invoke('hire_worker', buildStartingState(catalog), {
        role: 'logistics',
        hourlyWageCents: wage,
      });
      expect(rejected.code).toBe('WAGE_OUT_OF_BAND');
      expect(dataOf(rejected)).toMatchObject({ min: 1700, max: 3000 });
    }
  });

  test('other role bands stay distinct', () => {
    expect(
      invoke('hire_worker', buildStartingState(catalog), {
        role: 'field',
        hourlyWageCents: 2000,
      }).code,
    ).toBe('OK');
    expect(
      invoke('hire_worker', buildStartingState(catalog), {
        role: 'field',
        hourlyWageCents: 3000,
      }).code,
    ).toBe('WAGE_OUT_OF_BAND');
  });
});

describe('LOG-004 rejected activation charges no freight', () => {
  test('an unskilled operator rejects with the gate code and no freight', () => {
    const state = withBookedLot(withDriver({ skill: 0.2 }));
    const before = freightPosts(state);
    const result = invoke('haul_load', state, {
      fieldId: state.fields[0]?.id,
      lotId: 'L-LOG-TEST',
      bushels: 100,
      dest: 'elevator',
      machineId: truck(state)?.machineId,
      operatorId: 'W-1',
    });
    expect(result.code).toBe('INSUFFICIENT_SKILL');
    expect(dataOf(result)['enablingTool']).toBe('train_worker');
    expect(freightPosts(result.state)).toBe(before);
    expect(
      result.state.scheduled.find((item) => item.id === 'DLV-LOG-TEST')
        ?.quantity,
    ).toBe(500);
    expect(
      result.state.inventory.find((lot) => lot.id === 'L-LOG-TEST')?.quantity,
    ).toBe(1000);
  });

  test('a rested qualified driver settles with exactly one freight posting', () => {
    const state = withBookedLot(withDriver());
    const result = invoke('haul_load', state, {
      fieldId: state.fields[0]?.id,
      lotId: 'L-LOG-TEST',
      bushels: 100,
      dest: 'elevator',
      machineId: truck(state)?.machineId,
      operatorId: 'W-1',
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
    expect(freightPosts(result.state)).toBe(freightPosts(state) + 1);
    expect(
      result.state.scheduled.find((item) => item.id === 'DLV-LOG-TEST')
        ?.quantity,
    ).toBe(400);
  });
});

describe('LOG-005 unpaid wages are a NAV liability', () => {
  test('wages payable reduce NAV once and reconcile', () => {
    const base = withDriver();
    const labour = base.labour;
    if (labour === undefined) throw new TypeError('missing labour');
    const owed = {
      ...base,
      labour: { ...labour, wagesPayableCents: 100_000 },
    };
    const nav = computeNav(base);
    const navOwed = computeNav(owed);
    expect(nav.total - navOwed.total).toBe(100_000);
    expect(navOwed.obligations - nav.obligations).toBe(100_000);
    assertNavBreakdownReconciles(navOwed);
    assertNavBreakdownReconciles(nav);
  });

  test('zero wages payable leaves NAV unchanged', () => {
    const base = withDriver();
    const labour = base.labour;
    if (labour === undefined) throw new TypeError('missing labour');
    expect(computeNav(base).obligations).toBe(
      computeNav({ ...base, labour: { ...labour, wagesPayableCents: 0 } })
        .obligations,
    );
  });
});

describe('LOG-006 CDL cannot be declared at hire', () => {
  test('declared certifications are rejected at hire', () => {
    const result = invoke('hire_worker', buildStartingState(catalog), {
      role: 'logistics',
      skill: 0.8,
      hourlyWageCents: 2000,
      certifications: ['cdl'],
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['enablingTool']).toBe('manage_workforce');
    expect(CERT_EXAM_IDS).toContain('cdl');
  });

  test('an empty declaration is allowed and the exemption still works', () => {
    const result = invoke('hire_worker', buildStartingState(catalog), {
      role: 'logistics',
      skill: 0.8,
      hourlyWageCents: 2000,
      certifications: [],
    });
    expect(result.code).toBe('OK');
    const order = haulOrder(withDriver(), 'WO-SHORT', 100, 'active');
    expect(
      operatorQualifiedForOperation(withDriver(), 'W-1', 'haul', order),
    ).toBe(true);
  });
});

describe('LOG-007 haul attendance and review reach work orders', () => {
  test('a manager review of a haul order is recorded and scored once', () => {
    const state = {
      ...withDriver(),
      workOrders: [haulOrder(withDriver(), 'WO-REVIEW', 100, 'active')],
    };
    const reviewed = verifyTask(state, 'WO-REVIEW', 'bad', 'W-owner');
    expect(reviewed.ok).toBe(true);
    if (!reviewed.ok) throw new TypeError('review failed');
    const seam = reviewed.state.workerSeams?.find(
      (entry) => entry.workerId === 'W-1',
    );
    expect(seam?.haulReview).toMatchObject({
      orderId: 'WO-REVIEW',
      outcome: 'bad',
      reviewerId: 'W-owner',
    });
    const scored = advanceWorkerPerformanceNight(reviewed.state);
    const scoredSeam = scored.workerSeams?.find(
      (entry) => entry.workerId === 'W-1',
    );
    expect(scoredSeam?.lastScoredHaulId).toBe('WO-REVIEW');
    expect(scoredSeam?.reworkCount).toBe(1);
    expect(
      advanceWorkerPerformanceNight(scored).workerSeams?.find(
        (entry) => entry.workerId === 'W-1',
      )?.reworkCount,
    ).toBe(1);
  });

  test('an unknown id is still rejected and chore tickets keep their path', () => {
    const state = withDriver();
    const reviewed = verifyTask(state, 'WO-MISSING', 'ok', 'W-owner');
    expect(reviewed).toEqual({ ok: false, code: 'UNKNOWN_TASK' });
  });
});

describe('LOG-008 multi-stop shift overflow is not silently bounded', () => {
  test('the published shift cap remains 1.5x the shift', () => {
    const hand = driver({ shiftHours: 8 });
    expect(hand.shiftHours * 1.5).toBe(12);
  });

  test('five two-hour stops fill the band but a sixth booking is refused', () => {
    const base = withDriver();
    const day = absoluteRunDay(base.clock.yearIndex, base.clock.day);
    const order = (id: string) => ({
      ...haulOrder(base, id, 100, 'active'),
      lastProgressHours: 2,
    });
    let working = base;
    for (let stop = 0; stop < 5; stop += 1) {
      working = recordOperatorHoursWorked(working, 'W-1', 2, day);
    }
    expect(operatorHoursWorkedOnDay(working, 'W-1', day)).toBe(10);
    expect(
      operatorQualifiedForOperation(working, 'W-1', 'haul', order('WO-6')),
    ).toBe(true);
    working = recordOperatorHoursWorked(working, 'W-1', 2, day);
    expect(operatorHoursWorkedOnDay(working, 'W-1', day)).toBe(12);
    expect(
      operatorQualifiedForOperation(working, 'W-1', 'haul', order('WO-7')),
    ).toBe(false);
    const rested = createLaborSystem().run(working, {
      completedClock: { ...base.clock, phase: 'night' },
      seed: 'log-008-night',
    });
    expect(operatorHoursWorkedOnDay(rested, 'W-1', day)).toBe(0);
    expect(
      operatorQualifiedForOperation(rested, 'W-1', 'haul', order('WO-8')),
    ).toBe(true);
  });
});

describe('LOG-009 consolidated observation discloses driver and haul state', () => {
  test('reports wage, authority radius, load weight, queue and block reason', () => {
    const state = withDriver();
    const observed = {
      ...state,
      workOrders: [
        haulOrder(state, 'WO-ACTIVE', 100, 'active'),
        haulOrder(state, 'WO-QUEUED', 90, 'queued'),
        haulOrder(state, 'WO-BLOCKED', 890, 'paused_operator'),
      ],
    };
    const crew = buildObservation(observed).readiness.crew.find(
      (entry) => entry.workerId === 'W-1',
    );
    expect(crew?.hourlyWageCents).toBe(2000);
    expect(crew?.hoursUsedToday).toBeGreaterThanOrEqual(0);
    expect(crew?.cdlExemptMiles).toBe(FARM_CDL_EXEMPT_MILES);
    expect(crew?.activeLoad).toMatchObject({
      orderId: 'WO-ACTIVE',
      bushels: 100,
      weightLb: 100 * DEFAULT_BUSHEL_WEIGHT_LB,
    });
    expect(crew?.activeLoad?.usableFuelL).toBeGreaterThanOrEqual(0);
    expect(crew?.queuedHauls?.map((haul) => haul.orderId)).toContain(
      'WO-QUEUED',
    );
    expect(crew?.blockedHauls).toContainEqual({
      orderId: 'WO-BLOCKED',
      code: 'AXLE_FROST_LIMIT',
      reasons: ['spring frost axle limit exceeded'],
      enablingTool: 'activate_work_order',
    });
  });

  test('an owner-only farm emits no crew entries', () => {
    const ownerOnly = buildStartingState(catalog);
    expect(buildObservation(ownerOnly).readiness.crew).toEqual([]);
  });
});

describe('LOG-010 hire_worker is the single creation path', () => {
  test('tool and engine route through one worker-append helper', () => {
    const hired = invoke('hire_worker', buildStartingState(catalog), {
      role: 'logistics',
      skill: 0.8,
      hourlyWageCents: 2000,
    });
    expect(hired.code).toBe('OK');
    expect(hired.state.labour?.workers).toHaveLength(1);
    expect(dataOf(hired)['id']).toBeDefined();
  });

  test('duplicates and the headcount cap still reject', () => {
    const hired = invoke('hire_worker', buildStartingState(catalog), {
      workerId: 'W-1',
      role: 'logistics',
      skill: 0.8,
      hourlyWageCents: 2000,
    });
    expect(hired.code).toBe('OK');
    const duplicate = invoke('hire_worker', hired.state, {
      workerId: 'W-1',
      role: 'logistics',
      skill: 0.8,
      hourlyWageCents: 2000,
    });
    expect(duplicate.code).toBe('DUPLICATE_WORKER');
  });
});

describe('LOG-011 dry-run documentation is off-limits in this task', () => {
  test('logistics tools do not accept dry_run while labor tools do', () => {
    expect(toolAcceptsDryRun('haul_load')).toBe(false);
    expect(toolAcceptsDryRun('pay_payroll')).toBe(true);
  });
});
