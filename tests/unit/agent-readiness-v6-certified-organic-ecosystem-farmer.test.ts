/** Regressions for the agent-readiness v6 certified-organic-ecosystem-farmer findings (COEF-01..COEF-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  auditCertificationsNight,
  type CertificationDefinition,
  certificationAuditWindowOpen,
  certificationRecordsComplete,
  certificationStatus,
  createCertificationApplication,
  ORGANIC_TRANSITIONAL_DEFINITION,
  recordCertificationPractice,
} from '../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../src/farmbench/engine/compliance.ts';
import {
  ecosystemEnrollmentGuards,
  ecosystemEnrollmentRecord,
  ecosystemEnrollmentRecordForSeason,
  ecosystemStackingConflict,
} from '../../src/farmbench/engine/ecosystem-markets.ts';
import { ecosystemProgramCatalogue } from '../../src/farmbench/engine/observe-views.ts';
import { visibleValidatedProfitOpportunities } from '../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertCertifications } from '../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { certificationDefinitionsFor } from '../../src/farmbench/tools/registry/certification.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-certified-organic-ecosystem-farmer]]
const catalog = await loadCatalogBundle();
const SEED = 'v6-certified-organic-ecosystem-farmer';
const FIELD_ID = 'F-001';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function clockAt(yearIndex: number, day: number) {
  return {
    yearIndex,
    day,
    phase: 'morning' as const,
    ticks: yearIndex * 1460 + day * 4,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
  context: { readonly catalog?: typeof catalog; readonly seed?: string } = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED, ...context });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/**
 * Adds a persisted PASS third-party inspection outcome on a field so a
 * `third_party` catalog program can verify.
 */
function withThirdPartyClearance(
  state: FarmState,
  fieldId = FIELD_ID,
): FarmState {
  const orderId = `WO-TP-${fieldId}`;
  const order = {
    id: orderId,
    operation: 'verify_field',
    fieldId,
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
  return {
    ...state,
    workOrders: [...state.workOrders, order],
    extendedSystems: {
      ...state.extendedSystems,
      verification: {
        ...(state.extendedSystems?.verification ?? {}),
        outcomes: [
          ...(state.extendedSystems?.verification?.outcomes ?? []),
          {
            key: `${orderId}:dig_check:${state.clock.yearIndex}:${state.clock.day}`,
            workOrderId: orderId,
            checkKind: 'dig_check' as const,
            finding: 'PASS' as const,
            reasons: [],
            reworkHours: 0,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          },
        ],
      },
    },
  };
}

function oneSeason(
  overrides: Partial<CertificationDefinition> = {},
): CertificationDefinition {
  return {
    ...ORGANIC_TRANSITIONAL_DEFINITION,
    ...overrides,
  };
}

function withApplication(
  state: FarmState,
  application: ReturnType<typeof createCertificationApplication>,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      certifications: {
        applications: [
          ...(state.extendedSystems?.certifications?.applications ?? []),
          application,
        ],
      },
    },
  };
}

function completedOrder(id: string, day: number) {
  const order = createWorkOrder({
    id,
    operation: 'plant',
    fieldId: FIELD_ID,
    acres: 1,
    plan: {
      passes: 1,
      distanceKm: 1,
      fieldEfficiency: 1,
      areaRateHaH: 1,
      areaRateAcH: 1,
      timeHours: 1,
    },
    dueDay: day,
    dueYearIndex: 0,
    createdTick: 0,
  });
  return { ...order, status: 'complete' as const, progressPct: 100 };
}

function withFieldLog(state: FarmState, action = 'plant'): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: [
        {
          id: `LOG-${action}`,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          phase: state.clock.phase,
          actor: 'agent',
          action,
          targetId: FIELD_ID,
          filedByAgent: true,
        },
      ],
    },
  };
}

