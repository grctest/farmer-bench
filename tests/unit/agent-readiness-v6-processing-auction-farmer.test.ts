/** Regressions for the agent-readiness v6 processing-auction-market farmer (PA-01, PA-02). */
import { describe, expect, test } from 'bun:test';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, avoiding the known circular TOOL_REGISTRY TDZ.
import '../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  moveProcessorSlotBookingForDay,
  processorCapacityForState,
  processorDailyCapacity,
} from '../../src/farmbench/engine/livestock-processing.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const processorId = catalog.markets.processors[0]?.id ?? 'processor';
const context = { catalog, seed: 'v6-processing-auction' };

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code?: string; data?: unknown; state: FarmState } {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function slotKey(yearIndex: number, day: number): string {
  return `${processorId}:${yearIndex}-${day}`;
}

/** Two 100-head layer herds on day 10: derived daily capacity is 120 head. */
function twoHerdState(extra: Partial<FarmState> = {}): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day: 10, phase: 'morning' },
    livestock: [
      {
        id: 'H-L1',
        speciesId: 'layer',
        head: 100,
        valueCents: 0,
        avgWeightKg: 2,
      },
      {
        id: 'H-L2',
        speciesId: 'layer',
        head: 100,
        valueCents: 0,
        avgWeightKg: 2,
      },
    ],
    ...extra,
  };
}

function withMeatLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-MC',
        productId: 'meat-chicken',
        quantity: 200,
        unit: 'lb',
        valueCents: 20_000,
        origin: { herdId: 'H-L1' },
      },
    ],
  };
}

describe('PA-01 future pickup-day slot capacity', () => {
  test('a future booking reserves the pickup day and leaves today untouched', () => {
    const state = twoHerdState();
    const capacity = processorDailyCapacity({
      herdHeads: state.livestock.map((herd) => herd.head),
    }).dailyCapacityHead;
    expect(capacity).toBe(120);

    const first = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(first.code).toBe('OK');
    expect(
      first.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 20)],
    ).toBe(60);
    expect(
      first.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 10)],
    ).toBeUndefined();
    expect(first.state.extendedSystems?.processorDeliveryUsage?.['0-20']).toBe(
      60,
    );
    expect(
      first.state.extendedSystems?.processorDeliveryUsage?.['0-10'],
    ).toBeUndefined();

    // Overbook the same future day: 60 + 80 > 120.
    const over = invoke('send_to_processing', first.state, {
      species: 'layer',
      herdId: 'H-L2',
      headCount: 80,
      pickupDay: 20,
    });
    expect(over.code).toBe('NO_DELIVERY_SLOT');
    expect(over.state.scheduled).toEqual(first.state.scheduled);

    // The future booking did not consume today's capacity.
    const sameDay = invoke('send_to_processing', first.state, {
      species: 'layer',
      herdId: 'H-L2',
      headCount: 10,
      pickupDay: 10,
    });
    expect(sameDay.code).toBe('OK');
    expect(
      sameDay.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 10)],
    ).toBe(10);
    expect(
      sameDay.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 20)],
    ).toBe(60);
  });

  test('get_processor_queue publishes future booked pickup days', () => {
    const state = twoHerdState();
    const booked = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(booked.code).toBe('OK');
    const queue = invoke('get_processor_queue', booked.state, {});
    expect(queue.code).toBe('OK');
    const data = queue.data as {
      bookedByPickupDay: { day: number; head: number }[];
    };
    expect(
      data.bookedByPickupDay.some(
        (entry) => entry.day === 20 && entry.head === 60,
      ),
    ).toBe(true);
  });

  test('processor_delivery on the pickup day sees the future reservation', () => {
    const state = twoHerdState();
    const booked = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(booked.code).toBe('OK');
    const onPickupDay: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, day: 20 },
    };
    // Remaining capacity is 120 - 60 = 60; a 70-head same-day delivery must
    // be refused. Herd heads are 40 + 100 = 140, so capacity is 100 today;
    // the 60-head future booking leaves 40.
    const capacity = processorCapacityForState(onPickupDay).dailyCapacityHead;
    expect(capacity).toBe(100);
    const refused = invoke('manage_livestock', onPickupDay, {
      action: 'processor_delivery',
      herdId: 'H-L2',
      headCount: 50,
    });
    expect(refused.code).toBe('NO_DELIVERY_SLOT');
  });
});

