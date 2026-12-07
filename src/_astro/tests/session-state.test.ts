import { describe, expect, test } from 'bun:test';
import type { SessionEvent, SessionView } from '../src/api/types.ts';
import {
  initialSessionState,
  sessionReducer,
} from '../src/state/session-state.ts';

const session = {
  sessionId: 's1',
  runRef: 'ref',
  mode: 'manual',
  status: 'awaiting_turn',
  participant: 'local',
  seedVisible: false,
  day: 1,
  yearIndex: 0,
  phase: 'morning',
  roundsLeft: 5,
  cashCents: 100,
  debtCents: 0,
  autonomyLabel: 'human',
  practice: false,
  resumable: false,
  createdAt: '2026-12-07T00:00:00.000Z',
  updatedAt: '2026-12-07T00:00:00.000Z',
} satisfies SessionView;

function reduce(events: readonly SessionEvent[]) {
  return events.reduce(sessionReducer, initialSessionState);
}

describe('session event reducer', () => {
  test('tracks a pending turn', () => {
    const state = reduce([
      { kind: 'session_started', sessionId: 's1' },
      { kind: 'turn_requested', sessionId: 's1', turnId: 't1' },
    ]);
    expect(state.status).toBe('live');
    expect(state.pendingTurnId).toBe('t1');
  });

  test('clears the pending turn when it resolves', () => {
    const state = reduce([
      { kind: 'turn_requested', sessionId: 's1', turnId: 't1' },
      { kind: 'turn_resolved', sessionId: 's1', turnId: 't1' },
    ]);
    expect(state.pendingTurnId).toBeUndefined();
  });

  test('ignores a stale turn resolution', () => {
    const state = reduce([
      { kind: 'turn_requested', sessionId: 's1', turnId: 't1' },
      { kind: 'turn_resolved', sessionId: 's1', turnId: 't0' },
    ]);
    expect(state.pendingTurnId).toBe('t1');
  });

  test('stores the latest session view', () => {
    const state = reduce([{ kind: 'state_changed', sessionId: 's1', session }]);
    expect(state.session?.day).toBe(1);
  });

  test('marks a failed session', () => {
    const state = reduce([
      { kind: 'session_failed', sessionId: 's1', message: 'boom' },
    ]);
    expect(state.status).toBe('failed');
    expect(state.error).toBe('boom');
  });

  test('marks a closed stream', () => {
    const state = reduce([{ kind: 'stream_closed', sessionId: 's1' }]);
    expect(state.status).toBe('closed');
  });

  test('bounds retained events', () => {
    const events: SessionEvent[] = Array.from({ length: 205 }, (_, index) => ({
      kind: 'state_changed',
      sessionId: 's1',
      session: { ...session, day: index + 1 },
    }));
    expect(reduce(events).events.length).toBe(200);
  });
});
