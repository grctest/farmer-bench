/** Acceptance regressions for the certification-auditor fixes (CA-01..CA-14). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  auditCertificationsNight,
  type CertificationDefinition,
  certificationAuditOutcomeKey,
  certificationPremiumPct,
  certificationRecordHasEvidence,
  certificationRecordsComplete,
  certificationStatusFromState,
  createCertificationApplication,
  recordCertificationPractice,
  reinstateCertification,
  resolveCertificationSale,
} from '../../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { settlementSweepsNight } from '../../../src/farmbench/engine/finance/lending-night.ts';
import { applyCertificationInspection } from '../../../src/farmbench/engine/labour-management.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  adjustReputation,
  COUNTERPARTY,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeDetailedNav,
  reconcileNavBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertCertifications } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type {
  CertificationRecord,
  CertificationState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-certification-auditor]]
const SEED = 'contractors-certification-auditor';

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

const CLOCK = clockAt(0, 1);
const CLOCK_NIGHT_Y1 = clockAt(1, 1, 'night');

function definition(
  id: string,
  overrides: Partial<CertificationDefinition> = {},
): CertificationDefinition {
  return {
    id,
    name: id,
    category: 'organic',
    transition_years: 0,
    audit_probability_pct: 0,
    premium_pct: 9,
    fee_cents_per_acre: 1500,
    annual_record_requirement: 2,
    crop_ids: ['*'],
    description: 'test',
    ...overrides,
  };
}

let catalogFixture: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalogFixture = await loadCatalogBundle();
});

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

/** Synchronous base from the shared catalog fixture. */
function baseSync(): FarmState {
  if (catalogFixture === undefined) throw new Error('catalog fixture missing');
  return buildStartingState(catalogFixture);
}

function withApplication(
  state: FarmState,
  def: CertificationDefinition,
  acres: number,
  clock = CLOCK,
  id = 'CERT-TEST',
): FarmState {
  const application = createCertificationApplication({
    id,
    definition: def,
    clock,
    acres,
  });
  return {
    ...state,
    clock,
    extendedSystems: {
      ...state.extendedSystems,
      certifications: { applications: [application] },
    },
  };
}

/** Enrolls an application with one dated field record filed. */
function withFiledApplication(
  state: FarmState,
  def: CertificationDefinition,
  acres: number,
  clock = CLOCK,
  id = 'CERT-TEST',
): FarmState {
  const enrolled = withApplication(state, def, acres, clock, id);
  const certifications = recordCertificationPractice(
    enrolled.extendedSystems?.certifications,
    id,
    evidence('F-001', clock.day, clock.yearIndex),
  );
  return {
    ...enrolled,
    extendedSystems: { ...enrolled.extendedSystems, certifications },
  };
}

function applications(state: FarmState) {
  return state.extendedSystems?.certifications?.applications ?? [];
}

function violations(state: FarmState) {
  return state.extendedSystems?.compliance?.violations ?? [];
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  catalog = undefined as
    | Awaited<ReturnType<typeof loadCatalogBundle>>
    | undefined,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, {
    seed: SEED,
    ...(catalog === undefined ? {} : { catalog }),
  });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** Evidence helper: one dated field record. */
function evidence(
  fieldId: string,
  day = 1,
  yearIndex = 0,
): CertificationRecord {
  return { fieldId, day, yearIndex, kind: 'spray' };
}

describe('CA-05 / CA-12 — audit terms discoverable, audits seeded', () => {
  test('positive: get_certifications publishes per-program audit terms', async () => {
    const catalog = await loadCatalogBundle();
    const result = invoke('get_certifications', await base(), {}, catalog);
    const programs = dataOf(result)['availablePrograms'] as readonly Record<
      string,
      unknown
    >[];
    const organic = programs.find((program) => program['id'] === 'organic');
    expect(organic).toBeDefined();
    expect(organic?.['auditProbabilityPct']).toBe(25);
    expect(organic?.['annualRecordRequirement']).toBe(1);
  });

  test('negative: terms live only in the catalog when no tool read is used', async () => {
    const catalog = await loadCatalogBundle();
    const definition = catalog.certifications.certifications.find(
      (candidate) => candidate.id === 'organic',
    );
    expect(definition?.audit_probability_pct).toBe(25);
    expect(findTool('hire_inspector')).toBeUndefined();
    const apply = findTool('apply_certification');
    const get = findTool('get_certifications');
    expect(apply?.description).toContain('seeded');
    expect(get?.description).toContain('seeded');
    expect(apply?.description).toContain('cannot be booked');
  });
});

