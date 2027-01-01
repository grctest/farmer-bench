/** Regression tests for the 23-certification-premium-farmer sales-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  auditCertificationsNight,
  type CertificationDefinition,
  certificationEvidenceCorroborated,
  certificationExpectedRecords,
  certificationRecordsComplete,
  certificationsWithTransitional,
  createCertificationApplication,
  recordCertificationPractice,
  suspendCertification,
} from '../../src/farmbench/engine/certifications.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import { SALES_SLICE_CHAR_BUDGET } from '../../src/farmbench/engine/observe-views-slices.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { certificationDefinitionsFor } from '../../src/farmbench/tools/registry/certification.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#sales-readiness-certification-premium]]
const SEED = 'sales-readiness-certification';
const catalog = await loadCatalogBundle();

/** One-season certification definition with a deterministic 100% audit draw. */
const oneSeason: CertificationDefinition = {
  id: 'organic_transitional',
  name: 'Transitional Organic',
  category: 'organic',
  transition_years: 0,
  audit_probability_pct: 100,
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

describe('F1 — field work corroborates dated certification records', () => {
  test('a completed field order with no due date corroborates its completion day', () => {
    const initial = base();
    const field = initial.fields[0];
    if (field === undefined) throw new Error('missing field');
    const completionTick = (110 - 1) * 4 + 1;
    const state: FarmState = {
      ...initial,
      clock: clockAtTick((112 - 1) * 4),
      workOrders: [
        ...initial.workOrders,
        {
          ...initial.workOrders[0],
          id: 'WO-FIELD-EVIDENCE',
          fieldId: field.id,
          status: 'complete',
          dueDay: null,
          dueYearIndex: null,
          progressPct: 100,
          lastProgressTick: completionTick,
        },
      ],
    };
    expect(
      certificationEvidenceCorroborated(state, {
        fieldId: field.id,
        day: 110,
        yearIndex: 0,
        kind: 'field_work',
      }),
    ).toBe(true);
    expect(
      certificationEvidenceCorroborated(state, {
        fieldId: field.id,
        day: 109,
        yearIndex: 0,
        kind: 'field_work',
      }),
    ).toBe(false);
  });

  test('log_certification_record accepts field evidence from a completed order', () => {
    const initial = base();
    const field = initial.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...initial,
      clock: clockAtTick((110 - 1) * 4),
      workOrders: [
        ...initial.workOrders,
        {
          ...initial.workOrders[0],
          id: 'WO-FIELD-EVIDENCE',
          fieldId: field.id,
          status: 'complete',
          dueDay: null,
          dueYearIndex: null,
          progressPct: 100,
          lastProgressTick: (110 - 1) * 4 + 1,
        },
      ],
    };
    const applied = invoke('apply_certification', state, {
      certification: 'organic_transitional',
      acres: 40,
    });
    expect(applied.code).toBe('OK');
    const applicationId = String(dataOf(applied)['applicationId']);
    const record = invoke('log_certification_record', applied.state, {
      applicationId,
      fieldId: field.id,
      kind: 'field_work',
      day: 110,
      yearIndex: 0,
    });
    expect(record.code).toBe('OK');
    expect(dataOf(record)['evidenceFiled']).toBe(true);
  });
});

describe('F2 — observation publishes certification standing and channel gates', () => {
  test('credentials survive the budget and channel rows publish requiresCertification', () => {
    const initial = base();
    const definition = certificationsWithTransitional(
      catalog.certifications.certifications,
    ).find((candidate) => candidate.id === 'organic_transitional');
    if (definition === undefined) throw new Error('missing transitional');
    const state: FarmState = {
      ...initial,
      clock: clockAtTick((100 - 1) * 4),
      extendedSystems: {
        ...initial.extendedSystems,
        certifications: {
          applications: [
            createCertificationApplication({
              id: 'CERT-OBS',
              definition,
              clock: clockAtTick((100 - 1) * 4),
              acres: 40,
            }),
          ],
        },
      },
    };
    const observation = buildObservation(state, { catalog, seed: SEED });
    expect(observation.sales?.credentials?.certifications[0]).toMatchObject({
      id: 'CERT-OBS',
      certificationId: 'organic_transitional',
      status: 'certified',
      premiumPct: 9,
      recordsComplete: false,
      expectedRecords: 2,
      transitionDaysRemaining: 0,
    });
    expect(JSON.stringify(observation.sales ?? {}).length).toBeLessThanOrEqual(
      SALES_SLICE_CHAR_BUDGET,
    );
    const foodHub = observation.catalogues?.channels?.find(
      (channel) => channel.id === 'food_hub',
    );
    expect(foodHub?.requiresCertification).toBe('local_csa');
    const spot = observation.catalogues?.channels?.find(
      (channel) => channel.id === 'spot_elevator',
    );
    expect(spot?.requiresCertification).toBeNull();
  });
});

