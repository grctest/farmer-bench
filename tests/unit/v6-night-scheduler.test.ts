/** v6 Night-composer and work-order settlement regressions (source-only; not run here). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createLaborSystem } from '../../src/farmbench/engine/labor-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  crewHoursAfterReserves,
  crewSlotsAfterReserves,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
} from '../../src/farmbench/engine/scheduler/capacity.ts';
import { createSchedulerSystem } from '../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#v6-night-scheduler]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function activePlantOrder(state: FarmState): WorkOrderState {
  const field = state.fields[0];
  const machine = state.machinery.machines[0];
  if (field === undefined || machine === undefined) {
    throw new Error('starting state needs a field and machine');
  }
  return {
    id: 'WO-V6-SETTLE',
    operation: 'plant',
    fieldId: field.id,
    acres: 5,
    machineId: machine.machineId,
    operatorId: 'W-owner',
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'active',
    progressPct: 99.5,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'seed',
      populationFactor: 1,
    },
  };
}

describe('v6 night scheduler regressions', () => {
  test('crop settlement failure is terminal-safe with one notice', () => {
    const state = baseState();
    const seeded: FarmState = {
      ...state,
      fields: state.fields.map(
        ({ zones: _zones, zoneSoils: _zoneSoils, ...field }) => ({
          ...field,
          trafficable: true,
        }),
      ),
      workOrders: [activePlantOrder(state)],
    };
    const system = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 1 },
    });
    const result = system.run(seeded, {
      seed: 'v6-night',
      completedClock: seeded.clock,
    });
    const order = result.workOrders.find(
      (entry) => entry.id === 'WO-V6-SETTLE',
    );
    expect(order?.status).toBe('complete');
    expect(order?.settlementFailedReason).toBeString();
    expect(
      result.notices.filter(
        (notice) => notice.code === 'CROP_SETTLEMENT_FAILED',
      ),
    ).toHaveLength(1);
  });

  test('shared machine gate refuses an incapable harvest header', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const order: WorkOrderState = {
      ...activePlantOrder(state),
      operation: 'harvest',
      status: 'queued',
      machineId: null,
      operatorId: null,
      effectData: {
        kind: 'harvest_crop',
        cropId: 'corn',
        headerId: 'header-unknown-to-catalog',
      },
    };
    const verdict = machineCapabilityVerdict(state, order, machine, {
      machines: catalog.equipment.machines,
      crops: catalog.crops,
    });
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(machineCapabilityVerdict(state, order, machine).ok).toBe(true);
  });

  test('night composer settles bookings, chores and the payroll notice', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const night = { ...state.clock, phase: 'night' as const };
    const seeded: FarmState = {
      ...state,
      clock: night,
      finance: { ...state.finance, cashCents: 100_000 },
      scheduled: [
        ...state.scheduled,
        {
          id: 'CB-V6',
          kind: 'contractor_booking',
          dueDay: night.day,
          dueYearIndex: night.yearIndex,
          amountCents: 5_000,
          productId: 'till',
          supplierId: field.id,
          quantity: 1,
          unit: 'service',
        },
      ],
      labour: { workers: [], wagesPayableCents: 1_200 },
      livestock: [
        ...state.livestock,
        {
          id: 'H-V6',
          speciesId: 'poultry',
          head: 4,
          valueCents: 1_000,
          speciesDetail: { kind: 'poultry', litterConditionPct: 60 },
        },
      ],
    };
    const result = createLaborSystem().run(seeded, {
      seed: 'v6-night',
      completedClock: night,
    });
    expect(result.scheduled.some((item) => item.id === 'CB-V6')).toBe(false);
    expect(
      result.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
    expect(result.notices.some((notice) => notice.code === 'PAYROLL_NOW')).toBe(
      true,
    );
    const litter = result.livestock.find((herd) => herd.id === 'H-V6')
      ?.speciesDetail?.litterConditionPct;
    expect(litter).toBeLessThan(60);
  });

  test('rostered reserve cuts crew hours without consuming a slot', () => {
    const state = baseState();
    const capacity = phaseCapacity(state.clock, DEFAULT_CAPACITY_RESOURCES);
    const reserved: FarmState = { ...state, labourReserve: { onCallHead: 2 } };
    const plainHours = crewHoursAfterReserves(state, capacity, 0);
    const reservedHours = crewHoursAfterReserves(reserved, capacity, 0);
    expect(reservedHours).toBeLessThan(plainHours);
    expect(crewSlotsAfterReserves(reserved, capacity, 2, 0).slots).toBe(2);
  });
});