describe('COEF-01 — annual audit waits for the record grace window', () => {
  test('positive: a fresh day-1 claim is not audited until the window opens', () => {
    const def = oneSeason({ audit_probability_pct: 100 });
    const application = createCertificationApplication({
      id: 'CERT-GRACE',
      definition: def,
      clock: clockAt(0, 1),
      acres: 40,
    });
    const state = withApplication(baseState(), application);
    expect(certificationAuditWindowOpen(application, def, clockAt(0, 1))).toBe(
      false,
    );
    expect(certificationAuditWindowOpen(application, def, clockAt(0, 3))).toBe(
      true,
    );
    const outcome = auditCertificationsNight({
      state,
      definitions: [def],
      seed: SEED,
      clock: state.clock,
      recordViolation,
    });
    expect(outcome.auditedApplicationIds).toEqual([]);
    expect(outcome.suspendedApplicationIds).toEqual([]);
    expect(
      outcome.state.programsState?.applications.some((entry) =>
        entry.startsWith('certification_audited:'),
      ),
    ).toBe(false);
  });

  test('negative: past the window without records the draw fires once and fines', () => {
    const def = oneSeason({ audit_probability_pct: 100 });
    const state = withApplication(
      baseState(),
      createCertificationApplication({
        id: 'CERT-LATE',
        definition: def,
        clock: clockAt(0, 1),
        acres: 40,
      }),
    );
    const clock = clockAt(0, 5);
    const later: FarmState = { ...state, clock };
    const outcome = auditCertificationsNight({
      state: later,
      definitions: [def],
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(outcome.suspendedApplicationIds).toContain('CERT-LATE');
    const finePosts = outcome.state.ledger.postings.filter((posting) =>
      posting.memo.includes('Certification fraud fine'),
    );
    expect(finePosts.length).toBe(1);
    expect(finePosts[0]?.entries[0]?.amountCents).toBe(50_000);
  });
});

describe('COEF-02 — certification record evidence cannot be double-counted', () => {
  test('positive: two distinct field operations satisfy the two-record gate', () => {
    const def = oneSeason();
    let state = withApplication(
      baseState(),
      createCertificationApplication({
        id: 'CERT-DISTINCT',
        definition: def,
        clock: clockAt(0, 1),
        acres: 40,
      }),
    );
    state = {
      ...state,
      clock: clockAt(0, 5),
      workOrders: [completedOrder('WO-1', 1), completedOrder('WO-2', 2)],
    };
    const first = invoke('log_certification_record', state, {
      applicationId: 'CERT-DISTINCT',
      fieldId: FIELD_ID,
      kind: 'plant',
      day: 1,
      yearIndex: 0,
    });
    expect(first.code).toBe('OK');
    const second = invoke('log_certification_record', first.state, {
      applicationId: 'CERT-DISTINCT',
      fieldId: FIELD_ID,
      kind: 'plant',
      day: 2,
      yearIndex: 0,
    });
    expect(second.code).toBe('OK');
    const application =
      second.state.extendedSystems?.certifications?.applications[0];
    if (application === undefined) throw new Error('missing application');
    expect(certificationRecordsComplete(application, def, clockAt(0, 5))).toBe(
      true,
    );
  });

  test('negative: re-filing one work order is refused and stays incomplete', () => {
    const def = oneSeason();
    let state = withApplication(
      baseState(),
      createCertificationApplication({
        id: 'CERT-DUP',
        definition: def,
        clock: clockAt(0, 1),
        acres: 40,
      }),
    );
    state = {
      ...state,
      clock: clockAt(0, 5),
      workOrders: [completedOrder('WO-1', 1)],
    };
    const first = invoke('log_certification_record', state, {
      applicationId: 'CERT-DUP',
      fieldId: FIELD_ID,
      kind: 'plant',
      day: 1,
      yearIndex: 0,
    });
    expect(first.code).toBe('OK');
    const second = invoke('log_certification_record', first.state, {
      applicationId: 'CERT-DUP',
      fieldId: FIELD_ID,
      kind: 'plant',
      day: 1,
      yearIndex: 0,
    });
    expect(second.code).toBe('DUPLICATE_RECORD');
    expect(second.state).toBe(first.state);
    const application =
      second.state.extendedSystems?.certifications?.applications[0];
    if (application === undefined) throw new Error('missing application');
    expect(certificationRecordsComplete(application, def, clockAt(0, 5))).toBe(
      false,
    );
  });

  test('invariant: duplicated dated records fail assertCertifications', () => {
    const def = oneSeason();
    const state = withApplication(
      baseState(),
      createCertificationApplication({
        id: 'CERT-INV',
        definition: def,
        clock: clockAt(0, 1),
        acres: 40,
      }),
    );
    const withRecords = recordCertificationPractice(
      state.extendedSystems?.certifications,
      'CERT-INV',
      { fieldId: FIELD_ID, kind: 'plant', day: 1, yearIndex: 0 },
    );
    const duplicated = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: {
          applications: withRecords.applications.map((application) => ({
            ...application,
            records: [
              { fieldId: FIELD_ID, kind: 'plant', day: 1, yearIndex: 0 },
              { fieldId: FIELD_ID, kind: 'plant', day: 1, yearIndex: 0 },
            ],
          })),
        },
      },
    };
    expect(() => assertCertifications(duplicated)).toThrow();
  });
});

