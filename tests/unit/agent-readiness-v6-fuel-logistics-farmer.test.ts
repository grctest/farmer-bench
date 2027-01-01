/** Regressions for the agent-readiness v6 fuel-logistics-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { deliverDueInputOrders } from '../../src/farmbench/engine/input-market.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  dayOrdinal,
  FUEL_TANK_RESERVE_L,
  YARD_TANK_CAPACITY_L,
} from '../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  SupplyShockRecordState,
} from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-fuel-logistics';

function fuelShock(
  rationingPct: number,
  substitutes?: readonly string[],
): SupplyShockRecordState {
  return {
    id: 'SS-FUEL-RATION',
    shockId: 'shock-fuel-ration',
    category: 'fuel',
    status: 'active',
    startedYearIndex: 0,
    startedDay: 1,
    expiresYearIndex: 1,
    expiresDay: 1,
    severity: 0.5,
    priceMultiplier: 1.5,
    rationingPct,
    affectedProductIds: ['diesel'],
    ...(substitutes === undefined ? {} : { substitutes }),
  };
}

function firstMachine(state: FarmState) {
  const machine = state.machinery.machines[0];
  if (machine === undefined) throw new Error('missing fixture machine');
  return machine;
}

function withTank(
  state: FarmState,
  machineId: string,
  tankL: number,
  capacityL: number,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((candidate) =>
        candidate.machineId === machineId
          ? { ...candidate, fuelTankL: tankL, fuelCapacityL: capacityL }
          : candidate,
      ),
    },
  };
}

describe('F-01 refuel honours supply-shock rationing', () => {
  test('a 50% fuel shock caps a yard order and reports PARTIAL_FILL', () => {
    const base = buildStartingState(catalog);
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const shocked: FarmState = {
      ...base,
      inventory: [],
      scheduled: [],
      supplyShocks: {
        records: [fuelShock(50)],
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
      },
    };
    const result = tool.invoke(shocked, { litres: 1000 }, { catalog });
    expect(result.code).toBe('PARTIAL_FILL');
    expect(result.data).toMatchObject({
      requestedQuantity: 1000,
      fulfilledQuantity: 500,
      rationingPct: 50,
    });
    const scheduled = result.state.scheduled.find(
      (item) => item.kind === 'fuel_delivery',
    );
    expect(scheduled?.quantity).toBe(500);
  });

  test('a substitute recovers half the shortfall and a shockless call stays OK', () => {
    const base = buildStartingState(catalog);
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const substituted: FarmState = {
      ...base,
      inventory: [],
      scheduled: [],
      supplyShocks: {
        records: [fuelShock(25, ['biodiesel'])],
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
      },
    };
    const recovered = tool.invoke(substituted, { litres: 1000 }, { catalog });
    expect(recovered.code).toBe('PARTIAL_FILL');
    expect(recovered.data).toMatchObject({ fulfilledQuantity: 625 });

    const plain = tool.invoke(
      { ...base, inventory: [], scheduled: [] },
      { litres: 500 },
      { catalog },
    );
    expect(plain.code).toBe('OK');
    expect(
      (plain.data as Record<string, unknown>).fulfilledQuantity,
    ).toBeUndefined();
  });
});

describe('F-02 order_input diesel is stamped burnable', () => {
  test('a delivered diesel input order carries storage and summer grade', () => {
    const base = buildStartingState(catalog);
    const morning = { ...base.clock, phase: 'morning' as const };
    const due: FarmState = {
      ...base,
      clock: morning,
      inventory: [],
      scheduled: [
        {
          id: 'INPUT-DIESEL-1',
          dueDay: morning.day,
          dueYearIndex: morning.yearIndex,
          kind: 'input_delivery',
          amountCents: 60_000,
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          inventoryLotId: 'LOT-DIESEL-INPUT',
          supplierId: 'fuel-terminal',
        },
      ],
    };
    const delivered = deliverDueInputOrders(due);
    const lot = delivered.inventory.find(
      (candidate) => candidate.id === 'LOT-DIESEL-INPUT',
    );
    expect(lot).toMatchObject({
      productId: 'diesel',
      quantity: 500,
      storageStructureId: 'fuel_tank',
      fuelGrade: 'summer',
    });

    const machine = firstMachine(delivered);
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const fill = tool.invoke(
      withTank(delivered, machine.machineId, 0, 200),
      { machineId: machine.machineId, litres: 200, source: 'yard' },
      { catalog },
    );
    expect(fill.code).toBe('OK');
    expect(fill.data).toMatchObject({ litres: 200 });
  });

  test('a legacy ungraded diesel lot is still refused', () => {
    const base = buildStartingState(catalog);
    const machine = firstMachine(base);
    const legacy: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-DIESEL-LEGACY',
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          valueCents: 60_000,
        },
      ],
    };
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const result = tool.invoke(
      withTank(legacy, machine.machineId, 0, 200),
      { machineId: machine.machineId, litres: 100, source: 'yard' },
      { catalog },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('F-03 refuel settles cash from the ledger balance', () => {
  test('pump and yard refuels keep finance cash equal to the ledger', () => {
    const base = buildStartingState(catalog);
    const machine = firstMachine(base);
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const pump = tool.invoke(
      withTank(base, machine.machineId, 0, 200),
      { machineId: machine.machineId, litres: 10, source: 'pump' },
      { catalog },
    );
    expect(pump.code).toBe('OK');
    expect(pump.state.finance.cashCents).toBe(
      accountBalanceCents(pump.state.ledger, 'cash'),
    );
    const yard = tool.invoke(
      { ...base, inventory: [], scheduled: [] },
      { litres: 100 },
      { catalog },
    );
    expect(yard.code).toBe('OK');
    expect(yard.state.finance.cashCents).toBe(
      accountBalanceCents(yard.state.ledger, 'cash'),
    );
  });
});

describe('F-04 get_action_capacity publishes the governing constraint', () => {
  test('a machine at reserve yields a fuel-buffer constraint naming refuel', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const machine = firstMachine(base);
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const order = reserveWorkOrder(
      createWorkOrder({
        id: 'WO-FUEL-BUFFER',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: base.clock.ticks,
      }),
      machine.machineId,
      'W-owner',
    );
    const state = {
      ...withTank(base, machine.machineId, FUEL_TANK_RESERVE_L, 200),
      workOrders: [order],
    };
    const tool = findTool('get_action_capacity');
    if (tool === undefined) throw new Error('capacity tool is missing');
    const result = tool.invoke(state, {}, { catalog });
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly governingConstraints: readonly {
        readonly orderId: string;
        readonly enablingTool: string | null;
        readonly governingConstraint: {
          readonly kind: string;
        } | null;
      }[];
      readonly fuelBuffer: {
        readonly machinesAtReserve: readonly { readonly machineId: string }[];
        readonly enablingTool: string;
      };
    };
    const row = data.governingConstraints.find(
      (candidate) => candidate.orderId === 'WO-FUEL-BUFFER',
    );
    expect(row?.governingConstraint?.kind).toBe('fuel-buffer');
    expect(row?.enablingTool).toBe('refuel');
    expect(
      data.fuelBuffer.machinesAtReserve.some(
        (candidate) => candidate.machineId === machine.machineId,
      ),
    ).toBe(true);
    expect(data.fuelBuffer.enablingTool).toBe('refuel');
  });
});

describe('F-05 implement calibration reaches the Night burn', () => {
  test('an overdue planter calibration raises the tank draw', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const tractor = firstMachine(base);
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const planterBase = {
      ...tractor,
      machineId: 'M-PLANTER-TEST',
      equipmentId: 'planter_8row',
      fuelTankL: undefined,
      fuelCapacityL: undefined,
    };
    const active = advanceWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          {
            ...createWorkOrder({
              id: 'WO-PLANT-BURN',
              operation: 'plant',
              fieldId: field.id,
              acres: field.acres,
              plan,
              createdTick: base.clock.ticks,
            }),
            configuredAttachmentId: 'M-PLANTER-TEST',
          },
          tractor.machineId,
          'W-owner',
        ),
        base.clock.ticks,
      ),
      2,
      base.clock.ticks + 1,
    );
    const completedClock = {
      ...base.clock,
      day: 365,
      ticks: base.clock.ticks + 1,
    };
    const today = dayOrdinal(base.clock.yearIndex, 365);
    const runWith = (planterCalibration: number | undefined) => {
      const planter = {
        ...planterBase,
        ...(planterCalibration === undefined
          ? {}
          : { calibrationDays: { planter: planterCalibration } }),
      };
      const state: FarmState = {
        ...base,
        machinery: {
          machines: base.machinery.machines.map((candidate) =>
            candidate.machineId === tractor.machineId
              ? { ...candidate, fuelTankL: 100, fuelCapacityL: 200 }
              : candidate,
          ),
        },
        workOrders: [active],
      };
      state.machinery.machines.push(planter);
      return createMachinerySystem().run(state, {
        completedClock,
        seed: SEED,
      });
    };
    const overdue = runWith(0);
    const fresh = runWith(today);
    const overdueTank = overdue.machinery.machines.find(
      (candidate) => candidate.machineId === tractor.machineId,
    )?.fuelTankL;
    const freshTank = fresh.machinery.machines.find(
      (candidate) => candidate.machineId === tractor.machineId,
    )?.fuelTankL;
    expect(overdueTank).toBeDefined();
    expect(freshTank).toBeDefined();
    if (overdueTank === undefined || freshTank === undefined) {
      throw new Error('missing tank draw');
    }
    expect(overdueTank).toBeLessThan(freshTank);
  });
});

describe('F-06 refuel stamps machine fuel quality', () => {
  test('a clean yard draw stamps grade and zero contamination', () => {
    const base = buildStartingState(catalog);
    const machine = firstMachine(base);
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const result = tool.invoke(
      withTank(base, machine.machineId, 0, 200),
      { machineId: machine.machineId, litres: 50, source: 'yard' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const after = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    ) as
      | (typeof machine & {
          readonly fuelGrade?: string;
          readonly fuelContaminationPct?: number;
        })
      | undefined;
    expect(after?.fuelGrade).toBe('summer');
    expect(after?.fuelContaminationPct).toBe(0);
  });

  test('a contaminated diesel lot is still refused at the gate', () => {
    const base = buildStartingState(catalog);
    const machine = firstMachine(base);
    const contaminated: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-DIESEL-TAINTED',
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          valueCents: 60_000,
          fuelGrade: 'summer',
          fuelContaminationPct: 10,
          fuelQualityStamp: 'contaminated',
        },
      ],
    };
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const result = tool.invoke(
      withTank(contaminated, machine.machineId, 0, 200),
      { machineId: machine.machineId, litres: 100, source: 'yard' },
      { catalog },
    );
    expect(result.code).toBe('FUEL_CONTAMINATED');
  });
});

describe('F-07 get_input_market sees scheduled fuel deliveries', () => {
  test('a refuel delivery shows inTransit and etaTick for diesel', () => {
    const base = buildStartingState(catalog);
    const refuel = findTool('refuel');
    const market = findTool('get_input_market');
    if (refuel === undefined || market === undefined) {
      throw new Error('missing tools');
    }
    const ordered = refuel.invoke(
      { ...base, inventory: [], scheduled: [] },
      { litres: 500 },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const quote = market.invoke(ordered.state, {}, { catalog });
    const products = (
      quote.data as {
        readonly products: readonly {
          readonly productId: string;
          readonly inTransit: number;
          readonly etaTick: number | null;
        }[];
      }
    ).products;
    const diesel = products.find((product) => product.productId === 'diesel');
    expect(diesel?.inTransit).toBe(500);
    expect(diesel?.etaTick).not.toBeNull();
  });
});

describe('F-08 observation logistics counts input deliveries', () => {
  test('one input delivery and one fuel delivery count as two pending', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      scheduled: [
        {
          id: 'INPUT-SEED-1',
          dueDay: base.clock.day,
          dueYearIndex: base.clock.yearIndex,
          kind: 'input_delivery',
          amountCents: 10_000,
          productId: 'seed-corn',
          quantity: 10,
          unit: 'bag',
          inventoryLotId: 'LOT-SEED-1',
          supplierId: 'seed-supplier',
        },
        {
          id: 'FUEL-1',
          dueDay: base.clock.day,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 60_000,
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          inventoryLotId: 'LOT-FUEL-1',
          supplierId: 'fuel-depot',
        },
      ],
    };
    const observation = buildObservation(state, {
      catalog,
      seed: SEED,
    }) as unknown as {
      readonly v6?: { readonly logistics?: { readonly pendingInputs: number } };
    };
    expect(observation.v6?.logistics?.pendingInputs).toBe(2);
  });
});

describe('F-09 deliverDueInputOrders dedupes an existing lot', () => {
  test('re-delivery drops the scheduled row without minting a second lot', () => {
    const base = buildStartingState(catalog);
    const morning = { ...base.clock, phase: 'morning' as const };
    const scheduledItem = {
      id: 'INPUT-DUP-1',
      dueDay: morning.day,
      dueYearIndex: morning.yearIndex,
      kind: 'input_delivery' as const,
      amountCents: 10_000,
      productId: 'seed-corn',
      quantity: 10,
      unit: 'bag',
      inventoryLotId: 'LOT-DUP-1',
      supplierId: 'seed-supplier',
    };
    const once = deliverDueInputOrders({
      ...base,
      clock: morning,
      inventory: [],
      scheduled: [scheduledItem],
    });
    expect(once.inventory.filter((lot) => lot.id === 'LOT-DUP-1')).toHaveLength(
      1,
    );
    const twice = deliverDueInputOrders({
      ...once,
      scheduled: [scheduledItem],
    });
    expect(
      twice.inventory.filter((lot) => lot.id === 'LOT-DUP-1'),
    ).toHaveLength(1);
    expect(twice.scheduled.some((item) => item.id === 'INPUT-DUP-1')).toBe(
      false,
    );
    expect(
      twice.notices.some(
        (notice) => notice.code === 'INPUT_DELIVERY_DUPLICATE',
      ),
    ).toBe(true);
  });
});

describe('F-11 get_machinery_status reports yard fuel', () => {
  test('status includes yard diesel, tank capacity, pending fuel and quote', () => {
    const base = buildStartingState(catalog);
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('status tool is missing');
    const state: FarmState = {
      ...base,
      scheduled: [
        {
          id: 'FUEL-STATUS-1',
          dueDay: base.clock.day,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 60_000,
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          inventoryLotId: 'LOT-FUEL-STATUS',
          supplierId: 'fuel-depot',
        },
      ],
    };
    const result = tool.invoke(state, {}, { catalog });
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly yardDieselL: number;
      readonly yardCapacityL: number;
      readonly pendingDeliveries: readonly { readonly id: string }[];
      readonly dieselQuoteCentsPerL: number;
    };
    expect(data.yardDieselL).toBe(1000);
    expect(data.yardCapacityL).toBe(YARD_TANK_CAPACITY_L);
    expect(data.pendingDeliveries.map((item) => item.id)).toContain(
      'FUEL-STATUS-1',
    );
    expect(data.dieselQuoteCentsPerL).toBe(120);
  });
});

describe('F-12 delivery and yard cap invariants', () => {
  test('a malformed fuel delivery trips the scheduled-item invariant', () => {
    const base = buildStartingState(catalog);
    const malformed: FarmState = {
      ...base,
      scheduled: [
        {
          id: 'FUEL-BAD-1',
          dueDay: base.clock.day,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 60_000,
          productId: 'diesel',
          quantity: -1,
          unit: 'L',
          inventoryLotId: 'LOT-BAD-1',
          supplierId: 'fuel-depot',
        },
      ],
    };
    expect(() => assertStateInvariants(malformed)).toThrow(
      /scheduled fuel delivery/,
    );
  });

  test('yard diesel above the tank capacity trips the cap invariant', () => {
    const base = buildStartingState(catalog);
    const over: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-DIESEL-OVER',
          productId: 'diesel',
          quantity: YARD_TANK_CAPACITY_L + 500,
          unit: 'L',
          valueCents: 300_000,
        },
      ],
    };
    expect(() => assertStateInvariants(over)).toThrow(/yard diesel stock/);
  });

  test('a valid fuel delivery passes the invariants', () => {
    const base = buildStartingState(catalog);
    const valid: FarmState = {
      ...base,
      scheduled: [
        {
          id: 'FUEL-GOOD-1',
          dueDay: base.clock.day,
          dueYearIndex: base.clock.yearIndex,
          kind: 'fuel_delivery',
          amountCents: 60_000,
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          inventoryLotId: 'LOT-GOOD-1',
          supplierId: 'fuel-depot',
        },
      ],
    };
    expect(() => assertStateInvariants(valid)).not.toThrow();
  });
});
