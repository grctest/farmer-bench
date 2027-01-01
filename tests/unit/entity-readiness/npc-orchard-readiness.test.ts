/**
 * NO-09..NO-17 regressions for the npc-orchard competitor entity: shared-market
 * pressure is settlement-effective, public capacity rows reconcile, the
 * relative NAV uses one arena occupancy, per-owner elevator bookings reconcile
 * to the capped pool, non-elevator deliveries never mirror, the catalog
 * identity is coherent, and the published bands/debt fields are exposed.
 */
import { describe, expect, test } from 'bun:test';
import {
  buildCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceCompetitorArenaState,
  allocateBookedUnits,
  competitorArenaSummary,
  competitorOpeningEconomics,
  createCompetitorArenaState,
  NPC_ANNUAL_NAV_RETURN_BAND_BPS,
  npcMarketPressureBps,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { spotQuoteForLot } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  forcedLiquidationBreakdown,
  npcCapacityNavAdjustmentCents,
  scoreFarmRun,
} from '../../../src/farmbench/engine/scoring.ts';
import { navFor } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { scheduleHaulBooking } from '../../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'orchard-audit-2026';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function withLot(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    competitors: createCompetitorArenaState(catalog.competitors!, SEED),
    inventory: [
      ...base.inventory,
      {
        id: 'L-ORCHARD',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        grade: 'US No. 1',
      },
    ],
  };
}

describe('NO-09 shared-market pressure is settlement-effective', () => {
  test('the market close and clearing readout apply bounded deterministic NPC pressure', () => {
    const base = buildStartingState(catalog);
    const seeded: FarmState = {
      ...base,
      competitors: createCompetitorArenaState(catalog.competitors!, SEED),
    };
    expect(npcMarketPressureBps(seeded.competitors)).toBeLessThan(0);
    expect(npcMarketPressureBps(undefined)).toBe(0);
    const system = createMarketSystem(catalog.grainHandling);
    const clock = clockAtTick(2);
    const pressured = system.run(seeded, { completedClock: clock, seed: SEED });
    const empty = system.run(base, { completedClock: clock, seed: SEED });
    const price = (state: FarmState) =>
      state.market?.pricesCents.corn ?? Number.NaN;
    expect(price(pressured)).toBeLessThan(price(empty));
    // Re-running the same completed clock cannot apply the pressure twice.
    const again = system.run(pressured, { completedClock: clock, seed: SEED });
    expect(again.market?.pricesCents).toEqual(pressured.market?.pricesCents);

    const state = withLot();
    const { competitors: _arena, ...emptyState } = state;
    const clearing = (
      requireTool('get_competitors').invoke(state, {}, { catalog, seed: SEED })
        .data as {
        sharedMarketClearing: {
          npcMarketPressureBps: number;
          localBasisCents: number;
        };
      }
    ).sharedMarketClearing;
    const emptyClearing = (
      requireTool('get_competitors').invoke(
        emptyState,
        {},
        { catalog, seed: SEED },
      ).data as {
        sharedMarketClearing: {
          npcMarketPressureBps: number;
          localBasisCents: number;
        };
      }
    ).sharedMarketClearing;
    expect(clearing.npcMarketPressureBps).toBeLessThan(0);
    expect(emptyClearing.npcMarketPressureBps).toBe(0);
    expect(clearing.localBasisCents).toBeLessThan(
      emptyClearing.localBasisCents,
    );
    const shared = requireTool('get_shared_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as { npcMarketPressureBps: number };
    expect(shared.npcMarketPressureBps).toBeLessThan(0);

    // The realised sale quote follows the pressured close, not a display-only
    // projection.
    const pressuredState = system.run(state, {
      completedClock: clock,
      seed: SEED,
    });
    const { competitors: _emptyArena, ...emptyLotState } = state;
    const emptyClose = system.run(emptyLotState, {
      completedClock: clock,
      seed: SEED,
    });
    expect(
      spotQuoteForLot(pressuredState, 'L-ORCHARD').priceCentsPerUnit,
    ).toBeLessThan(spotQuoteForLot(emptyClose, 'L-ORCHARD').priceCentsPerUnit);
  });
});

describe('NO-10 one contractor capacity authority', () => {
  test('get_shared_market top-level rows equal the weekly block and the market quote', () => {
    const state = withLot();
    const shared = requireTool('get_shared_market').invoke(
      state,
      { service: 'plant' },
      { catalog, seed: SEED },
    ).data as {
      contractorWeekIndex: number;
      contractorCapacity: {
        service: string;
        weekIndex: number;
        remainingCapacityPct: number;
        quotedRateCents: number;
      }[];
      contractor: {
        weeks: {
          service: string;
          weekIndex: number;
          remainingCapacityPct: number;
          quotedRateCents: number;
        }[];
      };
    };
    const top = shared.contractorCapacity.find(
      (row) =>
        row.service === 'plant' && row.weekIndex === shared.contractorWeekIndex,
    );
    const week = shared.contractor.weeks[0];
    expect(top?.remainingCapacityPct).toBe(week?.remainingCapacityPct);
    expect(top?.quotedRateCents).toBe(week?.quotedRateCents);

    const market = requireTool('get_contractor_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      quotes: {
        service: string;
        weeks: { weekIndex: number; remainingCapacityPct: number }[];
      }[];
    };
    const plantQuote = market.quotes
      .find((quote) => quote.service === 'plant')
      ?.weeks.find(
        (candidate) => candidate.weekIndex === shared.contractorWeekIndex,
      );
    expect(top?.remainingCapacityPct).toBe(plantQuote?.remainingCapacityPct);

    const { competitors: _arena, ...empty } = state;
    const emptyTop = (
      requireTool('get_shared_market').invoke(
        empty,
        { service: 'plant' },
        { catalog, seed: SEED },
      ).data as {
        contractorCapacity: { service: string; remainingCapacityPct: number }[];
      }
    ).contractorCapacity.find((row) => row.service === 'plant');
    expect(top?.remainingCapacityPct ?? 0).toBeLessThan(
      emptyTop?.remainingCapacityPct ?? 0,
    );
  });
});

