/** Regression: the planted seed lot's establishment factor must survive the inventory draw-down. */
import { describe, expect, test } from 'bun:test';
import {
  grossRevenueCentsPerAcre,
  seedCostCentsPerAcre,
} from '../../../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { seedSkuSeedCounts } from '../../../src/farmbench/catalog/realism.ts';
import {
  registerSeedSkuSeedCounts,
  seedRateSeedsPerAcre,
} from '../../../src/farmbench/catalog/seed-populations.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  applyCropWorkOrderCompletion,
  seedLotEstablishmentFactor,
  seedLotFactorAtBooking,
  settledSeedLotEstablishmentFactor,
} from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  SeedLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();

const BOUND_PLANTER = {
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
};

function withPlanter(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === BOUND_PLANTER.machineId
          ? { ...machine, attachmentId: 'planter_8row' }
          : machine,
      ),
    },
  };
}

function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

const LOW_GERM_LOT: SeedLotState = {
  lotKey: 'low-germ',
  germinationPct: 80,
  vigor: 0.9,
  purity: 1,
  storageCondition: 'climate_controlled',
  certified: true,
};

describe('seed-lot quality survives the planting draw', () => {
  test('a lot bought exactly to size still prices its establishment factor at completion', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-consumed' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = clockOn(
      run.state.clock.yearIndex,
      121,
      run.state.clock.phase,
    );
    const lotState: SeedLotState = {
      ...LOW_GERM_LOT,
      harvestYear: clock.yearIndex,
    };
    const factor = seedLotEstablishmentFactor(lotState, clock);
    expect(factor).toBeCloseTo(0.72, 2);

    const need = Math.ceil(33500 * base.acres);
    const seeded = withPlanter({
      ...run.state,
      clock,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-LOW-GERM',
          productId: 'seed-corn',
          quantity: need,
          unit: 'seeds',
          valueCents: 1000,
          seedLot: lotState,
        },
      ],
    });
    expect(seedLotFactorAtBooking(seeded, 'L-LOW-GERM', clock)).toBe(factor);

    const planted = createPlantingWorkOrder(
      seeded,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: 'L-LOW-GERM',
        tenderCleanoutVerified: true,
        ...BOUND_PLANTER,
      },
      { catalog, seed: 'chunk-a-lot-consumed' },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    // The lot is drawn to zero and dropped from live inventory.
    expect(
      planted.state.inventory.find(
        (candidate) => candidate.id === 'L-LOW-GERM',
      ),
    ).toBeUndefined();
    const order = planted.state.workOrders.at(-1);
    if (order === undefined) throw new Error('planting order missing');
    const effect = order.effectData;
    if (effect?.kind !== 'plant_crop') throw new Error('not a plant effect');
    expect(effect.seedLotId).toBe('L-LOW-GERM');
    expect(effect.seedLotFactor).toBe(factor);

    const completed = applyCropWorkOrderCompletion(
      { ...planted.state, clock },
      { ...order, status: 'complete' },
      catalog.crops,
      clock,
    );
    const stand = completed.fields[0]?.cropStand;
    if (stand === undefined) throw new Error('no stand');
    // Control: the same planting with the lot factor neutralised.
    const control = applyCropWorkOrderCompletion(
      { ...planted.state, clock },
      {
        ...order,
        status: 'complete',
        effectData: { ...effect, seedLotFactor: 1 },
      },
      catalog.crops,
      clock,
    );
    const controlQuality = control.fields[0]?.cropStand?.seedQuality ?? 0;
    expect(controlQuality).toBeGreaterThan(0);
    // The consumed lot's 0.72 factor reaches the stand.
    expect(stand.seedQuality).toBeLessThan(controlQuality);
    expect(stand.seedQuality / controlQuality).toBeCloseTo(factor, 2);
  });

  test('an auto-selected lot (no seedLotId) keeps its factor after consumption', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-auto' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = clockOn(
      run.state.clock.yearIndex,
      121,
      run.state.clock.phase,
    );
    const lotState: SeedLotState = {
      ...LOW_GERM_LOT,
      lotKey: 'auto-low-germ',
      harvestYear: clock.yearIndex,
    };
    const need = Math.ceil(33500 * base.acres);
    const seeded = withPlanter({
      ...run.state,
      clock,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-AUTO-LOW',
          productId: 'seed-corn',
          quantity: need,
          unit: 'seeds',
          valueCents: 1000,
          seedLot: lotState,
        },
      ],
    });
    const planted = createPlantingWorkOrder(
      seeded,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        tenderCleanoutVerified: true,
        ...BOUND_PLANTER,
      },
      { catalog, seed: 'chunk-a-lot-auto' },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const order = planted.state.workOrders.at(-1);
    if (order === undefined) throw new Error('planting order missing');
    const effect = order.effectData;
    if (effect?.kind !== 'plant_crop') throw new Error('not a plant effect');
    expect(effect.seedLotFactor).toBe(
      seedLotEstablishmentFactor(lotState, clock),
    );
    expect(
      planted.state.inventory.find(
        (candidate) => candidate.id === 'L-AUTO-LOW',
      ),
    ).toBeUndefined();
  });

  test('a healthy current-year lot stays neutral and an untested saved lot is docked', () => {
    const run_clock = clockOn(1, 121, 'morning');
    const healthy = seedLotEstablishmentFactor(
      {
        lotKey: 'healthy',
        germinationPct: 100,
        vigor: 1,
        purity: 1,
        storageCondition: 'climate_controlled',
        certified: true,
        harvestYear: run_clock.yearIndex,
      },
      run_clock,
    );
    expect(healthy).toBe(1);
    const untestedSaved = seedLotEstablishmentFactor(
      {
        lotKey: 'saved',
        germinationPct: 100,
        vigor: 1,
        purity: 1,
        storageCondition: 'climate_controlled',
        certified: false,
        harvestYear: run_clock.yearIndex,
      },
      run_clock,
    );
    expect(untestedSaved).toBeCloseTo(0.8, 2);
  });

  test('the settled factor is recovered from the persisted seed settlement', async () => {
    const run = await createRun({ seed: 'chunk-a-lot-settle' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = clockOn(
      run.state.clock.yearIndex,
      121,
      run.state.clock.phase,
    );
    const lotState: SeedLotState = {
      ...LOW_GERM_LOT,
      lotKey: 'settled-low-germ',
      harvestYear: clock.yearIndex,
    };
    const need = Math.ceil(33500 * base.acres);
    const seeded = withPlanter({
      ...run.state,
      clock,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SETTLED-LOW',
          productId: 'seed-corn',
          quantity: need,
          unit: 'seeds',
          valueCents: 1000,
          seedLot: lotState,
        },
      ],
    });
    const planted = createPlantingWorkOrder(
      seeded,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        seedLotId: 'L-SETTLED-LOW',
        tenderCleanoutVerified: true,
        ...BOUND_PLANTER,
      },
      { catalog, seed: 'chunk-a-lot-settle' },
    );
    const order = planted.state.workOrders.at(-1);
    if (order === undefined) throw new Error('planting order missing');
    expect(
      settledSeedLotEstablishmentFactor(planted.state, order.id, clock),
    ).toBe(seedLotEstablishmentFactor(lotState, clock));
  });
});

