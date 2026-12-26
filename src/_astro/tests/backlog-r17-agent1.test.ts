/** Round-17 apiary forage gate breakdown. */
import { describe, expect, test } from 'bun:test';
import { forageDecidingGate, forageGateRows } from '../src/game/apiary-plan';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r17-agent1]]
describe('round-17 apiary forage gate breakdown', () => {
  test('rows expose every published gate and mark the limiting term', () => {
    const gates = {
      temperature: 0.65,
      wind: 0.4,
      rain: 1,
      frost: 1,
      bloom: 1,
      smoke: 0.25,
      drought: 1,
      grounded: false,
    };
    const rows = forageGateRows(gates);
    expect(rows).toHaveLength(7);
    expect(rows.find((row) => row.gate === 'smoke')?.limiting).toBe(true);
    expect(forageDecidingGate(gates)).toBe('Smoke (×25%)');
  });

  test('driving rain grounds foragers and explains the zero index', () => {
    const gates = {
      temperature: 1,
      wind: 1,
      rain: 0,
      frost: 1,
      bloom: 1,
      smoke: 1,
      drought: 1,
      grounded: true,
    };
    expect(forageGateRows(gates).some((row) => row.limiting)).toBe(false);
    expect(forageDecidingGate(gates)).toBe('driving rain grounds foragers');
  });
});