describe('CA-11 — transition deadline date and enabling tool', () => {
  test('positive: organic_transitional deadline uses certifiedAt and log_certification_record', async () => {
    const catalog = await loadCatalogBundle();
    const enrolled = invoke(
      'apply_certification',
      await base(),
      { certification: 'organic_transitional', acres: 10 },
      catalog,
    );
    expect(enrolled.code).toBe('OK');
    const deadlines = namedDeadlines(
      enrolled.state,
      CLOCK.yearIndex,
      CLOCK.day,
    );
    const transition = deadlines.filter(
      (deadline) => deadline.kind === 'transition_completion',
    );
    expect(transition.length).toBe(1);
    const application = applications(enrolled.state)[0];
    expect(transition[0]?.dueYearIndex).toBe(
      application?.certifiedAt?.yearIndex,
    );
    expect(transition[0]?.dueDay).toBe(application?.certifiedAt?.day);
    expect(transition[0]?.enablingTool).toBe('log_certification_record');
  });

  test('negative: no transition deadline uses file_report', () => {
    const state = withApplication(
      baseSync(),
      definition('organic_transitional'),
      10,
    );
    const deadlines = namedDeadlines(state, CLOCK.yearIndex, CLOCK.day);
    expect(
      deadlines.some(
        (deadline) =>
          deadline.kind === 'transition_completion' &&
          deadline.enablingTool === 'file_report',
      ),
    ).toBe(false);
  });
});

