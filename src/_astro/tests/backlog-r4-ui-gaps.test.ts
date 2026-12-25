import { describe, expect, test } from 'bun:test';
import {
  dairyHerdRows,
  milkingSchedule,
  missedMilkingNote,
} from '../src/game/dairy-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r4-ui-gaps]]
describe('milking schedule strip', () => {
  test('reads due, done and missed counts from the parlour row', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow', milkingsPerDay: 3 }],
      [{ herdId: 'H-1', milkingsDue: 3, milkingsDone: 2, milkingsMissed: 1 }],
    );
    expect(row?.milkingsPerDay).toBe(3);
    expect(row?.milkingsDue).toBe(3);
    expect(row?.milkingsDone).toBe(2);
    expect(row?.milkingsMissed).toBe(1);
    expect(milkingSchedule(row!)).toEqual({
      due: 3,
      done: 2,
      missed: 1,
      pending: 0,
    });
  });

  test('a partially reported schedule keeps pending blocks rather than zeroing', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [{ herdId: 'H-1', milkingsDue: 4, milkingsDone: 1 }],
    );
    expect(milkingSchedule(row!)).toEqual({
      due: 4,
      done: 1,
      missed: 0,
      pending: 3,
    });
  });

  test('no due count yields no schedule instead of a fabricated one', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [{ herdId: 'H-1', milkingsDone: 1 }],
    );
    expect(milkingSchedule(row!)).toBeUndefined();
  });

  test('a miss names the published yield multiplier and mastitis risk', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [
        {
          herdId: 'H-1',
          milkingsDue: 3,
          milkingsDone: 1,
          milkingsMissed: 2,
        },
      ],
      [{ herdId: 'H-1', missedMilkingFactor: 0.7, mastitisCases: 1 }],
    );
    const note = missedMilkingNote(row!);
    expect(note).toContain('Missed 2 milkings today.');
    expect(note).toContain('×0.7');
    expect(note).toContain('Mastitis pressure rises');
  });

  test('a clean day has no missed-milking note', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [{ herdId: 'H-1', milkingsDue: 3, milkingsDone: 3, milkingsMissed: 0 }],
    );
    expect(missedMilkingNote(row!)).toBeUndefined();
  });
});
