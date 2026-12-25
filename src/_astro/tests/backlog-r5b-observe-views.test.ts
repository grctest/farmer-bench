import { describe, expect, test } from 'bun:test';
import { fieldChoices } from '../src/game/entity-choices.ts';
import { cropPlan } from '../src/game/season-plan.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r5b-observe-views]]
const plant = {
  id: 'plant',
  verb: 'crops',
  label: 'Plant a crop',
  description: 'Put a crop in the ground.',
  toolName: 'plant_field',
  available: true,
  propertyKeys: [],
  suggestedValues: {},
  targets: [],
  inputs: [],
} as GameActionView;

describe('round-5b observe-view web consumers', () => {
  test('field choice carries the RMA final planting day', () => {
    const fields = fieldChoices({
      fields: [{ id: 'F-1', acres: 40, finalPlantingDay: 151 }],
    } as never);
    expect(fields[0]?.finalPlantingDay).toBe(151);
  });

  test('crop plan prints the published insurance deadline', () => {
    const plan = cropPlan(
      { id: 'F-1', acres: 40, finalPlantingDay: 151 },
      plant,
      { crop: { planting_windows: [] } },
    );
    const byLabel = new Map(plan.lines.map((line) => [line.label, line.value]));
    expect(byLabel.get('Insurance deadline')).toBe('day 151 (May 31)');
  });

  test('crop plan stays honest when the deadline is not published', () => {
    const plan = cropPlan({ id: 'F-1', acres: 40 }, plant, {
      crop: { planting_windows: [] },
    });
    const byLabel = new Map(plan.lines.map((line) => [line.label, line.value]));
    expect(byLabel.get('Insurance deadline')).toBe('not published to this view');
  });
});
