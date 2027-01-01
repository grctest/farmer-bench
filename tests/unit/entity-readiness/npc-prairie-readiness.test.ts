/**
 * FP-01..FP-05 regressions for the npc-prairie competitor entity: published
 * return bands are exposed, the shared market pressure is settlement-effective,
 * per-owner elevator shares reconcile to the capped pool, the live NAV label
 * explains the opening-occupancy difference, and opening debt is published.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_REGISTER } from '../../../src/farmbench/catalog/provisional.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  competitorArenaSummary,
  competitorOpeningEconomics,
  createCompetitorArenaState,
  NPC_ANNUAL_NAV_RETURN_BAND_BPS,
  NPC_MARKET_RETURN_BAND_BPS,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  npcCapacityNavAdjustmentCents,
  scoreFarmRun,
} from '../../../src/farmbench/engine/scoring.ts';
import { navFor } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'npc-prairie-audit-2026-12-28';
const competitors = catalog.competitors;
if (competitors === undefined) {
  throw new TypeError('test catalog is missing competitors');
}
const prairie = competitors.competitors.find(
  (definition) => definition.id === 'npc-prairie',
);
if (prairie === undefined) {
  throw new TypeError('catalog is missing npc-prairie');
}

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function withArena(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    competitors: createCompetitorArenaState(competitors, SEED),
  };
}

function getCompetitorsData(state: FarmState): Record<string, unknown> {
  return requireTool('get_competitors').invoke(
    state,
    {},
    {
      catalog,
      seed: SEED,
    },
  ).data as Record<string, unknown>;
}

describe('FP-01 published bands are disclosed beside the competitor rows', () => {
  test('get_competitors publishes the annual and daily bands, null without an arena', () => {
    const data = getCompetitorsData(withArena());
    expect(data.navReturnBandBps).toEqual(NPC_ANNUAL_NAV_RETURN_BAND_BPS);
    expect(data.navReturnBandBps).toEqual({ min: -5_000, max: 35_000 });
    expect(data.marketReturnBandBps).toBe(50);
    expect(data.marketReturnBandBps).toBe(NPC_MARKET_RETURN_BAND_BPS);

    const { competitors: _arena, ...empty } = withArena();
    const emptyData = getCompetitorsData(empty);
    expect(emptyData.navReturnBandBps).toBeNull();
    expect(emptyData.marketReturnBandBps).toBeNull();

    const provision = PROVISIONAL_REGISTER.find(
      (estimate) =>
        estimate.constantId === 'competitor-npc-annual-nav-return-bps',
    );
    expect(provision?.value).toBe('-5000 to 35000 bps/year');
  });
});

describe('FP-02 NPC supply pressure settles in the market pass', () => {
  test('the realised close moves while the clearing readout stays a projection', () => {
    const system = createMarketSystem(catalog.grainHandling);
    const clock = clockAtTick(2);
    const base = buildStartingState(catalog);
    const seeded: FarmState = {
      ...base,
      competitors: createCompetitorArenaState(competitors, SEED),
    };
    const pressured = system.run(seeded, { completedClock: clock, seed: SEED });
    const empty = system.run(base, { completedClock: clock, seed: SEED });
    expect(pressured.market?.pricesCents.corn ?? 0).toBeLessThan(
      empty.market?.pricesCents.corn ?? 0,
    );

    const clearing = getCompetitorsData(seeded).sharedMarketClearing as {
      projection: boolean;
      npcMarketPressureBps: number;
    };
    expect(clearing.projection).toBe(true);
    expect(clearing.npcMarketPressureBps).toBeLessThan(0);

    const { competitors: _arena, ...noArena } = seeded;
    const emptyClearing = getCompetitorsData(noArena).sharedMarketClearing as {
      projection: boolean;
      npcMarketPressureBps: number;
    };
    expect(emptyClearing.npcMarketPressureBps).toBe(0);
  });
});

describe('FP-03 per-owner elevator shares reconcile to the capped pool', () => {
  test('owner units sum to the capped slot and publish both shares', () => {
    const arena = createCompetitorArenaState(competitors, SEED);
    const summary = competitorArenaSummary(arena);
    const firstSlot = arena.elevatorSlots?.[0];
    const owners = summary.bookedUnitsByOwner;
    const unitSum = owners.reduce(
      (total, owner) => total + owner.bookedUnits,
      0,
    );
    expect(unitSum).toBe(firstSlot?.bookedUnits ?? 0);
    const shareSum = owners.reduce((total, owner) => total + owner.sharePct, 0);
    expect(Math.abs(shareSum - 100)).toBeLessThan(0.02);
    expect(summary.elevatorBookedUnitsPerDay).toBe(firstSlot?.bookedUnits ?? 0);
    expect(summary.elevatorBookedUnitsWindow).toBe(
      (arena.elevatorSlots ?? []).reduce(
        (total, slot) => total + slot.bookedUnits,
        0,
      ),
    );
    expect(summary.elevatorBookedUnits).toBe(summary.elevatorBookedUnitsWindow);

    const prairieRow = owners.find((owner) => owner.ownerId === 'npc-prairie');
    expect(prairieRow?.slotSharePct).toBe(prairieRow?.sharePct);
    // The four-row catalog declares 1750 + 1000 + 2750 + 500 = 6000 units, so
    // npc-prairie's uncapped declared share is 2750 / 6000.
    expect(prairieRow?.declaredSharePct).toBe(45.83);
    expect(prairieRow?.bookedUnits ?? 0).toBeGreaterThan(0);
    expect(prairieRow?.bookedUnits ?? 0).toBeLessThanOrEqual(2_750);

    const prairieOnly = createCompetitorArenaState(
      { ...competitors, competitors: [prairie] },
      SEED,
    );
    const single = competitorArenaSummary(prairieOnly);
    expect(single.bookedUnitsByOwner).toHaveLength(1);
    expect(single.bookedUnitsByOwner[0]?.slotSharePct).toBe(100);
    expect(single.elevatorBookedUnitsPerDay).toBe(
      prairieOnly.elevatorSlots?.[0]?.bookedUnits ?? 0,
    );
    expect(competitorArenaSummary(undefined).bookedUnitsByOwner).toEqual([]);
  });
});

describe('FP-04 live NAV labels the occupancy-adjusted mark', () => {
  test('navFor labels the adjustment and scoreFarmRun keeps the opening mark unadjusted', () => {
    const state = withArena();
    const raw = computeNav(state, undefined, state);
    const adjustment = npcCapacityNavAdjustmentCents(state, raw.total);
    expect(adjustment).toBeLessThan(0);
    const live = navFor(state, 'holding');
    const score = scoreFarmRun(state, state);
    expect(live.occupancyAdjusted).toBe(true);
    expect(live.cents).toBe(raw.total + adjustment);
    expect(score.opening.total).toBe(raw.total);
    expect(score.terminalBases.holding.total).toBe(live.cents);

    const { competitors: _arena, ...empty } = state;
    const emptyLive = navFor(empty, 'holding');
    expect(emptyLive.occupancyAdjusted).toBe(false);
    expect(emptyLive.cents).toBe(scoreFarmRun(empty, empty).opening.total);
  });
});

describe('FP-05 opening economics carries seeded debt', () => {
  test('aggressive npc-prairie opens with leveraged debt exposed on its row', () => {
    const opening = competitorOpeningEconomics(prairie, SEED);
    expect(opening.debtCents).toBe(Math.round(opening.navCents * 0.4));
    expect(competitorOpeningEconomics(prairie, SEED).debtCents).toBe(
      opening.debtCents,
    );
    const data = getCompetitorsData(withArena());
    const rows = data.competitors as { id: string; debtCents?: number }[];
    expect(rows.find((row) => row.id === 'npc-prairie')?.debtCents).toBe(
      opening.debtCents,
    );
  });
});

describe('npc-prairie catalog identity stays coherent', () => {
  test('one catalog row drives the arena with its published capacity', () => {
    expect(prairie.acres).toBe(1_120);
    expect(prairie.contractor_capacity_pct).toBe(55);
    expect(prairie.provenance).toEqual({
      source: 'estimate',
      confidence: 'low',
    });
    const arena = createCompetitorArenaState(competitors, SEED);
    const row = arena.competitors?.find(
      (candidate) => candidate.id === 'npc-prairie',
    );
    expect(row?.acres).toBe(1_120);
    expect(row?.contractorCapacityPct).toBe(55);
    expect(validateToolArgs(requireTool('get_competitors'), {})).toBeDefined();
  });
});
