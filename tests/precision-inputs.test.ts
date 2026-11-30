// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { loadProductCatalog } from '../src/farmbench/catalog/products.ts';
import {
  fertilizerLotExpiryDay,
  fertilizerMaxRateLbPerAcre,
  isFertilizerProductExpired,
} from '../src/farmbench/engine/nutrient-timing.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import {
  type AmendmentPriceCatalog,
  applySoilAmendment,
} from '../src/farmbench/engine/soil-amendments.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { READ_ONLY_IGNORED_ARG_KEYS } from '../src/farmbench/tools/input-schema-fallbacks.ts';
import { inputsToolEntries } from '../src/farmbench/tools/registry/inputs.ts';
import { TOOL_REGISTRY } from '../src/farmbench/tools/registry.ts';
import { createFertilizerWorkOrder } from '../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

const CROP_STAND = {
  cropId: 'corn',
  baseTempC: 10,
  gddTarget: 1_400,
  plantingDay: 120,
  plantingYear: 0,
  stage: 'vegetative' as const,
  gddAccrued: 600,
  dailyQuality: 1,
  cumulativeQuality: 1,
  qualityAccumulator: null,
  qualityHistory: [],
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6] as const,
  yieldPotentialPerAcre: 180,
  yieldUnit: 'bu',
} as const;

function stateWithNitrogen(
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    clock: { ...state.clock, day: 100 },
    fields: state.fields.map((item) =>
      item.id === FIELD ? { ...item, cropStand: CROP_STAND } : item,
    ),
    inventory: [
      ...state.inventory.filter((lot) => lot.productId !== 'fertilizer-n'),
      {
        id: 'L-N-PRECISION',
        productId: 'fertilizer-n',
        quantity: 10_000,
        unit: 'lb',
        valueCents: 100_000,
        ...overrides,
      },
    ],
  };
}

describe('precision input application authority', () => {
  test('amendment price resolves from the validated catalog, not the profile copy', () => {
    const state = buildStartingState(catalog);
    const acres = state.fields.find((item) => item.id === FIELD)?.acres;
    if (acres === undefined) throw new TypeError('missing field');
    const priced: AmendmentPriceCatalog = {
      products: [
        { id: 'compost', base_price: { amount_cents: 777, unit: 'acre' } },
      ],
    };
    const result = applySoilAmendment(
      { ...state, inventory: [] },
      FIELD,
      'compost',
      state.clock,
      { catalog: priced },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    expect(result.data.costCents).toBe(Math.max(1, Math.round(acres * 777)));
  });

  test('inventory-consuming amendment refuses a missing lot', () => {
    const state = buildStartingState(catalog);
    expect(
      applySoilAmendment(
        { ...state, inventory: [] },
        FIELD,
        'compost',
        state.clock,
        {
          requireInventory: true,
        },
      ),
    ).toEqual({ ok: false, code: 'MISSING_INVENTORY' });
    const acres = state.fields.find((item) => item.id === FIELD)?.acres ?? 0;
    const lot = {
      id: 'L-COMPOST',
      productId: 'compost',
      quantity: acres,
      unit: 'acre',
      valueCents: 10_000,
    };
    const fromLot = applySoilAmendment(
      { ...state, inventory: [lot] },
      FIELD,
      'compost',
      state.clock,
      { requireInventory: true, inventoryLotId: lot.id },
    );
    expect(fromLot.ok).toBe(true);
    if (!fromLot.ok) throw new TypeError(fromLot.code);
    expect(fromLot.data.costCents).toBe(10_000);
  });

  test('fertilizer expiry ignores caller override and reads engine lot stamps', () => {
    expect(
      isFertilizerProductExpired({
        expiredStock: true,
        currentDay: 100,
        expiredOverride: true,
      }),
    ).toEqual({ expired: true, blocked: true });
    expect(
      isFertilizerProductExpired({
        expiryDay: 50,
        currentDay: 100,
        expiredOverride: true,
      }),
    ).toEqual({ expired: true, blocked: true });
    expect(
      fertilizerLotExpiryDay([
        { expiryDay: 80 },
        { productExpiryDay: 60, expiryDay: 200 },
      ]),
    ).toBe(60);
    const state = stateWithNitrogen({ expiryDay: 50 });
    const blocked = createFertilizerWorkOrder(
      state,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 10,
        expiredOverride: true,
        expiryDay: 360,
      },
      { catalog, seed: 'precision-expiry' },
    );
    expect(blocked.code).toBe('EXPIRED_PRODUCT');
  });

  test('published per-product ceilings block excessive rates', () => {
    expect(fertilizerMaxRateLbPerAcre('fertilizer-n', 'corn')).toBe(250);
    const state = stateWithNitrogen();
    const blocked = createFertilizerWorkOrder(
      state,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 400,
      },
      { catalog, seed: 'precision-rate' },
    );
    expect(blocked.code).toBe('RATE_ABOVE_MAX');
    expect(
      (blocked.data as { maximumRateLbPerAcre?: number }).maximumRateLbPerAcre,
    ).toBe(250);
  });

  test('caller price and expiry labels are echoed as ignored args', () => {
    const state = stateWithNitrogen();
    const result = createFertilizerWorkOrder(
      state,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 10,
        pricePerLb: 1,
        expiredStock: false,
        expiryDay: 360,
        expiredOverride: true,
      },
      { catalog, seed: 'precision-ignored' },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const ignored = (result.data as { ignoredArgs?: Record<string, unknown> })
      .ignoredArgs;
    expect(Object.keys(ignored ?? {})).toEqual(
      expect.arrayContaining([
        'pricePerLb',
        'expiredStock',
        'expiryDay',
        'expiredOverride',
      ]),
    );
  });

  test('input action schemas publish ignored keys as read-only', () => {
    const order = inputsToolEntries.find(
      (entry) => entry.tool.name === 'order_input',
    );
    expect(order?.tool.inputSchema).toBeDefined();
    const published = TOOL_REGISTRY.find((tool) => tool.name === 'order_input');
    const properties = (
      published?.inputSchema as Record<string, unknown> | undefined
    )?.['properties'] as Record<string, Record<string, unknown>> | undefined;
    expect(properties?.['expiredOverride']?.['readOnly']).toBe(true);
    expect(properties?.['expiryDay']?.['readOnly']).toBe(true);
    expect(READ_ONLY_IGNORED_ARG_KEYS.has('pricePerLb')).toBe(true);
  });

  test('flower plug SKUs load with a validated cell unit', async () => {
    const products = await loadProductCatalog();
    for (const id of ['plug-cut_flowers', 'plug-sunflower_flowers']) {
      const plug = products.products.find((product) => product.id === id);
      expect(plug?.category).toBe('seed');
      expect(['cell', 'tray']).toContain(plug?.base_price.unit ?? '');
    }
  });
});
