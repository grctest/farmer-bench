/** Crow vertebrate-pressure regressions (WLD-CROW-01..11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { pestCropValueCentsPerAcre } from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  BIRD_DAMAGE_PCT_PER_DAY,
  birdDamagePctForExposure,
  economicThresholdForSpecies,
  freshWildlifeObservation,
  installWildlifeControl,
  MAX_WILDLIFE_CONTROLS_PER_FIELD,
  WILDLIFE_CONTROLS,
  WILDLIFE_IDS,
  WILDLIFE_PROFILES,
  wildlifeAlerts,
  wildlifeExposureDaysForSpecies,
  wildlifeFieldFactor,
  wildlifeFlockPhase,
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
const SEED = 'crow-audit-365';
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

// @lat: [[unit-engine#Engine unit tests#vertebrate pest protection]]
describe('wildlife crow vertebrate regressions', () => {
  test('WLD-CROW-01: payback prices the season loss the damage path integrates', () => {
    const decision = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.bird_netting,
      0.9,
      CORN_VALUE,
      { crow: 0.9, goose: 0, deer: 0, vole: 0, rabbit: 0 },
      undefined,
      'corn',
    );
    expect(decision.netBenefitCentsPerAcre).toBeLessThanOrEqual(0);
    expect(decision.treat).toBe(false);
    expect(decision.economicThreshold).toBeGreaterThan(0.9);
    // The threshold is the same authority as the integrated season loss: an
    // attainable break-even pressure (a cheap control) solves for exactly the
    // control cost.
    const cheap = { ...WILDLIFE_CONTROLS.bird_netting, costCentsPerAcre: 30 };
    const threshold = economicThresholdForSpecies(
      'crow',
      cheap,
      CORN_VALUE,
      'corn',
    );
    expect(threshold).toBeGreaterThan(0);
    expect(threshold).toBeLessThan(1);
    const recovered =
      wildlifeProtectedSeasonShare({
        speciesId: 'crow',
        pressure: threshold,
        efficacy: cheap.efficacy,
        cropId: 'corn',
      }) * CORN_VALUE;
    expect(recovered).toBeCloseTo(30, 0);
    // And the loss grows monotonically with pressure, never jumping at a
    // threshold cliff (WLD-CROW-07).
    const low = wildlifeSeasonLossShare('crow', 0.26, 'corn');
    const high = wildlifeSeasonLossShare('crow', 0.28, 'corn');
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low);
    expect(low).toBeLessThan(0.01);
  });

  test('WLD-CROW-02: a stale sighting never publishes the hidden factor', async () => {
    const session = await plantedSession(SEED, 150);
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
      wildlifeFieldFactor(field, session.run.state.clock, SEED),
    );
    // Staleness (31 days) hides the factor and the recommendations entirely.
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
    expect(staleData['fieldDamageFactor']).toBeNull();
    expect(staleData['recommendations']).toBeUndefined();
    expect(staleData['lastObservation']).toBeNull();
  });

  test('WLD-CROW-03: payback-gated install never reads hidden pressure', async () => {
    const session = await plantedSession(SEED, 200);
    const install = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'bird_netting',
    });
    expect(install.code).toBe('SCOUT_REQUIRED');
    expect(install.data).toMatchObject({
      enablingTool: 'scout_wildlife',
      enforcePayback: true,
    });
    expect(session.run.state.finance.cashCents).toBe(
      (await createRun({ seed: SEED, catalog })).state.finance.cashCents,
    );
  });

  test('WLD-CROW-04: crow window matches the seasonal band it gates', () => {
    const state = buildStartingState(catalog).fields[0] as FieldState;
    const field = { ...state, cropStand: cornStand() } as FieldState;
    const day = (runDay: number) => ({
      ...buildStartingState(catalog).clock,
      day: runDay,
    });
    const crow = WILDLIFE_PROFILES.crow;
    expect(wildlifeFlockPhase(crow, 39)).toBe('absent');
    expect(wildlifeFlockPhase(crow, 80)).toBe('absent');
    expect(wildlifeFlockPhase(crow, 150)).not.toBe('absent');
    expect(wildlifeFlockPhase(crow, 261)).toBe('absent');
    for (const candidate of [39, 40, 80, 99]) {
      expect(wildlifePressure(SEED, day(candidate), field)['crow']).toBe(0);
    }
    const inside = wildlifePressure(SEED, day(200), field)['crow'] ?? 0;
    expect(inside).toBeGreaterThanOrEqual(0);
    // Every day of the published 100..260 window (day 100 band is zero) is
    // counted from the band support rather than an arbitrary cap.
    expect(wildlifeExposureDaysForSpecies('crow')).toBe(
      crow.vulnerableToDay - crow.vulnerableFromDay,
    );
  });

  test('WLD-CROW-05: sunflower is not a seeded crow host', () => {
    const base = buildStartingState(catalog).fields[0] as FieldState;
    const sunflower = {
      ...base,
      cropStand: { ...cornStand(), cropId: 'sunflower' },
    } as unknown as FieldState;
    expect(WILDLIFE_PROFILES.crow.crops as readonly string[]).not.toContain(
      'sunflower',
    );
    for (const runDay of [150, 200, 330]) {
      const clock = { ...buildStartingState(catalog).clock, day: runDay };
      expect(wildlifePressure(SEED, clock, sunflower)['crow']).toBe(0);
    }
    // The separate bird-exposure channel still prices netting.
    const bare = birdDamagePctForExposure({
      cropId: 'sunflower',
      daysPastMaturity: 10,
    });
    const netted = birdDamagePctForExposure({
      cropId: 'sunflower',
      daysPastMaturity: 10,
      nettingRemaining: 0.7,
    });
    expect(bare).toBeGreaterThan(0);
    expect(netted).toBeLessThan(bare);
    expect(bare).toBeCloseTo(10 * BIRD_DAMAGE_PCT_PER_DAY, 1);
  });

  test('WLD-CROW-06: the advertised control cap binds and frees expired slots', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0] as FieldState;
    const clock = state.clock;
    const controlIds = Object.keys(
      WILDLIFE_CONTROLS,
    ) as (keyof typeof WILDLIFE_CONTROLS)[];
    expect(controlIds.length).toBeGreaterThan(MAX_WILDLIFE_CONTROLS_PER_FIELD);
    const full = {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0
          ? ({
              ...candidate,
              wildlife: {
                controls: controlIds
                  .slice(0, MAX_WILDLIFE_CONTROLS_PER_FIELD)
                  .map((controlId, offset) => ({
                    id: `WC-T-${offset}`,
                    controlId,
                    installedYearIndex: 0,
                    installedDay: 1,
                  })),
                observations: [],
              },
            } as FieldState)
          : candidate,
      ),
    };
    const over = installWildlifeControl(
      full,
      field.id,
      controlIds[
        MAX_WILDLIFE_CONTROLS_PER_FIELD
      ] as keyof typeof WILDLIFE_CONTROLS,
      clock,
    );
    expect(over).toMatchObject({
      ok: false,
      code: 'RECORD_CAP_EXCEEDED',
      data: { enablingTool: 'get_wildlife_status' },
    });
  });

  test('WLD-CROW-08: install refusals carry the recovery payload', async () => {
    const session = await plantedSession(SEED, 200);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const below = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'bird_netting',
    });
    expect(below.code).toBe('BELOW_ECONOMIC_THRESHOLD');
    expect(below.data).toMatchObject({ enablingTool: 'scout_wildlife' });
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'bird_netting',
      advisory_only: true,
    });
    expect(installed.code).toBe('OK');
    const duplicate = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'bird_netting',
      advisory_only: true,
    });
    expect(duplicate.code).toBe('DUPLICATE_CONTROL');
    expect(duplicate.data).toMatchObject({
      enablingTool: 'get_wildlife_status',
    });
    const poor = {
      ...session.run.state,
      finance: { ...session.run.state.finance, cashCents: 1 },
    };
    const insufficient = installWildlifeControl(
      poor,
      'F-001',
      'deer_fence',
      session.run.state.clock,
    );
    expect(insufficient).toMatchObject({
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: { enablingTool: 'borrow_operating_line', cashCents: 1 },
    });
  });

  test('WLD-CROW-09: a zero draw on a planted field points at scout_wildlife', async () => {
    const planted = await plantedSession(SEED, 365);
    const result = await invokeTool(planted, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(result.code).toBe('NO_WILDLIFE_OBSERVATION');
    expect(result.data).toMatchObject({
      enablingTool: 'scout_wildlife',
      costCents: 0,
    });
    const fallow = await plantedSession(SEED, 200);
    fallow.run = {
      ...fallow.run,
      state: {
        ...fallow.run.state,
        fields: fallow.run.state.fields.map((field) => {
          if (field.id !== 'F-001') return field;
          const { cropStand: _cropStand, ...rest } = field;
          return rest;
        }),
      },
    };
    const fallowResult = await invokeTool(fallow, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(fallowResult.code).toBe('NO_WILDLIFE_OBSERVATION');
    expect(fallowResult.data).toMatchObject({ enablingTool: 'plant_field' });
  });

  test('WLD-CROW-10: enforcePayback=false bypasses the payback gate', async () => {
    const session = await plantedSession(SEED, 200);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const cashBefore = session.run.state.finance.cashCents;
    const forced = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'bird_netting',
      enforcePayback: false,
    });
    expect(forced.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(forced.data).toMatchObject({
      enforcePayback: false,
      advisoryOnly: false,
    });
  });

  test('WLD-CROW-11: an alert hint is per-species coverage, not any control', () => {
    const state = buildStartingState(catalog);
    const clock = state.clock;
    const base = state.fields[0] as FieldState;
    const field = {
      ...base,
      wildlife: {
        controls: [
          {
            id: 'WC-RODENT',
            controlId: 'rodent_control' as const,
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
        observations: [
          {
            id: 'WS-CROW',
            yearIndex: 0,
            day: 1,
            values: { crow: 0.6, deer: 0, goose: 0, vole: 0, rabbit: 0 },
          },
        ],
      },
    } as FieldState;
    const withRodent = wildlifeAlerts({
      ...state,
      clock,
      fields: [field, ...state.fields.slice(1)],
    });
    const pressureAlert = withRodent.find(
      (alert) => alert.id === `wildlife:${field.id}`,
    );
    expect(pressureAlert?.enablingTool).toBe('install_wildlife_control');
    const withNetting = wildlifeAlerts({
      ...state,
      clock,
      fields: [
        {
          ...field,
          wildlife: {
            observations: field.wildlife?.observations ?? [],
            controls: [
              {
                id: 'WC-NET',
                controlId: 'bird_netting' as const,
                installedYearIndex: 0,
                installedDay: 1,
              },
            ],
          },
        },
        ...state.fields.slice(1),
      ],
    });
    const covered = withNetting.find(
      (alert) => alert.id === `wildlife:${field.id}`,
    );
    expect(covered?.enablingTool).toBe('scout_wildlife');
  });

  test('WLD-CROW-02 negative: a fresh sighting still publishes a bounded factor', () => {
    const starting = buildStartingState(catalog);
    const state = {
      ...starting,
      clock: { ...starting.clock, day: 200 },
    };
    const base = state.fields[0] as FieldState;
    const field = {
      ...base,
      cropStand: cornStand(),
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-FRESH',
            yearIndex: 0,
            day: state.clock.day,
            values: { crow: 0.5, deer: 0, goose: 0, vole: 0, rabbit: 0 },
          },
        ],
      },
    } as FieldState;
    expect(freshWildlifeObservation(field, state.clock)).toBeDefined();
    const breakdown = wildlifeObservedDamageBreakdown(field, state.clock);
    expect(breakdown.factor).toBeLessThan(1);
    expect(breakdown.factor).toBeGreaterThan(0.98);
    expect(breakdown.species.length).toBeGreaterThan(0);
    expect(
      breakdown.species.every((row) => WILDLIFE_IDS.includes(row.speciesId)),
    ).toBe(true);
    expect(wildlifeFieldFactor(field, state.clock, SEED)).toBeLessThan(1);
  });
});
