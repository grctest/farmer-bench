/** Land auctions and rent renegotiation: auction bidding, acreage checks, calibration release gates. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { collectCalibrationClaims } from '../../../scripts/calibration-report.ts';
import {
  buildCalibrationReport,
  calibrationReleaseGate,
} from '../../../src/farmbench/engine/calibration-registry.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  commodityCycleIndex,
  leaseAuctionReserveCentsPerAcre,
  neighbourAuctionBids,
  renegotiateLeaseRent,
  settleLeaseAuction,
} from '../../../src/farmbench/engine/lease-engine.ts';
import {
  createMarketState,
  type MarketState,
} from '../../../src/farmbench/engine/markets.ts';
import { acreageReportKey } from '../../../src/farmbench/engine/programs.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const NEIGHBOURS = [
  { id: 'north_farm', standing: 70, distanceKm: 3, kind: 'farm' as const },
  { id: 'south_farm', standing: 45, distanceKm: 12, kind: 'farm' as const },
  { id: 'town', standing: 50, distanceKm: 2, kind: 'town' as const },
];

/** Market at cycle. */
function marketAtCycle(multiplier: number): MarketState {
  const market = createMarketState();
  return {
    ...market,
    pricesCents: Object.fromEntries(
      Object.entries(market.pricesCents).map(([crop, price]) => [
        crop,
        Math.round(price * multiplier),
      ]),
    ),
  };
}

