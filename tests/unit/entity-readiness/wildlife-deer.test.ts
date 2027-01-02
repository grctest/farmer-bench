/** Deer vertebrate-pressure regressions (DEER-01..07). */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { pestCropValueCentsPerAcre } from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  applyGridTickToState,
  resetGridTickStore,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  WILDLIFE_CONTROLS,
  wildlifeObservedDamageBreakdown,
  wildlifeProtectedSeasonShare,
  wildlifeTreatmentDecision,
} from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'deer-audit-365';
const CORN_VALUE =
  pestCropValueCentsPerAcre(
    catalog.crops.crops.find((crop) => crop.id === 'corn'),
  ) ?? 100_000;

function cornStand(plantingDay = 1) {
  return createCropStand({
    cropId: 'corn',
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
      field.id === 'F-001' ? { ...field, cropStand: cornStand() } : field,
    ),
  };
  return createSession({ ...run, state });
}

beforeEach(() => {
  resetGridTickStore();
});

describe('wildlife deer vertebrate regressions', () => {
  test('DEER-01: payback prices the season loss the live damage path integrates', () => {
    const observations = { deer: 0.5, goose: 0, crow: 0, vole: 0, rabbit: 0 };
    const decision = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      0.5,
      CORN_VALUE,
      observations,
      undefined,
      'corn',
    );
    // The live per-day quality channel removes well under 1% of corn yield, so
    // a 900 c/acre repellent never repays at any attainable pressure.
    expect(decision.preventableLossCentsPerAcre).toBeLessThan(900);
    expect(decision.netBenefitCentsPerAcre).toBeLessThan(0);
    expect(decision.treat).toBe(false);
    // The threshold is the same season-loss authority: an attainable cheap
    // control solves for exactly its cost.
    const cheap = { ...WILDLIFE_CONTROLS.repellent, costCentsPerAcre: 40 };
    const recovered =
      wildlifeProtectedSeasonShare({
        speciesId: 'deer',
        pressure: 1,
        efficacy: cheap.efficacy,
        cropId: 'corn',
      }) * CORN_VALUE;
    expect(recovered).toBeLessThan(18_000); // never the naive 0.18 cap
    // A zero/fallow field is never treated.
    const zero = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.deer_fence,
      0,
      CORN_VALUE,
      { deer: 0, goose: 0, crow: 0, vole: 0, rabbit: 0 },
      undefined,
      'corn',
    );
    expect(zero.treat).toBe(false);
    expect(zero.preventableLossCentsPerAcre).toBe(0);
  });

  test('DEER-02: stale sighting never leaks hidden pressure or the exact factor', async () => {
    const session = await plantedSession(SEED, 150);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const fresh = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect((fresh.data as Record<string, unknown>)['staleObservation']).toBe(
      false,
    );
    expect(
      (fresh.data as Record<string, unknown>)['fieldDamageFactor'],
    ).not.toBeNull();
    // Staleness (31 days) hides the factor, pressure and recommendations.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 181,
          ticks: 180 * 4,
        },
      },
    };
    const stale = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const staleData = stale.data as Record<string, unknown>;
    expect(staleData['staleObservation']).toBe(true);
    expect(staleData['observedPressure']).toBeNull();
    expect(staleData['fieldDamageFactor']).toBeNull();
    expect(staleData['recommendations']).toBeUndefined();
    // Second seed with the same stale state returns the same visible leak-free
    // status (no hidden pressure exposed).
    const field = session.run.state.fields[0] as FieldState;
    const observed = wildlifeObservedDamageBreakdown(
      field,
      session.run.state.clock,
    );
    expect(observed.factor).toBe(1);
    // A payback-gated install without a fresh sighting is refused.
    const refused = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
    });
    expect(refused.code).toBe('SCOUT_REQUIRED');
    expect(refused.data).toMatchObject({ enablingTool: 'scout_wildlife' });
  });

  test('DEER-03: grid pest-quality channel includes the wildlife factor', () => {
    const starting = buildStartingState(catalog);
    const day = 200;
    const clock = {
      ...starting.clock,
      day,
      phase: 'night' as const,
      ticks: (day - 1) * 4 + 3,
    };
    const planted = {
      ...starting,
      clock,
      fields: starting.fields.map((field) =>
        field.id === 'F-001' ? { ...field, cropStand: cornStand() } : field,
      ),
    };
    const control = applyGridTickToState(planted, SEED, clock);
    const controlQ = control.gridQuality?.fields['F-001']?.qDay ?? 1;
    const withSeam = {
      ...planted,
      fields: planted.fields.map((field) =>
        field.id === 'F-001'
          ? ({
              ...field,
              wildlife: {
                controls: [],
                observations: [
                  {
                    id: 'WS-DEER',
                    yearIndex: 0,
                    day,
                    values: {
                      deer: 1,
                      goose: 0,
                      crow: 0,
                      vole: 0,
                      rabbit: 0,
                    },
                  },
                ],
              },
            } as FieldState)
          : field,
      ),
    };
    resetGridTickStore();
    const hit = applyGridTickToState(withSeam, SEED, clock);
    const hitQ = hit.gridQuality?.fields['F-001']?.qDay ?? 1;
    expect(controlQ).toBeGreaterThan(0.99);
    expect(hitQ).toBeLessThan(controlQ);
  }, 20_000);

  test('DEER-04: enforcePayback=false acts advisory and advisoryOnly takes precedence', async () => {
    const session = await plantedSession(SEED, 200);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const forced = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
      enforcePayback: false,
    });
    expect(forced.code).toBe('OK');
    expect(forced.data).toMatchObject({
      enforcePayback: false,
      advisoryOnly: false,
    });
    const other = await plantedSession(SEED, 200);
    await invokeTool(other, 'scout_wildlife', { fieldId: 'F-001' });
    const precedence = await invokeTool(other, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'repellent',
      advisoryOnly: true,
      enforcePayback: true,
    });
    expect(precedence.code).toBe('OK');
    expect(precedence.data).toMatchObject({
      advisoryOnly: true,
      enforcePayback: false,
    });
  });

  test('DEER-05: install returns the product controlId and a separate recordId', async () => {
    const session = await plantedSession(SEED, 200);
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
      advisoryOnly: true,
    });
    expect(installed.code).toBe('OK');
    expect(installed.data).toMatchObject({ controlId: 'deer_fence' });
    const recordId = (installed.data as Record<string, unknown>)['recordId'];
    expect(typeof recordId).toBe('string');
    expect(recordId).toMatch(/^WC-/);
    expect(recordId).not.toBe('deer_fence');
  });

  test('DEER-06: empty calls fail validation and a zero draw does not point at plant_field', async () => {
    const session = await plantedSession(SEED, 200);
    for (const [tool, args] of [
      ['scout_wildlife', {}],
      ['get_wildlife_status', {}],
      ['install_wildlife_control', {}],
      ['install_wildlife_control', { fieldId: 'F-001' }],
    ] as const) {
      const result = await invokeTool(session, tool, args);
      expect(result.code).toBe('VALIDATION_ERROR');
      const issues =
        (result.data as { issues?: readonly unknown[] }).issues ?? [];
      expect(issues.length).toBeGreaterThan(0);
    }
    const outOfSeason = await plantedSession(SEED, 365);
    const zero = await invokeTool(outOfSeason, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(zero.code).toBe('NO_WILDLIFE_OBSERVATION');
    expect(zero.data).toMatchObject({ costCents: 0 });
    expect((zero.data as Record<string, unknown>)['enablingTool']).not.toBe(
      'plant_field',
    );
  });

  test('DEER-07: partial observations only count the species present', () => {
    const partial = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      0.1,
      CORN_VALUE,
      { deer: 0.1 },
      undefined,
      'corn',
    );
    const complete = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      0.1,
      CORN_VALUE,
      { deer: 0.1, goose: 0, crow: 0, vole: 0, rabbit: 0 },
      undefined,
      'corn',
    );
    expect(partial.preventableLossCentsPerAcre).toBe(
      complete.preventableLossCentsPerAcre,
    );
    // The legacy bare-number overload preserves its single-number math.
    const legacy = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      0.1,
      CORN_VALUE,
      undefined,
      undefined,
      'corn',
    );
    expect(legacy.preventableLossCentsPerAcre).toBeGreaterThan(0);
  });
});