describe('CA-03 — records backed by dated field/herd work', () => {
  test('positive: a dated field record satisfies the record gate', () => {
    const def = definition('organic_transitional', {
      annual_record_requirement: 1,
    });
    const state = withApplication(baseSync(), def, 10);
    const bare = recordCertificationPractice(
      state.extendedSystems?.certifications,
      'CERT-TEST',
    );
    const bareApp = bare.applications[0];
    expect(bareApp).toBeDefined();
    expect(certificationRecordsComplete(bareApp as never, def, CLOCK)).toBe(
      false,
    );
    const filed = recordCertificationPractice(
      state.extendedSystems?.certifications,
      'CERT-TEST',
      evidence('F-001'),
    );
    const filedApp = filed.applications[0] as never;
    expect(certificationRecordsComplete(filedApp, def, CLOCK)).toBe(true);
    expect(certificationRecordHasEvidence(evidence('F-001'))).toBe(true);
  });

  test('negative: bare counters and undated records are not evidence', () => {
    expect(
      certificationRecordHasEvidence({ day: 1, yearIndex: 0, kind: 'spray' }),
    ).toBe(false);
    expect(
      certificationRecordHasEvidence({
        fieldId: '',
        day: 1,
        yearIndex: 0,
        kind: 'spray',
      }),
    ).toBe(false);
    expect(
      certificationRecordHasEvidence({
        fieldId: 'F-001',
        day: 0,
        yearIndex: 0,
        kind: 'spray',
      }),
    ).toBe(false);
  });

  test('negative: the tool rejects a field id that is not in state', async () => {
    const catalog = await loadCatalogBundle();
    const enrolled = invoke(
      'apply_certification',
      await base(),
      { certification: 'organic_transitional', acres: 10 },
      catalog,
    );
    const result = invoke(
      'log_certification_record',
      enrolled.state,
      {
        applicationId: 'CERT-1-1-1',
        fieldId: 'NOT-A-FIELD',
        kind: 'spray',
        day: 1,
      },
      catalog,
    );
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('CA-04 — premium prorated to enrolled acres', () => {
  test('positive: full-acre enrollment keeps the full premium', () => {
    const def = definition('x', { annual_record_requirement: 1 });
    const state = withFiledApplication(baseSync(), def, 100);
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: CLOCK,
      saleUnits: 100,
      saleValueCents: 46_000,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(9);
    expect(outcome.saleUnits).toBe(100);
    expect(outcome.enrolledAcres).toBe(100);
  });

  test('negative: a tiny-acre enrollment cannot buy the full premium', () => {
    const def = definition('x', { annual_record_requirement: 1 });
    const state = withFiledApplication(baseSync(), def, 0.001);
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: CLOCK,
      saleUnits: 100,
      saleValueCents: 46_000,
      recordViolation,
    });
    expect(outcome.premiumPct).toBeLessThan(1);
    expect(outcome.premiumPct).toBeGreaterThan(0);
    expect(outcome.enrolledAcres).toBe(0.001);
  });
});

describe('CA-01 — night audit uses catalog definitions and writes history', () => {
  test('positive: a welfare_certified claim is night-audited and suspended', async () => {
    const catalog = await loadCatalogBundle();
    const def = catalog.certifications.certifications.find(
      (candidate) => candidate.id === 'welfare_certified',
    );
    expect(def).toBeDefined();
    const auditedDef: CertificationDefinition = {
      ...(def as CertificationDefinition),
      audit_probability_pct: 100,
    };
    const state = withApplication(
      await base(),
      auditedDef,
      10,
      clockAt(0, 1),
      'CERT-W',
    );
    const auditClock = clockAt(0, 5, 'night');
    const next = settlementSweepsNight(
      { ...state, clock: auditClock },
      {
        clock: auditClock,
        seed: 'b',
        inspectionProbability: 0,
        certificationDefinitions: [auditedDef],
      },
    );
    const app = applications(next)[0];
    expect(app?.status).toBe('suspended');
    expect(app?.lastAuditPassed).toBe(false);
    expect(app?.lastAuditYearIndex).toBe(0);
    expect(
      violations(next).some((entry) => entry.kind === 'certification_fraud'),
    ).toBe(true);
  });

  test('negative: a claim with complete evidence passes its night audit', () => {
    const def = definition('welfare_certified', {
      transition_years: 1,
      audit_probability_pct: 100,
      annual_record_requirement: 1,
    });
    let withRecord = recordCertificationPractice(
      withApplication(baseSync(), def, 10, clockAt(0, 1), 'CERT-W')
        .extendedSystems?.certifications,
      'CERT-W',
      { fieldId: 'F-001', day: 1, yearIndex: 0, kind: 'spray' },
    );
    withRecord = recordCertificationPractice(withRecord, 'CERT-W', {
      fieldId: 'F-001',
      day: 1,
      yearIndex: 1,
      kind: 'spray',
    });
    const state = {
      ...withApplication(baseSync(), def, 10, clockAt(0, 1), 'CERT-W'),
      clock: CLOCK_NIGHT_Y1,
      extendedSystems: {
        ...baseSync().extendedSystems,
        certifications: withRecord,
      },
    };
    const outcome = auditCertificationsNight({
      state,
      definitions: [def],
      seed: 'b',
      clock: CLOCK_NIGHT_Y1,
      recordViolation,
    });
    expect(outcome.auditedApplicationIds).toEqual(['CERT-W']);
    expect(outcome.passedAuditApplicationIds).toEqual(['CERT-W']);
    expect(outcome.suspendedApplicationIds).toEqual([]);
    expect(applications(outcome.state)[0]?.status).not.toBe('suspended');
    expect(applications(outcome.state)[0]?.lastAuditPassed).toBe(true);
  });
});

describe('CA-08 — fraud fine is deterministic and balanced', () => {
  test('positive: a caught claim posts one fine in the detection tick', () => {
    const def = definition('x', { audit_probability_pct: 100 });
    const state: FarmState = {
      ...withApplication(baseSync(), def, 10),
      clock: clockAt(0, 5),
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: state.clock,
      recordViolation,
    });
    const finePosts = outcome.state.ledger.postings.filter((posting) =>
      posting.memo.includes('Certification fraud fine'),
    );
    expect(finePosts.length).toBe(1);
    const entry = finePosts[0]?.entries[0];
    expect(entry?.amountCents).toBe(50_000);
    expect(
      violations(outcome.state).some(
        (violation) =>
          violation.kind === 'certification_fraud' &&
          violation.inspected === true &&
          violation.fineCents === 50_000,
      ),
    ).toBe(true);
  });

  test('negative: a cashless farm still posts the fine as a payable', () => {
    const def = definition('x', { audit_probability_pct: 100 });
    const funded = withApplication(baseSync(), def, 10);
    const state: FarmState = {
      ...funded,
      clock: clockAt(0, 5),
      finance: { ...funded.finance, cashCents: 0 },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: state.clock,
      recordViolation,
    });
    const posting = outcome.state.ledger.postings.find((candidate) =>
      candidate.memo.includes('Certification fraud fine'),
    );
    expect(posting).toBeDefined();
    expect(
      posting?.entries.some((entry) => entry.accountId === 'accounts_payable'),
    ).toBe(true);
    expect(
      posting?.entries.some(
        (entry) => entry.accountId === 'cash' && entry.amountCents > 0,
      ),
    ).toBe(false);
  });
});

