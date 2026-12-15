import { describe, expect, test } from 'bun:test';
import {
  workWindowState,
  workWindowText,
  type WorkWindowSpec,
} from '../src/game/work-window.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#work-window]]
function spec(startDay: number, endDay: number): WorkWindowSpec {
  return { id: 'B-1:pruneWindow', kind: 'prune', label: 'Prune', startDay, endDay };
}

describe('work window state', () => {
  test('a wrap window is open across the year boundary', () => {
    const state = workWindowState(spec(350, 70), 355);
    expect(state.wraps).toBe(true);
    expect(state.open).toBe(true);
    expect(state.daysLeft).toBe(80);
    expect(state.bands).toHaveLength(2);
    expect(state.todayPct).toBeCloseTo((355 / 365) * 100, 5);
  });

  test('a wrap window closes into the new year', () => {
    const state = workWindowState(spec(350, 70), 60);
    expect(state.open).toBe(true);
    expect(state.daysLeft).toBe(10);
    expect(state.nextCloseDay).toBe(70);
  });

  test('a closed wrap window reports the next open and days late', () => {
    const state = workWindowState(spec(350, 70), 100);
    expect(state.open).toBe(false);
    expect(state.nextOpenDay).toBe(350);
    expect(state.daysLeft).toBe(250);
    expect(state.daysLate).toBe(30);
  });

  test('an ordinary window stays open between its days', () => {
    const state = workWindowState(spec(100, 160), 130);
    expect(state.wraps).toBe(false);
    expect(state.open).toBe(true);
    expect(state.daysLeft).toBe(30);
    expect(state.bands).toEqual([{ startPct: (100 / 365) * 100, endPct: (160 / 365) * 100 }]);
  });

  test('an ordinary closed window counts to its next opening', () => {
    const before = workWindowState(spec(100, 160), 90);
    expect(before.open).toBe(false);
    expect(before.daysLeft).toBe(10);
    expect(before.daysLate).toBe(0);
    const after = workWindowState(spec(100, 160), 200);
    expect(after.daysLeft).toBe(265);
    expect(after.daysLate).toBe(40);
  });

  test('a one-day window opens only on its day', () => {
    expect(workWindowState(spec(50, 50), 50).open).toBe(true);
    expect(workWindowState(spec(50, 50), 51).open).toBe(false);
    expect(workWindowState(spec(50, 50), 51).daysLeft).toBe(364);
  });

  test('words name both ends of a wrap window', () => {
    const text = workWindowText(workWindowState(spec(350, 70), 355));
    expect(text).toContain('open day 350 through day 70');
    expect(text).toContain('closes in 80 day(s)');
  });
});
