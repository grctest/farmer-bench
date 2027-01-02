/** Flower seed and plug SKUs: ordering, planting identity, populations and observation. */
import { describe, expect, test } from 'bun:test';
import { cropEconomicIndicators } from '../../../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  seedPopulationBandFor,
  seedUnitsForSku,
} from '../../../src/farmbench/catalog/seed-populations.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  cancelInputOrder,
  deliverDueInputOrders,
  inputAvailability,
  inputAvailabilityFactor,
  inputMarketObservation,
  SEED_ENABLING_TOOL,
  seedProductMatchesCrop,
} from '../../../src/farmbench/engine/input-market.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  rankVarieties,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import {
  createSession,
  invokeTool as dispatchTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();

function invokeTool(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed });
}

/** Trusted supplier so seeded strikes never block the planting fixtures. */
function trustedSupplier(state: FarmState): FarmState {
  return {
    ...state,
    reputation: {
      ...(state.reputation ?? { counterparties: {} }),
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        'input_supplier:coop_standard': {
          score: 100,
          defaults: 0,
          violations: 0,
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
          lastReason: 'flower fixture supplier',
        },
      },
    },
  };
}

/** Shrinks the opening field to one acre over two half-acre zones. */
function oneAcreState(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  return trustedSupplier({
    ...state,
    fields: state.fields.map((candidate, index) =>
      index === 0
        ? {
            ...candidate,
            acres: 1,
            zones: (candidate.zones ?? []).map((zone) => ({
              ...zone,
              acres: 0.5,
            })),
          }
        : candidate,
    ),
  });
}

