/** Regressions for the agent-readiness v6 maintenance-shop-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  applyStructureConditionWrite,
  dealerRepairQuoteCents,
  repairValueGainCents,
} from '../../src/farmbench/engine/machinery.ts';
import {
  PIVOT_FIRE_CONDITION_POINTS,
  settlePivotFireExposure,
} from '../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  cancelRepairJob,
  completeRepairJob,
  maintenanceDue,
  onHandParts,
  openRepairJob,
  orderParts,
  SHOP_BAY_HOUR_UPGRADE_CENTS,
  shopAlerts,
  shopFor,
  upgradeShopBayHours,
} from '../../src/farmbench/engine/shop.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

async function base(): Promise<FarmState> {
  return buildStartingState(catalog);
}

async function baseRun(seed: string) {
  return createRun({ seed, catalog });
}

function clockAfter(state: FarmState, days: number) {
  const day = state.clock.day + days;
  return clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 +
      PHASES.indexOf(state.clock.phase),
  );
}

function stockedState(state: FarmState): FarmState {
  const ordered = orderParts(state, 'oil_filter', 1, state.clock);
  if (!ordered.ok) throw new TypeError('stock order failed');
  return {
    ...ordered.state,
    clock: clockAfter(ordered.state, 2),
  };
}

describe('MSH-13 manage_shop provider schema', () => {
  test('advertises every real argument and an action enum', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_shop',
    )?.inputSchema;
    expect(schema).toBeDefined();
    const properties = (schema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    for (const key of [
      'action',
      'partId',
      'part_id',
      'quantity',
      'machineId',
      'machine_id',
      'jobId',
      'job_id',
      'hours',
      'kind',
      'express',
    ]) {
      expect(properties[key]).toBeDefined();
    }
    expect(JSON.stringify(properties['action'])).toContain('"order"');
    expect(JSON.stringify(properties['action'])).toContain('"cancel"');
    expect(schema?.['additionalProperties']).toBe(false);
  });

  test('dispatcher rejects invalid quantity and missing required fields', async () => {
    const run = await baseRun('v6-msh-13');
    const invalidQuantity = await invokeTool(
      createSession(run),
      'manage_shop',
      { action: 'order', partId: 'oil_filter', quantity: 0 },
    );
    expect(invalidQuantity.status).toBe('rejected');
    expect(invalidQuantity.code).toBe('VALIDATION_ERROR');

    const missingMachine = await invokeTool(createSession(run), 'manage_shop', {
      action: 'open',
      partId: 'oil_filter',
    });
    expect(missingMachine.status).toBe('rejected');
    expect(missingMachine.code).toBe('VALIDATION_ERROR');

    const ordered = await invokeTool(createSession(run), 'manage_shop', {
      action: 'order',
      partId: 'oil_filter',
      quantity: 2,
    });
    expect(ordered.code).toBe('OK');
    expect((ordered.data as { costCents: number }).costCents).toBe(5_000);
  });
});

describe('MSH-16 shop repair quote basis', () => {
  test('shop quote equals the dealer NAV-restoring quote', async () => {
    const state = await base();
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    if (machine === undefined) throw new TypeError('missing tractor');
    const stocked = stockedState(state);
    const opened = openRepairJob(
      stocked,
      machine.machineId,
      'oil_filter',
      stocked.clock,
    );
    expect(opened.ok).toBe(true);
    if (!opened.ok) throw new TypeError('open failed');
    const gain = Math.min(20, Math.max(0, 100 - machine.condition));
    const job = shopFor(opened.state).jobs[0];
    expect(job?.quoteCents).toBe(dealerRepairQuoteCents(machine, gain, false));
    expect(job?.quoteCents ?? 0).toBeLessThanOrEqual(
      repairValueGainCents(machine, gain) * 1.5,
    );
  });
});

describe('MSH-01 parts lead time on repeat orders', () => {
  test('concurrent in-transit reorder waits its own lead time', async () => {
    const state = await base();
    const first = orderParts(state, 'bearing', 1, state.clock);
    if (!first.ok) throw new TypeError('first order failed');
    const dayAfter: FarmState = {
      ...first.state,
      clock: clockAfter(first.state, 1),
    };
    const merged = orderParts(dayAfter, 'bearing', 1, dayAfter.clock);
    if (!merged.ok) throw new TypeError('merged order failed');
    expect(onHandParts(merged.state, 'bearing')).toBe(0);
    const line = shopFor(merged.state).parts.find(
      (item) => item.partId === 'bearing',
    );
    expect(line?.arrivesDay).toBe(dayAfter.clock.day + 5);
  });
});

describe('MSH-37 pivot fire structure resale', () => {
  test('damaged structures recompute resale and replay is idempotent', async () => {
    const state = await base();
    const pivot = state.machinery.machines[0];
    if (pivot === undefined) throw new TypeError('missing machine');
    const withPivot: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === pivot.machineId
            ? { ...machine, equipmentId: 'irrigation_pivot' }
            : machine,
        ),
      },
    };
    const nightClock = { ...state.clock, phase: 'night' as const };
    const shedBefore = withPivot.structures.find(
      (structure) => structure.id === 'machine_shed',
    );
    if (shedBefore === undefined) throw new TypeError('missing machine shed');
    const expected = applyStructureConditionWrite(
      shedBefore,
      shedBefore.condition - PIVOT_FIRE_CONDITION_POINTS,
    );
    const once = settlePivotFireExposure(
      withPivot,
      nightClock,
      new Set([pivot.machineId]),
    );
    const shedAfter = once.structures.find(
      (structure) => structure.id === 'machine_shed',
    );
    expect(shedAfter?.condition).toBe(expected.condition);
    expect(shedAfter?.resaleValueCents).toBe(expected.resaleValueCents);
    expect(shedAfter?.resaleValueCents ?? 0).toBeLessThan(
      shedBefore.resaleValueCents,
    );
    const twice = settlePivotFireExposure(
      once,
      nightClock,
      new Set([pivot.machineId]),
    );
    const shedTwice = twice.structures.find(
      (structure) => structure.id === 'machine_shed',
    );
    expect(shedTwice?.condition).toBe(shedAfter?.condition);
  });
});

describe('MSH-30 infrastructure enabling tools', () => {
  test('due items and overdue alerts point at the real enabling tools', async () => {
    const state = await base();
    const due = maintenanceDue(state);
    const infrastructure = due.find((item) => item.kind === 'infrastructure');
    const machine = due.find((item) => item.kind === 'machine');
    expect(infrastructure).toBeDefined();
    expect(machine).toBeDefined();
    const run = await baseRun('v6-msh-30');
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'manage_shop', { action: 'due' });
    const data = result.data as {
      due: readonly { kind: string; enablingTool: string }[];
    };
    expect(
      data.due.find((item) => item.kind === 'infrastructure')?.enablingTool,
    ).toBe('inspect_infrastructure_asset');
    expect(data.due.find((item) => item.kind === 'machine')?.enablingTool).toBe(
      'schedule_maintenance',
    );

    const overdueState: FarmState = {
      ...state,
      clock: { ...state.clock, day: 5, yearIndex: 1 },
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'grain_bin'
                ? { ...asset, dueDay: 350, registeredYearIndex: 0 }
                : asset,
          ),
        },
      },
    };
    const alert = shopAlerts(overdueState).find((entry) =>
      entry.id.startsWith('shop:due:infrastructure:'),
    );
    expect(alert?.enablingTool).toBe('inspect_infrastructure_asset');
  });
});

describe('MSH-31 result disclosure', () => {
  test('order and open return cost, cover and ready day', async () => {
    const state = await base();
    const run = await baseRun('v6-msh-31');
    const session = createSession({ ...run, state });
    const ordered = await invokeTool(session, 'manage_shop', {
      action: 'order',
      partId: 'oil_filter',
      quantity: 2,
    });
    expect(ordered.code).toBe('OK');
    expect((ordered.data as { costCents: number }).costCents).toBe(5_000);
    const stocked = stockedState(state);
    const openSession = createSession({ ...run, state: stocked });
    const opened = await invokeTool(openSession, 'manage_shop', {
      action: 'open',
      machineId: stocked.machinery.machines[0]?.machineId ?? '',
      partId: 'oil_filter',
    });
    expect(opened.code).toBe('OK');
    const data = opened.data as {
      costCents: number;
      readyDay: number;
      replacementCover?: { feeCents: number };
    };
    expect(data.costCents).toBeGreaterThanOrEqual(0);
    expect(Number.isSafeInteger(data.readyDay)).toBe(true);
    expect(data.replacementCover).toBeDefined();
  });
});

describe('MSH-32 shop job pause/resume seam', () => {
  test('completed shop job resumes its paused order when operator and field allow', async () => {
    const state = await base();
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    if (machine === undefined) throw new TypeError('missing tractor');
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const order = createWorkOrder({
      id: 'WO-SHOP-RESUME',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: state.clock.ticks,
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    const pausedState: FarmState = {
      ...state,
      workOrders: [
        ...state.workOrders,
        {
          ...order,
          status: 'paused_operator',
          pausedReason: 'machine breakdown',
          pausedDay: state.clock.day,
          pausedYearIndex: state.clock.yearIndex,
        },
      ],
    };
    const stocked = stockedState(pausedState);
    const opened = openRepairJob(
      stocked,
      machine.machineId,
      'oil_filter',
      stocked.clock,
    );
    if (!opened.ok) throw new TypeError('open failed');
    const openedMachine = opened.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(openedMachine?.repairResumeWorkOrderIds).toEqual(['WO-SHOP-RESUME']);
    const readyState: FarmState = {
      ...opened.state,
      clock: clockAfter(opened.state, 5),
    };
    const job = shopFor(readyState).jobs[0];
    const done = completeRepairJob(readyState, job?.id ?? '', readyState.clock);
    if (!done.ok) throw new TypeError('complete failed');
    const resumed = done.state.workOrders.find(
      (candidate) => candidate.id === 'WO-SHOP-RESUME',
    );
    expect(resumed?.status).toBe('active');

    const blocked: FarmState = {
      ...readyState,
      fields: readyState.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, trafficable: false }
          : candidate,
      ),
    };
    const blockedDone = completeRepairJob(
      blocked,
      job?.id ?? '',
      blocked.clock,
    );
    if (!blockedDone.ok) throw new TypeError('blocked complete failed');
    expect(
      blockedDone.state.workOrders.find(
        (candidate) => candidate.id === 'WO-SHOP-RESUME',
      )?.status,
    ).toBe('paused_operator');
  });
});

describe('MSH-36 observation machine slice', () => {
  test('publishes engine hours, service countdown and shop state', async () => {
    const state = await base();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine');
    const observed: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, engineHours: 96, lastServiceEngineHours: 0 }
            : candidate,
        ),
      },
    };
    const observation = buildObservation(observed);
    const row = observation.infrastructure?.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(row?.engineHours).toBe(96);
    expect(row?.hoursUntilService).toBe(4);
    expect(row?.outOfService).toBe(false);
    expect(row?.maintenanceScheduled).toBe(false);
    expect(Array.isArray(row?.shopJobs)).toBe(true);
  });
});

describe('MSH-38 yard repair parts are replenishable', () => {
  test('a yard repair runs after restocking through the shop', async () => {
    const state = await base();
    const first = state.machinery.machines[0];
    const second = state.machinery.machines[1];
    if (first === undefined || second === undefined) {
      throw new TypeError('missing machines');
    }
    const run = await baseRun('v6-msh-38');
    const one = createSession({ ...run, state });
    const consumed = await invokeTool(one, 'repair_machine', {
      machineId: first.machineId,
      conditionGain: 10,
      vendor: 'yard',
    });
    expect(consumed.code).toBe('OK');
    const afterFirst = one.run.state;
    expect(
      afterFirst.inventory.some((lot) => lot.productId === 'spare-parts'),
    ).toBe(false);
    const ordered = await invokeTool(one, 'manage_shop', {
      action: 'order',
      partId: 'oil_filter',
      quantity: 1,
    });
    expect(ordered.code).toBe('OK');
    const afterOrder = one.run.state;
    const arrived: FarmState = {
      ...afterOrder,
      clock: clockAfter(afterOrder, 3),
    };
    const two = createSession({ ...run, state: arrived });
    const secondRepair = await invokeTool(two, 'repair_machine', {
      machineId: second.machineId,
      conditionGain: 10,
      vendor: 'yard',
    });
    expect(secondRepair.code).toBe('OK');
  });

  test('without parts or stock the yard path refuses with PARTS_UNAVAILABLE', async () => {
    const state = await base();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine');
    const stripped: FarmState = {
      ...state,
      inventory: state.inventory.filter(
        (lot) => lot.productId !== 'spare-parts',
      ),
    };
    const run = await baseRun('v6-msh-38b');
    const session = createSession({ ...run, state: stripped });
    const refused = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 10,
      vendor: 'yard',
    });
    expect(refused.code).toBe('PARTS_UNAVAILABLE');
    expect(session.run.state.finance.cashCents).toBe(
      stripped.finance.cashCents,
    );
  });
});

describe('MSH-33 integer part quantities', () => {
  test('fractional quantities are refused rather than floored', async () => {
    const state = await base();
    const fractional = orderParts(state, 'oil_filter', 2.7, state.clock);
    expect(fractional.ok).toBe(false);
    if (!fractional.ok) expect(fractional.code).toBe('VALIDATION_ERROR');
    const whole = orderParts(state, 'oil_filter', 2, state.clock);
    expect(whole.ok).toBe(true);
  });
});

describe('MSH-34 infrastructure overdue counts the year', () => {
  test('dueDay across the year boundary reports overdue', async () => {
    const state = await base();
    const asset = state.extendedSystems?.infrastructure?.assets[0];
    if (asset === undefined) throw new TypeError('missing asset');
    const nextYear: FarmState = {
      ...state,
      clock: { ...state.clock, day: 5, yearIndex: 1 },
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: [{ ...asset, dueDay: 350, registeredYearIndex: 0 }],
        },
      },
    };
    expect(
      maintenanceDue(nextYear).find(
        (item) => item.id === `infrastructure:${asset.id}`,
      )?.overdue,
    ).toBe(true);
    const sameYear: FarmState = {
      ...state,
      clock: { ...state.clock, day: 10, yearIndex: 0 },
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          assets: [{ ...asset, dueDay: 300, registeredYearIndex: 0 }],
        },
      },
    };
    expect(
      maintenanceDue(sameYear).find(
        (item) => item.id === `infrastructure:${asset.id}`,
      )?.overdue,
    ).toBe(false);
  });
});

describe('MSH-35 cancel path and priced bay upgrades', () => {
  test('cancel refunds once, returns the machine, and rejects a repeat', async () => {
    const state = await base();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine');
    const stocked = stockedState(state);
    const opened = openRepairJob(
      stocked,
      machine.machineId,
      'oil_filter',
      stocked.clock,
    );
    if (!opened.ok) throw new TypeError('open failed');
    const job = shopFor(opened.state).jobs[0];
    const cashBefore = opened.state.finance.cashCents;
    const cancelled = cancelRepairJob(
      opened.state,
      job?.id ?? '',
      opened.state.clock,
    );
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) throw new TypeError('cancel failed');
    expect(cancelled.data.refundCents ?? 0).toBeGreaterThan(0);
    expect(cancelled.state.finance.cashCents).toBe(
      cashBefore + (cancelled.data.refundCents ?? 0),
    );
    expect(
      cancelled.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.outOfService,
    ).toBe(false);
    const repeat = cancelRepairJob(
      cancelled.state,
      job?.id ?? '',
      cancelled.state.clock,
    );
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('ALREADY_CONTAINED');
  });

  test('bay-hour upgrades are priced and cash-gated', async () => {
    const state = await base();
    const upgraded = upgradeShopBayHours(state, 2);
    expect(upgraded.ok).toBe(true);
    if (!upgraded.ok) throw new TypeError('upgrade failed');
    expect(upgraded.data.costCents).toBe(2 * SHOP_BAY_HOUR_UPGRADE_CENTS);
    expect(upgraded.state.finance.cashCents).toBe(
      state.finance.cashCents - upgraded.data.costCents,
    );
    const broke: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
    };
    const refused = upgradeShopBayHours(broke, 2);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('INSUFFICIENT_FUNDS');
  });
});

describe('MSH-14 bounded shop job ledger', () => {
  test('the 13th job prunes the oldest completed row', async () => {
    let state = stockedState(await base());
    state = orderParts(state, 'oil_filter', 20, state.clock).ok
      ? (
          orderParts(state, 'oil_filter', 20, state.clock) as {
            ok: true;
            state: FarmState;
          }
        ).state
      : state;
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine');
    let current = state;
    for (let index = 0; index < 12; index += 1) {
      const opened = openRepairJob(
        current,
        machine.machineId,
        'oil_filter',
        current.clock,
      );
      if (!opened.ok) throw new TypeError(opened.code);
      const job = shopFor(opened.state).jobs.find(
        (candidate) => !candidate.complete,
      );
      const ready: FarmState = {
        ...opened.state,
        clock: clockAfter(opened.state, 5),
      };
      const done = completeRepairJob(ready, job?.id ?? '', ready.clock);
      if (!done.ok) throw new TypeError(done.code);
      current = {
        ...done.state,
        machinery: {
          ...done.state.machinery,
          machines: done.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, condition: 40 }
              : candidate,
          ),
        },
      };
    }
    const thirteenth = openRepairJob(
      current,
      machine.machineId,
      'oil_filter',
      current.clock,
    );
    expect(thirteenth.ok).toBe(true);
    if (thirteenth.ok) {
      expect(shopFor(thirteenth.state).jobs.length).toBeLessThanOrEqual(12);
    }
  });
});

describe('MSH-39 single realism_v1 ruleset contract', () => {
  test('a non-realism ruleset fails validation instead of silently running', () => {
    expect(() =>
      buildStartingState(catalog, {
        rulesetId: 'standard' as never,
      }),
    ).toThrow(/unknown ruleset/);
    expect(() =>
      buildStartingState(catalog, { rulesetId: 'realism_v1' }),
    ).not.toThrow();
  });
});
