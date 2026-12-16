/** W3 fuel regressions: one diesel quote, a real reserve floor, and due-hour reads. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  dieselQuoteCentsPerL,
  FUEL_RESERVE_LOW_ALERT_CODE,
  FUEL_TANK_RESERVE_L,
  fuelBurnAgainstReserve,
  fuelConsumptionPosting,
  fuelDeliveryCostCents,
  fullConditionValueCents,
  lowFuelReserveObservation,
  realisticResaleValueCents,
  withRecomputedResale,
} from '../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { maintenanceDue } from '../../src/farmbench/engine/shop.ts';
import type { SupplyShockRecordState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#w3-fuel]]
const catalog = await loadCatalogBundle();
const diesel = catalog.products.products.find((item) => item.id === 'diesel');
if (diesel === undefined) throw new Error('diesel is not cataloged');

function activeFuelShock(
  multiplier: number,
): readonly SupplyShockRecordState[] {
  return [
    {
      id: 'shock-fuel-1',
      shockId: 'fuel-shock',
      category: 'fuel',
      status: 'active',
      startedYearIndex: 0,
      startedDay: 1,
      expiresYearIndex: 2,
      expiresDay: 1,
      severity: 0.5,
      priceMultiplier: multiplier,
      affectedProductIds: ['diesel'],
    },
  ];
}

describe('one shared macro/shock-aware diesel quote', () => {
  test('uses the catalog base instead of the hardcoded 120c/L fallback', () => {
    expect(diesel.base_price.amount_cents).toBe(120);
    const quoted = dieselQuoteCentsPerL({
      catalogProduct: diesel,
      yearIndex: 0,
      day: 100,
    });
    expect(quoted).toBe(120);
    expect(dieselQuoteCentsPerL({ yearIndex: 0, day: 100 })).toBe(120);
  });

  test('applies the fuel supply-shock multiplier to the catalog base', () => {
    const quoted = dieselQuoteCentsPerL({
      catalogProduct: diesel,
      supplyShocks: { records: activeFuelShock(2) },
      yearIndex: 0,
      day: 100,
    });
    expect(quoted).toBe(240);
  });

  test('applies the commodity macro leg through the diesel price index', () => {
    const quoted = dieselQuoteCentsPerL({
      catalogProduct: diesel,
      market: {
        pricesCents: { corn: 500 },
        priceProfiles: { corn: { basePriceCents: 400 } } as never,
      },
      yearIndex: 0,
      day: 100,
    });
    expect(quoted).toBeGreaterThan(118);
  });

  test('delivered cost and burn posting use the quoted price and one expense', () => {
    const quoted = dieselQuoteCentsPerL({
      catalogProduct: diesel,
      yearIndex: 0,
      day: 100,
    });
    expect(fuelDeliveryCostCents(1000)).toBe(128_250);
    expect(fuelDeliveryCostCents(1000, quoted)).toBe(128_250);
    const posting = fuelConsumptionPosting(100, quoted);
    expect(posting.fuelCents).toBeGreaterThan(0);
    expect(posting.entries).toHaveLength(2);
    expect(posting.entries[0]).toEqual({
      accountId: 'fuel',
      direction: 'debit',
      amountCents: posting.fuelCents,
    });
    expect(posting.entries[1]).toEqual({
      accountId: 'inventory',
      direction: 'credit',
      amountCents: posting.fuelCents,
    });
  });
});

describe('the reserve is a real burn floor', () => {
  test('burn is capped above the reserve and a low-reserve alert is named', () => {
    const draw = fuelBurnAgainstReserve(20, 30);
    expect(draw.appliedBurnL).toBe(15);
    expect(draw.tankAfterL).toBe(FUEL_TANK_RESERVE_L);
    expect(draw.dry).toBe(true);
    expect(draw.lowReserve).toBe(true);
    const observation = lowFuelReserveObservation({
      fuelTankL: draw.tankAfterL,
    });
    expect(observation.usableL).toBe(0);
    expect(observation.alertCode).toBe(FUEL_RESERVE_LOW_ALERT_CODE);
  });

  test('normal burn above the reserve is unchanged', () => {
    const draw = fuelBurnAgainstReserve(20, 10);
    expect(draw.appliedBurnL).toBe(10);
    expect(draw.tankAfterL).toBe(10);
    expect(draw.dry).toBe(false);
    expect(draw.lowReserve).toBe(false);
  });

  test('a tank already at the reserve cannot burn', () => {
    const draw = fuelBurnAgainstReserve(FUEL_TANK_RESERVE_L, 3);
    expect(draw.appliedBurnL).toBe(0);
    expect(draw.tankAfterL).toBe(FUEL_TANK_RESERVE_L);
    expect(draw.dry).toBe(true);
  });
});

describe('tool and system reads', () => {
  test('yard affordability checks the discounted catalog-charged cost', () => {
    const base = buildStartingState(catalog);
    const staged = {
      ...base,
      inventory: [],
      scheduled: [],
      finance: { ...base.finance, cashCents: 80_000 },
    };
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const ok = tool.invoke(staged, { litres: 600 }, { catalog });
    expect(ok.code).toBe('OK');
    const data = ok.data as {
      readonly costCents: number;
      readonly delivery: { readonly costCents: number };
    };
    expect(data.costCents).toBe(79_380);
    expect(data.delivery.costCents).toBe(79_380);
    const scheduled = ok.state.scheduled.find(
      (item) => item.kind === 'fuel_delivery',
    );
    expect(scheduled?.amountCents).toBe(79_380);
    const broke = tool.invoke(
      { ...staged, finance: { ...base.finance, cashCents: 78_000 } },
      { litres: 600 },
      { catalog },
    );
    expect(broke.code).toBe('INSUFFICIENT_FUNDS');
    expect(
      (broke.data as { readonly requiredCents: number }).requiredCents,
    ).toBe(79_380);
  });

  test('pump refuel charges the catalog base plus the published premium', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('no fixture machine');
    const staged = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, fuelTankL: 0, fuelCapacityL: 200 }
            : candidate,
        ),
      },
    };
    const tool = findTool('refuel');
    if (tool === undefined) throw new Error('refuel tool is missing');
    const result = tool.invoke(
      staged,
      { machineId: machine.machineId, litres: 10, source: 'pump' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { readonly costCents: number };
    expect(data.costCents).toBe(1_400);
  });

  test('maintenance due hours are published by the status tools', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('no fixture machine');
    const staged = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? {
                ...candidate,
                engineHours: 95,
                lastServiceEngineHours: 0,
                fuelTankL: FUEL_TANK_RESERVE_L,
              }
            : candidate,
        ),
      },
    };
    const due = maintenanceDue(staged).find(
      (item) => item.id === `machine:${machine.machineId}`,
    );
    expect(due?.hoursUntilService).toBe(5);
    expect(due?.dueInHours).toBe(5);
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('status tool is missing');
    const result = tool.invoke(staged, {}, { catalog });
    expect(result.code).toBe('OK');
    const status = (
      result.data as {
        readonly machines: readonly Record<string, unknown>[];
      }
    ).machines.find((item) => item['machineId'] === machine.machineId);
    expect(status?.['dueInHours']).toBe(5);
    expect(status?.['usableFuelL']).toBe(0);
    expect(status?.['lowFuelReserve']).toBe(true);
  });

  test('a condition write recomputes resale from the full-condition basis', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('no fixture machine');
    const worn = withRecomputedResale({ ...machine, condition: 50 }, 51);
    expect(worn.condition).toBe(51);
    expect(worn.fullConditionValueCents).toBe(fullConditionValueCents(machine));
    expect(worn.resaleValueCents).toBe(realisticResaleValueCents(machine, 51));
  });

  test('the machinery system floors burn at the reserve and alerts', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const machine = base.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const order = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-W3-FUEL',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: base.clock.ticks,
        }),
        machine.machineId,
        'W-001',
      ),
      base.clock.ticks,
    );
    const progressed = {
      ...order,
      lastProgressTick: base.clock.ticks,
      lastProgressHours: 10,
    };
    const staged = {
      ...base,
      workOrders: [progressed],
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, condition: 100, fuelTankL: 8 }
            : candidate,
        ),
      },
    };
    const result = createMachinerySystem({}).run(staged, {
      completedClock: { ...base.clock, ticks: base.clock.ticks },
      seed: 'w3-fuel-reserve',
    });
    const after = result.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(after?.fuelTankL).toBe(FUEL_TANK_RESERVE_L);
    expect(
      result.notices.some(
        (notice) => notice.code === FUEL_RESERVE_LOW_ALERT_CODE,
      ),
    ).toBe(true);
  });
});