function morningClock(yearIndex: number, day: number) {
  return clockAtTick(
    (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf('morning'),
  );
}

async function orderAndDeliver(
  state: FarmState,
  product: string,
  quantity: number,
  seed: string,
  extra: Record<string, unknown> = {},
): Promise<{ state: FarmState; lotId: string; orderId: string }> {
  const ordered = invokeTool(
    'order_input',
    state,
    { product, quantity, ...extra },
    seed,
  );
  if (ordered.code !== 'OK') {
    throw new Error(
      `order failed: ${ordered.code} ${JSON.stringify(ordered.data)}`,
    );
  }
  const scheduled = ordered.state.scheduled.at(-1);
  if (scheduled === undefined) throw new Error('missing scheduled order');
  const morning: FarmState = {
    ...ordered.state,
    clock: morningClock(scheduled.dueYearIndex ?? 0, scheduled.dueDay ?? 1),
  };
  const delivered = deliverDueInputOrders(morning);
  const lot = delivered.inventory.find(
    (candidate) => candidate.id === scheduled.inventoryLotId,
  );
  if (lot === undefined) throw new Error('plug lot was not delivered');
  return { state: delivered, lotId: lot.id, orderId: scheduled.id };
}

describe('FLW-01/07/13 flower seed and plug planting', () => {
  test('a plug lot satisfies the cut_flowers plant gate and books one seed debit', async () => {
    const run = await createRun({ seed: 'flw01-plug-plant-b' });
    const state = oneAcreState(run.state);
    const fieldId = state.fields[0]?.id ?? '';
    const supplied = await orderAndDeliver(
      state,
      'plug-cut_flowers',
      45_000,
      'flw01-plug-plant-b',
    );
    expect(seedUnitsForSku('plug-cut_flowers', 45_000)).toBe(45_000);
    const planted = createPlantingWorkOrder(
      supplied.state,
      {
        fieldId,
        cropId: 'cut_flowers',
        seedUnits: 45_000,
        seedLotId: supplied.lotId,
        frostOverride: true,
      },
      { catalog, seed: 'flw01-plug-plant-b' },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const workOrder = planted.state.workOrders.at(-1);
    if (workOrder === undefined) throw new Error('missing plant work order');
    // The plug lot was consumed once and the seed ledger carries one debit.
    expect(
      planted.state.inventory.some((lot) => lot.productId.startsWith('plug-')),
    ).toBe(false);
    const seedDebits = planted.state.ledger.postings.flatMap((posting) =>
      posting.entries.filter(
        (entry) => entry.accountId === 'seed' && entry.direction === 'debit',
      ),
    );
    expect(seedDebits).toHaveLength(1);
    expect(seedDebits[0]?.amountCents).toBeGreaterThan(0);
    // Zoned default path persists the flower population band on every zone.
    let committed = planted.state;
    for (const zone of workOrder.zones ?? []) {
      committed = applyZoneDECommit(
        committed,
        workOrder,
        zone.id,
        { ...planted.state.clock, phase: 'afternoon' },
        catalog.crops,
      );
    }
    const plantedField = committed.fields.find(
      (candidate) => candidate.id === fieldId,
    );
    const band = seedPopulationBandFor('cut_flowers');
    for (const zone of plantedField?.zones ?? []) {
      expect(zone.cropStand?.cropId).toBe('cut_flowers');
      expect(zone.cropStand?.targetPlantsPerAcre).toBe(45_000);
      expect(zone.cropStand?.targetPlantsPerAcre).toBeGreaterThanOrEqual(
        band.minSeedsPerAcre,
      );
      expect(zone.cropStand?.targetPlantsPerAcre).toBeLessThanOrEqual(
        band.maxSeedsPerAcre,
      );
    }
  });

  test('a short plug order is refused with enablingTool order_input', async () => {
    const run = await createRun({ seed: 'flw01-short-plug' });
    const state = oneAcreState(run.state);
    const fieldId = state.fields[0]?.id ?? '';
    const supplied = await orderAndDeliver(
      state,
      'plug-cut_flowers',
      5_000,
      'flw01-short-plug',
    );
    const planted = createPlantingWorkOrder(
      supplied.state,
      {
        fieldId,
        cropId: 'cut_flowers',
        seedUnits: 45_000,
        seedLotId: supplied.lotId,
        frostOverride: true,
      },
      { catalog, seed: 'flw01-short-plug' },
    );
    expect(planted.code).toBe('INSUFFICIENT_INVENTORY');
    expect((planted.data as { enablingTool?: string }).enablingTool).toBe(
      'order_input',
    );
  });

  test('plug SKUs publish a structured cells-to-seeds conversion', async () => {
    const products = await loadCatalogBundle();
    for (const id of ['plug-cut_flowers', 'plug-sunflower_flowers']) {
      const product = products.products.products.find(
        (candidate) => candidate.id === id,
      );
      expect(product?.seeds_per_unit).toBe(1);
      expect(product?.saved_seed_allowed).toBe(false);
    }
  });
});

describe('FLW-03 flower saved-seed and relicensing guard', () => {
  test('saving flower seed is refused while a non-hybrid crop can still be saved', async () => {
    const run = await createRun({ seed: 'flw03-saved' });
    const flower = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      {
        product: 'seed-cut_flowers',
        quantity: 1_000,
        savedSeed: true,
      },
      'flw03-saved',
    );
    expect(flower.code).toBe('SAVED_SEED_NOT_ELIGIBLE');
    const plug = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      {
        product: 'plug-cut_flowers',
        quantity: 1_000,
        savedSeed: true,
      },
      'flw03-saved',
    );
    expect(plug.code).toBe('SAVED_SEED_NOT_ELIGIBLE');
    const barley = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      { product: 'seed-barley', quantity: 1_000, savedSeed: true },
      'flw03-saved',
    );
    expect(barley.code).toBe('OK');
  });

  test('a saved non-trait lot is not blocked and has no relicensing breach', async () => {
    const run = await createRun({ seed: 'flw03-nontrait' });
    const state = oneAcreState(run.state);
    const fieldId = state.fields[0]?.id ?? '';
    const supplied = await orderAndDeliver(
      state,
      'seed-barley',
      100_000,
      'flw03-nontrait',
      { savedSeed: true },
    );
    const lot = supplied.state.inventory.find(
      (candidate) => candidate.id === supplied.lotId,
    );
    expect(lot?.seedLot?.traitLicensed).toBeUndefined();
    const planted = createPlantingWorkOrder(
      supplied.state,
      {
        fieldId,
        cropId: 'barley',
        seedUnits: 100_000,
        seedLotId: supplied.lotId,
        frostOverride: true,
      },
      { catalog, seed: 'flw03-nontrait' },
    );
    expect(planted.code).not.toBe('LICENSE_REQUIRED');
  });

  test('relicense_seed refuses a lot with no trait-licence requirement', async () => {
    const run = await createRun({ seed: 'flw03-relicense' });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-NO-TRAIT',
          productId: 'seed-cut_flowers',
          quantity: 10,
          unit: 'seeds',
          valueCents: 100,
          seedLot: { lotKey: 'no-trait', certified: false },
        },
      ],
    };
    const relicensed = invokeTool(
      'relicense_seed',
      state,
      { seedLotId: 'L-NO-TRAIT' },
      'flw03-relicense',
    );
    expect(relicensed.code).toBe('VALIDATION_ERROR');
  });
});

