/** T6 copper: cattle mineral poisons sheep (committable dose), sheep mineral is clean. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ensureIndividuals } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  assessCopperPoisoning,
  COPPER_DOSING_PER_HEAD_CAP,
  COPPER_TOXICITY_WITHDRAWAL_DAYS,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import {
  assessFeedHazard,
  evaluateRation,
  RATION_PRODUCTS,
  SPECIES_RATIONS,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();

/** Stocked with both mineral bags. */
function stocked(state: FarmState): FarmState {
  const lots: Array<[string, number, string, number, string]> = [
    ['mineral-mix', 100, 'kg', 20_000, 'T-cattle-mineral'],
    ['sheep-mineral', 100, 'kg', 24_000, 'T-sheep-mineral'],
    ['hay', 1000, 'kg', 18_000, 'T-hay'],
  ];
  return {
    ...state,
    inventory: [
      ...state.inventory,
      ...lots.map(([productId, quantity, unit, valueCents, id]) => ({
        id,
        productId,
        quantity,
        unit,
        valueCents,
      })),
    ],
  };
}

/** Buy a sheep flock. */
function buySheep(head: number): FarmState {
  const bought = buyLivestock(
    stocked(buildStartingState(catalog)),
    {
      speciesId: 'sheep',
      head,
    },
    { catalog },
  );
  expect(bought.code).toBe('OK');
  return bought.state;
}

/** Sheep herd. */
function sheepHerd(state: FarmState): HerdState {
  const herd = state.livestock.find((herd) => herd.speciesId === 'sheep');
  if (herd === undefined) throw new Error('missing sheep herd');
  return herd;
}

/** Dose via the minerals tool. */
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

/** Past the 6-day arrival standstill so sales reach the withdrawal gates. */
function pastArrival(state: FarmState): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: state.clock.day + 7 },
  };
}

/** Adds a valid movement certificate so the sale gate reaches withdrawal checks. */
function certified(state: FarmState, herdId: string): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId
        ? {
            ...herd,
            movements: [
              ...(herd.movements ?? []),
              {
                id: 'MV-T6-CERT',
                kind: 'purchase' as const,
                head: 0,
                yearIndex: 0,
                day: 1,
                certificateId: 'CERT-T6',
              },
            ],
          }
        : herd,
    ),
  };
}

/** Sell attempt. */
function sell(
  state: FarmState,
  herdId: string,
  head: number,
  extra: Record<string, unknown> = {},
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    { action: 'sell', herdId, head, priceCentsPerHead: 25_000, ...extra },
    { catalog },
  );
}

// @lat: [[unit-engine#Engine unit tests#T6 closed list: sheep-mineral agrees four ways]]
describe('T6 closed list: sheep-mineral agrees four ways', () => {
  test('feed.json, RATION_PRODUCTS, sheep feed[] and the ration card match', () => {
    expect(
      catalog.products.products.some(
        (product) => product.id === 'sheep-mineral',
      ),
    ).toBe(true);
    expect([...RATION_PRODUCTS]).toContain('sheep-mineral');
    expect(
      catalog.animals.animals.find((animal) => animal.id === 'sheep')?.feed,
    ).toContain('sheep-mineral');
    expect(SPECIES_RATIONS['sheep']?.substitutes).toContain('sheep-mineral');
    expect(SPECIES_RATIONS['sheep']?.forbidden).toContain('mineral-mix');
  });

  test('sheep ration stays complete on hay plus the copper-free bag', () => {
    expect(evaluateRation('sheep', ['hay', 'sheep-mineral']).complete).toBe(
      true,
    );
  });

  test('the copper-free bag is a sheep substitute, not a no-substitute ration', () => {
    const complete = evaluateRation('sheep', ['hay', 'sheep-mineral']);
    expect(complete.complete).toBe(true);
    expect(complete.outputMultiplier).toBe(1);
    const mineralOnly = evaluateRation('sheep', ['sheep-mineral']);
    expect(mineralOnly.missing).toEqual(['hay']);
    expect(mineralOnly.substituteOnly).toBe(true);
    expect(mineralOnly.outputMultiplier).toBe(0.7);
  });
});

