/** Regression tests for the local_csa certification readiness findings (CER-02, LC-01..LC-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
  CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
  type CertificationDefinition,
  certificationEligibleAcres,
  certificationOutletMatches,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#local-csa-certification]]
const catalog = await loadCatalogBundle();
const SEED = 'local-csa-audit-2026';

const rawLocalCsa = catalog.certifications.certifications.find(
  (row) => row.id === 'local_csa',
) as CertificationDefinition;

/** local_csa definition with the seeded audit disabled, for premium tests. */
const localCsa: CertificationDefinition = {
  ...rawLocalCsa,
  audit_probability_pct: 0,
};
const DEFS: readonly CertificationDefinition[] = [localCsa];

function enrolledAt(acres: number, options?: { filed?: boolean }): FarmState {
  const clock = clockAtTick(0);
  const base = buildStartingState(catalog);
  const application = createCertificationApplication({
    id: 'CERT-CSA',
    definition: localCsa,
    clock,
    acres,
  });
  let certifications = { applications: [application] };
  if (options?.filed !== false) {
    certifications = recordCertificationPractice(certifications, 'CERT-CSA', {
      fieldId: base.fields[0]?.id ?? 'F-001',
      day: clock.day,
      yearIndex: clock.yearIndex,
      kind: 'field_work',
    });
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

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('CER-02 — the premium cap is unit-independent (sale value, not raw units)', () => {
  test('a 40-acre sunflower sale through food_hub pays the full 12%', () => {
    const state = enrolledAt(40);
    const saleValueCents = 88_000 * 25;
    const outcome = resolveCertificationSale({
      state,
      definitions: DEFS,
      cropId: 'sunflower',
      seed: SEED,
      clock: state.clock,
      saleUnits: 88_000,
      saleValueCents,
      outletCertification: 'local_csa',
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(12);
    expect(outcome.enrolledAcres).toBe(40);
    expect(outcome.annualEligibleValueCents).toBe(
      certificationEligibleAcres(localCsa, state) *
        CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
    expect(outcome.eligibleSaleValueCents).toBe(saleValueCents);
    expect(outcome.prorationBasis).toContain('cents/acre/year');
  });

  test('repeated sales cannot exceed the annual value bound', () => {
    let state = enrolledAt(1);
    let eligibleTotal = 0;
    let premiumTotal = 0;
    for (let index = 0; index < 5; index += 1) {
      const outcome = resolveCertificationSale({
        state,
        definitions: DEFS,
        cropId: 'sunflower',
        seed: SEED,
        clock: state.clock,
        saleUnits: 1_000,
        saleValueCents: 100_000,
        outletCertification: 'local_csa',
        recordViolation,
      });
      state = outcome.state;
      eligibleTotal += outcome.eligibleSaleValueCents;
      premiumTotal += outcome.premiumPct;
    }
    expect(eligibleTotal).toBe(
      CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
    expect(premiumTotal).toBeCloseTo(12 + 12 * (20_000 / 100_000), 5);
  });

  test('sell_direct publishes enrolled acres, sale units and the proration basis', () => {
    const base = enrolledAt(40);
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-SUNFLOWER-TEST',
          productId: 'sunflower',
          quantity: 1_000,
          unit: 'lb',
          valueCents: 25_000,
          grade: 'US No. 1',
        },
      ],
    };
    const tool = findTool('sell_direct');
    if (tool === undefined) throw new Error('missing sell_direct');
    const result = tool.invoke(
      state,
      {
        channel: 'food_hub',
        crop: 'sunflower',
        quantity: 1_000,
        lotId: 'L-SUNFLOWER-TEST',
      },
      { seed: SEED, catalog },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['enrolledAcres']).toBe(40);
    expect(data['certificationSaleUnits']).toBe(1_000);
    expect(String(data['certificationProrationBasis'])).toContain(
      'cents/acre/year',
    );
    expect(data['certificationAnnualValueCapCents']).toBe(
      certificationEligibleAcres(localCsa, state) *
        CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE,
    );
  });
});

describe('CER-12 — a bare boolean outlet flag never unlocks local_csa', () => {
  test('only the declared catalog id matches', () => {
    expect(certificationOutletMatches(localCsa, 'local_csa')).toBe(true);
    expect(certificationOutletMatches(localCsa, true)).toBe(false);
    expect(certificationOutletMatches(localCsa, undefined)).toBe(false);
  });

  test('a legacy boolean option cannot pay the premium', () => {
    const state = enrolledAt(40);
    const legacy = { outletRequiresCertification: true } as unknown as {
      outletCertification?: string;
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: DEFS,
      cropId: 'corn',
      seed: SEED,
      clock: state.clock,
      saleUnits: 10,
      saleValueCents: 4_600,
      ...legacy,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
  });
});

describe('LC-02 — observation publishes acres, due day and the right next tool', () => {
  test('get_certifications and the sales slice publish acres and the record due day', () => {
    const state = enrolledAt(40, { filed: false });
    const tool = findTool('get_certifications');
    if (tool === undefined) throw new Error('missing get_certifications');
    const result = tool.invoke(state, {}, { seed: SEED, catalog });
    const rows = dataOf(result)['certifications'] as readonly Record<
      string,
      unknown
    >[];
    expect(rows[0]?.['acres']).toBe(40);
    expect(rows[0]?.['recordDueDay']).toBe(
      CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
    );
    expect(rows[0]?.['enablingTool']).toBe('log_certification_record');
    const observation = buildObservation(state, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['acres']).toBe(40);
    expect(slice?.['recordDueDay']).toBe(
      CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
    );
    expect(slice?.['enablingTool']).toBe('log_certification_record');
  });

  test('a suspended claim advertises reinstate_certification on both surfaces', () => {
    const base = enrolledAt(40);
    const suspended: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: suspendCertification(
          base.extendedSystems?.certifications,
          'CERT-CSA',
          base.clock,
        ),
      },
    };
    const tool = findTool('get_certifications');
    if (tool === undefined) throw new Error('missing get_certifications');
    const rows = dataOf(tool.invoke(suspended, {}, { seed: SEED, catalog }))[
      'certifications'
    ] as readonly Record<string, unknown>[];
    expect(rows[0]?.['status']).toBe('suspended');
    expect(rows[0]?.['enablingTool']).toBe('reinstate_certification');
    const observation = buildObservation(suspended, { catalog, seed: SEED });
    const slice = observation.sales?.credentials?.certifications?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(slice?.['status']).toBe('suspended');
    expect(slice?.['enablingTool']).toBe('reinstate_certification');
  });

  test('an expired claim advertises apply_certification', () => {
    const base = enrolledAt(40);
    const expired: FarmState = {
      ...base,
      clock: clockAtTick(365 * 4 + 4),
    };
    const tool = findTool('get_certifications');
    if (tool === undefined) throw new Error('missing get_certifications');
    const rows = dataOf(tool.invoke(expired, {}, { seed: SEED, catalog }))[
      'certifications'
    ] as readonly Record<string, unknown>[];
    expect(rows[0]?.['status']).toBe('expired');
    expect(rows[0]?.['enablingTool']).toBe('apply_certification');
  });
});

describe('LC-04 — withheld-premium notice points at log_certification_record', () => {
  test('the notice enabling tool restores eligibility', () => {
    expect(noticeEnablingTool('CERTIFICATION_PREMIUM_WITHHELD')).toBe(
      'log_certification_record',
    );
  });
});