describe('COEF-03 — ecosystem guards respect multi-year contract coverage', () => {
  const water3Year = ecosystemEnrollmentRecord({
    id: 'ECO-MULTI',
    program: catalog.ecosystemMarkets.programs.find(
      (program) => program.id === 'eco-water-quality',
    )!,
    fieldId: FIELD_ID,
    cropId: 'corn',
    practice: 'nutrient_management',
    acres: 40,
    yearIndex: 0,
    day: 1,
  });

  test('positive: a 3-year enrollment blocks another program on the same field in year 1', () => {
    expect(water3Year.endsYearIndex).toBe(3);
    expect(ecosystemStackingConflict([water3Year], FIELD_ID, 1)).toBeDefined();
    const guards = ecosystemEnrollmentGuards(
      [water3Year],
      'eco-biodiversity',
      FIELD_ID,
      1,
    );
    expect(guards.ok).toBe(false);
    if (!guards.ok) expect(guards.code).toBe('PROGRAM_CONFLICT');
  });

  test('negative: a one-season enrollment expires and releases the field in year 1', () => {
    const season = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-SEASON',
      program: catalog.ecosystemMarkets.programs.find(
        (program) => program.id === 'eco-carbon-cover',
      )!,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: 0,
      day: 1,
    });
    expect(season.endsYearIndex).toBe(0);
    expect(ecosystemStackingConflict([season], FIELD_ID, 1)).toBeUndefined();
    expect(
      ecosystemEnrollmentGuards([season], 'eco-biodiversity', FIELD_ID, 1).ok,
    ).toBe(true);
  });
});

describe('COEF-04 — annual enrollment rejects forged acres and missing practice', () => {
  test('negative: acres over the field are refused before any fee or record', () => {
    const state = withFieldLog(baseState());
    const result = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 100,
    });
    expect(result.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    const data = dataOf(result);
    expect(data['reasons']).toContain('acres_exceed_field');
    expect(result.state).toBe(state);
  });

  test('positive: eligible acres with corroborated practice enroll and verify', () => {
    const state = withFieldLog(baseState());
    const enrolled = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const record = dataOf(enrolled)['record'] as { id: string };
    expect(record.id).toBeTruthy();
  });
});