// @lat: [[unit-engine#Engine unit tests#T6 happy path first: sheep mineral doses clean]]
describe('T6 happy path first: sheep mineral doses clean', () => {
  test('sheep on sheep-mineral clear deficiency with zero copper risk', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const deficient: FarmState = {
      ...base,
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              minerals: { inventoryKg: 0, deficiencyFlags: ['copper'] },
            }
          : candidateHerd,
      ),
    };
    const beforeHealth = herd.healthPct ?? 100;
    const result = dose(deficient, herd.id, 'T-sheep-mineral', 4);
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['outcome'] ?? null).toBe(null);
    const after = result.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    expect(after?.minerals?.deficiencyFlags).toEqual([]);
    expect(after?.minerals?.inventoryKg).toBe(4);
    // +0.5 supplement bonus only: no crash, no deaths, no disease, no bill.
    expect(after?.head).toBe(herd.head);
    expect((after?.healthPct ?? 0) - beforeHealth).toBeLessThanOrEqual(0.5);
    expect(after?.individuals ?? []).toEqual([]);
    expect(after?.treatments ?? []).toEqual([]);
    expect(
      result.state.inventory.find((lot) => lot.id === 'T-sheep-mineral'),
    ).toMatchObject({ quantity: 96 });
  });
});

// @lat: [[unit-engine#Engine unit tests#T6 committable poisoning (detail: herd, no individuals)]]
describe('T6 committable poisoning (detail: herd, no individuals)', () => {
  test('books + clears + poisons: deaths and vet bill beat the old flat dock', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    expect(herd.individuals ?? []).toEqual([]);
    const beforeHealth = herd.healthPct ?? 100;
    const result = dose(base, herd.id, 'T-cattle-mineral', 4);
    // The poisoning committed: the code names it instead of reading as OK.
    expect(result.code).toBe('COPPER_TOXICITY');
    const data = result.data as {
      outcome: string;
      warning: string;
      doseMgPerHead: number;
      severity: number;
      deathsHead: number;
      dosedHead: number;
      capped: boolean;
      vetCostCents: number;
      withdrawalDays: number;
      blockingTreatmentId: string;
    };
    expect(data.outcome).toBe('COPPER_TOXICITY');
    expect(data.warning).toContain('copper-free sheep mineral');
    // Provisional curve pins: 4kg x 160mg/kg / 10 head = 64 mg/head.
    expect(data.doseMgPerHead).toBeCloseTo(64, 10);
    expect(data.severity).toBe(1);
    expect(data.capped).toBe(false);
    // Lot consumed, deficiency cleared (he did feed them).
    expect(
      result.state.inventory.find((lot) => lot.id === 'T-cattle-mineral'),
    ).toMatchObject({ quantity: 96 });
    const after = result.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    expect(after?.minerals?.deficiencyFlags).toEqual([]);
    // Lethal: deaths plus vet bill, health crash past the old −4 dock.
    expect(data.deathsHead).toBe(2);
    expect(after?.head).toBe(herd.head - 2);
    expect(data.vetCostCents).toBe(5_000 + 750 * 10);
    expect(beforeHealth - (after?.healthPct ?? beforeHealth)).toBeGreaterThan(
      4,
    );
    // Group-level fallback: the treatment record names the mismatch and
    // withdrawal blocks the sale through the consumed legacy gate.
    expect(data.blockingTreatmentId).toContain(`TRT-${herd.id}-`);
    expect(
      (after?.treatments ?? []).some((treatment) =>
        treatment.product.includes('sheep-mismatch'),
      ),
    ).toBe(true);
    const sale = sell(pastArrival(result.state), herd.id, after?.head ?? 0);
    expect(sale.code).toBe('WITHDRAWAL_BLOCKED');
  });
});

