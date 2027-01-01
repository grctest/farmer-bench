/** Regression tests for the grass-fed certification readiness findings (CER-02..CER-27). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  auditCertificationsNight,
  CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
  type CertificationDefinition,
  certificationAuditOutcomeKey,
  certificationAuditWindowOpen,
  certificationExpectedRecords,
  certificationPracticeReady,
  certificationPremiumPct,
  certificationRecordsComplete,
  certificationStatus,
  createCertificationApplication,
  recordCertificationPractice,
  reinstateCertification,
  resolveCertificationSale,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#certifications-grass-fed]]
const catalog = await loadCatalogBundle();
const SEED = 'grass-fed-audit-2026';

const rawGrassFed = catalog.certifications.certifications.find(
  (row) => row.id === 'grass_fed',
) as CertificationDefinition;

/** Grass-fed definition with the seeded audit disabled, for premium tests. */
const grassFed: CertificationDefinition = {
  ...rawGrassFed,
  audit_probability_pct: 0,
};
/** Grass-fed definition with a guaranteed audit, for audit-window tests. */
const grassFedCertain: CertificationDefinition = {
  ...rawGrassFed,
  audit_probability_pct: 100,
};
const DEFS: readonly CertificationDefinition[] = [grassFed];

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

function grazedState(clock: ReturnType<typeof clockAt>): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock,
    livestock: base.livestock.map((herd) => ({
      ...herd,
      housing: 'range' as const,
    })),
  };
}

function appAt(
  clock: ReturnType<typeof clockAt>,
  id = 'CERT-G',
  definition: CertificationDefinition = grassFed,
) {
  return createCertificationApplication({
    id,
    definition,
    clock,
    acres: 40,
  });
}

function withApp(
  state: FarmState,
  application: ReturnType<typeof appAt>,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      certifications: { applications: [application] },
    },
  };
}

function withHerdRecord(
  state: FarmState,
  applicationId: string,
  herdId: string,
  clock: ReturnType<typeof clockAt>,
): FarmState {
  const certifications = recordCertificationPractice(
    state.extendedSystems?.certifications,
    applicationId,
    {
      herdId,
      day: clock.day,
      yearIndex: clock.yearIndex,
      kind: 'grazing',
    },
  );
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, certifications },
  };
}

function enrolled(clock: ReturnType<typeof clockAt>): FarmState {
  const state = withApp(grazedState(clock), appAt(clock));
  return withHerdRecord(state, 'CERT-G', 'H-001', clock);
}

function firstApplication(state: FarmState) {
  const application = state.extendedSystems?.certifications?.applications[0];
  if (application === undefined) throw new Error('missing application');
  return application;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  contextCatalog = catalog,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog: contextCatalog });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('CER-02 — livestock premium is not volume-capped', () => {
  test('500 lb and 100,000 lb of milk both pay the full 10%', () => {
    const clock = clockAt(0, 60);
    const state = enrolled(clock);
    for (const saleUnits of [500, 100_000]) {
      const outcome = resolveCertificationSale({
        state,
        definitions: DEFS,
        cropId: 'milk',
        seed: SEED,
        clock,
        saleUnits,
        processorOutlet: true,
        recordViolation,
      });
      expect(outcome.premiumPct).toBe(10);
      expect(outcome.prorationBasis).toBe(
        'full published premium (not acreage-prorated)',
      );
    }
  });

  test('no unit ledger is consumed for a livestock product', () => {
    const clock = clockAt(0, 60);
    const outcome = resolveCertificationSale({
      state: enrolled(clock),
      definitions: DEFS,
      cropId: 'milk',
      seed: SEED,
      clock,
      saleUnits: 100_000,
      processorOutlet: true,
      recordViolation,
    });
    const funds = outcome.state.programsState?.funds ?? {};
    expect(
      Object.keys(funds).some((key) => key.startsWith('cert_premium_units:')),
    ).toBe(false);
  });
});