describe('zoned planting keeps the consumed seed-lot factor', () => {
  test('a zone stand prices the booked lot factor after the lot is gone', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const clock = clockOn(base.clock.yearIndex, 121, base.clock.phase);
    const lotState: SeedLotState = {
      ...LOW_GERM_LOT,
      harvestYear: clock.yearIndex,
    };
    const factor = seedLotEstablishmentFactor(lotState, clock);
    const zonedField: FarmState['fields'][number] = {
      ...field,
      soilClass: 'B',
      soil: { ...field.soil, temperatureC: 20 },
      zones: [
        {
          id: 'Z-01',
          acres: field.acres / 2,
          soilClass: 'B',
          yieldPotentialPct: 100,
        },
        {
          id: 'Z-02',
          acres: field.acres / 2,
          soilClass: 'B',
          yieldPotentialPct: 100,
        },
      ],
      zoneSoils: { 'Z-01': field.soil, 'Z-02': field.soil },
      zoneHistories: {},
      fieldHistory: [],
    };
    const state: FarmState = {
      ...base,
      clock,
      fields: [zonedField],
      inventory: [],
      workOrders: [],
    };
    const order: WorkOrderState = {
      id: 'WO-ZONE-LOT-FACTOR',
      operation: 'plant',
      fieldId: zonedField.id,
      acres: zonedField.acres,
      zones: [
        { id: 'Z-01', acres: zonedField.acres / 2 },
        { id: 'Z-02', acres: zonedField.acres / 2 },
      ],
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33500 * zonedField.acres,
        seedUnit: 'seeds',
        populationFactor: 1,
        seedQuality: 1,
        seedLotId: 'L-GONE',
        seedLotFactor: factor,
      },
    } as unknown as WorkOrderState;
    const committed = applyZoneDECommit(
      state,
      order,
      'Z-01',
      clock,
      catalog.crops,
      'chunk-a-zone-lot',
    );
    const zone = committed.fields[0]?.zones?.find((row) => row.id === 'Z-01');
    const stand = zone?.cropStand;
    if (stand === undefined) throw new Error('no zoned stand');
    expect(stand.seedQuality).toBeCloseTo(factor, 2);
  });
});

