/** Physical delivery and hauling: elevator delivery, moisture, shrink, queues and counterparty standing. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  deliveryWindowMissed,
  elevatorBuyerAlternatives,
  elevatorQueueCost,
  elevatorQueueThroughput,
  elevatorQueueWaitHours,
  freightCostCents,
  queueIdleCostCents,
  selectElevatorBuyer,
  truckCapacityBu,
  truckLoadsForBushels,
} from '../../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyDeliveryWindowMisses,
  createMarketSystem,
  deliveryEnforcementEnabled,
} from '../../../src/farmbench/engine/market-system.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** With lot. */
function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

/** Evening state. */
function eveningState(
  state: FarmState,
  prices: Record<string, number>,
): FarmState {
  return {
    ...state,
    clock: { ...state.clock, phase: 'evening' },
    market: { pricesCents: prices },
  };
}

// @lat: [[unit-engine#Engine unit tests#physical delivery and hauling]]
describe('physical delivery and hauling', () => {
  test('a spot sale without a delivered lot cannot post cash', async () => {
    const session = createSession(
      await createRun({ seed: 'stream-a-no-teleport' }),
    );
    const lot = {
      id: 'L-A-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
    };
    session.run = {
      ...session.run,
      state: {
        ...eveningState(withLot(session.run.state, lot), { corn: 500 }),
        elevator: { tickets: 0 },
      },
    };
    expect(deliveryEnforcementEnabled(session.run.state)).toBe(true);
    const cashBefore = session.run.state.finance.cashCents;

    const blocked = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(blocked.code).toBe('DELIVERY_REQUIRED');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(
      session.run.state.inventory.find((candidate) => candidate.id === lot.id)
        ?.quantity,
    ).toBe(100);

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: session.run.state.inventory.map((candidate) =>
          candidate.id === lot.id
            ? { ...candidate, storageStructureId: 'elevator' }
            : candidate,
        ),
      },
    };
    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(sold.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(sold.data).toMatchObject({
      deliveredLotId: lot.id,
      queueWaitHours: 0,
      queueCostCents: 0,
    });
  });

  test('truck capacity, freight and queue wait/cost are deterministic', () => {
    expect(truckCapacityBu()).toBe(893);
    expect(truckCapacityBu(60)).toBe(833);
    expect(truckLoadsForBushels(1_000)).toBe(2);
    expect(truckLoadsForBushels(0)).toBe(0);

    expect(elevatorQueueWaitHours(3_000, 500)).toBe(6);
    const queue = elevatorQueueCost(6_000, 1_000);
    expect(queue).toEqual(elevatorQueueCost(6_000, 1_000));
    expect(queue.queueWaitHours).toBe(2);
    expect(queue.idleCostCents).toBe(9_000);
    expect(queue.throughput.processedQueueBu).toBe(5_000);
    expect(queue.throughput.acceptedOfferedBu).toBe(0);
    expect(queue.throughput.deferredOfferedBu).toBe(1_000);

    const throughput = elevatorQueueThroughput(1_000, 500, 500, 10);
    expect(throughput.acceptedOfferedBu).toBe(500);
    expect(throughput.deferredOfferedBu).toBe(0);
    expect(throughput.queueWaitHours).toBe(0);

    expect(freightCostCents(18, 2)).toBe(18 * 2 * 185);
    expect(queueIdleCostCents(2)).toBe(9_000);
    expect(deliveryWindowMissed(10, 0, 11, 0)).toBe(true);
    expect(deliveryWindowMissed(10, 0, 10, 0)).toBe(false);
  });

  test('selectElevatorBuyer matches the top ranked buyer alternative', () => {
    const buyers = [
      {
        buyerId: 'near',
        priceCentsPerBu: 500,
        dryingGatePct: 15,
        severeGatePct: 22,
        moistureDiscountCentsPerPoint: 0,
        dryingFeeCentsPerBuPerPoint: 8,
        distanceKm: 10,
        unloadingRateBuPerHour: 500,
        operatingHoursPerDay: 10,
        queuedBu: 0,
      },
      {
        buyerId: 'far',
        priceCentsPerBu: 500,
        dryingGatePct: 15,
        severeGatePct: 22,
        moistureDiscountCentsPerPoint: 0,
        dryingFeeCentsPerBuPerPoint: 8,
        distanceKm: 100,
        unloadingRateBuPerHour: 500,
        operatingHoursPerDay: 10,
        queuedBu: 0,
      },
    ] as const;
    const ranked = elevatorBuyerAlternatives(1_000, 15, [...buyers], 185);
    const best = selectElevatorBuyer(1_000, 15, [...buyers], 185);
    expect(best).toEqual(ranked[0] ?? null);
    expect(best?.buyerId).toBe('near');
    expect(selectElevatorBuyer(1_000, 15, [], 185)).toBeNull();
  });

  test('haul_load charges freight and reports the deterministic queue', async () => {
    const session = createSession(await createRun({ seed: 'stream-a-haul' }));
    const lot = {
      id: 'L-A-HAUL',
      productId: 'corn',
      quantity: 2_000,
      unit: 'bu',
      valueCents: 1_000_000,
      grade: 'US No. 1',
    };
    session.run = {
      ...session.run,
      state: withLot(session.run.state, lot),
    };
    const booked = await invokeTool(session, 'schedule_delivery', {
      dest: 'elevator',
      deliveryDay: session.run.state.clock.day,
      bushels: 1_000,
    });
    expect(booked.code).toBe('OK');
    const cashBefore = session.run.state.finance.cashCents;
    const truck = session.run.state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    );
    const machineId = truck?.machineId;
    if (machineId === undefined) throw new Error('missing truck');

    const hauled = await invokeTool(session, 'haul_load', {
      fieldId: 'F-001',
      lotId: lot.id,
      bushels: 500,
      dest: 'elevator',
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(hauled.code).toBe('OK');
    expect(hauled.data).toMatchObject({
      dest: 'elevator',
      truckCapacityBu: 893,
      truckLoads: 1,
      distanceKm: 18,
      freightCents: 3_330,
      queuedBu: 2_250,
      queueWaitHours: 0,
      queueIdleCents: 0,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 3_330);
  });

  test('a missed buyer delivery window lowers standing once', async () => {
    const run = await createRun({ seed: 'stream-a-window' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 3, phase: 'night' },
      scheduled: [
        {
          id: 'DELIVERY-A1',
          dueDay: 1,
          dueYearIndex: 0,
          kind: 'delivery',
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu',
        },
      ],
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          counterpartyStanding: { elevator: 70 },
        },
      },
    };
    const missed = applyDeliveryWindowMisses(state, state.clock);
    expect(missed.scheduled).toHaveLength(0);
    expect(
      missed.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
        'elevator'
      ],
    ).toBe(63);
    expect(
      missed.notices.some((notice) => notice.code === 'DELIVERY_WINDOW_MISSED'),
    ).toBe(true);
    const again = applyDeliveryWindowMisses(missed, missed.clock);
    expect(
      again.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
        'elevator'
      ],
    ).toBe(63);

    const night = createMarketSystem().run(state, {
      completedClock: state.clock,
    });
    expect(night.scheduled).toHaveLength(0);
    expect(
      night.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
        'elevator'
      ],
    ).toBe(63);
  });

  test('direct/CSA livestock sales keep welfare and quarantine rules', async () => {
    /** Sell eggs. */
    async function sellEggs(
      head: number,
      healthPct: number,
      housing: 'confined' | 'range',
    ) {
      const session = createSession(
        await createRun({ seed: 'stream-a-direct-welfare' }),
      );
      session.run = {
        ...session.run,
        state: withLot(
          {
            ...session.run.state,
            livestock: session.run.state.livestock.map((herd) =>
              herd.speciesId === 'layer'
                ? { ...herd, head, healthPct, housing }
                : herd,
            ),
          },
          {
            id: 'L-A-EGGS',
            productId: 'eggs',
            quantity: 24,
            unit: 'egg',
            valueCents: 480,
            origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
          },
        ),
      };
      const sold = await invokeTool(session, 'sell_direct', {
        channel: 'direct_csa',
        crop: 'eggs',
        quantity: 12,
      });
      expect(sold.code).toBe('OK');
      return sold.data as {
        revenueCents: number;
        welfareScore: number;
        welfareMultiplier: number;
      };
    }

    const good = await sellEggs(50, 100, 'range');
    const poor = await sellEggs(1_500, 10, 'confined');
    expect(good.welfareScore).toBeGreaterThan(poor.welfareScore);
    expect(good.revenueCents).toBeGreaterThan(poor.revenueCents);

    const session = createSession(
      await createRun({ seed: 'stream-a-direct-quarantine' }),
    );
    session.run = {
      ...session.run,
      state: withLot(
        {
          ...session.run.state,
          livestock: session.run.state.livestock.map((herd) =>
            herd.speciesId === 'layer'
              ? {
                  ...herd,
                  disease: {
                    pathogen: 'respiratory',
                    severity: 0.4,
                    daysRemaining: 10,
                    quarantined: true,
                  },
                }
              : herd,
          ),
        },
        {
          id: 'L-A-EGGS-Q',
          productId: 'eggs',
          quantity: 24,
          unit: 'egg',
          valueCents: 480,
          origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
        },
      ),
    };
    const blocked = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'eggs',
      quantity: 12,
    });
    expect(blocked.code).toBe('QUARANTINE_BLOCK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyDeliveryWindowMisses).not.toBeAny();
expectTypeOf(createMarketSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(deliveryEnforcementEnabled).not.toBeAny();
expectTypeOf(deliveryWindowMissed).not.toBeAny();
expectTypeOf(elevatorBuyerAlternatives).not.toBeAny();
expectTypeOf(elevatorQueueCost).not.toBeAny();
expectTypeOf(elevatorQueueThroughput).not.toBeAny();
expectTypeOf(elevatorQueueWaitHours).not.toBeAny();
expectTypeOf(freightCostCents).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(queueIdleCostCents).not.toBeAny();
expectTypeOf(selectElevatorBuyer).not.toBeAny();
expectTypeOf(truckCapacityBu).not.toBeAny();
expectTypeOf(truckLoadsForBushels).not.toBeAny();