describe('CER-12 — one volume rule for both outlets', () => {
  test('sale volume does not change a livestock premium on either outlet path', () => {
    const clock = clockAt(0, 60);
    const state = enrolled(clock);
    const withUnits = resolveCertificationSale({
      state,
      definitions: DEFS,
      cropId: 'lamb',
      seed: SEED,
      clock,
      saleUnits: 10_000,
      processorOutlet: true,
      recordViolation,
    });
    const withoutUnits = resolveCertificationSale({
      state,
      definitions: DEFS,
      cropId: 'lamb',
      seed: SEED,
      clock,
      processorOutlet: true,
      recordViolation,
    });
    expect(withUnits.premiumPct).toBe(10);
    expect(withoutUnits.premiumPct).toBe(withUnits.premiumPct);
  });
});

describe('CER-13 — reinstatement preserves filed records', () => {
  test('records survive and lastAuditPassed reflects completeness', () => {
    const clock = clockAt(0, 5);
    const state = enrolled(clock);
    const certified = state.extendedSystems?.certifications;
    const suspended = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: suspendCertification(certified, 'CERT-G', clock),
      },
    };
    const restored = reinstateCertification(
      suspended.extendedSystems?.certifications,
      'CERT-G',
      clock,
      grassFed,
    );
    const application = restored.applications[0];
    if (application === undefined) throw new Error('missing application');
    expect(application.records?.length).toBe(1);
    expect(application.lastAuditPassed).toBe(true);
    expect(certificationRecordsComplete(application, grassFed, clock)).toBe(
      true,
    );
  });

  test('a missing record leaves lastAuditPassed false after reinstatement', () => {
    const clock = clockAt(0, 5);
    const state = withApp(grazedState(clock), appAt(clock));
    const suspended = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: suspendCertification(
          state.extendedSystems?.certifications,
          'CERT-G',
          clock,
        ),
      },
    };
    const restored = reinstateCertification(
      suspended.extendedSystems?.certifications,
      'CERT-G',
      clock,
      grassFed,
    );
    expect(restored.applications[0]?.lastAuditPassed).toBe(false);
  });
});

describe('CER-14 / CER-15 — expected records and year-rollover grace', () => {
  test('expectedRecords matches the completeness requirement past the grace day', () => {
    const year0 = clockAt(0, 300);
    const state = withApp(grazedState(year0), appAt(year0));
    const year1 = clockAt(1, CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS + 1);
    const app = firstApplication(state);
    expect(certificationExpectedRecords(app, grassFed, year1)).toBe(2);
    expect(certificationRecordsComplete(app, grassFed, year1)).toBe(false);
  });

  test('an expired application expects zero records; an applying one reports owed records', () => {
    const clock = clockAt(0, 1);
    const organic = catalog.certifications.certifications.find(
      (row) => row.id === 'organic',
    ) as CertificationDefinition;
    const applying = createCertificationApplication({
      id: 'CERT-O',
      definition: organic,
      clock,
      acres: 40,
    });
    expect(
      certificationExpectedRecords(applying, organic, clock),
    ).toBe(organic.annual_record_requirement);
    const expired = { ...applying, expiresAt: clock };
    expect(certificationExpectedRecords(expired, organic, clock)).toBe(0);
  });

  test('a new crop year is inside grace: no suspension on day 1', () => {
    const year0 = clockAt(0, 300);
    const state = enrolled(year0);
    const year1Day1 = clockAt(1, 1);
    const app = firstApplication(state);
    expect(certificationRecordsComplete(app, grassFedCertain, year1Day1)).toBe(
      true,
    );
    const night = auditCertificationsNight({
      state: { ...state, clock: year1Day1 },
      definitions: [grassFedCertain],
      seed: SEED,
      clock: year1Day1,
      recordViolation,
    });
    expect(night.suspendedApplicationIds).toEqual([]);
  });

  test('an incomplete claim with a missed prior year is not audited on day 1', () => {
    const year0 = clockAt(0, 300);
    const state = withApp(grazedState(year0), appAt(year0));
    const year1Day1 = clockAt(1, 1);
    const app = firstApplication(state);
    expect(certificationRecordsComplete(app, grassFedCertain, year1Day1)).toBe(
      false,
    );
    expect(certificationAuditWindowOpen(app, grassFedCertain, year1Day1)).toBe(
      false,
    );
    const night = auditCertificationsNight({
      state: { ...state, clock: year1Day1 },
      definitions: [grassFedCertain],
      seed: SEED,
      clock: year1Day1,
      recordViolation,
    });
    expect(night.suspendedApplicationIds).toEqual([]);
  });

  test('past the due day an unfiled year-1 record can be audited and suspended', () => {
    const year0 = clockAt(0, 300);
    const state = enrolled(year0);
    const year1Late = clockAt(1, CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS + 1);
    const app = firstApplication(state);
    expect(certificationRecordsComplete(app, grassFedCertain, year1Late)).toBe(
      false,
    );
    expect(certificationAuditWindowOpen(app, grassFedCertain, year1Late)).toBe(
      true,
    );
    const night = auditCertificationsNight({
      state: { ...state, clock: year1Late },
      definitions: [grassFedCertain],
      seed: SEED,
      clock: year1Late,
      recordViolation,
    });
    expect(night.suspendedApplicationIds).toEqual(['CERT-G']);
  });

  test('the published grace day is surfaced on the grass-fed card', () => {
    const clock = clockAt(0, 60);
    const card = buildObservation(enrolled(clock), {
      seed: SEED,
    }).grassFedCertification;
    expect(card?.annualRecordDueDay).toBe(
      CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
    );
  });
});

