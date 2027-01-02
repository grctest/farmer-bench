/** Vole vertebrate-pressure regressions (VOLE-01..08). */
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
  installWildlifeControl,
  WILDLIFE_CONTROLS,
  wildlifeAlerts,
  wildlifeFieldFactor,
  wildlifeProtectedSeasonShare,
  wildlifeSeasonLossShare,
  wildlifeTreatmentDecision,
} from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'farmbench-vole-audit-2026';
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

function plantedState(day: number) {
  const starting = buildStartingState(catalog);
  const clock = {
    ...starting.clock,
    day,
    phase: 'night' as const,
    ticks: (day - 1) * 4 + 3,
  };
  return {
    ...starting,
    clock,
    fields: starting.fields.map((field) =>
      field.id === 'F-001' ? { ...field, cropStand: cornStand() } : field,
    ),
  };
}

beforeEach(() => {
  resetGridTickStore();
});

describe('wildlife vole vertebrate regressions', () => {
  test('VOLE-01: payback prices the season loss the live damage path settles', () => {
    const observations = { deer: 0, goose: 0, crow: 0, vole: 0.8, rabbit: 0 };
    const decision = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.rodent_control,
      0.8,
      CORN_VALUE,
      observations,
      40,
      'corn',
    );
    // The live per-day quality path removes well under 1% of corn yield, so a
    // 1,400 c/acre rodent control never repays at any attainable pressure.
    expect(decision.preventableLossCentsPerAcre).toBeGreaterThan(0);
    expect(decision.preventableLossCentsPerAcre).toBeLessThan(1400);
    expect(decision.netBenefitCentsPerAcre).toBeLessThan(0);
    expect(decision.treat).toBe(false);
    expect(decision.economicThreshold).toBeGreaterThan(1);
    // The naive 0.18 cap is never priced as a preventable loss.
    expect(wildlifeSeasonLossShare('vole', 1, 'corn')).toBeLessThan(0.01);
    expect(
      wildlifeProtectedSeasonShare({
        speciesId: 'vole',
        pressure: 1,
        efficacy: WILDLIFE_CONTROLS.rodent_control.efficacy,
        cropId: 'corn',
      }),
    ).toBeLessThan(0.01);

    // Integrate the actual daily quality factor over a 130-day corn season
    // with and without an active rodent control; the guard's per-acre figure
    // tracks the realised harvest-value difference.
    const state = buildStartingState(catalog);
    const base = state.fields.find((field) => field.id === 'F-001');
    if (base === undefined) throw new TypeError('missing field');
    const clockDay = (day: number) => ({
      ...state.clock,
      day,
      phase: 'night' as const,
      ticks: (day - 1) * 4 + 3,
    });
    const untoched = {
      ...base,
      cropStand: cornStand(),
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-VOLE',
            yearIndex: 0,
            day: 1,
            values: observations,
          },
        ],
      },
    } as FieldState;
    const controlled = {
      ...untoched,
      wildlife: {
        ...untoched.wildlife,
        controls: [
          {
            id: 'WC-VOLE',
            controlId: 'rodent_control',
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
      },
    } as FieldState;
    let meanUntreated = 0;
    let meanTreated = 0;
    const days = 130;
    for (let day = 1; day <= days; day += 1) {
      meanUntreated += wildlifeFieldFactor(untoched, clockDay(day), SEED);
      meanTreated += wildlifeFieldFactor(controlled, clockDay(day), SEED);
    }
    meanUntreated /= days;
    meanTreated /= days;
    const sensitivity = 0.15;
    const realisedLossShare =
      1 - meanUntreated ** sensitivity - (1 - meanTreated ** sensitivity);
    const realisedCentsPerAcre = Math.round(realisedLossShare * CORN_VALUE);
    expect(
      Math.abs(realisedCentsPerAcre - decision.preventableLossCentsPerAcre),
    ).toBeLessThanOrEqual(
      Math.max(25, decision.preventableLossCentsPerAcre * 0.5),
    );

    // A zero-pressure field is never treated and has no preventable loss.
    const zero = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.rodent_control,
      0,
      CORN_VALUE,
      { deer: 0, goose: 0, crow: 0, vole: 0, rabbit: 0 },
      undefined,
      'corn',
    );
    expect(zero.treat).toBe(false);
    expect(zero.preventableLossCentsPerAcre).toBe(0);
  });

  test('VOLE-02: status never leaks hidden pressure or the exact factor', async () => {
    const session = await plantedSession(SEED, 30);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const fresh = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const freshData = fresh.data as Record<string, unknown>;
    expect(freshData['staleObservation']).toBe(false);
    expect(freshData['fieldDamageFactor']).not.toBeNull();
    expect(freshData['lastObservation']).toEqual(
      (scouted.data as Record<string, unknown>)['values'],
    );
    // Staleness (31 days) hides the factor, pressure and recommendations.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 61,
          ticks: 60 * 4,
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
    // A payback-gated install without a fresh sighting is refused.
    const refused = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
    });
    expect(refused.code).toBe('SCOUT_REQUIRED');
    expect(refused.data).toMatchObject({ enablingTool: 'scout_wildlife' });

    // Two runs with identical visible state but different seeds return the
    // same status: nothing seed-derived leaks through.
    const visible = buildStartingState(catalog);
    const field = visible.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const seededField = {
      ...field,
      cropStand: cornStand(),
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-FIXED',
            yearIndex: 0,
            day: visible.clock.day,
            values: { deer: 0, goose: 0, crow: 0, vole: 0.5, rabbit: 0 },
          },
        ],
      },
    } as FieldState;
    const fixedState = {
      ...visible,
      fields: [seededField, ...visible.fields.slice(1)],
    };
    const run = await createRun({ seed: 'vole-a', catalog });
    const first = createSession({
      ...run,
      seed: 'vole-a',
      state: fixedState,
    });
    const second = createSession({
      ...run,
      seed: 'vole-b',
      state: fixedState,
    });
    const firstStatus = await invokeTool(first, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const secondStatus = await invokeTool(second, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect(secondStatus.data).toEqual(firstStatus.data);
  });

  test('VOLE-03: grid pest-quality channel includes the wildlife factor', () => {
    const state = plantedState(30);
    const clock = state.clock;
    const control = applyGridTickToState(state, SEED, clock);
    const controlQ = control.gridQuality?.fields['F-001']?.qDay ?? 1;
    const withSeam = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === 'F-001'
          ? ({
              ...field,
              wildlife: {
                controls: [],
                observations: [
                  {
                    id: 'WS-VOLE-GRID',
                    yearIndex: 0,
                    day: 30,
                    values: {
                      deer: 0,
                      goose: 0,
                      crow: 0,
                      vole: 1,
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

  test('VOLE-04: enforce_payback and advisory_only aliases are honoured', async () => {
    const unscouted = await plantedSession(SEED, 30);
    const advisory = await invokeTool(unscouted, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
      advisory_only: true,
    });
    expect(advisory.code).toBe('OK');
    expect(advisory.data).toMatchObject({
      advisoryOnly: true,
      enforcePayback: false,
    });

    const forced = await plantedSession(SEED, 30);
    const noEnforce = await invokeTool(forced, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
      enforcePayback: false,
    });
    expect(noEnforce.code).toBe('OK');
    expect(noEnforce.data).toMatchObject({
      advisoryOnly: false,
      enforcePayback: false,
    });

    const precedence = await plantedSession(SEED, 30);
    const both = await invokeTool(precedence, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
      advisoryOnly: true,
      enforcePayback: true,
    });
    expect(both.code).toBe('OK');
    expect(both.data).toMatchObject({
      advisoryOnly: true,
      enforcePayback: false,
    });

    const unsupported = await plantedSession(SEED, 30);
    const bad = await invokeTool(unsupported, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
      bogus: true,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');

    // Default enforcement stays on: a fresh scout below the season-loss
    // threshold refuses the purchase.
    const scouted = await plantedSession(SEED, 30);
    expect(
      (await invokeTool(scouted, 'scout_wildlife', { fieldId: 'F-001' })).code,
    ).toBe('OK');
    const below = await invokeTool(scouted, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
    });
    expect(below.code).toBe('BELOW_ECONOMIC_THRESHOLD');
  });

  test('VOLE-05: install returns product controlId and a distinct recordId', async () => {
    const session = await plantedSession(SEED, 30);
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
      advisory_only: true,
    });
    expect(installed.code).toBe('OK');
    expect(installed.data).toMatchObject({ controlId: 'rodent_control' });
    const recordId = (installed.data as Record<string, unknown>)['recordId'];
    expect(typeof recordId).toBe('string');
    expect(recordId).toMatch(/^WC-/);
    expect(recordId).not.toBe('rodent_control');
  });

  test('VOLE-06: out-of-season all-zero scout is a fee-free no-op on an existing seam', async () => {
    const session = await plantedSession(SEED, 30);
    const first = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(first.code).toBe('OK');
    const seam = session.run.state.fields[0]?.wildlife;
    expect(seam).toBeDefined();
    const cashBefore = session.run.state.finance.cashCents;
    // Day 360 is outside every host species' seasonal band for corn.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          yearIndex: 0,
          day: 360,
          phase: 'morning',
          ticks: (360 - 1) * 4,
        },
      },
    };
    const zero = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(zero.code).toBe('NO_WILDLIFE_OBSERVATION');
    expect(zero.data).toMatchObject({
      costCents: 0,
      reason: 'out-of-season-or-non-host',
    });
    expect((zero.data as Record<string, unknown>)['enablingTool']).not.toBe(
      'plant_field',
    );
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state.fields[0]?.wildlife?.observations).toHaveLength(1);
  });

  test('VOLE-07: required arguments validate and status/install carry hints', async () => {
    const session = await plantedSession(SEED, 30);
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
    await invokeTool(session, 'scout_wildlife', { fieldId: 'F-001' });
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect(status.data).toMatchObject({
      enablingTool: 'install_wildlife_control',
    });
    const poor = {
      ...session.run.state,
      finance: { ...session.run.state.finance, cashCents: 1 },
    };
    const insufficient = installWildlifeControl(
      poor,
      'F-001',
      'rodent_control',
      poor.clock,
      { requireEconomicPayback: false },
    );
    expect(insufficient).toMatchObject({
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        cashCents: 1,
      },
    });
    if (insufficient.ok) throw new Error('expected insufficient funds');
    expect(
      Number((insufficient.data as Record<string, unknown>)['requiredCents']),
    ).toBeGreaterThan(0);
  });

  test('VOLE-08: install alone never activates damage and alerts target the driving species', async () => {
    const session = await plantedSession(SEED, 30);
    const before = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect(before.data).toMatchObject({
      damageModelActive: false,
      fieldDamageFactor: null,
    });
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'rodent_control',
      advisory_only: true,
    });
    expect(installed.code).toBe('OK');
    const after = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect(after.data).toMatchObject({
      damageModelActive: false,
      fieldDamageFactor: null,
    });
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(wildlifeFieldFactor(field, session.run.state.clock, SEED)).toBe(1);

    // An untargeted control never suppresses the install hint for the top
    // species, and the alert carries the threshold and active-control count.
    const state = plantedState(30);
    const base = state.fields.find((candidate) => candidate.id === 'F-001');
    if (base === undefined) throw new TypeError('missing field');
    const withSeam = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === 'F-001'
          ? ({
              ...candidate,
              wildlife: {
                controls: [
                  {
                    id: 'WC-DEER',
                    controlId: 'deer_fence',
                    installedYearIndex: 0,
                    installedDay: 1,
                  },
                ],
                observations: [
                  {
                    id: 'WS-VOLE',
                    yearIndex: 0,
                    day: 30,
                    values: {
                      deer: 0,
                      goose: 0,
                      crow: 0,
                      vole: 0.9,
                      rabbit: 0,
                    },
                  },
                ],
              },
            } as FieldState)
          : candidate,
      ),
    };
    const untargeted = wildlifeAlerts(withSeam).find(
      (alert) => alert.id === 'wildlife:F-001',
    );
    expect(untargeted?.enablingTool).toBe('install_wildlife_control');
    expect(untargeted?.message).toContain('threshold');
    expect(untargeted?.message).toContain('active controls 1');

    const targeted = {
      ...withSeam,
      fields: withSeam.fields.map((candidate) =>
        candidate.id === 'F-001'
          ? ({
              ...candidate,
              wildlife: {
                controls: [
                  ...(candidate.wildlife?.controls ?? []),
                  {
                    id: 'WC-VOLE',
                    controlId: 'rodent_control',
                    installedYearIndex: 0,
                    installedDay: 1,
                  },
                ],
                observations: candidate.wildlife?.observations ?? [],
              },
            } as FieldState)
          : candidate,
      ),
    };
    const covered = wildlifeAlerts(targeted).find(
      (alert) => alert.id === 'wildlife:F-001',
    );
    expect(covered?.enablingTool).toBe('scout_wildlife');
  });
});
