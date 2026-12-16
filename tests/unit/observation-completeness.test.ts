/** Observation completeness for settled field/crop state before a decision. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  observationPoultryNextActions,
} from '../../src/farmbench/engine/observe.ts';
import { poultryNextActions } from '../../src/farmbench/engine/poultry.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#observation-completeness]]
const base = await createRun({ seed: 'observation-completeness-field' });

function fieldState(fieldPatch: Record<string, unknown>): FarmState {
  return {
    ...base.state,
    fields: [
      {
        ...base.state.fields[0],
        ...fieldPatch,
      } as FarmState['fields'][number],
    ],
    livestock: [],
    apiary: [],
  } as unknown as FarmState;
}

describe('field observation completeness', () => {
  test('publishes texture-derived water properties from the live soil profile', () => {
    const observation = buildObservation(fieldState({}), { navCents: 0 });
    const row = observation.fields[0]!;
    const soil = base.state.fields[0]!.soil;
    expect(row.soilTexture).toBe(soil.texture);
    expect(row.fieldCapacityMm).toBe(soil.fieldCapacityMm);
    expect(row.wiltingPointMm).toBe(soil.wiltingPointMm);
    expect(row.hydraulicConductivityMmPerHour).toBeGreaterThan(0);
    expect(row.infiltrationCapacityMmPerHour).toBeGreaterThan(
      row.hydraulicConductivityMmPerHour ?? 0,
    );
  });

  test('publishes daily nitrogen process flux from settled soil pools', () => {
    const observation = buildObservation(fieldState({}), { navCents: 0 });
    const flux = observation.fields[0]!.nitrogenProcessFlux;
    expect(flux).toBeDefined();
    expect(Number.isFinite(flux?.mineralizationKgHa)).toBe(true);
    expect(Number.isFinite(flux?.denitrificationKgHa)).toBe(true);
    expect(flux?.mineralizationKgHa).toBeGreaterThanOrEqual(0);
    expect(flux?.denitrificationKgHa).toBeGreaterThanOrEqual(0);
  });

  test('publishes target population alongside emerged plants and replant advice', () => {
    const cropStand = {
      ...base.state.fields[0]!.cropStand,
      cropId: 'corn',
      stage: 'emergence',
      emergedPlantsPerAcre: 15000,
      targetPlantsPerAcre: 32000,
      crustLossPct: 20,
      replantRecommended: true,
      soilNutrientUptakeKgHa: {
        nitrogenKgHa: 40,
        phosphorusKgHa: 10,
        potassiumKgHa: 20,
      },
    };
    const observation = buildObservation(fieldState({ cropStand }), {
      navCents: 0,
    });
    const row = observation.fields[0]!;
    expect(row.targetPlantsPerAcre).toBe(32000);
    expect(row.emergedPlantsPerAcre).toBe(15000);
    expect(row.replantRecommended).toBe(true);
    expect(row.nutrientUptakeKgHa).toEqual({
      nitrogenKgHa: 40,
      phosphorusKgHa: 10,
      potassiumKgHa: 20,
    });
  });

  test('emits a proactive population-gap alert before the replant decision', () => {
    const cropStand = {
      ...base.state.fields[0]!.cropStand,
      cropId: 'corn',
      stage: 'emergence',
      emergedPlantsPerAcre: 15000,
      targetPlantsPerAcre: 32000,
      replantRecommended: false,
    };
    const observation = buildObservation(fieldState({ cropStand }), {
      navCents: 0,
    });
    const alert = observation.alerts.find(
      (item) => item.id === `crop:population_gap:${base.state.fields[0]!.id}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_replant_advice');
    expect(alert?.message).toContain('before the replant window');
  });

  test('publishes greenhouse humidity and field-local spray-stop status', () => {
    const observation = buildObservation(
      fieldState({
        greenhouseClimate: {
          mode: 'vent',
          setpointC: 22,
          humidityPct: 88,
          degreeHours: 0,
          stickyCount: 0,
          lastScoutDay: 1,
          beneficialReleases: 0,
        },
      }),
      { navCents: 0 },
    );
    const row = observation.fields[0]!;
    expect(row.greenhouse?.humidityPct).toBe(88);
    expect(row.greenhouse?.mode).toBe('vent');
    expect(row.sprayStop?.workWindowStatus).toBeDefined();
    expect(row.sprayStop?.enablingTool).toBeDefined();
  });

  test('keeps new optional field keys absent when state is absent', () => {
    const plain = buildObservation(base.state, { navCents: 0 });
    expect(plain.fields[0]!.greenhouse).toBeUndefined();
    expect(plain.fields[0]!.targetPlantsPerAcre).toBeUndefined();
    expect(plain.fields[0]!.nutrientUptakeKgHa).toBeUndefined();
  });

  test('publishes named environmental derived fields from persisted state', () => {
    const observation = buildObservation(base.state, { navCents: 0 });
    const row = observation.fields[0];
    expect(row?.nectarWindow?.cutBlackoutUntilDay).toBeNull();
    expect(row?.drainageRetention?.fraction).toBe(0);
    expect(row?.driftGeometry?.enablingTool).toBeDefined();
  });

  test('keeps the transplant bonus distinct from emerged population', () => {
    const stand = {
      ...base.state.fields[0]?.cropStand,
      cropId: 'corn',
      stage: 'emergence',
      emergedPlantsPerAcre: 12_000,
      targetPlantsPerAcre: 32_000,
    };
    const state = {
      ...base.state,
      fields: base.state.fields.map((field, index) =>
        index === 0
          ? { ...field, cropStand: stand, transplantBonusPct: 0.025 }
          : field,
      ),
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).fields[0];
    expect(row?.populationBonusSplit?.population).toBe(12_000);
    expect(row?.populationBonusSplit?.establishmentBonusPct).toBe(0.025);
    expect(row?.populationBonusSplit?.enablingTool).toBe('raise_transplants');
  });
});

describe('poultry next-action observation', () => {
  test('publishes the same next actions through the accessor and observation', () => {
    const expected = poultryNextActions(base.state);
    expect(observationPoultryNextActions(base.state)).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
    const observation = buildObservation(base.state, { navCents: 0 });
    expect(observation.poultryNextActions).toEqual(expected);
    const first = expected[0];
    expect(first).toBeDefined();
    if (first !== undefined) {
      expect(observation.alerts.map((item) => item.id)).toContain(first.id);
    }
  });

  test('keeps the derived field and alerts absent without poultry herds', () => {
    const observation = buildObservation(fieldState({}), { navCents: 0 });
    expect(observation.poultryNextActions).toBeUndefined();
    expect(
      observation.alerts.some((alert) => alert.id.startsWith('poultry:next:')),
    ).toBe(false);
  });
});
