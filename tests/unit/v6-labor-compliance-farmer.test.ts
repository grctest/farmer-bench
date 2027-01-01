/** Agent-readiness v6 labour-compliance farmer regressions (F-01..F-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  advanceLabourComplianceNight,
  fileLabourFiling,
} from '../../src/farmbench/engine/labour-compliance.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function clockOn(yearIndex: number, day: number) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + 3);
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function worker(id: string) {
  return {
    id,
    role: 'operator',
    skill: 0.9,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  };
}

describe('v6 labour-compliance farmer', () => {
  test('F-01 unfiled obligations accrue to the cap with no pre-existing seam', () => {
    const base = buildStartingState(catalog);
    expect(base.extendedSystems?.labourCompliance).toBeUndefined();
    const day130 = { ...base, clock: clockOn(0, 130) };
    const night = advanceLabourComplianceNight(day130);
    // min wage: 70 days late -> 45,000 cap; pesticide: 40 days -> 60,000 cap;
    // guest worker: 10 days -> 20,000.
    expect(accountBalanceCents(night.ledger, 'fines')).toBe(125_000);
    expect(
      night.notices.some(
        (notice) =>
          notice.code === 'LABOUR_FILING_OVERDUE' &&
          notice.enablingTool === 'file_labour_compliance',
      ),
    ).toBe(true);
    const later = advanceLabourComplianceNight({
      ...night,
      clock: clockOn(0, 131),
    });
    // The two capped obligations stop at their cap; the guest worker plan adds
    // exactly one more day.
    expect(accountBalanceCents(later.ledger, 'fines')).toBe(127_000);
  });

  test('F-01 on-time filings post no fines and no Night charge', () => {
    const base = buildStartingState(catalog);
    const filed = fileLabourFiling(base, 'minimum_wage_report', clockOn(0, 60));
    expect(filed.ok).toBe(true);
    if (!filed.ok) return;
    expect(accountBalanceCents(filed.state.ledger, 'fines')).toBe(0);
    const night = advanceLabourComplianceNight(filed.state);
    expect(accountBalanceCents(night.ledger, 'fines')).toBe(0);
  });

  test('F-02 a late year-0 record is not re-charged in year 1', () => {
    const base = buildStartingState(catalog);
    const filed = fileLabourFiling(
      { ...base, clock: clockOn(0, 61) },
      'minimum_wage_report',
      clockOn(0, 61),
    );
    expect(filed.ok).toBe(true);
    if (!filed.ok) return;
    const year0Night = advanceLabourComplianceNight(filed.state);
    expect(accountBalanceCents(year0Night.ledger, 'fines')).toBe(3_000);
    const year1Night = advanceLabourComplianceNight({
      ...year0Night,
      clock: clockOn(1, 2),
    });
    expect(accountBalanceCents(year1Night.ledger, 'fines')).toBe(3_000);
    expect(
      year1Night.extendedSystems?.labourCompliance?.filings[0]?.penalizedYears,
    ).toEqual([0]);
  });

  test('F-03 get_safety_status publishes injury, illness, comp and notices', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      labour: { workers: [worker('W-LCF')], wagesPayableCents: 0 },
      workerSeams: [{ workerId: 'W-LCF', workersCompCovered: false }],
      extendedSystems: {
        ...base.extendedSystems,
        labourManagement: {
          workers: 1,
          compPremiumCents: 2400,
          compClaimsCents: 5000,
        },
      },
      notices: [
        ...base.notices,
        {
          id: 'NOTICE-TEST-INJURY',
          day: base.clock.day,
          yearIndex: 0,
          phase: base.clock.phase,
          code: 'WORKER_INJURY',
          message: 'injury',
        },
        {
          id: 'NOTICE-TEST-COMP',
          day: base.clock.day,
          yearIndex: 0,
          phase: base.clock.phase,
          code: 'WORKER_COMP_CLAIM',
          message: 'claim',
        },
        {
          id: 'NOTICE-TEST-ILLNESS',
          day: base.clock.day,
          yearIndex: 0,
          phase: base.clock.phase,
          code: 'WORKER_ILLNESS',
          message: 'illness',
        },
      ],
    };
    const result = tool('get_safety_status').invoke(state, {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      workers: {
        id: string;
        injury: unknown;
        workersCompCovered: boolean;
      }[];
      workersComp: { uncoveredHands: number; claimsCents: number };
      recentNotices: { code: string }[];
    };
    expect(data.workers[0]?.workersCompCovered).toBe(false);
    expect(data.workersComp.uncoveredHands).toBe(1);
    expect(data.workersComp.claimsCents).toBe(5_000);
    expect(data.recentNotices.map((notice) => notice.code)).toContain(
      'WORKER_INJURY',
    );
    expect(data.recentNotices.map((notice) => notice.code)).toContain(
      'WORKER_COMP_CLAIM',
    );
    expect(data.recentNotices.map((notice) => notice.code)).toContain(
      'WORKER_ILLNESS',
    );
    const healthy = tool('get_safety_status').invoke(base, {});
    const healthyData = healthy.data as {
      workers: unknown[];
      recentNotices: { code: string }[];
    };
    expect(healthyData.workers).toEqual([]);
    expect(healthyData.recentNotices).toEqual([]);
  });

  test('F-04 late-filing preview equals the final ledger settlement', () => {
    const base = buildStartingState(catalog);
    const day61 = { ...base, clock: clockOn(0, 61) };
    const status = tool('get_labour_compliance_status').invoke(day61, {});
    const preview = (
      status.data as {
        liabilityPreviews: { filingId: string; annualLiabilityCents: number }[];
      }
    ).liabilityPreviews.find((row) => row.filingId === 'minimum_wage_report');
    expect(preview?.annualLiabilityCents).toBe(3_000);
    const filed = fileLabourFiling(day61, 'minimum_wage_report', day61.clock);
    expect(filed.ok).toBe(true);
    if (!filed.ok) return;
    expect(filed.annualLiabilityCents).toBe(3_000);
    const night = advanceLabourComplianceNight(filed.state);
    expect(accountBalanceCents(night.ledger, 'fines')).toBe(3_000);
  });

  test('F-04 preview includes an already-charged unfiled obligation', () => {
    const base = buildStartingState(catalog);
    const day70 = { ...base, clock: clockOn(0, 70) };
    const night = advanceLabourComplianceNight(day70);
    const status = tool('get_labour_compliance_status').invoke(night, {});
    const preview = (
      status.data as {
        liabilityPreviews: { filingId: string; annualLiabilityCents: number }[];
      }
    ).liabilityPreviews.find((row) => row.filingId === 'minimum_wage_report');
    expect(preview?.annualLiabilityCents).toBe(15_000);
    const filed = fileLabourFiling(night, 'minimum_wage_report', night.clock);
    expect(filed.ok).toBe(true);
    if (!filed.ok) return;
    expect(filed.penaltyCents).toBe(0);
    expect(filed.annualLiabilityCents).toBe(15_000);
    const afterNight = advanceLabourComplianceNight(filed.state);
    expect(accountBalanceCents(afterNight.ledger, 'fines')).toBe(15_000);
  });

  test('F-06 file_labour_compliance echoes its record id', () => {
    const base = buildStartingState(catalog);
    const filed = tool('file_labour_compliance').invoke(base, {
      filing_id: 'minimum_wage_report',
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as { recordId: string };
    expect(data.recordId).toBe('LABOURFILING-0-minimum_wage_report');
    const status = tool('get_labour_compliance_status').invoke(filed.state, {});
    const filings = (status.data as { filings: { id: string }[] }).filings;
    expect(filings[0]?.id).toBe(data.recordId);
    const duplicate = tool('file_labour_compliance').invoke(filed.state, {
      filingId: 'minimum_wage_report',
    });
    expect(duplicate.code).toBe('ALREADY_FILED');
    expect(duplicate.data).not.toHaveProperty('recordId');
  });
});
