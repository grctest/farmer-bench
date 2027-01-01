/** Entity readiness — mineral-mix / sheep-mineral species safety (MIN-01..MIN-05). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  assessCopperPoisoning,
  assessCopperRisk,
  MAX_COPPER_DOSE_STAMPS,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import { registerFeedCompositionFromCatalog } from '../../../src/farmbench/engine/livestock-ration.ts';
import { livestockSaleEnablingTool } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();

const CATTLE_LOT = 'T-cattle-mineral';
const SHEEP_LOT = 'T-sheep-mineral';

function stocked(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: CATTLE_LOT,
        productId: 'mineral-mix',
        quantity: 100,
        unit: 'kg',
        valueCents: 20_000,
      },
      {
        id: SHEEP_LOT,
        productId: 'sheep-mineral',
        quantity: 100,
        unit: 'kg',
        valueCents: 24_000,
      },
    ],
  };
}

function buySheep(head: number): FarmState {
  const bought = buyLivestock(
    stocked(buildStartingState(catalog)),
    { speciesId: 'sheep', head },
    { catalog },
  );
  expect(bought.code).toBe('OK');
  return bought.state;
}

function sheepHerd(state: FarmState): HerdState {
  const herd = state.livestock.find(
    (candidate) => candidate.speciesId === 'sheep',
  );
  if (herd === undefined) throw new Error('missing sheep herd');
  return herd;
}

function dose(
  state: FarmState,
  herdId: string,
  lotId: string,
  quantityKg: number,
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    { action: 'minerals', herdId, inventoryLotId: lotId, quantityKg },
    { catalog },
  );
}

describe('MIN-01 same-day copper dose is stamped at most once', () => {
  test('a second minerals call on the same day does not poison or bill again', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const first = dose(base, herd.id, CATTLE_LOT, 4);
    expect(first.code).toBe('COPPER_TOXICITY');
    const afterFirst = first.state.livestock.find((h) => h.id === herd.id);
    if (afterFirst === undefined) throw new Error('missing herd');
    const cashAfterFirst = first.state.finance.cashCents;
    expect(afterFirst.copperDoseStamps).toHaveLength(1);

    const second = dose(first.state, herd.id, CATTLE_LOT, 4);
    expect(second.code).toBe('OK');
    expect(
      (second.data as { copperAlreadyDosed?: boolean }).copperAlreadyDosed,
    ).toBe(true);
    const afterSecond = second.state.livestock.find((h) => h.id === herd.id);
    if (afterSecond === undefined) throw new Error('missing herd');
    expect(afterSecond.head).toBe(afterFirst.head);
    // The supplement credit may lift health by +0.5, but the poisoning penalty
    // must not be charged a second time.
    expect(afterSecond.healthPct ?? 0).toBeGreaterThanOrEqual(
      afterFirst.healthPct ?? 0,
    );
    expect(second.state.finance.cashCents).toBe(cashAfterFirst);
    expect(afterSecond.copperDoseStamps).toHaveLength(1);
  });

  test('doses on consecutive days both apply and stamps lengthen', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const day1 = dose(base, herd.id, CATTLE_LOT, 4);
    expect(day1.code).toBe('COPPER_TOXICITY');
    const nextDay: FarmState = {
      ...day1.state,
      clock: { ...day1.state.clock, day: day1.state.clock.day + 1 },
    };
    const day2 = dose(nextDay, herd.id, CATTLE_LOT, 4);
    expect(day2.code).toBe('COPPER_TOXICITY');
    const after = day2.state.livestock.find((h) => h.id === herd.id);
    expect(after?.copperDoseStamps?.length).toBe(2);
    expect(MAX_COPPER_DOSE_STAMPS).toBe(16);
  });
});

describe('MIN-02 copper deaths post a livestock write-off', () => {
  test('positive: value removed by deaths is derecognized in the ledger', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const before = herd.valueCents;
    const result = dose(base, herd.id, CATTLE_LOT, 4);
    expect(result.code).toBe('COPPER_TOXICITY');
    const after = result.state.livestock.find((h) => h.id === herd.id);
    if (after === undefined) throw new Error('missing herd');
    const removed = before - after.valueCents;
    expect(removed).toBeGreaterThan(0);
    const writeOffPosting = result.state.ledger.postings.find((posting) =>
      posting.memo.startsWith('Copper mortality write-off'),
    );
    expect(writeOffPosting).toBeDefined();
    const lossDebit = writeOffPosting?.entries
      .filter(
        (entry) => entry.accountId === 'losses' && entry.direction === 'debit',
      )
      .reduce((total, entry) => total + entry.amountCents, 0);
    expect(lossDebit).toBe(removed);
  });

  test('negative: a clean sheep-mineral dose posts no write-off', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const result = dose(base, herd.id, SHEEP_LOT, 4);
    expect(result.code).toBe('OK');
    const writeOffPosting = result.state.ledger.postings.find((posting) =>
      posting.memo.startsWith('Copper mortality write-off'),
    );
    expect(writeOffPosting).toBeUndefined();
  });
});

describe('MIN-03 feed copper composition is catalog-owned', () => {
  test('the shipped catalog publishes copper level and species scope', () => {
    const cattleMineral = catalog.products.products.find(
      (product) => product.id === 'mineral-mix',
    );
    const sheepMineral = catalog.products.products.find(
      (product) => product.id === 'sheep-mineral',
    );
    expect(cattleMineral?.copper_mg_per_kg).toBe(160);
    expect(cattleMineral?.species_scope).toContain('beef_cow_calf');
    expect(sheepMineral?.copper_mg_per_kg).toBe(0);
    expect(sheepMineral?.species_scope).toEqual(['sheep']);
  });

  test('a catalog override to 0 mg/kg makes the cattle bag clean for sheep', () => {
    const overridden = catalog.products.products.map((product) =>
      product.id === 'mineral-mix'
        ? { ...product, copper_mg_per_kg: 0 }
        : product,
    );
    registerFeedCompositionFromCatalog(overridden);
    try {
      const assessment = assessCopperPoisoning({
        speciesId: 'sheep',
        productId: 'mineral-mix',
        quantityKg: 4,
        head: 10,
      });
      expect(assessment.poisoned).toBe(false);
      const risk = assessCopperRisk({
        speciesId: 'sheep',
        productId: 'mineral-mix',
        quantityKg: 4,
        head: 10,
      });
      expect(risk.band).toBe('none');
    } finally {
      registerFeedCompositionFromCatalog(catalog.products.products);
    }
  });
});

describe('MIN-04 mineral consumption posts a feed expense', () => {
  test('feed debit and inventory credit match the consumed lot value', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const feedBefore = accountBalanceCents(base.ledger, 'feed');
    const inventoryBefore = accountBalanceCents(base.ledger, 'inventory');
    const cashBefore = base.finance.cashCents;
    const result = dose(base, herd.id, SHEEP_LOT, 4);
    expect(result.code).toBe('OK');
    // 4 kg of a 100 kg / 24,000 c sheep-mineral lot is 960 c of feed expense.
    expect(accountBalanceCents(result.state.ledger, 'feed') - feedBefore).toBe(
      960,
    );
    expect(
      inventoryBefore - accountBalanceCents(result.state.ledger, 'inventory'),
    ).toBe(960);
    expect(result.state.finance.cashCents).toBe(cashBefore);
  });

  test('a rejected over-quantity call posts nothing', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const feedBefore = accountBalanceCents(base.ledger, 'feed');
    const result = dose(base, herd.id, SHEEP_LOT, 500);
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(accountBalanceCents(result.state.ledger, 'feed')).toBe(feedBefore);
  });
});

describe('MIN-05 withdrawal refusal names the food-safety status read', () => {
  test('withdrawal codes resolve to get_food_safety_status', () => {
    expect(livestockSaleEnablingTool('WITHDRAWAL_ACTIVE')).toBe(
      'get_food_safety_status',
    );
    expect(livestockSaleEnablingTool('WITHDRAWAL_BLOCKED')).toBe(
      'get_food_safety_status',
    );
    expect(livestockSaleEnablingTool('COHORT_MIXED_WITHDRAWAL')).toBe(
      'get_food_safety_status',
    );
    expect(livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE')).toBe(
      'husbandry_task action:dispose',
    );
  });
});
