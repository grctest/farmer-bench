/** Regression tests for the agent-readiness-v6 swine/pork report (F-01..F-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  calibratedFeedConversionRatio,
  feedForGainKg,
  livestockRoleForHerd,
} from '../../src/farmbench/engine/calibrated-livestock.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  resolvedHerdWeightKg,
  weightAtAgeKg,
} from '../../src/farmbench/engine/livestock-growth.ts';
import { TREATMENT_PRODUCT_RULES } from '../../src/farmbench/engine/livestock-husbandry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  ALL_MANAGE_LIVESTOCK_ACTIONS,
  MANAGE_LIVESTOCK_ACTIONS,
} from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { HUSBANDRY_MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock-husbandry.ts';
import { TOOL_REGISTRY } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'agent-readiness-v6-swine-pork';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed: SEED });
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

function swineHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SWINE',
    speciesId: 'swine',
    head: 20,
    valueCents: 600_000,
    healthPct: 95,
    conditionScore: 3,
    daysSinceBirth: 200,
    waterReserveL: 1000,
    housing: 'confined',
    ...overrides,
  };
}

function withHerd(herd: HerdState): FarmState {
  return { ...starter(), livestock: [herd] };
}

describe('F-01 collect refuses raw meat with an enabling tool', () => {
  test('negative: fresh swine collect pork unit=kg returns NO_RAW_MEAT_ON_HAND', () => {
    const state = withHerd(swineHerd());
    const result = invoke('manage_livestock', state, {
      action: 'collect',
      herdId: 'H-SWINE',
      product: 'pork',
      unit: 'kg',
    });
    expect(result.code).toBe('NO_RAW_MEAT_ON_HAND');
    const data = result.data as { enablingTool?: string };
    expect(data.enablingTool).toBe('process_livestock');
  });

  test('positive: after process_livestock mints a pork lot collect still points at process_livestock', () => {
    const state = withHerd(swineHerd());
    const processed = invoke('process_livestock', state, {
      herdId: 'H-SWINE',
      product: 'pork',
      headCount: 5,
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) => candidate.productId === 'pork',
    );
    expect(lot).toBeDefined();
    const collected = invoke('manage_livestock', processed.state, {
      action: 'collect',
      herdId: 'H-SWINE',
      product: 'pork',
      unit: 'kg',
    });
    expect(collected.code).toBe('NO_RAW_MEAT_ON_HAND');
    expect(
      collected.state.inventory.filter(
        (candidate) => candidate.productId === 'pork',
      ).length,
    ).toBe(
      processed.state.inventory.filter(
        (candidate) => candidate.productId === 'pork',
      ).length,
    );
  });
});

describe('F-02 one live-weight authority across swine outlets', () => {
  test('negative: unweighed aged swine process and deliver at the same curve weight and grade', () => {
    const curveWeight = weightAtAgeKg('swine', 200);
    const processed = invoke('process_livestock', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
      product: 'pork',
      headCount: 2,
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) => candidate.productId === 'pork',
    ) as { processingQuality?: { grade?: string; avgWeightKg?: number } };
    expect(lot.processingQuality?.avgWeightKg).toBe(curveWeight);
    const delivered = invoke('send_to_processing', withHerd(swineHerd()), {
      species: 'swine',
      herdId: 'H-SWINE',
      headCount: 2,
    });
    expect(delivered.code).toBe('OK');
    expect((delivered.data as { carcassGrade?: string }).carcassGrade).toBe(
      lot.processingQuality?.grade,
    );
  });

  test('positive: weighed 130 kg swine grade A at both outlets', () => {
    const weighed = swineHerd({ avgWeightKg: 130 });
    const processed = invoke('process_livestock', withHerd(weighed), {
      herdId: 'H-SWINE',
      product: 'pork',
      headCount: 2,
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) => candidate.productId === 'pork',
    ) as { processingQuality?: { grade?: string } };
    expect(lot.processingQuality?.grade).toBe('A');
    const delivered = invoke('send_to_processing', withHerd(weighed), {
      species: 'swine',
      herdId: 'H-SWINE',
      headCount: 2,
    });
    expect(delivered.code).toBe('OK');
    expect((delivered.data as { carcassGrade?: string }).carcassGrade).toBe(
      'A',
    );
  });

  test('helper resolves weighed, curve and unknown weights consistently', () => {
    expect(resolvedHerdWeightKg({ speciesId: 'swine', avgWeightKg: 90 })).toBe(
      90,
    );
    expect(
      resolvedHerdWeightKg({ speciesId: 'swine', daysSinceBirth: 200 }),
    ).toBeGreaterThan(100);
    expect(resolvedHerdWeightKg({ speciesId: 'swine' })).toBeUndefined();
  });
});

describe('F-03 swine role helpers are live and bounded', () => {
  test('positive: sow purchase clamps sowHead and keeps species swine', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 5,
      sowCount: 99,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    expect(herd?.speciesId).toBe('swine');
    expect(herd?.sowHead ?? 0).toBeLessThanOrEqual(8);
    expect(
      livestockRoleForHerd({
        speciesId: herd?.speciesId ?? '',
        ...(herd?.sowHead === undefined ? {} : { sowHead: herd.sowHead }),
      }),
    ).toBe('swine_sow');
  });

  test('negative: a plain finisher purchase carries no hidden sow role', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 5,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    expect(herd?.sowHead ?? 0).toBe(0);
    expect(
      livestockRoleForHerd({
        speciesId: herd?.speciesId ?? '',
        daysSinceBirth: herd?.daysSinceBirth,
        ...(herd?.avgWeightKg === undefined
          ? {}
          : { avgWeightKg: herd.avgWeightKg }),
      }),
    ).not.toBe('swine_sow');
  });
});

describe('F-04 status bunk and weight advice agree', () => {
  test('negative: fresh herd reports BUNK_OK and weight advice resolves the curve', () => {
    const state = withHerd(swineHerd());
    const status = invoke('get_herd_status', state, { herdId: 'H-SWINE' });
    expect(status.code).toBe('OK');
    const housing = (
      status.data as { herds: Array<{ housing: Record<string, unknown> }> }
    ).herds[0]?.housing;
    expect(housing?.bunkCode).toBe('BUNK_OK');
    const advice = invoke('manage_markets', state, {
      action: 'weight',
      herdId: 'H-SWINE',
      species: 'swine',
    });
    expect(advice.code).toBe('OK');
    expect(
      (advice.data as { weightKg?: number }).weightKg ??
        (advice.data as { assessment?: { weightKg?: number } }).assessment
          ?.weightKg,
    ).toBeGreaterThan(100);
  });
});

describe('F-05 sell honours headCount/head_count aliases', () => {
  test('negative: headCount sells that many head instead of VALIDATION_ERROR', () => {
    const result = invoke('manage_livestock', withHerd(swineHerd()), {
      action: 'sell',
      herdId: 'H-SWINE',
      headCount: 5,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.id === 'H-SWINE')?.head,
    ).toBe(15);
  });

  test('positive: manage_markets weight sell recommendation includes head', () => {
    const advice = invoke('manage_markets', withHerd(swineHerd()), {
      action: 'weight',
      herdId: 'H-SWINE',
      species: 'swine',
    });
    expect(advice.code).toBe('OK');
    expect(JSON.stringify(advice.data)).toContain('"head":20');
  });
});

describe('F-06 feedForGainKg wired into the growth_curve readout', () => {
  test('positive: growth_curve reports expected feed from the published FCR', () => {
    const result = invoke(
      'manage_livestock',
      withHerd(swineHerd({ avgWeightKg: 70, daysSinceBirth: 150 })),
      { action: 'batch_status', herdId: 'H-SWINE' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      feedConversionRatio?: number;
      expectedFeedToMarketKg?: number;
    };
    expect(data.feedConversionRatio).toBe(
      calibratedFeedConversionRatio('swine_finish'),
    );
    expect(data.expectedFeedToMarketKg).toBe(
      Math.round(feedForGainKg('swine_finish', 70) * 100) / 100,
    );
  });

  test('negative: feedForGainKg still matches the calibrated FCR', () => {
    expect(feedForGainKg('swine_finish', 1)).toBe(3);
  });
});

describe('F-07 treat posts the product cost once', () => {
  test('positive: a valid treatment debits the published cost per head', () => {
    const state = withHerd(swineHerd({ head: 10 }));
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const rule = TREATMENT_PRODUCT_RULES.find(
      (candidate) => candidate.productId === 'wormer',
    );
    expect(rule?.costCents).toBeGreaterThan(0);
    const result = invoke('manage_livestock', state, {
      action: 'treat',
      herdId: 'H-SWINE',
      product: 'wormer',
      doseMlPerHead: 4,
    });
    expect(result.code).toBe('OK');
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(
      cashBefore - (rule?.costCents ?? 0) * 10,
    );
    expect((result.data as { costCents?: number }).costCents).toBe(
      (rule?.costCents ?? 0) * 10,
    );
  });

  test('negative: an under-funded farm cannot treat without cash', () => {
    const base = withHerd(swineHerd({ head: 10 }));
    const state = { ...base, finance: { ...base.finance, cashCents: 1 } };
    const result = invoke('manage_livestock', state, {
      action: 'treat',
      herdId: 'H-SWINE',
      product: 'wormer',
      doseMlPerHead: 4,
    });
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    expect(result.state.livestock[0]?.treatments?.length ?? 0).toBe(0);
  });
});

describe('F-08 explicit parturition stamps the sow farrowing interval', () => {
  test('negative: rebreeding two days after manual parturition is refused', () => {
    const state = withHerd(
      swineHerd({
        daysSinceBirth: 300,
        breeding: { status: 'bred', daysBred: 114, species: 'sow' },
      }),
    );
    const birthed = invoke('manage_livestock', state, {
      action: 'parturition',
      herdId: 'H-SWINE',
    });
    expect(birthed.code).toBe('OK');
    const herd = birthed.state.livestock.find((row) => row.id === 'H-SWINE');
    expect(herd?.lastFarrowingDay).toBe(birthed.state.clock.day);
    const rebreed = invoke(
      'manage_livestock',
      {
        ...birthed.state,
        clock: { ...birthed.state.clock, day: birthed.state.clock.day + 2 },
      },
      { action: 'breed', herdId: 'H-SWINE' },
    );
    expect(rebreed.code).toBe('REBREEDING_TOO_SOON');
    expect((rebreed.data as { minIntervalDays?: number }).minIntervalDays).toBe(
      160,
    );
  });

  test('positive: after the 160-day interval breed is allowed again', () => {
    const state = withHerd(
      swineHerd({
        daysSinceBirth: 300,
        breeding: { status: 'bred', daysBred: 114, species: 'sow' },
      }),
    );
    const birthed = invoke('manage_livestock', state, {
      action: 'parturition',
      herdId: 'H-SWINE',
    });
    expect(birthed.code).toBe('OK');
    const later = {
      ...birthed.state,
      clock: { ...birthed.state.clock, day: birthed.state.clock.day + 161 },
    };
    const rebreed = invoke('manage_livestock', later, {
      action: 'breed',
      herdId: 'H-SWINE',
    });
    expect(rebreed.code).not.toBe('REBREEDING_TOO_SOON');
  });
});

describe('F-09 MANAGE_LIVESTOCK_ACTIONS advertises every handler action', () => {
  test('positive: routine procedures are advertised', () => {
    for (const action of [
      'castrate',
      'tag_id',
      'dehorn',
      'hoof_trim',
      'dental',
    ]) {
      expect(MANAGE_LIVESTOCK_ACTIONS).toContain(action);
    }
  });

  test('negative: every husbandry handler action is in the dispatch table', () => {
    for (const action of HUSBANDRY_MANAGE_LIVESTOCK_ACTIONS) {
      expect(ALL_MANAGE_LIVESTOCK_ACTIONS).toContain(action);
    }
  });
});
