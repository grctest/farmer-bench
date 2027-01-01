/** Regressions for the fuel-reserve-gating-farmer audit (F1-F10). */
import { describe, expect, test } from 'bun:test';
import type { LoadedCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildFinancialReport } from '../../src/farmbench/engine/financial-report.ts';
import { postLedgerEntry } from '../../src/farmbench/engine/ledger.ts';
import {
  FUEL_TANK_RESERVE_L,
  lowFuelReserveObservation,
} from '../../src/farmbench/engine/machinery.ts';
import { tillageFuelMultiplierFor } from '../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const TRACTOR = 'row_crop_tractor_150';
const ATTACH = 'field_cultivator_15ft';
const FIELD = 'F-001';

function withTank(
  state: FarmState,
  machineId: string,
  tankL: number,
): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === machineId
          ? { ...machine, fuelTankL: tankL, condition: 100 }
          : machine,
      ),
    },
  };
}

function withoutDiesel(state: FarmState): FarmState {
  return {
    ...state,
    inventory: state.inventory.filter((lot) => lot.productId !== 'diesel'),
    scheduled: [],
  };
}

async function dryTankSession() {
  const base = await createRun({ seed: '1', catalog });
  const state = withTank(structuredClone(base.state), TRACTOR, 25);
  const session = createSession({ ...base, state });
  const started = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: FIELD,
    acres: 40,
  });
  const id = (started.data as Record<string, unknown>)['id'] as string;
  const activated = await invokeTool(session, 'activate_work_order', {
    id,
    machineId: TRACTOR,
    attachmentId: ATTACH,
    operatorId: 'W-owner',
  });
  await invokeTool(session, 'end_phase', {});
  return { session, id, activated };
}

describe('F1 dry-tank resume is gated by the same fuel authority', () => {
  test('a dry-paused order refuses resume with FUEL_EMPTY', async () => {
    const { session, id, activated } = await dryTankSession();
    expect(activated.code).toBe('OK');
    const order = session.run.state.workOrders.find((entry) => entry.id === id);
    expect(order?.status).toBe('paused_operator');
    expect(order?.pausedReason).toBe('machine refuel — tank dry');
    const tank = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === TRACTOR,
    )?.fuelTankL;
    expect(tank).toBe(FUEL_TANK_RESERVE_L);

    const resumeView = await invokeTool(session, 'get_work_order_resume', {
      workOrderId: id,
    });
    expect(resumeView.code).toBe('OK');
    const viewData = resumeView.data as Record<string, unknown>;
    expect(viewData['allowed']).toBe(false);
    expect(viewData['decisionCode']).toBe('FUEL_EMPTY');
    expect(viewData['enablingTool']).toBe('refuel');
    expect(viewData['machineId']).toBe(TRACTOR);

    const resumed = await invokeTool(session, 'resume_work_order', {
      workOrderId: id,
      machineId: TRACTOR,
      operatorId: 'W-owner',
    });
    expect(resumed.code).toBe('FUEL_EMPTY');
    const resumedData = resumed.data as Record<string, unknown>;
    expect(resumedData['enablingTool']).toBe('refuel');
    const status = session.run.state.workOrders.find(
      (entry) => entry.id === id,
    )?.status;
    expect(status).toBe('paused_operator');
  }, 30_000);

  test('a thin tank above the reserve reports FUEL_RESERVE_INSUFFICIENT', async () => {
    const { session, id } = await dryTankSession();
    session.run = {
      ...session.run,
      state: withTank(session.run.state, TRACTOR, 6),
    };
    const resumeView = await invokeTool(session, 'get_work_order_resume', {
      workOrderId: id,
    });
    const viewData = resumeView.data as Record<string, unknown>;
    expect(viewData['allowed']).toBe(false);
    expect(viewData['decisionCode']).toBe('FUEL_RESERVE_INSUFFICIENT');
  }, 30_000);
});

describe('F2 refuel with an empty yard schedules a delivery instead of OK', () => {
  test('a machine yard refuel with no diesel returns FUEL_DELIVERY_SCHEDULED', () => {
    const base = buildStartingState(catalog);
    const state = withTank(withoutDiesel(base), TRACTOR, 0);
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const result = tool.invoke(
      state,
      { machineId: TRACTOR, litres: 100, source: 'yard' },
      { catalog },
    );
    expect(result.code).toBe('FUEL_DELIVERY_SCHEDULED');
    const data = result.data as Record<string, unknown>;
    expect(data['litres']).toBe(0);
    expect(data['pendingDeliveryL']).toBe(100);
    expect(data['enablingTool']).toBe('refuel');
    expect(data['delivery']).not.toBeNull();
  });
});