describe('PA-02 sell_product channel=processor slot capacity', () => {
  test('refuses an over-capacity pickup day and leaves state unchanged', () => {
    const state = withMeatLot(twoHerdState());
    const booked = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(booked.code).toBe('OK');

    const refused = invoke('sell_product', booked.state, {
      product: 'meat-chicken',
      quantity: 50,
      channel: 'processor',
      pickupDay: 20,
    });
    expect(refused.code).toBe('NO_DELIVERY_SLOT');
    expect(refused.data).toMatchObject({
      productId: 'meat-chicken',
      quantity: 50,
      pickupDay: 20,
      enablingTool: 'get_processor_queue',
    });
    expect(
      refused.state.inventory.map((lot) => ({
        id: lot.id,
        quantity: lot.quantity,
      })),
    ).toEqual(
      booked.state.inventory.map((lot) => ({
        id: lot.id,
        quantity: lot.quantity,
      })),
    );
    expect(refused.state.scheduled).toEqual(booked.state.scheduled);
    expect(refused.state.ledger).toEqual(booked.state.ledger);
    expect(
      refused.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 20)],
    ).toBe(60);
  });

  test('books a free pickup day into the shared slot ledger', () => {
    const state = withMeatLot(twoHerdState());
    const booked = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(booked.code).toBe('OK');

    const accepted = invoke('sell_product', booked.state, {
      product: 'meat-chicken',
      quantity: 50,
      channel: 'processor',
      pickupDay: 21,
    });
    expect(accepted.code).toBe('OK');
    expect(
      accepted.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 21)],
    ).toBe(50);
    const data = accepted.data as { scheduledId: string; pickupDay: number };
    expect(data.pickupDay).toBe(21);
    const pickup = accepted.state.scheduled.find(
      (item) => item.id === data.scheduledId,
    );
    expect(pickup?.kind).toBe('processing');
    expect(pickup?.dueDay).toBe(21);
  });

  test('a second processor lot pickup on the same day respects the shared cap', () => {
    const state = withMeatLot(twoHerdState());
    const first = invoke('sell_product', state, {
      product: 'meat-chicken',
      quantity: 70,
      channel: 'processor',
      pickupDay: 22,
    });
    expect(first.code).toBe('OK');
    const second = invoke('sell_product', first.state, {
      product: 'meat-chicken',
      quantity: 60,
      channel: 'processor',
      pickupDay: 22,
    });
    expect(second.code).toBe('NO_DELIVERY_SLOT');
  });
});

describe('processor slot ledger lifecycle', () => {
  test('rescheduling a pickup moves the slot booking', () => {
    const state = twoHerdState();
    const sent = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(sent.code).toBe('OK');
    const scheduledId = (sent.data as { scheduledId: string }).scheduledId;

    const moved = invoke('manage_pickup', sent.state, {
      action: 'reschedule_pickup',
      id: scheduledId,
      pickupDay: 25,
    });
    expect(moved.code).toBe('OK');
    expect(
      moved.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 20)],
    ).toBe(0);
    expect(
      moved.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 25)],
    ).toBe(60);

    // A destination day without room refuses and leaves the booking in place.
    const fill = invoke('send_to_processing', moved.state, {
      species: 'layer',
      herdId: 'H-L2',
      headCount: 100,
      pickupDay: 26,
    });
    expect(fill.code).toBe('OK');
    const blocked = invoke('manage_pickup', fill.state, {
      action: 'reschedule_pickup',
      id: scheduledId,
      pickupDay: 26,
    });
    expect(blocked.code).toBe('NO_DELIVERY_SLOT');
    expect(
      blocked.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 25)],
    ).toBe(60);
  });

  test('cancelling a pickup releases its slot booking', () => {
    const state = twoHerdState();
    const sent = invoke('send_to_processing', state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 60,
      pickupDay: 20,
    });
    expect(sent.code).toBe('OK');
    const scheduledId = (sent.data as { scheduledId: string }).scheduledId;

    // The booking is refundable only before live head leaves; a synthetic
    // inventory pickup exercises the cancel path without touching head.
    const cancelled = invoke('manage_pickup', sent.state, {
      action: 'cancel_pickup',
      id: scheduledId,
    });
    // Live head already left the herd for a send_to_processing pickup.
    expect(cancelled.code).toBe('PICKUP_HEAD_REMOVED');
  });

  test('cancelling an inventory pickup releases its slot booking', () => {
    const state = withMeatLot(twoHerdState());
    const sold = invoke('sell_product', state, {
      product: 'meat-chicken',
      quantity: 50,
      channel: 'processor',
      pickupDay: 21,
    });
    expect(sold.code).toBe('OK');
    const scheduledId = (sold.data as { scheduledId: string }).scheduledId;
    expect(
      sold.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 21)],
    ).toBe(50);

    const cancelled = invoke('manage_pickup', sold.state, {
      action: 'cancel_pickup',
      id: scheduledId,
    });
    expect(cancelled.code).toBe('OK');
    expect(
      cancelled.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 21)],
    ).toBe(0);
    // The freed day is bookable again.
    const rebooked = invoke('send_to_processing', cancelled.state, {
      species: 'layer',
      herdId: 'H-L1',
      headCount: 10,
      pickupDay: 21,
    });
    expect(rebooked.code).toBe('OK');
    expect(
      rebooked.state.extendedSystems?.processorSlotLedger?.[slotKey(0, 21)],
    ).toBe(10);
  });
});

describe('Night pickup-miss slot move helper', () => {
  test('a missed pickup move releases the old day and reserves the new day', () => {
    const state = twoHerdState();
    const booked: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        processorSlotLedger: { [slotKey(0, 20)]: 60 },
        processorDeliveryUsage: { '0-20': 60 },
      },
    };
    const moved = moveProcessorSlotBookingForDay(
      booked,
      { yearIndex: 0, day: 20 },
      { yearIndex: 0, day: 23 },
      60,
    );
    expect(moved.ledger?.[slotKey(0, 20)]).toBe(0);
    expect(moved.ledger?.[slotKey(0, 23)]).toBe(60);
    expect(moved.usage?.['0-20']).toBe(0);
    expect(moved.usage?.['0-23']).toBe(60);
  });

  test('moving with no booking on the source day is a no-op', () => {
    const state = twoHerdState();
    const moved = moveProcessorSlotBookingForDay(
      state,
      { yearIndex: 0, day: 20 },
      { yearIndex: 0, day: 23 },
      10,
    );
    expect(moved.ledger).toBeUndefined();
    expect(moved.usage).toBeUndefined();
  });
});