describe('NO-11 relative NAV uses the arena occupancy adjustment', () => {
  test('the farm row agrees with navFor and get_nav_breakdown', () => {
    const state = withLot();
    const data = requireTool('get_competitors').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      relativeNavRows: { id: string; navCents: number; isFarm: boolean }[];
    };
    const farm = data.relativeNavRows.find((row) => row.isFarm);
    const nav = navFor(state, 'holding').cents;
    const breakdown = requireTool('get_nav_breakdown').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as { totalCents: number };
    expect(farm?.navCents).toBe(nav);
    expect(breakdown.totalCents).toBe(nav);

    const { competitors: _arena, ...empty } = state;
    const emptyRows = (
      requireTool('get_competitors').invoke(empty, {}, { catalog, seed: SEED })
        .data as { relativeNavRows: { navCents: number; isFarm: boolean }[] }
    ).relativeNavRows;
    const emptyFarm = emptyRows.find((row) => row.isFarm);
    expect(emptyFarm?.navCents).toBe(computeNav(empty, undefined, empty).total);
  });
});

describe('NO-12 per-owner bookings reconcile to the capped pool', () => {
  test('every slot allocates its capped booked units across owners', () => {
    const arena = createCompetitorArenaState(catalog.competitors!, SEED);
    for (const slot of arena.elevatorSlots ?? []) {
      const ownerSum = (slot.owners ?? []).reduce(
        (total, owner) => total + owner.bookedUnits,
        0,
      );
      expect(ownerSum).toBe(slot.bookedUnits);
      if (slot.bookedUnits > 0) {
        expect(slot.bookedUnits).toBeLessThan(slot.capacityUnits);
      }
    }
    const summary = competitorArenaSummary(arena);
    expect(
      summary.bookedUnitsByOwner.reduce(
        (total, owner) => total + owner.bookedUnits,
        0,
      ),
    ).toBe(arena.elevatorSlots?.[0]?.bookedUnits);
    expect(
      Math.abs(
        summary.bookedUnitsByOwner.reduce(
          (total, owner) => total + owner.sharePct,
          0,
        ) - 100,
      ),
    ).toBeLessThan(0.02);

    const oneCatalog = {
      ...catalog.competitors!,
      competitors: catalog.competitors!.competitors.slice(0, 1),
    };
    const one = createCompetitorArenaState(oneCatalog, SEED);
    const oneSlot = one.elevatorSlots?.[0];
    expect(
      (oneSlot?.owners ?? []).reduce(
        (total, owner) => total + owner.bookedUnits,
        0,
      ),
    ).toBe(oneSlot?.bookedUnits);
    const none = createCompetitorArenaState(
      { ...catalog.competitors!, competitors: [] },
      SEED,
    );
    expect(none.elevatorSlots?.[0]?.bookedUnits).toBe(0);
    expect(competitorArenaSummary(none).bookedUnitsByOwner).toEqual([]);
    expect(allocateBookedUnits([1, 1, 1], 10)).toEqual([4, 3, 3]);
    expect(allocateBookedUnits([], 10)).toEqual([]);
  });
});

