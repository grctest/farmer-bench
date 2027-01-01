/** Regressions for agent-readiness v6 welfare-premium-farmer (WPF-01..WPF-11). */
import { describe, expect, test } from 'bun:test';
import '../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { auctionLotPricing } from '../../src/farmbench/engine/livestock-processing.ts';
import {
  herdWelfare,
  LIVE_SALE_TRANSPORT_HOURS_MAX,
  procedureSaleMultiplier,
  WELFARE_PREMIUM_FLOOR,
  welfarePremiumMultiplier,
} from '../../src/farmbench/engine/livestock-welfare.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { ALL_MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-welfare-premium-farmer';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): {
  readonly code: string;
  readonly state: FarmState;
  readonly data: unknown;
} {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('WPF-01 cull_livestock honours welfare and procedure history', () => {
  test('positive: cull payout carries the welfare multiplier', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no starting herd');
    const report = herdWelfare(state, herd);
    const result = invoke('cull_livestock', state, {
      herdId: herd.id,
      headCount: 5,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['welfareMultiplier']).toBe(
      welfarePremiumMultiplier(report.score),
    );
    expect(data['priceCentsPerHead'] as number).toBeGreaterThan(0);
  });

  test('negative: a procedure complication docks the cull price', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no starting herd');
    const clean = invoke('cull_livestock', state, {
      herdId: herd.id,
      headCount: 5,
    });
    const complication = {
      id: `PROC-${state.clock.yearIndex}-${herd.id}-tag_id-1`,
      procedureId: 'tag_id',
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      complication: true,
    };
    const dockedState: FarmState = {
      ...state,
      livestock: [{ ...herd, procedures: [complication] }],
    };
    const docked = invoke('cull_livestock', dockedState, {
      herdId: herd.id,
      headCount: 5,
    });
    expect(clean.code).toBe('OK');
    expect(docked.code).toBe('OK');
    expect(dataOf(docked)['priceCentsPerHead'] as number).toBeLessThan(
      dataOf(clean)['priceCentsPerHead'] as number,
    );
    expect(
      procedureSaleMultiplier([complication], state.clock.day),
    ).toBeLessThan(1);
  });
});

describe('WPF-02 live sale and auction clamp a caller-declared journey', () => {
  test('positive: sell clamps transportHours to the published ceiling and echoes it', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no starting herd');
    const result = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: herd.id,
      head: 5,
      transportCondition: 'careful',
      transportHours: 40,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['transportHours']).toBe(LIVE_SALE_TRANSPORT_HOURS_MAX);
    expect((data['ignoredArgs'] as readonly string[]) ?? []).toContain(
      'transportHours',
    );
  });

  test('negative: a poor 12-hour sale journey records a welfare violation', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no starting herd');
    const result = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: herd.id,
      head: 5,
      transportCondition: 'poor',
      hours: 12,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['transportHours']).toBe(12);
    expect(data['welfareViolation']).toBe(true);
    expect(data['transportScore'] as number).toBeLessThan(30);
  });

  test('positive: auction clamps transportHours and echoes the clamped key', () => {
    const state = baseState();
    const result = invoke('manage_livestock', state, {
      action: 'auction',
      herdId: 'H-001',
      headCount: 1,
      transport: 'careful',
      transportHours: 40,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect((data['ignoredArgs'] as readonly string[]) ?? []).toContain(
      'transportHours',
    );
    expect(data['transportScore'] as number).toBeLessThanOrEqual(
      100 - (LIVE_SALE_TRANSPORT_HOURS_MAX - 4) * 2.5,
    );
  });

  test('negative: a poor 12-hour auction journey records a welfare violation', () => {
    const state = baseState();
    const result = invoke('manage_livestock', state, {
      action: 'auction',
      herdId: 'H-001',
      headCount: 1,
      transportCondition: 'poor',
      transportHours: 12,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['transportScore'] as number).toBeLessThan(30);
  });
});

describe('WPF-03 procedure multiplier reaches every live-head outlet', () => {
  test('auction pricing responds to procedure history', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no starting herd');
    const draws = [0.5, 0.5, 0.5];
    const clean = auctionLotPricing({
      state,
      herd,
      head: 1,
      seedDraws: draws,
    });
    const complication = {
      id: `PROC-${state.clock.yearIndex}-${herd.id}-tag_id-1`,
      procedureId: 'tag_id',
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      complication: true,
    };
    const docked = auctionLotPricing({
      state,
      herd: { ...herd, procedures: [complication] },
      head: 1,
      seedDraws: draws,
    });
    expect(docked.welfareAdjustedBaseCentsPerHead).toBeLessThan(
      clean.welfareAdjustedBaseCentsPerHead,
    );
  });
});

describe('WPF-04 welfare premium band starts earlier and rises higher', () => {
  test('positive: a 70-score herd earns a premium and 65 is above floor', () => {
    expect(WELFARE_PREMIUM_FLOOR).toBeLessThanOrEqual(65);
    expect(welfarePremiumMultiplier(100)).toBeCloseTo(1.12, 3);
    expect(welfarePremiumMultiplier(70)).toBeGreaterThan(1);
    expect(welfarePremiumMultiplier(65)).toBeGreaterThan(1);
  });

  test('negative: a below-standard score still discounts', () => {
    expect(welfarePremiumMultiplier(49)).toBeLessThan(1);
    expect(welfarePremiumMultiplier(0)).toBe(0.85);
  });
});

