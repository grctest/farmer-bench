import { describe, expect, test } from 'bun:test';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { liveMetricsFor } from '../src/game/record-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#record-context]]
const context = {
  fields: [
    { fieldId: 'F-001', cropId: 'corn', stage: 'growing', moisturePct: 22 },
  ],
  herds: [{ herdId: 'H-001', speciesId: 'layer', head: 60 }],
  machines: [{ machineId: 'M-001', condition: 60, outOfService: true }],
  workers: [{ workerId: 'W-001', skill: 4, role: 'operator' }],
  housings: [],
  inventory: [],
  crops: [],
  products: [],
} as unknown as TurnContext;

function record(kind: string, id: string): EntityRecordView {
  return { kind, id };
}

describe('record live metrics', () => {
  test('projects field observation values', () => {
    const metrics = liveMetricsFor(record('field', 'F-001'), context);
    expect(metrics).toContainEqual({ label: 'cropId', value: 'corn' });
    expect(metrics).toContainEqual({ label: 'moisturePct', value: 22 });
  });

  test('projects herd, machine and worker values', () => {
    expect(liveMetricsFor(record('herd', 'H-001'), context)).toContainEqual({
      label: 'head',
      value: 60,
    });
    expect(liveMetricsFor(record('machine', 'M-001'), context)).toContainEqual({
      label: 'outOfService',
      value: true,
    });
    expect(liveMetricsFor(record('worker', 'W-001'), context)).toContainEqual({
      label: 'skill',
      value: 4,
    });
  });

  test('returns nothing for unknown ids', () => {
    expect(liveMetricsFor(record('field', 'F-999'), context)).toEqual([]);
  });

  test('returns nothing without a context', () => {
    expect(liveMetricsFor(record('field', 'F-001'), undefined)).toEqual([]);
  });
});