// @lat: [[unit-engine#Engine unit tests#land auctions and rent renegotiation]]
describe('land auctions and rent renegotiation', () => {
  test('auction reserve follows the commodity cycle and soil class', () => {
    const lowCycle = commodityCycleIndex(marketAtCycle(0.7));
    const highCycle = commodityCycleIndex(marketAtCycle(1.3));
    expect(highCycle).toBeGreaterThan(lowCycle);

    const lowReserve = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 400_000,
      soilClass: 'A',
      commodityCycleIndex: lowCycle,
    });
    const highReserve = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 400_000,
      soilClass: 'A',
      commodityCycleIndex: highCycle,
    });
    const thinSoil = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 400_000,
      soilClass: 'C',
      commodityCycleIndex: highCycle,
    });
    expect(highReserve).toBeGreaterThan(lowReserve);
    expect(thinSoil).toBeLessThan(highReserve);
    expect(() =>
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: 0,
        soilClass: 'A',
        commodityCycleIndex: 1,
      }),
    ).toThrow(RangeError);
  });

  test('neighbour bids are deterministic and the high bid wins', () => {
    const first = neighbourAuctionBids({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      neighbours: NEIGHBOURS,
    });
    const second = neighbourAuctionBids({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      neighbours: NEIGHBOURS,
    });
    expect(first).toEqual(second);
    expect(first.every((bid) => bid.neighbourId !== 'town')).toBe(true);

    const outbid = settleLeaseAuction({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      agentBidCentsPerAcre: first[0]?.bidCentsPerAcre ?? 0,
      neighbours: NEIGHBOURS,
    });
    expect(outbid.won).toBe(true);
    const below = settleLeaseAuction({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      agentBidCentsPerAcre: 1,
      neighbours: NEIGHBOURS,
    });
    expect(below.reason).toBe('BELOW_RESERVE');
  });

  test('catalog auction tool adds a leased parcel and field', async () => {
    const session = createSession(
      await createRun({ seed: 'stream-e-auction' }),
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((255 - 1) * 4),
      },
    };
    const listed = await invokeTool(session, 'get_land_auctions', {});
    expect(listed.code).toBe('OK');
    expect(
      (listed.data as { landAuctions: { lots: unknown[] } }).landAuctions.lots
        .length,
    ).toBeGreaterThanOrEqual(2);

    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCents: 27_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      reserveCents: number;
      annualRentCents: number;
      leaseId: string;
    };
    expect(data.reserveCents).toBeGreaterThan(0);
    expect(data.annualRentCents).toBe(27_000 * 160);
    expect(
      session.run.state.land.parcels.some(
        (parcel) =>
          parcel.parcelId === 'hill_quarter_160' && parcel.tenure === 'leased',
      ),
    ).toBe(true);
    expect(
      session.run.state.fields.some(
        (field) => field.parcelId === 'hill_quarter_160',
      ),
    ).toBe(true);
    expect(
      session.run.state.landAuctions?.lots?.some(
        (lot) => lot.id === 'auction_hill_quarter_rent' && lot.status === 'won',
      ),
    ).toBe(true);
  });

  test('catalog sale auction buys the parcel and posts cash', async () => {
    const session = createSession(await createRun({ seed: 'stream-e-sale' }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((125 - 1) * 4),
      },
    };
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: 7_000_000,
    });
    expect(result.code).toBe('OK');
    expect(
      session.run.state.land.parcels.some(
        (parcel) =>
          parcel.parcelId === 'crp_ready_strip_35' && parcel.tenure === 'owned',
      ),
    ).toBe(true);
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
  });

  test('rent renegotiation accepts low-cycle requests and rejects high-cycle ones', () => {
    const low = renegotiateLeaseRent({
      currentAnnualRentCents: 900_000,
      acres: 40,
      commodityCycleIndex: 0.7,
      landlordScore: 50,
      requestedAnnualRentCents: 600_000,
    });
    expect(low.accepted).toBe(true);
    expect(low.newAnnualRentCents).toBe(600_000);

    const high = renegotiateLeaseRent({
      currentAnnualRentCents: 900_000,
      acres: 40,
      commodityCycleIndex: 1.3,
      landlordScore: 50,
      requestedAnnualRentCents: 600_000,
    });
    expect(high.accepted).toBe(false);
    expect(high.reason).toBe('BELOW_FLOOR');
  });

  test('rent renegotiation tool updates both installments and the parcel rent', async () => {
    const session = createSession(await createRun({ seed: 'stream-e-rent' }));
    const lowMarket = marketAtCycle(0.7);
    session.run = {
      ...session.run,
      state: { ...session.run.state, market: lowMarket },
    };
    const result = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: 'home_place_40',
      proposedRentCentsPerAcre: 15_000,
    });
    expect(result.code).toBe('OK');
    // The request only records a pending offer; the landlord's decision
    // applies the engine-priced rent to both installments and the parcel.
    const offer = (
      result.data as { quotedOffer: { newAnnualRentCents: number } }
    ).quotedOffer;
    const requestId = (result.data as { request: { id: string } }).request.id;
    expect(session.run.state.landAuctions?.renegotiations?.[0]?.status).toBe(
      'pending',
    );
    const decided = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    const lease = session.run.state.leases?.agreements.find(
      (candidate) => candidate.leaseId === 'home_place_40',
    );
    expect(lease?.annualRentCents).toBe(offer.newAnnualRentCents);
    expect(lease?.installments).toEqual([
      Math.floor(offer.newAnnualRentCents / 2),
      Math.ceil(offer.newAnnualRentCents / 2),
    ]);
    expect(lease?.lastRenegotiatedDay).toBe(1);
    expect(session.run.state.landAuctions?.renegotiations?.[0]?.status).toBe(
      'accepted',
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#ARC/PLC acreage spot checks]]
describe('ARC/PLC acreage spot checks', () => {
  test('rejects a filed acreage report that exceeds planted acres', async () => {
    const session = createSession(await createRun({ seed: 'stream-e-spot' }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((field, index) =>
          index === 0
            ? {
                ...field,
                fieldHistory: [
                  { cropId: 'corn', yearIndex: 0, yieldPerAcre: 100 },
                ],
              }
            : field,
        ),
      },
    };
    const filed = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn' },
    });
    expect(filed.code).toBe('OK');
    // The direct boundary rejects an over-farm filing, so seed the inflated
    // report directly (as a legacy filing) to exercise the read-side check.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        programsState: {
          applications: [
            ...(session.run.state.programsState?.applications ?? []),
            acreageReportKey({
              yearIndex: session.run.state.clock.yearIndex,
              crop: 'corn',
              filedAcres: 80,
            }),
          ],
          funds: session.run.state.programsState?.funds ?? {},
        },
      },
    };
    const rejected = await invokeTool(session, 'get_fsa_payment', {
      programId: 'arc_plc',
      crop: 'corn',
    });
    expect(rejected.code).toBe('ACREAGE_SPOT_CHECK_FAILED');
    expect((rejected.data as { paymentCents: number }).paymentCents).toBe(0);
    expect(
      (rejected.data as { acreageSpotCheck: { code: string } }).acreageSpotCheck
        .code,
    ).toBe('FILED_EXCEEDS_PLANTED');

    const corrected = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 40 },
    });
    expect(corrected.code).toBe('OK');
    const paid = await invokeTool(session, 'get_fsa_payment', {
      programId: 'arc_plc',
      crop: 'corn',
    });
    expect(paid.code).toBe('OK');
    expect(
      (paid.data as { acreageSpotCheck: { passed: boolean } }).acreageSpotCheck
        .passed,
    ).toBe(true);
  });

  test('explicit spot check rejects a missing acreage report', async () => {
    const session = createSession(
      await createRun({ seed: 'stream-e-missing' }),
    );
    const rejected = await invokeTool(session, 'get_fsa_payment', {
      programId: 'arc_plc',
      crop: 'corn',
      spotCheck: true,
    });
    expect(rejected.code).toBe('ACREAGE_REPORT_MISSING');
  });
});

