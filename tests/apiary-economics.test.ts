import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  type ApiaryPollinationContract,
  createApiarySystem,
} from '../src/farmbench/engine/bees.ts';
import {
  BENEFICIAL_PROFILES,
  type BeneficialId,
  beneficialInputProductId,
  releaseBeneficials,
} from '../src/farmbench/engine/beneficials.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#apiary-economics]]
const catalog = await loadCatalogBundle();
const SEED = 'apiary-economics';

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function establish(state: FarmState): FarmState {
  const result = invoke('manage_bees', state, { action: 'establish' });
  expect(result.code).toBe('OK');
  return result.state;
}

describe('apiary economics: purchasable beneficial inputs', () => {
  test('every beneficial profile has a catalog-priced purchasable row', () => {
    const ids = (Object.keys(BENEFICIAL_PROFILES) as BeneficialId[]).map(
      beneficialInputProductId,
    );
    for (const id of ids) {
      const product = catalog.products.products.find(
        (candidate) => candidate.id === id,
      );
      expect(product, id).toBeDefined();
      expect(product?.category).toBe('bee_supply');
      expect(product?.base_price.unit).toBe('each');
      expect(product?.base_price.amount_cents).toBeGreaterThan(0);
    }
  });

  test('a catalog-backed lot is consumed by releaseBeneficials', () => {
    const id = beneficialInputProductId('lady_beetle');
    const product = catalog.products.products.find(
      (candidate) => candidate.id === id,
    );
    if (product === undefined) throw new Error('missing beneficial product');
    const state: FarmState = {
      ...buildStartingState(catalog),
      inventory: [
        {
          id: 'LOT-BEN-CATALOG',
          productId: product.id,
          quantity: 2,
          unit: product.base_price.unit,
          valueCents: product.base_price.amount_cents,
        },
      ],
    };
    const result = releaseBeneficials(
      state,
      'F-001',
      'lady_beetle',
      state.clock,
      {
        lotId: 'LOT-BEN-CATALOG',
        cropId: 'soybean',
      },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lotId).toBe('LOT-BEN-CATALOG');
    expect(result.state.inventory[0]?.quantity).toBe(1);
    const again = releaseBeneficials(
      result.state,
      'F-001',
      'lady_beetle',
      state.clock,
      { lotId: 'LOT-BEN-CATALOG', cropId: 'soybean' },
    );
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.state.inventory[0]?.quantity).toBe(0);
  });
});

describe('apiary economics: bee-chore labour gate', () => {
  test('an exhausted hired hand blocks a bee chore with no cash or lot posting', () => {
    const base = establish(buildStartingState(catalog));
    const colonyId = base.apiary[0]?.colony.id;
    if (colonyId === undefined) throw new Error('missing colony');
    const syrup = catalog.products.products.find(
      (candidate) => candidate.id === 'sugar-syrup',
    );
    if (syrup === undefined) throw new Error('missing syrup product');
    const state: FarmState = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-TIRED',
            role: 'field',
            skill: 2,
            hourlyWageCents: 1800,
            shiftHours: 8,
            fatigue: 95,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
      inventory: [
        {
          id: 'LOT-SYRUP',
          productId: syrup.id,
          quantity: 10,
          unit: 'kg',
          valueCents: 1200,
        },
      ],
    };
    const result = invoke('manage_bees', state, {
      action: 'feed',
      colonyId,
      inventoryLotId: 'LOT-SYRUP',
      quantityKg: 1,
    });
    expect(result.code).toBe('WORKER_UNAVAILABLE');
    expect(result.state).toBe(state);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(result.state.inventory[0]?.quantity).toBe(10);
    expect(dataOf(result)['enablingTool']).toBe('rest_worker');
  });

  test('an available hand leaves the bee chore path intact', () => {
    const base = establish(buildStartingState(catalog));
    const colonyId = base.apiary[0]?.colony.id;
    if (colonyId === undefined) throw new Error('missing colony');
    const state: FarmState = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-READY',
            role: 'field',
            skill: 2,
            hourlyWageCents: 1800,
            shiftHours: 8,
            fatigue: 5,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    };
    const result = invoke('manage_bees', state, {
      action: 'water',
      colonyId,
      quantityL: 2,
    });
    expect(result.code).toBe('OK');
  });
});

describe('apiary economics: bee purchase code', () => {
  test('buy_livestock routes bees to USE_APIARY_TOOL and keeps the reason', () => {
    const state = buildStartingState(catalog);
    const result = invoke('buy_livestock', state, {
      species: 'bees',
      head: 1,
    });
    expect(result.code).toBe('USE_APIARY_TOOL');
    expect(dataOf(result)['reason']).toBe(
      'use manage_bees establish for colonies',
    );
    expect(dataOf(result)['enablingTool']).toBe('manage_bees action=establish');
    expect(result.state).toBe(state);
  });

  test('real livestock species keep their own rejection codes', () => {
    const result = invoke('buy_livestock', buildStartingState(catalog), {
      species: 'cattle',
      head: 0,
    });
    expect(result.code).not.toBe('USE_APIARY_TOOL');
  });
});

