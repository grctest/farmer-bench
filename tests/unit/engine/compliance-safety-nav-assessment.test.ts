/** Compliance filings, safety and legal constraints, and canonical net-asset-value assessment. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  complianceReputationDelta,
  evaluateComplianceFiling,
  scheduledComplianceDueDay,
} from '../../../src/farmbench/engine/compliance-system.ts';
import {
  evaluateWorkSafety,
  requiredSafetyCertification,
} from '../../../src/farmbench/engine/safety.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assessNavAcrossStates,
  openingNavCents,
  terminalNavCents,
} from '../../../src/farmbench/engine/state/nav.ts';

const catalog = await loadCatalogBundle();

/** Requirement. */
function requirement(id: string) {
  const found = COMPLIANCE_FILING_REQUIREMENTS.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error(`missing fixture requirement ${id}`);
  }
  return found;
}

// @lat: [[unit-engine#Engine unit tests#compliance filings]]
describe('compliance filings', () => {
  test('static schedules evaluate upcoming, late and missing filings', () => {
    const acreage = requirement('acreage_report');
    expect(scheduledComplianceDueDay(acreage, { filedDay: null })).toBe(137);
    expect(
      evaluateComplianceFiling(acreage, { filedDay: null }, 100).state,
    ).toBe('upcoming');
    expect(
      evaluateComplianceFiling(acreage, { filedDay: 140 }, 200).state,
    ).toBe('late');
    const property = requirement('property_tax_installment_1');
    const missing = evaluateComplianceFiling(property, { filedDay: null }, 40);
    expect(missing).toMatchObject({
      dueDay: 31,
      state: 'missing',
      daysLate: 9,
      penaltyCents: 9000,
      reputationDelta: -1,
      missedOutcome: 'penalty_interest',
    });
  });

  test('application-relative filings use their event window', () => {
    const application = {
      id: 'application_records',
      name: 'application records',
      dueDaysAfterApplication: 3,
      dailyPenaltyCents: 5000,
      penaltyCapCents: 100000,
      reputationHit: -2,
      missedOutcome: 'fine',
    } as const;
    expect(
      scheduledComplianceDueDay(application, {
        filedDay: null,
        applicationDay: 100,
      }),
    ).toBe(103);
    const missing = evaluateComplianceFiling(
      application,
      { filedDay: null, applicationDay: 100 },
      110,
    );
    expect(missing.daysLate).toBe(7);
    expect(missing.penaltyCents).toBe(35000);
    expect(missing.reputationDelta).toBe(-2);
  });

  test('reputation deltas accumulate across the filing schedule', () => {
    const lease = requirement('lease_notice');
    const onTime = evaluateComplianceFiling(lease, { filedDay: 100 }, 300);
    const late = evaluateComplianceFiling(lease, { filedDay: 200 }, 300);
    expect(onTime.reputationDelta).toBe(0);
    expect(complianceReputationDelta([onTime, late])).toBe(-1);
  });
});

// @lat: [[unit-engine#Engine unit tests#safety and legal constraints]]
describe('safety and legal constraints', () => {
  test('certification gates use explicit enforcement codes', () => {
    expect(
      evaluateWorkSafety({
        task: 'spray',
        certifications: [],
      }).code,
    ).toBe('LABEL_VIOLATION');
    expect(
      evaluateWorkSafety({
        task: 'pesticide_handling',
        certifications: [],
      }).code,
    ).toBe('REGULATORY_BLOCK');
    expect(
      evaluateWorkSafety({
        task: 'equipment_operation',
        certifications: ['equipment_training'],
      }).code,
    ).toBe('OK');
    expect(
      requiredSafetyCertification({ task: 'spray', certifications: [] }),
    ).toBe(null);
  });

  test('roads never close: wide, heavy and frost-law moves always proceed', () => {
    expect(
      evaluateWorkSafety({
        task: 'truck_transport',
        certifications: ['cdl'],
        cdlRequired: true,
      }).code,
    ).toBe('OK');
    expect(
      evaluateWorkSafety({
        task: 'truck_transport',
        certifications: [],
        cdlRequired: true,
      }).code,
    ).toBe('REGULATORY_BLOCK');
    expect(
      evaluateWorkSafety({
        task: 'truck_transport',
        certifications: [],
      }).code,
    ).toBe('OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#canonical NAV assessment]]
describe('canonical NAV assessment', () => {
  test('identical opening and closing states reconcile exactly', () => {
    const state = buildStartingState(catalog);
    const assessment = assessNavAcrossStates(state, state);
    expect(assessment.openingCents).toBe(openingNavCents(state));
    expect(assessment.terminalCents).toBe(terminalNavCents(state));
    expect(assessment.profitCents).toBe(0);
    expect(assessment.profitable).toBe(false);
    expect(assessment.outcome).toBe('completed');
  });

  test('explicit forced liquidation never increases terminal NAV', () => {
    const state = buildStartingState(catalog);
    expect(terminalNavCents(state, 'bankrupt')).toBeLessThanOrEqual(
      terminalNavCents(state, 'completed'),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(COMPLIANCE_FILING_REQUIREMENTS).not.toBeAny();
expectTypeOf(assessNavAcrossStates).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(complianceReputationDelta).not.toBeAny();
expectTypeOf(evaluateComplianceFiling).not.toBeAny();
expectTypeOf(evaluateWorkSafety).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(openingNavCents).not.toBeAny();
expectTypeOf(requiredSafetyCertification).not.toBeAny();
expectTypeOf(scheduledComplianceDueDay).not.toBeAny();
expectTypeOf(terminalNavCents).not.toBeAny();
