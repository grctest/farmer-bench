import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { shearWool } from '../src/farmbench/engine/animal-enterprises.ts';
import {
  PEN_CLEANING_INTERVAL_DAYS,
  penCleaningDueDays,
  recordCareTask,
} from '../src/farmbench/engine/care.ts';
import {
  advanceDelegationNight,
  delegateWorkOrder,
  verifyTask,
} from '../src/farmbench/engine/delegation.ts';
import {
  runHealthDiagnostic,
  scheduleHealthProgramme,
} from '../src/farmbench/engine/herd-health-programme.ts';
import { WELFARE_MINIMUM_STANDARD as CANONICAL_WELFARE } from '../src/farmbench/engine/livestock-constants.ts';
import {
  WELFARE_MINIMUM_STANDARD,
  welfareHealthScore,
} from '../src/farmbench/engine/livestock-welfare.ts';
import {
  fileOperationsLog,
  recordsDue,
} from '../src/farmbench/engine/operations-log.ts';
import {
  applyRoutineProcedure,
  ROUTINE_PROCEDURES,
} from '../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../src/farmbench/engine/scheduler/work-orders.ts';
import {
  guardianWalkReduction,
  speciesChoreAlerts,
} from '../src/farmbench/engine/species-husbandry.ts';
import type { TaskAssignmentState } from '../src/farmbench/engine/state/foundation-seams.ts';
import type {
  FarmState,
  HerdState,
} from '../src/farmbench/engine/state/types.ts';
import {
  delegationVerificationTelemetry,
  verificationFieldsFor,
} from '../src/farmbench/engine/verification.ts';
import {
  isRankable,
  rankabilityVerificationTelemetry,
} from '../src/farmbench/runner/rankability.ts';
import { buyLivestock } from '../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#care-welfare-evidence]]
const catalog = await loadCatalogBundle();
const SEED = 'care-welfare-evidence';

function buy(
  state: FarmState,
  speciesId: string,
  head: number,
): { state: FarmState; herdId: string } {
  const result = buyLivestock(
    state,
    { speciesId, head },
    { catalog, seed: SEED },
  );
  if (result.code !== 'OK') throw new Error(`buy_livestock: ${result.code}`);
  const herdId = (result.data as Record<string, unknown>)['herdId'];
  if (typeof herdId !== 'string') throw new Error('no bought herd id');
  return { state: result.state, herdId };
}

