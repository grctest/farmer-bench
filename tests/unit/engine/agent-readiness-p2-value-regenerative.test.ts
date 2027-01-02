/** P2 value-added / regenerative / perennial regression coverage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { resolvedSeedGerminationPct } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  cropPlanBudget,
  recordCropPlan,
} from '../../../src/farmbench/engine/crop-plan.ts';
import { advanceStoredCropQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import { establishBlock } from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  postStewardshipFine,
  programmeIdForContract,
  seedSkuGateMet,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TILLAGE_POLICIES } from '../../../src/farmbench/engine/tillage-policy.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
  rawInputProductId,
  rawLotQuantityKg,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { intercroppingToolEntries } from '../../../src/farmbench/tools/registry/intercropping.ts';
import { perennialBlockToolEntries } from '../../../src/farmbench/tools/registry/perennial-blocks.ts';

// @lat: [[unit-engine#Engine unit tests#agent-readiness-p2-value-regenerative]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function wealthy(): FarmState {
  const state = base();
  return { ...state, finance: { ...state.finance, cashCents: 100_000_000 } };
}

function cheeseLine() {
  const built = buildProcessingLine(wealthy(), 'cheese', wealthy().clock);
  if (!built.ok) throw new TypeError('build failed');
  const lotId = 'LOT-MILK-REG';
  const state: FarmState = {
    ...built.state,
    inventory: [
      ...built.state.inventory,
      {
        id: lotId,
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: 500_000,
      },
    ],
  };
  return { state, lineId: built.data.id, lotId };
}

describe('value-added capital and provenance', () => {
  test('F-08: a processing line enters NAV at full capital cost', () => {
    const built = buildProcessingLine(wealthy(), 'cheese', wealthy().clock);
    if (!built.ok) throw new TypeError('build failed');
    const structure = built.state.structures.find(
      (entry) => entry.id === built.data.id,
    );
    expect(structure?.resaleValueCents).toBe(9_000_000);
  });

  test('F-10: finished lots carry raw-lot provenance and withdrawn milk is refused', () => {
    const { state, lineId, lotId } = cheeseLine();
    const processed = processValueAddedBatch(state, lineId, lotId, state.clock);
    if (!processed.ok) throw new TypeError('processing failed');
    const batch = processed.state.extendedSystems?.valueAdded?.batches[0];
    expect(batch?.sourceLotId).toBe(lotId);
    const output = processed.state.inventory.find(
      (lot) => lot.id === batch?.outputLotId,
    );
    expect(output?.processedFromLotId).toBe(lotId);

    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const withdrawn: FarmState = {
      ...state,
      livestock: [
        {
          ...herd,
          speciesId: 'dairy_cow',
          treatments: [
            {
              id: 'TRT-REG',
              groupId: herd?.id ?? 'H-001',
              product: 'antibiotic',
              startedTick: 0,
              withdrawalTicks: 100,
            },
          ],
        },
        ...state.livestock.slice(1),
      ],
    };
    expect(
      processValueAddedBatch(withdrawn, lineId, lotId, state.clock),
    ).toMatchObject({ ok: false, code: 'WITHDRAWAL_BLOCKED' });
  });

  test('N-1: produce and meat raw ids map to line inputs and cwt/lb lots process', () => {
    expect(rawInputProductId('potato')).toBe('produce');
    expect(rawInputProductId('pork')).toBe('meat');
    // Head-priced livestock products cannot be booked as a kg curing input,
    // so they are not raw-input ids.
    expect(rawInputProductId('beef-calf')).toBeUndefined();
    expect(rawInputProductId('spent-hens')).toBeUndefined();
    expect(rawLotQuantityKg('cwt', 1)).toBeCloseTo(45.3592, 3);

    const canning = buildProcessingLine(wealthy(), 'canning', wealthy().clock);
    if (!canning.ok) throw new TypeError('build failed');
    const potatoLot: FarmState = {
      ...canning.state,
      inventory: [
        ...canning.state.inventory,
        {
          id: 'LOT-POTATO-REG',
          productId: 'potato',
          quantity: 2,
          unit: 'cwt',
          valueCents: 100_000,
        },
      ],
    };
    const canned = processValueAddedBatch(
      potatoLot,
      canning.data.id,
      'LOT-POTATO-REG',
      potatoLot.clock,
    );
    expect(canned.ok).toBe(true);
    if (!canned.ok) throw new TypeError('canning failed');
    expect(canned.data.processedKg).toBeCloseTo(2 * (100 / 2.2046226218), 3);

    const curing = buildProcessingLine(wealthy(), 'curing', wealthy().clock);
    if (!curing.ok) throw new TypeError('build failed');
    const porkLot: FarmState = {
      ...curing.state,
      inventory: [
        ...curing.state.inventory,
        {
          id: 'LOT-PORK-REG',
          productId: 'pork',
          quantity: 50,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
    };
    const cured = processValueAddedBatch(
      porkLot,
      curing.data.id,
      'LOT-PORK-REG',
      porkLot.clock,
    );
    expect(cured.ok).toBe(true);
  });
});

describe('regenerative guards', () => {
  test('RN-7: no-till keeps a small positive fuel allowance', () => {
    expect(TILLAGE_POLICIES.no_till.fuelMultiplier).toBeGreaterThan(0);
    expect(TILLAGE_POLICIES.no_till.fuelMultiplier).toBeLessThan(
      TILLAGE_POLICIES.conventional.fuelMultiplier,
    );
  });

  test('RN-12: whole-field cover termination never stamps a tillage date', () => {
    const state = base();
    const field = state.fields.find((entry) => entry.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const covered = {
      ...state,
      fields: [
        {
          ...field,
          forageKgHa: 1000,
          cropStand: {
            ...(field.cropStand as unknown as Record<string, unknown>),
            cropId: 'cover_mix',
          },
        },
      ],
    } as unknown as FarmState;
    const order = {
      id: 'WO-COVER-REG',
      operation: 'terminate_cover',
      fieldId: FIELD,
      acres: field.acres,
      status: 'complete',
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const next = applyFieldOperationCompletion(covered, order, covered.clock);
    expect(next.fields[0]?.lastTillageYearIndex).toBeUndefined();
    expect(next.fields[0]?.lastTillageDay).toBeUndefined();
  });

  test('RN-9: budgets disclose assumptions and plans supersede within a year', () => {
    const state = base();
    const plan = {
      fieldId: FIELD,
      cropId: 'corn',
      plannedAcres: 10,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const budget = cropPlanBudget(
      { ...plan, id: 'P-1', yearIndex: 0 },
      {
        priceCentsPerBu: 500,
        yieldBuPerAcre: 200,
      },
    );
    expect(budget.assumptionOnly).toBe(true);
    expect(budget.basis).toBe('agent assumptions');
    expect(budget.priceVsReferencePct).toBe(20);
    expect(budget.yieldVsReferencePct).toBe(-10);

    const filed = recordCropPlan(state, plan, state.clock);
    if (!filed.ok) throw new TypeError('plan failed');
    expect(filed.plan.tillageSystem).toBe(
      state.fields.find((entry) => entry.id === FIELD)?.tillageSystem ??
        'conventional',
    );
    const refiled = recordCropPlan(
      filed.state,
      { ...plan, seedCostCentsPerAcre: 3500 },
      state.clock,
    );
    if (!refiled.ok) throw new TypeError('refile failed');
    expect(
      refiled.state.extendedSystems?.cropPlans?.plans.filter(
        (entry) => entry.fieldId === FIELD,
      ).length,
    ).toBe(1);
  });

  test('grazing is unavailable without a ruminant herd', () => {
    const entry = intercroppingToolEntries.find(
      (candidate) => candidate.tool.name === 'graze_cover_crop',
    );
    expect(entry?.tool.available?.({ ...base(), livestock: [] })).toBe(false);
    expect(entry?.tool.available?.(base())).toBe(false);
    expect(
      entry?.tool.available?.({
        ...base(),
        livestock: base().livestock.map((herd) => ({
          ...herd,
          speciesId: 'beef_cow_calf',
        })),
      }),
    ).toBe(true);
    expect(entry?.tool.prerequisite).toBe('livestock');
  });
});

describe('perennial and identity seams', () => {
  test('S-04: training-system factors appear in profiles and status', () => {
    const state = wealthy();
    const established = establishBlock(
      state,
      FIELD,
      'apple',
      'vertical_shoot',
      state.clock,
    );
    if (!established.ok) throw new TypeError('establish failed');
    const profileEntry = perennialBlockToolEntries.find(
      (candidate) => candidate.tool.name === 'get_perennial_profiles',
    );
    expect(profileEntry).toBeDefined();
    const statusEntry = perennialBlockToolEntries.find(
      (candidate) => candidate.tool.name === 'get_perennial_status',
    );
    if (statusEntry === undefined) throw new TypeError('no status tool');
    const status = statusEntry.tool.invoke(established.state, {});
    const block = (
      status.data as {
        blocks: {
          trainingSystemYieldFactor: number;
          trainingSystemCostFactor: number;
        }[];
      }
    ).blocks[0];
    expect(block?.trainingSystemYieldFactor).toBe(1.08);
    expect(block?.trainingSystemCostFactor).toBe(1.05);
  });

  test('stewardship helpers gate SKUs and post a proven fine', () => {
    const state: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-REG',
              programmeId: 'ip_corn',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              documents: [],
              settledLotIds: [],
            },
          ],
        },
      },
    };
    expect(programmeIdForContract(state, 'SPEC-REG')).toBe('ip_corn');
    expect(seedSkuGateMet('ip_corn', 'seed-corn')).toBe(true);
    expect(seedSkuGateMet('ip_corn', 'seed-soybean')).toBe(false);
    const cashBefore = state.finance.cashCents;
    const fined = postStewardshipFine(state, state.clock, true);
    expect(fined.audit.fineCents).toBe(50_000);
    expect(fined.state.finance.cashCents).toBe(cashBefore - 50_000);
    expect(postStewardshipFine(state, state.clock, false).audit.fineCents).toBe(
      0,
    );
  });
});

describe('storage and germination wiring', () => {
  test('stored root lots are regraded as decay crosses the published steps', () => {
    const lot = {
      id: 'LOT-ROOT-REG',
      productId: 'potato',
      quantity: 1000,
      unit: 'cwt',
      valueCents: 100_000,
      grade: 'US No. 1',
      storageQuality: {
        storability: 0.4,
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: 1,
      },
    };
    const next = advanceStoredCropQuality([lot], {
      ...base().clock,
      yearIndex: 1,
      day: 300,
    });
    expect(
      ['US No. 2', 'US No. 3', 'sample'].includes(String(next[0]?.grade)),
    ).toBe(true);
    expect(next[0]?.quantity).toBeLessThan(lot.quantity);
  });

  test('malting germination is debited for storage and age', () => {
    const clock = base().clock;
    expect(resolvedSeedGerminationPct(undefined, clock)).toBe(96);
    expect(
      resolvedSeedGerminationPct(
        {
          lotKey: 'seed-barley-1',
          germinationPct: 96,
          storageCondition: 'uncontrolled',
          harvestYear: 0,
        },
        { ...clock, yearIndex: 2 },
      ),
    ).toBe(86);
  });
});
