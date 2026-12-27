/** Round-26b business/market: herd feed conversion published on the decision projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { herdDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('herd feed conversion projection', () => {
  test('publishes a positive feed conversion ratio for a starter herd', () => {
    const state = buildStartingState(catalog);
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('missing starter herd');
    const row = herdDecisionProjection(herd, state);
    expect(typeof row.feedConversionRatio).toBe('number');
    expect(row.feedConversionRatio).toBeGreaterThan(0);
  });
});

test('publishes active timed-AI protocols with a countdown', () => {
  const base = buildStartingState(catalog);
  const herd = base.livestock[0];
  if (herd === undefined) throw new Error('missing starter herd');
  const aiDay = Math.min(365, base.clock.day + 4);
  const state = {
    ...base,
    livestock: base.livestock.map((candidate) =>
      candidate.id === herd.id
        ? {
            ...candidate,
            advancedReproduction: {
              protocols: [
                {
                  id: 'SYNC-H-001-Y0-1',
                  protocolId: 'ovsynch' as const,
                  startedYearIndex: 0,
                  startedDay: 1,
                  aiYearIndex: 0,
                  aiDay,
                  completed: false,
                  succeeded: false,
                },
              ],
              transfers: [],
            },
          }
        : candidate,
    ),
  };
  const synced = state.livestock[0];
  if (synced === undefined) throw new Error('missing synced herd');
  const row = herdDecisionProjection(synced, state);
  const sync = row.syncProtocols;
  if (sync === undefined || sync.length === 0)
    throw new Error('missing syncProtocols');
  expect(sync[0]?.id).toBe('SYNC-H-001-Y0-1');
  expect(typeof sync[0]?.daysUntilAi).toBe('number');
});

test('publishes the poultry litter card with age and nightly health debit', () => {
  const base = buildStartingState(catalog);
  const herd = base.livestock[0];
  if (herd === undefined) throw new Error('missing starter herd');
  const lastLitterDay = Math.max(1, base.clock.day - 1);
  const state = {
    ...base,
    livestock: base.livestock.map((candidate) =>
      candidate.id === herd.id
        ? {
            ...candidate,
            speciesId: 'layer',
            speciesDetail: {
              kind: 'poultry' as const,
              litterConditionPct: 30,
              lastLitterYearIndex: base.clock.yearIndex,
              lastLitterDay,
            },
          }
        : candidate,
    ),
  };
  const row = herdDecisionProjection(state.livestock[0] ?? herd, state);
  const litter = row.litter;
  if (litter === undefined) throw new Error('missing litter block');
  expect(litter.conditionPct).toBe(30);
  expect(litter.lowThresholdPct).toBe(40);
  expect(litter.decayPerNight).toBe(2);
  expect(litter.healthPenaltyPerDay).toBe(-2);
  expect(litter.ageDays).toBe(base.clock.day - lastLitterDay);
});

test('herd care publishes the contact factor and neighbour pressure for a diseased herd', () => {
  const base = buildStartingState(catalog);
  const herd = base.livestock[0];
  if (herd === undefined) throw new Error('missing starter herd');
  const state = {
    ...base,
    livestock: base.livestock.map((candidate) =>
      candidate.id === herd.id
        ? {
            ...candidate,
            disease: {
              pathogen: 'brd',
              severity: 2,
              daysRemaining: 3,
              quarantined: false,
            },
          }
        : candidate,
    ),
  };
  const context = buildObservationContext(state, {});
  const row = context.herdCare.find((entry) => entry.herdId === herd.id);
  if (row?.disease === undefined) throw new Error('missing disease row');
  expect(typeof row.disease.contactFactor).toBe('number');
  expect(row.disease.contactFactor).toBeGreaterThan(0);
  expect(row.disease.neighbourPressure).toBeGreaterThanOrEqual(1);
});