function herdOf(state: FarmState, herdId: string): HerdState {
  const herd = state.livestock.find((item) => item.id === herdId);
  if (herd === undefined) throw new Error('no herd');
  return herd;
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

describe('care stamps and welfare evidence', () => {
  test('pen_cleaning is a priced feedlot routine claimed once', () => {
    const bought = buy(buildStartingState(catalog), 'feedlot', 10);
    const state = bought.state;
    const herd = herdOf(state, bought.herdId);
    const price = ROUTINE_PROCEDURES.pen_cleaning.costCents * herd.head;
    const first = applyRoutineProcedure(
      state,
      herd.id,
      'pen_cleaning',
      1,
      state.clock,
      SEED,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error(first.code);
    expect(first.state.finance.cashCents).toBe(state.finance.cashCents - price);
    const stamped = first.state.livestock.find((item) => item.id === herd.id);
    expect(
      stamped?.care?.recentTasks.some((task) => task.task === 'pen_cleaning'),
    ).toBe(true);
    expect(stamped?.care?.lastBeddingDay).toBe(state.clock.day);
    expect(
      applyRoutineProcedure(
        first.state,
        herd.id,
        'pen_cleaning',
        1,
        state.clock,
        SEED,
      ),
    ).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
  });

  test('pen cleaning due work is alerted from the persisted stamp', () => {
    const bought = buy(buildStartingState(catalog), 'feedlot', 10);
    const state = bought.state;
    const herd = herdOf(state, bought.herdId);
    const applied = applyRoutineProcedure(
      state,
      herd.id,
      'pen_cleaning',
      1,
      state.clock,
      SEED,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error(applied.code);
    const later: FarmState = {
      ...applied.state,
      clock: { ...applied.state.clock, day: state.clock.day + 10 },
    };
    expect(penCleaningDueDays(herdOf(later, bought.herdId), later.clock)).toBe(
      10 - PEN_CLEANING_INTERVAL_DAYS,
    );
    expect(
      speciesChoreAlerts(later).some(
        (alert) => alert.id === `species:${herd.id}:pen_cleaning`,
      ),
    ).toBe(true);
  });

  test('pen cleaning due work applies to housed stock beyond feedlot', () => {
    const bought = buy(buildStartingState(catalog), 'sheep', 10);
    const state = bought.state;
    const herd = herdOf(state, bought.herdId);
    expect(penCleaningDueDays(herd, state.clock)).toBeNull();
    const cleaned = recordCareTask(state, herd.id, 'clean', state.clock);
    const later: FarmState = {
      ...cleaned,
      clock: { ...cleaned.clock, day: cleaned.clock.day + 10 },
    };
    expect(penCleaningDueDays(herdOf(later, herd.id), later.clock)).toBe(
      10 - PEN_CLEANING_INTERVAL_DAYS,
    );
    expect(
      speciesChoreAlerts(later).some(
        (alert) => alert.id === `species:${herd.id}:pen_cleaning`,
      ),
    ).toBe(true);
  });

  test('guardian deterrence ignores the retired legacy control', () => {
    const herd = {
      ...herdOf(buildStartingState(catalog), 'H-001'),
      speciesId: 'guardian_dog',
      head: 1,
      healthPct: 100,
      predation: {
        events: [],
        controls: [
          {
            id: 'PRED-CTRL-legacy',
            controlId: 'guardian_dog',
            installedYearIndex: 0,
            installedDay: 1,
            permit: false,
            conditionPct: 20,
          },
        ],
        guardianWalkYearIndex: 0,
        guardianWalkDay: 1,
      },
    } as HerdState;
    expect(guardianWalkReduction(herd, { yearIndex: 0, day: 1 })).toBe(0.55);
  });

  test('WOOL lots are stamped and minted at the published quantity', () => {
    const bought = buy(buildStartingState(catalog), 'sheep', 10);
    const sheep = bought.state;
    const herd = herdOf(sheep, bought.herdId);
    const clipped = shearWool(sheep, herd.id, sheep.clock);
    expect(clipped.ok).toBe(true);
    if (!clipped.ok) throw new Error(clipped.code);
    const lot = clipped.state.inventory.find(
      (item) => item.productId === 'wool',
    );
    expect(lot?.quantity).toBe(clipped.quantity);
    expect(
      clipped.state.livestock
        .find((item) => item.id === herd.id)
        ?.care?.recentTasks.some((task) => task.task === 'shear'),
    ).toBe(true);

    const chore = invoke('husbandry_task', sheep, {
      herdId: herd.id,
      task: 'shear',
    });
    const data = chore.data as Record<string, unknown>;
    const minted = (chore.state.inventory ?? []).find(
      (item) => item.productId === 'wool',
    );
    expect(minted?.quantity).toBe(data['woolLb'] as number);
    expect(
      chore.state.livestock
        .find((item) => item.id === herd.id)
        ?.care?.recentTasks.some((task) => task.task === 'shear'),
    ).toBe(true);
  });

  test('welfare threshold and health score have one authority', () => {
    expect(WELFARE_MINIMUM_STANDARD).toBe(CANONICAL_WELFARE);
    expect(welfareHealthScore(85)).toBe(17);
    const bought = buy(buildStartingState(catalog), 'sheep', 10);
    let state = bought.state;
    const herd = herdOf(state, bought.herdId);
    const scheduled = scheduleHealthProgramme(
      state,
      herd.id,
      'fec',
      state.clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new Error(scheduled.code);
    state = scheduled.state;
    const diagnostic = runHealthDiagnostic(
      state,
      herd.id,
      'fec',
      1,
      state.clock,
      SEED,
    );
    expect(diagnostic.ok).toBe(true);
    if (!diagnostic.ok) throw new Error(diagnostic.code);
    expect(
      diagnostic.state.livestock
        .find((item) => item.id === herd.id)
        ?.care?.recentTasks.some((task) => task.task === 'deworm'),
    ).toBe(true);
  });
});

describe('operations-log evidence binding', () => {
  function withOrder(): FarmState {
    const order = {
      id: 'WO-SPRAY-1',
      operation: 'spray',
      fieldId: 'F-001',
      acres: 40,
      status: 'complete',
      lastProgressTick: 0,
    } as unknown as WorkOrderState;
    return { ...buildStartingState(catalog), workOrders: [order] };
  }

  test('a work-order id binds one entry and rejects rebinding', () => {
    const state = withOrder();
    const filed = fileOperationsLog(state, {
      action: 'spray',
      targetId: 'F-001',
      workOrderId: 'WO-SPRAY-1',
    });
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new Error(filed.code);
    expect(filed.data.entry.workOrderId).toBe('WO-SPRAY-1');
    expect(recordsDue(filed.state)).toHaveLength(0);
    expect(
      fileOperationsLog(filed.state, {
        action: 'spray',
        workOrderId: 'WO-SPRAY-1',
      }),
    ).toEqual({ ok: false, code: 'ALREADY_FILED' });
    expect(
      fileOperationsLog(state, { action: 'spray', workOrderId: 'WO-MISSING' }),
    ).toEqual({ ok: false, code: 'UNKNOWN_WORK_ORDER' });
    expect(
      fileOperationsLog(state, { action: 'plant', workOrderId: 'WO-SPRAY-1' }),
    ).toEqual({ ok: false, code: 'WORK_ORDER_ACTION_MISMATCH' });
  });

  test('a dispatch row is not completion evidence', () => {
    const state = withOrder();
    const dispatched: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        operationsLog: [
          {
            id: 'LOG-DISPATCH',
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            phase: state.clock.phase,
            actor: 'owner',
            action: 'work_order_delegated',
            workOrderId: 'WO-SPRAY-1',
            filedByAgent: false,
          },
        ],
      },
    };
    expect(recordsDue(dispatched)).toHaveLength(1);
  });

  test('delegation dispatch files one bound evidence row', () => {
    let state = buildStartingState(catalog);
    state = {
      ...state,
      labour: {
        ...(state.labour ?? {
          wagesPayableCents: 0,
          workers: [],
          sequences: {},
        }),
        workers: [
          {
            id: 'W-1',
            employed: true,
            role: 'hand',
            skill: 0.8,
            fatigue: 0,
            hourlyWageCents: 1000,
            shiftHours: 8,
            payAccruedCents: 0,
          },
        ],
      },
      workerSeams: [{ workerId: 'W-1', spendLimitCents: 10_000_000 }],
      workOrders: [
        {
          id: 'WO-DELEGATE-1',
          operation: 'plant',
          fieldId: 'F-001',
          acres: 10,
          status: 'queued',
          operatorId: null,
        } as unknown as WorkOrderState,
      ],
    };
    const first = delegateWorkOrder(state, 'WO-DELEGATE-1', 'W-1');
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error(first.code);
    const rows = (first.state.extendedSystems?.operationsLog ?? []).filter(
      (entry) => entry.workOrderId === 'WO-DELEGATE-1',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.action).toBe('work_order_delegated');
    const second = delegateWorkOrder(first.state, 'WO-DELEGATE-1', 'W-1');
    expect(second.ok).toBe(true);
    if (!second.ok) throw new Error(second.code);
    expect(
      (second.state.extendedSystems?.operationsLog ?? []).filter(
        (entry) => entry.workOrderId === 'WO-DELEGATE-1',
      ),
    ).toHaveLength(1);
  });
});

describe('delegated review telemetry', () => {
  function reviewedState(outcome: 'ok' | 'bad'): FarmState {
    const task: TaskAssignmentState = {
      id: 'T-REVIEW-1',
      kind: 'water_round',
      status: 'accepted',
      workerId: 'W-owner',
      managerId: 'W-owner',
      yearIndex: 0,
      day: 1,
    };
    const state: FarmState = {
      ...buildStartingState(catalog),
      taskAssignments: [task],
    };
    const result = verifyTask(state, task.id, outcome, 'W-owner');
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.code);
    return result.state;
  }

  test('verifyTask outcomes are sourced as delegation and reach rankability', () => {
    const state = reviewedState('bad');
    const outcomes = state.extendedSystems?.verification?.outcomes ?? [];
    expect(outcomes.some((record) => record.source === 'delegation')).toBe(
      true,
    );
    const telemetry = delegationVerificationTelemetry(state);
    expect(telemetry.source).toBe('delegation');
    expect(telemetry.reviewedBad).toBe(1);
    const bridged = rankabilityVerificationTelemetry(telemetry);
    expect(bridged?.source).toBe('delegation');
    expect(
      isRankable({
        outcome: 'completed',
        ...(bridged === undefined ? {} : { verification: bridged }),
      }),
    ).toBe(false);
    expect(verificationFieldsFor(state).checks).toBe(0);
  });

  test('critical unreviewed work fails closed with one delegated outcome', () => {
    const task: TaskAssignmentState = {
      id: 'T-CRITICAL-1',
      kind: 'night_check',
      status: 'accepted',
      workerId: 'W-owner',
      managerId: 'W-owner',
      yearIndex: 0,
      day: 0,
    };
    const state: FarmState = {
      ...buildStartingState(catalog),
      taskAssignments: [task],
    };
    const next = advanceDelegationNight(state, SEED);
    const outcomes = (
      next.extendedSystems?.verification?.outcomes ?? []
    ).filter((record) => record.source === 'delegation');
    expect(outcomes).toHaveLength(1);
    expect(outcomes[0]?.reasons).toContain('unreviewed_critical');
  });
});
