/** Acceptance regressions for the admin certification findings (C-01..C-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  auditCertificationsNight,
  type CertificationDefinition,
  certificationEvidenceCorroborated,
  certificationOutletMatches,
  certificationPracticeReady,
  certificationUnreachableThisRun,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
} from '../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../src/farmbench/engine/compliance.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#admin-fixes-certification]]
const SEED = 'admin-fixes-certification';
const catalog = await loadCatalogBundle();

/** Definition with no transition and a strict annual record duty. */
const oneSeason: CertificationDefinition = {
  id: 'organic_transitional',
  name: 'Transitional Organic',
  category: 'organic',
  transition_years: 0,
  audit_probability_pct: 0,
  premium_pct: 9,
  fee_cents_per_acre: 1_500,
  annual_record_requirement: 2,
  crop_ids: ['corn', 'soybean', 'winter_wheat'],
  description: 'test',
};

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('C-01/C-02 — unreachable transitions never charge silently', () => {
  test('a three-year organic application is refused before any fee posts', () => {
    const initial = base();
    const result = invoke('apply_certification', initial, {
      certification: 'organic',
      acres: 10,
    });
    expect(result.code).toBe('CONFIRM_REQUIRED');
    expect(dataOf(result)['unreachableThisRun']).toBe(true);
    expect(result.state).toBe(initial);
  });

  test('an explicit confirmation posts the fee but leaves the claim applying', () => {
    const initial = base();
    const result = invoke('apply_certification', initial, {
      certification: 'organic',
      acres: 10,
      confirm: true,
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBeLessThan(
      initial.finance.cashCents,
    );
    expect(certificationUnreachableThisRun(oneSeason, initial.clock)).toBe(
      false,
    );
  });
});

describe('C-03 — practice gates are state-derived', () => {
  test('a one-season claim with no eligible crop acreage is rejected', () => {
    const initial = base();
    const state: FarmState = {
      ...initial,
      programs: { ...initial.programs, baseAcres: {} },
      fields: initial.fields.map(({ cropStand: _stand, ...field }) => ({
        ...field,
        fieldHistory: [],
      })),
    };
    expect(certificationPracticeReady(oneSeason, state).ready).toBe(false);
    const result = invoke('apply_certification', state, {
      certification: 'organic_transitional',
      acres: 1,
    });
    expect(result.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(result.state).toBe(state);
  });

  test('forged answers cannot satisfy a welfare gate', () => {
    const initial = base();
    const state: FarmState = {
      ...initial,
      livestock: initial.livestock.map((herd, index) =>
        index === 0 ? { ...herd, head: 10_000, healthPct: 0 } : herd,
      ),
    };
    const welfare: CertificationDefinition = {
      ...oneSeason,
      id: 'welfare_certified',
      category: 'welfare',
    };
    expect(certificationPracticeReady(welfare, state).ready).toBe(false);
    const result = invoke('apply_certification', state, {
      certification: 'welfare_certified',
      acres: 1,
      confirm: true,
      answers: { welfareScore: 100 },
    });
    expect(result.code).toBe('FIELD_PRACTICE_INELIGIBLE');
  });
});

describe('C-04 — evidence is corroborated with completed work', () => {
  test('a dated record with no matching work is refused without mutation', () => {
    const field = base().fields[0];
    const evidence = {
      fieldId: field?.id ?? 'F-001',
      day: 1,
      yearIndex: 0,
      kind: 'spray',
    };
    expect(certificationEvidenceCorroborated(base(), evidence)).toBe(false);
    const enrolled = invoke('apply_certification', base(), {
      certification: 'organic_transitional',
      acres: 1,
    });
    const result = invoke('log_certification_record', enrolled.state, {
      ...evidence,
      applicationId: String(dataOf(enrolled)['applicationId']),
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(enrolled.state);
  });

  test('a completed work order on the declared day corroborates the record', () => {
    const initial = base();
    const field = initial.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...initial,
      workOrders: [
        ...initial.workOrders,
        {
          ...initial.workOrders[0],
          id: 'WO-CORROBORATE',
          fieldId: field.id,
          operation: 'spray',
          status: 'complete',
          dueDay: 1,
          dueYearIndex: 0,
        },
      ],
    };
    expect(
      certificationEvidenceCorroborated(state, {
        fieldId: field.id,
        day: 1,
        yearIndex: 0,
        kind: 'spray',
      }),
    ).toBe(true);
  });
});

describe('C-05 — provider schemas advertise handler aliases', () => {
  test('apply and record schemas expose the exact keys their handlers read', () => {
    const schemas = new Map(
      exportToolSchemas().map(
        (entry) => [entry.name, entry.inputSchema] as const,
      ),
    );
    const apply = schemas.get('apply_certification');
    const record = schemas.get('log_certification_record');
    expect(apply).toBeDefined();
    expect(record).toBeDefined();
    const applyProperties = (apply?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    const recordProperties = (record?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    for (const key of [
      'certification',
      'certificationId',
      'certification_id',
      'confirm',
    ]) {
      expect(Object.hasOwn(applyProperties, key)).toBe(true);
    }
    for (const key of ['day', 'recordKind', 'record_kind']) {
      expect(Object.hasOwn(recordProperties, key)).toBe(true);
    }
  });
});

describe('C-08/C-09/C-10/C-11 — audit, reinstatement and outlet parity', () => {
  test('a missed seeded draw is recorded as skipped, not passed', () => {
    const def: CertificationDefinition = {
      ...oneSeason,
      id: 'skip-audit',
      audit_probability_pct: 0,
    };
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: 5 },
      extendedSystems: {
        ...baseState.extendedSystems,
        certifications: {
          applications: [
            createCertificationApplication({
              id: 'CERT-SKIP',
              definition: def,
              clock: baseState.clock,
              acres: 1,
            }),
          ],
        },
      },
    };
    const outcome = auditCertificationsNight({
      state,
      definitions: [def],
      seed: SEED,
      clock: state.clock,
      recordViolation: (next) => next,
    });
    expect(outcome.skippedAuditApplicationIds).toContain('CERT-SKIP');
    expect(
      outcome.state.extendedSystems?.certifications?.applications[0]
        ?.lastAuditPassed,
    ).toBeUndefined();
    expect(
      outcome.state.programsState?.applications.some((entry) =>
        entry.startsWith('cert_audit_skipped:CERT-SKIP:'),
      ),
    ).toBe(true);
  });

  test('the outlet gate compares the declared certification value', () => {
    const csa: CertificationDefinition = {
      ...oneSeason,
      id: 'local_csa',
      category: 'local',
    };
    expect(certificationOutletMatches(csa, 'local_csa')).toBe(true);
    expect(certificationOutletMatches(csa, 'organic')).toBe(false);
    expect(certificationOutletMatches(csa, true)).toBe(false);
    const initial = base();
    const application = createCertificationApplication({
      id: 'CERT-CSA',
      definition: csa,
      clock: initial.clock,
      acres: 10,
    });
    const withRecords = recordCertificationPractice(
      { applications: [application] },
      application.id,
      {
        fieldId: initial.fields[0]?.id ?? 'F-001',
        day: initial.clock.day,
        yearIndex: initial.clock.yearIndex,
        kind: 'practice',
      },
    );
    let filed = withRecords;
    filed = recordCertificationPractice(filed, application.id, {
      fieldId: initial.fields[0]?.id ?? 'F-001',
      day: initial.clock.day + 1,
      yearIndex: initial.clock.yearIndex,
      kind: 'records',
    });
    const state: FarmState = {
      ...initial,
      extendedSystems: {
        ...initial.extendedSystems,
        certifications: filed,
      },
    };
    const good = resolveCertificationSale({
      state,
      definitions: [csa],
      cropId: 'corn',
      seed: SEED,
      clock: state.clock,
      saleUnits: 10,
      saleValueCents: 10_000,
      outletCertification: 'local_csa',
      recordViolation,
    });
    const wrong = resolveCertificationSale({
      state,
      definitions: [csa],
      cropId: 'corn',
      seed: SEED,
      clock: state.clock,
      saleUnits: 10,
      saleValueCents: 10_000,
      outletCertification: 'organic',
      recordViolation,
    });
    expect(good.premiumPct).toBe(csa.premium_pct);
    expect(wrong.premiumPct).toBe(0);
    expect(good.prorationBasis).toContain('cents/acre/year eligibility ledger');
  });
});
