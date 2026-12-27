/** Round 87: journal lines use the shared capability label, not the raw tool name. */
import { describe, expect, test } from 'bun:test';
import { toolCapabilityLabel } from '../src/game/entity-label.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r87-agent3-tool-capability-label]]
describe('tool capability label', () => {
  test('maps a raw tool name to a player-facing capability', () => {
    const label = toolCapabilityLabel('sell_product');
    expect(label).not.toBe('sell_product');
    expect(label.length).toBeGreaterThan(0);
  });
});
