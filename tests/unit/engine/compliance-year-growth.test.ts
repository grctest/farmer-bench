/** Unfiled compliance obligations keep accruing across the crop-year boundary. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  complianceMissingKey,
  complianceRequirements,
  sweepComplianceFilings,
} from '../../../src/farmbench/engine/compliance.ts';
import { advanceLabourComplianceNight } from '../../../src/farmbench/engine/labour-compliance.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function clockOn(yearIndex: number, day: number) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4);
}

describe('compliance obligations across the crop-year boundary', () => {
  test('a missed year-0 acreage report keeps accruing in year 1', () => {
    const base = buildStartingState(catalog);
    const year0 = {
      ...base,
      clock: clockOn(0, 140),
      programsState: { applications: [], funds: {} },
    };
    const sweptYear0 = sweepComplianceFilings(year0, year0.clock, false);
    expect(
      sweptYear0.programsState?.applications.some((application) =>
        application.startsWith(complianceMissingKey('acreage_report', 0)),
      ),
    ).toBe(true);
    const cashAfterYear0 = sweptYear0.finance.cashCents;
    expect(cashAfterYear0).toBeLessThan(year0.finance.cashCents);

    const year1 = {
      ...sweptYear0,
      clock: clockOn(1, 145),
    };
    const sweptYear1 = sweepComplianceFilings(year1, year1.clock, false);
    expect(sweptYear1.finance.cashCents).toBeLessThan(cashAfterYear0);
    // The carried obligation is still visible as overdue for its own year.
    const carried = complianceRequirements(sweptYear1).filter(
      (requirement) =>
        requirement.kind === 'filing:acreage_report' &&
        requirement.yearIndex === 0,
    );
    expect(carried.length).toBe(1);
    expect(carried[0]?.status).toBe('overdue');
  });

  test('an unfiled labour obligation keeps accruing in year 1', () => {
    const base = buildStartingState(catalog);
    const year0 = {
      ...base,
      clock: clockOn(0, 70),
      extendedSystems: {
        ...base.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [],
          obligations: [],
        },
      },
    };
    const night0 = advanceLabourComplianceNight(year0);
    const obligation0 =
      night0.extendedSystems?.labourCompliance?.obligations?.find(
        (record) =>
          record.filingId === 'minimum_wage_report' && record.yearIndex === 0,
      );
    expect(obligation0).toBeDefined();
    const charged0 = obligation0?.chargedCents ?? 0;

    const year1 = { ...night0, clock: clockOn(1, 2) };
    const night1 = advanceLabourComplianceNight(year1);
    const obligation1 =
      night1.extendedSystems?.labourCompliance?.obligations?.find(
        (record) =>
          record.filingId === 'minimum_wage_report' && record.yearIndex === 0,
      );
    expect(obligation1?.chargedCents ?? 0).toBeGreaterThan(charged0);
    expect(night1.finance.cashCents).toBeLessThan(night0.finance.cashCents);
  });
});