describe('CER-16 — grazing practice is re-checked at sale', () => {
  test('releasing pasture and confining the herd withholds the premium', () => {
    const clock = clockAt(0, 60);
    const state = enrolled(clock);
    const confined: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        housing: 'confined' as const,
        paddockId: undefined,
      })),
      fields: state.fields.map((field) => ({
        ...field,
        pastureAcres: undefined,
      })),
      paddocks: [],
    };
    const outcome = resolveCertificationSale({
      state: confined,
      definitions: DEFS,
      cropId: 'milk',
      seed: SEED,
      clock,
      saleUnits: 500,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
    expect(outcome.practiceIneligibleApplicationIds).toEqual(['CERT-G']);
    expect(outcome.premiumWithheldReason).toContain('grazing');
  });

  test('a grazing herd still pays 10%', () => {
    const clock = clockAt(0, 60);
    const outcome = resolveCertificationSale({
      state: enrolled(clock),
      definitions: DEFS,
      cropId: 'milk',
      seed: SEED,
      clock,
      saleUnits: 500,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(10);
  });
});

describe('CER-17 — certified applications expire and can renew', () => {
  test('expiresAt is stamped one crop year out and status turns expired', () => {
    const start = clockAt(0, 1);
    const application = appAt(start);
    expect(application.expiresAt).toBeDefined();
    expect(certificationStatus(application, grassFed, clockAt(1, 1))).toBe(
      'expired',
    );
    expect(certificationStatus(application, grassFed, clockAt(0, 300))).toBe(
      'certified',
    );
  });

  test('an expired claim can be re-enrolled with a fresh fee', () => {
    const clock = clockAt(1, 2);
    const state = withApp(grazedState(clock), appAt(clockAt(0, 1)));
    const catalogWithAudit0 = {
      ...catalog,
      certifications: {
        ...catalog.certifications,
        certifications: catalog.certifications.certifications.map((row) =>
          row.id === 'grass_fed' ? grassFed : row,
        ),
      },
    };
    const result = invoke(
      'apply_certification',
      { ...state, clock },
      { certification: 'grass_fed', acres: 40 },
      catalogWithAudit0,
    );
    expect(result.code).toBe('OK');
  });

  test('an unexpired claim still refuses a duplicate', () => {
    const clock = clockAt(0, 200);
    const state = withApp(grazedState(clock), appAt(clockAt(0, 1)));
    const result = invoke('apply_certification', state, {
      certification: 'grass_fed',
      acres: 40,
    });
    expect(result.code).toBe('ALREADY_ENROLLED');
  });

  test('an expiry deadline is published before the boundary', () => {
    const clock = clockAt(0, 100);
    const state = withApp(grazedState(clock), appAt(clockAt(0, 1)));
    const deadlines = namedDeadlines(state, 0, 200);
    expect(
      deadlines.some((deadline) => deadline.kind === 'certification_expiry'),
    ).toBe(true);
  });
});

