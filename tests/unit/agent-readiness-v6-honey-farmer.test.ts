/** Agent-readiness v6 honey-farmer remediation regressions (HNY-07..HNY-18). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { harvestCapacityPreview } from '../../src/farmbench/engine/apiary-harvest-capacity.ts';
import { DEFAULT_STORAGE_CAPACITY_KG } from '../../src/farmbench/engine/apiary-quality.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { sellLivestockProduct } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const context = { catalog };

function establishedState(): FarmState {
  const initial = buildStartingState(catalog);
  const established = manageBees(initial, { action: 'establish' }, context);
  if (established.code !== 'OK') throw new Error('establish failed');
  return established.state;
}

function honeyLot(
  state: FarmState,
  input: {
    readonly id: string;
    readonly quantity: number;
    readonly grade?: string;
    readonly oversupplyDiscountCents?: number;
  },
) {
  return {
    id: input.id,
    productId: 'honey_extracted',
    quantity: input.quantity,
    unit: 'lb',
    valueCents: input.quantity * 500,
    ...(input.grade === undefined ? {} : { grade: input.grade }),
    ...(input.oversupplyDiscountCents === undefined
      ? {}
      : { honeyOversupplyDiscountCents: input.oversupplyDiscountCents }),
    origin: {
      apiaryId: state.apiary[0]?.colony.id ?? 'B-001',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    },
  };
}

describe('honey farmer v6 apiary surface', () => {
  test('HNY-08: the exported manage_bees schema admits every handler argument', () => {
    const entry = exportToolSchemas().find(
      (schema) => schema.name === 'manage_bees',
    );
    if (entry === undefined) throw new Error('manage_bees schema missing');
    const properties = (entry.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    const hasArg = (key: string): boolean => {
      if (Object.hasOwn(properties, key)) return true;
      const camel = TOOL_ARG_ALIASES[key];
      if (camel !== undefined && Object.hasOwn(properties, camel)) return true;
      return Object.entries(TOOL_ARG_ALIASES).some(
        ([snake, alias]) => alias === key && Object.hasOwn(properties, snake),
      );
    };
    for (const key of [
      'site',
      'quantityKg',
      'quantityL',
      'distanceKm',
      'force',
      'smokeIndex',
      'actionId',
      'idempotencyKey',
    ]) {
      expect(hasArg(key), key).toBe(true);
    }
    expect(entry.description).toContain('harvest requires Evening');
  });

  test('HNY-18: deprecated sale aliases return the redirect code', () => {
    const state = establishedState();
    for (const action of ['sell_honey', 'sell', 'trade']) {
      const result = manageBees(state, { action }, context);
      expect(result.code).toBe('USE_MARKET_TOOL');
      expect(result.state).toBe(state);
      expect(result.data).toMatchObject({ enablingTool: 'sell_product' });
    }
  });

  test('HNY-11: get_apiary_quality publishes maxColonies before the cap', () => {
    const state = establishedState();
    const tool = findTool('get_apiary_quality');
    if (tool === undefined) throw new Error('get_apiary_quality missing');
    const result = tool.invoke(state, {}, context);
    expect(result.code).toBe('OK');
    const data = result.data as {
      maxColonies: number;
      colonies: { maxColonies: number }[];
    };
    expect(data.maxColonies).toBe(catalog.apiary.colony.max_colonies);
    expect(data.colonies[0]?.maxColonies).toBe(
      catalog.apiary.colony.max_colonies,
    );
  });

  test('HNY-14: forage_report ignores caller geography overrides', () => {
    const state = establishedState();
    const plain = manageBees(state, { action: 'forage_report' }, context);
    expect(plain.code).toBe('OK');
    const forged = manageBees(
      state,
      {
        action: 'forage_report',
        distanceToBloomKm: 0,
        waterDistanceKm: 0,
        shadePct: 90,
        windbreak: true,
      },
      context,
    );
    expect(forged.code).toBe('OK');
    expect((forged.data as { geographyFactor: number }).geographyFactor).toBe(
      (plain.data as { geographyFactor: number }).geographyFactor,
    );
    expect((forged.data as { ignoredArgs?: string[] }).ignoredArgs).toEqual(
      expect.arrayContaining([
        'distanceToBloomKm',
        'waterDistanceKm',
        'shadePct',
        'windbreak',
      ]),
    );
  });

  test('HNY-16: existing honey inventory consumes the shared storage ceiling', () => {
    const state = establishedState();
    const honeyKg = 40;
    const withHoney = {
      ...state,
      apiary: state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg },
      })),
    };
    const baseline = harvestCapacityPreview(withHoney);
    const fullStoreLb = Math.ceil(DEFAULT_STORAGE_CAPACITY_KG * 2.2046);
    const loaded: FarmState = {
      ...withHoney,
      inventory: [
        ...withHoney.inventory,
        honeyLot(withHoney, { id: 'L-STORED', quantity: fullStoreLb }),
      ],
    };
    const afterLoad = harvestCapacityPreview(loaded);
    expect(afterLoad.gates.storageCapacityKg).toBeLessThan(
      baseline.gates.storageCapacityKg,
    );
  });

  test('HNY-12: honey prices from the consumed lot, not the worst lot in stock', () => {
    const state = establishedState();
    const withLots: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        honeyLot(state, { id: 'L-A', quantity: 1000, grade: 'A' }),
        honeyLot(state, { id: 'L-C', quantity: 1000, grade: 'C' }),
      ],
    };
    const fromA = sellLivestockProduct(
      withLots,
      { product: 'honey_extracted', quantity: 100, lotId: 'L-A' },
      context,
    );
    expect(fromA.code).toBe('OK');
    expect(fromA.data).toMatchObject({
      productId: 'honey_extracted',
      quantitySold: 100,
      honeyGrade: 'A',
      honeyLotId: 'L-A',
      honeyLotSelection: 'requested',
    });
    expect((fromA.data as { revenueCents: number }).revenueCents).toBe(50_000);

    const fromC = sellLivestockProduct(
      withLots,
      { product: 'honey_extracted', quantity: 100, lotId: 'L-C' },
      context,
    );
    expect(fromC.code).toBe('OK');
    expect(fromC.data).toMatchObject({ honeyGrade: 'C' });
    expect((fromC.data as { revenueCents: number }).revenueCents).toBe(36_000);
  });

  test('HNY-09: oversupply discount binds on sell_product and the cap is seasonal', () => {
    const state = establishedState();
    const discounted: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        honeyLot(state, {
          id: 'L-BUMPER',
          quantity: 200,
          grade: 'A',
          oversupplyDiscountCents: 5_000,
        }),
      ],
    };
    const half = sellLivestockProduct(
      discounted,
      { product: 'honey_extracted', quantity: 100, lotId: 'L-BUMPER' },
      context,
    );
    expect(half.code).toBe('OK');
    expect(half.data).toMatchObject({
      honeyOversupplyDiscountCents: 2_500,
    });
    expect((half.data as { revenueCents: number }).revenueCents).toBe(47_500);

    const capped: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        honeyLot(state, { id: 'L-CAP', quantity: 1000, grade: 'A' }),
      ],
    };
    const first = sellLivestockProduct(
      capped,
      { product: 'honey_extracted', quantity: 60 },
      context,
    );
    expect(first.code).toBe('OK');
    const second = sellLivestockProduct(
      first.state,
      { product: 'honey_extracted', quantity: 60 },
      context,
    );
    expect(second.code).toBe('BUYER_CHANNEL_CAP');
    expect((second.data as { saleableLb: number }).saleableLb).toBe(40);
  });

  test('HNY-13: caller prices are rejected and water idempotency works', () => {
    const state = establishedState();
    const withHoney: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        honeyLot(state, { id: 'L-1', quantity: 10, grade: 'A' }),
      ],
    };
    const priced = sellLivestockProduct(
      withHoney,
      { product: 'honey_extracted', quantity: 1, priceCentsPerLb: 9_999 },
      context,
    );
    expect(priced.code).toBe('INVALID_SALE');

    const colonyId = state.apiary[0]?.colony.id ?? 'B-001';
    const first = manageBees(
      state,
      { action: 'water', colonyId, quantityL: 50, idempotencyKey: 'water-1' },
      context,
    );
    expect(first.code).toBe('OK');
    const replay = manageBees(
      first.state,
      { action: 'water', colonyId, quantityL: 50, idempotencyKey: 'water-1' },
      context,
    );
    expect(replay.code).toBe('ALREADY_APPLIED');
  });

  test('HNY-10: a full harvest clears measured honey quality', () => {
    const state = establishedState();
    const wet: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'evening' as const },
      apiary: state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 1.5 },
        honeyMoisturePct: 20,
        honeyFloralPurityPct: 88,
      })),
    };
    const harvested = manageBees(wet, { action: 'harvest' }, context);
    expect(harvested.code).toBe('OK');
    expect(harvested.state.apiary[0]?.colony.honeyKg).toBeLessThanOrEqual(0.01);
    expect('honeyMoisturePct' in (harvested.state.apiary[0] ?? {})).toBe(false);
    expect('honeyFloralPurityPct' in (harvested.state.apiary[0] ?? {})).toBe(
      false,
    );
  });

  test('HNY-07: internal farm-field offers publish an unpayable fee plainly', () => {
    const state = establishedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('starting field missing');
    const flowering: FarmState = {
      ...state,
      clock: { ...state.clock, day: 1 },
      fields: state.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              cropStand: {
                ...(candidate.cropStand ?? {}),
                cropId: 'pumpkin',
                stage: 'flowering',
                gddAccrued: 0,
                gddTarget: 1000,
                baseTempC: 10,
              } as NonNullable<typeof candidate.cropStand>,
            }
          : candidate,
      ),
    };
    const listed = manageApiaryContracts(
      flowering,
      { action: 'offers' },
      context,
    );
    expect(listed.code).toBe('OK');
    const offers = (
      listed.data as {
        offers: {
          offerId: string;
          fieldId?: string;
          internalService?: boolean;
          feeCentsPerHive: number;
          feePayableCentsPerHive?: number;
        }[];
      }
    ).offers;
    const fieldOffer = offers.find((offer) => offer.fieldId === field.id);
    expect(fieldOffer?.internalService).toBe(true);
    expect(fieldOffer?.feePayableCentsPerHive).toBe(0);
    const rentOut = offers.find((offer) => offer.offerId === 'POLL-0');
    expect(rentOut?.internalService).toBe(false);
    expect(rentOut?.feePayableCentsPerHive).toBe(rentOut?.feeCentsPerHive);

    const accepted = manageApiaryContracts(
      state,
      { action: 'accept_contract', offerId: 'POLL-0', hiveCount: 1 },
      context,
    );
    expect(accepted.code).toBe('OK');
    expect(accepted.state.apiaryContracts?.[0]).toMatchObject({
      direction: 'rent-out',
      feePosted: true,
    });
  });
});
