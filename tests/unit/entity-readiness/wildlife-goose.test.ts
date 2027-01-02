/** Goose vertebrate-pressure regressions (WLD-GOOSE-01..07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { pestCropValueCentsPerAcre } from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/types.ts';
import {
  economicThresholdForSpecies,
  installWildlifeControl,
  WILDLIFE_CONTROLS,
  wildlifeAlerts,
  wildlifeObservedDamageBreakdown,
  wildlifeSeasonLossShare,
  wildlifeTreatmentDecision,
} from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'goose-audit-365';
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

describe('wildlife goose vertebrate regressions', () => {
  test('WLD-GOOSE-01: the payback guard prices the season loss the damage path integrates', () => {
    // The live damage path caps goose loss at 0.03 of yield per day; the
    // threshold must not price a phantom 0.18 season loss.
    expect(wildlifeSeasonLossShare('goose', 1, 'corn')).toBeLessThan(0.03);
    const repellentThreshold = economicThresholdForSpecies(
      'goose',
      WILDLIFE_CONTROLS.repellent,
      CORN_VALUE,
      'corn',
    );
    const nettingThreshold = economicThresholdForSpecies(
      'goose',
      WILDLIFE_CONTROLS.bird_netting,
      CORN_VALUE,
      'corn',
    );
    // Neither published goose control can repay at an attainable pressure
    // because one day's pressure is a 0.03 season-share loss at most.
    expect(repellentThreshold).toBeGreaterThan(1);
    expect(nettingThreshold).toBeGreaterThan(1);
    const decision = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      1,
      CORN_VALUE,
      { goose: 1, deer: 0, crow: 0, vole: 0, rabbit: 0 },
      undefined,
      'corn',
    );
    expect(decision.treat).toBe(false);
    expect(decision.netBenefitCentsPerAcre).toBeLessThan(0);
    expect(decision.preventableLossCentsPerAcre).toBeLessThanOrEqual(
      CORN_VALUE * 0.03,
    );
    const below = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.repellent,
      0.1,
      CORN_VALUE,
      { goose: 0.1, deer: 0, crow: 0, vole: 0, rabbit: 0 },
      undefined,
      'corn',
    );
    expect(below.treat).toBe(false);
  });

  test('WLD-GOOSE-02: stale geese sightings never publish hidden pressure or factor', async () => {
    const session = await plantedSession(SEED, 110);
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
    // Staleness (31+ days) hides the factor and all recommendations.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 145,
          ticks: 144 * 4,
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
    expect(staleData['damageShare']).toBe(0);
    expect(staleData['recommendations']).toBeUndefined();
    expect(staleData['staleRecommendations']).toMatchObject({
      reason: 'stale-sighting',
      enablingTool: 'scout_wildlife',
    });
    expect(staleData['enablingTool']).toBe('scout_wildlife');
  });

  test('WLD-GOOSE-02: a payback-gated goose install requires a fresh sighting', async () => {
    const session = await plantedSession(SEED, 110);
    const cashBefore = session.run.state.finance.cashCents;
    const unscouted = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'repellent',
    });
    expect(unscouted.code).toBe('SCOUT_REQUIRED');
    expect(unscouted.data).toMatchObject({
      enablingTool: 'scout_wildlife',
      enforcePayback: true,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });

  test('WLD-GOOSE-03: sub-threshold goose pressure still settles proportional damage', () => {
    const state = buildStartingState(catalog);
    const base = state.fields[0] as FieldState;
    const field = {
      ...base,
      cropStand: cornStand(),
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-GOOSE-LOW',
            yearIndex: 0,
            day: 115,
            values: { goose: 0.12, deer: 0, crow: 0, vole: 0, rabbit: 0 },
          },
        ],
      },
    } as FieldState;
    const clock = { ...state.clock, day: 115 };
    const damage = wildlifeObservedDamageBreakdown(field, clock);
    expect(damage.factor).toBeLessThan(1);
    expect(damage.totalDamageShare).toBeCloseTo(0.12 * 0.03, 3);
    // Adjacent pressures differ continuously: no economic-threshold cliff.
    const lower = wildlifeSeasonLossShare('goose', 0.12, 'corn');
    const higher = wildlifeSeasonLossShare('goose', 0.13, 'corn');
    expect(lower).toBeGreaterThan(0);
    expect(higher).toBeGreaterThan(lower);
  });

  test('WLD-GOOSE-04: enforcePayback is honoured and echoed, advisoryOnly takes precedence', async () => {
    const session = await plantedSession(SEED, 110);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const before = session.run.state.finance.cashCents;
    const bypass = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'repellent',
      enforcePayback: false,
    });
    expect(bypass.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expect(bypass.data).toMatchObject({
      enforcePayback: false,
      advisoryOnly: false,
    });
    const both = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'bird_netting',
      advisoryOnly: true,
      enforcePayback: true,
    });
    expect(both.code).toBe('OK');
    expect(both.data).toMatchObject({
      enforcePayback: false,
      advisoryOnly: true,
    });
  });

  test('WLD-GOOSE-05: goose tools require fieldId and controlId with discoverable ids', async () => {
    const session = await plantedSession(SEED, 110);
    const empty = await invokeTool(session, 'install_wildlife_control', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const issues = (empty.data as { issues?: { path: string }[] }).issues;
    expect(issues?.length ?? 0).toBeGreaterThan(1);
    for (const issue of issues ?? []) {
      expect(typeof issue.path).toBe('string');
    }
    const noField = await invokeTool(session, 'get_wildlife_status', {});
    expect(noField.code).toBe('VALIDATION_ERROR');
    const unknownControl = await invokeTool(
      session,
      'install_wildlife_control',
      { fieldId: 'F-001', controlId: 'dragon_repellent' },
    );
    expect(unknownControl.code).toBe('UNKNOWN_PRODUCT');
    expect(unknownControl.data).toMatchObject({
      controlId: 'dragon_repellent',
      allowedControlIds: Object.keys(WILDLIFE_CONTROLS),
    });
  });

  test('WLD-GOOSE-06: an insufficient-cash goose install names the recovery tool and shortfall', () => {
    const state = buildStartingState(catalog);
    const poor = {
      ...state,
      finance: { ...state.finance, cashCents: 1 },
    };
    const result = installWildlifeControl(
      poor,
      'F-001',
      'repellent',
      state.clock,
    );
    expect(result).toMatchObject({
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        cashCents: 1,
      },
    });
    if (result.ok) throw new TypeError('expected rejection');
    const data = result.data as { requiredCents?: number };
    expect(data.requiredCents).toBeGreaterThan(1);
    expect(poor.ledger).toBe(state.ledger);
  });

  test('WLD-GOOSE-07: a stale goose sighting raises a low re-scout alert without a pressure claim', () => {
    const state = buildStartingState(catalog);
    const base = state.fields[0] as FieldState;
    const clock = { ...state.clock, day: 110 };
    const staleField = {
      ...base,
      cropStand: cornStand(),
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-STALE',
            yearIndex: 0,
            day: 70,
            values: { goose: 0.8, deer: 0, crow: 0, vole: 0, rabbit: 0 },
          },
        ],
      },
    } as FieldState;
    const staleAlerts = wildlifeAlerts({
      ...state,
      clock,
      fields: [staleField, ...state.fields.slice(1)],
    });
    const rescout = staleAlerts.find(
      (alert) => alert.id === `wildlife:${staleField.id}:rescout`,
    );
    expect(rescout).toBeDefined();
    expect(rescout?.severity).toBe('low');
    expect(rescout?.enablingTool).toBe('scout_wildlife');
    expect(rescout?.message).not.toMatch(/\d+%/);
    expect(staleAlerts.some((alert) => alert.id.endsWith(':crop_damage'))).toBe(
      false,
    );
    const freshField = {
      ...staleField,
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-FRESH',
            yearIndex: 0,
            day: 110,
            values: { goose: 0.1, deer: 0, crow: 0, vole: 0, rabbit: 0 },
          },
        ],
      },
    } as FieldState;
    const freshAlerts = wildlifeAlerts({
      ...state,
      clock,
      fields: [freshField, ...state.fields.slice(1)],
    });
    expect(freshAlerts.some((alert) => alert.id.endsWith(':rescout'))).toBe(
      false,
    );
  });
});
