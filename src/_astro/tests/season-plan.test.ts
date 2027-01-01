import { describe, expect, test } from 'bun:test';
import {
  fieldChoices,
  herdChoices,
  housingChoices,
  housingHeadroom,
} from '../src/game/entity-choices.ts';
import { animalPlan, cropPlan } from '../src/game/season-plan.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#season-plan]]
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
        minSoilTempC: 10,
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

  test('animal plan names the care-verb skill gate and reproduction timing', () => {
    const procedure = animalPlan(
      { id: 'H-2', species: 'dairy_cow', head: 10, flags: [] },
      action({
        id: 'dehorn',
        verb: 'animals',
        label: 'Dehorn or disbud',
        toolName: 'manage_livestock',
      }),
      [],
    );
    expect(procedure.warnings.join(' ')).toContain('SKILL_TOO_LOW');
    const protocol = animalPlan(
      { id: 'H-3', species: 'dairy_cow', head: 10, flags: [] },
      action({
        id: 'sync-protocol',
        verb: 'animals',
        label: 'Schedule a sync protocol',
        toolName: 'schedule_sync_protocol',
      }),
      [],
    );
    expect(protocol.warnings.join(' ')).toContain('next Night');
  });

  test('animal plan is empty without a herd', () => {
    const plan = animalPlan(undefined, undefined, []);
    expect(plan.lines).toEqual([]);
    expect(plan.nextStep).toBeUndefined();
  });
});

describe('planting confirm preview', () => {
  const corn = {
    plantingWindow: {
      start: { month: 4, day: 15 },
      end: { month: 6, day: 5 },
    },
    optimalPlantingWindow: {
      start: { month: 4, day: 25 },
      end: { month: 5, day: 20 },
    },
  };

  test('shows the window ribbon, soil gauge, insurance gap, rotation effect and plant-back', () => {
    const plan = cropPlan(
      { id: 'F-1', acres: 40, soilTemperatureC: 12, minSoilTempC: 10 },
      action({}),
      {
        crop: corn,
        history: {
          fieldId: 'F-1',
          seasons: ['soybean'],
          distinctCrops: 1,
          rotation: {
            cropId: 'corn',
            accepted: false,
            rejected: false,
            penaltyFactor: 0.85,
            reasons: ['corn after corn'],
          },
        },
        plantBack: {
          elapsedDays: 10,
          requiredDays: 21,
          open: false,
          text: 'Plant-back 10 of 21 day(s) - wait 11 more.',
        },
      },
    );
    const byLabel = new Map(plan.lines.map((line) => [line.label, line.value]));
    expect(byLabel.get('Planting window')).toBe('Apr 15 - Jun 5');
    expect(byLabel.get('Optimum window')).toBe('Apr 25 - May 20');
    expect(byLabel.get('Insurance deadline')).toBe(
      'not published to this view',
    );
    expect(byLabel.get('Soil temp gauge')).toContain('12 °C of 10 °C');
    expect(byLabel.get('Soil temp gauge')).toContain('gate open');
    expect(byLabel.get('Rotation effect')).toContain('×0.85');
    expect(byLabel.get('Rotation effect')).toContain('corn after corn');
    expect(byLabel.get('Plant-back')).toContain('wait 11 more');
  });

  test('warns below 10 °C for a spring crop but not a fall crop', () => {
    const cold = cropPlan(
      { id: 'F-1', acres: 10, soilTemperatureC: 8, minSoilTempC: 10 },
      action({}),
      { crop: corn },
    );
    expect(cold.warnings.join(' ')).toContain('below the 10 °C');
    const wheat = cropPlan(
      { id: 'F-1', acres: 10, soilTemperatureC: 8, minSoilTempC: 10 },
      action({}),
      {
        crop: {
          plantingWindow: {
            start: { month: 9, day: 1 },
            end: { month: 9, day: 20 },
          },
        },
      },
    );
    expect(wheat.warnings.join(' ')).not.toContain('below the 10 °C');
    expect(
      wheat.lines.find((line) => line.label === 'Soil temp gauge')?.value,
    ).toContain('fall-planted crop');
  });
});
