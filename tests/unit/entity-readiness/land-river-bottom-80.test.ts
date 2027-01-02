/** Entity-readiness regressions for river_bottom_80 (RB-01, L-01..L-07). */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { withHarvestHistoryOncePerCropYear } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { plantingRotationQuality } from '../../../src/farmbench/engine/field-history.ts';
import {
  landAcquisitionPriceKey,
  parcelProfitReconciliation,
} from '../../../src/farmbench/engine/land-sale.ts';
import {
  AUCTION_CAP_RATE,
  COMMODITY_CYCLE_MAX,
  COMMODITY_CYCLE_MIN,
  LEASE_AUCTION_PRICING,
  leaseAuctionReserveCentsPerAcre,
  SOIL_RENT_MULTIPLIER,
} from '../../../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  parcelCapitalGainSignedCents,
  parcelClosingCostsCents,
} from '../../../src/farmbench/engine/parcel-transfers.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'river_bottom_80';
const SEED = 'river-bottom-audit';

/** Adds cash through the ledger so the state invariant stays satisfied. */
function funded(state: FarmState, cents: number): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: cents },
    { accountId: 'owner_equity', direction: 'credit', amountCents: cents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function atDay(run: FarmState, day: number): FarmState {
  return { ...run, clock: clockAtTick((day - 1) * 4) };
}

function fieldFor(state: FarmState, parcelId: string) {
  return state.fields.find((field) => field.parcelId === parcelId);
}

describe('RB-01 an acquired river-bottom field keeps its flood-risk state', () => {
  test('buy_land carries parcelFeatures and the 8 m flood setback', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(created.state, 300_000_000),
    });
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    expect(bought.code).toBe('OK');
    const field = fieldFor(session.run.state, PARCEL_ID);
    expect(field?.parcelFeatures).toEqual(['flood_risk']);
    expect(field?.distanceToWaterM).toBe(8);
  });

  test('a won rent auction carries parcelFeatures and the flood setback', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(atDay(created.state, 252), 300_000_000),
    });
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            id: string;
            kind: string;
            winAtCentsPerAcre?: number;
          }[];
        };
      }
    ).landAuctions.lots;
    const lot = lots.find(
      (candidate) => candidate.id === 'auction_river_bottom_rent',
    );
    expect(lot).toBeDefined();
    const winAt = lot?.winAtCentsPerAcre ?? 0;
    expect(winAt).toBeGreaterThan(0);
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCentsPerAcre: winAt,
    });
    expect(bid.code).toBe('OK');
    const field = fieldFor(session.run.state, PARCEL_ID);
    expect(field?.parcelFeatures).toEqual(['flood_risk']);
    expect(field?.distanceToWaterM).toBe(8);
  });

  test('a parcel with no catalog features keeps the default 60 m setback and no feature list', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(created.state, 300_000_000),
    });
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: 'dads_place_240',
    });
    expect(bought.code).toBe('OK');
    const field = fieldFor(session.run.state, 'dads_place_240');
    expect(field?.parcelFeatures).toBeUndefined();
    expect(field?.distanceToWaterM).toBe(60);
  });
});

describe('L-01 auction pricing constants are importable and agree with the reserve', () => {
  test('the exported constants reproduce leaseAuctionReserveCentsPerAcre', () => {
    expect(COMMODITY_CYCLE_MIN).toBe(LEASE_AUCTION_PRICING.commodityCycleMin);
    expect(COMMODITY_CYCLE_MAX).toBe(LEASE_AUCTION_PRICING.commodityCycleMax);
    expect(AUCTION_CAP_RATE).toBe(LEASE_AUCTION_PRICING.auctionCapRate);
    expect(SOIL_RENT_MULTIPLIER).toBe(LEASE_AUCTION_PRICING.soilRentMultiplier);
    expect(AUCTION_CAP_RATE).toBe(0.032);
    expect(SOIL_RENT_MULTIPLIER['A']).toBe(1.07);
    const expected = Math.max(
      1,
      Math.round(520_000 * AUCTION_CAP_RATE * SOIL_RENT_MULTIPLIER['A'] * 1),
    );
    expect(
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: 520_000,
        soilClass: 'A',
        commodityCycleIndex: 1,
      }),
    ).toBe(expected);
    expect(expected).toBe(17_805);
  });
});

describe('L-03 per-parcel profit reconciliation', () => {
  test('buy then sell reconciles price + closing = basis and the capital gain', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(created.state, 300_000_000),
    });
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    expect(bought.code).toBe('OK');
    const sold = await invokeTool(session, 'sell_land', {
      parcelId: PARCEL_ID,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      saleGainLossCents: number;
      parcelProfitReconciliation: {
        parcelId: string;
        acquisitionPriceCents: number | null;
        acquisitionClosingCents: number | null;
        costBasisCents: number;
        saleQuoteCents: number;
        saleClosingCents: number;
        saleProceedsNetCents: number;
        capitalGainSignedCents: number;
        netProfitCents: number;
      };
    };
    const row = data.parcelProfitReconciliation;
    expect(row.parcelId).toBe(PARCEL_ID);
    expect(row.acquisitionPriceCents).toBe(41_600_000);
    expect(row.acquisitionClosingCents).toBe(832_000);
    expect(row.costBasisCents).toBe(
      (row.acquisitionPriceCents ?? 0) + (row.acquisitionClosingCents ?? 0),
    );
    expect(row.saleClosingCents).toBe(
      parcelClosingCostsCents(row.saleQuoteCents),
    );
    expect(row.saleProceedsNetCents).toBe(
      row.saleQuoteCents - row.saleClosingCents,
    );
    expect(row.capitalGainSignedCents).toBe(
      parcelCapitalGainSignedCents(row.saleQuoteCents, row.costBasisCents),
    );
    expect(row.capitalGainSignedCents).toBe(data.saleGainLossCents);
    expect(row.netProfitCents).toBe(
      row.saleProceedsNetCents - row.costBasisCents,
    );
  });

  test('a rented parcel has no acquisition price row', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(atDay(created.state, 60), 50_000_000),
    });
    const createdLease = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-RIVER',
    });
    expect(createdLease.code).toBe('OK');
    const state = session.run.state;
    const funds = state.programsState?.funds ?? {};
    expect(funds[landAcquisitionPriceKey(PARCEL_ID)]).toBeUndefined();
    const row = parcelProfitReconciliation({
      parcelId: PARCEL_ID,
      acquisitionPriceCents: null,
      costBasisCents: 0,
      saleQuoteCents: 0,
    });
    expect(row.acquisitionPriceCents).toBeNull();
    expect(row.acquisitionClosingCents).toBeNull();
  });
});

