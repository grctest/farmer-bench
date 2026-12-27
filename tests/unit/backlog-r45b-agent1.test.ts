/** Round-45b: perennial care-window state published on the field observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { fieldDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { PERENNIAL_PROFILES } from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r45b-agent1]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';

function appleState(
  day: number,
  overrides: Record<string, unknown> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day },
    fields: base.fields.map((field) =>
      field.id === FIELD_ID
        ? {
            ...field,
            perennialBlock: {
              cropId: 'apple' as const,
              trainingSystem: 'central_leader' as const,
              establishedYearIndex: 0,
              establishedDay: 1,
              yieldHistory: [],
              ...overrides,
            },
          }
        : field,
    ),
  };
}

function blockObservation(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new TypeError('missing field');
  return fieldDecisionProjection(field, state).perennialBlock;
}

describe('perennial care-window projection', () => {
  test('publishes an open wrap-around prune window and a closed thin window', () => {
    const block = blockObservation(appleState(1));
    expect(block).toBeDefined();
    expect(block?.pruneStartDay).toBe(
      PERENNIAL_PROFILES.apple.dormantStartDay,
    );
    expect(block?.pruneWindowOpen).toBe(true);
    expect(block?.pruneNextOpenDay).toBeNull();
    expect(block?.pruneDue).toBe(true);
    expect(block?.thinWindowOpen).toBe(false);
    expect(block?.thinNextOpenDay).toBe(PERENNIAL_PROFILES.apple.thinStartDay);
    expect(block?.thinNextOpenYearIndex).toBe(0);
  });

  test('names the day a closed wrap-around prune window reopens', () => {
    const block = blockObservation(appleState(200));
    expect(block?.pruneWindowOpen).toBe(false);
    expect(block?.pruneNextOpenDay).toBe(
      PERENNIAL_PROFILES.apple.dormantStartDay,
    );
    expect(block?.pruneNextOpenYearIndex).toBe(0);
    expect(block?.pruneDue).toBe(true);
  });

  test('rolls a passed plain thin window into the next crop year', () => {
    const block = blockObservation(appleState(200));
    expect(block?.thinWindowOpen).toBe(false);
    expect(block?.thinNextOpenDay).toBe(PERENNIAL_PROFILES.apple.thinStartDay);
    expect(block?.thinNextOpenYearIndex).toBe(1);
  });

  test('clears pruneDue once the block is pruned for the dormant season', () => {
    const block = blockObservation(
      appleState(1, { lastPruneYearIndex: 0, lastPruneDay: 1 }),
    );
    expect(block?.pruneWindowOpen).toBe(true);
    expect(block?.pruneDue).toBe(false);
  });
});
