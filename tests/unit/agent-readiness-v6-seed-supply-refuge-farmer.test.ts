/** Regressions for the agent-readiness v6 seed-supply-refuge-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../src/farmbench/core/rng.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  deliverDueInputOrders,
  inputAvailabilityFactor,
  refugeOrderGate,
} from '../../src/farmbench/engine/input-market.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { specialtyIdentityGates } from '../../src/farmbench/engine/specialty-contracts.ts';
import { deriveIdentityRecord } from '../../src/farmbench/engine/specialty-identity.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`${name} is missing`);
  return found;
}

function morningOnDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      phase: 'morning',
      ticks: (state.clock.yearIndex * 365 + (day - 1)) * 4,
    },
  };
}

function activeSeedShock(
  state: FarmState,
  substitutes: readonly string[] = [],
) {
  return {
    id: 'SS-SEED-TEST',
    shockId: 'shock-seed-shortage',
    category: 'seed' as const,
    status: 'active' as const,
    startedYearIndex: state.clock.yearIndex,
    startedDay: state.clock.day,
    expiresYearIndex: state.clock.yearIndex,
    expiresDay: state.clock.day + 20,
    severity: 0.5,
    priceMultiplier: 1.35,
    rationingPct: 70,
    affectedProductCategories: ['seed'],
    substitutes: [...substitutes],
  };
}

async function freshRun(seed = 'ssr-test'): Promise<FarmState> {
  return (await createRun({ seed })).state;
}

describe('SSR-01 seed supply shocks, strikes and alternate suppliers are live', () => {
  test('catalog carries a seed shock, supplier risk and an alternate seed supplier', () => {
    const shocks = catalog.supplyShocks?.shocks ?? [];
    const seedShock = shocks.find((shock) => shock.category === 'seed');
    expect(seedShock).toBeDefined();
    expect(seedShock?.rationing_pct).toBeLessThan(100);
    expect(seedShock?.price_multiplier).toBeGreaterThan(1);

    const coop = catalog.products.supplier_policies.find(
      (supplier) => supplier.id === 'coop_standard',
    );
    expect(coop?.strike_exposure).toBe(true);
    expect(coop?.price_shock_events).toBe(true);

    const alternate = catalog.products.supplier_policies.find(
      (supplier) =>
        supplier.id !== 'coop_standard' &&
        supplier.product_categories.includes('seed'),
    );
    expect(alternate).toBeDefined();
  });

  test('an active seed shock rations and reprices a seed order', async () => {
    const state = await freshRun('ssr01-shock');
    const shocked: FarmState = {
      ...state,
      supplyShocks: { records: [activeSeedShock(state)] },
    };
    const result = tool('order_input').invoke(
      shocked,
      { product: 'seed-corn', quantity: 1000 },
      { catalog },
    );
    expect(result.code).toBe('PARTIAL_FILL');
    const data = result.data as Record<string, unknown>;
    expect(data['fulfilledQuantity']).toBe(700);
    expect(data['rationingPct']).toBe(70);
    expect(data['priceMultiplier']).toBeCloseTo(1.35, 5);
  });

  test('a struck supplier still allows ordering from the alternate seed supplier', async () => {
    let strikeSeed: string | undefined;
    for (let index = 0; index < 1024; index += 1) {
      const candidate = `ssr01-strike-${index}`;
      const coopStrike = uniform(
        candidate,
        'markets',
        1,
        'supplier_strike:0:coop_standard:1',
        0,
      );
      const altStrike = uniform(
        candidate,
        'markets',
        1,
        'supplier_strike:0:seed_alt:2',
        0,
      );
      const altShock = uniform(
        candidate,
        'markets',
        1,
        'supplier_price_shock:0:seed_alt:2',
        0,
      );
      if (coopStrike < 0.15 && altStrike >= 0.15 && altShock >= 0.2) {
        strikeSeed = candidate;
        break;
      }
    }
    expect(strikeSeed).toBeDefined();
    if (strikeSeed === undefined) return;
    const state = await freshRun(strikeSeed);
    const coop = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog, seed: strikeSeed },
    );
    expect(coop.code).toBe('STOCK_OUT');
    expect((coop.data as Record<string, unknown>)['strike']).toBe(true);
    const alternate = tool('order_input').invoke(
      coop.state,
      { product: 'seed-corn', quantity: 1000, supplier: 'seed_alt' },
      { catalog, seed: strikeSeed },
    );
    expect(alternate.code).toBe('OK');
    expect((alternate.data as Record<string, unknown>)['supplierId']).toBe(
      'seed_alt',
    );
  });
});

describe('SSR-02 the refuge requirement gates ordering and planting', () => {
  test('a signed refuge programme refuses un-attested and short orders', async () => {
    const state = await freshRun('ssr02-order');
    const signed = tool('sign_specialty_contract').invoke(
      state,
      { programmeId: 'ip_corn', quantity: 1000 },
      { catalog },
    );
    expect(signed.code).toBe('OK');
    const missing = tool('order_input').invoke(
      signed.state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog },
    );
    expect(missing.code).toBe('REFUGE_REQUIRED');
    const short = tool('order_input').invoke(
      signed.state,
      {
        product: 'seed-corn',
        quantity: 1000,
        refugeAcres: 10,
        refugeTotalAcres: 100,
      },
      { catalog },
    );
    expect(short.code).toBe('REFUGE_SHORTFALL');
    const withRefugeField: FarmState = {
      ...signed.state,
      fields: signed.state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: {
                ...(field.cropStand ?? {}),
                cropId: 'soybean',
                stage: 'planted',
              } as never,
            }
          : field,
      ),
    };
    const compliant = tool('order_input').invoke(
      withRefugeField,
      {
        product: 'seed-corn',
        quantity: 1000,
        refugeAcres: 25,
        refugeTotalAcres: 100,
      },
      { catalog },
    );
    expect(compliant.code).toBe('OK');
  });

  test('planting refuses a refuge-requiring seed lot with no refuge evidence', async () => {
    const state = await freshRun('ssr02-plant');
    const signed = tool('sign_specialty_contract').invoke(
      state,
      { programmeId: 'ip_corn', quantity: 1000 },
      { catalog },
    );
    const lot = {
      id: 'L-SEED-NOREFUGE',
      productId: 'seed-corn',
      quantity: 2_000_000,
      unit: 'seeds',
      valueCents: 2_000_000,
      seedLot: {
        lotKey: 'L-SEED-NOREFUGE',
        germinationPct: 96,
        vigor: 0.92,
        purity: 0.99,
        harvestYear: 0,
        storageCondition: 'climate_controlled' as const,
        certified: true,
        traitLicensed: true,
      },
      specialtyIdentity: {
        programmeId: 'ip_corn',
        approvedSkuId: 'seed-corn',
        stewardshipAuditPassed: true,
      },
    };
    const planted = tool('plant_field').invoke(
      { ...signed.state, inventory: [...signed.state.inventory, lot] },
      {
        fieldId: 'F-001',
        cropId: 'corn',
        seedUnits: 1_400_000,
        frostOverride: true,
      },
      { catalog },
    );
    expect(planted.code).toBe('REFUGE_REQUIRED');
  });

  test('planting passes the refuge gate with a compliant persisted attestation', async () => {
    const state = await freshRun('ssr02-plant-ok');
    const signed = tool('sign_specialty_contract').invoke(
      state,
      { programmeId: 'ip_corn', quantity: 1000 },
      { catalog },
    );
    const lot = {
      id: 'L-SEED-REFUGE',
      productId: 'seed-corn',
      quantity: 2_000_000,
      unit: 'seeds',
      valueCents: 2_000_000,
      seedLot: {
        lotKey: 'L-SEED-REFUGE',
        germinationPct: 96,
        vigor: 0.92,
        purity: 0.99,
        harvestYear: 0,
        storageCondition: 'climate_controlled' as const,
        certified: true,
        traitLicensed: true,
      },
      specialtyIdentity: {
        programmeId: 'ip_corn',
        approvedSkuId: 'seed-corn',
        refugeAcres: 25,
        refugeTotalAcres: 100,
        stewardshipAuditPassed: true,
      },
    };
    const planted = tool('plant_field').invoke(
      { ...signed.state, inventory: [...signed.state.inventory, lot] },
      {
        fieldId: 'F-001',
        cropId: 'corn',
        seedUnits: 1_400_000,
        frostOverride: true,
      },
      { catalog },
    );
    expect(planted.code).not.toBe('REFUGE_REQUIRED');
    expect(planted.code).not.toBe('REFUGE_SHORTFALL');
  });
});

describe('SSR-03 stewardship licence is engine-derived for every matched lot', () => {
  test('caller traitLicensed on farm-saved seed is rejected', async () => {
    const state = await freshRun('ssr03-forge');
    const result = tool('order_input').invoke(
      state,
      {
        product: 'seed-corn',
        quantity: 1000,
        savedSeed: true,
        traitLicensed: true,
      },
      { catalog },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('auto-selected saved seed pays the 50,000c fine and blocks planting until relicensed', async () => {
    const state = await freshRun('ssr03');
    const ordered = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1_400_000, savedSeed: true },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const scheduled = ordered.state.scheduled.find(
      (item) => item.kind === 'input_delivery',
    );
    expect(scheduled).toBeDefined();
    if (scheduled === undefined) return;
    const delivered = deliverDueInputOrders(
      morningOnDay(ordered.state, scheduled.dueDay ?? 2),
    );
    const lot = delivered.inventory.find(
      (candidate) => candidate.productId === 'seed-corn',
    );
    expect(lot?.seedLot?.traitLicensed).toBe(false);
    if (lot === undefined) return;
    const cashBefore = delivered.finance.cashCents;
    const planted = tool('plant_field').invoke(
      delivered,
      {
        fieldId: 'F-001',
        cropId: 'corn',
        seedUnits: 1_400_000,
        frostOverride: true,
      },
      { catalog },
    );
    expect(planted.code).toBe('LICENSE_REQUIRED');
    expect(planted.state.finance.cashCents).toBe(cashBefore - 50_000);
    const relicensed = tool('relicense_seed').invoke(
      planted.state,
      { seedLotId: lot.id },
      { catalog },
    );
    expect(relicensed.code).toBe('OK');
    const plantedAgain = tool('plant_field').invoke(
      relicensed.state,
      {
        fieldId: 'F-001',
        cropId: 'corn',
        seedUnits: 1_400_000,
        frostOverride: true,
      },
      { catalog },
    );
    expect(plantedAgain.code).not.toBe('LICENSE_REQUIRED');
  });
});

describe('SSR-04 neutral standing fills the whole order', () => {
  test('neutral standing fills 100% of the requested quantity', async () => {
    expect(inputAvailabilityFactor(0.5)).toBe(1);
    const state = await freshRun('ssr04');
    const result = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['fulfilledQuantity']).toBe(
      1000,
    );
  });
});

describe('SSR-05 and SSR-13 refuge gates only apply where required and use one pair', () => {
  test('a programme with no refuge obligation ignores incidental refuge acreage', () => {
    const gates = specialtyIdentityGates('malting_barley', {
      programmeId: 'malting_barley',
      approvedSkuId: 'seed-barley',
      stewardshipAuditPassed: true,
      refugeAcres: 0,
      refugeTotalAcres: 100,
    });
    expect(gates.refuge).toBe(true);
  });

  test('a refuge programme fails an under-share refuge record', () => {
    const gates = specialtyIdentityGates('ip_corn', {
      programmeId: 'ip_corn',
      approvedSkuId: 'seed-corn',
      stewardshipAuditPassed: true,
      refugeAcres: 10,
      refugeTotalAcres: 100,
    });
    expect(gates.refuge).toBe(false);
  });

  test('deriveIdentityRecord keeps the persisted denominator, not the field acres', async () => {
    const state = await freshRun('ssr05-derive');
    const field = state.fields[0];
    expect(field).toBeDefined();
    if (field === undefined) return;
    const lot = {
      id: 'L-DERIVE-SEED',
      productId: 'seed-corn',
      quantity: 1000,
      unit: 'seeds',
      valueCents: 1000,
      fieldId: field.id,
      seedLot: {
        lotKey: 'L-DERIVE-SEED',
        germinationPct: 96,
        vigor: 0.92,
        purity: 0.99,
        harvestYear: 0,
        storageCondition: 'climate_controlled' as const,
        certified: true,
        traitLicensed: true,
      },
      specialtyIdentity: {
        programmeId: 'ip_corn',
        approvedSkuId: 'seed-corn',
        refugeAcres: 25,
        refugeTotalAcres: 100,
        stewardshipAuditPassed: true,
      },
    };
    const identity = deriveIdentityRecord(
      { ...state, inventory: [...state.inventory, lot as never] },
      lot as never,
      'ip_corn',
    );
    expect(identity.refugeAcres).toBe(25);
    expect(identity.refugeTotalAcres).toBe(100);
  });

  test('persistedRefugeAcres selects one complete record instead of mixing maxima', async () => {
    const state = await freshRun('ssr13');
    const signed = tool('sign_specialty_contract').invoke(
      state,
      { programmeId: 'ip_corn', quantity: 1000 },
      { catalog },
    );
    if (signed.code !== 'OK') throw new Error('contract did not sign');
    const withRecords = (
      records: readonly {
        readonly refugeAcres?: number;
        readonly refugeTotalAcres?: number;
      }[],
    ): FarmState => ({
      ...signed.state,
      inventory: [
        ...signed.state.inventory,
        ...records.map((identity, index) => ({
          id: `L-REFUGE-${index}`,
          productId: 'seed-corn',
          quantity: 1,
          unit: 'seeds',
          valueCents: 1,
          specialtyIdentity: { programmeId: 'ip_corn', ...identity },
        })),
      ],
    });
    const mixed = refugeOrderGate(
      withRecords([
        { refugeAcres: 100, refugeTotalAcres: 1000 },
        { refugeAcres: 25, refugeTotalAcres: 100 },
      ]),
      'seed-corn',
    );
    expect(mixed.code).toBe('OK');
    const sparse = refugeOrderGate(
      withRecords([{ refugeAcres: 25 }]),
      'seed-corn',
    );
    expect(sparse.code).toBe('REFUGE_REQUIRED');
    const short = refugeOrderGate(
      withRecords([{ refugeAcres: 10, refugeTotalAcres: 100 }]),
      'seed-corn',
    );
    expect(short.code).toBe('REFUGE_SHORTFALL');
  });
});

describe('SSR-06 stock position is cumulative and variety lots are visible', () => {
  test('onHand includes seed-<crop>::<variety> lots', async () => {
    const state = await freshRun('ssr06-onhand');
    const varietyLot = {
      id: 'L-VARIETY',
      productId: 'seed-corn::corn_full_110rm',
      quantity: 1234,
      unit: 'seeds',
      valueCents: 1234,
    };
    const data = tool('get_input_market').invoke(
      { ...state, inventory: [...state.inventory, varietyLot] },
      {},
      { catalog },
    ).data as { products: readonly Record<string, unknown>[] };
    const quote = data.products.find((row) => row['productId'] === 'seed-corn');
    expect(quote?.['onHand']).toBe(1234);
  });

  test('two consecutive seed orders reduce available stock by what was bought', async () => {
    const state = await freshRun('ssr06-orders');
    const first = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 100_000 },
      { catalog },
    );
    expect(first.code).toBe('OK');
    const second = tool('order_input').invoke(
      first.state,
      { product: 'seed-corn', quantity: 100_000 },
      { catalog },
    );
    expect(second.code).toBe('OK');
    const data = tool('get_input_market').invoke(second.state, {}, { catalog })
      .data as { products: readonly Record<string, unknown>[] };
    const quote = data.products.find((row) => row['productId'] === 'seed-corn');
    expect(quote?.['available']).toBe(20_000_000 - 200_000);
  });
});

describe('SSR-07 observation sees scheduled input deliveries', () => {
  test('logistics and top-level pendingInputs both count a queued seed order', async () => {
    const state = await freshRun('ssr07');
    const ordered = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const observed = buildObservation(ordered.state, { seed: 'ssr07' });
    expect(observed.v6?.logistics?.pendingInputs).toBe(1);
    expect(observed.pendingInputs.length).toBe(1);
    expect(observed.pendingInputs[0]?.productId).toBe('seed-corn');
  });
});

describe('SSR-08 strike draws key on the order attempt', () => {
  test('a second order on the same struck day gets a fresh draw', async () => {
    let strikeSeed: string | undefined;
    for (let index = 0; index < 1024; index += 1) {
      const candidate = `ssr08-${index}`;
      const first = uniform(
        candidate,
        'markets',
        1,
        'supplier_strike:0:coop_standard:1',
        0,
      );
      const second = uniform(
        candidate,
        'markets',
        1,
        'supplier_strike:0:coop_standard:2',
        0,
      );
      if (first < 0.15 && second >= 0.15) {
        strikeSeed = candidate;
        break;
      }
    }
    expect(strikeSeed).toBeDefined();
    if (strikeSeed === undefined) return;
    const state = await freshRun(strikeSeed);
    const firstOrder = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog, seed: strikeSeed },
    );
    expect(firstOrder.code).toBe('STOCK_OUT');
    expect((firstOrder.data as Record<string, unknown>)['strike']).toBe(true);
    const secondOrder = tool('order_input').invoke(
      firstOrder.state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog, seed: strikeSeed },
    );
    expect(secondOrder.code).toBe('OK');
  });
});

describe('SSR-09 fractional lb/bu seed units round up to whole units', () => {
  test('canola on a 15-acre field plants with a rounded seedUnits', async () => {
    const state = await freshRun('ssr09');
    const baseField = state.fields[0];
    if (baseField === undefined) throw new Error('no field');
    const { zones: _zones, ...baseFieldWithoutZones } = baseField;
    const seedLot = {
      id: 'L-CANOLA',
      productId: 'seed-canola',
      quantity: 200,
      unit: 'lb',
      valueCents: 1000,
      seedLot: {
        lotKey: 'L-CANOLA',
        germinationPct: 96,
        vigor: 0.92,
        purity: 0.99,
        harvestYear: 0,
        storageCondition: 'climate_controlled' as const,
        certified: true,
        traitLicensed: true,
      },
    };
    const planted = tool('plant_field').invoke(
      {
        ...state,
        fields: state.fields.map((field) =>
          field.id === baseField.id
            ? { ...baseFieldWithoutZones, acres: 15 }
            : field,
        ),
        inventory: [...state.inventory, seedLot],
      },
      {
        fieldId: baseField.id,
        cropId: 'canola',
        seedUnits: 82.5,
        frostOverride: true,
        trafficOverride: true,
      },
      { catalog },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const effect = planted.state.workOrders.at(-1)?.effectData;
    expect(effect?.kind).toBe('plant_crop');
    if (effect?.kind !== 'plant_crop') return;
    expect(effect.seedUnits).toBe(83);
  });

  test('a fractional seed-count quantity is still rejected', async () => {
    const state = await freshRun('ssr09-neg');
    const planted = tool('plant_field').invoke(
      state,
      {
        fieldId: 'F-001',
        cropId: 'corn',
        seedUnits: 1_400_000.5,
        frostOverride: true,
      },
      { catalog },
    );
    expect(planted.code).toBe('VALIDATION_ERROR');
  });
});

describe('SSR-10 and SSR-11 seed pricing and the single fill helper', () => {
  test('seed carries a live price index with a commodity coupling beta', () => {
    const seedCorn = catalog.products.products.find(
      (product) => product.id === 'seed-corn',
    );
    expect(seedCorn?.price_index).toBe('seed');
    expect(
      catalog.products.price_indices.some((index) => index.id === 'seed'),
    ).toBe(true);
  });

  test('a variety premium applies to the order value even on 1-cent seed', async () => {
    const baseState = await freshRun('ssr11');
    const late: FarmState = {
      ...baseState,
      clock: {
        ...baseState.clock,
        day: 100,
        ticks: (baseState.clock.yearIndex * 365 + 99) * 4,
      },
    };
    const base = tool('order_input').invoke(
      late,
      { product: 'seed-corn', quantity: 100_000 },
      { catalog },
    );
    expect(base.code).toBe('OK');
    const baseCost = (base.data as Record<string, unknown>)[
      'costCents'
    ] as number;
    const variety = tool('order_input').invoke(
      base.state,
      {
        product: 'seed-corn',
        quantity: 100_000,
        variety: 'corn_full_110rm',
      },
      { catalog },
    );
    expect(variety.code).toBe('OK');
    const varietyData = variety.data as Record<string, unknown>;
    // A floor-priced seed SKU is quoted per acre of seed rate, so the 6%
    // variety premium is a real percentage of the order value.
    expect(varietyData['costCents']).toBeGreaterThan(baseCost);
    expect(varietyData['orderValuePremiumPct']).toBe(6);
  });

  test('persisted supplier stock caps the order through the shared fill helper', async () => {
    const state = await freshRun('ssr10');
    const capped: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        inputMarket: { stock: 40, reputation: 0 },
      },
    };
    const ordered = tool('order_input').invoke(
      capped,
      { product: 'fertilizer-n', quantity: 100 },
      { catalog },
    );
    expect(ordered.code).toBe('PARTIAL_FILL');
    expect((ordered.data as Record<string, unknown>)['fulfilledQuantity']).toBe(
      40,
    );
  });
});

describe('SSR-12 relicense_seed is idempotent', () => {
  test('relicensing an already licensed lot moves no cash', async () => {
    const state = await freshRun('ssr12');
    const ordered = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1000, savedSeed: true },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const scheduled = ordered.state.scheduled.find(
      (item) => item.kind === 'input_delivery',
    );
    if (scheduled === undefined) throw new Error('no scheduled order');
    const delivered = deliverDueInputOrders(
      morningOnDay(ordered.state, scheduled.dueDay ?? 2),
    );
    const lot = delivered.inventory.find(
      (candidate) => candidate.productId === 'seed-corn',
    );
    if (lot === undefined) throw new Error('no seed lot');
    const first = tool('relicense_seed').invoke(
      delivered,
      { seedLotId: lot.id },
      { catalog },
    );
    expect(first.code).toBe('OK');
    const afterFirst = first.state.finance.cashCents;
    const second = tool('relicense_seed').invoke(
      first.state,
      { seedLotId: lot.id },
      { catalog },
    );
    expect(second.code).toBe('OK');
    expect((second.data as Record<string, unknown>)['alreadyLicensed']).toBe(
      true,
    );
    expect((second.data as Record<string, unknown>)['fineCents']).toBe(0);
    expect(second.state.finance.cashCents).toBe(afterFirst);
  });
});

describe('SSR-14 a rationing substitute is named and catalog-priced', () => {
  test('a fertilizer shock reports the substitute SKU and its catalog price', async () => {
    const state = await freshRun('ssr14');
    const shocked: FarmState = {
      ...state,
      supplyShocks: {
        records: [
          {
            id: 'SS-FERT-TEST',
            shockId: 'shock-fertilizer-spike',
            category: 'fertilizer',
            status: 'active',
            startedYearIndex: state.clock.yearIndex,
            startedDay: state.clock.day,
            expiresYearIndex: state.clock.yearIndex,
            expiresDay: state.clock.day + 10,
            severity: 0.6,
            priceMultiplier: 1.8,
            rationingPct: 50,
            affectedProductCategories: ['fertilizer'],
            substitutes: ['manure'],
          },
        ],
      },
    };
    const ordered = tool('order_input').invoke(
      shocked,
      { product: 'fertilizer-n', quantity: 100 },
      { catalog },
    );
    // SSH-01: substitute recovery recovers a share of the shortfall, it does
    // not cancel rationing. A 50% rationing cap with a 50% substitute still
    // leaves a shortfall, so the order is a PARTIAL_FILL and the substitute is
    // named for the agent to top up.
    expect(ordered.code).toBe('PARTIAL_FILL');
    const data = ordered.data as Record<string, unknown>;
    expect(data['substituteUsed']).toBe(true);
    expect(data['substituteSku']).toBe('manure');
    expect(data['substituteCatalogPriced']).toBe(true);
    expect(data['substituteUnitPriceCents']).toBe(2);
    expect(data['substituteUnit']).toBe('kg');
    expect(data['fulfilledQuantity']).toBeLessThan(100);
  });
});

describe('SSR-15 saved-seed quality is engine-derived', () => {
  test('caller germination/vigor/purity are rejected', async () => {
    const state = await freshRun('ssr15');
    for (const args of [
      {
        product: 'seed-corn',
        quantity: 1000,
        savedSeed: true,
        germinationPct: 100,
      },
      { product: 'seed-corn', quantity: 1000, savedSeed: true, vigor: 1 },
      { product: 'seed-corn', quantity: 1000, savedSeed: true, purity: 1 },
      { product: 'seed-corn', quantity: 1000, germinationPct: 100 },
    ]) {
      const result = tool('order_input').invoke(state, args, { catalog });
      expect(result.code).toBe('VALIDATION_ERROR');
    }
  });

  test('a saved-seed order mints engine quality, not caller quality', async () => {
    const state = await freshRun('ssr15-quality');
    const ordered = tool('order_input').invoke(
      state,
      {
        product: 'seed-corn',
        quantity: 1000,
        savedSeed: true,
        germTested: true,
      },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const seedLot = (ordered.data as Record<string, unknown>)['seedLot'] as
      | Record<string, unknown>
      | undefined;
    expect(seedLot?.['germinationPct']).toBe(75);
    expect(seedLot?.['vigor']).toBe(0.8);
    expect(seedLot?.['purity']).toBe(0.95);
    expect(seedLot?.['traitLicensed']).toBe(false);
  });
});

describe('dispatcher path smoke: seed order still reaches the live tool surface', () => {
  test('order_input through invokeTool fills a neutral order', async () => {
    const run = await createRun({ seed: 'ssr-dispatch' });
    const session = createSession(run);
    const result = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 1000,
    });
    expect(['OK', 'STOCK_OUT']).toContain(result.code);
  });
});
