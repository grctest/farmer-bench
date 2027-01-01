/**
 * Batch slice 16b: missed-notice rollover terms, bound-pasture pricing, CRP
 * cleanup on sale, published auction pricing, notice recurrence year and
 * pre-bid neighbour disclosure.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createLeaseAgreement,
  LEASE_AUCTION_PRICING,
  LEASE_RENT_PER_ACRE_BAND_CENTS,
  leaseAuctionReserveCentsPerAcre,
  MISSED_NOTICE_RENT_UPLIFT_PCT,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-16b]]
const catalog = await loadCatalogBundle();

async function sessionAtDay(
  seed: string,
  day: number,
  neighbours: NonNullable<FarmState['neighbours']> = [],
) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: clockAtTick((day - 1) * 4),
      neighbours,
    },
  });
}

interface ListedLot {
  readonly id: string;
  readonly status: string;
  readonly windowCode?: string;
  readonly isOpen?: boolean;
  readonly engineReserveCentsPerAcre?: number;
  readonly reserveCentsPerAcre?: number;
  readonly topNeighbourId?: string;
  readonly topNeighbourBidCentsPerAcre?: number;
  readonly neighbourBidCount?: number;
}

async function listedLots(
  session: ReturnType<typeof createSession>,
): Promise<readonly ListedLot[]> {
  const listed = await invokeTool(session, 'get_land_auctions', {});
  expect(listed.code).toBe('OK');
  return (listed.data as { landAuctions: { lots: readonly ListedLot[] } })
    .landAuctions.lots;
}

describe('published lease-auction pricing', () => {
  test('the exported pricing object reproduces the C-class reserve', () => {
    const pricing = LEASE_AUCTION_PRICING;
    expect(pricing.auctionCapRate).toBeGreaterThan(0);
    expect(pricing.auctionCapRate).toBeLessThan(1);
    const soilC = pricing.soilRentMultiplier['C'] ?? 0;
    expect(soilC).toBe(0.82);
    const expected = Math.max(
      1,
      Math.round(340_000 * pricing.auctionCapRate * soilC * 1),
    );
    expect(
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: 340_000,
        soilClass: 'C',
        commodityCycleIndex: 1,
      }),
    ).toBe(expected);
  });

  test('an out-of-range cap rate is still refused', () => {
    expect(() =>
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: 340_000,
        soilClass: 'C',
        commodityCycleIndex: 1,
        capRate: 1.5,
      }),
    ).toThrow(RangeError);
  });
});

describe('missed-notice rollover terms', () => {
  function renewalState(markers: readonly string[] = []): FarmState {
    const state = buildStartingState(catalog);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-ROLL',
      acres: 40,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'home_place_40',
    });
    return {
      ...state,
      clock: clockAtTick(184 * 4),
      leases: { agreements: [lease] },
      programsState: {
        applications: [...markers],
        funds: state.programsState?.funds ?? {},
      },
    };
  }

  test('a missed notice renews at the published uplift and names the recovery tool', () => {
    const state = renewalState();
    expect(MISSED_NOTICE_RENT_UPLIFT_PCT).toBe(5);
    const renewed = renewLeasesOnNoticeDay(state, state.clock);
    const agreement = renewed.leases?.agreements[0];
    expect(agreement?.terminated).toBe(false);
    // The renewal term starts next crop year: the expiring term keeps its
    // signed rent/installments and the renewed rent is carried forward.
    expect(agreement?.annualRentCents).toBe(40_000);
    expect(agreement?.installments).toEqual([20_000, 20_000]);
    expect(agreement?.pendingRenewalAnnualRentCents).toBe(42_000);
    const notice = renewed.notices.find(
      (entry) => entry.code === 'LEASE_RENEWAL',
    );
    expect(notice?.message).toContain('request_rent_renegotiation');
  });

  test('a timely notice refuses renewal at base terms without the uplift', () => {
    const state = renewalState(['lease_notice:LEASE-ROLL:100:0']);
    const renewed = renewLeasesOnNoticeDay(state, state.clock);
    const agreement = renewed.leases?.agreements[0];
    expect(agreement?.terminated).toBe(false);
    expect(agreement?.renewalRefusedYearIndex).toBe(0);
    expect(agreement?.annualRentCents).toBe(40_000);
  });
});

describe('bound pasture pricing', () => {
  async function pastureSession(seed: string) {
    const run = await createRun({ seed });
    // A standalone field, not a clone of the opening field: cloning carries
    // the opening gridRef/zones, whose ids must match their owning field.
    const field: NonNullable<FarmState['fields'][number]> = {
      id: 'F-901',
      parcelId: 'river_bottom_80',
      acres: 40,
      widthM: 200,
      lengthM: 809,
      soilClass: 'A',
      trafficable: true,
      gddAccrued: 0,
      soil: createSoil('silt_loam'),
    };
    return createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick(0),
        fields: [...run.state.fields, field],
        neighbours: [],
      },
    });
  }

  test('caller acres above the bound field are refused', async () => {
    const session = await pastureSession('slice16b-pasture-cap');
    const result = await invokeTool(session, 'lease_pasture', {
      fieldId: 'F-901',
      acres: 1_000,
      rateCentsPerAcre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
  });

  test('a bound lease prices the field it records, not caller acres', async () => {
    const session = await pastureSession('slice16b-pasture-price');
    const rate = LEASE_RENT_PER_ACRE_BAND_CENTS.min;
    const result = await invokeTool(session, 'lease_pasture', {
      fieldId: 'F-901',
      acres: 20,
      rateCentsPerAcre: rate,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      acres: number;
      annualRentCents: number;
      pastureAcres: number;
    };
    expect(data.acres).toBe(40);
    expect(data.pastureAcres).toBe(40);
    expect(data.annualRentCents).toBe(40 * rate);
  });

  test('an unbound lease still materialises and prices caller acres', async () => {
    const session = await pastureSession('slice16b-pasture-unbound');
    const rate = LEASE_RENT_PER_ACRE_BAND_CENTS.min;
    const result = await invokeTool(session, 'lease_pasture', {
      acres: 1_000,
      rateCentsPerAcre: rate,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { acres: number; annualRentCents: number };
    expect(data.acres).toBe(1_000);
    expect(data.annualRentCents).toBe(1_000 * rate);
  });
});

describe('CRP cleanup on parcel sale', () => {
  async function crpSession(seed: string) {
    const run = await createRun({ seed });
    const crpParcel = {
      parcelId: 'crp_ready_strip_35',
      acres: 35,
      soilClass: 'C',
      tenure: 'owned' as const,
      annualRentCents: null,
      marketValueCents: 6_000_000,
    };
    const otherParcel = {
      parcelId: 'dads_place_240',
      acres: 240,
      soilClass: 'B+',
      tenure: 'owned' as const,
      annualRentCents: null,
      marketValueCents: 40_000_000,
    };
    const crpLease = createLeaseAgreement({
      leaseId: 'LEASE-CRP',
      acres: 35,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'crp_ready_strip_35',
      conservationRestriction: {
        code: 'CRP_COVER',
        noticeDay: 185,
        clawbackCents: 25_000,
      },
    });
    return createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick(0),
        neighbours: [],
        land: {
          ...run.state.land,
          parcels: [...run.state.land.parcels, crpParcel, otherParcel],
        },
        leases: {
          agreements: [...(run.state.leases?.agreements ?? []), crpLease],
        },
        programsState: {
          applications: [
            ...(run.state.programsState?.applications ?? []),
            'crp:crp_ready_strip_35',
            'crp:dads_place_240',
          ],
          funds: run.state.programsState?.funds ?? {},
        },
      },
    });
  }

  test('selling an enrolled parcel clears its CRP key and cover duty only', async () => {
    const session = await crpSession('slice16b-crp-sale');
    const sold = await invokeTool(session, 'sell_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(sold.code).toBe('OK');
    const applications = session.run.state.programsState?.applications ?? [];
    expect(applications).not.toContain('crp:crp_ready_strip_35');
    expect(applications).toContain('crp:dads_place_240');
    const crpLease = session.run.state.leases?.agreements.find(
      (agreement) => agreement.leaseId === 'LEASE-CRP',
    );
    expect(crpLease?.conservationRestriction).toBeUndefined();
    expect(
      session.run.state.land.parcels.some(
        (parcel) => parcel.parcelId === 'crp_ready_strip_35',
      ),
    ).toBe(false);
  });
});

describe('notice recurrence reporting', () => {
  test('a renewed lease reports the next term deadline with its year', async () => {
    const run = await createRun({ seed: 'slice16b-recurrence' });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-RECUR',
      acres: 40,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'home_place_40',
      noticeYearIndex: 1,
      renewalYearIndex: 1,
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick(0),
        leases: { agreements: [lease] },
        neighbours: [],
      },
    });
    const result = await invokeTool(session, 'get_lease_status', {
      leaseId: 'LEASE-RECUR',
    });
    expect(result.code).toBe('OK');
    const row = (result.data as { leases: readonly Record<string, unknown>[] })
      .leases[0];
    expect(row?.['noticeRecurrenceDay']).toBe(185);
    expect(row?.['noticeRecurrenceYearIndex']).toBe(1);
  });

  test('a first-term lease reports the current year deadline', async () => {
    const run = await createRun({ seed: 'slice16b-recurrence-first' });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-FIRST',
      acres: 40,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'home_place_40',
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick(0),
        leases: { agreements: [lease] },
        neighbours: [],
      },
    });
    const result = await invokeTool(session, 'get_lease_status', {
      leaseId: 'LEASE-FIRST',
    });
    const row = (result.data as { leases: readonly Record<string, unknown>[] })
      .leases[0];
    expect(row?.['noticeRecurrenceDay']).toBe(185);
    expect(row?.['noticeRecurrenceYearIndex']).toBe(0);
  });
});

describe('land-auction neighbour disclosure', () => {
  const farmNeighbour = {
    id: 'neighbour-test',
    name: 'Test Farm',
    kind: 'farm' as const,
    acres: 400,
    distanceKm: 0,
    bearing: 'north' as const,
    sensitiveCrop: false,
    waterBody: false,
    standing: 100,
    complaints: 0,
  };

  test('the listing previews the neighbour bid that clearing uses', async () => {
    const session = await sessionAtDay('slice16b-neighbour', 255, [
      farmNeighbour,
    ]);
    const lot = (await listedLots(session)).find(
      (candidate) => candidate.id === 'auction_hill_quarter_rent',
    );
    expect(lot?.neighbourBidCount).toBe(1);
    expect(lot?.topNeighbourId).toBe('neighbour-test');
    const preview = lot?.topNeighbourBidCentsPerAcre ?? 0;
    expect(preview).toBeGreaterThan(lot?.reserveCentsPerAcre ?? 0);
    const reserve = lot?.reserveCentsPerAcre ?? 0;
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCents: reserve,
    });
    expect(bid.code).toBe('AUCTION_OUTBID');
    expect(
      (bid.data as { topNeighbourBidCentsPerAcre: number })
        .topNeighbourBidCentsPerAcre,
    ).toBe(preview);
  });

  test('with no neighbours the listing shows none and the reserve bid wins', async () => {
    const session = await sessionAtDay('slice16b-no-neighbour', 255);
    const lot = (await listedLots(session)).find(
      (candidate) => candidate.id === 'auction_hill_quarter_rent',
    );
    expect(lot?.neighbourBidCount).toBe(0);
    expect(lot?.topNeighbourId).toBeUndefined();
    const reserve = lot?.reserveCentsPerAcre ?? 0;
    expect(reserve).toBeGreaterThan(0);
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCents: reserve,
    });
    expect(bid.code).toBe('OK');
  });
});

describe('rent-lot reserve fallback', () => {
  test('a rent lot with no purchase price gates on the published rent', async () => {
    // home_place_40 is held by the starting lease, so it is only listed once
    // the farm no longer owns it; that is the state this fallback governs.
    const base = await sessionAtDay('slice16b-rent-reserve', 255);
    const session = createSession({
      ...base.run,
      state: {
        ...base.run.state,
        land: {
          parcels: base.run.state.land.parcels.filter(
            (parcel) => parcel.parcelId !== 'home_place_40',
          ),
        },
      },
    });
    const lot = (await listedLots(session)).find(
      (candidate) => candidate.id === 'auction_home_place_rent',
    );
    expect(lot?.reserveCentsPerAcre).toBe(28_000);
    // No purchase price means no soil/cycle quote: the engine reserve is
    // reported absent instead of falling back to the opening bid.
    expect(lot?.engineReserveCentsPerAcre).toBeUndefined();
  });
});
