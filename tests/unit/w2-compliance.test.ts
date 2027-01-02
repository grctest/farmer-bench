/** Wave 2 compliance regressions: ARC benchmarks, CRP stacking, filing penalties, certification disclosure. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

const {
  createCertificationApplication,
  ORGANIC_TRANSITIONAL_DEFINITION,
  resolveCertificationSale,
} = await import('../../src/farmbench/engine/certifications.ts');
const {
  auditComplianceFilings,
  complianceMissingKey,
  recordViolation,
  sweepComplianceFilings,
} = await import('../../src/farmbench/engine/compliance.ts');
const { fsaPaymentReadout } = await import('../../src/farmbench/engine/fsa.ts');
const {
  acreageReportKey,
  programDocsClosedKey,
  recordArcBenchmark,
  validateArcBenchmarkAgainstState,
} = await import('../../src/farmbench/engine/programs.ts');
const { loadCatalogBundle } = await import(
  '../../src/farmbench/catalog/loader.ts'
);
const catalog = await loadCatalogBundle();
const { leasesToolEntries } = await import(
  '../../src/farmbench/tools/registry/leases.ts'
);

const enrollment = {
  yearIndex: 0,
  day: 10,
  phase: 'morning' as const,
  ticks: 0,
};

// @lat: [[compliance-trade#Compliance and trade integrity#Compliance filings]]
describe('wave 2 compliance fixes', () => {
  test('ARC benchmark rejects out-of-tolerance and short histories', async () => {
    expect(() =>
      recordArcBenchmark({
        crop: 'corn',
        yieldsBuPerAcre: [150, 170, 9000],
        priceCentsPerBu: 442,
        latestYearIndex: 2,
        referenceYieldBuPerAcre: 180,
      }),
    ).toThrow(/outside 25% of reference/);
    expect(() =>
      recordArcBenchmark({
        crop: 'corn',
        yieldsBuPerAcre: [170, 190],
        priceCentsPerBu: 442,
        latestYearIndex: 1,
        referenceYieldBuPerAcre: 180,
      }),
    ).toThrow(/needs 3 yield years/);

    const good = recordArcBenchmark({
      crop: 'corn',
      yieldsBuPerAcre: [170, 180, 190],
      priceCentsPerBu: 442,
      latestYearIndex: 2,
      referenceYieldBuPerAcre: 180,
    });
    expect(good.historyYears).toBe(3);
    expect(good.averageYieldBuPerAcre).toBe(180);

    const run = await createRun({ seed: 'w2-arc-benchmark' });
    const state: FarmState = {
      ...run.state,
      market: {
        ...run.state.market,
        pricesCents: { ...run.state.market.pricesCents, corn: 300 },
      },
      programsState: {
        applications: [
          'arc_plc:ARC:corn',
          ...good.applicationKeys,
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 20 }),
          programDocsClosedKey('arc_plc', 0),
        ],
        funds: good.fundEntries,
      },
    };
    expect(validateArcBenchmarkAgainstState(state, 'corn').status).toBe(
      'verified',
    );
    expect(
      validateArcBenchmarkAgainstState(state, 'corn', [150, 170, 9000]).status,
    ).toBe('invalid');
    const readout = fsaPaymentReadout(state, { crop: 'corn' });
    expect(readout.arcBenchmarkValidation.status).toBe('verified');
    expect(readout.signupWindowOpen).toBe(false);
    expect(readout.signupWindowUnenforced).toBe(false);
    expect(readout.grossPaymentCents).toBeGreaterThan(0);

    const tampered = fsaPaymentReadout(
      {
        ...state,
        programsState: {
          applications: [
            'arc_plc:ARC:corn',
            'arc_base:corn:0:150',
            'arc_base:corn:1:170',
            'arc_base:corn:2:9000',
          ],
          funds: state.programsState?.funds ?? {},
        },
      },
      { crop: 'corn' },
    );
    expect(tampered.arcBenchmarkValidation.status).toBe('invalid');
    expect(tampered.grossPaymentCents).toBe(0);
  });

  test('enroll_crp refuses a parcel that conflicts with an active program', async () => {
    const run = await createRun({ seed: 'w2-crp-stacking' });
    const entry = leasesToolEntries.find(
      (candidate) => candidate.tool.name === 'enroll_crp',
    );
    if (entry === undefined) throw new Error('enroll_crp tool not registered');
    const state: FarmState = {
      ...run.state,
      land: {
        ...run.state.land,
        parcels: [
          ...run.state.land.parcels,
          {
            parcelId: 'crp_ready_strip_35',
            acres: 35,
            soilClass: 'C',
            tenure: 'owned' as const,
            annualRentCents: null,
          },
        ],
      },
      programsState: {
        applications: [
          acreageReportKey({ yearIndex: 0, crop: 'cover_mix', filedAcres: 35 }),
        ],
        funds: {},
      },
    };
    const accepted = entry.tool.invoke(
      state,
      { parcelId: 'crp_ready_strip_35' },
      { catalog },
    );
    expect(accepted.code).toBe('OK');

    const conflicted = entry.tool.invoke(
      {
        ...state,
        programsState: {
          applications: [
            'eqip',
            acreageReportKey({
              yearIndex: 0,
              crop: 'cover_mix',
              filedAcres: 35,
            }),
          ],
          funds: {},
        },
      },
      { parcelId: 'crp_ready_strip_35' },
      { catalog },
    );
    expect(conflicted.code).toBe('PROGRAM_CONFLICT');
    expect((conflicted.data as { conflictsWith: string }).conflictsWith).toBe(
      'eqip',
    );

    const secondParcel = entry.tool.invoke(
      {
        ...state,
        programsState: {
          applications: [
            'crp:P-W2',
            acreageReportKey({
              yearIndex: 0,
              crop: 'cover_mix',
              filedAcres: 35,
            }),
          ],
          funds: {},
        },
      },
      { parcelId: 'crp_ready_strip_35' },
      { catalog },
    );
    expect(secondParcel.code).toBe('PROGRAM_CONFLICT');
    expect((secondParcel.data as { conflictsWith: string }).conflictsWith).toBe(
      'crp:P-W2',
    );
  });

  test('missing fixed-deadline filings are penalized once', async () => {
    const run = await createRun({ seed: 'w2-missing-filing' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 140 },
      programsState: { applications: [], funds: {} },
    };
    const first = sweepComplianceFilings(state, state.clock, false);
    const missingAcreageKey = complianceMissingKey('acreage_report', 0);
    expect(
      first.programsState?.applications.some(
        (entry) =>
          entry.startsWith(`${missingAcreageKey}:`) &&
          Number(entry.slice(missingAcreageKey.length + 1)) > 0,
      ),
    ).toBe(true);
    expect(first.finance.cashCents).toBeLessThan(state.finance.cashCents);
    expect(
      first.notices.some(
        (notice) =>
          notice.code === 'COMPLIANCE_PENALTY' &&
          notice.message.includes('not filed'),
      ),
    ).toBe(true);
    const second = sweepComplianceFilings(first, first.clock, false);
    expect(second.finance.cashCents).toBe(first.finance.cashCents);
    expect(second.notices).toHaveLength(first.notices.length);
  });

  test('an empty nitrogen snapshot passes the audit when history is empty', async () => {
    const run = await createRun({ seed: 'w2-empty-audit' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 330 },
      extendedSystems: {
        ...run.state.extendedSystems,
        compliance: {
          filings: 0,
          annualNitrogenApplicationRecords: [
            {
              id: 'N-EMPTY',
              cropYearIndex: 0,
              revision: 1,
              filedAt: enrollment,
              applications: [],
              annualRecordDeadlineEnforcement: 'unconfigured',
            },
          ],
        },
      },
    };
    const audited = auditComplianceFilings(state, state.clock);
    expect(
      audited.notices.some((n) => n.code === 'COMPLIANCE_AUDIT_PASSED'),
    ).toBe(true);
    expect(
      audited.notices.some((n) => n.code === 'COMPLIANCE_AUDIT_FINDING'),
    ).toBe(false);
    expect(audited.programsState?.applications).toContain(
      'compliance_audited:0',
    );
  });

  test('a sale with incomplete certification records explains the missing premium', async () => {
    const run = await createRun({ seed: 'w2-cert-premium' });
    const definition = ORGANIC_TRANSITIONAL_DEFINITION;
    const application = createCertificationApplication({
      id: 'CERT-W2',
      definition,
      clock: run.state.clock,
      acres: 1,
    });
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [definition],
      cropId: 'corn',
      seed: 'w2-cert-premium',
      clock: run.state.clock,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
    expect(outcome.recordsIncompleteApplicationIds).toContain('CERT-W2');
    expect(outcome.premiumWithheldReason).toContain('CERT-W2');
    expect(
      outcome.state.notices.some(
        (notice) => notice.code === 'CERTIFICATION_PREMIUM_WITHHELD',
      ),
    ).toBe(true);
  });
});