describe('floor-priced seed SKUs quote the per-acre seed-cost basis', () => {
  test('one acre of seed costs no more than the catalog indicator and never exceeds gross revenue', async () => {
    const run = await createRun({ seed: 'chunk-a-seed-price' });
    const orderInput = findTool('order_input');
    if (orderInput === undefined) throw new Error('missing order_input');
    const floorProducts = catalog.products.products.filter(
      (product) =>
        product.category === 'seed' &&
        product.base_price.unit === 'seeds' &&
        product.base_price.amount_cents <= 1,
    );
    expect(floorProducts.length).toBeGreaterThan(0);
    for (const product of floorProducts) {
      const cropId = product.id.replace(/^seed-/, '');
      const crop = catalog.crops.crops.find(
        (candidate) => candidate.id === cropId,
      );
      if (crop === undefined) throw new Error(`missing crop ${cropId}`);
      const rate = crop.planting.seed_rates.find(
        (row) => row.unit.split('/')[0] === 'seeds',
      );
      if (rate === undefined) throw new Error(`missing seed rate ${cropId}`);
      const indicator = seedCostCentsPerAcre(crop, catalog.products);
      const gross = grossRevenueCentsPerAcre(crop);
      if (indicator === null || gross === null) {
        throw new Error(`missing economics for ${cropId}`);
      }
      const quantity = Math.round(rate.quantity);
      let ordered = orderInput.invoke(
        run.state,
        { product: product.id, quantity },
        { catalog, seed: 'chunk-a-seed-price' },
      );
      let attempt = 0;
      while (ordered.code === 'STOCK_OUT' && attempt < 6) {
        attempt += 1;
        ordered = orderInput.invoke(
          run.state,
          { product: product.id, quantity },
          { catalog, seed: `chunk-a-seed-price-${attempt}` },
        );
      }
      if (
        ordered.code === 'STOCK_OUT' ||
        ordered.code === 'INSUFFICIENT_FUNDS'
      ) {
        continue;
      }
      const data = ordered.data as Record<string, unknown>;
      expect(data['priceBasis']).toBe('acre');
      expect(data['priceBasisSeedsPerAcre']).toBe(rate.quantity);
      const costCents = data['costCents'] as number;
      expect(costCents).toBeLessThanOrEqual(indicator);
      expect(costCents).toBeLessThan(gross);
    }
  });
});

describe('planted variety traits come from the run catalog bundle', () => {
  test('a modified catalog variety trait settles the stand instead of the shipped JSON', async () => {
    const run = await createRun({ seed: 'chunk-a-variety-bundle' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = clockOn(
      run.state.clock.yearIndex,
      121,
      run.state.clock.phase,
    );
    const modifiedCatalog = {
      ...catalog,
      varieties: {
        ...catalog.varieties,
        varieties: catalog.varieties.varieties.map((variety) =>
          variety.id === 'corn_full_110rm'
            ? { ...variety, disease_resistance_pct: 20 }
            : variety,
        ),
      },
    };
    const need = Math.ceil(33500 * base.acres);
    const seeded = withPlanter({
      ...run.state,
      clock,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-VAR-CORN',
          productId: 'seed-corn::corn_full_110rm',
          quantity: need,
          unit: 'seeds',
          valueCents: 1000,
        },
      ],
    });
    const planted = createPlantingWorkOrder(
      seeded,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        variety: 'corn_full_110rm',
        tenderCleanoutVerified: true,
        ...BOUND_PLANTER,
      },
      { catalog: modifiedCatalog, seed: 'chunk-a-variety-bundle' },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const order = planted.state.workOrders.at(-1);
    if (order === undefined) throw new Error('planting order missing');
    const effect = order.effectData;
    if (effect?.kind !== 'plant_crop') throw new Error('not a plant effect');
    expect(effect.varietyTraits?.diseaseResistance).toBeCloseTo(0.2, 6);

    const completed = applyCropWorkOrderCompletion(
      { ...planted.state, clock },
      { ...order, status: 'complete' },
      modifiedCatalog.crops,
      clock,
    );
    const stand = completed.fields[0]?.cropStand;
    const shipped = applyCropWorkOrderCompletion(
      { ...planted.state, clock },
      {
        ...order,
        status: 'complete',
        effectData: { ...effect, varietyTraits: undefined },
      },
      catalog.crops,
      clock,
    );
    const shippedStand = shipped.fields[0]?.cropStand;
    if (stand === undefined || shippedStand === undefined) {
      throw new Error('no stand');
    }
    expect(stand.sensitivities?.[3]).not.toBeCloseTo(
      shippedStand.sensitivities?.[3] ?? 0,
      6,
    );
  });
});

