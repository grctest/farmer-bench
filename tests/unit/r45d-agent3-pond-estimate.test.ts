/** Round 45d: fish pond harvest weight estimate projection. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { fishPondStatus } from '../../src/farmbench/engine/animal-enterprises.ts';

// @lat: [[unit#Unit test suite#r45d-agent3-pond-estimate]]
const base = await createRun({ seed: 'r45d-pond-estimate' });

describe('pond harvest weight estimate', () => {
  test('derives estimated harvest pounds from live head and growth progress', () => {
    const pond = {
      id: 'POND-1',
      fieldId: base.state.fields[0]?.id ?? 'F-1',
      acres: 2,
      installedYearIndex: 0,
      installedDay: 1,
      fingerlings: 1000,
      stockedYearIndex: 0,
      stockedDay: 1,
      growthDays: 60,
      healthPct: 95,
    };
    const status = fishPondStatus(pond, base.state.clock);
    expect(status.estimatedHarvestLb).toBe(750);
    expect(status.harvestEstimateBasis).toContain('growth progress');
  });

  test('an unstocked pond estimates zero pounds without inventing a band', () => {
    const pond = {
      id: 'POND-2',
      fieldId: base.state.fields[0]?.id ?? 'F-1',
      acres: 1,
      installedYearIndex: 0,
      installedDay: 1,
    };
    const status = fishPondStatus(pond, base.state.clock);
    expect(status.estimatedHarvestLb).toBe(0);
  });
});
