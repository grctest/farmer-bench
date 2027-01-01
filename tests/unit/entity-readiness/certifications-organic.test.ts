/** Regression tests for the organic certification readiness findings (CER-02,03,07,08,09,10,11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
  type CertificationDefinition,
  certificationEligibleAcres,
  certificationExpectedRecords,
  certificationRecordsComplete,
  certificationsWithTransitional,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { certificationDefinitionsFor } from '../../../src/farmbench/tools/registry/certification.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#certifications-organic]]
const catalog = await loadCatalogBundle();
const SEED = 'organic-audit-2026';

const organicDefinition = catalog.certifications.certifications.find(
  (row) => row.id === 'organic',
) as CertificationDefinition;
const organicNoAudit: CertificationDefinition = {
  ...organicDefinition,
  audit_probability_pct: 0,
};

function clockAt(
  yearIndex: number,
  day: number,
  phase: 'morning' | 'night' = 'morning',
) {
  return {
    yearIndex,
    day,
    phase,
    ticks: yearIndex * 1460 + day * 4,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context?: { seed: string; catalog: typeof catalog },
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context ?? { seed: SEED, catalog });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function enrolledOrganic(
  clock = clockAt(0, 1),
  options?: { acres?: number; filed?: boolean },
): FarmState {
  const base = buildStartingState(catalog);
  const acres = options?.acres ?? 40;
  let certifications = {
    applications: [
      createCertificationApplication({
        id: 'CERT-ORGANIC',
        definition: organicDefinition,
        clock: clockAt(0, 1),
        acres,
      }),
    ],
  };
  if (options?.filed !== false) {
    const fieldId = base.fields[0]?.id ?? 'F-001';
    for (const yearIndex of [0, 1, 2, 3]) {
      certifications = recordCertificationPractice(
        certifications,
        'CERT-ORGANIC',
        { fieldId, day: 10, yearIndex, kind: 'field_work' },
      );
    }
  }
  return {
    ...base,
    clock,
    extendedSystems: {
      ...base.extendedSystems,
      certifications,
    },
  };
}

describe('CER-02 — enrolment acres and premium cap derive from covered-crop acres', () => {
  test('apply_certification refuses over-declared acres and derives the fee from covered acres', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      programs: {
        ...base.programs,
        baseAcres: { soybean: 16, cut_flowers: 24 },
      },
    };
    expect(certificationEligibleAcres(organicDefinition, state)).toBe(16);

    const overDeclared = invoke('apply_certification', state, {
      certification: 'organic',
      acres: 40,
      confirm: true,
    });
    expect(overDeclared.code).toBe('VALIDATION_ERROR');
    expect(overDeclared.state).toBe(state);
    expect(dataOf(overDeclared)['eligibleAcres']).toBe(16);

    const accepted = invoke('apply_certification', state, {
      certification: 'organic',
      confirm: true,
    });
    expect(accepted.code).toBe('OK');
    expect(dataOf(accepted)['feeCents']).toBe(48_000);
  });

  test('a harvested organic claim caps the premium on covered acres, not caller acres', () => {
    const base = buildStartingState(catalog);
    const clock = clockAt(3, 60);
    const app = createCertificationApplication({
      id: 'CERT-ORGANIC',
      definition: organicNoAudit,
      clock: clockAt(0, 1),
      acres: 40,
    });
    let certifications = { applications: [app] };
    for (const yearIndex of [0, 1, 2, 3]) {
      certifications = recordCertificationPractice(
        certifications,
        'CERT-ORGANIC',
        { fieldId: 'F-001', day: 10, yearIndex, kind: 'field_work' },
      );
    }
    const state: FarmState = {
      ...base,
      clock,
      programs: {
        ...base.programs,
        baseAcres: { soybean: 16, cut_flowers: 24 },
      },
      extendedSystems: {
        ...base.extendedSystems,
        certifications,
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [organicNoAudit],
      cropId: 'soybean',
      seed: SEED,
      clock,
      saleValueCents: 4_000_000,
      recordViolation,
    });
    expect(outcome.annualEligibleValueCents).toBe(
      16 * CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
    expect(outcome.premiumPct).toBeCloseTo(18 * (1_920_000 / 4_000_000), 6);
  });

  test('the fee follows the caller-chosen covered acres when supplied', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      programs: {
        ...base.programs,
        baseAcres: { soybean: 16, cut_flowers: 24 },
      },
    };
    const accepted = invoke('apply_certification', state, {
      certification: 'organic',
      acres: 10,
      confirm: true,
    });
    expect(accepted.code).toBe('OK');
    expect(dataOf(accepted)['feeCents']).toBe(30_000);
  });
});

describe('CER-07 — expected records agree with the completeness rule', () => {
  test('year 3 past the grace window requires four records for a start-year-0 organic claim', () => {
    const app = createCertificationApplication({
      id: 'CERT-ORGANIC',
      definition: organicDefinition,
      clock: clockAt(0, 1),
      acres: 40,
    });
    const lateYear3 = clockAt(3, 60);
    expect(
      certificationExpectedRecords(app, organicDefinition, lateYear3),
    ).toBe(4);
    expect(
      certificationRecordsComplete(app, organicDefinition, lateYear3),
    ).toBe(false);
  });

  test('filing four dated records flips completeness true', () => {
    const state = enrolledOrganic(clockAt(3, 60));
    const app = state.extendedSystems?.certifications?.applications[0];
    if (app === undefined) throw new Error('missing application');
    expect(
      certificationExpectedRecords(app, organicDefinition, state.clock),
    ).toBe(4);
    expect(
      certificationRecordsComplete(app, organicDefinition, state.clock),
    ).toBe(true);
  });

  test('a single record stays incomplete in year 3', () => {
    const state = enrolledOrganic(clockAt(3, 60), { filed: false });
    const app = state.extendedSystems?.certifications?.applications[0];
    if (app === undefined) throw new Error('missing application');
    const certifications = recordCertificationPractice(
      state.extendedSystems?.certifications,
      app.id,
      { fieldId: 'F-001', day: 10, yearIndex: 0, kind: 'field_work' },
    );
    const withOne = {
      ...state,
      extendedSystems: { ...state.extendedSystems, certifications },
    };
    const updated = withOne.extendedSystems?.certifications?.applications[0];
    if (updated === undefined) throw new Error('missing application');
    expect(
      certificationExpectedRecords(updated, organicDefinition, state.clock),
    ).toBe(4);
    expect(
      certificationRecordsComplete(updated, organicDefinition, state.clock),
    ).toBe(false);
  });
});

describe('CER-08 — next enabling tool agrees on every surface', () => {
  test('an applying organic claim points at get_certifications everywhere', () => {
    const state = enrolledOrganic(clockAt(0, 5), { filed: false });
    const row = (
      dataOf(invoke('get_certifications', state, {}))['certifications'] as
        | readonly Record<string, unknown>[]
        | undefined
    )?.[0];
    expect(row?.['status']).toBe('applying');
    expect(row?.['enablingTool']).toBe('get_certifications');

    const observation = buildObservation(state, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['status']).toBe('applying');
    expect(slice?.['enablingTool']).toBe('get_certifications');

    const requirements = (
      dataOf(invoke('get_nmp_status', state, {}))['requirements'] as
        | readonly { kind: string; enablingTool: string }[]
        | undefined
    )?.find((candidate) => candidate.kind.startsWith('certification:'));
    expect(requirements?.enablingTool).toBe('get_certifications');
  });

  test('a certified claim with incomplete records still points at log_certification_record', () => {
    const state = enrolledOrganic(clockAt(3, 60), { filed: false });
    const observation = buildObservation(state, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['status']).toBe('certified');
    expect(slice?.['enablingTool']).toBe('log_certification_record');
  });

  test('a suspended claim points at reinstate_certification', () => {
    const base = enrolledOrganic(clockAt(3, 60));
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: suspendCertification(
          base.extendedSystems?.certifications,
          'CERT-ORGANIC',
          base.clock,
        ),
      },
    };
    const observation = buildObservation(state, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['enablingTool']).toBe('reinstate_certification');
  });
});

describe('CER-09 — acres, fee and eligible-value cap are disclosed', () => {
  test('get_certifications and observation expose acres, fee, cap, used and remaining', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: clockAt(0, 5),
    };
    const applied = invoke('apply_certification', state, {
      certification: 'organic',
      confirm: true,
    });
    expect(applied.code).toBe('OK');
    const enrolled = applied.state;

    const row = (
      dataOf(invoke('get_certifications', enrolled, {}))['certifications'] as
        | readonly Record<string, unknown>[]
        | undefined
    )?.[0];
    expect(row?.['acres']).toBe(40);
    expect(row?.['feeCentsPaid']).toBe(120_000);
    expect(row?.['annualEligibleValueCents']).toBe(
      40 * CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
    expect(row?.['eligibleValueUsedCents']).toBe(0);
    expect(row?.['eligibleValueRemainingCents']).toBe(
      40 * CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );

    const observation = buildObservation(enrolled, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['acres']).toBe(40);
    expect(slice?.['feeCentsPaid']).toBe(120_000);
    expect(slice?.['annualEligibleValueCents']).toBe(
      40 * CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
    expect(slice?.['eligibleValueRemainingCents']).toBe(
      40 * CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
  });

  test('a sale consumes the disclosed eligible-value cap', () => {
    const state = enrolledOrganic(clockAt(3, 60));
    const saleState = {
      ...state,
      programs: {
        ...state.programs,
        baseAcres: { soybean: 40 },
      },
    };
    const outcome = resolveCertificationSale({
      state: saleState,
      definitions: [organicNoAudit],
      cropId: 'soybean',
      seed: SEED,
      clock: saleState.clock,
      saleValueCents: 1_000_000,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(18);
    const row = (
      dataOf(invoke('get_certifications', outcome.state, {}))[
        'certifications'
      ] as readonly Record<string, unknown>[] | undefined
    )?.[0];
    expect(row?.['eligibleValueUsedCents']).toBe(1_000_000);
    expect(row?.['eligibleValueRemainingCents']).toBe(
      40 * CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE - 1_000_000,
    );
  });
});

describe('CER-10 — duplicate dated evidence is rejected', () => {
  test('the engine rejects a duplicate record and recordCount only counts evidence', () => {
    const base = buildStartingState(catalog);
    const clock = clockAt(0, 5);
    let certifications = {
      applications: [
        createCertificationApplication({
          id: 'CERT-ORGANIC',
          definition: organicDefinition,
          clock,
          acres: 40,
        }),
      ],
    };
    // A bare call no longer inflates recordCount.
    const bare = recordCertificationPractice(certifications, 'CERT-ORGANIC');
    expect(bare.applications[0]?.recordCount).toBe(0);

    const evidence = {
      fieldId: base.fields[0]?.id ?? 'F-001',
      day: 3,
      yearIndex: 0,
      kind: 'field_work',
    };
    certifications = recordCertificationPractice(
      certifications,
      'CERT-ORGANIC',
      evidence,
    );
    expect(certifications.applications[0]?.recordCount).toBe(1);
    expect(() =>
      recordCertificationPractice(certifications, 'CERT-ORGANIC', evidence),
    ).toThrow(/duplicate/);
  });

  test('log_certification_record returns DUPLICATE_RECORD on the same corroborated work', () => {
    const initial = buildStartingState(catalog);
    const field = initial.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clock = clockAt(0, 10);
    const base: FarmState = {
      ...initial,
      clock,
      workOrders: [
        ...initial.workOrders,
        {
          ...initial.workOrders[0],
          id: 'WO-ORGANIC-EVIDENCE',
          fieldId: field.id,
          status: 'complete',
          dueDay: 5,
          dueYearIndex: 0,
          progressPct: 100,
        },
      ],
    };
    const applied = invoke('apply_certification', base, {
      certification: 'organic',
      confirm: true,
    });
    expect(applied.code).toBe('OK');
    const enrolled = applied.state;
    const args = {
      applicationId: 'CERT-0-10-1',
      fieldId: field.id,
      kind: 'field_work',
      day: 5,
      yearIndex: 0,
    };
    const first = invoke('log_certification_record', enrolled, args);
    expect(first.code).toBe('OK');
    expect(dataOf(first)['recordCount']).toBe(1);
    const second = invoke('log_certification_record', first.state, args);
    expect(second.code).toBe('DUPLICATE_RECORD');
    expect(second.state).toBe(first.state);
  });
});

describe('CER-11 — sale resolution reads the same definition list as enrolment', () => {
  test('a catalog without organic_transitional still pays the transitional premium', () => {
    const withoutTransitional = {
      ...catalog,
      certifications: {
        ...catalog.certifications,
        certifications: catalog.certifications.certifications.filter(
          (definition) => definition.id !== 'organic_transitional',
        ),
      },
    };
    const definitions = certificationDefinitionsFor({
      catalog: withoutTransitional,
    } as Parameters<typeof certificationDefinitionsFor>[0]);
    const transitional = definitions.find(
      (definition) => definition.id === 'organic_transitional',
    );
    expect(transitional?.premium_pct).toBe(9);

    const base = buildStartingState(catalog);
    const clock = clockAt(0, 60);
    let certifications = {
      applications: [
        createCertificationApplication({
          id: 'CERT-TRANS',
          definition: transitional as CertificationDefinition,
          clock: clockAt(0, 1),
          acres: 40,
        }),
      ],
    };
    for (const day of [1, 2]) {
      certifications = recordCertificationPractice(
        certifications,
        'CERT-TRANS',
        { fieldId: 'F-001', day, yearIndex: 0, kind: 'field_work' },
      );
    }
    const state: FarmState = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        certifications,
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: definitions.filter(
        (definition) => definition.id === 'organic_transitional',
      ),
      cropId: 'soybean',
      seed: SEED,
      clock,
      saleValueCents: 1_000_000,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(9);
  });

  test('the shipped catalog resolves organic and organic_transitional without duplicates', () => {
    const definitions = certificationsWithTransitional(
      catalog.certifications.certifications,
    );
    expect(
      definitions.filter((definition) => definition.id === 'organic').length,
    ).toBe(1);
    expect(
      definitions.filter(
        (definition) => definition.id === 'organic_transitional',
      ).length,
    ).toBe(1);
  });
});
