/** Regression tests for the florist-direct-bunch readiness findings (59). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../../src/farmbench/engine/buyer-standing.ts';
import { FLOWER_SALE_UNIT } from '../../src/farmbench/engine/flower-contract.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { createMarketState } from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function flowerState(
  lots: readonly {
    id: string;
    grade: string;
    quantity: number;
  }[],
): FarmState {
  const base = buildStartingState(catalog);
  const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
  return {
    ...cooled,
    market: createMarketState(),
    inventory: [
      ...cooled.inventory,
      ...lots.map((lot) => ({
        id: lot.grade === 'cull' ? lot.id : `${lot.id}-GRADED`,
        productId: 'cut_flowers',
        quantity: lot.quantity,
        unit: FLOWER_SALE_UNIT,
        grade: lot.grade,
        valueCents: lot.quantity * 650,
        storageStructureId: 'flower_cooler',
        ...(lot.grade === 'cull'
          ? {}
          : {
              gradedAtYearIndex: base.clock.yearIndex,
              gradedAtDay: base.clock.day,
              gradedShelfLifeDays: 7,
              gradedSpoiled: false,
            }),
        storageQuality: {
          handlingClass: 'ornamental',
          flowerQuality: {
            grade: lot.grade,
            turgorPct: 92,
            stemLengthCm: 60,
            bloomCount: 5,
            damagePct: 2,
            initialVaseLifeDays: 7,
            remainingVaseLifeDays: 7,
          },
        },
      })),
    ],
  };
}

function invoke(name: string, state: FarmState, args: unknown = {}) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog,
    seed: 'florist-direct-readiness',
  });
}

function dataOf<T>(result: { readonly data: unknown }): T {
  return result.data as T;
}

describe('florist direct standing feedback', () => {
  test('a clean sale earns the on-time credit and a past-due booking makes the next sale late', () => {
    const start = flowerState([
      { id: 'FL-A', grade: 'florist_a', quantity: 300 },
    ]);
    const first = invoke('sell_direct', start, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 100,
      lotId: 'FL-A-GRADED',
    });
    expect(first.code).toBe('OK');
    const firstData = dataOf<{
      standing: number;
      nextStanding: number;
      deliveryStanding: number;
    }>(first);
    expect(firstData.standing).toBe(50);
    expect(firstData.nextStanding).toBe(52);
    expect(firstData.deliveryStanding).toBe(52);

    const pastDue: FarmState = {
      ...first.state,
      scheduled: [
        ...first.state.scheduled,
        {
          id: 'DELIVERY-PAST-DUE',
          kind: 'delivery',
          dueDay: 0,
          dueYearIndex: first.state.clock.yearIndex,
          amountCents: null,
          productId: 'florist_direct',
          quantity: 10,
          unit: 'bunch',
        },
      ],
    };
    const standingBefore = getBuyerStanding(pastDue, 'florist_direct');
    const late = invoke('sell_direct', pastDue, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 100,
      lotId: 'FL-A-GRADED',
    });
    expect(late.code).toBe('OK');
    const lateData = dataOf<{
      standing: number;
      deliveryStanding: number;
    }>(late);
    expect(lateData.standing).toBe(standingBefore.score);
    expect(lateData.deliveryStanding).toBe(
      (standingBefore.deliveryStanding ?? 0) - 2,
    );
  });
});

describe('florist enterprise budget labour', () => {
  test('direct-market bunching labour is counted in the flower budget', () => {
    const start = flowerState([
      { id: 'FL-A', grade: 'florist_a', quantity: 300 },
    ]);
    const sale = invoke('sell_direct', start, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 100,
      lotId: 'FL-A-GRADED',
    });
    expect(sale.code).toBe('OK');
    const budget = dataOf<{
      budget: { labourCents: number };
    }>(
      invoke('get_flower_enterprise_budget', sale.state, {
        cropId: 'cut_flowers',
      }),
    );
    expect(budget.budget.labourCents).toBe(6000);
  });
});

describe('florist observation exposure', () => {
  test('observation publishes channel terms, accepted grades and the sell_direct route', () => {
    const start = flowerState([
      { id: 'FL-A', grade: 'florist_a', quantity: 200 },
    ]);
    const observation = dataOf<{
      catalogues?: {
        channels?: readonly {
          id: string;
          acceptedGrades: readonly string[];
          effectivePremiumPct?: number;
          buyerStanding?: number;
          remainingCapacity?: number | null;
        }[];
      };
      sales?: {
        directChannels?: readonly {
          channelId: string;
          acceptedGrades: readonly string[];
        }[];
        saleableLots?: readonly {
          cropId: string;
          enablingTool: string;
        }[];
      };
      opportunities?: readonly { id: string }[];
    }>(invoke('get_observation', start, {}));
    const catalogueRow = observation.catalogues?.channels?.find(
      (row) => row.id === 'florist_direct',
    );
    expect(catalogueRow?.acceptedGrades).toEqual([
      'florist_a',
      'florist_b',
      'florist_c',
    ]);
    expect(catalogueRow?.effectivePremiumPct).toBe(9);
    expect(catalogueRow?.buyerStanding).toBe(50);
    expect(catalogueRow?.remainingCapacity).toBe(2400);
    const directRow = observation.sales?.directChannels?.find(
      (row) => row.channelId === 'florist_direct',
    );
    expect(directRow?.acceptedGrades).toEqual([
      'florist_a',
      'florist_b',
      'florist_c',
    ]);
    const flowerLot = observation.sales?.saleableLots?.find(
      (row) => row.cropId === 'cut_flowers',
    );
    expect(flowerLot?.enablingTool).toBe('sell_direct');
    expect(
      observation.opportunities?.some(
        (row) => row.id === 'sell_direct_channel',
      ),
    ).toBe(true);
  });
});

describe('off-grade flower refusal leaves balances unchanged', () => {
  test('a cull lot refused at florist_direct names flower_cull without disposing it', () => {
    const start = flowerState([{ id: 'FL-CULL', grade: 'cull', quantity: 25 }]);
    const refused = invoke('sell_direct', start, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 25,
      lotId: 'FL-CULL',
    });
    expect(refused.code).toBe('UNACCEPTED_GRADE');
    const refusal = dataOf<{
      enablingTool: string;
      suggestedChannel: string;
    }>(refused);
    expect(refusal.enablingTool).toBe('sell_direct');
    expect(refusal.suggestedChannel).toBe('flower_cull');
    expect(refused.state).toBe(start);
    expect(
      refused.state.inventory.find((lot) => lot.id === 'FL-CULL')?.quantity,
    ).toBe(25);

    const cullSale = invoke('sell_direct', start, {
      channel: 'flower_cull',
      crop: 'cut_flowers',
      quantity: 25,
      lotId: 'FL-CULL',
    });
    expect(cullSale.code).toBe('OK');
    expect(
      dataOf<{ revenueCents: number }>(cullSale).revenueCents,
    ).toBeGreaterThan(0);
  });
});

describe('unified florist demand settlement', () => {
  test('settle_florist_demand pays the channel premium, charges labour and uses the daily counter', () => {
    const start = flowerState([
      { id: 'FL-A', grade: 'florist_a', quantity: 300 },
    ]);
    const settled = invoke('settle_florist_demand', start, {
      cropId: 'cut_flowers',
      quantity: 100,
      priceCents: 1,
    });
    expect(settled.code).toBe('OK');
    const settledData = dataOf<{
      soldBunches: number;
      priceCentsPerUnit: number;
      labourCents: number;
      revenueCents: number;
      ignoredArgs: readonly string[];
    }>(settled);
    expect(settledData.soldBunches).toBe(100);
    expect(settledData.priceCentsPerUnit).toBe(709);
    expect(settledData.labourCents).toBe(6000);
    expect(settledData.revenueCents).toBe(70900);
    expect(settledData.ignoredArgs).toContain('priceCents');

    const read = dataOf<{
      channels: readonly {
        id: string;
        soldToday: number;
        remainingCapacity: number | null;
      }[];
    }>(invoke('get_market_channels', settled.state, { cropId: 'cut_flowers' }));
    const row = read.channels.find(
      (channel) => channel.id === 'florist_direct',
    );
    expect(row?.soldToday).toBe(100);
    expect(row?.remainingCapacity).toBe(2300);
  });
});