describe('FLW-04 plug SKUs share the seed identity set', () => {
  test('cancelling a plug order forfeits the same deposit share as seed', async () => {
    const run = await createRun({ seed: 'flw04-deposit' });
    const ordered = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      { product: 'plug-cut_flowers', quantity: 1_000 },
      'flw04-deposit',
    );
    expect(ordered.code).toBe('OK');
    const orderData = ordered.data as {
      id: string;
      depositCents: number;
    };
    expect(orderData.depositCents).toBeGreaterThan(0);
    const cancelled = cancelInputOrder(ordered.state, orderData.id);
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { feeCents: number }).feeCents).toBeGreaterThan(
      0,
    );
  });

  test('fertilizer still refunds in full with no deposit', async () => {
    const run = await createRun({ seed: 'flw04-fert' });
    const ordered = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      { product: 'fertilizer-n', quantity: 10 },
      'flw04-fert',
    );
    expect(ordered.code).toBe('OK');
    const orderData = ordered.data as { id: string; depositCents: number };
    expect(orderData.depositCents).toBe(0);
    const cancelled = cancelInputOrder(ordered.state, orderData.id);
    expect((cancelled.data as { feeCents: number }).feeCents).toBe(0);
  });
});

describe('FLW-05 cross-crop seed lot aliasing', () => {
  test('a named oilseed sunflower lot cannot satisfy sunflower_flowers on the zoned path', async () => {
    const run = await createRun({ seed: 'flw05-alias' });
    const state = oneAcreState(run.state);
    const fieldId = state.fields[0]?.id ?? '';
    const supplied = await orderAndDeliver(
      state,
      'seed-sunflower',
      5_000,
      'flw05-alias',
    );
    const planted = createPlantingWorkOrder(
      supplied.state,
      {
        fieldId,
        cropId: 'sunflower_flowers',
        seedUnits: 5_000,
        seedLotId: supplied.lotId,
        frostOverride: true,
      },
      { catalog, seed: 'flw05-alias' },
    );
    expect(planted.code).toBe('VALIDATION_ERROR');
    expect(seedProductMatchesCrop('seed-sunflower', 'sunflower_flowers')).toBe(
      false,
    );
    expect(
      seedProductMatchesCrop('plug-sunflower_flowers', 'sunflower_flowers'),
    ).toBe(true);
    // The lot is still on hand, untouched by the refused plant order.
    expect(
      planted.state.inventory.some(
        (lot) => lot.id === supplied.lotId && lot.quantity === 5_000,
      ),
    ).toBe(true);
  });
});

describe('FLW-06 observation exposes in-transit seed and shortages', () => {
  test('buildObservation reports the input-market slice', async () => {
    const run = await createRun({ seed: 'flw06-obs' });
    const ordered = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      { product: 'seed-cut_flowers', quantity: 5_000 },
      'flw06-obs',
    );
    expect(ordered.code).toBe('OK');
    const observed = buildObservation(ordered.state, {
      catalog,
      seed: 'flw06-obs',
    });
    expect(observed.inputMarket?.scheduledInputOrders).toBeGreaterThan(0);
    expect(observed.inputMarket?.inputOrdersInTransitCents).toBeGreaterThan(0);
    // A short active plant order raises a seed-shortage alert with the seed tool.
    const field = ordered.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const shortState: FarmState = {
      ...ordered.state,
      scheduled: ordered.state.scheduled.filter(
        (item) => item.kind !== 'input_delivery',
      ),
      workOrders: [
        ...ordered.state.workOrders,
        {
          id: 'WO-SHORT-SEED',
          operation: 'plant',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: ordered.state.clock.ticks,
          dueDay: null,
          status: 'active',
          progressPct: 0,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: ordered.state.clock.ticks,
          lastProgressTick: null,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: {
            kind: 'plant_crop',
            cropId: 'cut_flowers',
            seedUnits: 45_000,
            seedUnit: 'seeds/ac',
            populationFactor: 1,
          },
        },
      ],
    };
    const market = inputMarketObservation(shortState);
    expect(market.seedShortageAlerts.length).toBeGreaterThan(0);
    expect(market.seedShortageAlerts[0]?.code).toBe('SEED_INVENTORY_SHORTAGE');
    expect(market.seedShortageAlerts[0]?.enablingTool).toBe(SEED_ENABLING_TOOL);
    expect(SEED_ENABLING_TOOL).toBe('order_input');
  });
});

describe('FLW-08 engine variety discovery for flower crops', () => {
  test('both flower crops expose their catalog varieties through the engine helper', () => {
    for (const cropId of ['cut_flowers', 'sunflower_flowers']) {
      const varieties = varietiesForCrop(cropId);
      expect(varieties.length).toBe(2);
      expect(new Set(varieties.map((variety) => variety.id)).size).toBe(2);
      expect(rankVarieties(cropId, 300, 0.2).length).toBe(2);
    }
    expect(varietiesForCrop('not_a_crop')).toEqual([]);
  });
});

