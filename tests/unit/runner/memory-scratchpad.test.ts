/** Within-day memory scratchpad. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { MAX_REFLECTION_ROUNDS } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { RunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Create memory session. */
async function createMemorySession(
  seed: string,
  persistedStates: FarmState[],
): Promise<ToolSession> {
  const run = await createRun({ seed });
  const store: Pick<
    RunStore,
    | 'commitPhase'
    | 'checkpointRun'
    | 'truncateRunAfter'
    | 'beginPhaseJournal'
    | 'discardPhaseJournal'
  > = {
    commitPhase(_runId, _day, _phase, _tick, _payload, state) {
      persistedStates.push(state);
      return undefined;
    },
    checkpointRun() {
      return { dayLogId: 0, snapshotId: 0, transcriptId: 0 };
    },
    truncateRunAfter() {},
    beginPhaseJournal() {},
    discardPhaseJournal() {},
  };
  const session = createSession(run, undefined, {
    runId: `scratchpad-${seed}`,
    store,
  });
  session.systems = [];
  session.expectedSystems = [];
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      memory: {
        sections: { plans: 'plant corn after the rain' },
        scratchpad: 'check field moisture before planting',
      },
    },
  };
  return session;
}

// @lat: [[unit-runner#Runner unit tests#within-day memory scratchpad]]
describe('within-day memory scratchpad', () => {
  test('clears notes at day close when Reflection is skipped', async () => {
    const persistedStates: FarmState[] = [];
    const session = await createMemorySession(
      'scratchpad-without-reflection',
      persistedStates,
    );

    await invokeTool(session, 'advance_one_day');

    expect(session.run.state.clock).toMatchObject({ day: 2, phase: 'morning' });
    expect(session.run.state.memory).toEqual({
      sections: { plans: 'plant corn after the rain' },
      scratchpad: '',
      archive: [
        {
          archivedAt: { day: 1, yearIndex: 0 },
          entryId: 'scratchpad',
          reason: 'deleted',
          section: 'notes',
          value: 'check field moisture before planting',
        },
      ],
    });
    expect(
      persistedStates[persistedStates.length - 1]?.memory?.scratchpad,
    ).toBe('');
  });

  test('keeps notes available in Reflection and clears them when it closes', async () => {
    const persistedStates: FarmState[] = [];
    const session = await createMemorySession(
      'scratchpad-with-reflection',
      persistedStates,
    );

    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });

    expect(session.reflectionPhase).toBe(true);
    expect(session.run.state.memory?.scratchpad).toBe(
      'check field moisture before planting',
    );
    expect(await invokeTool(session, 'get_memory')).toMatchObject({
      data: { scratchpad: 'check field moisture before planting' },
    });

    await invokeTool(session, 'end_day');

    expect(session.run.state.memory).toEqual({
      sections: { plans: 'plant corn after the rain' },
      scratchpad: '',
      archive: [
        {
          archivedAt: { day: 1, yearIndex: 0 },
          entryId: 'scratchpad',
          reason: 'deleted',
          section: 'notes',
          value: 'check field moisture before planting',
        },
      ],
    });
    expect(
      persistedStates[persistedStates.length - 1]?.memory?.scratchpad,
    ).toBe('');
  });

  test('clears notes when Reflection closes at its round limit', async () => {
    const persistedStates: FarmState[] = [];
    const session = await createMemorySession(
      'scratchpad-reflection-budget',
      persistedStates,
    );

    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });
    await invokeTool(session, 'get_memory');
    let exhausted = await invokeTool(session, 'reflect');
    for (
      let round = 1;
      round < MAX_REFLECTION_ROUNDS && exhausted.phaseClosed === undefined;
      round += 1
    ) {
      exhausted = await invokeTool(session, 'reflect');
    }

    expect(exhausted.phaseClosed).toMatchObject({
      reason: 'round_budget_exhausted',
      phase: 'reflection',
    });
    expect(session.run.state.memory).toEqual({
      sections: { plans: 'plant corn after the rain' },
      scratchpad: '',
      archive: [
        {
          archivedAt: { day: 1, yearIndex: 0 },
          entryId: 'scratchpad',
          reason: 'deleted',
          section: 'notes',
          value: 'check field moisture before planting',
        },
      ],
    });
    expect(
      persistedStates[persistedStates.length - 1]?.memory?.scratchpad,
    ).toBe('');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
