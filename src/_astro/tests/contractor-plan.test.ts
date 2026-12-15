import { describe, expect, test } from 'bun:test';
import {
  contractorBookingEstimate,
  contractorWeekChoices,
} from '../src/game/contractor-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#contractor-plan]]
const quote = {
  firstWeek: 2,
  weeks: [
    { weekIndex: 1, remainingCapacityPct: 10, quotedRateCents: 5_000 },
    { weekIndex: 2, remainingCapacityPct: 80, quotedRateCents: 4_500 },
    {
      weekIndex: 3,
      remainingCapacityPct: 40,
      quotedRateCents: 4_800,
      availableCrewDays: 6,
    },
  ],
  nextAction: 'hire_contractor',
};

describe('contractor plan', () => {
  test('keeps future weeks and maps week starts', () => {
    const weeks = contractorWeekChoices(quote, 10);
    expect(weeks.map((week) => week.weekIndex)).toEqual([1, 2, 3]);
    expect(weeks[0]?.startDay).toBe(8);
    expect(weeks[2]?.availableCrewDays).toBe(6);
  });

  test('returns nothing without a quote', () => {
    expect(contractorWeekChoices(undefined, 1)).toEqual([]);
  });

  test('estimates crew cost from acres and rate', () => {
    const estimate = contractorBookingEstimate({
      acres: 40,
      rateCentsPerAcre: 4_500,
      weekIndex: 2,
      remainingCapacityPct: 80,
    });
    expect(estimate.totalCents).toBe(180_000);
    expect(estimate.rows.find((row) => row.label === 'Crew cost')?.value).toBe(
      '$1,800.00',
    );
    expect(
      estimate.rows.find((row) => row.label === 'Capacity left')?.value,
    ).toBe('80%');
  });
});
