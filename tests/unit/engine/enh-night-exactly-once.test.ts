/** Night settlement replay: one posting per settlement key, unchanged cash. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceBillingNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import {
  leaseRentNight,
  machineryLeaseNight,
} from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  crpPaymentDay,
  crpRentalNight,
  grantReceiptsNight,
  patronageNight,
  theftNight,
} from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { createLeaseAgreement } from '../../../src/farmbench/engine/lease-engine.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-night-exactly-once]]
/** Pins a state to a Night clock so each subsystem runs as it would on that day. */
function withNightClock(
  state: FarmState,
  day: number,
  yearIndex: number,
): FarmState {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    yearIndex,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return { ...state, clock };
}

/** Night context for a subsystem call. */
function ctx(state: FarmState, seed: string): FinanceNightContext {
  return { clock: state.clock, seed, inspectionProbability: 0.1 };
}

/** Postings appended between two ledger snapshots. */
function addedPostings(
  before: FarmState,
  after: FarmState,
): FarmState['ledger']['postings'] {
  return after.ledger.postings.slice(before.ledger.postings.length);
}

describe('Night settlement replay is exactly once', () => {
  test('patronage posts one settlement per crop year and replays as a no-op', async () => {
    const run = await createRun({ seed: 'enh-night-patronage' });
    const base: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        coop: {
          equityCents: 100_000,
          membershipShares: 1,
          deliveredBushels: 10_000,
        },
      },
    };
    for (const yearIndex of [0, 1]) {
      const state = withNightClock(base, 365, yearIndex);
      const once = patronageNight(state, ctx(state, 'patronage'));
      const replay = patronageNight(state, ctx(state, 'patronage'));
      const added = addedPostings(state, once).filter((posting) =>
        posting.memo.startsWith('Cooperative patronage'),
      );
      expect(added).toHaveLength(2);
      expect(new Set(added.map((posting) => posting.onceKey)).size).toBe(
        added.length,
      );
      for (const posting of added) {
        expect(posting.onceKey).toContain(`:${yearIndex}`);
      }
      expect(replay.ledger.postings).toEqual(once.ledger.postings);
      expect(replay.finance.cashCents).toBe(once.finance.cashCents);
      expect(replay.extendedSystems?.coop?.equityCents).toBe(
        once.extendedSystems?.coop?.equityCents,
      );
    }
  });

  test('lease rent posts one installment per lease, day and year on replay', async () => {
    const run = await createRun({ seed: 'enh-night-lease-rent' });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-REPLAY',
      acres: 40,
      annualRentCentsPerAcre: 500,
      structure: 'fixed',
    });
    for (const [day, yearIndex] of [
      [1, 1],
      [215, 1],
      [1, 2],
    ] as const) {
      const state = withNightClock(
        { ...run.state, leases: { agreements: [lease] } },
        day,
        yearIndex,
      );
      const once = leaseRentNight(state, ctx(state, 'lease-rent'));
      const replay = leaseRentNight(state, ctx(state, 'lease-rent'));
      const added = addedPostings(state, once).filter(
        (posting) => posting.memo === 'Lease rent LEASE-REPLAY',
      );
      expect(added).toHaveLength(1);
      expect(added[0]?.onceKey).toBe(
        `settlement:lease-rent:LEASE-REPLAY:${yearIndex}:${day}`,
      );
      expect(replay.ledger.postings).toEqual(once.ledger.postings);
      expect(replay.finance.cashCents).toBe(once.finance.cashCents);
    }
  });

  test('machinery lease payment posts once on replay', async () => {
    const run = await createRun({ seed: 'enh-night-machinery-lease' });
    const state = withNightClock(
      {
        ...run.state,
        scheduled: [
          ...run.state.scheduled,
          {
            id: 'LEASE-PAY-REPLAY',
            dueDay: 100,
            dueYearIndex: 1,
            kind: 'lease_payment',
            amountCents: 12_000,
            productId: 'M-REPLAY',
          },
        ],
      },
      100,
      1,
    );
    const once = machineryLeaseNight(state, ctx(state, 'machinery-lease'));
    const replay = machineryLeaseNight(state, ctx(state, 'machinery-lease'));
    const added = addedPostings(state, once).filter((posting) =>
      posting.memo.startsWith('Equipment lease'),
    );
    expect(added).toHaveLength(1);
    expect(added[0]?.onceKey).toBe(
      'settlement:machinery-lease:LEASE-PAY-REPLAY:1',
    );
    expect(replay.ledger.postings).toEqual(once.ledger.postings);
    expect(replay.finance.cashCents).toBe(once.finance.cashCents);
  });

  test('grant receipt posts once on replay even before it leaves the schedule', async () => {
    const run = await createRun({ seed: 'enh-night-grant' });
    const state = withNightClock(
      {
        ...run.state,
        scheduled: [
          ...run.state.scheduled,
          {
            id: 'GRANT-REPLAY',
            dueDay: 50,
            dueYearIndex: 1,
            kind: 'grant_payment',
            amountCents: 30_000,
            productId: 'EQIP',
          },
        ],
      },
      50,
      1,
    );
    const once = grantReceiptsNight(state, ctx(state, 'grant'));
    const replay = grantReceiptsNight(state, ctx(state, 'grant'));
    const added = addedPostings(state, once).filter((posting) =>
      posting.memo.startsWith('Grant receipt'),
    );
    expect(added).toHaveLength(1);
    expect(added[0]?.onceKey).toBe('settlement:grant:GRANT-REPLAY:1');
    expect(replay.ledger.postings).toEqual(once.ledger.postings);
    expect(replay.finance.cashCents).toBe(once.finance.cashCents);
    expect(replay.scheduled.some((item) => item.id === 'GRANT-REPLAY')).toBe(
      false,
    );
  });

  test('theft loss posts once on replay of the same event tick', async () => {
    const run = await createRun({ seed: 'enh-night-theft' });
    const state = withNightClock(run.state, 77, 1);
    const event = {
      id: 'EVT-THEFT-REPLAY',
      eventId: 'theft',
      name: 'Theft',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      startTick: state.clock.ticks,
      expiresAtTick: state.clock.ticks + 1,
      severity: 'high' as const,
      affectedSystems: [],
    };
    const withEvent: FarmState = { ...state, events: [...state.events, event] };
    const once = theftNight(withEvent, ctx(withEvent, 'theft'));
    const replay = theftNight(withEvent, ctx(withEvent, 'theft'));
    const added = addedPostings(withEvent, once).filter((posting) =>
      posting.memo.startsWith('Theft loss'),
    );
    expect(added).toHaveLength(1);
    expect(added[0]?.onceKey).toBe('settlement:theft:EVT-THEFT-REPLAY:1');
    expect(replay.ledger.postings).toEqual(once.ledger.postings);
    expect(replay.finance.cashCents).toBe(once.finance.cashCents);
  });

  test('CRP rental posts once per parcel and year on replay', async () => {
    const run = await createRun({ seed: 'enh-night-crp' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('missing starting parcel');
    const state = withNightClock(
      {
        ...run.state,
        land: {
          ...run.state.land,
          parcels: run.state.land.parcels.map((candidate) =>
            candidate.parcelId === parcel.parcelId
              ? { ...candidate, tenure: 'owned' as const, acres: 10 }
              : candidate,
          ),
        },
        programsState: {
          applications: [`crp:${parcel.parcelId}`],
          funds: {},
        },
      },
      crpPaymentDay(),
      1,
    );
    const once = crpRentalNight(state, ctx(state, 'crp'));
    const replay = crpRentalNight(state, ctx(state, 'crp'));
    const added = addedPostings(state, once).filter((posting) =>
      posting.memo.startsWith('CRP rental'),
    );
    expect(added).toHaveLength(1);
    expect(added[0]?.onceKey).toContain(parcel.parcelId);
    expect(replay.ledger.postings).toEqual(once.ledger.postings);
    expect(replay.finance.cashCents).toBe(once.finance.cashCents);
  });

  test('insurance premium billing replays from persisted state without a second posting', async () => {
    const run = await createRun({ seed: 'enh-night-insurance' });
    const state = withNightClock(
      {
        ...run.state,
        insurance: {
          policies: [
            {
              policyId: 'POL-REPLAY',
              coverageLevel: 0.75,
              unitStructure: 'basic',
              fields: [],
              insuredAcres: 40,
              aph: 180,
              projectedPriceCents: 460,
              premiumCents: 10_000,
              subsidyPct: 0,
              salesClosingDay: 1,
              acreageReportDay: 1,
              premiumDueDay: 100,
              coverageYearIndex: 1,
            },
          ],
        },
      },
      100,
      1,
    );
    const once = insuranceBillingNight(state, ctx(state, 'insurance'));
    const replay = insuranceBillingNight(once, ctx(once, 'insurance'));
    const added = addedPostings(state, once).filter((posting) =>
      posting.memo.startsWith('Insurance premium'),
    );
    expect(added).toHaveLength(1);
    expect(replay.ledger.postings).toEqual(once.ledger.postings);
    expect(replay.finance.cashCents).toBe(once.finance.cashCents);
  });
});
