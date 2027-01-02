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
import { createRun } from '../src/farmbench/engine/facade.ts';
import type { ImageryOrder } from '../src/farmbench/engine/imagery.ts';
import { recordCompletedWorkOrder } from '../src/farmbench/engine/operations-log.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createSoilTestRecord } from '../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';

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

  test('remote_sensing requires filed imagery and a passed third-party check', () => {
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
    const missingImagery = verifyEcosystemCreditsFromState(filed, {
      record,
      program: biodiversity,
      evidence,
    });
    expect(missingImagery.accepted).toBe(false);
    expect(missingImagery.reasons).toContain('missing_remote_sensing');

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
    const missingThirdParty = verifyEcosystemCreditsFromState(withImagery, {
      record,
      program: biodiversity,
      evidence,
    });
    expect(missingThirdParty.accepted).toBe(false);
    expect(missingThirdParty.reasons).toContain(
      'missing_third_party_verification',
    );

    const passOrder = {
      id: 'WO-TP-ECO',
      operation: 'verify_field',
      fieldId: field.id,
      status: 'complete' as const,
    } as unknown as FarmState['workOrders'][number];
    const withThirdParty: FarmState = {
      ...withImagery,
      workOrders: [...withImagery.workOrders, passOrder],
      extendedSystems: {
        ...withImagery.extendedSystems,
        verification: {
          outcomes: [
            {
              key: `WO-TP-ECO:dig_check:${filed.clock.yearIndex}:${filed.clock.day}`,
              workOrderId: 'WO-TP-ECO',
              checkKind: 'dig_check' as const,
              finding: 'PASS' as const,
              reasons: [],
              reworkHours: 0,
              yearIndex: filed.clock.yearIndex,
              day: filed.clock.day,
            },
          ],
        },
      },
    };
    const backed = verifyEcosystemCreditsFromState(withThirdParty, {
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

describe('ecosystem practice evidence through the public dispatcher', () => {
  test('a completed plant work order is accepted and verifies without operator filing', async () => {
    const run0 = await createRun({ seed: 'eco-dispatcher-seam', catalog });
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined) throw new Error('missing corn');
    const rate = corn.planting.seed_rates[0];
    if (rate === undefined) throw new Error('missing seed rate');
    const field = run0.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seedUnits = Math.ceil(rate.quantity * field.acres);
    let run = {
      ...run0,
      state: {
        ...run0.state,
        clock: { ...run0.state.clock, day: 120, ticks: 119 * 4 },
        inventory: [
          ...run0.state.inventory,
          {
            id: 'L-TEST-SEED',
            productId: 'seed-corn',
            quantity: seedUnits,
            unit: rate.unit,
            valueCents: 500_000,
          },
        ],
      },
    };
    let session = createSession(run);
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');
    const planted = await invokeTool(session, 'plant_field', {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits,
      machine_id: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operatorId: 'W-owner',
      trafficOverride: true,
    });
    expect(planted.code).toBe('OK');
    run = session.run;
    const plantedOrder = (run.state.workOrders ?? []).find(
      (order) => order.operation === 'plant',
    );
    if (plantedOrder === undefined) throw new Error('missing plant order');
    const completedOrder = {
      ...plantedOrder,
      status: 'complete' as const,
      lastProgressTick: run.state.clock.ticks,
    };
    const completedState = recordCompletedWorkOrder(
      {
        ...run.state,
        workOrders: (run.state.workOrders ?? []).map((order) =>
          order.id === completedOrder.id ? completedOrder : order,
        ),
      },
      completedOrder,
    );
    run = { ...run, state: completedState };
    expect(
      (run.state.workOrders ?? []).some((order) => order.status === 'complete'),
    ).toBe(true);
    const auto = (run.state.extendedSystems?.operationsLog ?? []).find(
      (entry) => entry.action === 'plant',
    );
    expect(auto?.filedByAgent).toBe(false);

    // The carbon program's `third_party` verification requirement is met by a
    // persisted PASS inspection outcome on the field's completed work order.
    run = {
      ...run,
      state: {
        ...run.state,
        extendedSystems: {
          ...run.state.extendedSystems,
          verification: {
            outcomes: [
              {
                key: `${completedOrder.id}:dig_check:${run.state.clock.yearIndex}:${run.state.clock.day}`,
                workOrderId: completedOrder.id,
                checkKind: 'dig_check' as const,
                finding: 'PASS' as const,
                reasons: [],
                reworkHours: 0,
                yearIndex: run.state.clock.yearIndex,
                day: run.state.clock.day,
              },
            ],
          },
        },
      },
    };

    session = createSession(run);
    const enrolled = await invokeTool(
      session,
      'enroll_ecosystem_market_season',
      {
        programId: 'eco-carbon-cover',
        fieldId: field.id,
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
      },
    );
    expect(enrolled.code).toBe('OK');
    const recordId = (enrolled.data as { record?: { id?: string } })?.record
      ?.id;
    if (recordId === undefined) throw new Error('missing record id');
    const verified = await invokeTool(session, 'verify_ecosystem_credits', {
      recordId,
      fieldId: field.id,
      loggedActions: ['plant'],
      practice: 'cover_crop',
    });
    expect(verified.code).toBe('OK');
  });

  test('observation publishes the ecosystem slice and season option', async () => {
    const run0 = await createRun({ seed: 'eco-observation-slice', catalog });
    const field = run0.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession(run0);
    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const programmeRows = (
      observation.data as {
        catalogues?: {
          ecosystemPrograms?: readonly {
            seasonContractYears?: number;
            seasonEnablingTool?: string;
          }[];
        };
      }
    )?.catalogues?.ecosystemPrograms;
    expect(programmeRows?.length ?? 0).toBeGreaterThan(0);
    expect(programmeRows?.[0]?.seasonContractYears).toBe(1);
    expect(programmeRows?.[0]?.seasonEnablingTool).toBe(
      'enroll_ecosystem_market_season',
    );
    const logged = await invokeTool(session, 'file_log_entry', {
      action: 'plant',
      targetId: field.id,
    });
    expect(logged.code).toBe('OK');
    const enrolled = await invokeTool(
      session,
      'enroll_ecosystem_market_season',
      {
        programId: 'eco-carbon-cover',
        fieldId: field.id,
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
      },
    );
    expect(enrolled.code).toBe('OK');
    const withRecord = await invokeTool(session, 'get_observation', {});
    const slice = (
      withRecord.data as {
        sales?: {
          ecosystem?: { records?: readonly { enablingTool?: string }[] };
        };
      }
    )?.sales?.ecosystem;
    expect(slice?.records?.length).toBe(1);
    expect(slice?.records?.[0]?.enablingTool).toBe('verify_ecosystem_credits');
  });

  test('catalog-term enrollment refuses over-claimed or unpracticed claims before charging', async () => {
    const run = await createRun({ seed: 'eco-catalog-gate', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession(run);
    const before = session.run.state.finance.cashCents;
    const refused = await invokeTool(session, 'enroll_ecosystem_market', {
      programId: 'eco-carbon-cover',
      fieldId: field.id,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: field.acres,
    });
    expect(refused.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(
      (refused.data as { enablingTool?: string } | undefined)?.enablingTool,
    ).toBe('plant_field');
    expect(session.run.state.finance.cashCents).toBe(before);
  });
});