describe('F3 fuel spend rolls up across the two expense accounts', () => {
  test('a category fuel report includes fuel and fuel_expense', () => {
    const base = buildStartingState(catalog);
    const ledger = postLedgerEntry(base.ledger, base.clock, 'fuel split test', [
      { accountId: 'fuel', direction: 'debit', amountCents: 1_000 },
      { accountId: 'fuel_expense', direction: 'debit', amountCents: 2_000 },
      { accountId: 'cash', direction: 'credit', amountCents: 3_000 },
    ]);
    const state: FarmState = { ...base, ledger };
    const report = buildFinancialReport(state, {
      fromAbsoluteDay: 0,
      toAbsoluteDay: 0,
      category: 'fuel',
    });
    expect(report.byAccount.map((row) => row.accountId).sort()).toEqual([
      'fuel',
      'fuel_expense',
    ]);
    expect(report.expensesCents).toBe(3_000);
  });
});

describe('F4 tillage fuel multiplier reaches the physical tank draw', () => {
  test('the shared helper maps no-till to 0.05x and reduced to 0.7x', () => {
    const base = buildStartingState(catalog);
    const seedField = base.fields[0];
    if (seedField === undefined) throw new Error('seed field missing');
    const noTillField = {
      ...seedField,
      id: 'F-NO-TILL',
      tillageSystem: 'no_till' as const,
    };
    const reducedField = {
      ...seedField,
      id: 'F-REDUCED',
      tillageSystem: 'reduced' as const,
    };
    const state: FarmState = {
      ...base,
      fields: [noTillField, reducedField],
    };
    expect(tillageFuelMultiplierFor(state, 'till', noTillField.id)).toBe(0.05);
    expect(tillageFuelMultiplierFor(state, 'till', reducedField.id)).toBe(0.7);
    expect(tillageFuelMultiplierFor(state, 'plant', noTillField.id)).toBe(1);
  });

  test('a reduced-tillage pass draws less tank fuel than conventional', async () => {
    const base = await createRun({ seed: '1', catalog });

    async function drawFor(tillageSystem: 'reduced' | undefined) {
      const state = withTank(structuredClone(base.state), TRACTOR, 250);
      state.fields = state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              ...(tillageSystem === undefined ? {} : { tillageSystem }),
            }
          : field,
      );
      const session = createSession({ ...base, state });
      const started = await invokeTool(session, 'start_work_order', {
        operation: 'till',
        fieldId: FIELD,
        acres: 40,
      });
      const id = (started.data as Record<string, unknown>)['id'] as string;
      const activated = await invokeTool(session, 'activate_work_order', {
        id,
        machineId: TRACTOR,
        attachmentId: ATTACH,
        operatorId: 'W-owner',
      });
      expect(activated.code).toBe('OK');
      await invokeTool(session, 'end_phase', {});
      const after = session.run.state.machinery.machines.find(
        (machine) => machine.machineId === TRACTOR,
      )?.fuelTankL;
      return 250 - (after ?? 250);
    }

    const conventional = await drawFor(undefined);
    const reduced = await drawFor('reduced');
    expect(conventional).toBeGreaterThan(0);
    expect(reduced).toBeGreaterThan(0);
    expect(reduced / conventional).toBeCloseTo(0.7, 2);
  }, 30_000);
});

describe('F5/F6/F8 observation fuel readouts', () => {
  test('observation exposes a top-level fuel alias and an advisory projection', async () => {
    const base = await createRun({ seed: '1', catalog });
    const session = createSession({
      ...base,
      state: withTank(structuredClone(base.state), TRACTOR, 250),
    });
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: FIELD,
      acres: 40,
    });
    const id = (started.data as Record<string, unknown>)['id'] as string;
    const activated = await invokeTool(session, 'activate_work_order', {
      id,
      machineId: TRACTOR,
      attachmentId: ATTACH,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const observation = buildObservation(session.run.state, {
      catalog,
      seed: '1',
    });
    const data = observation as unknown as Record<string, unknown>;
    expect(data['fuel']).toBeDefined();
    const v6Fuel = (observation.v6 as { fuel: Record<string, unknown> }).fuel;
    const topFuel = data['fuel'] as Record<string, unknown>;
    expect(topFuel['quoteCentsPerL']).toBe(v6Fuel['quoteCentsPerL']);
    expect(topFuel['yardDieselL']).toBe(v6Fuel['yardDieselL']);
    const projection = v6Fuel['projection'] as Record<string, unknown>;
    expect(projection['advisory']).toBe(true);
    expect(projection['settlementInput']).toBe(false);
    const machines = projection['machines'] as Record<string, unknown>[];
    expect(machines.length).toBeGreaterThan(0);
    expect(typeof machines[0]?.['rateLPerHour']).toBe('number');
    const orders = projection['orders'] as Record<string, unknown>[];
    expect(orders.length).toBeGreaterThan(0);
    expect(Number(orders[0]?.['projectedLitres'])).toBeGreaterThan(0);
  }, 30_000);

  test('observation quote uses the catalog diesel base, not the 120c fallback', () => {
    const base = buildStartingState(catalog);
    const modified = structuredClone(catalog) as LoadedCatalogBundle;
    const dieselRow = modified.products.products.find(
      (product) => product.id === 'diesel',
    );
    if (dieselRow === undefined) throw new Error('diesel product missing');
    (
      dieselRow as { base_price: { amount_cents: number } }
    ).base_price.amount_cents = 180;
    const observation = buildObservation(base, {
      catalog: modified,
      seed: '1',
    });
    const fuel = observation.v6?.fuel as Record<string, unknown>;
    expect(fuel['quoteCentsPerL']).toBe(180);
  });
});