describe('NO-13 non-elevator deliveries never mirror into the shared elevator', () => {
  test('processor and florist bookings stay out of farmBookedUnits', () => {
    const state = withLot();
    const ctx = { catalog, seed: SEED };
    const booked = requireTool('schedule_delivery').invoke(
      state,
      { dest: 'spot_elevator', deliveryDay: 3, bushels: 100 },
      ctx,
    );
    expect(booked.code).toBe('OK');
    const coop = requireTool('schedule_delivery').invoke(
      booked.state,
      { dest: 'coop_contract', deliveryDay: 3, bushels: 100 },
      ctx,
    );
    expect(coop.code).toBe('OK');
    const slot = (candidate: FarmState) =>
      candidate.competitors?.elevatorSlots?.find(
        (row) => row.id === 'SLOT-0-003',
      );
    expect(slot(coop.state)?.farmBookedUnits).toBe(100);

    const heavyHaul = scheduleHaulBooking(
      state,
      { deliveryDay: 3 },
      'L-ORCHARD',
      100,
      'processor',
      ctx,
      true,
    );
    expect(heavyHaul.code).toBe('DELIVERY_SCHEDULED');
    expect(slot(heavyHaul.state)?.farmBookedUnits ?? 0).toBe(0);
    const elevatorHaul = scheduleHaulBooking(
      state,
      { deliveryDay: 3 },
      'L-ORCHARD',
      100,
      'spot_elevator',
      ctx,
      true,
    );
    expect(elevatorHaul.code).toBe('DELIVERY_SCHEDULED');
    expect(slot(elevatorHaul.state)?.farmBookedUnits).toBe(100);

    const mixed: FarmState = {
      ...coop.state,
      scheduled: [
        ...coop.state.scheduled,
        {
          id: 'DELIVERY-MANUAL-PROC',
          dueDay: 3,
          dueYearIndex: 0,
          kind: 'delivery',
          amountCents: null,
          productId: 'processor',
          quantity: 250,
          unit: 'bu',
        },
        {
          id: 'DELIVERY-MANUAL-FLOR',
          dueDay: 3,
          dueYearIndex: 0,
          kind: 'delivery',
          amountCents: null,
          productId: 'florist_direct',
          quantity: 50,
          unit: 'bunch',
        },
      ],
    };
    const ticked = advanceCompetitorArenaState(
      mixed,
      catalog.competitors!,
      clockAtTick((2 - 1) * 4),
    );
    expect(slot(ticked)?.farmBookedUnits).toBe(100);
  });
});