describe('the realism seed_skus rows are the seeds-per-pound authority', () => {
  test('a published seeds/lb row drives the population conversion', () => {
    const rows = seedSkuSeedCounts(catalog.realism);
    expect(rows.get('alfalfa')).toBe(200_000);
    expect(
      seedRateSeedsPerAcre('alfalfa', { quantity: 17.5, unit: 'lb/ac' }),
    ).toBe(3_500_000);
    registerSeedSkuSeedCounts(new Map([['alfalfa', 250_000]]));
    expect(
      seedRateSeedsPerAcre('alfalfa', { quantity: 17.5, unit: 'lb/ac' }),
    ).toBe(4_375_000);
    registerSeedSkuSeedCounts(rows);
  });
});

describe('seed quote and ignored-arg parity on the planting surface', () => {
  test('get_input_market quotes the variety-adjusted seed price before ordering', async () => {
    const run = await createRun({ seed: 'chunk-a-variety-quote' });
    const market = findTool('get_input_market');
    if (market === undefined) throw new Error('missing get_input_market');
    const base = market.invoke(run.state, {}, { catalog, seed: 'probe' });
    expect(
      (base.data as Record<string, unknown>)['varietyQuote'],
    ).toBeUndefined();
    const filtered = market.invoke(
      run.state,
      { variety: 'corn_full_110rm' },
      { catalog, seed: 'probe' },
    );
    expect(filtered.code).toBe('OK');
    const quote = (filtered.data as Record<string, unknown>)[
      'varietyQuote'
    ] as Record<string, unknown>;
    expect(quote['varietyId']).toBe('corn_full_110rm');
    expect(quote['productId']).toBe('seed-corn::corn_full_110rm');
    expect(quote['seedCostPremiumPct']).toBe(6);
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined) throw new Error('missing corn crop');
    const indicator = seedCostCentsPerAcre(corn, catalog.products);
    if (indicator === null) throw new Error('missing corn seed indicator');
    const effective = quote['effectivePremiumPct'] as number;
    expect(quote['priceBasisCentsPerAcre']).toBe(
      Math.round(indicator * (1 + effective / 100)),
    );
    const unknown = market.invoke(
      run.state,
      { variety: 'not_a_variety' },
      { catalog, seed: 'probe' },
    );
    expect(unknown.code).toBe('UNKNOWN_ID');
  });

  test('the whole-field planter echoes a dropped populationFactor', async () => {
    const run = await createRun({ seed: 'chunk-a-pop-factor' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing field');
    const clock = clockOn(
      run.state.clock.yearIndex,
      121,
      run.state.clock.phase,
    );
    const need = Math.ceil(33500 * base.acres);
    const seeded = withPlanter({
      ...run.state,
      clock,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-POPFACTOR',
          productId: 'seed-corn',
          quantity: need * 2,
          unit: 'seeds',
          valueCents: 1000,
        },
      ],
    });
    const planted = createPlantingWorkOrder(
      seeded,
      {
        fieldId: base.id,
        cropId: 'corn',
        seedUnits: need,
        populationFactor: 0.5,
        tenderCleanoutVerified: true,
        ...BOUND_PLANTER,
      },
      { catalog, seed: 'chunk-a-pop-factor' },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const data = planted.data as Record<string, unknown>;
    expect(data['ignoredArgs']).toContain('populationFactor');
  });
});
