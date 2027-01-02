/** Entity-readiness regressions for the flower enterprise budget (FBE-07..16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  ERROR_CODES,
  SALE_REQUIRES_LIEN_RELEASE,
} from '../../../src/farmbench/core/errors.ts';
import { FLOWER_SALE_UNIT } from '../../../src/farmbench/engine/flower-contract.ts';
import {
  floristDemandCapBunches,
  flowerEnterpriseBudget,
  settleFloristDemand,
} from '../../../src/farmbench/engine/flower-enterprise.ts';
import { buildFlowerCoolerStructure } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { cropSaleRedirectFor } from '../../../src/farmbench/tools/registry/market-sale-redirect.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-flower-cost-stack]]
const catalog = await loadCatalogBundle();

function flowerLot(
  id: string,
  quantity: number,
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: FLOWER_SALE_UNIT,
    grade: 'florist_a',
    valueCents: quantity * 650,
    storageStructureId: 'flower_cooler',
    storageQuality: {
      handlingClass: 'ornamental',
      flowerQuality: {
        grade: 'florist_a',
        turgorPct: 92,
        stemLengthCm: 60,
        bloomCount: 5,
        damagePct: 2,
        initialVaseLifeDays: 7,
        remainingVaseLifeDays: 7,
      },
    },
    ...overrides,
  };
}

/** A bench-graded flower lot: carries the -GRADED lineage and dated shelf life. */
function gradedFlowerLot(
  id: string,
  quantity: number,
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState['inventory'][number] {
  return flowerLot(`${id}-GRADED`, quantity, {
    gradedAtYearIndex: 0,
    gradedAtDay: 1,
    gradedShelfLifeDays: 7,
    gradedSpoiled: false,
    ...overrides,
  });
}

function flowerState(
  lots: readonly FarmState['inventory'][number][],
): FarmState {
  const base = buildStartingState(catalog);
  const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
  return {
    ...cooled,
    market: createMarketState(),
    inventory: [
      ...cooled.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      ...lots,
    ],
  };
}

function invoke(name: string, state: FarmState, args: unknown = {}) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, { catalog, seed: 'flower-budget-entity' });
}

function dataOf<T>(result: { readonly data: unknown }): T {
  return result.data as T;
}

