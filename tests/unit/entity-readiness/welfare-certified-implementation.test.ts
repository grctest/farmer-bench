/** Regression tests for the welfare_certified entity-readiness findings (CER-01..CER-16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
  type CertificationDefinition,
  certificationExpectedRecords,
  certificationRecordsComplete,
  certificationStatus,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  namedDeadlines,
  noticeEnablingTool,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#welfare-certified-implementation]]
const catalog = await loadCatalogBundle();
const SEED = 'welfare-certified-implementation-2026';
const definitions = catalog.certifications.certifications;
const welfareDefinition = definitions.find(
  (definition) => definition.id === 'welfare_certified',
) as CertificationDefinition;

function clockAt(
  yearIndex: number,
  day: number,
  phase: 'morning' | 'night' = 'morning',
) {
  return { yearIndex, day, phase, ticks: yearIndex * 1460 + day * 4 };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  activeCatalog = catalog,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog: activeCatalog });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function base(): FarmState {
  return buildStartingState(catalog);
}

function enrolWelfare(state: FarmState): FarmState {
  const result = invoke('apply_certification', state, {
    certification: 'welfare_certified',
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function welfareApplication(state: FarmState) {
  const application = state.extendedSystems?.certifications?.applications.find(
    (candidate) => candidate.certificationId === 'welfare_certified',
  );
  if (application === undefined) throw new Error('no welfare application');
  return application;
}

function withRecord(
  state: FarmState,
  day = state.clock.day,
  yearIndex = state.clock.yearIndex,
): FarmState {
  const application = welfareApplication(state);
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('no herd');
  const certifications = recordCertificationPractice(
    state.extendedSystems?.certifications,
    application.id,
    { herdId: herd.id, day, yearIndex, kind: 'welfare' },
  );
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, certifications },
  };
}

function withEggsLot(state: FarmState, quantity = 120): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'LOT-EGG-1',
        productId: 'eggs',
        quantity,
        unit: 'egg',
        valueCents: 3_000,
        grade: 'A',
        netPriceMultiplier: 1,
        origin: {
          herdId: state.livestock[0]?.id ?? 'H-001',
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
      },
    ],
  };
}

describe('CER-02 — livestock enrolment prices the whole eligible acreage and the premium is uncapped', () => {
  test('a one-acre request is billed on the whole eligible acreage', () => {
    const initial = base();
    const result = invoke('apply_certification', initial, {
      certification: 'welfare_certified',
      acres: 1,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['acres']).toBe(40);
    expect(data['feeCents']).toBe(60_000);
    const application = welfareApplication(result.state);
    expect(application.acres).toBe(40);
    expect(application.feeCents).toBe(60_000);
  });

  test('a 20,000-unit processor sale still pays the full 8% with a truthful basis', () => {
    const state = withRecord(enrolWelfare(base()));
    const outcome = resolveCertificationSale({
      state,
      definitions,
      cropId: 'milk',
      seed: SEED,
      clock: state.clock,
      saleUnits: 20_000,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(8);
    expect(outcome.prorationBasis).toContain('not acreage-prorated');
  });
});

describe('CER-03 — expected record count and the completeness gate share one rule', () => {
  test('a mid-year enrolment inside the grace window expects one record', () => {
    const clock = clockAt(0, 100);
    const application = createCertificationApplication({
      id: 'CERT-W',
      definition: welfareDefinition,
      clock,
      acres: 40,
    });
    const nextYear = clockAt(1, 20);
    expect(
      certificationExpectedRecords(application, welfareDefinition, nextYear),
    ).toBe(1);
    expect(
      certificationRecordsComplete(
        {
          ...application,
          records: [
            { herdId: 'H-001', day: 100, yearIndex: 0, kind: 'welfare' },
          ],
        },
        welfareDefinition,
        nextYear,
      ),
    ).toBe(true);
    const pastGrace = clockAt(1, 50);
    expect(
      certificationExpectedRecords(application, welfareDefinition, pastGrace),
    ).toBe(2);
    expect(
      certificationRecordsComplete(
        {
          ...application,
          records: [
            { herdId: 'H-001', day: 100, yearIndex: 0, kind: 'welfare' },
          ],
        },
        welfareDefinition,
        pastGrace,
      ),
    ).toBe(false);
  });
});

describe('CER-07 — welfare card names the next tool and the record deadline is published', () => {
  test('an enrolled claim with no record points at log_certification_record', () => {
    const state = enrolWelfare(base());
    const observation = buildObservation(state, { seed: SEED });
    const welfare = observation.welfareCertification;
    expect(welfare?.enablingTool).toBe('log_certification_record');
    expect(welfare?.annualRecordDueDay).toBe(
      CERTIFICATION_ANNUAL_RECORD_GRACE_DAYS,
    );
    expect(welfare?.eligibleAcres).toBe(40);
    const deadlines = namedDeadlines(
      state,
      state.clock.yearIndex,
      state.clock.day,
    );
    const recordDue = deadlines.find(
      (deadline) => deadline.kind === 'certification_record_due',
    );
    expect(recordDue?.enablingTool).toBe('log_certification_record');
  });

  test('a complete claim points at get_certifications', () => {
    const state = withRecord(enrolWelfare(base()));
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.welfareCertification?.enablingTool).toBe(
      'get_certifications',
    );
  });
});

describe('CER-11 — certified status expires after the published term', () => {
  test('expiresAt is written and the status turns expired at the boundary', () => {
    const clock = clockAt(0, 1);
    const application = createCertificationApplication({
      id: 'CERT-W',
      definition: welfareDefinition,
      clock,
      acres: 40,
    });
    const expiresAt = application.expiresAt;
    expect(expiresAt).toBeDefined();
    if (expiresAt === undefined) return;
    expect(
      certificationStatus(
        application,
        welfareDefinition,
        clockAt(expiresAt.yearIndex, expiresAt.day),
      ),
    ).toBe('expired');
  });

  test('an expired claim stops paying and can be re-enrolled', () => {
    const state = withRecord(enrolWelfare(base()));
    const application = welfareApplication(state);
    const afterExpiry: FarmState = {
      ...state,
      clock: clockAt(
        application.expiresAt?.yearIndex ?? 1,
        application.expiresAt?.day ?? 1,
      ),
    };
    const outcome = resolveCertificationSale({
      state: afterExpiry,
      definitions,
      cropId: 'milk',
      seed: SEED,
      clock: afterExpiry.clock,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
    const reenrolled = invoke('apply_certification', afterExpiry, {
      certification: 'welfare_certified',
    });
    expect(reenrolled.code).toBe('OK');
  });
});

describe('CER-12 — duplicate evidence rows are refused', () => {
  test('re-filing the same herd/day/year throws and the tool returns DUPLICATE_RECORD', () => {
    const state = withRecord(enrolWelfare(base()));
    const application = welfareApplication(state);
    expect(() =>
      recordCertificationPractice(
        state.extendedSystems?.certifications,
        application.id,
        {
          herdId: 'H-001',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          kind: 'welfare',
        },
      ),
    ).toThrow(/duplicate/);
    const result = invoke('log_certification_record', state, {
      applicationId: application.id,
      herdId: 'H-001',
      kind: 'welfare',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const corroborated: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              procedures: [
                ...(herd.procedures ?? []),
                {
                  id: 'PROC-1',
                  procedureId: 'tag_id',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  complication: false,
                },
              ],
            }
          : herd,
      ),
    };
    const duplicate = invoke('log_certification_record', corroborated, {
      applicationId: application.id,
      herdId: 'H-001',
      kind: 'welfare',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    });
    expect(duplicate.code).toBe('DUPLICATE_RECORD');
  });
});

describe('CER-13 — the welfare premium is only paid at a processor outlet', () => {
  test('an eggs sale through a direct CSA channel pays no premium', () => {
    const state = withRecord(enrolWelfare(base()));
    const withEggs = withEggsLot(state);
    const result = invoke('sell_direct', withEggs, {
      crop: 'eggs',
      lotId: 'LOT-EGG-1',
      quantity: 120,
      channel: 'direct_csa',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['certificationPremiumPct']).toBeUndefined();
  });

  test('a primary livestock product sale still pays 8%', () => {
    const state = withRecord(enrolWelfare(base()));
    const withEggs = withEggsLot(state);
    const result = invoke('sell_product', withEggs, {
      product: 'eggs',
      quantity: 120,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['certificationPremiumPct']).toBe(8);
  });
});

describe('CER-14 — the withheld-premium notice names an actionable tool', () => {
  test('incomplete records route to log_certification_record', () => {
    const state = enrolWelfare(base());
    const outcome = resolveCertificationSale({
      state,
      definitions,
      cropId: 'milk',
      seed: SEED,
      clock: state.clock,
      processorOutlet: true,
      recordViolation,
    });
    const notice = outcome.state.notices.find(
      (candidate) => candidate.code === 'CERTIFICATION_PREMIUM_WITHHELD',
    );
    expect(notice?.enablingTool).toBe('log_certification_record');
    expect(noticeEnablingTool('CERTIFICATION_PREMIUM_WITHHELD')).not.toBe(
      'apply_certification',
    );
  });

  test('a caught audit routes the notice to reinstate_certification', () => {
    const certain: CertificationDefinition = {
      ...welfareDefinition,
      audit_probability_pct: 100,
    };
    const state = enrolWelfare(base());
    const clock = clockAt(state.clock.yearIndex, state.clock.day + 1);
    const advanced = { ...state, clock };
    const outcome = resolveCertificationSale({
      state: advanced,
      definitions: [certain],
      cropId: 'milk',
      seed: SEED,
      clock,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.suspendedApplicationIds.length).toBe(1);
    const notice = outcome.state.notices.find(
      (candidate) => candidate.code === 'CERTIFICATION_PREMIUM_WITHHELD',
    );
    expect(notice?.enablingTool).toBe('reinstate_certification');
  });
});

describe('CER-15 — get_programs exposes the certification surface', () => {
  test('welfare terms and the enabling tool are listed', () => {
    const state = enrolWelfare(base());
    const result = invoke('get_programs', state, {});
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['certificationEnablingTool']).toBe('get_certifications');
    const programs = data['certificationPrograms'] as readonly {
      readonly id: string;
    }[];
    expect(programs.some((program) => program.id === 'welfare_certified')).toBe(
      true,
    );
    const applications = data['certifications'] as readonly {
      readonly certificationId: string;
    }[];
    expect(
      applications.some(
        (application) => application.certificationId === 'welfare_certified',
      ),
    ).toBe(true);
  });
});

describe('CER-16 — a lapsed suspension leaves no reinstatement deadline', () => {
  test('active suspension publishes the deadline and the lapse clears it', () => {
    const state = withRecord(enrolWelfare(base()));
    const application = welfareApplication(state);
    const certifications = suspendCertification(
      state.extendedSystems?.certifications,
      application.id,
      state.clock,
      10,
    );
    const suspended: FarmState = {
      ...state,
      extendedSystems: { ...state.extendedSystems, certifications },
    };
    expect(
      namedDeadlines(
        suspended,
        suspended.clock.yearIndex,
        suspended.clock.day,
      ).some((deadline) => deadline.kind === 'certification_reinstatement'),
    ).toBe(true);
    const lapsedClock = clockAt(
      suspended.clock.yearIndex,
      suspended.clock.day + 11,
    );
    const lapsed: FarmState = { ...suspended, clock: lapsedClock };
    expect(
      certificationStatus(
        welfareApplication(lapsed),
        welfareDefinition,
        lapsedClock,
      ),
    ).toBe('certified');
    expect(
      namedDeadlines(lapsed, lapsedClock.yearIndex, lapsedClock.day).some(
        (deadline) => deadline.kind === 'certification_reinstatement',
      ),
    ).toBe(false);
  });
});