describe('WPF-05 welfare-floor rejection names the enabling tool', () => {
  test('a below-floor processor delivery returns enablingTool', () => {
    const state = baseState();
    const poor: HerdState = {
      id: 'H-POOR',
      speciesId: 'beef_cow_calf',
      head: 500,
      valueCents: 500_000,
      healthPct: 0,
      housing: 'confined',
      movements: [],
    };
    const withPoor: FarmState = { ...state, livestock: [poor] };
    const result = invoke('manage_livestock', withPoor, {
      action: 'processor_delivery',
      herdId: poor.id,
      headCount: 1,
    });
    expect(result.code).toBe('DELIVERY_REJECTED');
    expect(dataOf(result)['enablingTool']).toBe('get_welfare_report');
  });
});

describe('WPF-06 stale bedding is scored for every species with a ledger', () => {
  test('positive: a dairy herd with stale bedding loses bedding points', () => {
    const state = baseState();
    const dairy: HerdState = {
      id: 'H-DAIRY',
      speciesId: 'dairy_cow',
      head: 10,
      valueCents: 500_000,
      healthPct: 100,
      care: {
        lastBeddingYearIndex: 0,
        lastBeddingDay: 0,
        recentTasks: [],
      },
    };
    const at = {
      ...state,
      clock: { ...state.clock, day: 30 },
      livestock: [dairy],
    };
    const report = herdWelfare(at, dairy);
    expect(report.beddingScore).toBeLessThan(10);
    expect(report.issues).toContain('stale bedding');
  });

  test('negative: a herd with no care ledger keeps full bedding points', () => {
    const state = baseState();
    const beef: HerdState = {
      id: 'H-BEEF',
      speciesId: 'beef_cow_calf',
      head: 8,
      valueCents: 100_000,
      healthPct: 100,
    };
    const at = {
      ...state,
      clock: { ...state.clock, day: 30 },
      livestock: [beef],
    };
    const report = herdWelfare(at, beef);
    expect(report.beddingScore).toBe(10);
    expect(report.issues).not.toContain('stale bedding');
  });
});

describe('WPF-07 shear annual gate is enforced by husbandry_task', () => {
  test('a second same-year shear returns ALREADY_SHEARED', () => {
    const bought = buyLivestock(
      baseState(),
      { speciesId: 'sheep', head: 8 },
      { catalog, seed: SEED },
    );
    if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
    const herdId = dataOf(bought)['herdId'] as string;
    const first = invoke('husbandry_task', bought.state, {
      herdId,
      task: 'shear',
    });
    expect(first.code).toBe('OK');
    const second = invoke('husbandry_task', first.state, {
      herdId,
      task: 'shear',
    });
    expect(second.code).toBe('ALREADY_SHEARED');
    const before = first.state.livestock.find((h) => h.id === herdId);
    const after = second.state.livestock.find((h) => h.id === herdId);
    expect(after?.care?.lastShearDay).toBe(before?.care?.lastShearDay);
  });
});

describe('WPF-08 pen_cleaning grants a single health credit', () => {
  test('positive: one pen_cleaning increments healthPct by 1.0', () => {
    const bought = buyLivestock(
      baseState(),
      { speciesId: 'dairy_cow', head: 10 },
      { catalog, seed: SEED },
    );
    if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
    const herdId = dataOf(bought)['herdId'] as string;
    const state: FarmState = {
      ...bought.state,
      livestock: bought.state.livestock.map((herd) =>
        herd.id === herdId ? { ...herd, healthPct: 90 } : herd,
      ),
    };
    const result = invoke('manage_livestock', state, {
      action: 'pen_cleaning',
      herdId,
    });
    expect(result.code).toBe('OK');
    const after = result.state.livestock.find((herd) => herd.id === herdId);
    expect(after?.healthPct).toBe(91);
    expect(after?.care?.lastBeddingDay).toBe(state.clock.day);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - 1_200 * 10,
    );
  });
});

describe('WPF-09 manage_livestock description lists every routable action', () => {
  test('every action in ALL_MANAGE_LIVESTOCK_ACTIONS appears in the schema text', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    if (schema === undefined)
      throw new Error('manage_livestock schema missing');
    for (const action of ALL_MANAGE_LIVESTOCK_ACTIONS) {
      expect(schema.description).toContain(action);
    }
  });
});

describe('WPF-10 processor_delivery echoes ignored transport hours', () => {
  test('positive: a caller transportHours is echoed as ignored and 4h is used', () => {
    const result = invoke('manage_livestock', baseState(), {
      action: 'processor_delivery',
      herdId: 'H-001',
      headCount: 1,
      transportHours: 30,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['transportHours']).toBe(4);
    expect((data['ignoredArgs'] as readonly string[]) ?? []).toContain(
      'transportHours',
    );
  });

  test('negative: an unprovided hours argument is not echoed', () => {
    const result = invoke('manage_livestock', baseState(), {
      action: 'processor_delivery',
      herdId: 'H-001',
      headCount: 1,
    });
    expect(result.code).toBe('OK');
    const ignored = (dataOf(result)['ignoredArgs'] as readonly string[]) ?? [];
    expect(ignored).not.toContain('transportHours');
    expect(ignored).not.toContain('hours');
  });
});