describe('FBE-16 SALE_REQUIRES_LIEN_RELEASE named export', () => {
  test('the named constant matches the ERROR_CODES member', () => {
    expect(ERROR_CODES).toContain(SALE_REQUIRES_LIEN_RELEASE);
    expect(SALE_REQUIRES_LIEN_RELEASE).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

describe('FBE-14 raw flower sale redirect', () => {
  test('a bunch lot redirects to settle_florist_demand/sell_direct, not sell_spot', () => {
    const state = flowerState([flowerLot('FL-REDIRECT', 10)]);
    const redirect = cropSaleRedirectFor(state, 'cut_flowers', 'FL-REDIRECT');
    expect(redirect.redirect).toEqual(['settle_florist_demand', 'sell_direct']);
    expect(redirect.redirect).not.toContain('sell_spot');
    expect(redirect.redirect).not.toContain('settle_elevator');
  });

  test('a cull bunch redirects to sell_direct with the flower_cull channel', () => {
    const state = flowerState([
      flowerLot('FL-CULL-REDIRECT', 5, {
        grade: 'cull',
        storageQuality: {
          handlingClass: 'ornamental',
          flowerQuality: {
            grade: 'cull',
            turgorPct: 92,
            stemLengthCm: 60,
            bloomCount: 5,
            damagePct: 2,
            initialVaseLifeDays: 7,
            remainingVaseLifeDays: 7,
          },
        },
      }),
    ]);
    const redirect = cropSaleRedirectFor(
      state,
      'cut_flowers',
      'FL-CULL-REDIRECT',
    );
    expect(redirect.redirect).toEqual(['sell_direct']);
    expect(redirect.channel).toBe('flower_cull');
  });
});

describe('FBE-15 unpriced settlement refusal', () => {
  test('no market quote refuses without writing the once-key and allows a later settle', () => {
    const state = flowerState([gradedFlowerLot('FL-UNPRICED', 50)]);
    const unpriced: FarmState = { ...state, market: undefined };
    const first = settleFloristDemand(unpriced, 'cut_flowers', 10);
    expect(first.ok).toBe(false);
    expect(first.code).toBe('UNPRICED_CROP');
    expect(first.state).toBe(unpriced);
    expect(
      (unpriced.extendedSystems?.flowerDemand?.settlements ?? []).length,
    ).toBe(0);
    const retried = settleFloristDemand(state, 'cut_flowers', 10);
    expect(retried.ok).toBe(true);
    expect(retried.code).toBe('OK');
  });
});

describe('FBE-09 lien and settlement guards on settle_florist_demand', () => {
  test('a pledged lot refuses with SALE_REQUIRES_LIEN_RELEASE and no mutation', () => {
    const lot = gradedFlowerLot('FL-PLEDGED', 50);
    const state = flowerState([lot]);
    const pledged: FarmState = {
      ...state,
      programsState: {
        applications: [`collateral_pledge:${lot.id}`],
        funds: {},
      },
    };
    const result = settleFloristDemand(pledged, 'cut_flowers', 10);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.state).toBe(pledged);
    expect(result.data.enablingTool).toBe('pay_off_lien');
  });

  test('an unpledged lot settles once', () => {
    const state = flowerState([gradedFlowerLot('FL-UNPLEDGED', 50)]);
    const result = settleFloristDemand(state, 'cut_flowers', 10);
    expect(result.ok).toBe(true);
    expect(
      (result.state.extendedSystems?.flowerDemand?.settlements ?? []).length,
    ).toBe(1);
  });
});

describe('FBE-08 demand cap at sell_direct', () => {
  test('a sale above headroom is refused and leaves state unchanged', () => {
    const state = flowerState([gradedFlowerLot('FL-DIRECT-SUPPLY', 5000)]);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const result = invoke('sell_direct', state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: cap + 1,
      lotId: 'FL-DIRECT-SUPPLY-GRADED',
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(result.state).toBe(state);
    expect(dataOf<{ demandCapBunches: number }>(result).demandCapBunches).toBe(
      cap,
    );
  });

  test('a sale within headroom lowers it exactly once and a second over-cap sale is refused', () => {
    const state = flowerState([gradedFlowerLot('FL-DIRECT-SUPPLY', 5000)]);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const sold = invoke('sell_direct', state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: cap,
      lotId: 'FL-DIRECT-SUPPLY-GRADED',
    });
    expect(sold.code).toBe('OK');
    const soldState = sold.state as FarmState;
    const budget = flowerEnterpriseBudget(soldState, 'cut_flowers');
    expect(budget?.settledBunches).toBe(cap);
    expect(budget?.headroomBunches).toBe(0);
    const retry = invoke('sell_direct', soldState, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 1,
      lotId: 'FL-DIRECT-SUPPLY-GRADED',
    });
    expect(retry.code).toBe('CAPACITY_EXCEEDED');
    expect(retry.state).toBe(soldState);
  });
});

describe('FBE-10 cull share and partial settlement valuation', () => {
  test('settled culls enter cullBunches and cullSharePct', () => {
    const state = flowerState([flowerLot('FL-CULL-SHARE', 100)]);
    const withSettlement: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        flowerDemand: {
          settlements: [
            {
              key: `${state.clock.yearIndex}:cut_flowers:${state.clock.day}`,
              cropId: 'cut_flowers',
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              soldBunches: 100,
              culledBunches: 25,
              revenueCents: 0,
            },
          ],
        },
      },
    };
    const budget = flowerEnterpriseBudget(withSettlement, 'cut_flowers');
    expect(budget?.cullBunches).toBe(25);
    expect(budget?.cullSharePct).toBe(20);
  });

  test('a partial settlement scales the leftover value and keeps its grade', () => {
    const state = flowerState([gradedFlowerLot('FL-PARTIAL', 100)]);
    const result = settleFloristDemand(state, 'cut_flowers', 40);
    expect(result.ok).toBe(true);
    const leftover = result.state.inventory.find(
      (lot) => lot.id === 'FL-PARTIAL-GRADED',
    );
    expect(leftover?.quantity).toBe(60);
    expect(leftover?.grade).toBe('florist_a');
    expect(leftover?.valueCents).toBe(60 * 650);
  });
});

