/** Round-28 animals/finance sweep: guardian-dog walk freshness projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { herdDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('guardian dog walk freshness', () => {
  test('publishes the last walk day and days since', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('missing starter herd');
    const walkDay = Math.max(1, base.clock.day - 2);
    const state = {
      ...base,
      livestock: base.livestock.map((candidate) =>
        candidate.id === herd.id
          ? {
              ...candidate,
              speciesId: 'guardian_dog',
              speciesDetail: {
                kind: 'working_dog' as const,
                lastGuardianWalkYearIndex: base.clock.yearIndex,
                lastGuardianWalkDay: walkDay,
              },
            }
          : candidate,
      ),
    };
    const row = herdDecisionProjection(state.livestock[0] ?? herd, state);
    expect(row.guardianWalk?.recorded).toBe(true);
    expect(row.guardianWalk?.daysSince).toBe(base.clock.day - walkDay);
  });
});