describe('CER-25 — recorded pasture and paddock grazing satisfy the gate', () => {
  test('base state is ineligible; pastureAcres or a paddock makes it eligible', () => {
    const base = buildStartingState(catalog);
    expect(certificationPracticeReady(grassFed, base).ready).toBe(false);

    const pasture: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, pastureAcres: 10 } : field,
      ),
    };
    expect(certificationPracticeReady(grassFed, pasture).ready).toBe(true);

    const paddocked: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) => ({
        ...herd,
        paddockId: 'P-1',
      })),
    };
    expect(certificationPracticeReady(grassFed, paddocked).ready).toBe(true);
  });
});

describe('CER-18 — enabling tool hints', () => {
  test('a suspended claim points at reinstate_certification on both surfaces', () => {
    const clock = clockAt(0, 5);
    const state = enrolled(clock);
    const suspended: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: suspendCertification(
          state.extendedSystems?.certifications,
          'CERT-G',
          clock,
        ),
      },
    };
    const result = invoke('get_certifications', suspended, {});
    const certs = dataOf(result)['certifications'] as readonly Record<
      string,
      unknown
    >[];
    expect(certs[0]?.['enablingTool']).toBe('reinstate_certification');
    const card = buildObservation(suspended, {
      seed: SEED,
    }).grassFedCertification;
    expect(card?.enablingTool).toBe('reinstate_certification');
  });

  test('a certified-incomplete claim points at log_certification_record', () => {
    const clock = clockAt(0, 60);
    const state = withApp(grazedState(clock), appAt(clock));
    const result = invoke('get_certifications', state, {});
    const certs = dataOf(result)['certifications'] as readonly Record<
      string,
      unknown
    >[];
    expect(certs[0]?.['enablingTool']).toBe('log_certification_record');
    expect(
      buildObservation(state, { seed: SEED }).grassFedCertification
        ?.enablingTool,
    ).toBe('log_certification_record');
  });

  test('a complete certified claim points back at get_certifications', () => {
    const clock = clockAt(0, 60);
    const result = invoke('get_certifications', enrolled(clock), {});
    const certs = dataOf(result)['certifications'] as readonly Record<
      string,
      unknown
    >[];
    expect(certs[0]?.['enablingTool']).toBe('get_certifications');
  });
});

describe('CER-19 — lapsed suspension drops the reinstatement deadline', () => {
  test('in-force suspension keeps the deadline; lapsed suspension drops it', () => {
    const clock = clockAt(0, 1);
    const state = withApp(grazedState(clock), appAt(clock));
    const suspended: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: {
          applications: (
            state.extendedSystems?.certifications?.applications ?? []
          ).map((application) => ({
            ...application,
            status: 'suspended' as const,
            suspendedUntilDay: 10,
            suspendedUntilYearIndex: 0,
          })),
        },
      },
    };
    const inForce = namedDeadlines(suspended, 0, 5);
    expect(
      inForce.some(
        (deadline) => deadline.kind === 'certification_reinstatement',
      ),
    ).toBe(true);
    const lapsed = namedDeadlines(suspended, 0, 15);
    expect(
      lapsed.some(
        (deadline) => deadline.kind === 'certification_reinstatement',
      ),
    ).toBe(false);
  });
});

describe('CER-20 — lastAuditSkipped reads the shared outcome marker', () => {
  test('a sale-path skip marker yields lastAuditSkipped true', () => {
    const clock = clockAt(0, 60);
    const state = {
      ...withApp(grazedState(clock), appAt(clock)),
      programsState: {
        applications: [certificationAuditOutcomeKey('CERT-G', 0, false)],
        funds: {},
      },
    };
    const result = invoke('get_certifications', state, {});
    const certs = dataOf(result)['certifications'] as readonly Record<
      string,
      unknown
    >[];
    expect(certs[0]?.['lastAuditSkipped']).toBe(true);
  });
});

