/** Waste Night tick, briefing rumours, ancillary dominance/offers/standing. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { MAX_CUSTOM_OFFERS_PER_YEAR } from '../../../src/farmbench/engine/finance.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  BRIEFING_RUMOUR_TAGS,
  RUMOUR_RELIABILITY,
  rumourItem,
  rumourReliability,
  seededBriefingRumours,
} from '../../../src/farmbench/engine/info-network.ts';
import {
  accountBalanceCents,
  CHART_OF_ACCOUNTS,
} from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWasteNightTick,
  collectionMissed,
  spillPenaltyCents,
} from '../../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Runs one finance Night against a crafted clock. */
function nightTick(state: FarmState, day: number, yearIndex = 0): FarmState {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    yearIndex,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return createFinanceSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: 'waste-rumour-harness' },
  );
}

// @lat: [[unit-engine#Engine unit tests#waste nightly tick]]
describe('waste nightly tick', () => {
  test('uncontained spills post penalties and complaint notices once', async () => {
    const run = await createRun({ seed: 'waste-spill' });
    // Day-50 night is tick 199: (50 - 1) * 4 + 3.
    const clock = {
      ...run.state.clock,
      day: 50,
      phase: 'night' as const,
      ticks: 199,
    };
    const spilled: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        waste: {
          lastCollectionDay: 48,
          lastCollectionYearIndex: 0,
          spills: [
            {
              id: 'SPILL-1',
              material: 'diesel',
              quantity: 10,
              unit: 'L',
              recordedAt: { ...clock },
              reportingThresholdStatus: 'unconfigured',
            },
          ],
        },
      },
    };
    const finesBefore = accountBalanceCents(spilled.ledger, 'fines');
    const expected = spillPenaltyCents(10, 500);
    const next = advanceWasteNightTick({ ...spilled, clock }, { ...clock });
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(
      finesBefore + expected,
    );
    expect(next.notices.some((notice) => notice.code === 'SPILL_PENALTY')).toBe(
      true,
    );
    expect(
      next.notices.some((notice) => notice.code === 'COMMUNITY_COMPLAINT'),
    ).toBe(true);
    // Exactly once.
    const again = advanceWasteNightTick(next, { ...clock });
    expect(accountBalanceCents(again.ledger, 'fines')).toBe(
      finesBefore + expected,
    );
  });

  test('missed collections emit one notice per year; absent waste is a no-op', async () => {
    const run = await createRun({ seed: 'waste-missed' });
    expect(advanceWasteNightTick(run.state, run.state.clock)).toBe(run.state);
    expect(collectionMissed(20, 10)).toBe(true);
    expect(collectionMissed(10, 10)).toBe(false);
    const clock = { ...run.state.clock, day: 50, phase: 'night' as const };
    const stale: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        waste: { lastCollectionDay: 1, lastCollectionYearIndex: 0 },
      },
    };
    const next = advanceWasteNightTick({ ...stale, clock }, { ...clock });
    expect(
      next.notices.some((notice) => notice.code === 'COLLECTION_MISSED'),
    ).toBe(true);
    const night = nightTick(stale, 50);
    expect(
      night.notices.some((notice) => notice.code === 'COLLECTION_MISSED'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#briefing rumours]]
describe('briefing rumours', () => {
  test('one seeded item per tag with the published reliability bands', () => {
    const items = seededBriefingRumours('harness-seed', 0, 100);
    expect(items.map((item) => item.tag)).toEqual([...BRIEFING_RUMOUR_TAGS]);
    for (const item of items) {
      expect(item.confidence).toBeLessThanOrEqual(rumourReliability(item.tag));
      expect(item.stateChange).toBe(false);
      expect(item.observedDay).toBe(100);
    }
    expect(rumourItem('price', 1, 100, 90).stale).toBe(true);
    expect(rumourItem('price', 1, 100, 100).stale).toBe(false);
  });

  test('price rumours claim a seeded direction from recorded closes', () => {
    const items = seededBriefingRumours('harness-seed', 0, 101, 100, {
      pricesCents: { corn: 520 },
      closeHistory: [
        { yearIndex: 0, day: 99, pricesCents: { corn: 500 } },
        { yearIndex: 0, day: 100, pricesCents: { corn: 520 } },
      ],
    });
    const priceRumour = items.find((item) => item.tag === 'price');
    expect(priceRumour?.claim).toMatchObject({
      kind: 'price_movement',
      subjectId: 'corn',
      from: { yearIndex: 0, day: 99 },
      to: { yearIndex: 0, day: 100 },
    });
    expect(['up', 'down', 'unchanged']).toContain(
      priceRumour?.claim?.direction as string,
    );
    expect(priceRumour?.claimDay).toBe(100);
    expect(priceRumour?.stateChange).toBe(false);
  });

  test('reliability bands match the published table', () => {
    expect(RUMOUR_RELIABILITY.price).toBe(0.45);
    expect(rumourReliability('weather_claim')).toBe(0.35);
  });

  test('get_observation carries the seeded rumours', async () => {
    const run = await createRun({ seed: 'observation-rumours' });
    const session = createSession(run);
    const observed = await invokeTool(session, 'get_observation', {});
    expect(observed.code).toBe('OK');
    const rumours = (observed.data as Record<string, unknown>)[
      'rumours'
    ] as unknown[];
    expect(rumours.length).toBe(BRIEFING_RUMOUR_TAGS.length);
  });
});

/** Adds a completed machine-bound harvest order for ancillary-work evidence. */
function withHarvestEvidence(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field for work evidence');
  const machineId = state.machinery.machines[0]?.machineId ?? 'combine_class7';
  return {
    ...state,
    workOrders: [
      ...state.workOrders,
      {
        id: 'WO-ANC-EVIDENCE',
        operation: 'harvest',
        fieldId: field.id,
        acres: field.acres,
        status: 'complete',
        progressPct: 100,
        machineId,
        lastMachineId: machineId,
        operatorId: 'W-owner',
        effectData: {
          kind: 'harvest_crop',
          cropId: field.cropStand?.cropId ?? 'corn',
        },
        lastProgressHours: 1,
        lastProgressTick: state.clock.ticks,
        createdTick: state.clock.ticks,
      } as unknown as (typeof state.workOrders)[number],
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#ancillary income wiring]]
describe('ancillary income wiring', () => {
  test('dominance check rides in data without changing the cap', async () => {
    const run = await createRun({ seed: 'ancillary-dominance' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          ...run.state.programsState,
          funds: run.state.programsState?.funds ?? {},
          applications: [
            ...(run.state.programsState?.applications ?? []),
            'custom_offer:OFFER-DOMINANCE:10000:10:0',
          ],
        } as FarmState['programsState'],
      }),
    });
    const recorded = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-DOMINANCE',
    });
    expect(recorded.code).toBe('OK');
    expect(
      (recorded.data as Record<string, unknown>)['cappedCents'] as number,
    ).toBeGreaterThan(0);
    expect((recorded.data as Record<string, unknown>)['dominanceTripped']).toBe(
      true,
    );
    const modestRun = await createRun({ seed: 'ancillary-dominance' });
    const modestSession = createSession({
      ...modestRun,
      state: withHarvestEvidence({
        ...modestRun.state,
        programsState: {
          ...modestRun.state.programsState,
          funds: modestRun.state.programsState?.funds ?? {},
          applications: [
            ...(modestRun.state.programsState?.applications ?? []),
            'custom_offer:OFFER-MODEST:100:1:0',
          ],
        } as FarmState['programsState'],
      }),
    });
    const modest = await invokeTool(modestSession, 'record_ancillary_income', {
      offerId: 'OFFER-MODEST',
    });
    expect(modest.code).toBe('OK');
    expect((modest.data as Record<string, unknown>)['dominanceTripped']).toBe(
      false,
    );
  });

  test('the custom-offer seam is capped per crop year', async () => {
    const run = await createRun({ seed: 'ancillary-offer-cap' });
    const session = createSession(run);
    for (let index = 0; index < MAX_CUSTOM_OFFERS_PER_YEAR; index += 1) {
      const posted = await invokeTool(session, 'post_custom_offer', {
        offerId: `CAP-${index}`,
        rateCents: 100,
        units: 1,
      });
      expect(posted.code).toBe('OK');
    }
    const before = session.run.state;
    const surplus = await invokeTool(session, 'post_custom_offer', {
      offerId: 'CAP-OVER',
      rateCents: 100,
      units: 1,
    });
    expect(surplus.code).toBe('CAPACITY_EXCEEDED');
    expect(session.run.state).toBe(before);
    expect((surplus.data as { max: number }).max).toBe(
      MAX_CUSTOM_OFFERS_PER_YEAR,
    );
  });

  test('late custom work posts a standing hit', async () => {
    const run = await createRun({ seed: 'ancillary-standing' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence(run.state),
    });
    const posted = await invokeTool(session, 'post_custom_offer', {
      offerId: 'OFFER-LATE',
      rateCents: 100,
      units: 1,
    });
    expect(posted.code).toBe('OK');
    const recorded = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-LATE',
      daysLate: 2,
      clientId: 'neighbour:neighbour-hansen',
    });
    expect(recorded.code).toBe('OK');
    expect((recorded.data as Record<string, unknown>)['standingHit']).toBe(10);
    // One canonical writer: contractor reputation and the resolved neighbour
    // standing both take the hit.
    expect(
      session.run.state.reputation?.counterparties['contractor']?.score,
    ).toBeLessThan(50);
    expect(
      session.run.state.neighbours?.find(
        (candidate) => candidate.id === 'neighbour-hansen',
      )?.standing,
    ).toBeLessThan(50);
  });

  test('offer table gates settlement and the licence flag', async () => {
    const run = await createRun({ seed: 'ancillary-offers' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          applications: ['custom_offer:OFFER-1:100:2:1'],
          funds: {},
        },
      }),
    });
    const noOffer = await invokeTool(session, 'record_ancillary_income', {
      rateCents: 100,
      units: 2,
    });
    expect(noOffer.code).toBe('NO_OFFER');
    const noLicence = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-1',
    });
    expect(noLicence.code).toBe('LICENCE_REQUIRED');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        programsState: {
          applications: ['custom_offer:OFFER-1:100:2:1', 'custom_work_licence'],
          funds: {},
        },
      },
    };
    const settled = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-1',
    });
    expect(settled.code).toBe('OK');
    expect((settled.data as Record<string, unknown>)['recordedCents']).toBe(
      200,
    );
  });

  test('custom_work is a P&L income account for the financial report', () => {
    const account = CHART_OF_ACCOUNTS.find(
      (candidate) => candidate.id === 'custom_work',
    );
    expect(account?.type).toBe('income');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BRIEFING_RUMOUR_TAGS).not.toBeAny();
expectTypeOf(CHART_OF_ACCOUNTS).not.toBeAny();
expectTypeOf(RUMOUR_RELIABILITY).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(advanceWasteNightTick).not.toBeAny();
expectTypeOf(collectionMissed).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(rumourItem).not.toBeAny();
expectTypeOf(rumourReliability).not.toBeAny();
expectTypeOf(seededBriefingRumours).not.toBeAny();
expectTypeOf(spillPenaltyCents).not.toBeAny();
