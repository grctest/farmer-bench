import { describe, expect, test } from 'bun:test';
import {
  nearestDeadline,
  urgentDeadlineCount,
} from '../src/game/deadline-pin.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#deadline-pin]]
describe('hud deadline pin', () => {
  test('pins the nearest dated deadline, late ones first', () => {
    const pin = nearestDeadline([
      { kind: 'loan_payment', daysUntil: 12 },
      { kind: 'lease', daysUntil: -2, severity: 'high' },
      { kind: 'insurance', daysUntil: 3 },
    ]);
    expect(pin?.kind).toBe('lease');
    expect(pin?.late).toBe(true);
    expect(pin?.severity).toBe('high');
  });

  test('keeps severity, enabling tool and affected ids', () => {
    const pin = nearestDeadline([
      {
        kind: 'forced_sale',
        daysUntil: 5,
        severity: 'critical',
        enablingTool: 'get_finance_status',
        amountCents: 250_000,
        affectedIds: ['loan:L-1', 'nav:insolvent:3'],
      },
    ]);
    expect(pin).toEqual({
      kind: 'forced_sale',
      daysUntil: 5,
      severity: 'critical',
      enablingTool: 'get_finance_status',
      amountCents: 250_000,
      affectedIds: ['loan:L-1', 'nav:insolvent:3'],
      late: false,
    });
  });

  test('an undated deadline sorts last instead of pretending to be due today', () => {
    const pin = nearestDeadline([
      { kind: 'inspection' },
      { kind: 'harvest_window', daysUntil: 40 },
    ]);
    expect(pin?.kind).toBe('harvest_window');
  });

  test('ignores malformed entries and counts the urgent floor', () => {
    expect(nearestDeadline([null, 'nope', 3, {}])).toBeUndefined();
    expect(
      urgentDeadlineCount([
        { kind: 'a', daysUntil: -1 },
        { kind: 'b', daysUntil: 7 },
        { kind: 'c', daysUntil: 8 },
        { kind: 'd' },
      ]),
    ).toBe(2);
  });
});
