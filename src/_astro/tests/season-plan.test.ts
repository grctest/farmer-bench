import { describe, expect, test } from 'bun:test';
import {
  fieldChoices,
  herdChoices,
  housingChoices,
  housingHeadroom,
} from '../src/game/entity-choices.ts';
import { animalPlan, cropPlan } from '../src/game/season-plan.ts';
import type { GameActionView } from '../src/game/types.ts';

function action(overrides: Partial<GameActionView>): GameActionView {
  return {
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
    ...overrides,
  } as GameActionView;
}

describe('entity choices', () => {
  test('reads nested field crop and stage', () => {
    const fields = fieldChoices({
      fields: [
        {
          id: 'F-1',
          acres: 40,
          crop: { id: 'corn', stage: 'growing' },
          soilTemperatureC: 12,
          trafficable: false,
        },
      ],
    } as never);
    expect(fields[0]?.crop).toBe('corn');
    expect(fields[0]?.stage).toBe('growing');
    expect(fields[0]?.soilTemperatureC).toBe(12);
    expect(fields[0]?.trafficable).toBe(false);
  });

  test('reads herd flags and housing headroom', () => {
    const herds = herdChoices({
      herds: [
        {
          herdId: 'H-1',
          speciesId: 'layer',
          head: 48,
          housingId: 'B-1',
          quarantined: true,
          withdrawalDays: 5,
        },
      ],
    } as never);
    expect(herds[0]?.flags).toContain('quarantined');
    expect(herds[0]?.withdrawalDays).toBe(5);
    const housings = housingChoices({
      housings: [{ housingId: 'B-1', capacityHead: 50 }],
    } as never);
    expect(housingHeadroom(herds[0], housings)).toEqual({
      used: 48,
      capacity: 50,
      free: 2,
    });
  });
});

describe('season plan', () => {
  test('warns when planting an occupied field', () => {
    const plan = cropPlan(
      { id: 'F-1', acres: 40, crop: 'corn', stage: 'growing' },
      action({}),
    );
    expect(plan.warnings[0]).toContain('already carries corn');
  });

  test('warns on the cold planting gate and blocked ground', () => {
    const plan = cropPlan(
      {
        id: 'F-1',
        acres: 40,
        soilTemperatureC: 8,
        trafficable: false,
      },
      action({}),
    );
    expect(plan.warnings.join(' ')).toContain('below the 10 °C');
    expect(plan.warnings.join(' ')).toContain('not trafficable');
  });

  test('warns when harvesting nothing and suggests the next step', () => {
    const plan = cropPlan(
      { id: 'F-1', acres: 10 },
      action({ id: 'harvest', toolName: 'harvest_field', label: 'Harvest' }),
    );
    expect(plan.warnings).toContain('Nothing is growing to harvest.');
    expect(plan.nextStep).toContain('Till');
  });

  test('flags maturity as harvest-ready', () => {
    const plan = cropPlan(
      { id: 'F-1', acres: 10, crop: 'corn', stage: 'mature' },
      action({}),
    );
    expect(plan.nextStep).toContain('Harvest');
  });

  test('animal plan shows housing and treatment warnings', () => {
    const herd = {
      id: 'H-1',
      species: 'layer',
      head: 50,
      healthPct: 55,
      housingId: 'B-1',
      withdrawalDays: 3,
      flags: ['quarantined'],
    };
    const plan = animalPlan(
      herd,
      action({
        id: 'treat',
        verb: 'animals',
        label: 'Treat a herd',
        toolName: 'manage_livestock',
      }),
      [{ id: 'B-1', capacityHead: 50 }],
    );
    expect(
      plan.lines.find((line) => line.label === 'Housing')?.value,
    ).toContain('50/50 head');
    expect(plan.warnings.join(' ')).toContain('withdrawal window');
    expect(plan.warnings.join(' ')).toContain('Health is low');
    expect(plan.nextStep).toContain('withdrawal');
  });

  test('animal plan is empty without a herd', () => {
    const plan = animalPlan(undefined, undefined, []);
    expect(plan.lines).toEqual([]);
    expect(plan.nextStep).toBeUndefined();
  });
});
