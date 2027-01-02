/**
 * NO-07 regressions for the farm-reserved, destination-keyed shared elevator
 * queue: the NPC aggregate is derived from the owner rows, the farm booking is
 * mirrored into the shared slot, and only the shared-elevator receiving band
 * inherits the arena queue.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createCompetitorArenaState,
  npcContractorSharePct,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { competitorQueueBuForDay } from '../../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#competitors elevator queue]]
const catalog = await loadCatalogBundle();
const SEED = 'competitors-elevator-queue';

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
        id: 'L-NO07',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        grade: 'US No. 1',
      },
    ],
  };
}

describe('NO-07 shared elevator queue', () => {
  test('the NPC aggregate is derived from the owner rows, not saturation', () => {
    const competitors = catalog.competitors!.competitors;
    expect(competitors.length).toBeGreaterThan(1);
    const oneSlot = createCompetitorArenaState(
      { ...catalog.competitors!, competitors: competitors.slice(0, 1) },
      SEED,
    ).elevatorSlots?.[0];
    const twoSlot = createCompetitorArenaState(
      { ...catalog.competitors!, competitors: competitors.slice(0, 2) },
      SEED,
    ).elevatorSlots?.[0];
    expect(twoSlot?.bookedUnits ?? 0).toBeGreaterThan(
      oneSlot?.bookedUnits ?? 0,
    );
    // The farm's equal share is reserved, so pooled NPC demand is a ceiling
    // below capacity rather than the whole slot.
    expect(twoSlot?.bookedUnits ?? 0).toBeLessThan(twoSlot?.capacityUnits ?? 0);
  });

  test('the queue is keyed to the shared elevator receiving band', () => {
    const state = withLot();
    const day = state.clock.day;
    expect(
      competitorQueueBuForDay(state, day, 'spot_elevator'),
    ).toBeGreaterThan(0);
    expect(competitorQueueBuForDay(state, day, 'elevator')).toBeGreaterThan(0);
    expect(competitorQueueBuForDay(state, day, 'processor')).toBe(0);
    expect(competitorQueueBuForDay(state, day, 'coop_contract')).toBe(0);
  });

  test('100 bu scheduled to spot_elevator mirrors the farm reservation', () => {
    const state = withLot();
    const deliveryDay = 3;
    const booked = requireTool('schedule_delivery').invoke(
      state,
      { dest: 'spot_elevator', deliveryDay, bushels: 100 },
      { catalog, seed: SEED },
    );
    expect(booked.code).toBe('OK');
    const slot = booked.state.competitors?.elevatorSlots?.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    expect(slot?.farmBookedUnits).toBe(100);
    expect(slot?.capacityUnits).toBe(5_000);
    expect(slot?.bookedUnits).toBe(
      competitorQueueBuForDay(state, deliveryDay, 'spot_elevator'),
    );
    expect(slot?.bookedUnits ?? 0).toBeLessThanOrEqual(4_000);
    expect(
      (slot?.capacityUnits ?? 0) -
        (slot?.bookedUnits ?? 0) -
        (slot?.farmBookedUnits ?? 0),
    ).toBe(4_900 - (slot?.bookedUnits ?? 0));
  });

  test('the arena share is one number for every contractor surface', () => {
    const arena = createCompetitorArenaState(catalog.competitors!, SEED);
    const share = npcContractorSharePct(arena, 100);
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(100);
    expect(
      validateToolArgs(requireTool('schedule_delivery'), {
        dest: 'spot_elevator',
        deliveryDay: 3,
        bushels: 100,
      }),
    ).toBeDefined();
  });

  test('NP-04: NPC occupancy is a calendar fact for days outside the rolling window', () => {
    const state = withLot();
    const currentQueue = competitorQueueBuForDay(
      state,
      state.clock.day,
      'spot_elevator',
    );
    const futureDay = state.clock.day + 10;
    const futureQueue = competitorQueueBuForDay(
      state,
      futureDay,
      'spot_elevator',
    );
    expect(currentQueue).toBeGreaterThan(0);
    expect(futureQueue).toBeGreaterThan(0);
    expect(futureQueue).toBeLessThanOrEqual(4_000);
    const refused = requireTool('schedule_delivery').invoke(
      state,
      { dest: 'spot_elevator', deliveryDay: futureDay, bushels: 5_000 },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('SLOT_FULL');
    expect((refused.data as { npcBookedBu?: number }).npcBookedBu).toBe(
      futureQueue,
    );
    const { competitors: _arena, ...empty } = state;
    expect(competitorQueueBuForDay(empty, futureDay, 'spot_elevator')).toBe(0);
    const accepted = requireTool('schedule_delivery').invoke(
      empty,
      { dest: 'spot_elevator', deliveryDay: futureDay, bushels: 1_000 },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
  });

  test('NW-04: the apiary name is not split across a crop-only competitor row', () => {
    const state = withLot();
    const result = requireTool('get_competitors').invoke(
      state,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    const rows = (
      result.data as {
        competitors: {
          readonly id: string;
          readonly name: string;
          readonly cropIds: readonly string[];
        }[];
      }
    ).competitors;
    const willow = rows.find((row) => row.id === 'npc-willow');
    expect(willow?.name).not.toContain('Apiary');
    expect(willow?.cropIds).toEqual(['alfalfa', 'canola']);
    expect(
      state.neighbours?.find((item) => item.id === 'neighbour-apiary')?.name,
    ).toBe('Willow Creek Apiary');
    expect(rows.map((row) => row.name)).toEqual(
      expect.arrayContaining([
        'Hansen Family Farm (rival)',
        'Orchard Ridge',
        'Prairie Grain Partners',
      ]),
    );
  });

  test('starting parcels resolve into the competitor readout', () => {
    const state = withLot();
    type Row = {
      id: string;
      startingParcelIds?: string[];
      startingParcelAcres?: number;
    };
    const rowsFor = (candidateCatalog: typeof catalog): Row[] =>
      (
        requireTool('get_competitors').invoke(
          state,
          {},
          {
            catalog: candidateCatalog,
            seed: SEED,
          },
        ).data as { competitors: Row[] }
      ).competitors;
    const hansen = rowsFor(catalog).find((row) => row.id === 'npc-hansen');
    expect(hansen?.startingParcelIds).toEqual(['dads_place_240']);
    expect(hansen?.startingParcelAcres).toBe(240);
    const swapped = {
      ...catalog,
      competitors: {
        ...catalog.competitors!,
        competitors: catalog.competitors!.competitors.map(
          (definition, index) =>
            index === 0
              ? { ...definition, starting_parcel_ids: ['hill_quarter_160'] }
              : definition,
        ),
      },
    };
    const swappedHansen = rowsFor(swapped).find(
      (row) => row.id === 'npc-hansen',
    );
    expect(swappedHansen?.startingParcelIds).toEqual(['hill_quarter_160']);
    expect(swappedHansen?.startingParcelAcres).toBe(160);
  });
});

describe('NO-08 one contractor capacity authority', () => {
  test('get_contractor_market and get_competitors publish the same remaining capacity', () => {
    const state = withLot();
    const market = requireTool('get_contractor_market').invoke(
      state,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    const competitors = requireTool('get_competitors').invoke(
      state,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    const marketRows = (
      market.data as {
        quotes: {
          service: string;
          weeks: { weekIndex: number; remainingCapacityPct: number }[];
        }[];
      }
    ).quotes;
    const competitorRows = (
      competitors.data as {
        contractorCapacity: {
          service: string;
          weekIndex: number;
          remainingCapacityPct: number;
        }[];
      }
    ).contractorCapacity;
    expect(competitorRows.length).toBeGreaterThan(0);
    for (const row of competitorRows) {
      const marketRow = marketRows.find(
        (candidate) => candidate.service === row.service,
      );
      const week = marketRow?.weeks.find(
        (candidate) => candidate.weekIndex === row.weekIndex,
      );
      expect(week?.remainingCapacityPct).toBe(row.remainingCapacityPct);
    }
  });

  test('the arena share lowers capacity below the empty-arena quote', () => {
    const state = withLot();
    const { competitors: _arena, ...rest } = state;
    const empty: FarmState = rest;
    const quote = (candidate: FarmState): number => {
      const result = requireTool('get_contractor_market').invoke(
        candidate,
        {},
        { catalog, seed: SEED },
      );
      const rows = (
        result.data as {
          quotes: {
            service: string;
            weeks: { remainingCapacityPct: number }[];
          }[];
        }
      ).quotes;
      return (
        rows.find((row) => row.service === 'combine_harvest')?.weeks[0]
          ?.remainingCapacityPct ?? 0
      );
    };
    expect(quote(state)).toBeLessThan(quote(empty));
  });
});