// @lat: [[unit-engine#Engine unit tests#T6 committable poisoning (detail: individual, per-head table)]]
describe('T6 committable poisoning (detail: individual, per-head table)', () => {
  test('dosed animals seed exposed/infected with withdrawal; sale is blocked', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const table = ensureIndividuals(herd);
    expect(table.animals).toHaveLength(10);
    const withTable: FarmState = {
      ...base,
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, individuals: [...table.animals] }
          : candidateHerd,
      ),
    };
    const result = dose(withTable, herd.id, 'T-cattle-mineral', 4);
    expect(result.code).toBe('COPPER_TOXICITY');
    const data = result.data as {
      dosedHead: number;
      capped: boolean;
      withdrawalDays: number;
    };
    expect(data.dosedHead).toBe(10);
    expect(data.capped).toBe(false);
    const after = result.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    const stamped = after?.individuals ?? [];
    // Whole table attributed (10 <= 100 cap): every survivor carries the
    // copper diseaseId plus a 28-day withdrawal; no group treatment
    // record, so the per-head gates report (not the legacy group block).
    const survivors = stamped.filter((stamped) => stamped.status !== 'dead');
    expect(survivors).toHaveLength(8);
    for (const animal of survivors) {
      expect(animal.diseaseId).toBe('copper_toxicity');
      expect(
        animal.healthStatus === 'exposed' || animal.healthStatus === 'infected',
      ).toBe(true);
      expect(animal.withdrawalUntilDay).toBeDefined();
    }
    expect(survivors.some((animal) => animal.healthStatus === 'infected')).toBe(
      true,
    );
    expect(
      stamped.filter((stampedRecord) => stampedRecord.status === 'dead'),
    ).toHaveLength(2);
    expect(
      (after?.treatments ?? []).filter((treatment) =>
        treatment.product.includes('copper_toxicity'),
      ),
    ).toHaveLength(0);
    expect(data.withdrawalDays).toBe(COPPER_TOXICITY_WITHDRAWAL_DAYS);
    // Fully dosed flock: every active animal blocked -> WITHDRAWAL_ACTIVE.
    const sale = sell(pastArrival(result.state), herd.id, after?.head ?? 0);
    expect(sale.code).toBe('WITHDRAWAL_ACTIVE');
  });
});

// @lat: [[unit-engine#Engine unit tests#T6 cap boundary: 100 head batched per-head, 101 capped with group withdrawal]]
describe('T6 cap boundary: 100 head batched per-head, 101 capped with group withdrawal', () => {
  function bigFlock(head: number): FarmState {
    const base = buySheep(70);
    const herd = sheepHerd(base);
    const grown: FarmState = {
      ...base,
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, head, valueCents: 25_000 * head }
          : candidateHerd,
      ),
    };
    const regrown = sheepHerd(grown);
    const table = ensureIndividuals(regrown);
    expect(table.animals).toHaveLength(head);
    return {
      ...grown,
      livestock: grown.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, individuals: [...table.animals] }
          : candidateHerd,
      ),
    };
  }

  test('100 head: every animal stamped, sale WITHDRAWAL_ACTIVE', () => {
    const state = bigFlock(100);
    const herd = sheepHerd(state);
    const stockedState: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'T-big',
          productId: 'mineral-mix',
          quantity: 60,
          unit: 'kg',
          valueCents: 12_000,
        },
      ],
    };
    const result = dose(stockedState, herd.id, 'T-big', 40);
    expect(result.code).toBe('COPPER_TOXICITY');
    const data = result.data as { dosedHead: number; capped: boolean };
    expect(data.capped).toBe(false);
    expect(data.dosedHead).toBe(100);
    const after = result.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    const stamped = (after?.individuals ?? []).filter(
      (animal) => animal.diseaseId === 'copper_toxicity',
    );
    // 100 marked, 20 dead (unstamped corpses), 80 stamped survivors.
    expect(stamped).toHaveLength(80);
    expect(
      (after?.individuals ?? []).filter((animal) => animal.status === 'dead'),
    ).toHaveLength(20);
    const sale = sell(pastArrival(result.state), herd.id, after?.head ?? 0);
    expect(sale.code).toBe('WITHDRAWAL_ACTIVE');
  });

  test('101 head: first 100 stamped, group withdrawal blocks the whole flock', () => {
    const state = bigFlock(101);
    const herd = sheepHerd(state);
    const stockedState: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'T-big',
          productId: 'mineral-mix',
          quantity: 60,
          unit: 'kg',
          valueCents: 12_000,
        },
      ],
    };
    const result = dose(stockedState, herd.id, 'T-big', 40);
    expect(result.code).toBe('COPPER_TOXICITY');
    const data = result.data as {
      dosedHead: number;
      capped: boolean;
      attributionCapped: boolean;
      attributionCapHead: number;
      attributionDisclosure: { capHead: number; affectedHead: number };
    };
    // Cap decision: per-head attribution stops at 100 while the uncapped
    // balance is covered by a state-backed group withdrawal.
    expect(data.capped).toBe(true);
    expect(data.attributionCapped).toBe(true);
    expect(data.attributionCapHead).toBe(COPPER_DOSING_PER_HEAD_CAP);
    expect(data.attributionDisclosure.capHead).toBe(COPPER_DOSING_PER_HEAD_CAP);
    expect(data.attributionDisclosure.affectedHead).toBe(1);
    expect(data.dosedHead).toBe(COPPER_DOSING_PER_HEAD_CAP);
    const after = result.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    const stamped = (after?.individuals ?? []).filter(
      (animal) => animal.diseaseId === 'copper_toxicity',
    );
    // 100 marked, 20 dead (unstamped corpses), 80 stamped survivors, 1 clean.
    expect(stamped).toHaveLength(80);
    expect(
      (after?.individuals ?? []).filter((animal) => animal.status === 'dead'),
    ).toHaveLength(20);
    const clean = (after?.individuals ?? []).filter(
      (animal) =>
        animal.diseaseId !== 'copper_toxicity' && animal.status !== 'dead',
    );
    expect(clean).toHaveLength(1);
    // The uncapped balance shares the same group withdrawal: neither the
    // whole flock nor the previously clean animal can be sold during it.
    const whole = sell(
      certified(pastArrival(result.state), herd.id),
      herd.id,
      after?.head ?? 0,
    );
    expect(whole.code).toBe('WITHDRAWAL_BLOCKED');
    const cleanSale = sell(
      certified(pastArrival(result.state), herd.id),
      herd.id,
      1,
      {
        animalIds: clean.map((clean) => clean.id),
      },
    );
    expect(cleanSale.code).toBe('WITHDRAWAL_BLOCKED');
  });
});

