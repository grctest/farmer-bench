/**
 * Regression coverage for the elevator-buyer-ranking sales-readiness lens:
 * ranked premium reaches cash above harvest book value, the ranked queue
 * matches the hauled queue, competitor occupancy moves with the day, catalog
 * basis prices offers, caller pricing keys are rejected by every rail, and the
 * default observation exposes a buyer-ranking pointer.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  competitorElevatorQueueUnitsForDay,
  createCompetitorArenaState,
} from '../../src/farmbench/engine/competitor-arena.ts';
import { createRun, endPhase } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { runSalesMechanicScenario } from '../../src/farmbench/runner/scripted.ts';
import {
  deriveBuyerTerms,
  rankHaulDestinations,
} from '../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: '1' };

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { state: FarmState; code: string; data: Record<string, unknown> } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context) as {
    state: FarmState;
    code: string;
    data: Record<string, unknown>;
  };
}

function withArena(state: FarmState): FarmState {
  const competitors = catalog.competitors;
  if (competitors === undefined) throw new Error('missing competitors');
  return {
    ...state,
    competitors:
      state.competitors ?? createCompetitorArenaState(competitors, '1'),
  };
}

function withCornLot(
  state: FarmState,
  valueCents: number,
  storageStructureId = 'elevator',
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-RANK-REG',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId,
      } as FarmState['inventory'][number],
    ],
  };
}

describe('buyer ranking reaches cash above book value', () => {
  test('a low-book elevator lot settles at the ranked quote, not its book', () => {
    const base = withArena(withCornLot(buildStartingState(catalog), 100_000));
    const state: FarmState = {
      ...base,
      inventory: base.inventory.map((lot) =>
        lot.id === 'L-RANK-REG'
          ? ({
              ...lot,
              buyerId: 'coop_contract',
            } as FarmState['inventory'][number])
          : lot,
      ),
    };
    const settled = invoke('settle_elevator', state, { lotId: 'L-RANK-REG' });
    expect(settled.code).toBe('OK');
    expect(settled.data['dest']).toBe('coop_contract');
    // Harvest book was 200c/bu; the ranked coop quote (460 + 9 premium + 4
    // catalog basis) is the authority and must not be clipped to book.
    expect(settled.data['priceCentsPerUnit'] as number).toBeGreaterThan(200);
    expect(settled.data['realizedPriceCentsPerBu'] as number).toBeGreaterThan(
      200,
    );
    expect(settled.data['settlementCents'] as number).toBeGreaterThan(100_000);
  });

  test('ranked buyer survives the full booking -> haul -> receipt -> settle loop', async () => {
    const run = await createRun({
      seed: '1',
      spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
    });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((201 - 1) * 4),
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-LOOP-RANK',
            productId: 'corn',
            quantity: 500,
            unit: 'bu',
            valueCents: 100_000,
            grade: 'US No. 1',
            moisturePct: 14,
            storageStructureId: 'grain_bin_hopper',
          } as FarmState['inventory'][number],
        ],
        // The co-op trusted-member premium is membership- and standing-gated,
        // so the ranked co-op destination only pays it to an eligible member.
        extendedSystems: {
          ...session.run.state.extendedSystems,
          coop: { equityCents: 0, membershipShares: 1 },
          marketSalePaths: {
            contracts: 0,
            ...(session.run.state.extendedSystems?.marketSalePaths ?? {}),
            counterpartyStanding: { coop_contract: 100 },
          },
        },
        structures: session.run.state.structures.map((structure) =>
          structure.id === 'grain_bin_hopper'
            ? { ...structure, capacity: 20_000 }
            : structure,
        ),
      },
    } as typeof session.run;

    const matrix = await invokeTool(session, 'get_elevator_matrix', {
      lotId: 'L-LOOP-RANK',
    });
    expect(matrix.code).toBe('OK');
    const dest = (matrix.data as { dest: string }).dest;
    expect(dest.length).toBeGreaterThan(0);

    const booking = await invokeTool(session, 'schedule_delivery', {
      dest,
      bushels: 500,
      deliveryDay: 201,
    });
    expect(booking.code).toBe('OK');

    const haul = await invokeTool(session, 'haul_load', {
      fieldId: 'F-001',
      lotId: 'L-LOOP-RANK',
      bushels: 500,
      dest,
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('OK');

    const receiptOf = () =>
      session.run.state.inventory.find((lot) =>
        String(lot.id).includes('ELEV'),
      );
    let ticks = 0;
    while (ticks < 24 && receiptOf() === undefined) {
      session.run = endPhase(
        session.run,
        session.run.systems,
        session.run.expectedSystems,
        { validate: false },
      );
      ticks += 1;
    }
    const receipt = receiptOf();
    if (receipt === undefined) throw new Error('haul never produced a receipt');

    const cashBefore = session.run.state.finance.cashCents;
    const settled = await invokeTool(session, 'settle_elevator', {
      lotId: receipt.id,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as {
      dest: string;
      sellerPriceCentsPerBu?: number;
      buyerId?: string;
      settlementCents: number;
      premiumCentsPerBu: number;
    };
    expect(data.buyerId).toBe(dest);
    expect(data.premiumCentsPerBu).toBeGreaterThan(0);
    // Book was 200c/bu; cash must reflect the ranked buyer quote, not the cap.
    const bookValueCents = 200 * receipt.quantity;
    expect(data.settlementCents).toBeGreaterThan(bookValueCents);
    expect(session.run.state.finance.cashCents - cashBefore).toBe(
      data.settlementCents,
    );
  });
});

describe('ranked queue matches the hauled queue', () => {
  test('matrix queue wait equals haul queue wait for an oversubscribed receiver', () => {
    const base = withArena(withCornLot(buildStartingState(catalog), 250_000));
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 1, yearIndex: 0 },
      scheduled: [
        ...base.scheduled,
        {
          id: 'DELIVERY-REG-OVER',
          kind: 'delivery',
          productId: 'spot_elevator',
          quantity: 5_000,
          amountCents: 0,
          dueDay: 1,
          dueYearIndex: 0,
          createdAtDay: 1,
        } as FarmState['scheduled'][number],
      ],
    };
    const ranked = rankHaulDestinations(
      state,
      context,
      'corn',
      500,
      14,
      undefined,
      undefined,
      true,
      true,
    );
    const spot = ranked.find((offer) => offer.buyerId === 'spot_elevator');
    expect(spot).toBeDefined();
    const haul = invoke('haul_load', state, {
      fieldId: 'F-001',
      lotId: 'L-RANK-REG',
      bushels: 500,
      dest: 'spot_elevator',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    expect(haul.code).toBe('DELIVERY_DEFERRED');
    expect(haul.data['queueWaitHours']).toBe(spot?.queueWaitHours);
    expect(haul.data['queueWaitHours'] as number).toBeGreaterThan(0);
  });
});

describe('competitor occupancy moves with the day', () => {
  test('daily NPC occupancy varies and keeps the weekly quiet day', () => {
    const arena = createCompetitorArenaState(catalog.competitors ?? [], '1');
    const days = Array.from({ length: 14 }, (_unused, day) =>
      competitorElevatorQueueUnitsForDay(arena.competitors, day),
    );
    expect(new Set(days).size).toBeGreaterThan(1);
    expect(days[6]).toBe(0);
    expect(days[13]).toBe(0);
    expect(days[0]).toBeGreaterThan(0);
  });

  test('advancing the calendar day changes shared receiving capacity', () => {
    const base = withArena(buildStartingState(catalog));
    const dayOne = invoke('get_elevator_matrix', base, {
      crop: 'corn',
      bushels: 100,
    });
    const daySeven: FarmState = {
      ...base,
      clock: { ...base.clock, day: 7, yearIndex: 0 },
    };
    const quietDay = invoke('get_elevator_matrix', daySeven, {
      crop: 'corn',
      bushels: 100,
    });
    const spotRemaining = (result: { data: Record<string, unknown> }) =>
      (
        result.data['receivingDestinations'] as {
          dest: string;
          remainingBu: number;
        }[]
      ).find((row) => row.dest === 'spot_elevator')?.remainingBu;
    expect(spotRemaining(dayOne)).not.toBe(spotRemaining(quietDay));
  });
});

describe('caller pricing keys and engine basis', () => {
  test('matrix rejects basis/premium marks with CALLER_PRICING_IGNORED', () => {
    const state = withCornLot(buildStartingState(catalog), 250_000);
    for (const args of [
      { lotId: 'L-RANK-REG', basisCentsPerBu: 999 },
      { lotId: 'L-RANK-REG', premiumCentsPerBu: 999 },
    ]) {
      const result = invoke('get_elevator_matrix', state, args);
      expect(result.code).toBe('INVALID_SALE');
      expect(result.data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    }
  });

  test('sell_spot rejects bushel-named basis and premium marks', () => {
    const state = withCornLot(
      buildStartingState(catalog),
      250_000,
      'grain_bin_hopper',
    );
    for (const args of [
      { crop: 'corn', quantity: 10, basisCentsPerBu: 999 },
      { crop: 'corn', quantity: 10, premiumCentsPerBu: 999 },
    ]) {
      const result = invoke('sell_spot', state, args);
      expect(result.code).toBe('INVALID_SALE');
      expect(result.data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    }
  });

  test('catalog basis is folded into engine buyer terms', () => {
    const state = buildStartingState(catalog);
    const terms = deriveBuyerTerms(state, context as never, 460);
    expect(terms['coop_contract']?.basisCentsPerBu).toBe(4);
    expect(terms['direct_csa']?.basisCentsPerBu).toBe(10);
  });

  test('day-scoped direct sales exhaust the direct channel capacity', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 200, yearIndex: 0 },
      extendedSystems: {
        ...base.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          directSales: { 'direct_csa:corn:bu:0:200': 500 },
          directSalesDay: 200,
          directSalesYearIndex: 0,
        },
      },
    };
    const contextWithDirect = {
      catalog: {
        grainHandling: { profiles: [] },
        markets: {
          channels: [
            {
              id: 'spot_elevator',
              name: 'Spot',
              channel_type: 'elevator' as const,
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
              provenance: { source: 'estimate', confidence: 'low' },
            },
            {
              id: 'direct_csa',
              name: 'CSA',
              channel_type: 'direct' as const,
              crop_ids: ['corn'],
              delivery_slots: ['afternoon'],
              price_premium_pct: 22,
              daily_capacity_units: 600,
              provenance: { source: 'estimate', confidence: 'low' },
            },
          ],
        },
      },
      seed: '1',
    };
    const ranked = rankHaulDestinations(
      state,
      contextWithDirect as never,
      'corn',
      200,
      14,
    );
    expect(ranked.map((offer) => offer.buyerId)).not.toContain('direct_csa');
  });
});

describe('default observation exposes a buyer ranking pointer', () => {
  test('sales.buyerRanking names the top buyer and points at the matrix tool', () => {
    const state = withCornLot(
      buildStartingState(catalog),
      250_000,
      'grain_bin_hopper',
    );
    const observation = buildObservation(state, { catalog });
    const ranking = observation.sales?.buyerRanking;
    expect(ranking).toBeDefined();
    expect(ranking?.enablingTool).toBe('get_elevator_matrix');
    expect(ranking?.topBuyerId).toBe('coop_contract');
    expect(ranking?.topPremiumCentsPerBu).toBeGreaterThan(0);
    expect(ranking?.topBasisCentsPerBu).toBeGreaterThan(0);
  });

  test('the scripted sales-mechanic scenario settles the ranked premium', async () => {
    const result = await runSalesMechanicScenario(
      'elevator_buyer_ranking',
      '1',
    );
    expect(result.toolCodes.map((entry) => entry.code)).toEqual(['OK', 'OK']);
    // Book value was 100,000c; the ranked coop quote must land above it.
    expect(result.targetValueFlowCents).toBeGreaterThan(100_000);
    expect(result.ledgerBalanced).toBe(true);
  });
});