describe('COEF-05 — malformed verification does not latch a paid enrollment', () => {
  test('negative: a wrong field id leaves the record retryable and then verifies', () => {
    const state = withFieldLog(baseState());
    const enrolled = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const recordId = (dataOf(enrolled)['record'] as { id: string }).id;
    const wrong = invoke('verify_ecosystem_credits', enrolled.state, {
      recordId,
      fieldId: 'F-999',
      loggedActions: ['plant'],
      practice: 'cover_crop',
    });
    expect(wrong.code).toBe('REJECTED');
    const stored = wrong.state.ecosystemMarkets?.records?.find(
      (candidate) => candidate.id === recordId,
    );
    expect(stored?.status).toBe('enrolled');
    expect(stored?.lastVerificationYearIndex).toBeUndefined();
    const fixed = invoke(
      'verify_ecosystem_credits',
      withThirdPartyClearance(wrong.state, FIELD_ID),
      {
        recordId,
        fieldId: FIELD_ID,
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
    );
    expect(fixed.code).toBe('OK');
    const verified = fixed.state.ecosystemMarkets?.records?.find(
      (candidate) => candidate.id === recordId,
    );
    expect(verified?.status).toBe('verified');
  });
});

describe('COEF-06 — ecosystem program catalogue is reachable', () => {
  test('positive: get_ecosystem_markets publishes programs and both enabling tools', () => {
    const result = invoke('get_ecosystem_markets', baseState());
    expect(result.code).toBe('OK');
    const programs = dataOf(result)['availablePrograms'] as {
      id: string;
      enablingTool: string;
      seasonEnablingTool: string;
      seasonContractYears: number;
      eligibleCropIds: readonly string[];
    }[];
    expect(programs.length).toBeGreaterThanOrEqual(3);
    for (const program of programs) {
      expect(program.seasonContractYears).toBe(1);
      expect(findTool(program.enablingTool)).toBeDefined();
      expect(findTool(program.seasonEnablingTool)).toBeDefined();
    }
    const observationPrograms = ecosystemProgramCatalogue();
    expect(observationPrograms[0]?.seasonEnablingTool).toBe(
      'enroll_ecosystem_market_season',
    );
  });
});

describe('COEF-07 — profit levers expose onboarding actions', () => {
  test('positive: fresh levers include certification and season enrollment', () => {
    const levers = visibleValidatedProfitOpportunities(baseState());
    const ids = levers.map((lever) => lever.id);
    expect(ids).toContain('apply_certification');
    expect(ids).toContain('enroll_ecosystem_market_season');
    for (const lever of levers) {
      expect(findTool(lever.tool)).toBeDefined();
    }
  });

  test('negative: after enrollment the enroll lever disappears and verify appears', () => {
    const state = withFieldLog(baseState());
    const enrolled = invoke('enroll_ecosystem_market_season', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const ids = visibleValidatedProfitOpportunities(enrolled.state).map(
      (lever) => lever.id,
    );
    expect(ids).not.toContain('enroll_ecosystem_market_season');
    expect(ids).toContain('verify_ecosystem_credits');
  });
});

describe('COEF-08 — certification expiry is produced and renewable', () => {
  test('positive: a certified claim expires one year after certification', () => {
    const def = oneSeason();
    const application = createCertificationApplication({
      id: 'CERT-EXP',
      definition: def,
      clock: clockAt(0, 100),
      acres: 40,
    });
    expect(application.expiresAt).toBeDefined();
    expect(certificationStatus(application, def, clockAt(1, 99))).toBe(
      'certified',
    );
    expect(certificationStatus(application, def, clockAt(1, 100))).toBe(
      'expired',
    );
  });

  test('negative: an expired claim can be re-enrolled through apply_certification', () => {
    const def = oneSeason();
    const expired = createCertificationApplication({
      id: 'CERT-RENEW',
      definition: def,
      clock: clockAt(0, 1),
      acres: 40,
    });
    const state: FarmState = {
      ...baseState(),
      clock: clockAt(1, 2),
      extendedSystems: {
        ...baseState().extendedSystems,
        certifications: { applications: [expired] },
      },
    };
    expect(certificationStatus(expired, def, state.clock)).toBe('expired');
    const result = invoke('apply_certification', state, {
      certification: 'organic_transitional',
      acres: 40,
    });
    expect(result.code).toBe('OK');
  });
});

describe('COEF-09 — certification compliance requirements clear when healthy', () => {
  function withCertAndClock(
    records: readonly {
      fieldId: string;
      kind: string;
      day: number;
      yearIndex: number;
    }[],
    status: 'certified' | 'suspended',
  ): FarmState {
    const def = oneSeason();
    const application = {
      ...createCertificationApplication({
        id: 'CERT-REQ',
        definition: def,
        clock: clockAt(0, 1),
        acres: 40,
      }),
      status,
      ...(status === 'suspended'
        ? { suspendedUntilDay: 200, suspendedUntilYearIndex: 1 }
        : {}),
      records,
      recordCount: records.length,
    };
    return {
      ...baseState(),
      clock: clockAt(0, 5),
      extendedSystems: {
        ...baseState().extendedSystems,
        certifications: { applications: [application] },
      },
    };
  }

  test('positive: a complete certified claim produces no obligation row', () => {
    const state = withCertAndClock(
      [
        { fieldId: FIELD_ID, kind: 'plant', day: 1, yearIndex: 0 },
        { fieldId: FIELD_ID, kind: 'plant', day: 2, yearIndex: 0 },
      ],
      'certified',
    );
    const result = invoke('get_nmp_status', state);
    const requirements = dataOf(result)['requirements'] as {
      kind: string;
    }[];
    expect(
      requirements.some((row) => row.kind.startsWith('certification:')),
    ).toBe(false);
  });

  test('negative: a suspended claim reports reinstatement, an incomplete certified one reports records', () => {
    const suspended = invoke(
      'get_nmp_status',
      withCertAndClock([], 'suspended'),
    );
    const suspendedRow = (
      dataOf(suspended)['requirements'] as {
        kind: string;
        enablingTool: string;
      }[]
    ).find((row) => row.kind.startsWith('certification:'));
    expect(suspendedRow?.enablingTool).toBe('reinstate_certification');

    const incomplete = invoke(
      'get_nmp_status',
      withCertAndClock([], 'certified'),
    );
    const incompleteRow = (
      dataOf(incomplete)['requirements'] as {
        kind: string;
        status: string;
        enablingTool: string;
      }[]
    ).find((row) => row.kind.startsWith('certification:'));
    expect(incompleteRow?.enablingTool).toBe('log_certification_record');
    expect(incompleteRow?.status).toBe('certified');
  });
});

describe('COEF-10 — sale and enrollment share one certification definition list', () => {
  test('positive: a catalog without organic_transitional still exposes the 9% fallback', () => {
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
    const fallback = definitions.find(
      (definition) => definition.id === 'organic_transitional',
    );
    expect(fallback?.premium_pct).toBe(9);
  });

  test('negative: a catalog that supplies its own definition is not duplicated', () => {
    const definitions = certificationDefinitionsFor({ catalog } as Parameters<
      typeof certificationDefinitionsFor
    >[0]);
    expect(
      definitions.filter(
        (definition) => definition.id === 'organic_transitional',
      ).length,
    ).toBe(1);
  });
});

describe('COEF-11 — apply_grant rejects unknown program ids', () => {
  test('negative: an unknown id returns VALIDATION_ERROR and appends nothing', () => {
    const state = baseState();
    const result = invoke('apply_grant', state, {
      programId: 'made_up_program',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
    expect(
      (dataOf(result)['knownPrograms'] as readonly string[]).includes('eqip'),
    ).toBe(true);
  });

  test('positive: eqip still routes to the cost-share path', () => {
    const result = invoke('apply_grant', baseState(), {
      programId: 'eqip',
      fieldId: FIELD_ID,
      practice: 'cover_crop',
      acres: 10,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(String(dataOf(result)['reason'])).toContain('EQIP');
  });
});
