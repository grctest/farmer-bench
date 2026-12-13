/** The town board publishes trust metadata, never a seeded draw or outcome. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  eventOfferReadouts,
  knowledgeFlagReadout,
  knowledgeFlagReadouts,
  RUMOUR_RELIABILITY,
  townBoardRumours,
} from '../../../src/farmbench/engine/info-network.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
describe('town board rumour readouts', () => {
  test('publishes reliability bands and drops the seeded draw', () => {
    const rows = townBoardRumours('town-board-seed', 0, 12);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.reliability).toBe(RUMOUR_RELIABILITY[row.tag]);
      expect(row.calibratedReliability).toBe(row.reliability);
      expect(row.reliabilityBasis).toBe('published-tag-band');
      expect(row.trackRecord).toBe('not-recorded');
      expect(row.stateChange).toBe(false);
      expect(row.observedDay).toBe(12);
      expect(row.claimAgeDays).toBe(
        Math.max(0, row.observedDay - row.claimDay),
      );
      expect(Object.keys(row)).not.toContain('evidenceStrength');
      expect(Object.keys(row)).not.toContain('confidence');
      expect(Object.keys(row)).not.toContain('truth');
    }
  });

  test('is deterministic for a seed and day and moves with the day', () => {
    const first = townBoardRumours('town-board-seed', 0, 12);
    const again = townBoardRumours('town-board-seed', 0, 12);
    const nextDay = townBoardRumours('town-board-seed', 0, 13);
    expect(again).toEqual(first);
    expect(nextDay[0]?.id).not.toBe(first[0]?.id);
  });

  test('a price claim carries the claimed window, not an outcome', () => {
    const market = {
      closeHistory: [
        { yearIndex: 0, day: 2, pricesCents: { corn: 500 } },
        { yearIndex: 0, day: 5, pricesCents: { corn: 520 } },
      ],
    } as unknown as Parameters<typeof townBoardRumours>[3];
    const rows = townBoardRumours('town-board-seed', 0, 12, market);
    const price = rows.find((row) => row.tag === 'price');
    expect(price?.claim).toBeDefined();
    if (price?.claim === undefined) return;
    expect(['up', 'down', 'unchanged']).toContain(price.claim.direction);
    expect(price.claim.from.day).toBeLessThanOrEqual(price.claim.to.day);
    expect(Object.keys(price.claim)).not.toContain('actualDirection');
    expect(Object.keys(price.claim)).not.toContain('truth');
  });
});

describe('knowledge-flag and event readouts', () => {
  test('maps a held flag to its event and published reduction', () => {
    const readout = knowledgeFlagReadout('grain_rescue_training');
    expect(readout.sourceEventId).toBe('grain_rescue_training');
    expect(readout.reduction).toBe(0.25);
    expect(readout.appliesTo).toBe('advice-fidelity');
    expect(readout.expiresAt).toBeNull();
    expect(readout.enablingTool).toBe('attend_event');
  });

  test('an unknown flag reports no effect instead of throwing', () => {
    const readout = knowledgeFlagReadout('not-a-flag');
    expect(readout.reduction).toBeNull();
    expect(readout.sourceEventId).toBeNull();
  });

  test('event offers mark only held flags as attended', () => {
    const open = eventOfferReadouts([]);
    expect(open.length).toBeGreaterThan(0);
    expect(open.every((offer) => !offer.alreadyAttended)).toBe(true);
    const grain = eventOfferReadouts(['grain_rescue_training']).find(
      (offer) => offer.eventId === 'grain_rescue_training',
    );
    expect(grain?.alreadyAttended).toBe(true);
    expect(grain?.flagReduction).toBe(0.25);
  });

  test('the observation info slice carries flags and events', async () => {
    const run = await createRun({ seed: 'town-board-observation' });
    const state = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        infoNetwork: {
          ...(run.state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          knowledgeFlags: ['grain_rescue_training'],
        },
      },
    };
    const observation = buildObservation(state);
    const info = observation.info;
    expect(info).toBeDefined();
    expect(info?.knowledgeFlags).toEqual(
      knowledgeFlagReadouts(['grain_rescue_training']),
    );
    expect(
      info?.eventOffers.find(
        (offer) => offer.eventId === 'grain_rescue_training',
      )?.alreadyAttended,
    ).toBe(true);
  });
});