describe('FBE-12 per-cut rows', () => {
  test('cuts reconcile to totals and an unsold cut earns zero revenue', () => {
    const state = flowerState([
      gradedFlowerLot('FL-CUT1', 100, { cutNumber: 1 }),
      gradedFlowerLot('FL-CUT2', 100, { cutNumber: 2 }),
    ]);
    const withLabour: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        flowerCutLabour: {
          postings: [
            {
              key: 'cut_flowers:0:1:C1',
              cropId: 'cut_flowers',
              yearIndex: state.clock.yearIndex,
              cut: 1,
              workerId: 'W-1',
              hours: 12,
              payCents: 1000,
              bunches: 100,
            },
            {
              key: 'cut_flowers:0:2:C1',
              cropId: 'cut_flowers',
              yearIndex: state.clock.yearIndex,
              cut: 2,
              workerId: 'W-1',
              hours: 12,
              payCents: 1000,
              bunches: 100,
            },
          ],
        },
      },
    };
    const sold = settleFloristDemand(withLabour, 'cut_flowers', 100);
    expect(sold.ok).toBe(true);
    const budget = flowerEnterpriseBudget(sold.state, 'cut_flowers');
    if (budget === null) throw new Error('missing budget');
    expect(budget.cuts.map((row) => row.cut)).toEqual([1, 2]);
    expect(budget.cuts.reduce((sum, row) => sum + row.revenueCents, 0)).toBe(
      budget.revenueCents,
    );
    expect(budget.cuts.reduce((sum, row) => sum + row.costCents, 0)).toBe(
      budget.costCents,
    );
    const cut2 = budget.cuts.find((row) => row.cut === 2);
    expect(cut2?.revenueCents).toBe(0);
    expect(cut2?.costCents).toBeGreaterThan(0);
    expect(cut2?.bunches).toBe(100);
  });
});

describe('FBE-13 grading line attribution', () => {
  test('grading cost and value premium enter the flower budget and capex is excluded', () => {
    const state = flowerState([flowerLot('FL-GRADE', 100)]);
    const built = buildPostharvestLine(state, 'flower_grading', state.clock);
    if (!built.ok) throw new Error('grading line did not build');
    const lineId =
      built.state.extendedSystems?.postharvest?.lines.at(-1)?.id ?? '';
    const processed = processHarvestLot(
      built.state,
      'FL-GRADE',
      lineId,
      built.state.clock,
    );
    if (!processed.ok) throw new Error('grading did not process');
    const budget = flowerEnterpriseBudget(processed.state, 'cut_flowers');
    if (budget === null) throw new Error('missing budget');
    expect(budget.postharvestCents).toBeGreaterThan(0);
    expect(budget.gradingValueCents).toBeGreaterThan(0);
    expect(budget.marginCents).toBe(
      budget.revenueCents + budget.gradingValueCents - budget.costCents,
    );
    const postharvestLine = budget.costStack.find(
      (line) => line.line === 'postharvest',
    );
    expect(postharvestLine?.ledgerPostingIds.length).toBeGreaterThan(0);
  });
});

describe('FBE-07 cutter hire is part of the cost stack', () => {
  test('a flower_cutter lease posting is attributed to the cutter line', () => {
    const state = flowerState([]);
    const leased: FarmState = {
      ...state,
      ledger: {
        ...state.ledger,
        postings: [
          ...state.ledger.postings,
          {
            id: 'P-LEASE-CUTTER',
            day: state.clock.day,
            phase: state.clock.phase,
            tick: state.clock.ticks,
            memo: 'Equipment lease flower_cutter (month 1/12)',
            entries: [
              { accountId: 'rent', direction: 'debit', amountCents: 19_000 },
              { accountId: 'cash', direction: 'credit', amountCents: 19_000 },
            ],
          },
        ],
      },
    };
    const budget = flowerEnterpriseBudget(leased, 'cut_flowers');
    expect(budget?.cutterCents).toBe(19_000);
    expect(
      budget?.costStack.find((line) => line.line === 'cutter')
        ?.ledgerPostingIds,
    ).toContain('P-LEASE-CUTTER');
  });
});