describe('FLW-09 seed-state invariants', () => {
  test('unknown consumed work-order ids and invalid settlements throw', async () => {
    const run = await createRun({ seed: 'flw09-invariants' });
    const brokenState: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        inputMarketSeedConsumption: {
          workOrderIds: ['MISSING-WO'],
        },
      },
    };
    expect(() => assertStateInvariants(brokenState)).toThrow(TypeError);
    expect(() => assertStateInvariants(run.state)).not.toThrow();
  });
});

describe('FLW-10 order_input idempotency key', () => {
  test('a repeated key returns the original order without a second debit', async () => {
    const run = await createRun({ seed: 'flw10-idem' });
    const first = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      {
        product: 'seed-cut_flowers',
        quantity: 1_000,
        idempotencyKey: 'flower-order-1',
      },
      'flw10-idem',
    );
    expect(first.code).toBe('OK');
    const firstData = first.data as { id: string; depositCents: number };
    const second = invokeTool(
      'order_input',
      first.state,
      {
        product: 'seed-cut_flowers',
        quantity: 1_000,
        idempotencyKey: 'flower-order-1',
      },
      'flw10-idem',
    );
    expect(second.code).toBe('OK');
    const secondData = second.data as {
      id: string;
      depositCents: number;
      idempotentReplay?: boolean;
    };
    expect(secondData.id).toBe(firstData.id);
    expect(secondData.depositCents).toBe(firstData.depositCents);
    expect(secondData.idempotentReplay).toBe(true);
    expect(
      second.state.scheduled.filter((item) => item.kind === 'input_delivery')
        .length,
    ).toBe(
      first.state.scheduled.filter((item) => item.kind === 'input_delivery')
        .length,
    );
    expect(second.state.ledger.postings.length).toBe(
      first.state.ledger.postings.length,
    );
  });
});

describe('FLW-10 dispatcher boundary', () => {
  test('order_input accepts the idempotency key through the tool boundary', async () => {
    const run = await createRun({ seed: 'flw10-dispatcher-idem' });
    const session = createSession(run);
    const first = await dispatchTool(session, 'order_input', {
      product: 'seed-cut_flowers',
      quantity: 100,
      idempotencyKey: 'dispatcher-key-1',
    });
    expect(first.code).toBe('OK');
    const second = await dispatchTool(session, 'order_input', {
      product: 'seed-cut_flowers',
      quantity: 100,
      idempotencyKey: 'dispatcher-key-1',
    });
    expect(second.code).toBe('OK');
    expect(
      (second.data as { idempotentReplay?: boolean }).idempotentReplay,
    ).toBe(true);
  });
});

describe('FLW-11/12/16 provisional economics and delivery recovery', () => {
  test('neutral supplier standing fills the full order', () => {
    expect(inputAvailabilityFactor(0.5)).toBe(1);
    expect(inputAvailability(1_000, 1_000, 0.5)).toBe(1_000);
  });

  test('crop indicators expose the supplier bulk seed cost', async () => {
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined) throw new Error('missing corn');
    const indicators = cropEconomicIndicators(
      corn,
      catalog.products,
      catalog.equipment,
    );
    expect(indicators.seedCostCentsPerAcre).toBe(10_120);
    expect(indicators.seedCostBulkCentsPerAcre).toBeLessThan(10_120);
    expect(indicators.seedCostBulkCentsPerAcre).toBe(Math.round(10_120 * 0.9));
  });

  test('a skipped morning is caught up with a late-delivery notice', async () => {
    const run = await createRun({ seed: 'flw16-late' });
    const ordered = invokeTool(
      'order_input',
      trustedSupplier(run.state),
      { product: 'seed-cut_flowers', quantity: 1_000 },
      'flw16-late',
    );
    expect(ordered.code).toBe('OK');
    const scheduled = ordered.state.scheduled.at(-1);
    if (scheduled === undefined) throw new Error('missing schedule');
    const afternoon: FarmState = {
      ...ordered.state,
      clock: clockAtTick(
        ((scheduled.dueYearIndex ?? 0) * 365 + (scheduled.dueDay ?? 1) - 1) *
          4 +
          PHASES.indexOf('afternoon'),
      ),
    };
    expect(deliverDueInputOrders(afternoon).scheduled.length).toBe(
      afternoon.scheduled.length,
    );
    const lateMorning: FarmState = {
      ...ordered.state,
      clock: morningClock(
        scheduled.dueYearIndex ?? 0,
        (scheduled.dueDay ?? 1) + 1,
      ),
    };
    const delivered = deliverDueInputOrders(lateMorning);
    expect(
      delivered.notices.some((notice) => notice.code === 'INPUT_DELIVERY_LATE'),
    ).toBe(true);
  });
});
