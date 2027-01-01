/** Regressions for agent-readiness v6 dairy-cull-replacement-farmer (DC-03..DC-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { ensureIndividuals } from '../../src/farmbench/engine/livestock-cohorts.ts';
import { arrivalStandstill } from '../../src/farmbench/engine/livestock-husbandry.ts';
import {
  herdWelfare,
  welfarePremiumMultiplier,
} from '../../src/farmbench/engine/livestock-welfare.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { cullQuoteForHerd } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-dairy-cull-replacement-farmer';

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
): {
  readonly code: string;
  readonly state: FarmState;
  readonly data: unknown;
} {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function dairyHerd(patch: Partial<HerdState> = {}): HerdState {
  const starter = buildStartingState(catalog).livestock[0];
  if (starter === undefined) throw new Error('no starter herd');
  const copy = { ...starter } as Record<string, unknown>;
  for (const key of [
    'breeding',
    'individuals',
    'cohorts',
    'breedingInputs',
    'advancedReproduction',
    'embryoDonorGenetics',
    'colostrum',
    'movements',
    'purchaseOnFile',
  ]) {
    delete copy[key];
  }
  return {
    ...(copy as unknown as HerdState),
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    daysSinceBirth: 900,
    conditionScore: 3,
    avgWeightKg: 600,
    scc: 400,
    lactationDay: 150,
    ...patch,
  };
}

function stateWithDairy(
  patch: Partial<HerdState> = {},
  extra: Partial<FarmState> = {},
): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    livestock: [{ ...dairyHerd(patch) }],
    ...extra,
  } as FarmState;
}

describe('DC-03 cull_livestock follows the shared class-curve quote', () => {
  test('positive: cull_livestock matches cullQuoteForHerd x welfare', () => {
    const state = stateWithDairy();
    const herd = state.livestock[0] as HerdState;
    expect(cullQuoteForHerd(state, herd).cullClass).toBe('dairy_cow');
    const quote = cullQuoteForHerd(state, herd);
    const expected = Math.round(
      quote.priceCentsPerHead *
        welfarePremiumMultiplier(herdWelfare(state, herd).score),
    );
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
    });
    expect(cull.code).toBe('OK');
    expect(data(cull)['priceCentsPerHead']).toBe(expected);
    expect(data(cull)['cullClass']).toBe('dairy_cow');
  });

  test('negative: caller prime class and caller price cannot raise the payout', () => {
    const state = stateWithDairy();
    const base = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
    });
    const primed = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
      cullClass: 'prime',
      priceCentsPerHead: 9_999_999,
    });
    expect(primed.code).toBe('OK');
    expect(data(primed)['priceCentsPerHead']).toBe(
      data(base)['priceCentsPerHead'],
    );
    expect(data(primed)['rejectedCullArgs']).toContain('cullClass');
    expect(data(primed)['ignoredArgs']).toContain('priceCentsPerHead');
  });

  test('prime dairy cow still returns the full listed value', () => {
    const state = stateWithDairy({ scc: 100, lactationDay: 60 });
    const herd = state.livestock[0] as HerdState;
    const quote = cullQuoteForHerd(state, herd);
    expect(quote.cullClass).toBe('prime');
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
    });
    expect(cull.code).toBe('OK');
    expect(data(cull)['priceCentsPerHead']).toBe(
      Math.round(
        quote.priceCentsPerHead *
          welfarePremiumMultiplier(herdWelfare(state, herd).score),
      ),
    );
  });
});

describe('DC-06 observation publishes the cull_livestock payout', () => {
  test('sales.culls payout equals the subsequent cull_livestock payout', () => {
    const state = stateWithDairy();
    const observation = buildObservation(state, { navCents: 0, seed: SEED });
    const row = observation.sales?.culls?.[0];
    expect(row).toBeDefined();
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
    });
    expect(cull.code).toBe('OK');
    expect(row?.['cullLivestockPayoutCentsPerHead']).toBe(
      data(cull)['payoutCents'],
    );
  });
});

describe('DC-07 cull_livestock schema advertises animal scope', () => {
  test('positive: exportToolSchemas declares animalIds/cohortId/tag', () => {
    const schema = exportToolSchemas().find(
      (tool) => tool.name === 'cull_livestock',
    );
    expect(schema).toBeDefined();
    const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(properties['animalIds']).toBeDefined();
    expect(properties['cohortId']).toBeDefined();
    expect(properties['tag']).toBeDefined();
  });

  test('positive: scoped cull removes exactly the named animals', () => {
    const base = stateWithDairy();
    const table = ensureIndividuals(base.livestock[0] as HerdState);
    const ids = table.animals.slice(0, 2).map((animal) => animal.id);
    const state = {
      ...base,
      livestock: [
        { ...(base.livestock[0] as HerdState), individuals: table.animals },
      ],
    } as FarmState;
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 2,
      animalIds: ids,
    });
    expect(cull.code).toBe('OK');
    const remaining = (cull.state.livestock[0] as HerdState).individuals ?? [];
    expect(
      remaining.some(
        (animal) =>
          ids.includes(animal.id) &&
          (animal.status === undefined || animal.status === 'active'),
      ),
    ).toBe(false);
  });

  test('negative: unknown id is ANIMAL_NOT_FOUND with no state change', () => {
    const base = stateWithDairy();
    const table = ensureIndividuals(base.livestock[0] as HerdState);
    const state = {
      ...base,
      livestock: [
        { ...(base.livestock[0] as HerdState), individuals: table.animals },
      ],
    } as FarmState;
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
      animalIds: ['H-D01-A9999'],
    });
    expect(cull.code).toBe('ANIMAL_NOT_FOUND');
    expect(cull.state).toBe(state);
  });
});

describe('DC-08 scoped deadstock rejection names the disposal tool', () => {
  test('positive: cull_livestock and manage_livestock sell include enablingTool', () => {
    const base = stateWithDairy();
    const table = ensureIndividuals(base.livestock[0] as HerdState);
    const dead = table.animals[0];
    if (dead === undefined) throw new Error('no animals materialized');
    const state = {
      ...base,
      livestock: [
        {
          ...(base.livestock[0] as HerdState),
          individuals: table.animals.map((animal) =>
            animal.id === dead.id
              ? {
                  ...animal,
                  healthStatus: 'dead' as const,
                  status: 'dead' as const,
                }
              : animal,
          ),
        },
      ],
    } as FarmState;
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-D01',
      headCount: 1,
      animalIds: [dead.id],
    });
    expect(cull.code).toBe('DEADSTOCK_NOT_SALEABLE');
    expect(data(cull)['enablingTool']).toBe('husbandry_task action:dispose');
    expect(cull.state).toBe(state);
    const sold = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-D01',
      head: 1,
      animalIds: [dead.id],
    });
    expect(sold.code).toBe('DEADSTOCK_NOT_SALEABLE');
    expect(data(sold)['enablingTool']).toBe('husbandry_task action:dispose');
    expect(sold.state).toBe(state);
  });
});

describe('DC-09 dairy premium reads the receiving (live) dairy herd', () => {
  test('positive: stale zero-head first herd does not zero the premium', () => {
    const base = stateWithDairy({ lactationDay: 120, scc: 150 });
    const live = base.livestock[0] as HerdState;
    const stale: HerdState = { ...live, id: 'H-STALE', head: 0 };
    const state = {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
      livestock: [stale, live],
    } as FarmState;
    const bought = invoke('buy_livestock', state, {
      species: 'dairy_cow',
      head: 6,
    });
    expect(bought.code).toBe('OK');
    expect(
      Number(data(bought)['lactationPremiumPerHeadCents'] ?? 0),
    ).toBeGreaterThan(0);
    expect(data(bought)['herdId']).toBe('H-D01');
    expect(
      (bought.state.livestock.find((herd) => herd.id === 'H-D01') as HerdState)
        .head,
    ).toBe(16);
    expect(
      (
        bought.state.livestock.find(
          (herd) => herd.id === 'H-STALE',
        ) as HerdState
      ).head,
    ).toBe(0);
  });
});

describe('DC-10 milkKgPerDay is published in the read path', () => {
  test('positive: positive at day 60, zero at day 0 and 305', () => {
    const mid = stateWithDairy({ lactationDay: 60, scc: 100 });
    const midResult = invoke('get_dairy_status', mid, { herdId: 'H-D01' });
    expect(midResult.code).toBe('OK');
    expect(Number(data(midResult)['milkKgPerDay'])).toBeGreaterThan(0);
    for (const day of [0, 305]) {
      const zero = stateWithDairy({ lactationDay: day, scc: 100 });
      const result = invoke('get_dairy_status', zero, { herdId: 'H-D01' });
      expect(result.code).toBe('OK');
      expect(data(result)['milkKgPerDay']).toBe(0);
    }
  });

  test('get_herd_status publishes the same projection', () => {
    const state = stateWithDairy({ lactationDay: 60, scc: 100 });
    const result = invoke('get_herd_status', state, { herdId: 'H-D01' });
    expect(result.code).toBe('OK');
    const herds = data(result)['herds'] as {
      readonly milkKgPerDay?: number;
    }[];
    expect(Number(herds[0]?.milkKgPerDay)).toBeGreaterThan(0);
  });
});

describe('DC-05 arrival standstill is scoped to purchased animals', () => {
  test('positive: old cow is exempt while the new arrival is blocked', () => {
    const movements = [
      {
        id: 'MV-1',
        kind: 'purchase',
        head: 1,
        yearIndex: 0,
        day: 10,
        animalIds: ['H-D01-A0011'],
      },
    ];
    const asOld = arrivalStandstill(movements, 11, undefined, ['H-D01-A0001']);
    expect(asOld.blocked).toBe(false);
    const asNew = arrivalStandstill(movements, 11, undefined, ['H-D01-A0011']);
    expect(asNew.blocked).toBe(true);
    expect(asNew.daysRemaining).toBe(5);
  });

  test('negative: whole-herd purchase (no ids) still blocks every head', () => {
    const movements = [
      { id: 'MV-1', kind: 'purchase', head: 5, yearIndex: 0, day: 10 },
    ];
    const blocked = arrivalStandstill(movements, 10, undefined, [
      'H-D01-A0001',
    ]);
    expect(blocked.blocked).toBe(true);
    expect(blocked.daysRemaining).toBe(6);
    expect(arrivalStandstill([], 10).blocked).toBe(false);
  });

  test('top-up purchase records the new animal ids on the movement', () => {
    const base = stateWithDairy({ head: 10 });
    const table = ensureIndividuals(base.livestock[0] as HerdState);
    const state = {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
      livestock: [
        { ...(base.livestock[0] as HerdState), individuals: table.animals },
      ],
    } as FarmState;
    const bought = invoke('buy_livestock', state, {
      species: 'dairy_cow',
      head: 6,
    });
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock[0] as HerdState;
    const purchase = (herd.movements ?? [])
      .filter((movement) => movement.kind === 'purchase')
      .at(-1);
    expect(purchase?.animalIds?.length).toBe(6);
    expect(
      table.animals.some((animal) => animal.id === purchase?.animalIds?.[0]),
    ).toBe(false);
  });
});

describe('DC-04 manage_livestock advertises auction and processor_delivery', () => {
  test('positive: schema description and action list expose both outlets', () => {
    const schema = exportToolSchemas().find(
      (tool) => tool.name === 'manage_livestock',
    );
    expect(schema?.description).toContain('auction');
    expect(schema?.description).toContain('processor_delivery');
  });
});
