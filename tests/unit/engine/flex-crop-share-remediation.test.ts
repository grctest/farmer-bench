/**
 * Regression coverage for the agent-readiness v6 flex/crop-share lease audit
 * findings FC-1..FC-9 and FL-1..FL-6.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import {
  leaseRentNight,
  upcomingObligationItems,
} from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  createLeaseAgreement,
  LEASE_RENT_PER_ACRE_BAND_CENTS,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function sessionAtDay(seed: string, day: number) {
  return createRun({ seed }).then((run) =>
    createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick((day - 1) * 4),
        neighbours: [],
      },
    }),
  );
}

function nightCtx(state: FarmState, seed: string): FinanceNightContext {
  return { clock: state.clock, seed, inspectionProbability: 0.1 };
}

function withClock(
  state: FarmState,
  yearIndex: number,
  day: number,
): FarmState {
  return { ...state, clock: clockAtTick((yearIndex * 365 + day - 1) * 4 + 3) };
}

function fieldFor(parcelId: string, id: string) {
  const base = buildStartingState(catalog);
  const template = base.fields[0]!;
  return {
    ...template,
    id,
    parcelId,
    acres: 40,
    gridRef: { ...template.gridRef!, fieldId: id },
  };
}

describe('v6 flex/crop-share lease remediation', () => {
  test('FC-1: decide_rent_renegotiation accepts requestId/decision and reprices', async () => {
    const session = await sessionAtDay('fc1-reneg', 20);
    const agreement = session.run.state.leases?.agreements[0];
    if (agreement === undefined) throw new Error('missing starting lease');
    const scaledMarket = {
      ...session.run.state.market,
      pricesCents: Object.fromEntries(
        Object.entries(session.run.state.market.pricesCents).map(
          ([crop, price]) => [crop, Math.round(price * 1.3)],
        ),
      ),
    };
    session.run = {
      ...session.run,
      state: { ...session.run.state, market: scaledMarket },
    };
    const requested = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: agreement.leaseId,
    });
    expect(requested.code).toBe('OK');
    const request = (
      requested.data as { request: { id: string; proposedRentCents: number } }
    ).request;
    const beforeRent =
      session.run.state.leases?.agreements[0]?.annualRentCents ?? 0;

    const decided = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect((decided.data as { status: string }).status).toBe('accepted');
    const after = session.run.state.leases?.agreements[0];
    expect(after?.annualRentCents).not.toBe(beforeRent);
    expect(after?.annualRentCents).toBe(request.proposedRentCents);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'RENT_RENEGOTIATION_ACCEPTED',
      ),
    ).toBe(true);
  });

  test('FC-2: settle_crop_share accepts quantity and bushels aliases', async () => {
    const session = await sessionAtDay('fc2-share', 100);
    const leaseA = createLeaseAgreement({
      leaseId: 'LEASE-FC2A',
      acres: 40,
      annualRentCentsPerAcre: 1000,
      parcelId: 'FC2-PARCEL-A',
      structure: 'crop_share',
    });
    const leaseB = createLeaseAgreement({
      leaseId: 'LEASE-FC2B',
      acres: 40,
      annualRentCentsPerAcre: 1000,
      parcelId: 'FC2-PARCEL-B',
      structure: 'crop_share',
    });
    const fieldA = fieldFor('FC2-PARCEL-A', 'F-FC2A');
    const fieldB = fieldFor('FC2-PARCEL-B', 'F-FC2B');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        leases: { agreements: [leaseA, leaseB] },
        fields: [fieldA, fieldB],
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-FC2A',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            fieldId: 'F-FC2A',
          },
          {
            id: 'L-FC2B',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            fieldId: 'F-FC2B',
          },
        ],
      },
    };
    const byQuantity = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-FC2A',
      lotId: 'L-FC2A',
      quantity: 50,
    });
    expect(byQuantity.code).toBe('OK');
    const byBushels = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-FC2B',
      lotId: 'L-FC2B',
      bushels: 50,
    });
    expect(byBushels.code).toBe('OK');
    const scheduled = session.run.state.scheduled.filter(
      (item) => item.kind === 'crop_share_settlement',
    );
    const item = scheduled.find(
      (candidate) =>
        candidate.id ===
        (byBushels.data as { scheduledId: string }).scheduledId,
    );
    expect(item?.quantity).toBe(50);
  });

  test('FC-5: create_lease exports structure and validates the enum', async () => {
    const create = findTool('create_lease');
    expect(create).toBeDefined();
    expect(Object.keys(create?.inputSchema?.properties ?? {})).toContain(
      'structure',
    );
    const session = await sessionAtDay('fc5-structure', 10);
    const flex = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
      structure: 'flex',
    });
    expect(flex.code).toBe('OK');
    expect(flex.data).toMatchObject({ structure: 'flex' });
    const bogus = await invokeTool(session, 'create_lease', {
      parcelId: 'crp_ready_strip_35',
      structure: 'bogus',
    });
    expect(bogus.code).toBe('VALIDATION_ERROR');
  });

  test('FC-6: crop-share settlement rejects grain from another field', async () => {
    const session = await sessionAtDay('fc6-provenance', 100);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-FC6',
      acres: 40,
      annualRentCentsPerAcre: 1000,
      parcelId: 'FC6-PARCEL',
      structure: 'crop_share',
    });
    const field = fieldFor('FC6-PARCEL', 'F-FC6');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        leases: { agreements: [lease] },
        fields: [field],
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-FC6-FOREIGN',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            fieldId: 'F-OTHER',
          },
        ],
      },
    };
    const result = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-FC6',
      lotId: 'L-FC6-FOREIGN',
      quantity: 50,
    });
    expect(result.code).toBe('LOT_NOT_FROM_LEASE');
  });

  test('FC-7: starting lease is included in the day-185 renewal sweep', () => {
    const state = buildStartingState(catalog);
    const clock = clockAtTick((185 - 1) * 4);
    const noticeState = { ...state, clock };
    const renewed = renewLeasesOnNoticeDay(noticeState, clock);
    const agreement = renewed.leases?.agreements[0];
    // The renewal term starts next crop year: the expiring term keeps its
    // signed rent and carries the renewed rent forward for the next term.
    expect(agreement?.annualRentCents).toBe(
      state.leases?.agreements[0]?.annualRentCents ?? 0,
    );
    expect(agreement?.pendingRenewalAnnualRentCents).toBe(
      Math.round((state.leases?.agreements[0]?.annualRentCents ?? 0) * 1.05),
    );
    expect(
      renewed.notices.some((notice) => notice.code === 'LEASE_RENEWAL'),
    ).toBe(true);
  });

  test('FC-8: auction rent prepays next-year day-1 and bills day215 once', async () => {
    const session = await sessionAtDay('fc8-auction', 255);
    const won = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: LEASE_RENT_PER_ACRE_BAND_CENTS.max,
    });
    expect(won.code).toBe('OK');
    const leaseId = (won.data as { leaseId: string }).leaseId;
    const first = session.run.state.leases?.agreements.find(
      (agreement) => agreement.leaseId === leaseId,
    );
    if (first === undefined) throw new Error('missing auction lease');
    expect(first.termStartYearIndex).toBe(1);
    expect(
      hasLedgerOnceKey(
        session.run.state.ledger,
        `settlement:lease-rent:${leaseId}:1:1`,
      ),
    ).toBe(true);
    const dayOne = withClock(session.run.state, 1, 1);
    const rentForLease = (state: FarmState) =>
      state.ledger.postings
        .filter((posting) => posting.memo === `Lease rent ${leaseId}`)
        .flatMap((posting) => posting.entries)
        .filter(
          (entry) => entry.accountId === 'rent' && entry.direction === 'debit',
        )
        .reduce((total, entry) => total + entry.amountCents, 0);
    const afterDayOne = leaseRentNight(dayOne, nightCtx(dayOne, 'fc8'));
    expect(rentForLease(afterDayOne)).toBe(0);
    const day215 = withClock(afterDayOne, 1, 215);
    const after215 = leaseRentNight(day215, nightCtx(day215, 'fc8'));
    expect(rentForLease(after215)).toBe(first.installments[1] ?? 0);
  });

  test('FC-9: one flex settlement per lease and crop year', async () => {
    const session = await sessionAtDay('fc9-flex', 100);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-FC9',
      acres: 40,
      annualRentCentsPerAcre: 1000,
      parcelId: 'FC9-PARCEL',
      structure: 'flex',
    });
    const field = fieldFor('FC9-PARCEL', 'F-FC9');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        leases: { agreements: [lease] },
        fields: [field],
      },
    };
    const first = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-FC9',
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-FC9',
    });
    expect(second.code).toBe('ALREADY_SETTLED');
  });

  test('FL-1: a lease created after day 215 backfills the missed installment', async () => {
    const session = await sessionAtDay('fl1-late', 216);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
    });
    expect(created.code).toBe('OK');
    const leaseId = (created.data as { leaseId: string }).leaseId;
    const before = await invokeTool(session, 'get_lease_status', { leaseId });
    const beforeRow = (
      before.data as {
        leases: readonly {
          upcomingRent: readonly { day: number; missed: boolean }[];
        }[];
      }
    ).leases[0];
    expect(
      beforeRow?.upcomingRent.find((entry) => entry.day === 215)?.missed,
    ).toBe(true);
    const next = leaseRentNight(
      session.run.state,
      nightCtx(session.run.state, 'fl1'),
    );
    expect(
      hasLedgerOnceKey(next.ledger, `settlement:lease-rent:${leaseId}:0:215`),
    ).toBe(true);
  });

  test('FC-3: a day-185 notice keeps the day-215 installment payable', () => {
    const base = buildStartingState(catalog);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-FC3',
      acres: 40,
      annualRentCentsPerAcre: 1000,
      parcelId: 'FC3-PARCEL',
      termStartYearIndex: 0,
      createdDay: 1,
    });
    const at185 = withClock(
      {
        ...base,
        leases: { agreements: [lease] },
        programsState: {
          applications: ['lease_notice:LEASE-FC3:100:0'],
          funds: {},
        },
      },
      0,
      185,
    );
    const renewed = renewLeasesOnNoticeDay(at185, at185.clock);
    const decided = renewed.leases?.agreements[0];
    expect(decided?.terminated).toBe(false);
    expect(decided?.renewalRefusedYearIndex).toBe(0);
    const at215 = withClock(renewed, 0, 215);
    const before = accountBalanceCents(at215.ledger, 'rent');
    const after = leaseRentNight(at215, nightCtx(at215, 'fc3'));
    expect(accountBalanceCents(after.ledger, 'rent') - before).toBe(
      lease.installments[1],
    );
  });

  test('FC-4: termination releases the field and allows re-leasing', async () => {
    const session = await sessionAtDay('fc4-terminate', 10);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
    });
    expect(created.code).toBe('OK');
    const leaseId = (created.data as { leaseId: string }).leaseId;
    const fieldId = (created.data as { fieldId: string }).fieldId;
    expect(
      (await invokeTool(session, 'give_lease_notice', { leaseId })).code,
    ).toBe('OK');
    const terminated = await invokeTool(session, 'terminate_lease', {
      leaseId,
    });
    expect(terminated.code).toBe('OK');
    // The leased field is retired with the lease (LAND-03), so the old
    // field id is no longer a plantable field.
    expect(session.run.state.fields.some((field) => field.id === fieldId)).toBe(
      false,
    );
    const planting = await invokeTool(session, 'plant_field', {
      fieldId,
      crop: 'corn',
      seed_units: 100,
    });
    expect(planting.code).toBe('UNKNOWN_FIELD');
    const reclaimed = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
    });
    expect(reclaimed.code).toBe('OK');
  });

  test('FL-2: renegotiation is limited to one decided request per lease-year', async () => {
    const session = await sessionAtDay('fl2-guard', 20);
    const agreement = session.run.state.leases?.agreements[0];
    if (agreement === undefined) throw new Error('missing starting lease');
    const first = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: agreement.leaseId,
    });
    expect(first.code).toBe('OK');
    const request = (first.data as { request: { id: string } }).request;
    const accepted = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: request.id,
      decision: 'accept',
    });
    expect(accepted.code).toBe('OK');
    const second = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: agreement.leaseId,
    });
    expect(second.code).toBe('ALREADY_RENEGOTIATED_THIS_YEAR');
  });

  test('FL-3: renegotiation ids stay unique across pruned histories', async () => {
    const session = await sessionAtDay('fl3-ids', 20);
    const agreement = session.run.state.leases?.agreements[0];
    if (agreement === undefined) throw new Error('missing starting lease');
    const year = session.run.state.clock.yearIndex;
    const day = session.run.state.clock.day;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        landAuctions: {
          ...(session.run.state.landAuctions ?? {}),
          lots: session.run.state.landAuctions?.lots ?? [],
          renegotiations: [
            {
              id: `RENEG-${year}-${day}`,
              leaseId: agreement.leaseId,
              requestedYearIndex: year,
              requestedDay: 1,
              currentRentCents: 1000,
              proposedRentCents: 1000,
              status: 'expired' as const,
            },
          ],
        },
      },
    };
    const result = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: agreement.leaseId,
    });
    expect(result.code).toBe('OK');
    const request = (result.data as { request: { id: string } }).request;
    expect(request.id).toBe(`RENEG-${year}-${day}-2`);
  });

  test('FL-4: give_lease_notice writes only the year-stamped key', async () => {
    const session = await sessionAtDay('fl4-notice', 100);
    const agreement = session.run.state.leases?.agreements[0];
    if (agreement === undefined) throw new Error('missing starting lease');
    const result = await invokeTool(session, 'give_lease_notice', {
      leaseId: agreement.leaseId,
    });
    expect(result.code).toBe('OK');
    const keys = (session.run.state.programsState?.applications ?? []).filter(
      (entry) => entry.startsWith(`lease_notice:${agreement.leaseId}:`),
    );
    expect(keys).toEqual([
      `lease_notice:${agreement.leaseId}:100:${session.run.state.clock.yearIndex}`,
    ]);
  });

  test('FL-5: payable wall shows the landlord share, not gross revenue', async () => {
    const session = await sessionAtDay('fl5-wall', 100);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-FL5',
      acres: 40,
      annualRentCentsPerAcre: 1000,
      parcelId: 'FL5-PARCEL',
      structure: 'crop_share',
    });
    const field = fieldFor('FL5-PARCEL', 'F-FL5');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        leases: { agreements: [lease] },
        fields: [field],
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-FL5',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            fieldId: 'F-FL5',
          },
        ],
      },
    };
    const scheduled = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-FL5',
      lotId: 'L-FL5',
      quantity: 100,
    });
    expect(scheduled.code).toBe('OK');
    const scheduledId = (scheduled.data as { scheduledId: string }).scheduledId;
    const landlordCents = (scheduled.data as { landlordCents: number })
      .landlordCents;
    const revenueCents = (scheduled.data as { revenueCents: number })
      .revenueCents;
    expect(landlordCents).toBeLessThan(revenueCents);
    const report = upcomingObligationItems(session.run.state, 30);
    const row = report.items.find((item) => item.id === scheduledId);
    expect(row?.amountCents).toBe(landlordCents);
  });

  test('FL-6: lease_pasture echoes superseded caller values', async () => {
    const session = await sessionAtDay('fl6-pasture', 10);
    const freeField = fieldFor('FL6-FREE', 'F-FL6');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [...session.run.state.fields, freeField],
      },
    };
    const result = await invokeTool(session, 'lease_pasture', {
      fieldId: 'F-FL6',
      acres: 10,
      rateCentsPerAcre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'acres',
    );
    expect((result.data as { pastureAcres: number }).pastureAcres).toBe(40);
  });
});
