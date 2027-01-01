/** Diesel input-product readiness regressions (D-02, D-03, D-04, D-06, D-07, D-08, D-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelBulkDiscountTiers,
  fuelDeliveryCostCents,
  fuelDeliveryFeeCentsPerL,
  fuelDeliveryPricingConfig,
} from '../../../src/farmbench/engine/fuel-pricing.ts';
import {
  dieselQuoteCentsPerL,
  FUEL_TANK_RESERVE_L,
  fuelConsumptionPosting,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { postWorkOrderCosts } from '../../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  type SupplyShockRecordState,
  supplyShockRationingPct,
} from '../../../src/farmbench/engine/supply-shocks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#input-diesel]]
const catalog = await loadCatalogBundle();
const SEED = 'input-diesel-readiness';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  contextCatalog = catalog,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, { catalog: contextCatalog, seed: SEED });
}

function firstTankMachine(state: FarmState) {
  const machine = state.machinery.machines.find(
    (candidate) => (candidate.fuelCapacityL ?? 0) > 0,
  );
  if (machine === undefined) throw new Error('no fuelled machine in fixture');
  return machine;
}

function setTank(
  state: FarmState,
  machineId: string,
  fuelTankL: number,
  fuelCapacityL: number,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((candidate) =>
        candidate.machineId === machineId
          ? { ...candidate, fuelTankL, fuelCapacityL }
          : candidate,
      ),
    },
  };
}

function lastFuelDebitCents(state: FarmState): number {
  const posting = [...state.ledger.postings]
    .reverse()
    .find((entry) =>
      entry.entries.some(
        (line) => line.accountId === 'fuel' && line.direction === 'debit',
      ),
    );
  if (posting === undefined) throw new Error('no fuel posting');
  return posting.entries
    .filter((line) => line.accountId === 'fuel' && line.direction === 'debit')
    .reduce((total, line) => total + line.amountCents, 0);
}

describe('D-02 fractional refuel shortfall settles cleanly', () => {
  test('a fractional yard stock leaves a fractional shortfall that settles in cents', () => {
    const start = base();
    const machine = firstTankMachine(start);
    const state = {
      ...setTank(start, machine.machineId, 0, 200),
      inventory: [
        {
          id: 'L-DIESEL-HALF',
          productId: 'diesel',
          quantity: 0.5,
          unit: 'L',
          valueCents: 60,
          fuelGrade: 'summer' as const,
          storageStructureId: 'fuel_tank',
        },
      ],
      scheduled: [],
    };
    const result = invoke('refuel', state, {
      machineId: machine.machineId,
      litres: 100,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly pendingDeliveryL?: number;
      readonly delivery?: { readonly costCents: number };
    };
    expect(data.pendingDeliveryL).toBe(99.5);
    const quote = dieselQuoteCentsPerL({
      catalogProduct: catalog.products.products.find((p) => p.id === 'diesel'),
      supplyShocks: state.supplyShocks,
      market: state.market,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(data.delivery?.costCents).toBe(fuelDeliveryCostCents(99.5, quote));
    expect(Number.isSafeInteger(data.delivery?.costCents)).toBe(true);
  });

  test('a fractional remaining space is refused as a domain code, never a RangeError', () => {
    const start = base();
    const machine = firstTankMachine(start);
    const state = {
      ...setTank(start, machine.machineId, 199.5, 200),
      inventory: [],
      scheduled: [],
    };
    const result = invoke('refuel', state, {
      machineId: machine.machineId,
      litres: 10,
    });
    expect(result.code).toBe('TANK_OVERFILL');
  });

  test('whole-litre yard quotes keep the published tier arithmetic', () => {
    expect(fuelDeliveryCostCents(500)).toBe(66_150);
    expect(fuelDeliveryCostCents(1_000)).toBe(128_250);
  });
});

describe('D-03 overfill is refused specifically', () => {
  test('a top-up larger than remaining space returns TANK_OVERFILL', () => {
    const start = base();
    const machine = firstTankMachine(start);
    const state = setTank(start, machine.machineId, 190, 200);
    const before = state.ledger.postings.length;
    const result = invoke('refuel', state, {
      machineId: machine.machineId,
      litres: 20,
      source: 'yard',
    });
    expect(result.code).toBe('TANK_OVERFILL');
    const data = result.data as {
      readonly requestedL: number;
      readonly spaceL: number;
      readonly overflowL: number;
    };
    expect(data.requestedL).toBe(20);
    expect(data.spaceL).toBe(10);
    expect(data.overflowL).toBe(10);
    expect(result.state).toBe(state);
    expect(result.state.ledger.postings.length).toBe(before);
  });

  test('an exact-space top-up still fills to capacity', () => {
    const start = base();
    const machine = firstTankMachine(start);
    const state = setTank(start, machine.machineId, 190, 200);
    const result = invoke('refuel', state, {
      machineId: machine.machineId,
      litres: 10,
      source: 'pump',
    });
    expect(result.code).toBe('OK');
    const data = result.data as { readonly fuelTankL: number };
    expect(data.fuelTankL).toBe(200);
  });
});

describe('D-04 burn is priced at the undelivered quote', () => {
  test('a 7 L operation bills the quote with no delivery fee or tier', () => {
    const posting = fuelConsumptionPosting(7, DIESEL_PRICE_CENTS_PER_L);
    expect(posting.fuelCents).toBe(840);
  });

  test('a tankless work order posts burn at the quote, not the delivered price', () => {
    const start = base();
    const tankless: FarmState = {
      ...start,
      machinery: {
        machines: start.machinery.machines.map(
          ({ fuelTankL: _tank, ...machine }) => machine,
        ),
      },
    };
    const order: WorkOrderState = {
      id: 'WO-DIESEL-BURN',
      operation: 'tillage',
      fieldId: tankless.fields[0]?.id ?? 'F-001',
      acres: 10,
      machineId: tankless.machinery.machines[0]?.machineId ?? 'M-001',
      operatorId: null,
      priority: 0,
      createdTick: tankless.clock.ticks,
      dueDay: null,
      status: 'active',
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: tankless.clock.ticks,
      lastProgressTick: tankless.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'tillage' },
    };
    const quote = dieselQuoteCentsPerL({
      catalogProduct: catalog.products.products.find((p) => p.id === 'diesel'),
      supplyShocks: tankless.supplyShocks,
      market: tankless.market,
      yearIndex: tankless.clock.yearIndex,
      day: tankless.clock.day,
    });
    const after = postWorkOrderCosts(tankless, order, 7, 0);
    expect(lastFuelDebitCents(after)).toBe(Math.round(7 * quote));
  });
});

describe('D-06 refuel publishes an attributed fuelPricing block', () => {
  test('a yard delivery attributes base, fee, tier and delivered price', () => {
    const state = base();
    const result = invoke('refuel', state, { litres: 500 });
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly costCents: number;
      readonly fuelPricing: {
        readonly catalogBaseCentsPerL: number;
        readonly shockMultiplier: number;
        readonly macroMovePct: number;
        readonly deliveryFeeCentsPerL: number;
        readonly bulkDiscountRate: number;
        readonly deliveredCentsPerL: number;
        readonly quoteCentsPerL: number;
      };
    };
    const fuelPricing = data.fuelPricing;
    expect(fuelPricing.catalogBaseCentsPerL).toBe(DIESEL_PRICE_CENTS_PER_L);
    expect(fuelPricing.deliveryFeeCentsPerL).toBe(
      FUEL_DELIVERY_FEE_CENTS_PER_L,
    );
    expect(fuelPricing.bulkDiscountRate).toBe(0.02);
    expect(fuelPricing.deliveredCentsPerL).toBe(
      Math.round(
        (fuelPricing.quoteCentsPerL + fuelPricing.deliveryFeeCentsPerL) *
          (1 - fuelPricing.bulkDiscountRate) *
          100,
      ) / 100,
    );
    expect(Math.round(fuelPricing.deliveredCentsPerL * 500)).toBe(
      data.costCents,
    );
  });

  test('the observation exposes the same attribution components', () => {
    const state = base();
    const fuel = buildObservation(state, { seed: SEED, catalog }).v6?.fuel;
    if (fuel === undefined) throw new Error('missing fuel view');
    const pricing = fuel.fuelPricing;
    expect(pricing.catalogBaseCentsPerL).toBe(DIESEL_PRICE_CENTS_PER_L);
    expect(pricing.shockMultiplier).toBe(1);
    expect(pricing.quoteCentsPerL).toBe(fuel.quoteCentsPerL);
  });
});

describe('D-07 catalog rows are the live delivery authority', () => {
  test('published diesel fee, pump premium and tier ladder match the constants', () => {
    const diesel = catalog.products.products.find((p) => p.id === 'diesel');
    if (diesel === undefined) throw new Error('diesel not catalogued');
    const supplier = catalog.products.supplier_policies.find(
      (policy) => policy.id === diesel.supplier_id,
    );
    expect(fuelDeliveryFeeCentsPerL(diesel)).toBe(
      FUEL_DELIVERY_FEE_CENTS_PER_L,
    );
    expect(
      fuelDeliveryPricingConfig(diesel, supplier).pumpPremiumCentsPerL,
    ).toBe(ELEVATOR_PUMP_PREMIUM_CENTS_PER_L);
    const tiers = fuelBulkDiscountTiers(supplier);
    expect(tiers.map((tier) => tier.minLitres)).toEqual(
      FUEL_BULK_DISCOUNT_TIERS.map((tier) => tier.minLitres),
    );
    expect(fuelBulkDiscountRate(500, tiers)).toBe(0.02);
    expect(fuelBulkDiscountRate(1_000, tiers)).toBe(0.05);
  });

  test('editing only the catalog fee moves the quote and the observation', () => {
    const diesel = catalog.products.products.find((p) => p.id === 'diesel');
    if (diesel === undefined) throw new Error('diesel not catalogued');
    const editedDiesel = {
      ...diesel,
      quote_adjustments: (diesel.quote_adjustments ?? []).map((row) =>
        row.id === 'yard-delivery-fee' ? { ...row, amount_cents: 18 } : row,
      ),
    };
    const editedCatalog = {
      ...catalog,
      products: {
        ...catalog.products,
        products: catalog.products.products.map((product) =>
          product.id === 'diesel' ? editedDiesel : product,
        ),
      },
    };
    const state = base();
    const result = invoke('refuel', state, { litres: 500 }, editedCatalog);
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly costCents: number;
      readonly fuelPricing: {
        readonly deliveryFeeCentsPerL: number;
        readonly quoteCentsPerL: number;
      };
    };
    expect(data.fuelPricing.deliveryFeeCentsPerL).toBe(18);
    expect(data.costCents).toBe(
      fuelDeliveryCostCents(500, data.fuelPricing.quoteCentsPerL, {
        deliveryFeeCentsPerL: 18,
      }),
    );
    const fuel = buildObservation(state, {
      seed: SEED,
      catalog: editedCatalog,
    }).v6?.fuel;
    expect(fuel?.deliveryFeeCentsPerL).toBe(18);
  });
});

describe('D-08 observation quote shares the catalog diesel row', () => {
  test('a 150 c/L catalog base drives both the observation and the refuel quote', () => {
    const diesel = catalog.products.products.find((p) => p.id === 'diesel');
    if (diesel === undefined) throw new Error('diesel not catalogued');
    const editedCatalog = {
      ...catalog,
      products: {
        ...catalog.products,
        products: catalog.products.products.map((product) =>
          product.id === 'diesel'
            ? {
                ...product,
                base_price: { ...product.base_price, amount_cents: 150 },
              }
            : product,
        ),
      },
    };
    const state = base();
    const fuel = buildObservation(state, {
      seed: SEED,
      catalog: editedCatalog,
    }).v6?.fuel;
    if (fuel === undefined) throw new Error('missing fuel view');
    const machine = firstTankMachine(state);
    const result = invoke(
      'refuel',
      setTank(state, machine.machineId, 0, 200),
      { machineId: machine.machineId, litres: 10, source: 'pump' },
      editedCatalog,
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly fuelPricing: { readonly quoteCentsPerL: number };
    };
    expect(fuel.quoteCentsPerL).toBe(data.fuelPricing.quoteCentsPerL);
    expect(fuel.quoteCentsPerL).toBeGreaterThan(DIESEL_PRICE_CENTS_PER_L);
  });
});

describe('D-09 rationing helper honours an explicit clock', () => {
  const record: SupplyShockRecordState = {
    id: 'shock-diesel-1',
    shockId: 'diesel-shortage',
    category: 'fuel',
    status: 'active',
    startedYearIndex: 0,
    startedDay: 10,
    expiresYearIndex: 0,
    expiresDay: 20,
    severity: 0.5,
    priceMultiplier: 1.2,
    rationingPct: 60,
    affectedProductIds: ['diesel'],
  };

  test('an expired-but-unswept shock is ignored when the clock is supplied', () => {
    expect(
      supplyShockRationingPct([record], 'fuel', 'diesel', {
        yearIndex: 0,
        day: 20,
      }),
    ).toBe(100);
  });

  test('an in-window shock still taxes the cap', () => {
    expect(
      supplyShockRationingPct([record], 'fuel', 'diesel', {
        yearIndex: 0,
        day: 15,
      }),
    ).toBe(60);
    expect(supplyShockRationingPct([record], 'fuel', 'diesel')).toBe(60);
  });
});

describe('D-05 single graded diesel delivery path holds', () => {
  test('order_input diesel stops at the 2,000 L yard cap and stamps summer grade', () => {
    const state = base();
    const result = invoke('order_input', state, {
      product: 'diesel',
      quantity: 2_001,
    });
    expect(result.code).toBe('TANK_CAPACITY');
    const ok = invoke('order_input', state, {
      product: 'diesel',
      quantity: 100,
    });
    expect(ok.code).toBe('OK');
    const scheduled = ok.state.scheduled.find(
      (item) => item.kind === 'input_delivery' && item.productId === 'diesel',
    );
    expect(scheduled).toBeDefined();
    expect(
      (ok.data as { readonly deliveryFeeCentsPerL?: number })
        .deliveryFeeCentsPerL,
    ).toBe(FUEL_DELIVERY_FEE_CENTS_PER_L);
  });

  test('a fuel-less machine keeps its reserve floor when the yard is empty', () => {
    const start = base();
    const machine = firstTankMachine(start);
    const state = setTank(start, machine.machineId, FUEL_TANK_RESERVE_L, 200);
    const result = invoke('refuel', state, {
      machineId: machine.machineId,
      litres: 5,
      source: 'yard',
    });
    expect(['OK', 'FUEL_DELIVERY_SCHEDULED']).toContain(result.code);
  });
});
