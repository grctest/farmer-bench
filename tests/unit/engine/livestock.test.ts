import { describe, expect, test } from 'bun:test';
import { rollEvents } from '../../../src/farmbench/engine/events.ts';
import {
  productionEstimate,
  updateLivestock,
} from '../../../src/farmbench/engine/livestock.ts';

describe('livestock', () => {
  test('feed consumption reduces reserves and production estimates', () => {
    const group = {
      id: 'H-1',
      speciesId: 'layer',
      head: 60,
      feedReserveKg: 2000,
      waterReserveL: 500,
      healthPct: 90,
    };
    const next = updateLivestock(group, {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    });
    expect(next.feedReserveKg).toBeLessThan(group.feedReserveKg);
    expect(next.head).toBeLessThanOrEqual(group.head);
    expect(productionEstimate(next)).toBeGreaterThan(0);
  });

  test('starvation raises mortality and lowers health', () => {
    const group = {
      id: 'H-2',
      speciesId: 'layer',
      head: 60,
      feedReserveKg: 0,
      waterReserveL: 0,
      healthPct: 90,
    };
    const next = updateLivestock(group, {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    });
    expect(next.healthPct).toBeLessThan(group.healthPct);
    expect(next.head).toBeLessThan(group.head);
  });
});

describe('events', () => {
  test('is deterministic', () => {
    const a = rollEvents('seed', 100, 'morning', 0.1);
    const b = rollEvents('seed', 100, 'morning', 0.1);
    expect(a).toEqual(b);
  });

  test('returns subset of catalog', () => {
    const events = rollEvents('seed', 100, 'morning', 1.0);
    expect(events.length).toBeLessThanOrEqual(4);
    for (const e of events) {
      expect(['low', 'medium', 'high']).toContain(e.severity);
    }
  });
});