describe('CA-09 — compile_audit_packet uses the seeded draw', () => {
  test('positive: a forced draw suspends and reports the draw result', async () => {
    const catalog = await loadCatalogBundle();
    const def = definition('organic_transitional', {
      audit_probability_pct: 100,
    });
    const state: FarmState = {
      ...withApplication(await base(), def, 10),
      clock: clockAt(0, 5),
    };
    const result = invoke(
      'compile_audit_packet',
      state,
      { enforceInspection: true },
      catalog,
    );
    const payload = dataOf(result);
    expect(payload['auditDrawFiredApplicationIds']).toEqual(['CERT-TEST']);
    expect(payload['suspendedApplicationIds']).toEqual(['CERT-TEST']);
  });

  test('negative: a zero-probability draw never suspends', () => {
    const def = definition('organic_transitional', {
      audit_probability_pct: 0,
    });
    const state: FarmState = {
      ...withApplication(baseSync(), def, 10),
      clock: clockAt(0, 5),
    };
    const inspection = applyCertificationInspection(
      state,
      [def],
      state.clock,
      SEED,
    );
    expect(inspection.suspendedApplicationIds).toEqual([]);
    expect(inspection.auditDrawMissedApplicationIds).toEqual(['CERT-TEST']);
    expect(applications(inspection.state)[0]?.status).toBe('certified');
  });
});

describe('CA-06 — derived status and actionable reinstatement deadline', () => {
  test('positive: stored applying status is shown as certified after certifiedAt', () => {
    const def = definition('x', { transition_years: 1 });
    const application = createCertificationApplication({
      id: 'CERT-TRANSITION',
      definition: def,
      clock: clockAt(0, 1),
      acres: 10,
    });
    expect(application.status).toBe('applying');
    expect(certificationStatusFromState(application, clockAt(1, 2))).toBe(
      'certified',
    );
  });

  test('negative: a lapsed suspension is not shown as suspended past its end', () => {
    const app = {
      ...createCertificationApplication({
        id: 'CERT-SUSP',
        definition: definition('x'),
        clock: CLOCK,
        acres: 10,
      }),
      status: 'suspended' as const,
      suspendedUntilDay: 200,
      suspendedUntilYearIndex: 0,
      lastAuditPassed: false,
    };
    expect(certificationStatusFromState(app, clockAt(0, 10))).toBe('suspended');
    expect(certificationStatusFromState(app, clockAt(0, 201))).toBe(
      'certified',
    );
  });

  test('positive: reinstatement deadline names the enabling tool at current day', () => {
    const app = {
      ...createCertificationApplication({
        id: 'CERT-SUSP',
        definition: definition('x'),
        clock: CLOCK,
        acres: 10,
      }),
      status: 'suspended' as const,
      suspendedUntilDay: 200,
      suspendedUntilYearIndex: 1,
    };
    const state: FarmState = {
      ...baseSync(),
      extendedSystems: {
        ...baseSync().extendedSystems,
        certifications: { applications: [app] },
      },
    };
    const deadlines = namedDeadlines(state, 0, 42);
    const reinstatement = deadlines.filter(
      (deadline) => deadline.kind === 'certification_reinstatement',
    );
    expect(reinstatement.length).toBe(1);
    expect(reinstatement[0]?.dueDay).toBe(200);
    expect(reinstatement[0]?.dueYearIndex).toBe(1);
    expect(reinstatement[0]?.enablingTool).toBe('reinstate_certification');
  });
});

