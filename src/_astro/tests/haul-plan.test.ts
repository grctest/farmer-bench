import { describe, expect, test } from 'bun:test';
import type { ElevatorView, SaleableLotView } from '../src/game/desk-views.ts';
import {
  DELIVERY_ACTION,
  deliveryStage,
  destinationBoard,
  haulEstimate,
} from '../src/game/haul-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#haul-plan]]
const lot: SaleableLotView = {
  lotId: 'LOT-1',
  cropId: 'corn',
  quantity: 120,
  unit: 'bu',
  grade: 'No. 2',
  basePriceCentsPerUnit: 450,
  netQuoteCentsPerUnit: 420,
  moisturePct: 16,
  testWeightLbPerBu: 56,
  wetHoldingHours: 0,
  wetHoldingLimitHours: null,
  phiViolated: false,
  sampleGradeSuspected: false,
  enablingTool: 'sell_spot',
};

describe('haul plan', () => {
  test('maps delivery status to the next chain stage', () => {
    expect(deliveryStage(undefined)).toBe('unknown');
    expect(deliveryStage('booked for day 4')).toBe('haul');
    expect(deliveryStage('hauled')).toBe('settle');
    expect(deliveryStage('received at elevator')).toBe('settle');
    expect(deliveryStage('settled')).toBe('done');
    expect(deliveryStage('weird')).toBe('unknown');
    expect(DELIVERY_ACTION.schedule).toBe('schedule-delivery');
    expect(DELIVERY_ACTION.haul).toBe('haul-load');
    expect(DELIVERY_ACTION.settle).toBe('settle-elevator');
  });

  test('estimates gross, handling and net', () => {
    const estimate = haulEstimate({
      lot,
      quantity: 100,
      handlingCentsPerBu: 12,
    });
    expect(
      estimate.rows.find((row) => row.label === 'Gross estimate')?.value,
    ).toBe('$420.00');
    expect(estimate.rows.find((row) => row.label === 'Handling')?.value).toBe(
      '-$12.00',
    );
    expect(estimate.netCents).toBe(40_800);
    expect(estimate.dryingOffer).toBeUndefined();
  });

  test('offers drying from the engine moisture dock', () => {
    const estimate = haulEstimate({
      lot: { ...lot, moistureDiscountCents: 300 },
    });
    expect(
      estimate.rows.find((row) => row.label === 'Handling'),
    ).toBeUndefined();
    expect(estimate.dryingOffer).toContain('$3.00');
  });
});

const elevator: ElevatorView = {
  slots: [
    {
      slotId: 'SLOT-0-012',
      elevatorId: 'shared',
      day: 12,
      capacityUnits: 5000,
      bookedUnits: 5000,
      farmBookedUnits: 0,
      availableUnits: 0,
    },
    {
      slotId: 'SLOT-0-010',
      elevatorId: 'shared',
      day: 10,
      capacityUnits: 5000,
      bookedUnits: 1000,
      farmBookedUnits: 500,
      availableUnits: 3500,
    },
    {
      slotId: 'SLOT-0-011',
      elevatorId: 'shared',
      day: 11,
      capacityUnits: 5000,
      bookedUnits: 4800,
      farmBookedUnits: 0,
      availableUnits: 200,
    },
  ],
  capacityUnits: 15_000,
  bookedUnits: 10_800,
  queueDays: 2,
  handlingCentsPerBu: 3,
  freightCentsPerKm: 185,
  queueCostCentsPerHour: 4_500,
};

describe('destination board', () => {
  test('reads the published elevator slots into status rows', () => {
    const board = destinationBoard(elevator);
    expect(board.capacityUnits).toBe(15_000);
    expect(board.availableUnits).toBe(3_700);
    expect(board.fillPct).toBe(75);
    expect(board.capacityWords).toContain('11,300 of 15,000 bu committed');
    expect(board.capacityWords).toContain('3,700 bu free');
    expect(board.queueDays).toBe(2);
    expect(board.handlingCentsPerBu).toBe(3);
    expect(board.rows.map((row) => row.day)).toEqual([10, 11, 12]);
    expect(board.rows.map((row) => row.status)).toEqual([
      'open',
      'nearly-full',
      'full',
    ]);
    expect(board.rows.map((row) => row.statusLabel)).toEqual([
      'Open',
      'Nearly full',
      'Full today',
    ]);
    expect(board.rows[1]?.availableUnits).toBe(200);
  });

  test('carries per-owner pooled bookings on each slot', () => {
    const board = destinationBoard({
      ...elevator,
      slots: elevator.slots.map((slot) =>
        slot.day === 10
          ? {
              ...slot,
              owners: [
                { ownerId: 'npc-1', bookedUnits: 600 },
                { ownerId: 'npc-2', bookedUnits: 400 },
              ],
            }
          : slot,
      ),
    });
    expect(board.rows.find((row) => row.day === 10)?.owners).toEqual([
      { ownerId: 'npc-1', bookedUnits: 600 },
      { ownerId: 'npc-2', bookedUnits: 400 },
    ]);
  });

  test('names the matrix fields it cannot publish instead of guessing them', () => {
    const board = destinationBoard(elevator);
    const fields = board.notPublished.map((entry) => entry.field);
    expect(fields).toContain('Destination net estimates');
    expect(fields).toContain('Per-buyer receiving capacity');
    expect(fields).toContain('Buyer distance and terms');
    for (const entry of board.notPublished) {
      expect(entry.reason.length).toBeGreaterThan(0);
    }
  });

  test('keeps every published slot so the board can report truncation', () => {
    const slots = Array.from({ length: 9 }, (_, index) => ({
      slotId: `SLOT-0-01${index}`,
      elevatorId: 'shared',
      day: index + 1,
      capacityUnits: 1000,
      bookedUnits: 0,
      farmBookedUnits: 0,
      availableUnits: 1000,
    }));
    const board = destinationBoard({
      ...elevator,
      slots,
      capacityUnits: 9000,
      bookedUnits: 0,
    });
    expect(board.totalRows).toBe(9);
    expect(board.rows).toHaveLength(7);
  });

  test('an absent elevator slice still reports what is missing', () => {
    const board = destinationBoard(undefined);
    expect(board.rows).toEqual([]);
    expect(board.totalRows).toBe(0);
    expect(board.capacityUnits).toBeUndefined();
    expect(board.notPublished.length).toBeGreaterThan(0);
  });
});
