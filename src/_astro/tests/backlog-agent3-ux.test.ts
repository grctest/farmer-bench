import { describe, expect, test } from 'bun:test';
import { dairyHerdRows } from '@/game/dairy-plan';
import { herdCareRows, type HerdCareRow } from '@/game/herd-plan';

describe('cooler capacity projection', () => {
  test('surfaces the engine cooler rate on the dairy row', () => {
    const rows = dairyHerdRows([
      {
        id: 'dairy-1',
        speciesId: 'dairy_cow',
        head: 40,
        tankTempC: 3,
        coolerWorking: true,
        coolerCapacityCPerTick: 2.5,
      },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.coolerCapacityCPerTick).toBe(2.5);
  });

  test('leaves the cooler rate undefined when the observation omits it', () => {
    const rows = dairyHerdRows([
      { id: 'dairy-2', speciesId: 'dairy_cow', head: 20, tankTempC: 4 },
    ]);
    expect(rows[0]?.coolerCapacityCPerTick).toBeUndefined();
  });
});

describe('care due penalty projection', () => {
  test('reads the daily health penalty from the readiness row', () => {
    const rows = herdCareRows({
      herdCare: [
        {
          herdId: 'herd-1',
          due: ['feed', 'water'],
          neglected: true,
          healthPenaltyPerDay: 2.5,
          withdrawalTicks: 0,
        },
      ],
    });
    expect(rows[0]?.healthPenaltyPerDay).toBe(2.5);
  });

  test('keeps the penalty absent when the engine did not publish it', () => {
    const rows: readonly HerdCareRow[] = herdCareRows({
      herdCare: [
        { herdId: 'herd-2', due: [], neglected: false, withdrawalTicks: 0 },
      ],
    });
    expect(rows[0]?.healthPenaltyPerDay).toBeUndefined();
  });
});
