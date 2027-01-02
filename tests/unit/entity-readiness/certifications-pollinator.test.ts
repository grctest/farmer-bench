/** Regression tests for the pollinator-friendly certification readiness findings (PF-01..PF-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type CertificationDefinition,
  certificationEvidenceCorroborated,
  certificationPracticeReady,
  certificationRecordsComplete,
  createCertificationApplication,
  recordCertificationPractice,
  reinstateCertification,
  resolveCertificationSale,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  namedDeadlines,
  noticeEnablingTool,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertCertifications } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#certifications-pollinator]]
const catalog = await loadCatalogBundle();
const SEED = 'pollinator-friendly-audit';
const FIELD_ID = 'F-001';

const rawPollinator = catalog.certifications.certifications.find(
  (row) => row.id === 'pollinator_friendly',
) as CertificationDefinition;
const pollinator: CertificationDefinition = {
  ...rawPollinator,
  audit_probability_pct: 0,
};
const DEFS: readonly CertificationDefinition[] = [pollinator];

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function soybeanStand() {
  return createCropStand({
    cropId: 'soybean',
    baseTempC: 10,
    gddTarget: 1200,
    plantingDay: 1,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 1,
    yieldUnit: 'bu',
  });
}

function habitatRecord(): EcosystemMarketRecordState {
  return {
    id: 'ECO-POLL',
    programId: 'eco-biodiversity',
    fieldId: FIELD_ID,
    cropId: 'soybean',
    practice: 'habitat_strip',
    status: 'verified',
    acres: 40,
    startedYearIndex: 0,
    startedDay: 1,
  };
}

function coveredFarm(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((field) =>
      field.id === FIELD_ID ? { ...field, cropStand: soybeanStand() } : field,
    ),
    workOrders: [completeWorkOrder(1)],
    extendedSystems: {
      ...base.extendedSystems,
      operationsLog: [
        {
          id: 'LOG-HABITAT',
          yearIndex: 0,
          day: 1,
          phase: 'morning' as const,
          actor: 'owner',
          action: 'habitat_strip',
          targetId: FIELD_ID,
          filedByAgent: true,
        },
      ],
    },
  };
}

function ecoBiodiversityFarm(): FarmState {
  return {
    ...coveredFarm(),
    ecosystemMarkets: { records: [habitatRecord()] },
  };
}

function completeWorkOrder(day = 1): FarmState['workOrders'][number] {
  return {
    id: 'WO-POLL',
    operation: 'spray',
    fieldId: FIELD_ID,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: (day - 1) * 4,
    lastProgressTick: (day - 1) * 4,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  } as unknown as FarmState['workOrders'][number];
}

function enrolledState(options?: { workOrder?: boolean }): FarmState {
  const base = coveredFarm();
  const applied = invoke('apply_certification', base, {
    certification: 'pollinator_friendly',
    acres: 40,
  });
  if (applied.code !== 'OK') {
    throw new Error(`enrol failed: ${applied.code}`);
  }
  const withOrder = options?.workOrder
    ? { ...applied.state, workOrders: [completeWorkOrder(1)] }
    : applied.state;
  return withOrder;
}

function applicationOf(state: FarmState) {
  return state.extendedSystems?.certifications?.applications[0];
}

describe('PF-03 — habitat practice gate is state-derived, not self-attested', () => {
  test('file_log_entry habitat text alone cannot satisfy enrolment', () => {
    const base = buildStartingState(catalog);
    const withStand: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, cropStand: soybeanStand() } : field,
      ),
    };
    const logged = invoke('file_log_entry', withStand, {
      action: 'habitat strip planting',
      targetId: FIELD_ID,
      note: 'self-attested habitat work',
    });
    expect(logged.code).toBe('OK');
    const practice = certificationPracticeReady(pollinator, logged.state);
    expect(practice.ready).toBe(false);
    expect(practice.reason).toContain(
      'low-drift spray ticket or recorded habitat',
    );
    const applied = invoke('apply_certification', logged.state, {
      certification: 'pollinator_friendly',
    });
    expect(applied.code).toBe('FIELD_PRACTICE_INELIGIBLE');
  });

  test('an active ecosystem habitat record blocks pollinator enrolment (EB-07)', () => {
    const applied = invoke('apply_certification', ecoBiodiversityFarm(), {
      certification: 'pollinator_friendly',
      acres: 40,
    });
    expect(applied.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(String(dataOf(applied)['reason'] ?? '')).toContain('habitat');
  });

  test('independent habitat work with a completed work order allows enrolment', () => {
    const applied = invoke('apply_certification', coveredFarm(), {
      certification: 'pollinator_friendly',
      acres: 40,
    });
    expect(applied.code).toBe('OK');
    expect(dataOf(applied)['premiumPct']).toBe(6);
  });
});

describe('PF-01 — completed field work corroborates a crop record', () => {
  test('a tool-created-style work order with no dueDay corroborates its completion day', () => {
    const state = enrolledState({ workOrder: true });
    expect(
      certificationEvidenceCorroborated(state, {
        fieldId: FIELD_ID,
        day: 1,
        yearIndex: 0,
        kind: 'spray',
      }),
    ).toBe(true);
    const recorded = invoke('log_certification_record', state, {
      applicationId: applicationOf(state)?.id,
      fieldId: FIELD_ID,
      kind: 'spray',
      day: 1,
      yearIndex: 0,
    });
    expect(recorded.code).toBe('OK');
    expect(dataOf(recorded)['recordsComplete']).toBe(true);
    const application = applicationOf(recorded.state);
    expect(
      certificationRecordsComplete(application!, pollinator, state.clock),
    ).toBe(true);
    const sale = resolveCertificationSale({
      state: recorded.state,
      definitions: DEFS,
      cropId: 'soybean',
      seed: SEED,
      clock: state.clock,
      saleUnits: 100,
      saleValueCents: 100_000,
      recordViolation,
    });
    expect(sale.premiumPct).toBe(6);
  });

  test('a record with no completed work order on the field is rejected', () => {
    const enrolled = enrolledState();
    // Drop the field work so the record has nothing to corroborate against.
    const state: FarmState = { ...enrolled, workOrders: [] };
    const recorded = invoke('log_certification_record', state, {
      applicationId: applicationOf(state)?.id,
      fieldId: FIELD_ID,
      kind: 'spray',
      day: 1,
      yearIndex: 0,
    });
    expect(recorded.code).toBe('VALIDATION_ERROR');
    expect(recorded.state).toBe(state);
    expect(applicationOf(recorded.state)?.recordCount).toBe(0);
  });
});

describe('PF-02 — reinstatement keeps filed records', () => {
  test('records survive a suspension and reinstatement', () => {
    const state = enrolledState({ workOrder: true });
    const recorded = invoke('log_certification_record', state, {
      applicationId: applicationOf(state)?.id,
      fieldId: FIELD_ID,
      kind: 'spray',
      day: 1,
      yearIndex: 0,
    });
    expect(recorded.code).toBe('OK');
    const suspended = suspendCertification(
      recorded.state.extendedSystems?.certifications,
      applicationOf(recorded.state)?.id ?? '',
      recorded.state.clock,
    );
    const reinstated = reinstateCertification(
      suspended,
      applicationOf(recorded.state)?.id ?? '',
      recorded.state.clock,
      pollinator,
    );
    const application = reinstated.applications[0];
    expect(application?.records).toHaveLength(1);
    expect(application?.recordCount).toBe(1);
    expect(
      certificationRecordsComplete(application!, pollinator, state.clock),
    ).toBe(true);
  });

  test('invariants reject a recordCount that disagrees with records', () => {
    const state = enrolledState();
    const application = applicationOf(state);
    if (application === undefined) throw new Error('missing application');
    const corrupted: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: {
          applications: [{ ...application, recordCount: 1, records: [] }],
        },
      },
    };
    expect(() => assertCertifications(corrupted)).toThrow(
      'recordCount must match the records array length',
    );
  });
});

describe('PF-04/PF-05 — observation hints and alert tools', () => {
  test('a suspended claim points at reinstate_certification on both surfaces', () => {
    const base = enrolledState();
    const suspended: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: suspendCertification(
          base.extendedSystems?.certifications,
          applicationOf(base)?.id ?? '',
          base.clock,
        ),
      },
    };
    const rows = dataOf(invoke('get_certifications', suspended, {}))[
      'certifications'
    ] as readonly Record<string, unknown>[];
    expect(rows[0]?.['enablingTool']).toBe('reinstate_certification');
    const observation = buildObservation(suspended, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['enablingTool']).toBe('reinstate_certification');
  });

  test('a certified claim missing records still points at log_certification_record', () => {
    const base = enrolledState();
    const observation = buildObservation(base, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['recordsComplete']).toBe(false);
    expect(slice?.['enablingTool']).toBe('log_certification_record');
  });

  test('the withheld-premium notice names log_certification_record', () => {
    expect(noticeEnablingTool('CERTIFICATION_PREMIUM_WITHHELD')).toBe(
      'log_certification_record',
    );
  });
});

describe('PF-09 — reinstatement deadline keeps the stored suspension year', () => {
  test('a 365-day suspension raised on day 10 is due on day 10 of next year', () => {
    const base = enrolledState();
    const clock = clockAtTick((10 - 1) * 4);
    const suspended: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: suspendCertification(
          base.extendedSystems?.certifications,
          applicationOf(base)?.id ?? '',
          clock,
        ),
      },
    };
    const deadline = namedDeadlines(suspended, 0, 10).find(
      (entry) => entry.kind === 'certification_reinstatement',
    );
    expect(deadline?.dueYearIndex).toBe(1);
    expect(deadline?.dueDay).toBe(10);
  });

  test('a same-year suspension keeps the current-year day', () => {
    const base = enrolledState();
    const application = applicationOf(base);
    if (application === undefined) throw new Error('missing application');
    const clock = clockAtTick((10 - 1) * 4);
    const suspended: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: {
          applications: [
            {
              ...application,
              status: 'suspended',
              suspendedUntilDay: 20,
              suspendedUntilYearIndex: 0,
            },
          ],
        },
      },
    };
    const deadline = namedDeadlines(suspended, 0, 10).find(
      (entry) => entry.kind === 'certification_reinstatement',
    );
    expect(deadline?.dueYearIndex).toBe(0);
    expect(deadline?.dueDay).toBe(20);
  });
});

describe('PF-07 — apply_certification advertises exact catalog ids', () => {
  test('the description names every catalog id', () => {
    const tool = findTool('apply_certification');
    if (tool === undefined) throw new Error('missing apply_certification');
    const ids = catalog.certifications.certifications.map((row) => row.id);
    for (const id of ids) {
      expect(tool.description).toContain(id);
    }
  });

  test('an unknown id still returns UNKNOWN_CERTIFICATION', () => {
    const result = invoke('apply_certification', buildStartingState(catalog), {
      certification: 'pollinator-friendly',
    });
    expect(result.code).toBe('UNKNOWN_CERTIFICATION');
  });
});

describe('PF-06 — catalog language matches the practice-gated flat premium', () => {
  test('the catalog description states a flat 6% practice-gated premium', () => {
    expect(rawPollinator.premium_pct).toBe(6);
    expect(rawPollinator.description).toContain('flat 6%');
    expect(rawPollinator.description).toContain(
      'not a habitat-area-scaled tier',
    );
  });
});
