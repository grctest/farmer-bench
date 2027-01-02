/** Regression tests for the work-order-lifecycle-farmer extra-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { FarmBenchError } from '../../../src/farmbench/core/errors.ts';
import {
  buildFishPond,
  createFishHarvestWorkOrder,
  FISH_GROWTH_DAYS,
  harvestFishPond,
  stockFishPond,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  allowedWorkOrderTransitions,
  completeRecordedWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  isTerminalWorkOrderStatus,
  resumeWorkOrder,
  TERMINAL_WORK_ORDER_STATUSES,
  WORK_ORDER_STATUSES,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import { classifyToolError } from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();

function proposedOrder(id = 'WO-REG-1'): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: 'F-001',
    acres: 40,
    plan: planOperation(
      { acres: 40, widthM: 200, lengthM: 809 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    ),
    priority: 0,
    createdTick: 0,
  });
}

function activeOrder(
  id = 'WO-REG-ACTIVE',
  machineId = 'tractor_75',
): WorkOrderState {
  const reserved = {
    ...proposedOrder(id),
    status: 'reserved' as const,
    machineId,
    operatorId: 'W-owner',
  };
  return activateWorkOrder(reserved, 1);
}

function completedOrder(id = 'WO-REG-COMPLETE'): WorkOrderState {
  return completeWorkOrder({
    ...activeOrder(id),
    status: 'active',
    progressPct: 100,
  });
}

async function sessionWithState(state: FarmState) {
  const run = await createRun({ seed: 'work-order-lifecycle-farmer' });
  const session = createSession(run);
  session.run = { ...session.run, state };
  return session;
}

function fishClockAt(state: FarmState, day: number) {
  return {
    ...state.clock,
    day,
    phase: 'morning' as const,
    ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
  };
}

function ownedFishState(options?: { fieldAcres?: number }): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'wo lifecycle fish', [
    { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
    { accountId: 'owner_equity', direction: 'credit', amountCents: 50_000_000 },
  ]);
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    land: {
      ...base.land,
      parcels: base.land.parcels.map((parcel) => ({
        ...parcel,
        tenure: 'owned' as const,
        marketValueCents: parcel.marketValueCents ?? 1_000_000,
      })),
    },
    fields: base.fields.map((field, index) => {
      if (index !== 0 || options?.fieldAcres === undefined) return field;
      const scale = options.fieldAcres / field.acres;
      return {
        ...field,
        acres: options.fieldAcres,
        ...(field.zones === undefined
          ? {}
          : {
              zones: field.zones.map((zone) => ({
                ...zone,
                acres: zone.acres * scale,
              })),
            }),
      };
    }),
  };
}

function builtStockedFish(fingerlings = 100) {
  const owned = ownedFishState({ fieldAcres: 40 });
  const state = { ...owned, clock: fishClockAt(owned, 60) };
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const built = buildFishPond(state, field.id, field.acres, state.clock);
  if (!built.ok) throw new Error(`build failed: ${built.code}`);
  const pondId = built.pondId ?? '';
  const stocked = stockFishPond(built.state, pondId, fingerlings, state.clock);
  if (!stocked.ok) throw new Error(`stock failed: ${stocked.code}`);
  return { state: stocked.state, pondId };
}

function setPondGrowth(state: FarmState, pondId: string, growthDays: number) {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      aquaculture: {
        ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map((pond) =>
          pond.id === pondId ? { ...pond, growthDays } : pond,
        ),
      },
    },
  };
}

function activeFishOrder(state: FarmState, orderId: string) {
  return {
    ...state,
    workOrders: state.workOrders.map((order) =>
      order.id === orderId
        ? {
            ...order,
            status: 'active' as const,
            machineId: 'combine_class7',
            operatorId: 'W-owner',
          }
        : order,
    ),
  };
}

describe('work-order lifecycle farmer regressions', () => {
  test('F-01 winterise without a machine completes through legal transitions', async () => {
    const run = await createRun({ seed: 'wo-f01' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: run.state.fields.map((entry, index) =>
        index === 0 ? { ...entry, pivotUniformityPct: 50 } : entry,
      ),
    };
    const session = createSession(run);
    session.run = { ...session.run, state };
    const result = await invokeTool(session, 'winterise_irrigation', {
      fieldId: field.id,
    });
    expect(result.code).toBe('OK');
    const order = session.run.state.workOrders.at(-1);
    expect(order?.status).toBe('complete');
    expect(order?.progressPct).toBe(100);
    expect(order?.lastOperatorId ?? null).toBeNull();
    expect(allowedWorkOrderTransitions('complete')).toEqual([]);
    // The recorded-only helper itself refuses nothing legal and ends terminal.
    expect(completeRecordedWorkOrder(proposedOrder('WO-REC'), 1).status).toBe(
      'complete',
    );
  });

  test('F-02 lifecycle guards throw domain codes, not harness faults', () => {
    const proposed = proposedOrder();
    const failing = [
      () => completeWorkOrder({ ...proposed, progressPct: 50 }),
      () => resumeWorkOrder(proposed, 'W-owner', 1),
      () => advanceWorkOrder(proposed, 1, 1),
      () => activateWorkOrder({ ...proposed, status: 'reserved' as const }, 1),
      () =>
        activateWorkOrder(
          {
            ...proposed,
            status: 'reserved' as const,
            machineId: 'tractor_75',
            operatorId: 'W-owner',
          },
          1,
          { capabilityVerdict: { ok: false, code: 'NO_CAPABLE_EQUIPMENT' } },
        ),
    ];
    for (const guard of failing) {
      let error: unknown;
      try {
        guard();
      } catch (caught) {
        error = caught;
      }
      expect(error).toBeInstanceOf(FarmBenchError);
      const classified = classifyToolError(error);
      expect(classified.code).toBe('VALIDATION_ERROR');
      expect(classified.harness).toBe(false);
    }
  });

  test('F-03 start_work_order rejects non-executable operations', () => {
    const state = buildStartingState(catalog);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const cases: readonly (readonly [string, string])[] = [
      ['store_grain', 'manage_storage'],
      ['draw_grain', 'manage_storage'],
      ['milking', 'manage_livestock action=collect'],
      ['herd_work', 'manage_herd_work'],
    ];
    for (const [operation, enablingTool] of cases) {
      const result = createOperationWorkOrder(state, operation, { fieldId });
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(
        (result.data as { readonly enablingTool?: string }).enablingTool,
      ).toBe(enablingTool);
    }
  });

  test('F-04 terminal orders refuse advisory reorder and resume conditions', async () => {
    const run = await createRun({ seed: 'wo-f04' });
    const complete = completedOrder();
    const session = await sessionWithState({
      ...run.state,
      workOrders: [complete],
    });
    const reordered = await invokeTool(session, 'reorder_work_order', {
      id: complete.id,
      priority: 9,
    });
    expect(reordered.code).toBe('LIMIT_REACHED');
    expect(reordered.stateHash).toBe(reordered.stateHashBefore);
    const conditioned = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: complete.id,
      conditions: { min_soil_temp: 5 },
    });
    expect(conditioned.code).toBe('LIMIT_REACHED');
    expect(conditioned.stateHash).toBe(conditioned.stateHashBefore);
  });

  test('F-05 pause_work_order produces paused_zone_blocked', async () => {
    const run = await createRun({ seed: 'wo-f05' });
    const machineId =
      run.state.machinery.machines[0]?.machineId ?? 'tractor_75';
    const active = activeOrder('WO-REG-ZONE', machineId);
    const session = await sessionWithState({
      ...run.state,
      workOrders: [active],
    });
    const result = await invokeTool(session, 'pause_work_order', {
      id: active.id,
      paused_kind: 'zone_blocked',
      reason: 'harvest_blocked',
    });
    expect(result.code).toBe('OK');
    const paused = session.run.state.workOrders.find(
      (order) => order.id === active.id,
    );
    expect(paused?.status).toBe('paused_zone_blocked');
  });

  test('F-06 terminal status set is shared and transitions derive from one table', () => {
    expect([...TERMINAL_WORK_ORDER_STATUSES].sort()).toEqual([
      'cancelled',
      'complete',
      'failed',
    ]);
    expect(WORK_ORDER_STATUSES).toContain('complete');
    expect(isTerminalWorkOrderStatus('complete')).toBe(true);
    expect(isTerminalWorkOrderStatus('active')).toBe(false);
    expect(allowedWorkOrderTransitions('complete')).toEqual([]);
    expect(allowedWorkOrderTransitions('active')).toContain(
      'paused_zone_blocked',
    );
  });

  test('F-07 orphan helpers are no longer exported', async () => {
    const workOrdersModule = await import(
      '../../../src/farmbench/engine/scheduler/work-orders.ts'
    );
    const shopModule = await import('../../../src/farmbench/engine/shop.ts');
    expect('zoneStepPolygon' in workOrdersModule).toBe(false);
    expect('customHireWindowCostCents' in workOrdersModule).toBe(false);
    expect('customHireWindowAvailable' in workOrdersModule).toBe(false);
    expect('bookCustomHireReplacement' in shopModule).toBe(false);
    expect('customHireWindowQuoteView' in shopModule).toBe(false);
  });

  test('F-08 harvest fish completes through completeWorkOrder and releases bindings', () => {
    const { state, pondId } = builtStockedFish();
    const mature = setPondGrowth(state, pondId, FISH_GROWTH_DAYS - 10);
    const booked = createFishHarvestWorkOrder(
      mature,
      pondId,
      fishClockAt(mature, 180),
    );
    if (!booked.ok) throw new Error(booked.code);
    const active = activeFishOrder(booked.state, booked.workOrderId ?? '');
    const harvested = harvestFishPond(
      active,
      pondId,
      active.clock,
      booked.workOrderId,
    );
    if (!harvested.ok) throw new Error(harvested.code);
    const order = harvested.state.workOrders.find(
      (entry) => entry.id === booked.workOrderId,
    );
    expect(order?.status).toBe('complete');
    expect(order?.machineId).toBeNull();
    expect(order?.operatorId).toBeNull();
  });

  test('F-09 terminal refusal is not masked by machine gates', () => {
    const state = buildStartingState(catalog);
    const complete = completedOrder('WO-REG-TERM');
    const broken: FarmState = {
      ...state,
      workOrders: [complete],
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) => ({
          ...machine,
          outOfService: true,
        })),
      },
    };
    const result = activateOperationWorkOrder(broken, {
      workOrderId: complete.id,
      machineId: state.machinery.machines[0]?.machineId,
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('LIMIT_REACHED');
  });

  test('F-10 observation exposes allowedTransitions and a bounded terminal slice', () => {
    const state = buildStartingState(catalog);
    const active = activeOrder('WO-REG-OBS');
    const complete = completedOrder('WO-REG-OBS-COMPLETE');
    const observation = buildObservation({
      ...state,
      workOrders: [active, complete],
    });
    const visible = observation.workOrders.find(
      (order) => order.id === active.id,
    );
    expect(visible?.allowedTransitions).toEqual(
      allowedWorkOrderTransitions('active'),
    );
    expect(
      observation.workOrders.find((order) => order.id === complete.id),
    ).toBeUndefined();
    const terminal = observation.recentlyCompletedWorkOrders?.find(
      (order) => order.id === complete.id,
    );
    expect(terminal?.status).toBe('complete');
    expect(terminal?.allowedTransitions).toEqual([]);
  });
});