describe('F7 TMR mix burns cash fuel without an empty inventory credit', () => {
  test('a mix posts fuel/cash and no inventory credit for the burn', () => {
    const base = buildStartingState(catalog);
    const buy = findTool('buy_machine');
    if (buy === undefined) throw new Error('buy_machine missing');
    const bought = buy.invoke(base, { equipmentId: 'tmr_mixer' }, { catalog });
    expect(bought.code).toBe('OK');
    const wagonId = String(
      (bought.data as Record<string, unknown>)['machineId'],
    );
    const lots = [
      {
        id: 'L-HAY',
        productId: 'hay',
        quantity: 1000,
        unit: 'kg',
        valueCents: 18_000,
      },
      {
        id: 'L-SIL',
        productId: 'silage',
        quantity: 1000,
        unit: 'kg',
        valueCents: 6_000,
      },
      {
        id: 'L-GRN',
        productId: 'cattle-grain',
        quantity: 1000,
        unit: 'kg',
        valueCents: 30_000,
      },
      {
        id: 'L-MIN',
        productId: 'mineral-mix',
        quantity: 1000,
        unit: 'kg',
        valueCents: 200_000,
      },
    ];
    const state: FarmState = {
      ...bought.state,
      inventory: [...bought.state.inventory, ...lots],
      machinery: {
        ...bought.state.machinery,
        machines: bought.state.machinery.machines.map((machine) =>
          machine.machineId === wagonId
            ? { ...machine, availableYearIndex: 0, availableDay: 1 }
            : machine,
        ),
      },
    };
    const mix = findTool('mix_tmr');
    if (mix === undefined) throw new Error('mix_tmr missing');
    const result = mix.invoke(
      state,
      {
        hayLotId: 'L-HAY',
        hayKg: 200,
        silageLotId: 'L-SIL',
        silageKg: 200,
        grainLotId: 'L-GRN',
        grainKg: 550,
        mineralLotId: 'L-MIN',
        mineralKg: 50,
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const posting = result.state.ledger.postings.find(
      (entry) => entry.memo === `TMR mix: ${wagonId}`,
    );
    expect(posting).toBeDefined();
    const entries = posting?.entries ?? [];
    expect(
      entries.some(
        (entry) => entry.accountId === 'fuel' && entry.direction === 'debit',
      ),
    ).toBe(true);
    expect(
      entries.some(
        (entry) => entry.accountId === 'cash' && entry.direction === 'credit',
      ),
    ).toBe(true);
    expect(
      entries.some(
        (entry) =>
          entry.accountId === 'inventory' && entry.direction === 'credit',
      ),
    ).toBe(false);
  });
});

describe('F10 no-tank implements do not publish a fuel reserve', () => {
  test('get_machinery_status nulls fuelReserveL when no tank exists', () => {
    const base = buildStartingState(catalog);
    const status = findTool('get_machinery_status');
    if (status === undefined) throw new Error('get_machinery_status missing');
    const result = status.invoke(base, {}, { catalog });
    expect(result.code).toBe('OK');
    const machines = (result.data as Record<string, unknown>)[
      'machines'
    ] as Record<string, unknown>[];
    const implement = machines.find(
      (machine) => machine['machineId'] === 'planter_8row',
    );
    expect(implement?.['fuelReserveL']).toBeNull();
    const tractor = machines.find(
      (machine) => machine['machineId'] === TRACTOR,
    );
    expect(tractor?.['fuelReserveL']).toBe(FUEL_TANK_RESERVE_L);
    expect(lowFuelReserveObservation({ fuelTankL: 5 }).alertCode).toBe(
      'FUEL_RESERVE_LOW',
    );
  });
});
