/** Enhanced dairy replacement pricing: persisted lactation is the authority. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  dairyReplacementValuation,
  purchaseLactationDay,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';

// @lat: [[unit-engine#Engine unit tests#enh-dairy-cull]]
const catalog = await loadCatalogBundle();

const DAIRY_CATALOG_PRICE_CENTS = 200_000;

interface BuyData {
  readonly herdId: string;
  readonly head: number;
  readonly pricePerHead: number;
  readonly costCents: number;
  readonly totalCostCents: number;
  readonly lactationDay: number;
  readonly ignoredArgs?: readonly string[];
  readonly lactationPremiumCents?: number;
  readonly lactationPremiumPerHeadCents?: number;
}

/** One dairy herd carrying the persisted productive state under test. */
function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-DAIRY',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: DAIRY_CATALOG_PRICE_CENTS * 10,
    healthPct: 100,
    scc: 100,
    lactationDay: 120,
    ...overrides,
  };
}

/** Starting state with one persisted dairy herd instead of the opening flock. */
function stateWithDairy(overrides: Partial<HerdState> = {}): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    livestock: [
      ...base.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
      dairyHerd(overrides),
    ],
  };
}

/** Starting state with no dairy herd, so a purchase creates the first one. */
function stateWithoutDairy(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    livestock: base.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
  };
}

describe('dairy replacement valuation', () => {
  test('prices persisted lactation above the fresh heifer', () => {
    const heifer = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: { lactationDay: 0 },
    });
    const milker = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: { lactationDay: 120, healthPct: 100, scc: 100 },
    });
    expect(heifer.premiumCentsPerHead).toBe(0);
    expect(heifer.valueCentsPerHead).toBe(DAIRY_CATALOG_PRICE_CENTS);
    expect(milker.premiumCentsPerHead).toBeGreaterThan(0);
    expect(milker.valueCentsPerHead).toBeGreaterThan(heifer.valueCentsPerHead);
    expect(milker.milkKgPerDay).toBeGreaterThan(0);
  });

  test('a lactation day without a lactating claim is not accepted', () => {
    expect(
      purchaseLactationDay({ speciesId: 'dairy_cow', lactationDay: 120 }),
    ).toBe(0);
    expect(
      purchaseLactationDay({
        speciesId: 'dairy_cow',
        lactating: true,
        lactationDay: 120,
      }),
    ).toBe(120);
  });

  test('caller lactation claims are echoed and never price the animal', () => {
    const claimed = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      callerLactating: true,
      callerLactationDay: 120,
    });
    expect(claimed.lactationDay).toBe(0);
    expect(claimed.premiumCentsPerHead).toBe(0);
    expect(claimed.ignoredArgs).toEqual(['lactating', 'lactationDay']);

    const persisted = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: { lactationDay: 150, healthPct: 100, scc: 100 },
      callerLactating: false,
      callerLactationDay: 0,
    });
    expect(persisted.lactationDay).toBe(150);
    expect(persisted.premiumCentsPerHead).toBeGreaterThan(0);
  });

  test('poor udder health, low health or age lower the cow price', () => {
    const state = { lactationDay: 120, healthPct: 100, scc: 100 };
    const healthy = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: state,
    });
    const highScc = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: { ...state, scc: 500, mastitis: 3 },
    });
    const poorHealth = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: { ...state, healthPct: 40 },
    });
    const aged = dairyReplacementValuation({
      basePriceCentsPerHead: DAIRY_CATALOG_PRICE_CENTS,
      persisted: { ...state, daysSinceBirth: 3_600 },
    });
    expect(highScc.premiumCentsPerHead).toBeLessThan(
      healthy.premiumCentsPerHead,
    );
    expect(poorHealth.premiumCentsPerHead).toBeLessThan(
      healthy.premiumCentsPerHead,
    );
    expect(aged.premiumCentsPerHead).toBeLessThan(healthy.premiumCentsPerHead);
  });
});

describe('dairy replacement purchase', () => {
  test('a first dairy herd can be bought lactating at a priced lactation premium', () => {
    const state = stateWithoutDairy();
    const claimed = buyLivestock(
      state,
      {
        speciesId: 'dairy_cow',
        head: 6,
        lactating: true,
        lactationDay: 120,
      },
      { catalog },
    );
    const open = buyLivestock(
      state,
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    expect(claimed.code).toBe('OK');
    expect(open.code).toBe('OK');
    const claimedData = claimed.data as BuyData;
    const openData = open.data as BuyData;
    expect(claimedData.lactationDay).toBe(120);
    expect(claimedData.ignoredArgs).toBeUndefined();
    expect(claimedData.lactationPremiumCents).toBeGreaterThan(0);
    expect(claimedData.totalCostCents).toBeGreaterThan(openData.totalCostCents);
    expect(
      claimed.state.livestock.find((herd) => herd.id === claimedData.herdId)
        ?.lactationDay ?? 0,
    ).toBe(120);
  });

  test('head added to a lactating herd is priced from persisted state', () => {
    const state = stateWithDairy({ lactationDay: 120 });
    const before = state.livestock.find((herd) => herd.id === 'H-DAIRY');
    if (before === undefined) throw new Error('missing dairy herd');
    const cashBefore = state.finance.cashCents;
    const bought = buyLivestock(
      state,
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const data = bought.data as BuyData;
    expect(data.lactationPremiumCents).toBeGreaterThan(0);
    expect(data.pricePerHead).toBeGreaterThan(DAIRY_CATALOG_PRICE_CENTS);
    const herd = bought.state.livestock.find(
      (candidate) => candidate.id === data.herdId,
    );
    expect(herd?.lactationDay).toBe(120);
    expect(herd?.valueCents).toBe(before.valueCents + data.costCents);
    expect(bought.state.finance.cashCents).toBe(
      cashBefore - data.totalCostCents,
    );
    expect(accountBalanceCents(bought.state.ledger, 'livestock')).toBe(
      accountBalanceCents(state.ledger, 'livestock') + data.costCents,
    );
  });

  test('a caller day-0 claim cannot reprice a lactating cow', () => {
    const state = stateWithDairy({ lactationDay: 180 });
    const unclaimed = buyLivestock(
      state,
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    const zeroClaim = buyLivestock(
      state,
      {
        speciesId: 'dairy_cow',
        head: 6,
        lactating: false,
        lactationDay: 0,
      },
      { catalog },
    );
    expect(unclaimed.code).toBe('OK');
    expect(zeroClaim.code).toBe('OK');
    const baseline = unclaimed.data as BuyData;
    const claimed = zeroClaim.data as BuyData;
    expect(claimed.lactationPremiumCents).toBe(baseline.lactationPremiumCents);
    expect(claimed.pricePerHead).toBe(baseline.pricePerHead);
    expect(claimed.ignoredArgs).toEqual(
      expect.arrayContaining(['lactating', 'lactationDay']),
    );
    expect(
      zeroClaim.state.livestock.find((herd) => herd.id === claimed.herdId)
        ?.lactationDay,
    ).toBe(180);
    expect(claimed.pricePerHead).toBeGreaterThan(DAIRY_CATALOG_PRICE_CENTS);
  });

  test('an open herd purchase stays at catalog price with day 0', () => {
    const open = buyLivestock(
      stateWithoutDairy(),
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    expect(open.code).toBe('OK');
    const data = open.data as BuyData;
    expect(data.pricePerHead).toBe(DAIRY_CATALOG_PRICE_CENTS);
    expect(data.lactationDay).toBe(0);
    expect(data.lactationPremiumCents).toBeUndefined();
  });
});
