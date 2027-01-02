/** Acceptance: auction reachability, parcel feature disclosure and eligibility gates. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { createSoil } from '../../src/farmbench/engine/soil.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

/** Extracts the first field row from a get_field_status result. */
function firstFieldRow(data: unknown): Record<string, unknown> {
  const fields = (data as { fields: readonly Record<string, unknown>[] })
    .fields;
  const row = fields[0];
  if (row === undefined) throw new Error('missing field row');
  return row;
}

// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
describe('land fixes: auctions and observation', () => {
  test('every unheld parcel has a reachable catalog auction lot with soil truth', async () => {
    const session = createSession(await createRun({ seed: 'land-fix-lots' }));
    const result = await invokeTool(session, 'get_land_auctions', {});
    expect(result.code).toBe('OK');
    const lots = (
      result.data as {
        landAuctions: {
          lots: readonly { parcelId: string; soilClass?: string }[];
        };
      }
    ).landAuctions.lots;
    // The starting lease holds home_place_40, so it is not advertised as a lot.
    expect(lots.some((lot) => lot.parcelId === 'home_place_40')).toBe(false);
    for (const parcelId of [
      'river_bottom_80',
      'hill_quarter_160',
      'irrigated_120',
      'crp_ready_strip_35',
      'dads_place_240',
    ]) {
      expect(
        lots.some((lot) => lot.parcelId === parcelId),
        parcelId,
      ).toBe(true);
    }
    expect(
      lots.find((lot) => lot.parcelId === 'hill_quarter_160')?.soilClass,
    ).toBe('C');
  });

  test('unknown lots and below-reserve bids reject without land mutation', async () => {
    const run = await createRun({ seed: 'land-fix-bids' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick((125 - 1) * 4),
      },
    });
    const before = session.run.state;
    const unknown = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_missing',
      bidCents: 1,
    });
    expect(unknown.code).toBe('UNKNOWN_AUCTION');
    const below = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_dads_place_sale',
      bidCents: 1,
    });
    expect(below.code).toBe('AUCTION_BELOW_RESERVE');
    const data = below.data as { suggestedBidCents: number };
    expect(data.suggestedBidCents).toBeGreaterThan(1);
    expect(session.run.state.land.parcels).toBe(before.land.parcels);
  });

  test('F52R-4 a fractional or out-of-band rent bid is a validation rejection, never a harness fault', async () => {
    const run = await createRun({ seed: 'land-fix-rent-bounds' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick((255 - 1) * 4),
      },
    });
    const fractional = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCentsPerAcre: 9000.01,
    });
    expect(fractional.code).not.toBe('HARNESS_ERROR');
    expect(session.harnessErrors).toHaveLength(0);
    const outOfBand = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCentsPerAcre: 10_000_000,
    });
    expect(outOfBand.code).toBe('VALIDATION_ERROR');
    expect((outOfBand.data as { allowed?: unknown }).allowed).toBeDefined();
    expect(session.harnessErrors).toHaveLength(0);
  });

  test('a winning bid on an added rent lot creates one lease', async () => {
    const run = await createRun({ seed: 'land-fix-rent-bid' });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockAtTick((255 - 1) * 4) },
    });
    const reserve = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCents: 1,
    });
    expect(reserve.code).toBe('AUCTION_BELOW_RESERVE');
    const suggested = (reserve.data as { suggestedBidCents: number })
      .suggestedBidCents;
    let bid = suggested;
    let win = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCents: bid,
    });
    for (
      let attempt = 0;
      win.code === 'AUCTION_OUTBID' && attempt < 3;
      attempt++
    ) {
      bid = (win.data as { suggestedBidCents: number }).suggestedBidCents;
      win = await invokeTool(session, 'bid_on_land_auction', {
        auctionId: 'auction_river_bottom_rent',
        bidCents: bid,
      });
    }
    expect(win.code).toBe('OK');
    expect(
      (session.run.state.leases?.agreements ?? []).filter(
        (agreement) => agreement.parcelId === 'river_bottom_80',
      ).length,
    ).toBe(1);
    const repeat = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCents: suggested,
    });
    expect(['ALREADY_HELD', 'AUCTION_CLOSED']).toContain(repeat.code);
  });

  test('get_field_status discloses catalog features and land-rights advisories', async () => {
    const run = await createRun({ seed: 'land-fix-features' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    const row = firstFieldRow(result.data);
    expect(row['soilClass']).toBe('B');
    expect(row['parcelFeatures']).toEqual(
      expect.arrayContaining(['home_yard', 'shed', 'hopper']),
    );
    const advisory = row['landRightsAdvisory'] as Record<string, unknown>;
    expect(advisory['drainageAssessmentCents']).toBeGreaterThanOrEqual(0);
    expect(advisory['practicePremiumCents']).toBeGreaterThanOrEqual(0);
    expect(advisory['seedProductionContractQuoteCents']).toBeGreaterThan(0);

    const riverField = {
      ...(run.state.fields[0] as NonNullable<
        (typeof run.state.fields)[number]
      >),
      id: 'F-901',
      parcelId: 'river_bottom_80',
    };
    const flooded = createSession({
      ...run,
      state: { ...run.state, fields: [...run.state.fields, riverField] },
    });
    const floodedResult = await invokeTool(flooded, 'get_field_status', {
      fieldId: 'F-901',
    });
    expect(firstFieldRow(floodedResult.data)['floodRisk']).toBe(true);
  });

  test('a field without a catalog parcel exposes no invented feature labels', async () => {
    const run = await createRun({ seed: 'land-fix-no-features' });
    const opening = run.state.fields[0] as NonNullable<
      (typeof run.state.fields)[number]
    >;
    const { parcelFeatures: _parcelFeatures, ...withoutFeatures } = opening;
    void _parcelFeatures;
    const field = {
      ...withoutFeatures,
      id: 'F-902',
      parcelId: 'unlisted_parcel',
      soil: createSoil('loam'),
    };
    const session = createSession({
      ...run,
      state: { ...run.state, fields: [...run.state.fields, field] },
    });
    const result = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-902',
    });
    const row = firstFieldRow(result.data);
    expect(Object.hasOwn(row, 'parcelFeatures')).toBe(false);
    expect(Object.hasOwn(row, 'floodRisk')).toBe(false);
  });

  test('CRP enrollment respects the program_eligible parcel feature', async () => {
    const run = await createRun({ seed: 'land-fix-crp-gate' });
    const owned = (id: string, soilClass: string) => ({
      parcelId: id,
      acres: 10,
      soilClass,
      tenure: 'owned' as const,
      annualRentCents: null,
      marketValueCents: 1_000_000,
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        land: {
          parcels: [
            ...run.state.land.parcels,
            owned('crp_ready_strip_35', 'C'),
            owned('river_bottom_80', 'A'),
          ],
        },
        programsState: {
          applications: ['acreage_report:0:cover_mix:10:1'],
          funds: {},
        },
      },
    });
    const eligible = await invokeTool(session, 'enroll_crp', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(eligible.code).toBe('OK');
    const effects = (eligible.data as { enrollmentEffects: unknown })
      .enrollmentEffects as Record<string, number>;
    expect(effects['plantableAcres']).toBe(0);
    const ineligible = await invokeTool(session, 'enroll_crp', {
      parcelId: 'river_bottom_80',
    });
    expect(ineligible.code).toBe('VALIDATION_ERROR');
    expect((ineligible.data as { rejectionCode?: string }).rejectionCode).toBe(
      'PARCEL_NOT_PROGRAM_ELIGIBLE',
    );
  });
});