describe('NO-14 catalog identity is coherent', () => {
  test('starting parcels are distinct, owned acres fit, and over-claim fails loading', () => {
    const state = withLot();
    const rows = (
      requireTool('get_competitors').invoke(state, {}, { catalog, seed: SEED })
        .data as {
        competitors: {
          id: string;
          acres: number;
          operatedAcres: number;
          ownedAcres?: number;
          startingParcelIds?: string[];
        }[];
      }
    ).competitors;
    const parcelIds = rows.flatMap((row) => row.startingParcelIds ?? []);
    expect(new Set(parcelIds).size).toBe(parcelIds.length);
    const orchard = rows.find((row) => row.id === 'npc-orchard');
    expect(orchard?.operatedAcres).toBe(orchard?.acres);
    expect(orchard?.ownedAcres ?? 0).toBeLessThanOrEqual(orchard?.acres ?? 0);
    for (const row of rows) {
      expect(row.ownedAcres ?? 0).toBeLessThanOrEqual(row.acres);
    }

    const overClaimed = {
      ...catalog,
      competitors: {
        ...catalog.competitors!,
        competitors: catalog.competitors!.competitors.map((definition) =>
          definition.id === 'npc-willow'
            ? { ...definition, starting_parcel_ids: ['dads_place_240'] }
            : definition,
        ),
      },
    };
    expect(() => buildCatalogBundle(overClaimed)).toThrow(
      /starting_parcel_ids acreage 240 exceeds declared acres 60/,
    );
  });
});

describe('NO-15 published band and provenance are exposed', () => {
  test('get_competitors publishes the annual band and per-row provenance', () => {
    const state = withLot();
    const data = requireTool('get_competitors').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      navReturnBandBps: { min: number; max: number } | null;
      competitors: {
        id: string;
        provenance?: { source: string; confidence: string };
      }[];
    };
    expect(data.navReturnBandBps).toEqual(NPC_ANNUAL_NAV_RETURN_BAND_BPS);
    const orchard = data.competitors.find((row) => row.id === 'npc-orchard');
    expect(orchard?.provenance).toEqual({
      source: 'estimate',
      confidence: 'low',
    });
    const { competitors: _arena, ...empty } = state;
    const emptyData = requireTool('get_competitors').invoke(
      empty,
      {},
      { catalog, seed: SEED },
    ).data as { navReturnBandBps: unknown };
    expect(emptyData.navReturnBandBps).toBeNull();
  });
});

describe('NO-16 opening economics carries seeded debt', () => {
  test('debt is deterministic, non-negative and exposed on the row', () => {
    const definition = catalog.competitors!.competitors.find(
      (candidate) => candidate.id === 'npc-orchard',
    )!;
    const opening = competitorOpeningEconomics(definition, SEED);
    expect(opening.debtCents).toBeGreaterThanOrEqual(0);
    expect(competitorOpeningEconomics(definition, SEED).debtCents).toBe(
      opening.debtCents,
    );
    const state = withLot();
    const row = (
      requireTool('get_competitors').invoke(state, {}, { catalog, seed: SEED })
        .data as { competitors: { id: string; debtCents?: number }[] }
    ).competitors.find((candidate) => candidate.id === 'npc-orchard');
    expect(row?.debtCents).toBe(opening.debtCents);
  });
});

describe('NO-17 scoring keeps one occupancy adjustment per NAV basis', () => {
  test('holding and forced terminal bases match their own raw adjustment', () => {
    const state = withLot();
    const score = scoreFarmRun(state, state);
    const rawHolding = computeNav(state, undefined, state);
    const rawForced = forcedLiquidationBreakdown(state, undefined, state);
    expect(score.terminalBases.holding.total).toBe(
      rawHolding.total + npcCapacityNavAdjustmentCents(state, rawHolding.total),
    );
    expect(score.terminalBases.forced.total).toBe(
      rawForced.total + npcCapacityNavAdjustmentCents(state, rawForced.total),
    );
    expect(score.terminalBases.holding.total).not.toBe(
      rawHolding.total + npcCapacityNavAdjustmentCents(state, rawForced.total),
    );
    const { competitors: _arena, ...empty } = state;
    expect(scoreFarmRun(empty, empty).terminalBases.holding.total).toBe(
      computeNav(empty, undefined, empty).total,
    );
    expect(
      validateToolArgs(requireTool('schedule_delivery'), {
        dest: 'spot_elevator',
        deliveryDay: 3,
        bushels: 100,
      }),
    ).toBeDefined();
  });
});
