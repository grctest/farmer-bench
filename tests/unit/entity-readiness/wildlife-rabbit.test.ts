/** Rabbit vertebrate-pressure regressions (RAB-01..09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  controlEfficacy,
  economicThresholdForSpecies,
  installWildlifeControl,
  MAX_WILDLIFE_CONTROLS_PER_FIELD,
  WILDLIFE_CONTROLS,
  WILDLIFE_PROFILES,
  wildlifeBandEndDay,
  wildlifeBandStartDay,
  wildlifeControlCatalogue,
  wildlifeDamageRemainingForSpecies,
  wildlifeExposureDaysForSpecies,
  wildlifeFlockPhase,
  wildlifeObservation,
  wildlifeObservedDamageBreakdown,
  wildlifePressure,
  wildlifeProtectedSeasonShare,
  wildlifeSeasonLossShare,
  wildlifeTreatmentDecision,
} from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'rabbit-audit-2026';

function soybeanStand(plantingDay = 1) {
  return createCropStand({
    cropId: 'soybean',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

async function plantedSession(seed: string, day: number) {
  const run = await createRun({ seed, catalog });
  const state = {
    ...run.state,
    clock: {
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
    fields: run.state.fields.map((field) =>
      field.id === 'F-001' ? { ...field, cropStand: soybeanStand() } : field,
    ),
  };
  return createSession({ ...run, state });
}

function withObservation(
  session: Awaited<ReturnType<typeof plantedSession>>,
  values: Record<string, number>,
) {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      fields: session.run.state.fields.map((field) =>
        field.id === 'F-001'
          ? {
              ...field,
              wildlife: {
                controls: field.wildlife?.controls ?? [],
                observations: [
                  {
                    id: 'WS-SEED',
                    yearIndex: session.run.state.clock.yearIndex,
                    day: session.run.state.clock.day,
                    values,
                  },
                ],
              },
            }
          : field,
      ),
    },
  };
}

describe('wildlife rabbit vertebrate regressions', () => {
  test('RAB-06: the published rabbit band is clipped to its vulnerable window', () => {
    const profile = WILDLIFE_PROFILES.rabbit;
    expect(profile.peakDay).toBe(60);
    expect(profile.spreadDays).toBe(110);
    expect(profile.vulnerableFromDay).toBe(0);
    expect(profile.vulnerableToDay).toBe(90);
    expect(wildlifeBandEndDay(profile)).toBe(90);
    expect(wildlifeBandStartDay(profile)).toBe(0);
    expect(wildlifeFlockPhase(profile, 91)).toBe('absent');
    expect(wildlifeFlockPhase(profile, 90)).toBe('leaving');
    expect(wildlifeFlockPhase(profile, 60)).toBe('peak');
    // Day 91 is out of the window for every seed.
    const state = buildStartingState(catalog);
    const base = state.fields[0] as FieldState;
    const field = {
      ...base,
      cropStand: { cropId: 'soybean', plantingYear: 0, plantingDay: 1 },
    } as FieldState;
    for (const seed of ['a', 'b', 'c']) {
      expect(
        wildlifePressure(seed, { ...state.clock, day: 91 }, field)['rabbit'],
      ).toBe(0);
    }
  });

  test('RAB-04: a durable rabbit-only fence is published and suppresses rabbit only', () => {
    const fence = WILDLIFE_CONTROLS.rabbit_fence;
    expect(fence).toBeDefined();
    expect(fence.targetIds).toEqual(['rabbit']);
    expect(fence.persistenceDays).toBeGreaterThanOrEqual(180);
    expect(
      wildlifeControlCatalogue().some(
        (row) =>
          row.id === 'rabbit_fence' &&
          row.targetIds.includes('rabbit') &&
          row.persistenceDays >= 180 &&
          row.enablingTool === 'install_wildlife_control',
      ),
    ).toBe(true);
    const state = buildStartingState(catalog);
    const base = state.fields[0] as FieldState;
    const field = {
      ...base,
      cropStand: { cropId: 'soybean', plantingYear: 0, plantingDay: 1 },
    } as FieldState;
    const clock = { ...state.clock, day: 60 };
    expect(wildlifeDamageRemainingForSpecies(field, 'rabbit', clock)).toBe(1);
    const fenced = {
      ...field,
      wildlife: {
        controls: [
          {
            id: 'WC-TEST',
            controlId: 'rabbit_fence',
            installedYearIndex: 0,
            installedDay: 60,
          },
        ],
        observations: [],
      },
    } as FieldState;
    expect(
      wildlifeDamageRemainingForSpecies(fenced, 'rabbit', clock),
    ).toBeLessThan(1);
    // Non-rabbit controls never suppress rabbit damage.
    for (const controlId of ['deer_fence', 'rodent_control'] as const) {
      const other = {
        ...field,
        wildlife: {
          controls: [
            {
              id: 'WC-OTHER',
              controlId,
              installedYearIndex: 0,
              installedDay: 60,
            },
          ],
          observations: [],
        },
      } as FieldState;
      expect(wildlifeDamageRemainingForSpecies(other, 'rabbit', clock)).toBe(1);
    }
  });

  test('RAB-03: the threshold and reported benefit use one season-integrated authority', () => {
    const value = 100_000;
    const threshold = economicThresholdForSpecies(
      'rabbit',
      WILDLIFE_CONTROLS.repellent,
      value,
      'soybean',
    );
    const fenceThreshold = economicThresholdForSpecies(
      'rabbit',
      WILDLIFE_CONTROLS.rabbit_fence,
      value,
      'soybean',
    );
    expect(fenceThreshold).toBeGreaterThan(threshold);
    expect(wildlifeSeasonLossShare('rabbit', 1, 'soybean')).toBeLessThan(0.18);
    // At the published break-even the protected share equals the cost share.
    const required = WILDLIFE_CONTROLS.repellent.costCentsPerAcre / value;
    if (threshold <= 1) {
      const share = wildlifeProtectedSeasonShare({
        speciesId: 'rabbit',
        pressure: threshold,
        efficacy: WILDLIFE_CONTROLS.repellent.efficacy,
        cropId: 'soybean',
      });
      expect(share).toBeCloseTo(required, 2);
    }
    const decision = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      1,
      value,
      { rabbit: 1, deer: 0, goose: 0, crow: 0, vole: 0 },
      10,
      'soybean',
    );
    expect(decision.economicThreshold).toBeGreaterThanOrEqual(threshold);
    expect(decision.netBenefitCentsPerAcre).toBe(
      decision.preventableLossCentsPerAcre -
        WILDLIFE_CONTROLS.repellent.costCentsPerAcre,
    );
    expect(decision.netBenefitCents).toBe(
      Math.round(decision.netBenefitCentsPerAcre * 10),
    );
    // A 30-day repellent is not credited with 90 days: the season-integrated
    // protected share matches wildlifePressure band days, not the window length.
    expect(wildlifeExposureDaysForSpecies('rabbit')).toBeLessThanOrEqual(91);
  });

  test('RAB-01: stale sightings never publish the hidden rabbit pressure', async () => {
    const session = await plantedSession(SEED, 60);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const fresh = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const freshData = fresh.data as Record<string, unknown>;
    const field = session.run.state.fields[0] as FieldState;
    const observed = wildlifeObservedDamageBreakdown(
      field,
      session.run.state.clock,
    );
    expect(freshData['fieldDamageFactor']).toBe(observed.factor);
    expect(freshData['fieldDamageFactor']).not.toBe(
      1 -
        Math.min(
          0.18,
          (wildlifePressure(SEED, session.run.state.clock, field)['rabbit'] ??
            0) * 0.035,
        ),
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 95,
          ticks: (95 - 1) * 4,
        },
      },
    };
    const stale = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const staleData = stale.data as Record<string, unknown>;
    expect(staleData['observedPressure']).toBeNull();
    expect(staleData['staleObservation']).toBe(true);
    expect(staleData['fieldDamageFactor']).toBeNull();
    expect(staleData['recommendations']).toBeUndefined();
    expect(staleData['enablingTool']).toBe('scout_wildlife');
  });

  test('RAB-02: payback enforcement never reads hidden pressure on a stale sighting', async () => {
    const session = await plantedSession(SEED, 60);
    const unscouted = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rabbit_fence',
    });
    expect(unscouted.code).toBe('SCOUT_REQUIRED');
    await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 95,
          ticks: (95 - 1) * 4,
        },
      },
    };
    const stale = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rabbit_fence',
    });
    expect(stale.code).toBe('SCOUT_REQUIRED');
    expect((stale.data as Record<string, unknown>)['enablingTool']).toBe(
      'scout_wildlife',
    );
  });

  test('RAB-05/07: install refusals are specific and recoverable', async () => {
    const session = await plantedSession(SEED, 60);
    withObservation(session, {
      rabbit: 0.9,
      deer: 0,
      goose: 0,
      crow: 0,
      vole: 0,
    });
    // A field large enough that the fence exceeds the opening cash balance.
    const brokeSession = createSession({
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((field) =>
          field.id === 'F-001' ? { ...field, acres: 4_000 } : field,
        ),
      },
    });
    const broke = await invokeTool(brokeSession, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rabbit_fence',
    });
    expect(broke.code).toBe('INSUFFICIENT_CASH');
    const brokeData = broke.data as Record<string, unknown>;
    expect(brokeData['enablingTool']).toBe('borrow_operating_line');
    expect(brokeData['requiredCents']).toBeGreaterThan(0);
    expect(brokeData['cashCents']).toBeGreaterThan(0);

    // enforcePayback: false is honoured and echoed (RAB-05).
    const noEnforce = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rabbit_fence',
      advisoryOnly: true,
      enforcePayback: false,
    });
    expect(noEnforce.code).toBe('OK');
    const noEnforceData = noEnforce.data as Record<string, unknown>;
    expect(noEnforceData['enforcePayback']).toBe(false);
    expect(noEnforceData['advisoryOnly']).toBe(true);
  });

  test('RAB-08: noise is bounded and an in-season zero draw still activates the seam', async () => {
    const run = await createRun({ seed: 'seed-0', catalog });
    const pumpkinStand = createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: 1000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { yearIndex: 0, day: 10, phase: 'morning', ticks: 36 },
        fields: run.state.fields.map((field) =>
          field.id === 'F-001' ? { ...field, cropStand: pumpkinStand } : field,
        ),
      },
    });
    const field = session.run.state.fields[0] as FieldState;
    const truth = wildlifePressure('seed-0', session.run.state.clock, field);
    expect(truth['rabbit']).toBeGreaterThan(0);
    expect(
      wildlifeObservation(field, session.run.state.clock, 'seed-0'),
    ).toMatchObject({
      rabbit: 0,
    });
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const data = scouted.data as Record<string, unknown>;
    expect(data['belowDetection']).toBe(true);
    expect(data['damageModelActivated']).toBe(true);
    expect(session.run.state.fields[0]?.wildlife).toBeDefined();
    expect(data['ignoredArgs']).toBeUndefined();
    expect(data['noiseMultiplier']).toBe(1);
    // A caller-supplied noise multiplier is honoured within 0.5-2.
    const noisy = await plantedSession(SEED, 60);
    const echoed = await invokeTool(noisy, 'scout_wildlife', {
      fieldId: 'F-001',
      noiseMultiplier: 1.5,
    });
    expect(echoed.code).toBe('OK');
    expect((echoed.data as Record<string, unknown>)['noiseMultiplier']).toBe(
      1.5,
    );
  });

  test('RAB-09: expired controls stay readable after a reinstall and the cap counts active', () => {
    const state = buildStartingState(catalog);
    const base = state.fields[0] as FieldState;
    const field = {
      ...base,
      cropStand: { cropId: 'soybean', plantingYear: 0, plantingDay: 1 },
      wildlife: {
        controls: Array.from(
          { length: MAX_WILDLIFE_CONTROLS_PER_FIELD },
          (_, index) => ({
            id: `WC-old-${index}`,
            controlId: index === 0 ? 'repellent' : 'deer_fence',
            installedYearIndex: 0,
            installedDay: 1,
          }),
        ),
        observations: [
          {
            id: 'WS-old',
            yearIndex: 1,
            day: 100,
            values: { rabbit: 0.9 },
          },
        ],
      },
    } as FieldState;
    const clock = {
      yearIndex: 1,
      day: 100,
      phase: 'morning' as const,
      ticks: 0,
    };
    const stateWithField = {
      ...state,
      clock,
      fields: state.fields.map((item) => (item.id === field.id ? field : item)),
    };
    const result = installWildlifeControl(
      stateWithField,
      field.id,
      'rabbit_fence',
      clock,
      { requireEconomicPayback: false },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('install failed');
    const updated = result.state.fields.find((item) => item.id === field.id);
    expect(updated?.wildlife?.controls.length).toBe(1);
    expect(updated?.wildlife?.controlHistory?.length).toBe(
      MAX_WILDLIFE_CONTROLS_PER_FIELD,
    );
    expect(
      (result.data as Record<string, unknown>)['controlHistoryRetained'],
    ).toBe(MAX_WILDLIFE_CONTROLS_PER_FIELD);
    // Status shows the retired records as expired, not silently dropped.
    expect(
      updated?.wildlife?.controlHistory?.every(
        (record) => controlEfficacy(record, clock) === 0,
      ),
    ).toBe(true);
  });

  test('RAB-09: observation controls list keeps retired records with expired: true', async () => {
    const session = await plantedSession(SEED, 60);
    withObservation(session, {
      rabbit: 0.9,
      deer: 0,
      goose: 0,
      crow: 0,
      vole: 0,
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((field) =>
          field.id === 'F-001'
            ? {
                ...field,
                wildlife: {
                  ...(field.wildlife ?? { observations: [] }),
                  controls: [
                    {
                      id: 'WC-expired',
                      controlId: 'repellent',
                      installedYearIndex: 0,
                      installedDay: 1,
                    },
                  ],
                },
              }
            : field,
        ),
      },
    };
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rabbit_fence',
      advisoryOnly: true,
    });
    expect(installed.code).toBe('OK');
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const statusData = status.data as {
      controls: readonly { controlId: string; expired: boolean }[];
    };
    expect(
      statusData.controls.some(
        (control) => control.controlId === 'repellent' && control.expired,
      ),
    ).toBe(true);
    const observation = buildObservation(session.run.state, {
      catalog,
      seed: SEED,
    });
    const row = observation.fields.find((item) => item.id === 'F-001');
    expect(
      row?.wildlifeObservation?.controls.some(
        (control) => control.controlId === 'repellent' && control.expired,
      ),
    ).toBe(true);
  });
});
