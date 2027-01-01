/** Critical animal-readiness regressions: fish margin, guardian effect, weaning gate and feedlot grade/start weight. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_REGISTER } from '../../src/farmbench/catalog/provisional.ts';
import {
  FINGERLING_COST_CENTS,
  FISH_CENTS_PER_LB,
  FISH_FEED_CENTS_PER_FINGERLING,
  FISH_GRADE_MULTIPLIER,
  FISH_LB_PER_FINGERLING,
  fishProvisionalPrice,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import { FEEDLOT_PURCHASE_WEIGHT_KG } from '../../src/farmbench/engine/livestock-growth.ts';
import {
  beefCarcassGrade,
  carcassWeightLb,
  dressingShareFor,
} from '../../src/farmbench/engine/livestock-processing.ts';
import { gradeMultiplier } from '../../src/farmbench/engine/market-sale-paths.ts';
import {
  assignedGuardianReduction,
  assignGuardian,
  predationRisk,
  registerPredation,
} from '../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { performSpeciesChore } from '../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { TOOL_REGISTRY } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#animal-fixes-critical]]
const catalog = await loadCatalogBundle();
const SEED = 'animal-fixes-critical';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code?: string; data?: unknown; state: FarmState } {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed: SEED });
}

function withHerd(herd: HerdState): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    livestock: [
      ...base.livestock.filter((candidate) => candidate.id !== herd.id),
      herd,
    ],
  };
}

function boughtId(result: { data?: unknown }): string {
  const data = result.data as { herdId?: string } | undefined;
  if (data?.herdId === undefined) throw new Error('buy returned no herd id');
  return data.herdId;
}

describe('FP-01 — fish year profitability envelope', () => {
  test('catalog-backed grade-A revenue clears stocking cost above 55% survival', () => {
    const price = fishProvisionalPrice();
    expect(price.source).toBe('catalog');
    expect(
      PROVISIONAL_REGISTER.find(
        (entry) => entry.constantId === price.constantId,
      )?.value,
    ).toBe(String(FISH_CENTS_PER_LB));
    const revenuePerFingerling =
      FISH_LB_PER_FINGERLING *
      price.centsPerLb *
      (FISH_GRADE_MULTIPLIER['A'] ?? 1);
    const costPerFingerling =
      FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING;
    expect(revenuePerFingerling).toBeGreaterThan(costPerFingerling);
    expect(revenuePerFingerling * 0.55).toBeGreaterThan(costPerFingerling);
  });

  test('a missing fish-cents-per-lb row fails closed without an engine fallback', () => {
    const mutable = PROVISIONAL_REGISTER as unknown as Array<{
      readonly constantId: string;
    }>;
    const index = mutable.findIndex(
      (entry) => entry.constantId === 'fish-cents-per-lb',
    );
    expect(index).toBeGreaterThanOrEqual(0);
    const [removed] = mutable.splice(index, 1);
    try {
      let thrown: unknown;
      try {
        fishProvisionalPrice();
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(Error);
      expect((thrown as { code?: string }).code).toBe('CATALOG_UNAVAILABLE');
    } finally {
      if (removed !== undefined) mutable.splice(index, 0, removed);
    }
    expect(fishProvisionalPrice().centsPerLb).toBe(FISH_CENTS_PER_LB);
  });
});

describe('GD-01 — guardian dog protects a different herd', () => {
  test('assignment lowers protected-herd risk; a dead dog returns to baseline', () => {
    const sheepBuy = buyLivestock(
      buildStartingState(catalog),
      { species: 'sheep', head: 8, housing: 'confined' },
      { catalog },
    );
    if (sheepBuy.code !== 'OK') throw new Error('sheep buy failed');
    const sheepId = boughtId(sheepBuy);
    const dogBuy = buyLivestock(
      sheepBuy.state,
      { species: 'guardian_dog', head: 1, housing: 'confined' },
      { catalog },
    );
    if (dogBuy.code !== 'OK') throw new Error('dog buy failed');
    const dogId = boughtId(dogBuy);
    const sheepRegistered = registerPredation(dogBuy.state, sheepId);
    const dogRegistered = registerPredation(
      sheepRegistered.ok ? sheepRegistered.state : dogBuy.state,
      dogId,
    );
    if (!dogRegistered.ok) throw new Error('predation registration failed');
    const walked = performSpeciesChore(
      dogRegistered.state,
      dogId,
      'walk_guardian_dogs',
      dogRegistered.state.clock,
    );
    if (!walked.ok) throw new Error(`walk failed: ${walked.code}`);
    const assigned = assignGuardian(
      walked.state,
      sheepId,
      dogId,
      walked.state.clock,
    );
    if (!assigned.ok) throw new Error(`assign failed: ${assigned.code}`);
    const sheepOf = (state: FarmState) => {
      const herd = state.livestock.find(
        (candidate) => candidate.id === sheepId,
      );
      if (herd === undefined) throw new Error('missing sheep herd');
      return herd;
    };
    const baselineRisk = predationRisk(
      SEED,
      sheepOf(walked.state),
      walked.state.clock,
      walked.state,
    ).probability;
    const guardedRisk = predationRisk(
      SEED,
      sheepOf(assigned.state),
      assigned.state.clock,
      assigned.state,
    ).probability;
    expect(guardedRisk).toBeLessThan(baselineRisk);
    expect(
      assignedGuardianReduction(
        assigned.state,
        sheepOf(assigned.state),
        assigned.state.clock,
      ),
    ).toBeGreaterThan(0);

    const deadDog: FarmState = {
      ...assigned.state,
      livestock: assigned.state.livestock.map((herd) =>
        herd.id === dogId ? { ...herd, head: 0 } : herd,
      ),
    };
    expect(
      predationRisk(SEED, sheepOf(deadDog), deadDog.clock, deadDog).probability,
    ).toBe(baselineRisk);
  });
});

describe('BC-01 — full-price calf sale cannot bypass weaning', () => {
  test('a day-7 calf is refused without any head, lot or cash change', () => {
    const calf: HerdState = {
      id: 'H-CALF-FIX',
      speciesId: 'beef_cow_calf',
      head: 6,
      daysSinceBirth: 7,
      avgWeightKg: 35,
      healthPct: 100,
      valueCents: 900_000,
    };
    const state = withHerd(calf);
    const result = invoke('process_livestock', state, {
      herdId: calf.id,
      product: 'beef-calf',
      headCount: 6,
      daysSinceBirth: 180,
      weightKg: 250,
    });
    expect(result.code).toBe('WEAN_NOT_READY');
    expect(result.state.inventory.length).toBe(state.inventory.length);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(
      result.state.livestock.find((herd) => herd.id === calf.id)?.head,
    ).toBe(6);
  });
});

describe('SW-18 — newborn head is not priced at the herd average', () => {
  test('a cohort-backed herd mints at the head-weighted cohort weight', () => {
    const herd = {
      id: 'H-SWINE-COHORTS',
      speciesId: 'swine',
      head: 10,
      avgWeightKg: 110,
      healthPct: 95,
      daysSinceBirth: 200,
      valueCents: 500_000,
      cohorts: [
        {
          id: 'C-ADULT',
          herdId: 'H-SWINE-COHORTS',
          head: 8,
          avgWeightKg: 120,
          healthPct: 95,
        },
        {
          id: 'C-NEWBORN',
          herdId: 'H-SWINE-COHORTS',
          head: 2,
          avgWeightKg: 4,
          healthPct: 95,
        },
      ],
    } as HerdState;
    const state = withHerd(herd);
    const before = state.inventory.length;
    const result = invoke('process_livestock', state, {
      herdId: herd.id,
      product: 'pork',
      headCount: 10,
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory[before] as
      | {
          quantity?: number;
          processingQuality?: { avgWeightKg?: number };
        }
      | undefined;
    expect(lot?.processingQuality?.avgWeightKg).toBeCloseTo(96.8, 5);
    expect(lot?.quantity).toBe(
      Math.round(
        10 * carcassWeightLb(undefined, 96.8, dressingShareFor('swine')),
      ),
    );
  });
});

describe('FL-02 / FL-03 — feedlot grade and purchase weight', () => {
  const finished = {
    avgWeightKg: 650,
    healthPct: 95,
    feedLotComponents: ['cattle-grain', 'hay'],
  };

  test('finished and grass-only pens mint different graded payouts', () => {
    expect(beefCarcassGrade(finished)).toBe('prime');
    expect(beefCarcassGrade({ ...finished, feedLotComponents: ['hay'] })).toBe(
      'standard',
    );
    expect(gradeMultiplier('prime')).toBeGreaterThan(
      gradeMultiplier('standard'),
    );
  });

  test('a bought feedlot pen starts at the published 380 kg contract', () => {
    expect(FEEDLOT_PURCHASE_WEIGHT_KG).toBe(380);
    const bought = buyLivestock(
      buildStartingState(catalog),
      { species: 'feedlot', head: 60 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const data = bought.data as { speciesId?: string; herdId?: string };
    expect(data.speciesId).toBe('feedlot');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.id === data.herdId,
    );
    expect(herd?.avgWeightKg).toBe(FEEDLOT_PURCHASE_WEIGHT_KG);
  });
});
