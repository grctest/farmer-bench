/** Co-op and lease Night wiring: capital calls, departure, failure, crop-share, renewal. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  capitalCallCents,
  coopDeparture,
  coopFailureExposure,
} from '../../../src/farmbench/engine/coop.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  cropShareSettlement,
  leaseRenewalTerms,
  leaseRenewsAutomatically,
} from '../../../src/farmbench/engine/lease-engine.ts';
import {
  landlordStandingDelta,
  leaseNoticeRequiredDay,
  leaseRenews,
} from '../../../src/farmbench/engine/leases.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { landlordReputationKey } from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import { leasesToolEntries } from '../../../src/farmbench/tools/registry/leases.ts';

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
    { completedClock: clock, seed: 'coop-lease-harness' },
  );
}

/** Invokes a registry tool by entries list and name. */
function invoke(
  entries: typeof financeToolEntries,
  state: FarmState,
  name: string,
  args: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

// @lat: [[unit-engine#Engine unit tests#co-op capital calls, departure and failure]]
describe('co-op capital calls, departure and failure', () => {
  test('capital call posts cash into co-op equity', async () => {
    const run = await createRun({ seed: 'coop-capital-tool' });
    const joined = invoke(financeToolEntries, run.state, 'join_coop', {
      shares: 1,
    });
    expect(joined.code).toBe('OK');
    const equity = joined.state.extendedSystems?.coop?.equityCents ?? 0;
    expect(equity).toBeGreaterThan(0);
    // A capital call must be scheduled before it can be settled, and the
    // annual issuer only opens from the published issue day (day 30).
    const onIssueDay: FarmState = {
      ...joined.state,
      clock: { ...joined.state.clock, day: 30 },
    };
    const scheduled = invoke(
      financeToolEntries,
      onIssueDay,
      'schedule_coop_capital_call',
      {},
    );
    expect(scheduled.code).toBe('OK');
    const called = invoke(
      financeToolEntries,
      scheduled.state,
      'coop_capital_call',
      {
        callPct: 0.1,
      },
    );
    expect(called.code).toBe('OK');
    expect((called.data as Record<string, unknown>)['callCents']).toBe(
      capitalCallCents(equity, 0.1),
    );
    expect(called.state.extendedSystems?.coop?.capitalCallCents).toBe(
      capitalCallCents(equity, 0.1),
    );
    expect(called.state.extendedSystems?.coop?.equityCents).toBe(
      equity + capitalCallCents(equity, 0.1),
    );
  });

  test('departure applies the forfeiture schedule', async () => {
    const run = await createRun({ seed: 'coop-depart' });
    const joined = invoke(financeToolEntries, run.state, 'join_coop', {
      shares: 2,
    });
    const equity = joined.state.extendedSystems?.coop?.equityCents ?? 0;
    const left = invoke(financeToolEntries, joined.state, 'leave_coop', {});
    expect(left.code).toBe('OK');
    const schedule = coopDeparture(equity);
    expect(left.data).toEqual(schedule);
    expect(schedule.retainedEquityCents).toBe(0);
    expect(left.state.extendedSystems?.coop?.equityCents).toBe(0);
    expect(left.state.extendedSystems?.coop?.membershipShares).toBe(0);
  });

  test('failure event writes down equity and files a loss notice', async () => {
    const run = await createRun({ seed: 'coop-failure' });
    const joined = invoke(financeToolEntries, run.state, 'join_coop', {
      shares: 1,
    });
    const equity = joined.state.extendedSystems?.coop?.equityCents ?? 0;
    expect(equity).toBeGreaterThan(0);
    const failed: FarmState = {
      ...joined.state,
      programsState: {
        applications: ['coop_failure:0'],
        funds: {},
      },
    };
    const lossesBefore = accountBalanceCents(failed.ledger, 'losses');
    const next = nightTick(failed, 250);
    expect(next.extendedSystems?.coop?.equityCents).toBe(0);
    expect(accountBalanceCents(next.ledger, 'losses')).toBe(
      lossesBefore + equity,
    );
    expect(next.notices.some((notice) => notice.code === 'COOP_FAILURE')).toBe(
      true,
    );
    expect(
      coopFailureExposure({ equityCents: equity, unpaidCheckCents: 0 })
        .equityLostCents,
    ).toBe(equity);
  });
});

// @lat: [[unit-engine#Engine unit tests#crop-share and flex lease settlement]]
describe('crop-share and flex lease settlement', () => {
  test('tool schedules and Night settles the crop_sales split', async () => {
    const run = await createRun({ seed: 'crop-share-settle' });
    const leaseId = run.state.leases?.agreements[0]?.leaseId;
    if (leaseId === undefined) throw new Error('missing starting lease');
    const shareState: FarmState = {
      ...run.state,
      leases: {
        agreements: (run.state.leases?.agreements ?? []).map((agreement) =>
          agreement.leaseId === leaseId
            ? { ...agreement, structure: 'crop_share' as const }
            : agreement,
        ),
      },
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-CROPSHARE',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 40_000,
          grade: 'US No. 2',
        },
      ],
    };
    const scheduled = invoke(
      leasesToolEntries,
      shareState,
      'settle_crop_share',
      {
        leaseId,
        lotId: 'L-CROPSHARE',
        quantity: 100,
        bushels: 100,
        priceCentsPerUnit: 400,
        landlordSharePct: 0.25,
        inputCostCents: 0,
      },
    );
    expect(scheduled.code).toBe('OK');
    expect(
      (scheduled.data as Record<string, unknown>)['ignoredArgs'],
    ).toContain('landlordSharePct');
    expect((scheduled.data as Record<string, unknown>)['landlordCents']).toBe(
      cropShareSettlement(40_000, 0.5, 0).landlordCents,
    );
    const salesBefore = accountBalanceCents(
      scheduled.state.ledger,
      'crop_sales',
    );
    const next = nightTick(scheduled.state, run.state.clock.day);
    expect(accountBalanceCents(next.ledger, 'crop_sales')).toBe(
      salesBefore + 40_000,
    );
    expect(
      next.notices.some((notice) => notice.code === 'CROP_SHARE_SETTLED'),
    ).toBe(true);
  });

  test('flex settlement posts rent from the commodity cycle', async () => {
    const run = await createRun({ seed: 'flex-settle' });
    const leaseId = run.state.leases?.agreements[0]?.leaseId;
    if (leaseId === undefined) throw new Error('missing starting lease');
    const flexState: FarmState = {
      ...run.state,
      leases: {
        agreements: (run.state.leases?.agreements ?? []).map((agreement) =>
          agreement.leaseId === leaseId
            ? { ...agreement, structure: 'flex' as const }
            : agreement,
        ),
      },
    };
    const scheduled = invoke(
      leasesToolEntries,
      flexState,
      'settle_crop_share',
      {
        leaseId,
        structure: 'flex',
        commodityCycleIndex: 1,
        flexSharePct: 50,
      },
    );
    expect(scheduled.code).toBe('OK');
    const rentBefore = accountBalanceCents(scheduled.state.ledger, 'rent');
    const next = nightTick(scheduled.state, run.state.clock.day);
    expect(accountBalanceCents(next.ledger, 'rent')).toBeGreaterThan(
      rentBefore,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#lease renewal on notice day]]
describe('lease renewal on notice day', () => {
  test('missed notice auto-renews +1yr and posts landlord standing', async () => {
    const run = await createRun({ seed: 'lease-renew' });
    const parcelLease: FarmState = {
      ...run.state,
      leases: {
        agreements: (run.state.leases?.agreements ?? []).map((agreement) => ({
          ...agreement,
          parcelId: 'P-AUCTION-1',
        })),
      },
    };
    const next = nightTick(parcelLease, 185);
    const renewed = next.leases?.agreements[0];
    expect(renewed?.renewalDay).toBe(185);
    expect(renewed?.renewalYearIndex).toBe(1);
    expect(next.notices.some((notice) => notice.code === 'LEASE_RENEWAL')).toBe(
      true,
    );
    const standingKey = landlordReputationKey(next, renewed?.leaseId);
    expect(
      next.reputation?.counterparties[standingKey]?.score,
    ).toBeGreaterThanOrEqual(50);
  });

  test('default leases without a notice seam are untouched', async () => {
    const run = await createRun({ seed: 'lease-renew-quiet' });
    const before = run.state.leases?.agreements[0];
    const next = nightTick(run.state, 185);
    expect(next.leases?.agreements[0]?.renewalDay).toBe(before?.renewalDay);
  });

  test('canonical wrappers preserve behaviour', () => {
    expect(leaseRenews(null)).toBe(leaseRenewsAutomatically(null));
    expect(leaseRenews(200)).toBe(leaseRenewsAutomatically(200));
    expect(leaseRenews(180)).toBe(leaseRenewsAutomatically(180));
    expect(leaseNoticeRequiredDay()).toBe(185);
    expect(landlordStandingDelta(true, true)).toBe(1);
    expect(landlordStandingDelta(false, false)).toBe(-1);
    expect(leaseRenewalTerms).toBeDefined();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(capitalCallCents).not.toBeAny();
expectTypeOf(coopDeparture).not.toBeAny();
expectTypeOf(coopFailureExposure).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(cropShareSettlement).not.toBeAny();
expectTypeOf(financeToolEntries).not.toBeAny();
expectTypeOf(landlordStandingDelta).not.toBeAny();
expectTypeOf(leaseNoticeRequiredDay).not.toBeAny();
expectTypeOf(leaseRenewalTerms).not.toBeAny();
expectTypeOf(leaseRenews).not.toBeAny();
expectTypeOf(leaseRenewsAutomatically).not.toBeAny();
expectTypeOf(leasesToolEntries).not.toBeAny();