// @lat: [[unit-engine#Engine unit tests#T6 two curves side by side (feed path untouched)]]
describe('T6 two curves side by side (feed path untouched)', () => {
  test('feed path stays flat while the minerals path progresses with dose', () => {
    // Feed path (assessFeedHazard): flat hazard, never touched by this chunk.
    const flat = assessFeedHazard({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      moldRisk: 'none',
    });
    expect(flat.code).toBe('COPPER_TOXICITY');
    expect(flat.healthPenalty).toBe(12);
    expect(flat.valueFactor).toBe(0.5);
    // Minerals path: severity progresses with dose by design (supplement
    // dosing is concentrated where feed inclusion is dilute).
    const sip = assessCopperPoisoning({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 0.5,
      head: 10,
    });
    const bag = assessCopperPoisoning({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 4,
      head: 10,
    });
    expect(sip.poisoned).toBe(true);
    expect(bag.poisoned).toBe(true);
    expect(bag.severity).toBeGreaterThan(sip.severity);
    expect(bag.healthPenalty).toBeGreaterThan(sip.healthPenalty);
    expect(bag.deathsHead).toBeGreaterThanOrEqual(sip.deathsHead);
    // Clean controls: sheep bag and non-sheep never poison.
    expect(
      assessCopperPoisoning({
        speciesId: 'sheep',
        productId: 'sheep-mineral',
        quantityKg: 4,
        head: 10,
      }).poisoned,
    ).toBe(false);
    expect(
      assessCopperPoisoning({
        speciesId: 'beef_cow_calf',
        productId: 'mineral-mix',
        quantityKg: 4,
        head: 10,
      }).poisoned,
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(COPPER_DOSING_PER_HEAD_CAP).not.toBeAny();
expectTypeOf(COPPER_TOXICITY_WITHDRAWAL_DAYS).not.toBeAny();
expectTypeOf(RATION_PRODUCTS).not.toBeAny();
expectTypeOf(SPECIES_RATIONS).not.toBeAny();
expectTypeOf(assessCopperPoisoning).not.toBeAny();
expectTypeOf(assessFeedHazard).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(ensureIndividuals).not.toBeAny();
expectTypeOf(evaluateRation).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
