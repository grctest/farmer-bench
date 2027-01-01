/** Competition reporting authority: arena economics are engine state, never caller math. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { CompetitorCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import {
  pollinationDepositOnceKey,
  pollinationDepositPostedCents,
  pollinationSettlementOnceKey,
} from '../../../src/farmbench/engine/apiary-booking-fee.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceCompetitorArenaState,
  competitorArenaSummary,
  competitorBookedUnits,
  competitorJitter,
  competitorMarketReturnBps,
  competitorOpeningEconomics,
  createCompetitorArenaState,
  NPC_ANNUAL_NAV_RETURN_BAND_BPS,
  NPC_MARKET_RETURN_BAND_BPS,
  publicCompetitorRows,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  leaseAuctionReserveCentsPerAcre,
  neighbourAuctionBids,
  settleLeaseAuction,
} from '../../../src/farmbench/engine/lease-engine.ts';
import type { LedgerState } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceCompetitorArena,
  clearSharedMarket,
  createCompetitorArena,
  relativeNavRanking,
} from '../../../src/farmbench/runner/competitors.ts';

const catalog = await loadCatalogBundle();
const competitors = catalog.competitors;
if (competitors === undefined) {
  throw new TypeError('test catalog is missing competitors');
}
const arenaCatalog: CompetitorCatalog = competitors;

/** Farm state with the seeded arena attached. */
function withArena(seed: string): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    competitors: createCompetitorArenaState(arenaCatalog, seed),
  };
}

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
describe('competitor arena is engine-reported', () => {
  test('opening economics are deterministic per seed', async () => {
    const run = await createRun({ seed: 'arena-seed' });
    // The production run seeds its arena through the same engine helper.
    expect(run.state.competitors).toBeDefined();
    const first = createCompetitorArenaState(arenaCatalog, 'arena-seed');
    const second = createCompetitorArenaState(arenaCatalog, 'arena-seed');
    expect(second).toEqual(first);
    const other = createCompetitorArenaState(arenaCatalog, 'other-seed');
    expect((other.competitors ?? []).map((row) => row.navCents)).not.toEqual(
      (first.competitors ?? []).map((row) => row.navCents),
    );
    for (const definition of arenaCatalog.competitors) {
      const row = (first.competitors ?? []).find(
        (item) => item.id === definition.id,
      );
      const opening = competitorOpeningEconomics(definition, 'arena-seed');
      expect(row?.navCents).toBe(opening.navCents);
      expect(row?.standing).toBe(Math.round(50 + opening.noise * 5));
      expect(row?.cashCents).toBe(
        Math.round(
          opening.navCents *
            (definition.behaviour === 'aggressive' ? 0.12 : 0.22),
        ),
      );
    }
  });

  test('advancement is deterministic and idempotent for a seeded arena', () => {
    const state = withArena('arena-advance');
    const clock = clockAtTick((5 - 1) * 4 + 1);
    const first = advanceCompetitorArenaState(state, arenaCatalog, clock);
    const second = advanceCompetitorArenaState(state, arenaCatalog, clock);
    expect(second.competitors).toEqual(first.competitors);
    // Re-advancing at the same completed clock is a no-op, not a second return.
    expect(advanceCompetitorArenaState(first, arenaCatalog, clock)).toBe(first);
    expect(first.competitors?.lastUpdateDay).toBe(5);
    expect(first.competitors?.lastUpdateYearIndex).toBe(0);
  });

  test('published rows are copies no caller can mutate back into the arena', () => {
    const arena = createCompetitorArenaState(arenaCatalog, 'arena-report');
    const rows = publicCompetitorRows(arena);
    expect(rows).toEqual(arena.competitors ?? []);
    const mutable = rows[0] as unknown as {
      navCents: number;
      cashCents: number;
      cropIds: string[];
    };
    const row = arena.competitors?.[0];
    if (row === undefined) throw new Error('missing competitor');
    const navBefore = row.navCents;
    const cashBefore = row.cashCents;
    mutable.navCents = -1;
    mutable.cashCents = -1;
    mutable.cropIds.push('forged-crop');
    expect(row.navCents).toBe(navBefore);
    expect(row.cashCents).toBe(cashBefore);
    expect(row.cropIds).not.toContain('forged-crop');
  });

  test('summary derives booked capacity from the arena, not caller numbers', () => {
    const arena = createCompetitorArenaState(arenaCatalog, 'arena-summary');
    const summary = competitorArenaSummary(arena);
    const definitions = new Map(
      arenaCatalog.competitors.map((definition) => [definition.id, definition]),
    );
    const firstSlot = arena.elevatorSlots?.[0];
    // Per-owner rows reconcile to the capped pooled slot total instead of
    // re-publishing uncapped declared shares.
    expect(
      summary.bookedUnitsByOwner.reduce(
        (total, owner) => total + owner.bookedUnits,
        0,
      ),
    ).toBe(firstSlot?.bookedUnits);
    for (const owner of summary.bookedUnitsByOwner) {
      const definition = definitions.get(owner.ownerId);
      if (definition === undefined) throw new Error('unknown owner');
      expect(owner.bookedUnits).toBeLessThanOrEqual(
        competitorBookedUnits(definition),
      );
    }
    const orchard = summary.bookedUnitsByOwner.find(
      (owner) => owner.ownerId === 'npc-orchard',
    );
    expect(orchard?.bookedUnits ?? 0).toBeGreaterThan(0);
    expect(orchard?.bookedUnits ?? 0).toBeLessThan(
      competitorBookedUnits(
        definitions.get(
          'npc-orchard',
        ) as (typeof arenaCatalog.competitors)[number],
      ),
    );
    const totalShare = summary.bookedUnitsByOwner.reduce(
      (total, owner) => total + owner.sharePct,
      0,
    );
    expect(Math.abs(totalShare - 100)).toBeLessThan(0.02);
    // A forged arena row moves the summary: the arena is the only input.
    const forged = createCompetitorArenaState(
      {
        ...arenaCatalog,
        competitors: arenaCatalog.competitors.map((definition, index) =>
          index === 0
            ? { ...definition, contractor_capacity_pct: 100 }
            : definition,
        ),
      },
      'arena-summary',
    );
    expect(
      competitorArenaSummary(forged).bookedUnitsByOwner[0]?.bookedUnits,
    ).toBeGreaterThan(summary.bookedUnitsByOwner[0]?.bookedUnits ?? 0);
    expect(
      competitorArenaSummary(forged).bookedUnitsByOwner.reduce(
        (total, owner) => total + owner.bookedUnits,
        0,
      ),
    ).toBe(forged.elevatorSlots?.[0]?.bookedUnits);
    expect(competitorArenaSummary(undefined).contractorSource).toBe(
      'seeded_regional_market',
    );
  });

  test('runner preview NAV equals the engine tick NAV', () => {
    const seed = 'arena-parity';
    const day = 2;
    const ticked = advanceCompetitorArenaState(
      withArena(seed),
      arenaCatalog,
      clockAtTick((day - 1) * 4),
    );
    const preview = advanceCompetitorArena(
      createCompetitorArena(arenaCatalog, seed),
      { day },
    );
    for (const competitor of preview.competitors) {
      const engineRow = (ticked.competitors?.competitors ?? []).find(
        (row) => row.id === competitor.id,
      );
      expect(engineRow?.navCents).toBe(competitor.navCents);
      expect(engineRow?.cashCents).toBe(competitor.cashCents);
    }
  });

  test('relative NAV rows publish the arena NAV unchanged', () => {
    const arena = createCompetitorArena(arenaCatalog, 'arena-nav');
    const rows = relativeNavRanking(1_000_000_000, arena);
    for (const competitor of arena.competitors) {
      const row = rows.find((candidate) => candidate.id === competitor.id);
      expect(row?.navCents).toBe(competitor.navCents);
    }
    const npcNavs = rows
      .filter((row) => !row.isFarm)
      .map((row) => row.navCents);
    const otherFarmNav = relativeNavRanking(2_000_000_000, arena)
      .filter((row) => !row.isFarm)
      .map((row) => row.navCents);
    // A caller-supplied farm NAV changes only the relative percentage.
    expect(otherFarmNav).toEqual(npcNavs);
  });

  test('shared market NPC supply comes from the arena, not the farm volume', () => {
    const arena = createCompetitorArena(arenaCatalog, 'arena-clearing');
    const small = clearSharedMarket({
      arena,
      basePriceCents: 500,
      farmSupplyBu: 100,
      elevatorCapacityBu: 100_000,
    });
    const large = clearSharedMarket({
      arena,
      basePriceCents: 500,
      farmSupplyBu: 50_000,
      elevatorCapacityBu: 100_000,
    });
    expect(large.totalNpcSupplyBu).toBe(small.totalNpcSupplyBu);
    expect(large.farmSharePct).toBeGreaterThan(small.farmSharePct);
  });
});

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
describe('competition settlement outcomes are engine records', () => {
  test('the pollination settlement key is stable and year-scoped', () => {
    const offerId = 'POLL-3-F001-61-240';
    expect(pollinationSettlementOnceKey(offerId, 1)).toBe(
      pollinationSettlementOnceKey(offerId, 1),
    );
    expect(pollinationSettlementOnceKey(offerId, 1)).not.toBe(
      pollinationSettlementOnceKey(offerId, 2),
    );
    expect(pollinationSettlementOnceKey(offerId, 1)).toContain('POLL-3-F001');
  });

  test('a posted deposit is read back from the engine ledger', () => {
    const offerId = 'POLL-3-F001-61-240';
    const ledger = {
      postings: [
        {
          onceKey: pollinationDepositOnceKey(offerId),
          entries: [
            { accountId: 'cash', direction: 'debit', amountCents: 1_234 },
            {
              accountId: 'prepaid_expenses',
              direction: 'credit',
              amountCents: 1_234,
            },
          ],
        },
      ],
    } as unknown as LedgerState;
    expect(pollinationDepositPostedCents(ledger, offerId)).toBe(1_234);
    // The caller cannot supply the amount: an unrelated marker is not read.
    expect(
      pollinationDepositPostedCents(ledger, 'POLL-4-F002-61-240'),
    ).toBeUndefined();
  });

  test('jitter is a stable engine draw', () => {
    expect(competitorJitter('npc-hansen')).toBe(competitorJitter('npc-hansen'));
    expect(competitorJitter('npc-hansen')).not.toBe(
      competitorJitter('npc-orchard'),
    );
    for (const id of ['npc-hansen', 'npc-orchard', 'npc-prairie']) {
      const value = competitorJitter(id);
      expect(value).toBeGreaterThanOrEqual(-1);
      expect(value).toBeLessThanOrEqual(1);
    }
  });
});

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
describe('neighbour bids and reserve are engine-derived', () => {
  const neighbours = [
    { id: 'npc-hansen', standing: 60, distanceKm: 8, kind: 'farm' },
    { id: 'npc-orchard', standing: 40, distanceKm: 20, kind: 'farm' },
    { id: 'nearby-town', standing: 80, distanceKm: 2, kind: 'town' },
  ];

  test('bids are deterministic and only farms compete', () => {
    const first = neighbourAuctionBids({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      neighbours,
    });
    const second = neighbourAuctionBids({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      neighbours,
    });
    expect(second).toEqual(first);
    expect(new Set(first.map((bid) => bid.neighbourId))).toEqual(
      new Set(['npc-hansen', 'npc-orchard']),
    );
    const bids = first.map((bid) => bid.bidCentsPerAcre);
    expect([...bids].sort((left, right) => right - left)).toEqual(bids);
  });

  test('the auction reserve derives from the parcel, soil and cycle', () => {
    const base = {
      purchasePriceCentsPerAcre: 500_000,
      soilClass: 'loam',
      commodityCycleIndex: 1,
    };
    const low = leaseAuctionReserveCentsPerAcre({
      ...base,
      commodityCycleIndex: 0.5,
    });
    const high = leaseAuctionReserveCentsPerAcre({
      ...base,
      commodityCycleIndex: 1.5,
    });
    expect(high).toBeGreaterThan(low);
    expect(
      leaseAuctionReserveCentsPerAcre({ ...base, soilClass: 'A+' }),
    ).toBeGreaterThan(leaseAuctionReserveCentsPerAcre(base));
  });

  test('settlement reports the engine outcome beside the agent bid', () => {
    const bids = neighbourAuctionBids({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      neighbours,
    });
    const agentBidCentsPerAcre = (bids[0]?.bidCentsPerAcre ?? 0) + 1;
    const settlement = settleLeaseAuction({
      reserveCentsPerAcre: 10_000,
      commodityCycleIndex: 1,
      agentBidCentsPerAcre,
      neighbours,
    });
    expect(settlement.bids).toEqual(bids);
    expect(settlement.clearingBidCentsPerAcre).toBe(
      Math.max(
        agentBidCentsPerAcre,
        settlement.topNeighbourBidCentsPerAcre ?? 0,
      ),
    );
    expect(settlement.reason).toBe('WON');
    // Outbidding is the engine's comparison, not a caller-supplied outcome.
    expect(
      settleLeaseAuction({
        reserveCentsPerAcre: 10_000,
        commodityCycleIndex: 1,
        agentBidCentsPerAcre: (bids[0]?.bidCentsPerAcre ?? 0) - 1,
        neighbours,
      }).reason,
    ).toBe('OUTBID');
  });
});

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
describe('NO-17 NPC NAV has an economic downside path', () => {
  test('the market term is symmetric, bounded and zero without a market', () => {
    expect(competitorMarketReturnBps(undefined)).toBe(0);
    const down = competitorMarketReturnBps({
      pricesCents: { corn: 400 },
      basePricesCents: { corn: 500 },
    });
    const up = competitorMarketReturnBps({
      pricesCents: { corn: 600 },
      basePricesCents: { corn: 500 },
    });
    expect(down).toBeLessThan(0);
    expect(up).toBeGreaterThan(0);
    expect(down).toBeGreaterThanOrEqual(-NPC_MARKET_RETURN_BAND_BPS);
    expect(up).toBeLessThanOrEqual(NPC_MARKET_RETURN_BAND_BPS);
  });

  test('a fixed seed produces a down day and stays inside the registered annual band', () => {
    let state = withArena('arena-downside');
    const opening = (state.competitors?.competitors ?? []).map(
      (row) => row.navCents ?? 0,
    );
    let previous = [...opening];
    let downDays = 0;
    const basePrices = state.market?.pricesCents ?? { corn: 500 };
    for (let day = 2; day <= 366; day += 1) {
      // A deterministic market cycle around the base close: half the year
      // trades above it, half below, so the NPC return is not one-directional.
      const swing = Math.sin((day / 365) * Math.PI * 2) * 0.12;
      state = {
        ...state,
        clock: clockAtTick((day - 1) * 4),
        market: {
          pricesCents: Object.fromEntries(
            Object.entries(basePrices).map(([id, price]) => [
              id,
              Math.max(1, Math.round(price * (1 + swing))),
            ]),
          ),
          basePricesCents: basePrices,
        },
      };
      state = advanceCompetitorArenaState(state, arenaCatalog, state.clock);
      const navs = (state.competitors?.competitors ?? []).map(
        (row) => row.navCents ?? 0,
      );
      downDays += navs.filter(
        (nav, index) => nav < (previous[index] ?? nav),
      ).length;
      previous = navs;
    }
    expect(downDays).toBeGreaterThan(0);
    for (let index = 0; index < previous.length; index += 1) {
      const start = opening[index] ?? 0;
      const end = previous[index] ?? 0;
      const annualBps =
        start === 0 ? 0 : Math.round(((end - start) / start) * 10_000);
      expect(annualBps).toBeGreaterThanOrEqual(
        NPC_ANNUAL_NAV_RETURN_BAND_BPS.min,
      );
      expect(annualBps).toBeLessThanOrEqual(NPC_ANNUAL_NAV_RETURN_BAND_BPS.max);
    }
  });
});
