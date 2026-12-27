import { describe, expect, test } from 'bun:test';
import { fieldHintFor } from '../src/game/action-fields.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-fields-refuel]]
describe('refuel action field bounds', () => {
  test('quick values fit the smallest published fuel tank', () => {
    const field = fieldHintFor('refuel', 'litres');
    const quick = field?.quickValues ?? [];
    expect(quick.length).toBeGreaterThan(0);
    expect(Math.max(...quick)).toBeLessThanOrEqual(70);
    expect(field?.hint ?? '').toContain('70 L');
  });
});
