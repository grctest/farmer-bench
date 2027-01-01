/** Regression coverage for the deadline-horizon farmer audit fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  NAMED_DEADLINE_HORIZON_DAYS,
  obligationDeadline,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { truncatePromptToFloor } from '../../../src/farmbench/providers/prompt.ts';
import { MIN_USABLE_PROMPT_CHARS } from '../../../src/farmbench/providers/session.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const seedRun = await createRun({ seed: '1', catalog });
const baseState = seedRun.state;
const leaseId = baseState.leases?.agreements[0]?.leaseId ?? '';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function atDay(day: number, yearIndex = 0) {
  return {
    ...baseState,
    clock: {
      ...baseState.clock,
      yearIndex,
      day,
      phase: 'morning' as const,
      ticks: (yearIndex * 365 + day - 1) * 4,
    },
  } as typeof baseState;
}

function observationAt(day: number, yearIndex = 0) {
  return buildObservation(atDay(day, yearIndex));
}

describe('deadline horizon: lease term deadlines', () => {
  test('notice and renewal rows clear once notice is on file', () => {
    const day = 130;
    const before = observationAt(day).deadlines.map((row) => row.id);
    expect(before).toContain(`lease:${leaseId}:notice`);
    expect(before).toContain(`lease:${leaseId}:renewal`);
    const noticed = buildObservation({
      ...atDay(day),
      programsState: {
        applications: [`lease_notice:${leaseId}:${day}:0`],
        funds: {},
      },
    });
    const ids = noticed.deadlines.map((row) => row.id);
    expect(ids).not.toContain(`lease:${leaseId}:notice`);
    expect(ids).not.toContain(`lease:${leaseId}:renewal`);
  });

  test('a past term does not stay overdue and a renewal rolls to the next year', () => {
    const past = observationAt(190).deadlines.map((row) => row.id);
    expect(past).not.toContain(`lease:${leaseId}:notice`);
    expect(past).not.toContain(`lease:${leaseId}:renewal`);
    const renewed = buildObservation({
      ...atDay(190),
      leases: {
        agreements: (baseState.leases?.agreements ?? []).map((agreement) => ({
          ...agreement,
          noticeYearIndex: 1,
          renewalYearIndex: 1,
        })),
      },
    });
    const ids = renewed.deadlines.map((row) => row.id);
    expect(ids).not.toContain(`lease:${leaseId}:notice`);
  });
});

describe('deadline horizon: RMA insurance rows', () => {
  test('generic RMA rows step aside for policy rows and every row names a tool', () => {
    const policy = {
      policyId: 'POL-T',
      coverageLevel: 0.8,
      unitStructure: 'basic' as const,
      fields: [],
      insuredAcres: 40,
      aph: 205,
      projectedPriceCents: 462,
      premiumCents: 51_400,
      subsidyPct: 0.48,
      salesClosingDay: 15,
      acreageReportDay: 137,
      premiumDueDay: 168,
      dec10CutoffDay: 285,
      cropId: 'corn',
      status: 'active' as const,
      coverageYearIndex: 0,
      coverageStartDay: 10,
      premiumBilledYearIndex: undefined,
    };
    const observed = buildObservation({
      ...atDay(130),
      insurance: { policies: [policy] },
    });
    const rows = new Map(
      observed.deadlines.map((row) => [row.id, row] as const),
    );
    expect(rows.has('insurance:rma:sales_closing')).toBe(false);
    expect(rows.has('insurance:rma:acreage_report')).toBe(false);
    expect(rows.get('insurance:rma:premium_due')?.enablingTool).toBe(
      'get_upcoming_obligations',
    );
    expect(rows.get('insurance:POL-T:sales_closing')?.enablingTool).toBe(
      'enroll_insurance',
    );
    expect(rows.get('insurance:POL-T:acreage_report')?.enablingTool).toBe(
      'file_acreage_report',
    );
    expect(rows.get('insurance:POL-T:premium_due')?.enablingTool).toBe(
      'get_upcoming_obligations',
    );
    for (const row of observed.deadlines) {
      expect(row.enablingTool).toBeDefined();
      expect(findTool(row.enablingTool ?? '')).toBeDefined();
    }
    const billed = buildObservation({
      ...atDay(130),
      insurance: {
        policies: [{ ...policy, premiumBilledYearIndex: 0 }],
      },
    });
    expect(
      billed.deadlines
        .map((row) => row.id)
        .filter((id) => id.includes('premium')),
    ).toEqual([]);
  });

  test('the Dec 10 cutoff obeys the 60-day horizon and carries a severity', () => {
    const early = observationAt(1).deadlines.filter(
      (row) => row.id === 'insurance:rma:dec10_cutoff',
    );
    expect(early).toEqual([]);
    const late = observationAt(250).deadlines.find(
      (row) => row.id === 'insurance:rma:dec10_cutoff',
    );
    expect(late).toBeDefined();
    expect(late?.severity).toBeDefined();
    expect((late?.daysUntil ?? 999) <= NAMED_DEADLINE_HORIZON_DAYS).toBe(true);
  });
});

describe('deadline horizon: one named-deadline authority', () => {
  test('get_upcoming_obligations.deadlines agrees with the observation wall', () => {
    const state = atDay(130);
    const observation = buildObservation(state);
    const result = requireTool('get_upcoming_obligations').invoke(state, {
      horizonDays: 60,
    });
    const namedIds = (
      (result.data as { deadlines: { id: string }[] }).deadlines ?? []
    ).map((row) => row.id);
    expect(namedIds).toContain(`lease:${leaseId}:notice`);
    const observationIds = new Set(observation.deadlines.map((row) => row.id));
    for (const id of namedIds) {
      expect(observationIds.has(id)).toBe(true);
    }
  });

  test('give_lease_notice also files the compliance marker; file_report gives notice', () => {
    const state = atDay(130);
    const give = requireTool('give_lease_notice').invoke(state, { leaseId });
    expect(give.code).toBe('OK');
    const apps = (give.state.programsState?.applications ?? []) as string[];
    expect(apps).toContain(`lease_notice:${leaseId}:130:0`);
    expect(apps).toContain('filed:lease_notice:130');
    const afterGive = buildObservation(give.state);
    expect(afterGive.deadlines.map((row) => row.id)).not.toContain(
      `lease:${leaseId}:notice`,
    );
    expect(afterGive.deadlines.map((row) => row.id)).not.toContain(
      'filing:lease_notice',
    );

    const file = requireTool('file_report').invoke(
      state,
      { report_type: 'lease_notice' },
      {},
    );
    expect(file.code).toBe('OK');
    const filedApps = (file.state.programsState?.applications ??
      []) as string[];
    expect(filedApps).toContain(`lease_notice:${leaseId}:130:0`);
    expect(filedApps).toContain('filed:lease_notice:130');
    expect(
      buildObservation(file.state).deadlines.map((row) => row.id),
    ).not.toContain(`lease:${leaseId}:notice`);
  });
});

describe('deadline horizon: scheduled payables and obligations', () => {
  test('a scheduled payable 20 days out is visible on the 60-day wall', () => {
    const state = {
      ...atDay(100),
      scheduled: [
        ...(baseState.scheduled ?? []),
        {
          id: 'LEASE-PROBE',
          kind: 'lease_payment',
          dueDay: 120,
          dueYearIndex: 0,
          amountCents: 50_000,
        },
      ],
    } as typeof baseState;
    const ids = buildObservation(state).deadlines.map((row) => row.id);
    expect(ids).toContain('scheduled:LEASE-PROBE');
  });

  test('obligation deadlines are year-aware', () => {
    const row = obligationDeadline(
      {
        id: 'OB-Y',
        kind: 'lease_rent',
        dueDay: 10,
        dueYearIndex: 1,
        amountCents: 5,
      },
      0,
      300,
    );
    expect(row.dueYearIndex).toBe(1);
    expect(row.daysUntil).toBe(365 + 10 - 300);
  });
});

describe('deadline horizon: prompt truncation floor', () => {
  test('a long-horizon kind survives the nearest-eight deadline slice', () => {
    const deadlines = [
      ...Array.from({ length: 12 }, (_, index) => ({
        id: `short-${index}`,
        kind: 'compliance_filing',
        dueYearIndex: 0,
        dueDay: index + 1,
        daysUntil: index,
        amountCents: null,
        enablingTool: 'file_report',
        severity: 'low' as const,
      })),
      {
        id: 'lease:home_place_40:notice',
        kind: 'lease_notice',
        dueYearIndex: 0,
        dueDay: 60,
        daysUntil: 55,
        amountCents: null,
        enablingTool: 'give_lease_notice',
        severity: 'low' as const,
      },
    ];
    const observation = {
      alerts: [],
      deadlines,
    } as unknown as Parameters<typeof truncatePromptToFloor>[2];
    const cut = truncatePromptToFloor(
      'x'.repeat(9000),
      MIN_USABLE_PROMPT_CHARS,
      observation,
      [],
    );
    expect(cut).not.toBeNull();
    expect(cut ?? '').toContain('lease:home_place_40:notice');
  });
});
