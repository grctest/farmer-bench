/** Round 45: split-N efficacy and staging comparison on the fertilize preview. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { splitNStagingNotes } from '../../src/farmbench/tools/work-order-planning.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r45-agent3-split-n]]
const base = await createRun({ seed: 'r45-split-n' });

function nitrogenOrder(
  status: WorkOrderState['status'],
  stage: 'pre_plant' | 'side_dress',
): WorkOrderState {
  const field = base.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: `WO-${status}-${stage}`,
    operation: 'fertilize',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: base.state.clock.ticks,
    dueDay: null,
    status,
    progressPct: status === 'complete' ? 100 : 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: base.state.clock.ticks,
    lastProgressTick: base.state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre: 80,
      growthStageAtApplication: stage,
    },
  };
}

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r45-split',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('split-N staging comparison', () => {
  test('reports the efficacy discount beside same-stage warnings', () => {
    const state = {
      ...base.state,
      workOrders: [nitrogenOrder('complete', 'side_dress')],
    };
    const notes = splitNStagingNotes(
      state,
      base.state.fields[0]?.id ?? '',
      'side_dress',
    );
    expect(notes.efficacyFactor).toBe(0.75);
    expect(notes.genuineSplit).toBe(false);
    expect(notes.warnings).toContain('same_stage_split:second_layer_discounted');
  });

  test('publishes efficacy on the observation work order splitStaging', async () => {
    const state = {
      ...base.state,
      workOrders: [
        nitrogenOrder('complete', 'side_dress'),
        nitrogenOrder('proposed', 'pre_plant'),
      ],
    };
    const session = createSession(base);
    const patched = {
      ...session,
      run: { ...session.run, state },
    } as typeof session;
    const context = buildTurnContext({
      session: patched,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const proposed = context.workOrders.find(
      (order) => order.status === 'proposed',
    );
    expect(proposed?.splitStaging?.efficacyFactor).toBe(1);
    expect(proposed?.splitStaging?.genuineSplit).toBe(true);
  });
});
