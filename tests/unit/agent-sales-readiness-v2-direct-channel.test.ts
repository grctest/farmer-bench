/** Regression tests for the direct-channel farmer readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function baseWithLot(
  productId: string,
  quantity: number,
  unit = 'bu',
): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: `L-TEST-${productId}`,
        productId,
        quantity,
        unit,
        grade: 'US No. 1',
        valueCents: quantity * 460,
      },
    ],
  };
}

function invoke(name: string, state: FarmState, args: unknown = {}) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog,
    seed: 'direct-channel-readiness',
  });
}

function dataOf<T>(result: { readonly data: unknown }): T {
  return result.data as T;
}

describe('direct channel sale loop', () => {
  test('a settled direct sale earns on-time standing and moves the next price', () => {
    const start = baseWithLot('corn', 3000);
    const first = invoke('sell_direct', start, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 100,
    });
    expect(first.code).toBe('OK');
    const firstData = dataOf<{
      standing: number;
      nextStanding: number;
      deliveryStanding: number;
      priceCentsPerUnit: number;
    }>(first);
    expect(firstData.standing).toBe(50);
    expect(firstData.deliveryStanding).toBe(52);
    expect(firstData.nextStanding).toBe(52);
    expect(firstData.priceCentsPerUnit).toBe(511);

    const second = invoke('sell_direct', first.state, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 100,
    });
    expect(second.code).toBe('OK');
    const secondData = dataOf<{
      standing: number;
      priceCentsPerUnit: number;
    }>(second);
    expect(secondData.standing).toBe(52);
    expect(secondData.priceCentsPerUnit).toBe(513);
  });

  test('a crop-scoped channel read sees the sold units today', () => {
    const start = baseWithLot('corn', 3000);
    const sold = invoke('sell_direct', start, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 100,
    });
    expect(sold.code).toBe('OK');
    const read = invoke('get_market_channels', sold.state, {
      cropId: 'corn',
    });
    const rows = dataOf<{
      channels: readonly {
        id: string;
        soldToday: number;
        remainingCapacity: number | null;
      }[];
    }>(read).channels;
    const row = rows.find((candidate) => candidate.id === 'direct_csa');
    expect(row?.soldToday).toBe(100);
    expect(row?.remainingCapacity).toBe(500);
  });

  test('exhausting the daily cap points at advance_one_day', () => {
    const start = baseWithLot('corn', 3000);
    const fill = invoke('sell_direct', start, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 600,
    });
    expect(fill.code).toBe('OK');
    const over = invoke('sell_direct', fill.state, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 1,
    });
    expect(over.code).toBe('CAPACITY_EXCEEDED');
    expect(dataOf<{ enablingTool: string }>(over).enablingTool).toBe(
      'advance_one_day',
    );
  });

  test('a caller premium is ignored rather than failing validation', () => {
    const start = baseWithLot('corn', 3000);
    const result = invoke('sell_direct', start, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 10,
      premiumPct: 75,
      premiumPercent: 75,
    });
    expect(result.code).toBe('OK');
    const data = dataOf<{
      priceCentsPerUnit: number;
      ignoredArgs?: readonly string[];
    }>(result);
    expect(data.priceCentsPerUnit).toBe(511);
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['premiumPct', 'premiumPercent']),
    );
  });

  test('contract channels are refused by sell_direct', () => {
    const start = baseWithLot('cover_mix', 10, 'bu');
    const result = invoke('sell_direct', start, {
      channel: 'cover_mix_service',
      crop: 'cover_mix',
      quantity: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf<{ reason: string }>(result).reason).toBe(
      'channel is not a direct or food-hub sale channel',
    );
  });
});

describe('direct channel certification gate', () => {
  test('a refusal names apply_certification and an incomplete gate reads false', () => {
    const start = baseWithLot('corn', 500);
    const blocked = invoke('sell_direct', start, {
      channel: 'food_hub',
      crop: 'corn',
      quantity: 10,
    });
    expect(blocked.code).toBe('CERTIFICATION_REQUIRED');
    const blockedData = dataOf<{
      required: string;
      requiredCertificationId: string;
      enablingTool: string;
    }>(blocked);
    expect(blockedData.required).toBe('local_csa');
    expect(blockedData.requiredCertificationId).toBe('local_csa');
    expect(blockedData.enablingTool).toBe('apply_certification');

    const applied = invoke('apply_certification', start, {
      certification: 'local_csa',
      acres: 30,
    });
    expect(applied.code).toBe('OK');
    const read = invoke('get_market_channels', applied.state, {
      cropId: 'corn',
    });
    const hub = dataOf<{
      channels: readonly {
        id: string;
        gateSatisfied: boolean;
        recordsComplete: boolean;
        expectedRecords: number;
        premiumPayable: boolean;
      }[];
    }>(read).channels.find((candidate) => candidate.id === 'food_hub');
    expect(hub?.gateSatisfied).toBe(false);
    expect(hub?.recordsComplete).toBe(false);
    expect(hub?.expectedRecords).toBe(1);
    expect(hub?.premiumPayable).toBe(false);

    const sale = invoke('sell_direct', applied.state, {
      channel: 'food_hub',
      crop: 'corn',
      quantity: 10,
    });
    expect(sale.code).toBe('OK');
    expect(
      dataOf<{ certificationPremiumPct: number }>(sale).certificationPremiumPct,
    ).toBe(0);
  });
});

describe('direct channel observation and catalog', () => {
  test('observation publishes direct channels and channel terms', () => {
    const result = invoke('get_observation', buildStartingState(catalog), {});
    const data = dataOf<{
      sales?: {
        directChannels?: readonly {
          channelId: string;
          effectivePremiumPct: number;
          buyerStanding: number;
          dailyCapacityUnits: number | null;
          remainingCapacity: number | null;
          labourMinutesPerUnit: number | null;
          gateSatisfied: boolean;
        }[];
      };
      catalogues?: {
        channels?: readonly {
          id: string;
          pricePremiumPct: number | null;
          dailyCapacityUnits: number | null;
          labourMinutesPerUnit: number | null;
        }[];
      };
    }>(result);
    const directCsa = data.sales?.directChannels?.find(
      (row) => row.channelId === 'direct_csa',
    );
    expect(directCsa?.effectivePremiumPct).toBe(11);
    expect(directCsa?.buyerStanding).toBe(50);
    expect(directCsa?.dailyCapacityUnits).toBe(600);
    expect(directCsa?.remainingCapacity).toBe(600);
    expect(directCsa?.labourMinutesPerUnit).toBe(1.5);
    expect(directCsa?.gateSatisfied).toBe(true);

    const directLocal = data.catalogues?.channels?.find(
      (row) => row.id === 'direct_local',
    );
    expect(directLocal?.pricePremiumPct).toBe(10);
    expect(directLocal?.dailyCapacityUnits).toBe(300);
    expect(directLocal?.labourMinutesPerUnit).toBe(1);
  });
});

describe('direct channel livestock sales', () => {
  test('the premium is standing-scaled and unlisted products are refused', () => {
    const start = buildStartingState(catalog);
    const withEggs: FarmState = {
      ...start,
      inventory: [
        ...start.inventory,
        {
          id: 'L-EGGS',
          productId: 'eggs',
          quantity: 24,
          unit: 'egg',
          valueCents: 480,
          origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
        },
      ],
    };
    const eggs = invoke('sell_direct', withEggs, {
      channel: 'direct_csa',
      crop: 'eggs',
      quantity: 12,
    });
    expect(eggs.code).toBe('OK');
    const eggData = dataOf<{
      standing: number;
      channelPremiumPct: number;
      effectivePremiumPct: number;
    }>(eggs);
    expect(eggData.standing).toBe(50);
    expect(eggData.channelPremiumPct).toBe(22);
    // 22% headline × standing 50/100 = 11%, never the raw headline.
    expect(eggData.effectivePremiumPct).toBe(11);

    const beef = invoke('sell_direct', withEggs, {
      channel: 'direct_csa',
      crop: 'beef-calf',
      quantity: 1,
    });
    expect(beef.code).toBe('VALIDATION_ERROR');
    expect(dataOf<{ reason: string }>(beef).reason).toBe(
      'channel does not accept this crop',
    );
  });
});