describe('apiary economics: contract fees and settlement risk', () => {
  test('acceptance posts a once-only booking deposit and Night does not double charge', () => {
    const state = establish(buildStartingState(catalog));
    const listed = manageApiaryContracts(
      state,
      { action: 'offers' },
      {
        catalog,
        seed: SEED,
      },
    );
    const offer = (dataOf(listed)['offers'] as { offerId: string }[])[0];
    if (offer === undefined) throw new Error('missing pollination offer');
    const accepted = manageApiaryContracts(
      state,
      { action: 'accept_contract', offerId: offer.offerId, hiveCount: 1 },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    const expectedDeposit = Math.round(
      (contract?.feeCentsPerHive ?? 0) * 1 * 0.25,
    );
    expect(contract?.feePosted).toBe(true);
    expect(contract?.feeDepositCents).toBe(expectedDeposit);
    expect(dataOf(accepted)['feeDepositCents']).toBe(expectedDeposit);
    expect(accepted.state.finance.cashCents).toBe(
      state.finance.cashCents + expectedDeposit,
    );
    expect(
      accepted.state.ledger.postings.some((entry) =>
        entry.memo.includes('booking deposit'),
      ),
    ).toBe(true);

    const repeated = manageApiaryContracts(
      accepted.state,
      { action: 'accept_contract', offerId: offer.offerId, hiveCount: 1 },
      { catalog, seed: SEED },
    );
    expect(repeated.code).toBe('DUPLICATE_YEAR');
    expect(repeated.state.finance.cashCents).toBe(
      accepted.state.finance.cashCents,
    );

    const settled = createApiarySystem(catalog.apiary).run(accepted.state, {
      completedClock: {
        ...accepted.state.clock,
        day: contract?.endDay ?? 240,
        phase: 'night',
      },
      seed: SEED,
    }) as FarmState;
    const settledContract = settled.apiaryContracts?.[0];
    expect(settledContract?.depositAppliedCents).toBe(expectedDeposit);
    expect(settled.finance.cashCents).toBe(accepted.state.finance.cashCents);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('settlementRisk is priced into the fee factor deterministically', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const withBloom: FarmState = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'B-RISK',
            healthPct: 100,
            population: 20_000,
            honeyKg: 5,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
        },
      ],
      apiarySeams: [{ colonyId: 'B-RISK', fieldId: field.id }],
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: { ...stand, gddAccrued: 100, stage: 'flowering' },
            }
          : candidate,
      ),
    };
    const contractFor = (
      risk: string | undefined,
    ): ApiaryPollinationContract => ({
      id: 'POLL-RISK',
      yearIndex: 0,
      startDay: 2,
      endDay: 10,
      feeCentsPerHive: 10_000,
      colonyIds: ['B-RISK'],
      acceptedYearIndex: 0,
      acceptedDay: 1,
      status: 'accepted',
      bloomOverlapDays: 5,
      standFloweringDays: risk === 'nectar season fallback' ? 6.25 : 5,
      ...(risk === undefined ? {} : { settlementRisk: risk }),
    });
    const settle = (risk: string | undefined): FarmState =>
      createApiarySystem(catalog.apiary).run(
        { ...withBloom, apiaryContracts: [contractFor(risk)] },
        {
          completedClock: {
            ...withBloom.clock,
            day: 10,
            phase: 'night',
          },
          seed: SEED,
        },
      ) as FarmState;
    const plain = settle(undefined).apiaryContracts?.[0];
    const seasonal = settle('nectar season fallback').apiaryContracts?.[0];
    const bloom = settle('crop in bloom').apiaryContracts?.[0];
    expect(plain?.settlementRiskFactor).toBe(1);
    expect(seasonal?.settlementRiskFactor ?? 1).toBeLessThan(1);
    expect(seasonal?.settlementRiskFactor ?? 0).toBeGreaterThan(0);
    expect(bloom?.settlementRiskFactor).toBe(1);
    expect(seasonal?.feeFactor ?? 0).toBeLessThan(plain?.feeFactor ?? 0);
    expect(bloom?.feeFactor).toBe(plain?.feeFactor);
    expect(bloom?.settlementCents).toBe(plain?.settlementCents);
    expect(() =>
      assertStateInvariants(settle('nectar season fallback')),
    ).not.toThrow();
  });
});