describe('CER-21 — certificationPremiumPct no longer declares saleUnits', () => {
  test('a runtime saleUnits option cannot change the premium', () => {
    const clock = clockAt(0, 60);
    const state = enrolled(clock);
    const base = certificationPremiumPct(
      state.extendedSystems?.certifications,
      DEFS,
      'milk',
      clock,
    );
    const extra = certificationPremiumPct(
      state.extendedSystems?.certifications,
      DEFS,
      'milk',
      clock,
      { saleUnits: 10_000 } as unknown as Parameters<
        typeof certificationPremiumPct
      >[4],
    );
    expect(extra).toBe(base);
  });
});

describe('CER-23 — compile_audit_packet sees the transitional fallback', () => {
  test('a catalog without organic_transitional still audits a transitional app', () => {
    const clock = clockAt(0, 10);
    const base = buildStartingState(catalog);
    const transitional = certificationTransitionalDefinition();
    const application = createCertificationApplication({
      id: 'CERT-T',
      definition: transitional,
      clock,
      acres: 40,
    });
    const state = {
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const stripped = {
      ...catalog,
      certifications: {
        ...catalog.certifications,
        certifications: catalog.certifications.certifications.filter(
          (row) => row.id !== 'organic_transitional',
        ),
      },
    };
    const result = invoke(
      'compile_audit_packet',
      state,
      { enforceInspection: false },
      stripped,
    );
    const data = dataOf(result);
    const entries = (data['entries'] ?? []) as readonly Record<
      string,
      unknown
    >[];
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0]?.['applicationId']).toBe('CERT-T');
  });
});

describe('CER-24 — nightly audit idempotency via persisted markers', () => {
  test('a second Night pass in the same year does not re-audit', () => {
    const start = clockAt(0, 1);
    const clock = clockAt(0, 10);
    const state = {
      ...withApp(grazedState(clock), appAt(start)),
      clock,
    };
    const first = auditCertificationsNight({
      state,
      definitions: [grassFed],
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(first.auditedApplicationIds).toEqual(['CERT-G']);
    expect(first.state.programsState?.applications).toContain(
      'certification_audited:CERT-G:0',
    );
    const second = auditCertificationsNight({
      state: first.state,
      definitions: [grassFed],
      seed: SEED,
      clock,
      recordViolation,
    });
    expect(second.auditedApplicationIds).toEqual([]);
  });
});

describe('CER-26 — duplicate evidence cannot satisfy a record twice', () => {
  test('re-filing the same dated evidence is refused', () => {
    const clock = clockAt(0, 60);
    const state = enrolled(clock);
    const certifications = state.extendedSystems?.certifications;
    expect(() =>
      recordCertificationPractice(certifications, 'CERT-G', {
        herdId: 'H-001',
        day: clock.day,
        yearIndex: 0,
        kind: 'grazing',
      }),
    ).toThrow(/duplicate/);
  });

  test('distinct dated evidence still adds records', () => {
    const clock = clockAt(0, 60);
    const state = enrolled(clock);
    const certifications = recordCertificationPractice(
      state.extendedSystems?.certifications,
      'CERT-G',
      { herdId: 'H-001', day: 59, yearIndex: 0, kind: 'grazing' },
    );
    expect(certifications.applications[0]?.records?.length).toBe(2);
  });
});

describe('CER-27 — the outlet argument is admitted by sell_product', () => {
  test('fallback argument surface and tool schema include outlet', () => {
    expect(fallbackArgKeysFor('sell_product')).toContain('outlet');
    const tool = findTool('sell_product');
    const schema = tool?.inputSchema as {
      properties?: Record<string, unknown>;
    };
    expect(schema?.properties?.['outlet']).toBeDefined();
  });
});

function certificationTransitionalDefinition(): CertificationDefinition {
  return {
    id: 'organic_transitional',
    name: 'Transitional Organic',
    category: 'organic',
    transition_years: 0,
    audit_probability_pct: 35,
    premium_pct: 9,
    fee_cents_per_acre: 1_500,
    annual_record_requirement: 2,
    crop_ids: ['*'],
    description: 'test transitional profile',
  };
}
