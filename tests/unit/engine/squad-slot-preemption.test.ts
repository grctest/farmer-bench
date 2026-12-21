/**
 * Squad slot preemption: the shared crew pool keeps a per-squad floor, rotates
 * scarce slots toward a starved squad, and never pauses a higher-priority
 * incoming order behind a lower-priority holder.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  orderSquadSlotClaims,
  type SquadSlotClaim,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  preemptQueuedOrder,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { squadIdForOperator } from '../../../src/farmbench/engine/workforce.ts';

// @lat: [[unit-engine#Engine unit tests#squad-slot-preemption]]
const catalog = await loadCatalogBundle();
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

function worker(id: string, role: string): WorkerState {
  return {
    id,
    role,
    skill: 1,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: [],
  };
}

/**
 * One-machine farm with a foreman and hands. `W-FR-A` leads a squad holding
 * `W-HAND`; `W-FR-B` leads a second squad; no worker has a placeholder id.
 */
function squadState(): FarmState {
  const base = buildStartingState(catalog);
  const workers = [
    worker('W-FR-A', 'foreman'),
    worker('W-FR-B', 'foreman'),
    worker('W-HAND', 'field'),
  ];
  return {
    ...base,
    machinery: { machines: base.machinery.machines.slice(0, 1) },
    labour: { workers, wagesPayableCents: 0 },
    workerSeams: [
      { workerId: 'W-FR-A', specialty: 'machine_operator' },
      { workerId: 'W-FR-B', specialty: 'machine_operator' },
      {
        workerId: 'W-HAND',
        specialty: 'machine_operator',
        managerId: 'W-FR-A',
      },
    ],
  };
}

function order(
  state: FarmState,
  id: string,
  options: {
    readonly priority?: number;
    readonly machineId?: string;
    readonly operatorId?: string;
  } = {},
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: options.priority ?? 0,
    createdTick: 0,
    machineId: options.machineId ?? null,
    operatorId: options.operatorId ?? null,
  });
}

function activeOrder(
  state: FarmState,
  id: string,
  options: {
    readonly priority?: number;
    readonly machineId: string;
    readonly operatorId: string;
  },
): WorkOrderState {
  return activateWorkOrder(
    reserveWorkOrder(
      order(state, id, options),
      options.machineId,
      options.operatorId,
    ),
    0,
  );
}

function machineIdOf(state: FarmState): string {
  const machine = state.machinery.machines[0];
  if (machine === undefined) throw new Error('missing machine');
  return machine.machineId;
}

describe('squad slot floor', () => {
  test('a single slot rotates by starvation before priority', () => {
    const claims: SquadSlotClaim[] = [
      { squadId: 'W-FR-A', priority: 9, lastRunTick: 10, tieBreak: 'A' },
      { squadId: 'W-FR-B', priority: 0, lastRunTick: 1, tieBreak: 'B' },
    ];
    expect(
      orderSquadSlotClaims(claims, 1).map((claim) => claim.squadId),
    ).toEqual(['W-FR-B', 'W-FR-A']);
  });

  test('each squad gets one slot before any squad gets a second', () => {
    const claims: SquadSlotClaim[] = [
      { squadId: 'W-FR-A', priority: 9, lastRunTick: null, tieBreak: 'A1' },
      { squadId: 'W-FR-A', priority: 8, lastRunTick: null, tieBreak: 'A2' },
      { squadId: 'W-FR-B', priority: 0, lastRunTick: null, tieBreak: 'B1' },
    ];
    expect(
      orderSquadSlotClaims(claims, 2).map((claim) => claim.tieBreak),
    ).toEqual(['A1', 'B1', 'A2']);
  });

  test('a never-run squad sorts ahead of one that has run', () => {
    const claims: SquadSlotClaim[] = [
      { squadId: 'W-FR-A', priority: 0, lastRunTick: null, tieBreak: 'A' },
      { squadId: 'W-FR-B', priority: 5, lastRunTick: 7, tieBreak: 'B' },
    ];
    expect(
      orderSquadSlotClaims(claims, 1).map((claim) => claim.squadId),
    ).toEqual(['W-FR-A', 'W-FR-B']);
  });
});

