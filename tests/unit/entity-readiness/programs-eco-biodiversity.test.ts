/** Regression tests for the eco-biodiversity program readiness findings (EB-01..EB-17). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { certificationPracticeReady } from '../../../src/farmbench/engine/certifications.ts';
import {
  ecosystemEnrollmentGuards,
  ecosystemEnrollmentRecord,
  ecosystemEnrollmentRecordForSeason,
  ecosystemHabitatAcres,
  ecosystemMeasurementUncertaintyPct,
  ecosystemProgramCatalogueRows,
  ecosystemSettlementOnceKey,
  verifyEcosystemCreditsFromState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'eco-biodiversity-readiness';
const FIELD_ID = 'F-001';

const program = catalog.ecosystemMarkets.programs.find(
  (row) => row.id === 'eco-biodiversity',
);
if (program === undefined) throw new TypeError('missing eco-biodiversity');

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function evidenceWorkOrder(state: FarmState): FarmState['workOrders'][number] {
  return {
    id: 'WO-TP-ECO',
    operation: 'verify_field',
    fieldId: FIELD_ID,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'verify_field', checkKind: 'dig_check' },
  } as unknown as FarmState['workOrders'][number];
}

function withEvidence(
  state: FarmState,
  options: {
    readonly imagery?: boolean;
    readonly inspection?: boolean;
    readonly actions?: readonly string[];
    readonly confidence?: number;
  } = {},
): FarmState {
  const imagery = options.imagery ?? true;
  const inspection = options.inspection ?? true;
  const actions = options.actions ?? ['plant', 'terminate'];
  const confidence = options.confidence ?? 0.9;
  return {
    ...state,
    workOrders: inspection
      ? [...state.workOrders, evidenceWorkOrder(state)]
      : state.workOrders,
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: actions.map((action, index) => ({
        id: `LOG-ECO-${index}`,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        actor: 'owner',
        action,
        targetId: FIELD_ID,
        filedByAgent: true,
      })),
      ...(imagery
        ? {
            imagery: {
              orders: [
                {
                  id: 'IMG-ECO',
                  fieldId: FIELD_ID,
                  productId: 'satellite_ndvi' as const,
                  orderedYearIndex: state.clock.yearIndex,
                  orderedDay: state.clock.day,
                  validUntilDay: 365,
                  validUntilYearIndex: state.clock.yearIndex,
                  values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
                  confidence,
                },
              ],
            },
          }
        : {}),
      ...(inspection
        ? {
            verification: {
              outcomes: [
                ...(state.extendedSystems?.verification?.outcomes ?? []),
                {
                  key: `WO-TP-ECO:dig_check:${state.clock.yearIndex}:${state.clock.day}`,
                  workOrderId: 'WO-TP-ECO',
                  checkKind: 'dig_check' as const,
                  finding: 'PASS' as const,
                  reasons: [],
                  reworkHours: 0,
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                },
              ],
            },
          }
        : {}),
    },
  };
}

function seasonRecord(state: FarmState) {
  return ecosystemEnrollmentRecordForSeason({
    id: 'ECO-BIO-1',
    program,
    fieldId: FIELD_ID,
    cropId: 'corn',
    practice: 'habitat_strip',
    acres: 40,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
}

const evidence = {
  fieldId: FIELD_ID,
  loggedActions: ['plant', 'terminate'],
  practice: 'habitat_strip',
};

describe('EB-17 / EB-03 — the observation catalogue publishes the full program terms', () => {
  test('catalogue rows carry measurement, verification, permanence and the season option', () => {
    const row = ecosystemProgramCatalogueRows([program])[0];
    expect(row?.measurement).toBe('remote_sensing');
    expect(row?.verification).toBe('third_party');
    expect(row?.permanenceYears).toBe(5);
    expect(row?.seasonContractYears).toBe(1);
    expect(row?.requiredActions).toEqual(['plant', 'terminate']);
  });

  test('the observation exposes the same terms', () => {
    const observation = buildObservation(baseState(), {
      catalog,
      seed: SEED,
    });
    const row = observation.catalogues?.ecosystemPrograms?.find(
      (candidate) => candidate.id === 'eco-biodiversity',
    );
    expect(row?.measurement).toBe('remote_sensing');
    expect(row?.verification).toBe('third_party');
    expect(row?.permanenceYears).toBe(5);
  });

  test('a season enrollment keeps the catalog permanence years', () => {
    const record = seasonRecord(baseState());
    expect(record.contractYears).toBe(1);
    expect(record.termYears).toBe(1);
    expect(record.permanenceYears).toBe(5);
  });
});

describe('EB-02 — remote sensing and third-party verification are hard gates', () => {
  test('missing imagery rejects with missing_remote_sensing', () => {
    const state = withEvidence(baseState(), { imagery: false });
    const record = seasonRecord(state);
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence,
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('missing_remote_sensing');
  });

  test('missing third-party inspection rejects', () => {
    const state = withEvidence(baseState(), { inspection: false });
    const record = seasonRecord(state);
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence,
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('missing_third_party_verification');
  });

  test('fresh imagery plus a passed third-party check verifies', () => {
    const state = withEvidence(baseState());
    const record = seasonRecord(state);
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence,
    });
    expect(outcome.accepted).toBe(true);
    expect(outcome.record.status).toBe('verified');
    expect(outcome.record.creditsIssued).toBeGreaterThan(0);
  });
});

describe('EB-05 — measurement uncertainty is derived, not caller-declared', () => {
  test('enrollment ignores a caller measurementUncertaintyPct and echoes it', () => {
    const state = withEvidence(baseState());
    const result = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-biodiversity',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'habitat_strip',
      acres: 40,
      measurementUncertaintyPct: 0,
    });
    expect(result.code).toBe('OK');
    const record = dataOf(result)['record'] as {
      measurementUncertaintyPct?: number;
    };
    expect(record.measurementUncertaintyPct).toBeUndefined();
    expect(dataOf(result)['ignoredArgs']).toContain(
      'measurementUncertaintyPct',
    );
  });

  test('uncertainty follows the fresh imagery confidence', () => {
    const base = baseState();
    const state = withEvidence(base, { confidence: 0.9 });
    expect(ecosystemMeasurementUncertaintyPct(state, program, FIELD_ID)).toBe(
      2.5,
    );
    const low = withEvidence(base, { confidence: 0.5 });
    expect(
      ecosystemMeasurementUncertaintyPct(low, program, FIELD_ID),
    ).toBeGreaterThan(2.5);
  });
});

describe('EB-16 — an expired contract cannot re-verify', () => {
  test('a claim on or after the contract end day returns contract_expired', () => {
    const state = withEvidence(baseState());
    const record = {
      ...seasonRecord(state),
      endsYearIndex: state.clock.yearIndex,
      endsDay: state.clock.day,
    };
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence,
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('contract_expired');
  });
});

describe('EB-04 — a settled year does not block a later contract year', () => {
  test('a year-1 verification clears the prior-year settlement marker', () => {
    const state = withEvidence(baseState());
    const verified = verifyEcosystemCreditsFromState(state, {
      record: seasonRecord(state),
      program,
      evidence,
    });
    expect(verified.accepted).toBe(true);
    const settled = {
      ...verified.record,
      settledYearIndex: 0,
      settledDay: 10,
      note: 'credits settled' as const,
    };
    const year1: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 10 },
    };
    const again = verifyEcosystemCreditsFromState(withEvidence(year1), {
      record: { ...settled, endsYearIndex: 2 },
      program,
      evidence,
    });
    expect(again.accepted).toBe(true);
    expect(again.record.settledYearIndex).toBeUndefined();
  });
});

describe('EB-14 — habitat acres are out of commercial production', () => {
  test('an active habitat record blocks a new plant order', () => {
    const state = withEvidence(baseState());
    const record = { ...seasonRecord(state), status: 'enrolled' as const };
    const withRecord: FarmState = {
      ...state,
      ecosystemMarkets: { records: [record] },
    };
    expect(ecosystemHabitatAcres(withRecord, FIELD_ID)).toBe(40);
    const result = invoke('plant_field', withRecord, {
      fieldId: FIELD_ID,
      cropId: 'corn',
      seed_units: 100,
    });
    expect(result.code).toBe('FIELD_OCCUPIED');
  });

  test('without a habitat record the field is not habitat-encumbered', () => {
    const state = withEvidence(baseState());
    expect(ecosystemHabitatAcres(state, FIELD_ID)).toBe(0);
  });
});

describe('EB-01 / EB-06 — stacking and settlement keys cover the whole contract', () => {
  test('a year-0 five-year record blocks a year-0 duplicate and settles per field-year', () => {
    const state = baseState();
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-MULTI',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'habitat_strip',
      acres: 40,
      yearIndex: 0,
      day: 1,
    });
    expect(record.endsYearIndex).toBe(5);
    expect(
      ecosystemEnrollmentGuards([record], 'eco-biodiversity', FIELD_ID, 0).ok,
    ).toBe(false);
    expect(
      ecosystemEnrollmentGuards([record], 'eco-biodiversity', FIELD_ID, 1).ok,
    ).toBe(false);
    // The once key is keyed on the field-year, not the record id.
    const second = { ...record, id: 'ECO-OTHER' };
    expect(ecosystemSettlementOnceKey(record, 0)).toBe(
      ecosystemSettlementOnceKey(second, 0),
    );
    expect(state.fields[0]?.id).toBe(FIELD_ID);
  });
});

describe('EB-07 — pollinator-friendly certification cannot stack on a habitat credit', () => {
  test('an active eco-biodiversity record refuses the pollinator certification', () => {
    const state = withEvidence(baseState());
    const withRecord: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              cropStand: {
                cropId: 'corn',
                stage: 'vegetative',
                plantingDay: 1,
                plantingYearIndex: 0,
                cumulativeQuality: 0.5,
              } as unknown as FarmState['fields'][number]['cropStand'],
            }
          : field,
      ),
      ecosystemMarkets: {
        records: [{ ...seasonRecord(state), status: 'verified' as const }],
      },
    };
    const definition = catalog.certifications.certifications.find(
      (row) => row.id === 'pollinator_friendly',
    );
    if (definition === undefined) throw new TypeError('missing pollinator');
    const readiness = certificationPracticeReady(
      definition as never,
      withRecord,
    );
    expect(readiness.ready).toBe(false);
    expect(readiness.reason).toContain('habitat');
  });
});
