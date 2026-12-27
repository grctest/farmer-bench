import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  resolvedBounds,
  withResolvedBounds,
} from '../src/game/action-bounds.ts';
import type { GameInput } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-bounds]]
const rateInput: GameInput = {
  key: 'rate_l_ac',
  label: 'Rate',
  kind: 'number',
  min: 0,
  step: 0.01,
  unit: 'L/ac',
};

function contextWithLabels(
  labels: readonly { productId: string; maxRateLPerAcre: number }[],
): TurnContext {
  return { desks: { pest: { labels } } } as unknown as TurnContext;
}

describe('record-resolved input bounds', () => {
  test('uses the selected product label maximum for the spray rate', () => {
    const bounds = resolvedBounds(
      rateInput,
      contextWithLabels([{ productId: 'glyphosate', maxRateLPerAcre: 2.5 }]),
      { product_id: 'glyphosate' },
    );
    expect(bounds?.max).toBe(2.5);
    expect(bounds?.hint).toContain('2.5 L/ac');
  });

  test('returns nothing until a product with a label is selected', () => {
    const context = contextWithLabels([
      { productId: 'glyphosate', maxRateLPerAcre: 2.5 },
    ]);
    expect(resolvedBounds(rateInput, context, {})).toBeUndefined();
    expect(resolvedBounds(rateInput, context, { product_id: 'unknown' })).toBeUndefined();
  });

  test('a resolved bound merges over the static input', () => {
    const merged = withResolvedBounds(
      rateInput,
      contextWithLabels([{ productId: 'glyphosate', maxRateLPerAcre: 2.5 }]),
      { productId: 'glyphosate' },
    );
    expect(merged.max).toBe(2.5);
    expect(merged.key).toBe('rate_l_ac');
    expect(merged.min).toBe(0);
  });
});

describe('herd head bound', () => {
  test('caps a head input at the selected herd head count', () => {
    const context = {
      herds: [{ herdId: 'H-1', head: 42 }],
    } as unknown as TurnContext;
    const input: GameInput = {
      key: 'head',
      label: 'Head',
      kind: 'number',
      min: 1,
    };
    const bounds = resolvedBounds(input, context, {}, 'H-1');
    expect(bounds?.max).toBe(42);
    expect(bounds?.hint).toContain('42 head');
    expect(resolvedBounds(input, context, {})).toBeUndefined();
  });
});

describe('machine tank bound', () => {
  test('caps refuel litres at the free tank capacity', () => {
    const context = {
      machines: [{ machineId: 'M-1', fuelCapacityL: 200, fuelTankL: 50 }],
    } as unknown as TurnContext;
    const input: GameInput = {
      key: 'litres',
      label: 'Litres',
      kind: 'number',
      min: 1,
    };
    const bounds = resolvedBounds(input, context, { machine_id: 'M-1' });
    expect(bounds?.max).toBe(150);
    expect(bounds?.hint).toContain('150 L');
    expect(resolvedBounds(input, context, {})).toBeUndefined();
  });
});

describe('seed lot bound', () => {
  test('caps seed units at the selected seed lot quantity', () => {
    const context = {
      desks: {
        seed: {
          lots: [
            { lotId: 'SL-1', productId: 'corn-seed', quantity: 800, unit: 'seeds' },
          ],
        },
      },
    } as unknown as TurnContext;
    const input: GameInput = {
      key: 'seed_units',
      label: 'Seed units',
      kind: 'number',
      min: 1,
    };
    const bounds = resolvedBounds(input, context, { seedLotId: 'SL-1' });
    expect(bounds?.max).toBe(800);
    expect(bounds?.hint).toContain('800 seeds');
    expect(resolvedBounds(input, context, {})).toBeUndefined();
  });
});
