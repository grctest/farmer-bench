/**
 * F-01..F-08 regressions for the npc-willow competitor entity: every contractor
 * read surface applies one arena-adjusted capacity, the annual/daily return
 * bands are published, npc-willow's own elevator share is not absorbed by the
 * pooled cap, the row stays crop-only, opening NAV is labelled, the shared
 * clearing projection is published, its parcel fits its operated acres, and
 * the board-source guard refuses mixed official/neighbour rows.
 */
import { describe, expect, test } from 'bun:test';
import {
  buildCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import {
  competitorArenaSummary,
  createCompetitorArenaState,
  NPC_ANNUAL_NAV_RETURN_BAND_BPS,
  NPC_MARKET_RETURN_BAND_BPS,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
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
import {
  assertSingleBoardSource,
  tagBoardRows,
} from '../../../src/farmbench/season/reports.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'npc-willow-audit-2026';
const competitors = catalog.competitors;
if (competitors === undefined) {
  throw new TypeError('test catalog is missing competitors');
}
const willow = competitors.competitors.find(
  (definition) => definition.id === 'npc-willow',
);
if (willow === undefined) {
  throw new TypeError('catalog is missing npc-willow');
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

function withoutArena(state: FarmState): FarmState {
  const { competitors: _arena, ...empty } = state;
  return empty;
}

describe('npc-willow entity-readiness findings', () => {
  test('F-01: every contractor read surface quotes one arena-adjusted capacity', () => {
    const state = withArena();
    expect(
      validateToolArgs(requireTool('get_shared_market'), {}),
    ).toBeDefined();
    const shared = requireTool('get_shared_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      contractorCapacity: {
        service: string;
        weekIndex: number;
        remainingCapacityPct: number;
      }[];
      contractor: {
        weeks: { weekIndex: number; remainingCapacityPct: number }[];
      };
    };
    const competitorRows = (
      requireTool('get_competitors').invoke(state, {}, { catalog, seed: SEED })
        .data as {
        contractorCapacity: {
          service: string;
          weekIndex: number;
          remainingCapacityPct: number;
        }[];
      }
    ).contractorCapacity;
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
    const plantTop = shared.contractorCapacity.find(
      (row) => row.service === 'plant',
    );
    const plantWeek = shared.contractor.weeks.find(
      (week) => week.weekIndex === shared.contractorCapacity[0]?.weekIndex,
    );
    expect(plantTop?.weekIndex).toBe(plantWeek?.weekIndex);
    expect(plantTop?.remainingCapacityPct).toBe(
      plantWeek?.remainingCapacityPct,
    );
    const competitorTop = competitorRows.find((row) => row.service === 'plant');
    expect(plantTop?.remainingCapacityPct).toBe(
      competitorTop?.remainingCapacityPct,
    );
    const marketWeek = market.quotes
      .find((quote) => quote.service === 'plant')
      ?.weeks.find((week) => week.weekIndex === plantTop?.weekIndex);
    expect(plantTop?.remainingCapacityPct).toBe(
      marketWeek?.remainingCapacityPct,
    );

    const observation = buildObservation(state, { seed: SEED });
    const observationPlant = (
      observation.contractor as {
        quotes: {
          plant: {
            weeks: { weekIndex: number; remainingCapacityPct: number }[];
          };
        };
      }
    ).quotes.plant.weeks.find((week) => week.weekIndex === plantTop?.weekIndex);
    expect(observationPlant?.remainingCapacityPct).toBe(
      plantTop?.remainingCapacityPct,
    );

    const emptyShared = requireTool('get_shared_market').invoke(
      withoutArena(state),
      {},
      { catalog, seed: SEED },
    ).data as {
      contractorCapacity: { service: string; remainingCapacityPct: number }[];
    };
    const emptyPlant = emptyShared.contractorCapacity.find(
      (row) => row.service === 'plant',
    );
    expect(plantTop?.remainingCapacityPct ?? 0).toBeLessThan(
      emptyPlant?.remainingCapacityPct ?? 0,
    );
  });

  test('F-02: get_competitors publishes both return bands and hides them without an arena', () => {
    const state = withArena();
    const data = requireTool('get_competitors').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      navReturnBandBps: typeof NPC_ANNUAL_NAV_RETURN_BAND_BPS | null;
      marketReturnBandBps: number | null;
    };
    expect(data.navReturnBandBps).toEqual(NPC_ANNUAL_NAV_RETURN_BAND_BPS);
    expect(data.navReturnBandBps).toEqual({ min: -5_000, max: 35_000 });
    expect(data.marketReturnBandBps).toBe(NPC_MARKET_RETURN_BAND_BPS);

    const emptyData = requireTool('get_competitors').invoke(
      withoutArena(state),
      {},
      { catalog, seed: SEED },
    ).data as {
      navReturnBandBps: unknown;
      marketReturnBandBps: unknown;
    };
    expect(emptyData.navReturnBandBps).toBeNull();
    expect(emptyData.marketReturnBandBps).toBeNull();
  });

  test('F-03: npc-willow has a positive, reconciling marginal elevator share', () => {
    const arena = createCompetitorArenaState(competitors, SEED);
    const summary = competitorArenaSummary(arena);
    const willowOwner = summary.bookedUnitsByOwner.find(
      (owner) => owner.ownerId === 'npc-willow',
    );
    expect(willowOwner?.bookedUnits ?? 0).toBeGreaterThan(0);
    expect(
      summary.bookedUnitsByOwner.reduce(
        (total, owner) => total + owner.bookedUnits,
        0,
      ),
    ).toBe(arena.elevatorSlots?.[0]?.bookedUnits);

    const withoutWillow = createCompetitorArenaState(
      {
        ...competitors,
        competitors: competitors.competitors.filter(
          (definition) => definition.id !== 'npc-willow',
        ),
      },
      SEED,
    );
    expect(arena.elevatorSlots?.[0]?.bookedUnits ?? 0).toBeGreaterThan(
      withoutWillow.elevatorSlots?.[0]?.bookedUnits ?? 0,
    );
    // A zero-share row cannot take any pooled units.
    const zeroShare = createCompetitorArenaState(
      {
        ...competitors,
        competitors: [
          ...competitors.competitors,
          { ...willow, id: 'npc-zero', contractor_capacity_pct: 0 },
        ],
      },
      SEED,
    );
    const zeroSummary = competitorArenaSummary(zeroShare);
    expect(
      zeroSummary.bookedUnitsByOwner.find(
        (owner) => owner.ownerId === 'npc-zero',
      )?.bookedUnits ?? 0,
    ).toBe(0);
    expect(zeroShare.elevatorSlots?.[0]?.bookedUnits ?? 0).toBeLessThanOrEqual(
      5_000 - Math.floor(5_000 / (competitors.competitors.length + 2)),
    );
  });

  test('F-04: npc-willow is a crop-only row and apiary stays a separate neighbour', () => {
    expect(willow.crop_ids).toEqual(['alfalfa', 'canola']);
    expect(willow.name).not.toContain('Apiary');
    const row = createCompetitorArenaState(competitors, SEED).competitors?.find(
      (candidate) => candidate.id === 'npc-willow',
    );
    expect(row?.cropIds).toEqual(['alfalfa', 'canola']);
    const apiary = buildStartingState(catalog).neighbours?.find(
      (neighbour) => neighbour.id === 'neighbour-apiary',
    );
    expect(apiary?.name).toContain('Apiary');
    expect(
      (row as unknown as Record<string, unknown> | undefined)?.apiaryHives,
    ).toBeUndefined();
  });

  test('F-05: opening NAV marks the occupancy adjustment while the score stays unadjusted', () => {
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

    const breakdown = requireTool('get_nav_breakdown').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      totalCents: number;
      components: { npcCapacityAdjustmentCents: number };
    };
    expect(breakdown.totalCents).toBe(live.cents);
    expect(breakdown.components.npcCapacityAdjustmentCents).toBe(adjustment);

    const empty = withoutArena(state);
    expect(navFor(empty, 'holding').occupancyAdjusted).toBe(false);
    expect(scoreFarmRun(empty, empty).opening.total).toBe(
      navFor(empty, 'holding').cents,
    );
  });

  test('F-06: get_shared_market publishes the same clearing projection as get_competitors', () => {
    const state = withArena();
    const shared = requireTool('get_shared_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      sharedMarketClearing: {
        priceCents: number;
        totalNpcSupplyBu: number;
        farmSharePct: number;
        projection: boolean;
      };
    };
    const competitorsData = requireTool('get_competitors').invoke(
      state,
      {},
      { catalog, seed: SEED },
    ).data as {
      sharedMarketClearing: {
        priceCents: number;
        totalNpcSupplyBu: number;
        farmSharePct: number;
        projection: boolean;
      };
    };
    expect(shared.sharedMarketClearing.projection).toBe(true);
    expect(shared.sharedMarketClearing.priceCents).toBe(
      competitorsData.sharedMarketClearing.priceCents,
    );
    expect(shared.sharedMarketClearing.totalNpcSupplyBu).toBe(
      competitorsData.sharedMarketClearing.totalNpcSupplyBu,
    );
    expect(shared.sharedMarketClearing.farmSharePct).toBe(
      competitorsData.sharedMarketClearing.farmSharePct,
    );
  });

  test('F-07: npc-willow resolves a parcel that fits its operated acres', () => {
    const state = withArena();
    const rows = (
      requireTool('get_competitors').invoke(state, {}, { catalog, seed: SEED })
        .data as {
        competitors: {
          id: string;
          acres: number;
          operatedAcres?: number;
          ownedAcres?: number;
          startingParcelIds?: string[];
          startingParcelAcres?: number;
        }[];
      }
    ).competitors;
    const willowRow = rows.find((row) => row.id === 'npc-willow');
    expect(willowRow?.operatedAcres).toBe(60);
    expect(willowRow?.ownedAcres ?? 0).toBeLessThanOrEqual(
      willowRow?.acres ?? 0,
    );
    expect(willowRow?.startingParcelIds?.length ?? 0).toBeGreaterThan(0);
    const parcelIds = rows.flatMap((row) => row.startingParcelIds ?? []);
    expect(new Set(parcelIds).size).toBe(parcelIds.length);
    // A parcel larger than the declared operated acres is rejected at load.
    expect(() =>
      buildCatalogBundle({
        ...catalog,
        competitors: {
          ...competitors,
          competitors: competitors.competitors.map((definition) =>
            definition.id === 'npc-willow'
              ? { ...definition, starting_parcel_ids: ['hill_quarter_160'] }
              : definition,
          ),
        },
      }),
    ).toThrow(/starting_parcel_ids acreage 160 exceeds declared acres 60/);
  });

  test('F-08: the board-source guard refuses a mixed official/neighbour view', () => {
    const board = (navs: readonly number[]) => ({
      schemaVersion: 1,
      seasonId: 'season-willow',
      basis: 'forced',
      entries: navs.map((nav, index) => ({
        rank: index + 1,
        provider: 'mock',
        modelKey: `model-${index}`,
        runCount: 5,
        medianTerminalNavCents: nav,
      })),
    });
    const official = tagBoardRows(board([900, 700]) as never, 'official');
    const neighbour = tagBoardRows(board([800, 600]) as never, 'neighbour');
    expect(neighbour.rows.every((row) => row.board === 'neighbour')).toBe(true);
    expect(() =>
      assertSingleBoardSource([...official.rows, ...neighbour.rows]),
    ).toThrow(/MIXED_BOARD_SOURCES/);
  });
});
