/** Regression tests for the npc-hansen entity-readiness findings (NH-H1, NH-M1, NH-L1, NH-L2). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createCompetitorArenaState,
  npcCapacityNavAdjustmentForArena,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  npcCapacityNavAdjustmentCents,
  scoreFarmRun,
  terminalNavAssessment,
} from '../../../src/farmbench/engine/scoring.ts';
import { navSnapshot } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'npc-hansen-readiness';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function withArena(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    competitors: createCompetitorArenaState(catalog.competitors!, SEED),
  };
}

describe('npc-hansen entity-readiness findings', () => {
  test('NH-H1: get_shared_market publishes one contractor remaining capacity', () => {
    const state = withArena();
    const shared = requireTool('get_shared_market').invoke(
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
    const market = requireTool('get_contractor_market').invoke(
      state,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    type CapacityRow = {
      service: string;
      weekIndex: number;
      remainingCapacityPct: number;
    };
    const sharedRows = shared.data as {
      contractorCapacity: CapacityRow[];
      contractor: {
        weeks: { weekIndex: number; remainingCapacityPct: number }[];
        contractorSource: string;
      };
    };
    const competitorsRows = (
      competitors.data as { contractorCapacity: CapacityRow[] }
    ).contractorCapacity;
    const marketQuotes = (
      market.data as {
        quotes: {
          service: string;
          weeks: { weekIndex: number; remainingCapacityPct: number }[];
        }[];
      }
    ).quotes;
    expect(sharedRows.contractor.contractorSource).toBe('npc_arena');
    for (const row of sharedRows.contractorCapacity) {
      const weekRow = sharedRows.contractor.weeks.find(
        (week) => week.weekIndex === row.weekIndex,
      );
      if (row.service === 'plant') {
        expect(row.remainingCapacityPct).toBe(weekRow?.remainingCapacityPct);
      }
      const competitorRow = competitorsRows.find(
        (candidate) => candidate.service === row.service,
      );
      expect(row.remainingCapacityPct).toBe(
        competitorRow?.remainingCapacityPct,
      );
      const marketWeek = marketQuotes
        .find((quote) => quote.service === row.service)
        ?.weeks.find((week) => week.weekIndex === row.weekIndex);
      expect(row.remainingCapacityPct).toBe(marketWeek?.remainingCapacityPct);
    }
    // No arena: every surface falls back to the seeded regional market.
    const { competitors: _arena, ...empty } = state;
    const emptyShared = requireTool('get_shared_market').invoke(
      empty,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    expect(
      (emptyShared.data as { contractorSource: string }).contractorSource,
    ).toBe('seeded_regional_market');
  });

  test('NH-M1: NAV surfaces agree with the arena occupancy adjustment', () => {
    const state = withArena();
    const snap = navSnapshot(state);
    const breakdown = requireTool('get_nav_breakdown').invoke(
      state,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    const observation = buildObservation(state, { seed: SEED });
    const score = scoreFarmRun(state, state);
    const assessed = terminalNavAssessment(
      state,
      state.clock.day,
      state.clock.day,
      0,
    );
    expect(snap.holdingCents).toBe(score.terminal.total);
    expect((breakdown.data as { totalCents: number }).totalCents).toBe(
      snap.totalCents,
    );
    expect(observation.finance.navCents).toBe(snap.totalCents);
    expect(assessed.liquidation.total).toBe(snap.forcedCents);
    // No arena: the adjustment is exactly zero and NAV is the raw fold.
    const { competitors: _arena, ...empty } = state;
    expect(npcCapacityNavAdjustmentCents(empty, 1_000_000)).toBe(0);
    expect(npcCapacityNavAdjustmentForArena(empty.competitors, 1_000_000)).toBe(
      0,
    );
    const emptySnap = navSnapshot(empty);
    expect(emptySnap.holding.npcCapacityAdjustmentCents ?? 0).toBe(0);
    expect(emptySnap.totalCents).toBe(
      scoreFarmRun(empty, empty).terminal.total,
    );
    expect(emptySnap.totalCents).toBe(
      computeNav(empty, undefined, empty).total,
    );
  });

  test('NH-L1: the full elevator slot alert fires once the farm fills the window', () => {
    const state = withArena();
    const slots = state.competitors?.elevatorSlots ?? [];
    const slot = slots.find(
      (candidate) =>
        candidate.capacityUnits -
          candidate.bookedUnits -
          (candidate.farmBookedUnits ?? 0) >
        0,
    );
    if (slot === undefined) throw new Error('no free elevator slot');
    const free =
      slot.capacityUnits - slot.bookedUnits - (slot.farmBookedUnits ?? 0);
    const before = buildObservation(state, { seed: SEED });
    expect(
      before.alerts.some((alert) => alert.id === `elevator:queue:${slot.id}`),
    ).toBe(false);
    const booked = requireTool('schedule_delivery').invoke(
      state,
      { dest: 'spot_elevator', deliveryDay: slot.day, bushels: free },
      { catalog, seed: SEED },
    );
    expect(booked.code).toBe('OK');
    const after = buildObservation(booked.state, { seed: SEED });
    expect(
      after.alerts.some((alert) => alert.id === `elevator:queue:${slot.id}`),
    ).toBe(true);
  });

  test('NH-L2: get_competitors publishes per-day room and next available day', () => {
    const state = withArena();
    const result = requireTool('get_competitors').invoke(
      state,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    type RoomRow = {
      id: string;
      day: number;
      capacityUnits: number;
      npcBookedUnits: number;
      farmBookedUnits: number;
      availableUnits: number;
    };
    const data = result.data as {
      elevatorRoomByDay: RoomRow[];
      nextAvailableDeliveryDay: number | null;
    };
    expect(result.code).toBe('OK');
    expect(data.elevatorRoomByDay.length).toBeGreaterThan(0);
    const firstFree = data.elevatorRoomByDay.find(
      (row) => row.availableUnits > 0,
    );
    expect(data.nextAvailableDeliveryDay).toBe(firstFree?.day ?? null);
    const { competitors: _arena, ...empty } = state;
    const emptyData = requireTool('get_competitors').invoke(
      empty,
      {},
      {
        catalog,
        seed: SEED,
      },
    ).data as {
      elevatorRoomByDay: RoomRow[];
      nextAvailableDeliveryDay: number | null;
    };
    expect(emptyData.elevatorRoomByDay).toEqual([]);
    expect(emptyData.nextAvailableDeliveryDay).toBeNull();
    expect(validateToolArgs(requireTool('get_competitors'), {})).toBeDefined();
  });
});
