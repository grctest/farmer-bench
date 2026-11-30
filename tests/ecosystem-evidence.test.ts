// @lat: [[marketing-channels#Marketing channels#Ecosystem markets]]
import { describe, expect, test } from 'bun:test';
import { ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS } from '../src/farmbench/catalog/ecosystem-markets.ts';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  ecosystemEnrollmentRecord,
  ecosystemEnrollmentRecordForSeason,
  ecosystemEnrollmentTermYears,
  ecosystemFieldPracticeEligible,
  ecosystemShortTermProgram,
  requiredActionsForPractice,
  verifyEcosystemCreditsForYear,
  verifyEcosystemCreditsFromState,
} from '../src/farmbench/engine/ecosystem-markets.ts';
import type { ImageryOrder } from '../src/farmbench/engine/imagery.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createSoilTestRecord } from '../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const programs = catalog.ecosystemMarkets?.programs ?? [];

function program(id: string) {
  const found = programs.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`missing program ${id}`);
  return found;
}

function loggedState(state: FarmState, actions: readonly string[]): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: actions.map((action, index) => ({
        id: `LOG-${index + 1}`,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        actor: 'operator',
        action,
        targetId: field.id,
        filedByAgent: true,
      })),
    },
  };
}

describe('ecosystem evidence, term and conflict', () => {
  test('each catalog practice requires a distinct operations-log action set', () => {
    const sets = programs.map((entry) =>
      requiredActionsForPractice(entry.practice),
    );
    const signatures = new Set(
      sets.map((actions) => [...actions].sort().join(',')),
    );
    expect(signatures.size).toBe(programs.length);
    expect(
      ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS['nutrient_management'],
    ).not.toEqual(ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS['cover_crop']);
  });

  test('one filed action cannot substantiate every catalog practice', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) return;
    const filed = loggedState(state, ['plant']);
    const cover = ecosystemFieldPracticeEligible(filed, {
      fieldId: field.id,
      acres: field.acres,
      practice: 'cover_crop',
      loggedActions: ['plant'],
    });
    const water = ecosystemFieldPracticeEligible(filed, {
      fieldId: field.id,
      acres: field.acres,
      practice: 'nutrient_management',
      loggedActions: ['plant'],
    });
    expect(cover.ok).toBe(true);
    expect(water.ok).toBe(false);
  });

  test('a field-year cannot verify credits under a second program', () => {
    const carbon = ecosystemShortTermProgram(program('eco-carbon-cover'));
    const water = ecosystemShortTermProgram(program('eco-water-quality'));
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-CARBON',
      program: carbon,
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    const other = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-WATER',
      program: water,
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    const evidence = {
      fieldId: 'F-001',
      loggedActions: ['plant'],
      practice: 'cover_crop',
    };
    const conflicted = verifyEcosystemCreditsForYear({
      record,
      program: carbon,
      yearIndex: 0,
      day: 100,
      practiceVerified: true,
      evidence,
      records: [other],
    });
    expect(conflicted.status).toBe('rejected');
    expect(conflicted.rejectionReason).toBe('PROGRAM_CONFLICT');
    const clean = verifyEcosystemCreditsForYear({
      record,
      program: carbon,
      yearIndex: 0,
      day: 100,
      practiceVerified: true,
      evidence,
      records: [{ ...other, fieldId: 'F-002' }],
    });
    expect(clean.status).toBe('verified');
  });

  test('soil_test measurement requires a filed, available soil test', () => {
    const water = ecosystemShortTermProgram(program('eco-water-quality'));
    const field = buildStartingState(catalog).fields[0];
    if (field === undefined) return;
    const clock = { ...buildStartingState(catalog).clock, day: 60 };
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-WQ',
      program: water,
      fieldId: field.id,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 5,
      yearIndex: clock.yearIndex,
      day: 1,
    });
    const evidence = {
      fieldId: field.id,
      loggedActions: ['fertilize'],
      practice: 'nutrient_management',
    };
    const filed = loggedState(buildStartingState(catalog), ['fertilize']);
    const state: FarmState = { ...filed, clock };
    const missing = verifyEcosystemCreditsFromState(state, {
      record,
      program: water,
      evidence,
    });
    expect(missing.accepted).toBe(false);
    expect(missing.reasons).toContain('missing_soil_test');

    const soilTest = createSoilTestRecord({
      id: 'ST-ECO',
      fieldId: field.id,
      acres: field.acres,
      soil: field.soil,
      clock: { ...clock, day: 1 },
      seed: 'ecosystem-evidence',
    });
    const withTest: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soilTests: [...(candidate.soilTests ?? []), soilTest],
            }
          : candidate,
      ),
    };
    const accepted = verifyEcosystemCreditsFromState(withTest, {
      record,
      program: water,
      evidence,
    });
    expect(accepted.accepted).toBe(true);
    expect(accepted.record.status).toBe('verified');
  });

  test('remote_sensing default is labeled advisory, filed imagery is not', () => {
    const biodiversity = ecosystemShortTermProgram(program('eco-biodiversity'));
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) return;
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-BIO',
      program: biodiversity,
      fieldId: field.id,
      cropId: 'corn',
      practice: 'habitat_strip',
      acres: 5,
      yearIndex: base.clock.yearIndex,
      day: 1,
    });
    const evidence = {
      fieldId: field.id,
      loggedActions: ['plant', 'terminate'],
      practice: 'habitat_strip',
    };
    const filed = loggedState(base, evidence.loggedActions);
    const advisory = verifyEcosystemCreditsFromState(filed, {
      record,
      program: biodiversity,
      evidence,
    });
    expect(advisory.accepted).toBe(true);
    expect(advisory.record.measurementAdvisory).toBe(true);
    expect(advisory.reasons).toContain('measurement_advisory');

    const order: ImageryOrder = {
      id: 'IMG-ECO',
      fieldId: field.id,
      productId: 'satellite_ndvi',
      orderedYearIndex: filed.clock.yearIndex,
      orderedDay: filed.clock.day,
      validUntilDay: Math.min(365, filed.clock.day + 10),
      values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
      confidence: 0.9,
    };
    const withImagery: FarmState = {
      ...filed,
      extendedSystems: {
        ...filed.extendedSystems,
        imagery: { ...filed.extendedSystems?.imagery, orders: [order] },
      },
    };
    const backed = verifyEcosystemCreditsFromState(withImagery, {
      record,
      program: biodiversity,
      evidence,
    });
    expect(backed.accepted).toBe(true);
    expect(backed.record.measurementAdvisory).toBeUndefined();
  });

  test('season enrollment publishes its actual term, not catalog permanence', () => {
    const carbon = program('eco-carbon-cover');
    const season = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-TERM',
      program: carbon,
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    expect(season.termYears).toBe(1);
    expect(ecosystemEnrollmentTermYears(season)).toBe(1);
    const catalogTerm = ecosystemEnrollmentTermYears({
      contractYears: carbon.contract_years,
    });
    expect(catalogTerm).toBe(carbon.contract_years);
    const fullTerm = ecosystemEnrollmentRecord({
      id: 'ECO-FULL',
      program: carbon,
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    expect(fullTerm.termYears).toBe(carbon.contract_years);
    expect(ecosystemEnrollmentTermYears(fullTerm)).toBe(carbon.contract_years);
    expect(ecosystemEnrollmentTermYears({})).toBe(1);
  });
});
