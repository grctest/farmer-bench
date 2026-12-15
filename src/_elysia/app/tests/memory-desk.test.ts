import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#memory-desk]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-test',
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

describe('memory desk projection', () => {
  test('publishes notebook sections, archive page, overflow and scratchpad', async () => {
    const run = await createRun({ seed: 'desk-memory-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const legacy = 'plant corn on field 1';
    const patched = {
      ...state,
      memory: {
        sections: { plans: legacy },
        entries: {
          plans: { 'plan-1': { what: 'spray field 2', due_day: 4 } },
        },
        scratchpad: 'check moisture',
        archive: [
          {
            section: 'plans',
            entryId: 'plan-1',
            value: { what: 'spray field 1', due_day: 3 },
            archivedAt: { yearIndex: 0, day: 5 },
            reason: 'overwritten',
          },
          {
            section: 'notes',
            entryId: 'scratchpad',
            value: 'old scratch',
            archivedAt: { yearIndex: 0, day: 6 },
            reason: 'deleted',
          },
        ],
        archiveOverflowCount: 5,
      },
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const memory = context.desks?.memory;
    expect(memory).toBeDefined();
    const plans = memory?.sections.find((row) => row.section === 'plans');
    expect(plans).toMatchObject({
      entryCount: 1,
      entryIds: ['plan-1'],
      legacyChars: legacy.length,
      legacyText: legacy,
      archivedCount: 1,
      latestStamp: { yearIndex: 0, day: 5 },
    });
    expect(memory?.sections.length).toBe(7);
    expect(memory?.archive[0]).toMatchObject({
      section: 'plans',
      entryId: 'plan-1',
      reason: 'overwritten',
      stamp: { yearIndex: 0, day: 5 },
      value: { what: 'spray field 1', due_day: 3 },
      truncated: false,
    });
    expect(memory?.archive[1]).toMatchObject({
      section: 'notes',
      entryId: 'scratchpad',
      reason: 'deleted',
    });
    expect(memory?.archiveTotal).toBe(2);
    expect(memory?.archiveNextCursor).toBeNull();
    expect(memory?.archiveOverflowCount).toBe(5);
    expect(memory?.scratchpad).toBe('check moisture');
    expect(memory?.scratchpadChars).toBe('check moisture'.length);
    expect(memory?.scratchpadSnapshot).toEqual({ yearIndex: 0, day: 6 });
    expect(memory?.enablingTool).toBe('get_memory');
    expect(memory?.updateTool).toBe('update_memory');
  });

  test('bounds the archive page and marks over-long values truncated', async () => {
    const run = await createRun({ seed: 'desk-memory-bounds' });
    const session = createSession(run);
    const state = session.run.state;
    const archive = Array.from({ length: 25 }, (_, index) => ({
      section: 'notes' as const,
      value: index === 19 ? 'x'.repeat(1500) : `note ${index}`,
      archivedAt: { yearIndex: 0, day: index + 1 },
      reason: 'overwritten' as const,
    }));
    const patched = {
      ...state,
      memory: {
        sections: {},
        scratchpad: '',
        archive,
        archiveOverflowCount: 2,
      },
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const memory = context.desks?.memory;
    expect(memory?.archive.length).toBe(20);
    expect(memory?.archiveNextCursor).toBe(20);
    expect(memory?.archiveTotal).toBe(25);
    const long = memory?.archive[19];
    expect(long?.truncated).toBe(true);
    const value = long?.value;
    expect(typeof value).toBe('string');
    expect(value).toHaveLength(1001);
    expect(String(value).endsWith('…')).toBe(true);
  });

  test('keeps the notebook available before any memory is written', async () => {
    const run = await createRun({ seed: 'desk-memory-empty' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const memory = context.desks?.memory;
    expect(memory?.archive).toEqual([]);
    expect(memory?.archiveOverflowCount).toBe(0);
    expect(memory?.scratchpad).toBe('');
    expect(memory?.sections.every((row) => row.entryCount === 0)).toBe(true);
  });
});