// @lat: [[unit-engine#Engine unit tests#calibration release gate]]
describe('calibration release gate', () => {
  test('catalog provenance fails closed until reviewed', () => {
    const claims = collectCalibrationClaims('src/farmbench/catalog/data');
    const report = buildCalibrationReport(claims);
    expect(report.summary.total).toBeGreaterThan(0);
    expect(report.blockers.length).toBeGreaterThan(0);
    expect(report.status).toBe('blocked');
    expect(report.publishable).toBe(false);
    expect(report.metadataGaps.missingReviewer).toBeGreaterThan(0);
    expect(calibrationReleaseGate(claims).ok).toBe(false);
    const accepted = calibrationReleaseGate(claims, {
      acceptProvisional: true,
    });
    expect(accepted.ok).toBe(true);
    expect(accepted.status).toBe('provisional-accepted');
  });

  test('reviewed values pass while out-of-band values block', () => {
    const verified = buildCalibrationReport([
      {
        id: 'corn.yield',
        source: 'USDA NASS',
        confidence: 'high',
        edition: '2025',
        url: 'https://www.nass.usda.gov/',
        applicableRange: 'US Corn Belt',
        testId: 'usda-yield-15pct',
        reviewer: 'realism-geometry-unverified',
      },
    ]);
    expect(verified.status).toBe('verified');
    expect(verified.publishable).toBe(true);

    const outOfBand = buildCalibrationReport([
      {
        id: 'corn.yield',
        source: 'USDA NASS',
        confidence: 'high',
        band: { min: 150, max: 200, tolerancePct: 15 },
        measuredDeviationPct: 25,
        reviewer: 'realism-geometry-unverified',
      },
    ]);
    expect(outOfBand.status).toBe('blocked');
    expect(outOfBand.blockers[0]?.reason).toBe('out-of-band');
  });

  test('a provenance block without a source blocks instead of reading as known', () => {
    const dir = mkdtempSync(join(tmpdir(), 'calibration-claims-'));
    try {
      writeFileSync(
        join(dir, 'sample.json'),
        JSON.stringify({
          prices: {
            corn: { valueCents: 400, provenance: { confidence: 'high' } },
          },
        }),
      );
      const claims = collectCalibrationClaims(dir);
      expect(claims).toHaveLength(1);
      expect(claims[0]?.source).toBe('');
      const report = buildCalibrationReport(claims);
      expect(report.blockers.map((blocker) => blocker.reason)).toContain(
        'missing-source',
      );
      // The report still groups the unknown source under a display label.
      expect(report.bySource['unknown']).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildCalibrationReport).not.toBeAny();
expectTypeOf(calibrationReleaseGate).not.toBeAny();
expectTypeOf(collectCalibrationClaims).not.toBeAny();
expectTypeOf(commodityCycleIndex).not.toBeAny();
expectTypeOf(createMarketState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(leaseAuctionReserveCentsPerAcre).not.toBeAny();
expectTypeOf(neighbourAuctionBids).not.toBeAny();
expectTypeOf(renegotiateLeaseRent).not.toBeAny();
expectTypeOf(settleLeaseAuction).not.toBeAny();
