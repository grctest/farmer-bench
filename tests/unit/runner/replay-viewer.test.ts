/** Replay viewer: state diffs and recorded transcript replay without re-execution. */
import { describe, expect, test } from 'bun:test';
import {
  buildFullReplayTimeline,
  type FrameDiff,
  formatFrameDiff,
} from '../../../src/farmbench/runner/replay-cursor.ts';

/** Diff. */
function diff(overrides: Partial<FrameDiff> = {}): FrameDiff {
  return {
    fromTick: 4,
    toTick: 8,
    cashDeltaCents: 250,
    addedPostingIds: [],
    removedPostingIds: [],
    addedEventIds: [],
    removedEventIds: [],
    addedNoticeIds: [],
    removedNoticeIds: [],
    ...overrides,
  };
}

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
});
