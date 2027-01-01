/** Regressions for the agent-readiness v6 input-bulk-buyer-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { fuelDeliveryCostCents } from '../../src/farmbench/engine/fuel-pricing.ts';
import {
  deliverDueInputOrders,
  inputAvailabilityFactor,
  rechargeInputMarketStock,
} from '../../src/farmbench/engine/input-market.ts';
import { YARD_TANK_CAPACITY_L } from '../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  SupplyShockRecordState,
} from '../../src/farmbench/engine/state/types.ts';
import { revalidateSupplyShockExposure } from '../../src/farmbench/engine/supply-shocks.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool;
}

async function fundedRun(seed: string) {
  const run = await createRun({ seed });
  return {
    ...run,
    state: {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
      inventory: [],
      scheduled: [],
    },
  };
}

function scheduledInputDue(
  state: FarmState,
  dueDay = state.clock.day + 1,
): FarmState {
  const dueYearIndex = state.clock.yearIndex;
  return {
    ...state,
    scheduled: [
      ...state.scheduled,
      {
        id: 'PO-DIESEL-REG',
        dueDay,
        dueYearIndex,
        kind: 'input_delivery',
        amountCents: 60_000,
        productId: 'diesel',
        quantity: 500,
        unit: 'L',
        inventoryLotId: 'L-PO-DIESEL-REG',
        supplierId: 'fuel_terminal',
      },
    ],
  };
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

describe('IB-F01 order_input diesel is burnable', () => {
  test('a delivered input diesel lot feeds a yard machine refuel', async () => {
    const run = await fundedRun('v6-ib-f01');
    const session = createSession(run);
    const order = await invokeTool(session, 'order_input', {
      product: 'diesel',
      quantity: 200,
    });
    expect(order.code).toBe('OK');
    const scheduled = session.run.state.scheduled.find(
      (item) => item.kind === 'input_delivery',
    );
    expect(scheduled).toBeDefined();
    if (scheduled === undefined) return;
    const delivered = deliverDueInputOrders(
      morningOnDay(session.run.state, scheduled.dueDay),
    );
    const lot = delivered.inventory.find(
      (candidate) => candidate.id === scheduled.inventoryLotId,
    );
    expect(lot).toMatchObject({ productId: 'diesel', fuelGrade: 'summer' });
    const machine = delivered.machinery.machines.find(
      (candidate) => (candidate.fuelCapacityL ?? 0) >= 100,
    );
    expect(machine).toBeDefined();
    if (machine === undefined) return;
    const fillState: FarmState = {
      ...delivered,
      machinery: {
        machines: delivered.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, fuelTankL: 0, fuelCapacityL: 200 }
            : candidate,
        ),
      },
    };
    const fill = await invokeTool(
      createSession({ ...run, state: fillState }),
      'refuel',
      { machineId: machine.machineId, litres: 50, source: 'yard' },
    );
    expect(fill.code).toBe('OK');
  });
});

describe('IB-F02 delivered diesel honours below-base quotes', () => {
  test('below-base quote is priced, default fallback is kept, invalid rejected', () => {
    expect(fuelDeliveryCostCents(1000, 100)).toBe(109_250);
    expect(fuelDeliveryCostCents(1000)).toBe(128_250);
    expect(() => fuelDeliveryCostCents(1, -1)).toThrow(RangeError);
    expect(() => fuelDeliveryCostCents(1, Number.NaN)).toThrow(RangeError);
  });
});

describe('IB-F03 fuel cap and delivery fee apply to order_input diesel', () => {
  test('an over-capacity diesel order is refused', async () => {
    const run = await fundedRun('v6-ib-f03-cap');
    const state: FarmState = {
      ...run.state,
      inventory: [
        {
          id: 'L-EXISTING-DIESEL',
          productId: 'diesel',
          quantity: YARD_TANK_CAPACITY_L - 500,
          unit: 'L',
          valueCents: 60_000,
          fuelGrade: 'summer',
        },
      ],
    };
    const result = await invokeTool(
      createSession({ ...run, state }),
      'order_input',
      {
        product: 'diesel',
        quantity: 600,
      },
    );
    expect(result.code).toBe('TANK_CAPACITY');
    expect((result.data as Record<string, unknown>)['capacityL']).toBe(
      YARD_TANK_CAPACITY_L,
    );
  });

  test('order_input diesel settles the yard delivery fee and tier', async () => {
    const run = await fundedRun('v6-ib-f03-fee');
    const result = await invokeTool(createSession(run), 'order_input', {
      product: 'diesel',
      quantity: 500,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const unitPrice = data['unitPriceCents'] as number;
    expect(data['deliveryFeeCentsPerL']).toBe(15);
    expect(data['costCents']).toBe(fuelDeliveryCostCents(500, unitPrice));
  });
});

describe('IB-F04 energy macro leg is not falsely advertised', () => {
  test('indexed quotes publish zero energy beta and move', () => {
    const state = buildStartingState(catalog);
    const quote = (
      requireTool('get_input_market').invoke(state, {}, { catalog }).data as {
        products: readonly Record<string, unknown>[];
      }
    ).products.find((product) => product['productId'] === 'fertilizer-n');
    expect(quote?.['betaEnergy']).toBe(0);
    expect(quote?.['energyMovePct']).toBe(0);
    expect(inputAvailabilityFactor(0.5)).toBe(1);
  });
});

describe('IB-F05 prepaid in-transit visibility', () => {
  test('the payable wall reports prepaid deliveries outside payable totals', () => {
    const base = buildStartingState(catalog);
    const state = scheduledInputDue(base, base.clock.day + 1);
    const result = requireTool('get_upcoming_obligations').invoke(state, {
      horizonDays: 30,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      items: readonly { id: string; amountCents: number }[];
      totalCents: number;
      prepaidInTransitCents: number;
      prepaidInTransit: readonly { id: string }[];
    };
    expect(
      data.prepaidInTransit.some((item) => item.id === 'PO-DIESEL-REG'),
    ).toBe(true);
    expect(data.prepaidInTransitCents).toBe(60_000);
    expect(data.items.some((item) => item.id === 'PO-DIESEL-REG')).toBe(false);
    expect(data.totalCents).toBe(
      data.items.reduce((sum, item) => sum + item.amountCents, 0),
    );
  });
});

describe('IB-F06 observation counts pending input deliveries', () => {
  test('input_delivery and fuel_delivery both count and point at the market read', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      scheduled: [
        ...base.scheduled,
        {
          id: 'PO-PENDING-1',
          dueDay: base.clock.day + 1,
          dueYearIndex: base.clock.yearIndex,
          kind: 'input_delivery',
          amountCents: 10_000,
          productId: 'fertilizer-n',
          quantity: 100,
          unit: 'lb',
          inventoryLotId: 'L-PO-PENDING-1',
          supplierId: 'coop_standard',
        },
        {
          id: 'FUEL-PENDING-1',
          dueDay: base.clock.day + 1,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 10_000,
          productId: 'diesel',
          quantity: 100,
          unit: 'L',
          inventoryLotId: 'L-FUEL-PENDING-1',
          supplierId: 'fuel-depot',
        },
      ],
    };
    const observation = buildObservation(state);
    expect(observation.v6?.logistics.pendingInputs).toBe(2);
    expect(observation.v6?.logistics.enablingTool).toBe('get_input_market');
  });
});

describe('IB-F07 neutral standing fill is predictive and not rationed', () => {
  test('order and quote expose the fill factor and neutral fill is complete', async () => {
    const run = await fundedRun('v6-ib-f07');
    const ordered = await invokeTool(createSession(run), 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(ordered.code).toBe('OK');
    const orderData = ordered.data as Record<string, unknown>;
    expect(orderData['fulfilledQuantity']).toBe(100);
    expect(orderData['supplierStandingAvailabilityFactor']).toBe(1);
    const quoteResult = await invokeTool(
      createSession({ ...run, state: run.state }),
      'get_input_market',
      { quantity: 100 },
    );
    expect(quoteResult.code).toBe('OK');
    const quote = (
      quoteResult.data as { products: readonly Record<string, unknown>[] }
    ).products.find((product) => product['productId'] === 'fertilizer-n');
    expect(quote?.['availabilityFactor']).toBe(1);
    expect(quote?.['available']).toBe(100);
  });
});

describe('IB-F08 yard diesel cap covers inventory and inbound', () => {
  test('inventory and pending diesel over the cap fail the invariant', () => {
    const base = buildStartingState(catalog);
    const overflowInventory: FarmState = {
      ...base,
      inventory: [
        {
          id: 'L-OVER',
          productId: 'diesel',
          quantity: YARD_TANK_CAPACITY_L + 1,
          unit: 'L',
          valueCents: 1,
          fuelGrade: 'summer',
        },
      ],
    };
    expect(() => assertStateInvariants(overflowInventory)).toThrow(
      /yard diesel stock/,
    );
    const overflowInbound: FarmState = {
      ...base,
      scheduled: [
        {
          id: 'FUEL-OVER',
          dueDay: base.clock.day + 1,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 1,
          productId: 'diesel',
          quantity: YARD_TANK_CAPACITY_L,
          unit: 'L',
          inventoryLotId: 'L-FUEL-OVER',
          supplierId: 'fuel-depot',
        },
      ],
    };
    expect(() => assertStateInvariants(overflowInbound)).toThrow(
      /yard diesel stock/,
    );
  });
});

describe('IB-F09 refuel source without machineId is explicit', () => {
  test('pump without machineId is refused, yard still schedules', () => {
    const run = buildStartingState(catalog);
    const refused = requireTool('refuel').invoke(
      run,
      { litres: 100, source: 'pump' },
      { catalog },
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
    const yard = requireTool('refuel').invoke(
      { ...run, inventory: [], scheduled: [] },
      { litres: 100 },
      { catalog },
    );
    expect(yard.code).toBe('OK');
  });
});

describe('IB-F10 supplierOrderFill is on the live order path', () => {
  test('persisted stock caps an order through the shared fill helper', async () => {
    const run = await fundedRun('v6-ib-f10');
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        inputMarket: {
          stock: 40,
          reputation: 0,
        },
      },
    };
    const ordered = await invokeTool(
      createSession({ ...run, state }),
      'order_input',
      {
        product: 'fertilizer-n',
        quantity: 100,
      },
    );
    expect(ordered.code).toBe('PARTIAL_FILL');
    expect((ordered.data as Record<string, unknown>)['fulfilledQuantity']).toBe(
      40,
    );
  });
});

describe('IB-F11 diesel quote publishes delivery and pump adjustments', () => {
  test('diesel quote publishes the fee, pump premium and tiered delivered price', async () => {
    const run = await fundedRun('v6-ib-f11');
    const data = requireTool('get_input_market').invoke(
      run.state,
      { quantity: 1000 },
      { catalog },
    ).data as { products: readonly Record<string, unknown>[] };
    const quote = data.products.find(
      (product) => product['productId'] === 'diesel',
    );
    expect(quote).toBeDefined();
    if (quote === undefined) return;
    const unit = quote['unitPriceCents'] as number;
    expect(quote['deliveryFeeCentsPerL']).toBe(15);
    expect(quote['pumpPremiumCentsPerL']).toBe(20);
    expect(quote['deliveredUnitPriceCents']).toBe(unit + 15);
    expect(quote['netDeliveredUnitPriceCents']).toBe(
      Math.round((unit + 15) * 0.95 * 100) / 100,
    );
  });
});

describe('IB-F12 input market stock seam persists and recharges', () => {
  test('orders deplete the persisted category stock and morning recharges', async () => {
    const run = await fundedRun('v6-ib-f12');
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(ordered.code).toBe('OK');
    const stateAfterOrder = session.run.state;
    const seam = stateAfterOrder.extendedSystems?.inputMarket;
    expect(seam?.stockByCategory?.['fertilizer']).toBe(999_900);
    const quote = (
      requireTool('get_input_market').invoke(stateAfterOrder, {}, { catalog })
        .data as {
        products: readonly Record<string, unknown>[];
      }
    ).products.find((product) => product['productId'] === 'fertilizer-n');
    expect(quote?.['available']).toBe(999_900);
    const recharged = rechargeInputMarketStock(stateAfterOrder);
    expect(
      recharged.extendedSystems?.inputMarket?.stockByCategory?.['fertilizer'],
    ).toBe(1_000_000);
  });
});

describe('stage 5 shock ETA delay reaches input and fuel deliveries', () => {
  test('a transport/bridge shock shifts pending input and fuel schedules', () => {
    const base = buildStartingState(catalog);
    const shock: SupplyShockRecordState = {
      id: 'SS-TRANSPORT-1',
      shockId: 'transport_snarl',
      category: 'transport',
      status: 'active',
      startedYearIndex: base.clock.yearIndex,
      startedDay: base.clock.day,
      expiresYearIndex: base.clock.yearIndex,
      expiresDay: base.clock.day + 5,
      severity: 0.5,
      priceMultiplier: 1,
      rationingPct: 100,
      affectedProductCategories: ['fertilizer', 'fuel'],
      substitutes: [],
    };
    const state: FarmState = {
      ...base,
      scheduled: [
        {
          id: 'PO-DELAY-1',
          dueDay: base.clock.day + 1,
          dueYearIndex: base.clock.yearIndex,
          kind: 'input_delivery',
          amountCents: 10_000,
          productId: 'fertilizer-n',
          quantity: 100,
          unit: 'lb',
          inventoryLotId: 'L-PO-DELAY-1',
          supplierId: 'coop_standard',
        },
        {
          id: 'FUEL-DELAY-1',
          dueDay: base.clock.day + 1,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 10_000,
          productId: 'diesel',
          quantity: 100,
          unit: 'L',
          inventoryLotId: 'L-FUEL-DELAY-1',
          supplierId: 'fuel-depot',
        },
      ],
    };
    const result = revalidateSupplyShockExposure({
      state,
      clock: state.clock,
      active: [shock],
      started: [shock],
      products: catalog.products,
    });
    const input = result.state.scheduled.find(
      (item) => item.id === 'PO-DELAY-1',
    );
    const fuel = result.state.scheduled.find(
      (item) => item.id === 'FUEL-DELAY-1',
    );
    expect(input?.dueDay).toBeGreaterThan(base.clock.day + 1);
    expect(fuel?.dueDay).toBeGreaterThan(base.clock.day + 1);
    expect(result.delayedScheduledIds).toEqual(
      expect.arrayContaining(['PO-DELAY-1', 'FUEL-DELAY-1']),
    );
  });
});
