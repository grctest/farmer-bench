/** Acceptance tests for named provider catalog identities and seeded audit schedules. */
import { describe, expect, test } from 'bun:test';
import {
  hashCatalogBundle,
  loadCatalogBundle,
} from '../src/farmbench/catalog/loader.ts';
import {
  certificationAuditFires,
  createCertificationApplication,
} from '../src/farmbench/engine/certifications.ts';
import { INSURANCE_ADJUSTER_SERVICE } from '../src/farmbench/engine/insurance-engine.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#provider-catalog]]
const SEED = 'provider-catalog';
const bundle = await loadCatalogBundle();
const state = await buildStartingState(bundle);

function invoke(
  name: string,
  args: Record<string, unknown>,
  seed: string = SEED,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog: bundle, seed });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('named lender catalog identity', () => {
  test('lenders domain publishes named counterparties with provenance', () => {
    expect(bundle.lender.domain).toBe('lenders');
    expect(bundle.lender.lenders.length).toBeGreaterThan(0);
    for (const lender of bundle.lender.lenders) {
      expect(lender.id.length).toBeGreaterThan(0);
      expect(lender.name.length).toBeGreaterThan(0);
      expect(lender.contact).toContain('@');
      expect(lender.serviceArea.length).toBeGreaterThan(0);
      expect(lender.responseBandDays.min).toBeLessThanOrEqual(
        lender.responseBandDays.max,
      );
    }
    expect(bundle.lender.provenance.source).toBe('estimate');
    expect(bundle.lender.provenance.confidence).toBe('low');
  });

  test('named lender provenance is bound into the catalog hash', () => {
    const first = bundle.lender.lenders[0];
    if (first === undefined) throw new Error('missing named lender');
    const renamed = {
      ...bundle,
      lender: {
        ...bundle.lender,
        lenders: bundle.lender.lenders.map((entry, index) =>
          index === 0 ? { ...entry, name: `${entry.name} (renamed)` } : entry,
        ),
      },
    };
    expect(hashCatalogBundle(renamed)).not.toBe(bundle.hash);
  });

  test('get_lender consumes the catalog identity and ignores caller identity', () => {
    const result = invoke('get_lender_status', {
      lenderName: 'Caller Bank',
      name: 'Caller Bank',
      namedCatalogProvider: { name: 'Caller Bank' },
    });
    expect(result.code).toBe('OK');
    const identity = dataOf(result)['lenderIdentity'] as {
      source: string;
      namedCatalogProvider: {
        name: string;
        contact: string;
        serviceArea: string;
        responseBandDays: { min: number; max: number };
        provenance: { source: string; confidence: string };
      } | null;
    };
    const expected = bundle.lender.lenders[0];
    if (expected === undefined) throw new Error('missing named lender');
    expect(identity.source).toBe('standalone_code_driven_lender');
    expect(identity.namedCatalogProvider?.name).toBe(expected.name);
    expect(identity.namedCatalogProvider?.contact).toBe(expected.contact);
    expect(identity.namedCatalogProvider?.serviceArea).toBe(
      expected.serviceArea,
    );
    expect(identity.namedCatalogProvider?.responseBandDays).toEqual(
      expected.responseBandDays,
    );
    expect(identity.namedCatalogProvider?.provenance).toEqual(
      bundle.lender.provenance,
    );
  });
});

describe('named insurance adjuster identity', () => {
  test('adjuster service descriptor carries contact, area and response band', () => {
    const named = INSURANCE_ADJUSTER_SERVICE.namedAdjuster;
    expect(named.name.length).toBeGreaterThan(0);
    expect(named.contact).toContain('@');
    expect(named.serviceArea.length).toBeGreaterThan(0);
    expect(named.responseBandDays.min).toBeLessThanOrEqual(
      named.responseBandDays.max,
    );
  });

  test('get_insurance_status publishes the named adjuster identity', () => {
    const result = invoke('get_insurance_status', {});
    expect(result.code).toBe('OK');
    const published = dataOf(result)['adjusterService'] as {
      namedAdjuster: typeof INSURANCE_ADJUSTER_SERVICE.namedAdjuster;
    };
    expect(published.namedAdjuster).toEqual(
      INSURANCE_ADJUSTER_SERVICE.namedAdjuster,
    );
  });
});

describe('seeded certification audit schedule', () => {
  const definition =
    bundle.certifications.certifications.find(
      (candidate) => candidate.audit_probability_pct > 0,
    ) ?? bundle.certifications.certifications[0];
  if (definition === undefined) throw new Error('missing certification');
  const application = createCertificationApplication({
    id: 'provider-catalog-cert',
    definition,
    clock: state.clock,
    acres: 10,
  });
  const withApplication = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      certifications: { applications: [application] },
    },
  };

  function scheduleFor(seed: string, args: Record<string, unknown> = {}) {
    const tool = findTool('get_certifications');
    if (tool === undefined) throw new Error('missing get_certifications');
    const result = tool.invoke(withApplication, args, {
      catalog: bundle,
      seed,
    });
    expect(result.code).toBe('OK');
    const certifications = dataOf(result)['certifications'] as Array<{
      applicationId: string;
      auditSchedule: {
        basis: string;
        bookable: boolean;
        seedBound: boolean;
        days: number[];
        nextDay: number | null;
      };
    }>;
    const row = certifications.find(
      (candidate) => candidate.applicationId === application.id,
    );
    if (row === undefined) throw new Error('missing certification row');
    return row.auditSchedule;
  }

  test('exposes seeded, non-bookable audit days matching the engine draw', () => {
    const schedule = scheduleFor(SEED);
    expect(schedule.basis).toBe('seeded');
    expect(schedule.bookable).toBe(false);
    expect(schedule.seedBound).toBe(true);
    expect(schedule.days.length).toBeGreaterThan(0);
    for (const day of schedule.days) {
      expect(
        certificationAuditFires(SEED, application.id, definition, {
          ...state.clock,
          day,
          phase: 'night',
        }),
      ).toBe(true);
    }
    expect(schedule.nextDay).toBe(
      schedule.days.find((day) => day >= state.clock.day) ?? null,
    );
  });

  test('schedule follows the run seed, not a caller-supplied seed', () => {
    const schedule = scheduleFor(SEED, { seed: 'forged-seed' });
    const other = scheduleFor('provider-catalog-other');
    expect(schedule).toEqual(scheduleFor(SEED));
    expect(schedule.days).not.toEqual(other.days);
  });
});