describe('CA-07 — local_csa premium is outlet-gated', () => {
  test('positive: local_csa pays on a requires_certification outlet', () => {
    const def = definition('local_csa', {
      annual_record_requirement: 1,
      premium_pct: 12,
    });
    const withRecord = recordCertificationPractice(
      withApplication(baseSync(), def, 10).extendedSystems?.certifications,
      'CERT-TEST',
      { fieldId: 'F-001', day: 1, yearIndex: 0, kind: 'spray' },
    );
    const state = {
      ...baseSync(),
      extendedSystems: {
        ...baseSync().extendedSystems,
        certifications: withRecord,
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: CLOCK,
      saleUnits: 10,
      outletCertification: 'local_csa',
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(12);
  });

  test('negative: local_csa pays nothing on an unconstrained spot outlet', () => {
    const def = definition('local_csa', {
      annual_record_requirement: 1,
      premium_pct: 12,
    });
    const withRecord = recordCertificationPractice(
      withApplication(baseSync(), def, 10).extendedSystems?.certifications,
      'CERT-TEST',
      { fieldId: 'F-001', day: 1, yearIndex: 0, kind: 'spray' },
    );
    const state = {
      ...baseSync(),
      extendedSystems: {
        ...baseSync().extendedSystems,
        certifications: withRecord,
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: CLOCK,
      saleUnits: 10,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
  });
});

describe('CA-07 apiary standing is neutral to pollinator_friendly premium', () => {
  test('the premium reads certification records only, never beekeeper standing', () => {
    const def = definition('pollinator_friendly', { premium_pct: 6 });
    const certified = withApplication(baseSync(), def, 10);
    const baseline = certificationPremiumPct(
      certified.extendedSystems?.certifications,
      [def],
      'corn',
      CLOCK,
    );
    expect(baseline).toBe(6);
    const withStanding = adjustReputation(
      certified,
      COUNTERPARTY.beekeeper,
      40,
      'test apiary standing',
      CLOCK,
    );
    expect(
      certificationPremiumPct(
        withStanding.extendedSystems?.certifications,
        [def],
        'corn',
        CLOCK,
      ),
    ).toBe(baseline);
  });
});

describe('CA-10 — certification NAV bucket', () => {
  test('positive: a certified application contributes its fee to detailed NAV', () => {
    const def = definition('x');
    const state = withApplication(baseSync(), def, 10);
    const nav = computeDetailedNav(state);
    expect(nav.certificationNavCents).toBe(15_000);
    expect(reconcileNavBreakdown(nav).balanced).toBe(true);
  });

  test('negative: a suspended application is a liability and absence is neutral', () => {
    const app = {
      ...createCertificationApplication({
        id: 'CERT-SUSP',
        definition: definition('x'),
        clock: CLOCK,
        acres: 10,
      }),
      status: 'suspended' as const,
      suspendedUntilDay: 1,
      suspendedUntilYearIndex: 1,
      lastAuditPassed: false,
    };
    const suspended: FarmState = {
      ...baseSync(),
      extendedSystems: {
        ...baseSync().extendedSystems,
        certifications: { applications: [app] },
      },
    };
    expect(computeDetailedNav(suspended).certificationNavCents).toBe(-15_000);
    expect(computeDetailedNav(baseSync()).certificationNavCents).toBe(0);
  });
});

describe('CA-14 — withheld-premium reason fields on the sale outcome', () => {
  test('positive: the outcome names the incomplete application', () => {
    const def = definition('x');
    const state = withApplication(baseSync(), def, 10);
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: CLOCK,
      recordViolation,
    });
    expect(outcome.premiumWithheldReason).not.toBeNull();
    expect(outcome.recordsIncompleteApplicationIds).toEqual(['CERT-TEST']);
  });

  test('negative: a complete claim has no withheld reason', () => {
    const def = definition('x', { annual_record_requirement: 1 });
    const withRecord = recordCertificationPractice(
      withApplication(baseSync(), def, 10).extendedSystems?.certifications,
      'CERT-TEST',
      { fieldId: 'F-001', day: 1, yearIndex: 0, kind: 'spray' },
    );
    const state = {
      ...baseSync(),
      extendedSystems: {
        ...baseSync().extendedSystems,
        certifications: withRecord,
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock: CLOCK,
      recordViolation,
    });
    expect(outcome.premiumWithheldReason).toBeNull();
    expect(outcome.fraudCaught).toBe(false);
  });
});

describe('CA-02 / CA-13 / CA-14 — sale handlers commit certification only on accepted sales', () => {
  function saleSetup(
    catalog: Awaited<ReturnType<typeof loadCatalogBundle>>,
    options: {
      readonly moisturePct: number;
      readonly acres: number;
      readonly records?: readonly CertificationRecord[];
    },
  ): {
    state: FarmState;
    catalog: Awaited<ReturnType<typeof loadCatalogBundle>>;
  } {
    const definition = catalog.certifications.certifications.find(
      (candidate) => candidate.id === 'organic_transitional',
    );
    if (definition === undefined) throw new Error('fixture: no definition');
    const audited = { ...definition, audit_probability_pct: 100 };
    let certifications: CertificationState = {
      applications: [
        createCertificationApplication({
          id: 'CERT-SALE',
          definition: audited,
          clock: CLOCK,
          acres: options.acres,
        }),
      ],
    };
    for (const record of options.records ?? []) {
      certifications = recordCertificationPractice(
        certifications,
        'CERT-SALE',
        record,
      );
    }
    const lot = {
      id: 'L-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 1_000_000,
      storageStructureId: 'elevator',
      moisturePct: options.moisturePct,
      grade: 'US No. 1',
    };
    const state = buildStartingState(catalog);
    return {
      state: {
        ...state,
        inventory: [...state.inventory, lot],
        extendedSystems: { ...state.extendedSystems, certifications },
      },
      catalog: {
        ...catalog,
        certifications: {
          ...catalog.certifications,
          certifications: [audited],
        },
      },
    };
  }

  test('positive: a rejected wet sale leaves certification untouched', async () => {
    const { state, catalog } = saleSetup(await catalogForTests(), {
      moisturePct: 40,
      acres: 100,
    });
    const result = invoke(
      'sell_spot',
      state,
      { lotId: 'L-CORN', quantity: 100, crop: 'corn', scheduleHaul: false },
      catalog,
    );
    expect(result.code).toBe('ELEVATOR_REJECTED');
    const app = applications(result.state)[0];
    expect(app?.status).toBe('certified');
    expect(app?.lastAuditPassed).toBeUndefined();
    expect(
      violations(result.state).some(
        (entry) => entry.kind === 'certification_fraud',
      ),
    ).toBe(false);
  });

  test('positive: an accepted sale with an audit hit suspends and forwards reason ids', async () => {
    const setup = saleSetup(await catalogForTests(), {
      moisturePct: 14,
      acres: 100,
    });
    const state: FarmState = { ...setup.state, clock: clockAt(0, 5) };
    const result = invoke(
      'sell_spot',
      state,
      { lotId: 'L-CORN', quantity: 100, crop: 'corn', scheduleHaul: false },
      setup.catalog,
    );
    expect(result.code).toBe('OK');
    expect(applications(result.state)[0]?.status).toBe('suspended');
    const payload = dataOf(result);
    expect(payload['certificationFraudCaught']).toBe(true);
    expect(payload['recordsIncompleteApplicationIds']).toEqual(['CERT-SALE']);
    expect(payload['suspendedApplicationIds']).toEqual(['CERT-SALE']);
    expect(payload['enablingTool']).toBe('log_certification_record');
  });

  test('negative: settle_elevator pays the same premium as sell_spot', async () => {
    const records: CertificationRecord[] = [
      { fieldId: 'F-001', day: 1, yearIndex: 0, kind: 'spray' },
      { fieldId: 'F-001', day: 2, yearIndex: 0, kind: 'plant' },
    ];
    const { state, catalog } = saleSetup(await catalogForTests(), {
      moisturePct: 14,
      acres: 100,
      records,
    });
    const result = invoke(
      'settle_elevator',
      state,
      { lotId: 'L-CORN', quantityBu: 100 },
      catalog,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['certificationPremiumPct']).toBe(9);
    expect(dataOf(result)['premiumWithheldReason']).toBeUndefined();
  });
});

describe('CA-01 / CA-06 — one audit outcome per application-year', () => {
  test('positive: a sale-resolved skipped draw is not re-audited at Night and leaves no duplicate markers', () => {
    const def = definition('test_cert', {
      audit_probability_pct: 0,
      annual_record_requirement: 1,
    });
    const start = clockAt(0, 1);
    const clock = clockAt(0, 10);
    const state = { ...withApplication(baseSync(), def, 10, start), clock };
    const sale = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(sale.state.programsState?.applications).toContain(
      certificationAuditOutcomeKey('CERT-TEST', 0, false),
    );
    const night = auditCertificationsNight({
      state: sale.state,
      definitions: [def],
      seed: SEED,
      clock,
      recordViolation,
    });
    const markers = night.state.programsState?.applications ?? [];
    expect(new Set(markers).size).toBe(markers.length);
    expect(
      night.state.extendedSystems?.certifications?.applications[0]?.status,
    ).toBe('certified');
  });

  test('negative: a reinstated claim is not re-suspended for the same year', () => {
    const def = definition('test_cert', {
      audit_probability_pct: 100,
      annual_record_requirement: 1,
    });
    const start = clockAt(0, 1);
    const clock = clockAt(0, 10);
    const state = { ...withApplication(baseSync(), def, 10, start), clock };
    const sale = resolveCertificationSale({
      state,
      definitions: [def],
      cropId: 'corn',
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(
      sale.state.extendedSystems?.certifications?.applications[0]?.status,
    ).toBe('suspended');
    const reinstated = reinstateCertification(
      sale.state.extendedSystems?.certifications,
      'CERT-TEST',
      clock,
      def,
    );
    const afterReinstate: FarmState = {
      ...sale.state,
      extendedSystems: {
        ...sale.state.extendedSystems,
        certifications: reinstated,
      },
    };
    const night = auditCertificationsNight({
      state: afterReinstate,
      definitions: [def],
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(
      night.state.extendedSystems?.certifications?.applications[0]?.status,
    ).toBe('certified');
    expect(night.suspendedApplicationIds).toEqual([]);
    const markers = night.state.programsState?.applications ?? [];
    expect(new Set(markers).size).toBe(markers.length);
  });
});

describe('CA-07 / CA-08 / CA-11 / CA-12 — previews, audit flags and guards', () => {
  test('positive: availablePrograms previews practice readiness', async () => {
    const catalog = await catalogForTests();
    const result = invoke('get_certifications', await base(), {}, catalog);
    const programs = dataOf(result)['availablePrograms'] as readonly Record<
      string,
      unknown
    >[];
    expect(programs.length).toBeGreaterThan(0);
    for (const program of programs) {
      expect(typeof program['practiceReady']).toBe('boolean');
      expect('practiceReason' in program).toBe(true);
    }
  });

  test('negative: a skipped draw leaves lastAuditPassed unset', () => {
    const def = definition('test_cert', {
      audit_probability_pct: 0,
      annual_record_requirement: 1,
    });
    const start = clockAt(0, 1);
    const clock = clockAt(0, 10);
    const enrolled = { ...withApplication(baseSync(), def, 10, start), clock };
    const certifications = recordCertificationPractice(
      enrolled.extendedSystems?.certifications,
      'CERT-TEST',
      evidence('F-001', 10, 0),
    );
    const state = {
      ...enrolled,
      extendedSystems: { ...enrolled.extendedSystems, certifications },
    };
    const night = auditCertificationsNight({
      state,
      definitions: [def],
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(
      night.state.extendedSystems?.certifications?.applications[0]
        ?.lastAuditPassed,
    ).toBeUndefined();
    expect(night.suspendedApplicationIds).toEqual([]);
  });

  test('negative: assertCertifications rejects an out-of-range suspension day', () => {
    const def = definition('test_cert');
    const clock = clockAt(0, 10);
    const state = withApplication(baseSync(), def, 10, clock);
    const app = applications(state)[0];
    if (app === undefined) throw new Error('missing application');
    const broken: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: {
          applications: [
            {
              ...app,
              status: 'suspended',
              suspendedUntilDay: 400,
              suspendedUntilYearIndex: 0,
            },
          ],
        },
      },
    };
    expect(() => assertCertifications(broken)).toThrow(
      'certification application is invalid',
    );
  });

  test('negative: apply_certification with no program fails boundary validation', () => {
    const tool = findTool('apply_certification');
    if (tool === undefined) throw new Error('missing apply_certification');
    expect(validateToolArgs(tool, {}).ok).toBe(false);
    expect(validateToolArgs(tool, { certification: 'organic' }).ok).toBe(true);
  });
});

async function catalogForTests() {
  return await loadCatalogBundle();
}