describe('foreman squad identity', () => {
  test('binds real foreman ids instead of placeholders', () => {
    const state = squadState();
    expect(squadIdForOperator(state, 'W-FR-A')).toBe('W-FR-A');
    expect(squadIdForOperator(state, 'W-FR-B')).toBe('W-FR-B');
    expect(squadIdForOperator(state, 'W-HAND')).toBe('W-FR-A');
    expect(squadIdForOperator(state, 'W-owner')).toBe('W-owner');
    expect(squadIdForOperator(state, null)).toBe('W-owner');
  });
});

describe('squad slot preemption', () => {
  test('a higher-priority incoming order preempts an operator-paused holder', () => {
    const state = squadState();
    const machineId = machineIdOf(state);
    const holder = pauseWorkOrder(
      activeOrder(state, 'WO-LOW', {
        priority: 0,
        machineId,
        operatorId: 'W-FR-A',
      }),
      'operator',
      'awaiting a hand',
      state.clock.day,
      state.clock.yearIndex,
    );
    const incoming = queueWorkOrder(
      order(state, 'WO-HIGH', {
        priority: 5,
        operatorId: 'W-FR-B',
      }),
      'phase_capacity',
    );
    const result = runScheduler(
      { ...state, workOrders: [holder, incoming] },
      2,
      state.clock,
      { crew: 4, machines: 1, trucks: 0 },
    );
    const byId = new Map(
      result.state.workOrders.map((entry) => [entry.id, entry] as const),
    );
    expect(byId.get('WO-HIGH')).toMatchObject({ status: 'active' });
    expect(byId.get('WO-LOW')).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      stale: true,
      pausedReason: expect.stringContaining(
        'preempted by higher-priority order WO-HIGH',
      ),
    });
  });

  test('two squads on one slot each eventually run', () => {
    const state = squadState();
    const machineId = machineIdOf(state);
    let current: FarmState = {
      ...state,
      workOrders: [
        activeOrder(state, 'WO-A', {
          priority: 0,
          machineId,
          operatorId: 'W-FR-A',
        }),
        queueWorkOrder(
          order(state, 'WO-B', { priority: 0, operatorId: 'W-FR-B' }),
          'phase_capacity',
        ),
      ],
    };
    const workedTicks = new Map<string, number>();
    for (let tick = 0; tick < 4; tick += 1) {
      const result = runScheduler(current, 2, current.clock, {
        crew: 4,
        machines: 1,
        trucks: 0,
      });
      for (const entry of result.progressed) {
        workedTicks.set(
          entry.order.id,
          (workedTicks.get(entry.order.id) ?? 0) + 1,
        );
      }
      current = {
        ...result.state,
        clock: advancePhase(result.state.clock),
      };
    }
    expect(workedTicks.get('WO-A') ?? 0).toBeGreaterThan(0);
    expect(workedTicks.get('WO-B') ?? 0).toBeGreaterThan(0);
  });

  test('keeps every worked hour when a holder is demoted', () => {
    const state = squadState();
    const machineId = machineIdOf(state);
    const holder = pauseWorkOrder(
      {
        ...activeOrder(state, 'WO-LOW', {
          priority: 0,
          machineId,
          operatorId: 'W-FR-A',
        }),
        progressPct: 37,
      },
      'operator',
      'awaiting a hand',
      state.clock.day,
      state.clock.yearIndex,
    );
    const incoming = queueWorkOrder(
      order(state, 'WO-HIGH', { priority: 5, operatorId: 'W-FR-B' }),
      'phase_capacity',
    );
    const result = runScheduler(
      { ...state, workOrders: [holder, incoming] },
      2,
      state.clock,
      { crew: 4, machines: 1, trucks: 0 },
    );
    expect(
      result.state.workOrders.find((entry) => entry.id === 'WO-LOW')
        ?.progressPct,
    ).toBe(37);
  });

  test('preemptQueuedOrder returns null when every holder outranks the incoming order', () => {
    const state = squadState();
    const machineId = machineIdOf(state);
    const holder = activeOrder(state, 'WO-HIGH', {
      priority: 9,
      machineId,
      operatorId: 'W-FR-A',
    });
    const incoming = order(state, 'WO-LOW', { priority: 0 });
    expect(
      preemptQueuedOrder(
        [holder],
        incoming,
        state.clock.day,
        state.clock.yearIndex,
      ),
    ).toBeNull();
  });
});