describe('F3 — a compliant claim records a passing seeded audit', () => {
  test('a firing audit on complete records records lastAuditPassed true', () => {
    const initial = base();
    const application = createCertificationApplication({
      id: 'CERT-PASS',
      definition: oneSeason,
      clock: initial.clock,
      acres: 10,
    });
    let certifications = recordCertificationPractice(
      { applications: [application] },
      application.id,
      {
        fieldId: initial.fields[0]?.id ?? 'F-001',
        day: 1,
        yearIndex: 0,
        kind: 'practice',
      },
    );
    certifications = recordCertificationPractice(
      certifications,
      application.id,
      {
        fieldId: initial.fields[0]?.id ?? 'F-001',
        day: 2,
        yearIndex: 0,
        kind: 'practice',
      },
    );
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: 5 },
      extendedSystems: { ...initial.extendedSystems, certifications },
    };
    const filed = certifications.applications[0];
    if (filed === undefined) throw new Error('missing application');
    expect(certificationRecordsComplete(filed, oneSeason, state.clock)).toBe(
      true,
    );
    const outcome = auditCertificationsNight({
      state,
      definitions: [oneSeason],
      seed: SEED,
      clock: state.clock,
      recordViolation: (next) => next,
    });
    expect(outcome.passedAuditApplicationIds).toContain('CERT-PASS');
    expect(outcome.suspendedApplicationIds).not.toContain('CERT-PASS');
    expect(
      outcome.state.extendedSystems?.certifications?.applications[0]
        ?.lastAuditPassed,
    ).toBe(true);
  });
});

describe('F4 — claims still report the records they owe', () => {
  test('a suspended claim keeps its annual record requirement', () => {
    const initial = base();
    const application = createCertificationApplication({
      id: 'CERT-SUSPENDED',
      definition: oneSeason,
      clock: initial.clock,
      acres: 10,
    });
    const suspended = suspendCertification(
      { applications: [application] },
      application.id,
      initial.clock,
    );
    const row = suspended.applications[0];
    if (row === undefined) throw new Error('missing application');
    expect(certificationExpectedRecords(row, oneSeason, initial.clock)).toBe(2);
  });

  test('an applying multi-year claim still owes its first-year records', () => {
    const initial = base();
    const organic: CertificationDefinition = {
      ...oneSeason,
      id: 'organic',
      transition_years: 3,
    };
    const application = createCertificationApplication({
      id: 'CERT-APPLYING',
      definition: organic,
      clock: initial.clock,
      acres: 10,
    });
    expect(
      certificationExpectedRecords(application, organic, initial.clock),
    ).toBe(2);
  });
});

describe('F5 — sale definitions include the transitional profile', () => {
  test('certificationDefinitionsFor appends organic_transitional when absent', () => {
    const withoutTransitional = catalog.certifications.certifications.filter(
      (definition) => definition.id !== 'organic_transitional',
    );
    const definitions = certificationDefinitionsFor({
      catalog: {
        ...catalog,
        certifications: { certifications: withoutTransitional },
      },
    } as never);
    expect(
      definitions.some(
        (definition) => definition.id === 'organic_transitional',
      ),
    ).toBe(true);
  });
});

describe('F6 — a failed audit emits a notice and an observation alert', () => {
  test('suspension writes a notice and a high-severity reinstatement alert', () => {
    const initial = base();
    const application = createCertificationApplication({
      id: 'CERT-FAIL',
      definition: oneSeason,
      clock: initial.clock,
      acres: 10,
    });
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: 5 },
      extendedSystems: {
        ...initial.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const outcome = auditCertificationsNight({
      state,
      definitions: [oneSeason],
      seed: SEED,
      clock: state.clock,
      recordViolation: (next) => next,
    });
    expect(outcome.suspendedApplicationIds).toContain('CERT-FAIL');
    const notice = outcome.state.notices.find(
      (candidate) => candidate.code === 'CERTIFICATION_SUSPENDED',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('reinstate_certification');
    const alerts = domainObservationAlerts(outcome.state, SEED);
    const suspensionAlert = alerts.find(
      (alert) => alert.id === 'certification:CERT-FAIL:suspended',
    );
    expect(suspensionAlert).toBeDefined();
    expect(suspensionAlert?.enablingTool).toBe('reinstate_certification');
  });
});
