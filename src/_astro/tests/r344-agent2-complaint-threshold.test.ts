/** Round-344 agent-2 sweep: wind-shift and complaint-threshold suggestions use the published threshold. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { buildSuggestions } from '../src/game/suggestions.ts';

function windContext(): TurnContext {
  return {
    fields: [],
    herds: [],
    alerts: [],
    deadlines: [],
    workers: [],
    tools: [],
    records: [],
    crops: [],
    session: { day: 1, yearIndex: 0, phase: 'morning', roundsLeft: 4 },
    desks: {
      weather: { days: [{ windMs: 11 }, { windMs: 12 }] },
      community: {
        complaintWindThresholdMs: 11,
        neighbours: [{ id: 'N-1', name: 'Willow', complaints: 2 }],
      },
    },
  } as unknown as TurnContext;
}

describe('complaint threshold suggestions', () => {
  test('wind-shift card quotes the published threshold', () => {
    const suggestions = buildSuggestions(windContext(), 40);
    const windShift = suggestions.find((entry) => entry.id === 'wind-shift');
    expect(windShift?.detail).toContain('11 m/s drift limit');
  });

  test('flags the complaint threshold once a neighbour has complained at or above it', () => {
    const suggestions = buildSuggestions(windContext(), 40);
    const complaint = suggestions.find(
      (entry) => entry.id === 'complaint-threshold',
    );
    expect(complaint).toBeDefined();
    expect(complaint?.detail).toContain('11 m/s complaint threshold');
    expect(complaint?.detail).toContain('1 neighbour');
  });

  test('stays quiet without a complaint or below the threshold', () => {
    const quiet = buildSuggestions(
      {
        ...windContext(),
        desks: {
          weather: { days: [{ windMs: 2 }, { windMs: 3 }] },
          community: {
            complaintWindThresholdMs: 11,
            neighbours: [{ id: 'N-1', complaints: 0 }],
          },
        },
      } as unknown as TurnContext,
      40,
    );
    expect(
      quiet.find((entry) => entry.id === 'complaint-threshold'),
    ).toBeUndefined();
  });
});