describe('L-04 a whole-field harvest mirrors the zone history immediately', () => {
  test('the zone series and zoneless ground both record the completed crop', async () => {
    const created = await createRun({ seed: SEED });
    const field = created.state.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const zones = field.zones ?? [];
    expect(zones.length).toBeGreaterThan(0);
    const harvested = withHarvestHistoryOncePerCropYear(
      { ...field, zones },
      'corn',
      0,
      180,
    );
    expect(
      harvested.fieldHistory?.some(
        (entry) => entry.cropId === 'corn' && entry.yearIndex === 0,
      ),
    ).toBe(true);
    for (const zone of zones) {
      const series = harvested.zoneHistories?.[zone.id] ?? [];
      expect(
        series.some(
          (entry) => entry.cropId === 'corn' && entry.yearIndex === 0,
        ),
      ).toBe(true);
    }
    // The planted rotation penalty now sees the corn through the zone series.
    expect(plantingRotationQuality(harvested, 'corn', 1)).toBeLessThan(1);
  });

  test('an incomplete crop leaves the zone series unchanged and a repeat write is idempotent', async () => {
    const created = await createRun({ seed: SEED });
    const field = created.state.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    // Fresh ground has no zone series until a harvest actually completes.
    expect(field.zoneHistories).toBeUndefined();
    const first = withHarvestHistoryOncePerCropYear(
      { ...field, zones: field.zones ?? [] },
      'corn',
      0,
      180,
    );
    const again = withHarvestHistoryOncePerCropYear(first, 'corn', 0, 180);
    for (const zone of field.zones ?? []) {
      expect(again.zoneHistories?.[zone.id]?.length).toBe(
        first.zoneHistories?.[zone.id]?.length,
      );
    }
  });
});

describe('L-06 invariants cover catalog features and setback bounds', () => {
  test('tampering with a field feature fails the invariant', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(created.state, 300_000_000),
    });
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    expect(bought.code).toBe('OK');
    const state = session.run.state;
    const broken: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.parcelId === PARCEL_ID ? { ...field, parcelFeatures: [] } : field,
      ),
    };
    expect(() =>
      assertStateInvariants(broken, {
        parcelFeatures: { [PARCEL_ID]: ['flood_risk'] },
      }),
    ).toThrow(/missing catalog feature flood_risk/);
  });

  test('an out-of-range setback distance fails the invariant', async () => {
    const created = await createRun({ seed: SEED });
    const state: FarmState = {
      ...created.state,
      fields: created.state.fields.map((field, index) =>
        index === 0 ? { ...field, distanceToWaterM: 5_000 } : field,
      ),
    };
    expect(() => assertStateInvariants(state)).toThrow(
      /setback distanceToWaterM/,
    );
  });

  test('a parcel without catalog features passes', async () => {
    const created = await createRun({ seed: SEED });
    const state: FarmState = {
      ...created.state,
      fields: created.state.fields.map((field) => {
        const { parcelFeatures: _parcelFeatures, ...rest } = field;
        void _parcelFeatures;
        return rest;
      }),
    };
    expect(() => assertStateInvariants(state)).not.toThrow();
  });
});

describe('L-07 a rent lot publishes one reserve for both read and bid', () => {
  test('reservePriceCents equals reserveCentsPerAcre and a below-reserve bid is rejected', async () => {
    const created = await createRun({ seed: SEED });
    const session = createSession({
      ...created,
      state: funded(atDay(created.state, 252), 300_000_000),
    });
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            id: string;
            kind: string;
            reservePriceCents?: number;
            reserveCentsPerAcre?: number;
          }[];
        };
      }
    ).landAuctions.lots;
    for (const lot of lots.filter((candidate) => candidate.kind === 'rent')) {
      expect(lot.reservePriceCents).toBe(lot.reserveCentsPerAcre);
    }
    const lot = lots.find(
      (candidate) => candidate.id === 'auction_river_bottom_rent',
    );
    const reserve = lot?.reserveCentsPerAcre ?? 0;
    expect(reserve).toBeGreaterThan(0);
    const rejected = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_river_bottom_rent',
      bidCentsPerAcre: reserve - 1,
    });
    expect(rejected.code).toBe('AUCTION_BELOW_RESERVE');
    // A sale lot still reports its catalog total reserve.
    const saleLot = lots.find((candidate) => candidate.kind === 'sale');
    expect(saleLot?.reservePriceCents).toBeGreaterThan(0);
  });
});
