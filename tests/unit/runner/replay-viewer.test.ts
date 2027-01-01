/** Replay viewer: state diffs and recorded transcript replay without re-execution. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildFullReplayTimeline,
  diffFrames,
  type FrameDiff,
  formatFrameDiff,
  type ReplayFrame,
} from '../../../src/farmbench/runner/replay-cursor.ts';

/** Diff. */
function diff(overrides: Partial<FrameDiff> = {}): FrameDiff {
  return {
    fromTick: 4,
    toTick: 8,
    cashDeltaCents: 250,
    navDeltaCents: 250,
    addedPostingIds: [],
    removedPostingIds: [],
    addedEventIds: [],
    removedEventIds: [],
    addedNoticeIds: [],
    removedNoticeIds: [],
    lotDeltas: [],
    workOrderDeltas: [],
    ...overrides,
  };
}

// @lat: [[unit-runner#Runner unit tests#replay viewer]]
describe('replay viewer', () => {
  test('state-diff viewer reports cash and per-set changes', () => {
    const rendered = formatFrameDiff(
      diff({ addedPostingIds: ['p-1'], removedEventIds: ['e-9'] }),
    );
    expect(rendered).toContain('tick 4 -> 8');
    expect(rendered).toContain('cash 250c');
    expect(rendered).toContain('+ postings: p-1');
    expect(rendered).toContain('- events: e-9');
  });

  test('identical frames report identity instead of empty sections', () => {
    expect(formatFrameDiff(diff())).toContain('No ledger');
  });

  test('recorded transcript replay merges logs, events and transcript in order', () => {
    const timeline = buildFullReplayTimeline({
      dayLogs: [{ day: 1, phase: 'morning', tick: 1, payload: null }],
      events: [
        {
          id: 'ev-1',
          eventId: 'WEATHER',
          name: 'Storm',
          day: 1,
          yearIndex: 0,
          phase: 'afternoon',
          startTick: 2,
          expiresAtTick: 6,
          severity: 'low',
          affectedSystems: [],
        },
      ],
      transcript: [
        {
          tick: 3,
          yearIndex: 0,
          day: 1,
          phase: 'morning',
          round: 1,
          promptFingerprint: 'prompt',
          toolCalls: ['scout_field'],
          errorCode: null,
        },
      ],
    });
    expect(timeline.map((entry) => entry.kind)).toEqual([
      'day_log',
      'event',
      'transcript',
    ]);
    expect(timeline.map((entry) => entry.tick)).toEqual([1, 2, 3]);
  });

  test('empty replay input yields an empty timeline without re-executing', () => {
    expect(buildFullReplayTimeline({})).toEqual([]);
  });

  test('frame diffs surface NAV, lot, and work-order movement', async () => {
    const run = await createRun({ seed: 'frame-diff-deltas' });
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('seed farm has no fields');
    const frame = (state: FarmState): ReplayFrame => ({
      index: 0,
      tick: state.clock.ticks,
      day: state.clock.day,
      phase: state.clock.phase,
      stateHash: 'frame',
      canonicalStateHash: 'canonical-frame',
      stateHashFamily: 'raw-sha256',
      state,
    });
    const order = createWorkOrder({
      id: 'order-1',
      operation: 'till',
      fieldId,
      acres: 1,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
    });
    const base: FarmState = {
      ...run.state,
      workOrders: [order],
    };
    const from = frame(base);
    const to = frame({
      ...base,
      finance: {
        ...base.finance,
        cashCents: base.finance.cashCents + 500,
      },
      inventory: [
        ...base.inventory,
        {
          id: 'lot-1',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 1000,
        },
      ],
      workOrders: [{ ...order, status: 'active' }],
    });
    const delta = diffFrames(from, to);
    expect(delta.cashDeltaCents).toBe(500);
    expect(delta.navDeltaCents).toBe(500 + 1000);
    expect(delta.lotDeltas).toEqual([
      { lotId: 'lot-1', quantityDelta: 10, valueDeltaCents: 1000 },
    ]);
    expect(delta.workOrderDeltas).toEqual([
      { workOrderId: 'order-1', from: 'proposed', to: 'active' },
    ]);
    const rendered = formatFrameDiff(delta);
    expect(rendered).toContain('nav 1500c');
    expect(rendered).toContain('~ lot lot-1: quantity 10, value 1000c');
    expect(rendered).toContain('~ work order order-1: proposed -> active');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildFullReplayTimeline).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(diffFrames).not.toBeAny();
expectTypeOf(formatFrameDiff).not.toBeAny();
