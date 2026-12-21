/** Integration fixes: seeded fuel, exact lot consumption, lien guards, review pay. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
} from '../../../src/farmbench/engine/fuel-pricing.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  deliveredFuelPriceCentsPerL,
  dieselQuoteCentsPerL,
} from '../../../src/farmbench/engine/machinery.ts';
import { workOrderFuelBurnL } from '../../../src/farmbench/engine/machinery-system.ts';
import { sellSpotLot } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { postWorkOrderCosts } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-integration-fixes]]
const catalog = await loadCatalogBundle();

function pledgedState(
  run: Awaited<ReturnType<typeof createRun>>,
  collateralId: string,
) {
  return createSession({
    ...run,
    state: {
      ...run.state,
      programsState: {
        applications: [`collateral_pledge:${collateralId}`],
        funds: {},
      },
    },
  });
}

describe('fuel integration', () => {
  test('every catalog-powered opening machine starts with a full tank', () => {
    const state = buildStartingState(catalog);
    const capacity = new Map(
      catalog.equipment.machines.map((machine) => [
        machine.id,
        machine.fuel_capacity_l,
      ]),
    );
    for (const machine of state.machinery.machines) {
      const expected = capacity.get(machine.equipmentId ?? '') ?? undefined;
      expect(machine.fuelTankL).toBe(expected);
      expect(machine.fuelCapacityL).toBe(expected);
      expect(machine.fuelGrade).toBe(
        expected === undefined ? undefined : 'summer',
      );
    }
    expect(
      state.machinery.machines.filter(
        (machine) => machine.fuelTankL !== undefined,
      ).length,
    ).toBeGreaterThan(1);
  });

  test('work-order fuel costs use the catalog diesel quote and delivered tier', () => {
    const state = buildStartingState(catalog);
    const order = { id: 'WO-FUEL-PRICE' } as never;
    const dieselProduct = {
      base_price: { amount_cents: 240 },
      price_index: 'diesel',
    } as const;
    const dieselCentsPerL = dieselQuoteCentsPerL({
      catalogProduct: dieselProduct,
      supplyShocks: state.supplyShocks,
      market: state.market,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const posted = postWorkOrderCosts(
      state,
      order,
      10,
      0,
      state.clock,
      dieselProduct,
    );
    expect(accountBalanceCents(posted.ledger, 'fuel')).toBe(
      Math.round(10 * deliveredFuelPriceCentsPerL(10, dieselCentsPerL)),
    );
    const bulk = postWorkOrderCosts(
      state,
      order,
      1000,
      0,
      state.clock,
      dieselProduct,
    );
    expect(accountBalanceCents(bulk.ledger, 'fuel')).toBe(
      Math.round(1000 * deliveredFuelPriceCentsPerL(1000, dieselCentsPerL)),
    );
  });

  test('seed-1 work charges the litres the tank actually loses', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const tractor = session.run.state.machinery.machines[1];
    expect(tractor?.fuelTankL).toBe(250);
    if (tractor === undefined) return;
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: tractor.machineId,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const started = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId,
    });
    expect(started.code).toBe('OK');
    const orderId = (started.data as { id?: string }).id;
    const activated = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: tractor.machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    session.run = endPhase(session.run);
    const after = session.run.state;
    const tankAfter = after.machinery.machines.find(
      (machine) => machine.machineId === tractor.machineId,
    )?.fuelTankL;
    expect(tankAfter).toBeLessThan(250);
    const burnedL = 250 - (tankAfter ?? 250);
    const posted = accountBalanceCents(after.ledger, 'fuel');
    expect(posted).toBeGreaterThan(0);
    expect(
      Math.abs(
        posted -
          Math.round(
            burnedL *
              (DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L),
          ),
      ),
    ).toBeLessThanOrEqual(2);
  });

  test('shared burn helper produces a finite positive burn for a bound machine', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines.find(
      (candidate) => candidate.fuelTankL !== undefined,
    );
    expect(machine).toBeDefined();
    if (machine === undefined) return;
    const burn = workOrderFuelBurnL({
      state,
      machineId: machine.machineId,
      operation: 'till',
      hours: 2,
      clock: state.clock,
      seed: 'integration-fuel',
    });
    expect(Number.isFinite(burn)).toBe(true);
    expect(burn).toBeGreaterThan(0);
  });
});

describe('spot sale inventory consumption', () => {
  function pricedState() {
    const state = buildStartingState(catalog);
    const lot = {
      id: 'L-SPOT-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
    };
    return { state: { ...state, inventory: [lot] }, lot };
  }

  test('selling a whole lot removes it instead of leaving a zero-quantity phantom', () => {
    const { state, lot } = pricedState();
    const sold = sellSpotLot(
      state,
      lot.id,
      lot.productId,
      lot.quantity,
      10,
      state.clock,
    );
    expect(sold.state.inventory.some((item) => item.id === lot.id)).toBe(false);
  });

  test('a partial sale keeps a positive remaining lot', () => {
    const { state, lot } = pricedState();
    const sold = sellSpotLot(
      state,
      lot.id,
      lot.productId,
      lot.quantity - 1,
      10,
      state.clock,
    );
    expect(
      sold.state.inventory.find((item) => item.id === lot.id)?.quantity,
    ).toBe(1);
  });
});

describe('lien guards on remaining sale paths', () => {
  test('sell_bulk_lot refuses a pledged lot', async () => {
    const run = await createRun({ seed: 'integration-lien-bulk' });
    const lotId = 'L-002';
    const session = pledgedState(run, lotId);
    const result = await invokeTool(session, 'sell_bulk_lot', {
      inventoryLotId: lotId,
      qty: 10,
    });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('sell_fish refuses pledged fish', async () => {
    const run = await createRun({ seed: 'integration-lien-fish' });
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'FISH-LIEN-1',
          productId: 'fish',
          quantity: 100,
          unit: 'lb',
          valueCents: 10_000,
        },
      ],
    };
    const session = pledgedState({ ...run, state }, 'fish');
    const result = await invokeTool(session, 'sell_fish', { quantityLb: 10 });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('sell_perennial_fruit refuses a pledged fruit lot', async () => {
    const run = await createRun({ seed: 'integration-lien-fruit' });
    const lotId = 'FRUIT-LIEN-1';
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'apple',
          quantity: 100,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
    };
    const session = pledgedState({ ...run, state }, lotId);
    const result = await invokeTool(session, 'sell_perennial_fruit', { lotId });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('auction settle and relist refuse a pledged machine', async () => {
    const run = await createRun({ seed: 'integration-lien-auction' });
    const machineId = run.state.machinery.machines[0]?.machineId ?? '';
    const state = {
      ...run.state,
      machineAuctions: [
        {
          id: 'MA-LIEN-1',
          machineId,
          status: 'open' as const,
          listedYearIndex: run.state.clock.yearIndex,
          listedDay: run.state.clock.day,
        },
        {
          id: 'MA-LIEN-2',
          machineId,
          status: 'not_sold' as const,
          listedYearIndex: run.state.clock.yearIndex,
          listedDay: run.state.clock.day,
        },
      ],
    };
    const session = pledgedState({ ...run, state }, machineId);
    expect(
      (
        await invokeTool(session, 'settle_machine_auction', {
          listingId: 'MA-LIEN-1',
        })
      ).code,
    ).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(
      (
        await invokeTool(session, 'relist_machine_auction', {
          listingId: 'MA-LIEN-2',
        })
      ).code,
    ).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

describe('critical-review payroll wiring', () => {
  test('Night settlement withholds failed critical pay and persists its notice', () => {
    const base = buildStartingState(catalog);
    const day = 10;
    const state = {
      ...base,
      clock: { ...base.clock, day, phase: 'night' as const },
      labour: {
        workers: [
          {
            id: 'W-REVIEW',
            role: 'hand',
            skill: 0.8,
            hourlyWageCents: 2_500,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 18_000,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
      taskAssignments: [
        {
          id: 'TASK-CRITICAL',
          kind: 'night_check' as const,
          workerId: 'W-REVIEW',
          hours: 4,
          yearIndex: base.clock.yearIndex,
          day: day - 1,
          status: 'accepted' as const,
          managerId: 'W-REVIEW',
        },
      ],
    };
    const next = createLaborSystem().run(state, {
      completedClock: state.clock,
      seed: 'integration-review-pay',
    });
    const worker = next.labour?.workers.find(
      (candidate) => candidate.id === 'W-REVIEW',
    );
    expect(worker?.lastSettledPayCents).toBe(8_000);
    expect(worker?.withheldPayCents).toBe(10_000);
    expect(next.labour?.wagesPayableCents).toBe(8_000);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CRITICAL_TASK_REVIEW_FAILED',
      ),
    ).toBe(true);

    const settledLabour = next.labour;
    if (settledLabour === undefined) return;
    const secondNight = createLaborSystem().run(
      {
        ...next,
        clock: { ...next.clock, day: day + 1 },
        labour: {
          ...settledLabour,
          workers: (next.labour?.workers ?? []).map((candidate) => ({
            ...candidate,
            payAccruedCents: 5_000,
          })),
          wagesPayableCents: 0,
        },
      },
      {
        completedClock: { ...next.clock, day: day + 1 },
        seed: 'integration-review-pay-2',
      },
    );
    const nextDayWorker = secondNight.labour?.workers.find(
      (candidate) => candidate.id === 'W-REVIEW',
    );
    expect(nextDayWorker?.lastSettledPayCents).toBe(5_000);
    expect(nextDayWorker?.withheldPayCents).toBe(10_000);
  });
});
