/** P0 observation pipeline: notice caps, herd care, storage, bounded previews, deltas. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  type ObservationDelta,
} from '../../../src/farmbench/engine/observe.ts';
import type { NoticeState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import {
  boundToolResultData,
  observationModeFromArgs,
  observationWithSessionContext,
} from '../../../src/farmbench/runner/dispatcher-transcript.ts';

// @lat: [[unit-engine#Engine unit tests#p0-observation-pipeline]]
const notices = (count: number): NoticeState[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `N-${String(index).padStart(4, '0')}`,
    day: index + 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: index % 3 === 0 ? 'MACHINE_BREAKDOWN' : 'ROUTINE_EVENT',
    message: `notice ${index}`,
  }));

describe('notice slice', () => {
  test('retains actionable notices before passive ones and counts drops', async () => {
    const run = await createRun({ seed: 'p0-notices' });
    (run as { state: FarmState }).state = {
      ...run.state,
      notices: notices(120),
    } as FarmState;
    const observation = buildObservation(run.state);
    expect(observation.notices.length).toBe(100);
    expect(observation.noticeCount).toBe(120);
    expect(observation.noticesDropped).toBe(20);
    expect(observation.actionableNotices).toBe(40);
    const actionable = observation.notices.filter(
      (notice) => notice.enablingTool !== undefined,
    );
    expect(actionable.length).toBe(40);
    expect(
      actionable.every((notice) => notice.code === 'MACHINE_BREAKDOWN'),
    ).toBe(true);
  });

  test('the actionable-first slice never exceeds the cap when actionable dominates', async () => {
    const run = await createRun({ seed: 'p0-notices-actionable' });
    const all = notices(140);
    (run as { state: FarmState }).state = {
      ...run.state,
      notices: all.map((notice) => ({ ...notice, code: 'MACHINE_BREAKDOWN' })),
    } as FarmState;
    const observation = buildObservation(run.state);
    expect(observation.notices.length).toBe(100);
    expect(observation.actionableNotices).toBe(140);
    expect(observation.noticesDropped).toBe(40);
  });

  test('a ledger-less starving herd reports actionable due work', async () => {
    const run = await createRun({ seed: '1' });
    const herd = run.state.livestock.find(
      (candidate) => candidate.id === 'H-001',
    );
    expect(herd?.care).toBeUndefined();
    expect(herd?.feedReserveKg).toBe(0);
    const observation = buildObservation(run.state);
    const due = observation.readiness.herdCare.find(
      (candidate) => candidate.herdId === 'H-001',
    );
    expect(due?.due).toContain('feed_reserve_empty');
    expect(due?.due).toContain('water_reserve_empty');
    expect(due?.neglected).toBe(false);
  });
});

describe('grain storage observation', () => {
  test('an active storage domain reports structures and assigned lots', async () => {
    const run = await createRun({ seed: '1' });
    const observation = buildObservation(run.state);
    expect(observation.domains).toContain('storage');
    expect(observation.storage?.active).toBe(true);
    expect(observation.storage?.structures.length).toBeGreaterThan(0);
    expect(observation.storage?.structures[0]?.enablingTool).toBe(
      'store_grain',
    );
    expect(observation.storage?.note).toBeUndefined();
  });

  test('an absent storage domain is reported explicitly', async () => {
    const run = await createRun({ seed: '1' });
    const state = { ...run.state, structures: [] } as FarmState;
    const observation = buildObservation(state);
    expect(observation.storage?.active).toBe(false);
    expect(observation.storage?.structures).toEqual([]);
    expect(observation.storage?.note).toContain('no storage structures');
  });
});

describe('bounded tool-result preview', () => {
  test('surfaces deadlines and high alerts before the filler text', async () => {
    const data = {
      deadlines: [
        {
          id: 'D-1',
          kind: 'rent',
          daysUntil: 0,
          dueDay: 1,
          dueYearIndex: 0,
          amountCents: 100,
          enablingTool: 'get_upcoming_obligations',
        },
      ],
      alerts: [{ id: 'A-1', severity: 'high', message: 'wake up' }],
      filler: 'x'.repeat(600_000),
    };
    const bounded = boundToolResultData(data) as {
      readonly truncated: boolean;
      readonly critical: { readonly deadlines: readonly unknown[] };
      readonly preview: string;
    };
    expect(bounded.truncated).toBe(true);
    expect(bounded.critical.deadlines).toEqual(data.deadlines);
    expect(bounded.preview).toContain('CRITICAL:');
    expect(bounded.preview.indexOf('deadlines')).toBeLessThan(
      bounded.preview.indexOf('filler'),
    );
  });
});

describe('observation delta mode', () => {
  test('mode resolution only accepts delta', () => {
    expect(observationModeFromArgs({ mode: 'delta' })).toBe('delta');
    expect(observationModeFromArgs({ mode: 'full' })).toBe('full');
    expect(observationModeFromArgs(undefined)).toBe('full');
  });

  test('get_observation projection returns changes since the last full view', async () => {
    const run = await createRun({ seed: 'p0-delta' });
    const session = createSession(run);
    const first = observationWithSessionContext(
      session,
      'get_observation',
      buildObservation(session.run.state),
    ) as ReturnType<typeof buildObservation>;
    expect(first.day).toBe(1);

    const nextState = {
      ...session.run.state,
      finance: {
        ...session.run.state.finance,
        cashCents: session.run.state.finance.cashCents + 500,
      },
    } as FarmState;
    (session.run as { state: FarmState }).state = nextState;
    const delta = observationWithSessionContext(
      session,
      'get_observation',
      buildObservation(session.run.state),
      'delta',
    ) as ObservationDelta;
    expect(delta.fromTick).toBe(first.tick);
    expect(delta.financeDelta?.cashCents).toBe(500);
    expect(delta.changes?.notices).toBeUndefined();
  });
});
