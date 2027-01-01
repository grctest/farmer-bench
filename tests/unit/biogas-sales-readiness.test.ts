/** Biogas-revenue sales readiness: F1..F10 regression coverage. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  DIGESTATE_KG_PER_HEAD_PER_SEASON,
  DIGESTER_ANNUAL_REVENUE_CENTS,
  DIGESTER_CAPITAL_CENTS,
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  DIVERSIFIED_DECOMMISSION_SHARE,
  DIVERSIFIED_RESALE_SHARE,
  ENERGY_SETTLEMENT_DAYS,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { herdManureKg } from '../../src/farmbench/engine/manure-storage.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const seed = 'biogas-sales-readiness';
const baseRun = await createRun({ seed });

interface DigesterStatusView {
  installed?: boolean;
  annualRevenueCents?: number;
  settledThisYear?: boolean;
  enablingTool?: string | null;
  feedstockRequiredKg?: number;
  herdHead?: number;
  herdManureKg?: number;
  requiredFeedstockKg?: number;
}

interface PowerView {
  available?: boolean;
  gridUp?: boolean;
  outageDaysRemaining?: number;
  generatorFuelL?: number;
}

interface ObservationDataView {
  diversified?: { digesterStatus?: DigesterStatusView };
  infrastructure?: { power?: PowerView | null };
}

interface OpportunityRowView {
  id: string;
  available?: boolean;
  headShortfall?: number;
  requiredHead?: number;
}

interface LeversDataView {
  opportunityReport?: OpportunityRowView[];
}

interface StatusDataView {
  digesterStatus?: DigesterStatusView;
}

function sessionAtDay(day: number) {
  return createSession({
    ...baseRun,
    state: {
      ...baseRun.state,
      clock: clockAtTick((day - 1) * 4),
    },
  });
}

async function withQualifyingHerd(day: number, manureKg?: number) {
  const session = sessionAtDay(day);
  const bought = await invokeTool(session, 'buy_livestock', {
    species: 'sheep',
    head: 50,
  });
  if (bought.code !== 'OK')
    throw new Error(`sheep purchase failed: ${bought.code}`);
  if (manureKg !== undefined) {
    session.run.state = {
      ...session.run.state,
      livestock: session.run.state.livestock.map((herd) => ({
        ...herd,
        manureKg,
      })),
    };
  }
  return session;
}

describe('biogas sales readiness', () => {
  test('F1: build advertises the real NAV delta and publishes revenue separately', async () => {
    const session = await withQualifyingHerd(1);
    const before = computeNav(session.run.state).total;
    const built = await invokeTool(session, 'build_digester', {});
    expect(built.code).toBe('OK');
    const after = computeNav(session.run.state).total;
    const advertised = Number(
      (built.data as Record<string, unknown>)['navDeltaCents'],
    );
    expect(advertised).toBe(after - before);
    expect(advertised).toBe(
      Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) -
        DIGESTER_CAPITAL_CENTS -
        Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE),
    );
    expect((built.data as Record<string, unknown>)['annualRevenueCents']).toBe(
      DIGESTER_ANNUAL_REVENUE_CENTS,
    );
  });

  test('F2: build + one season + exit clears its capital cost', async () => {
    const session = await withQualifyingHerd(1, 100_000);
    const nav0 = computeNav(session.run.state).total;
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    session.run.state = {
      ...session.run.state,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * 4),
    };
    const settled = await invokeTool(session, 'settle_biogas_revenue', {});
    expect(settled.code).toBe('OK');
    const retired = await invokeTool(session, 'retire_enterprise', {
      target: 'digester',
    });
    expect(retired.code).toBe('OK');
    const nav1 = computeNav(session.run.state).total;
    expect(nav1).toBeGreaterThan(nav0);
  });

  test('F3: observation publishes the digester status outside the sales budget', async () => {
    const session = await withQualifyingHerd(1);
    await invokeTool(session, 'build_digester', {});
    const obs = await invokeTool(session, 'get_observation', {});
    const digesterStatus = (obs.data as ObservationDataView).diversified
      ?.digesterStatus;
    expect(digesterStatus).toBeDefined();
    expect(digesterStatus.installed).toBe(true);
    expect(digesterStatus.annualRevenueCents).toBe(
      DIGESTER_ANNUAL_REVENUE_CENTS,
    );
    expect(digesterStatus.settledThisYear).toBe(false);
    expect(digesterStatus.enablingTool).toBe('settle_biogas_revenue');
    expect(digesterStatus.feedstockRequiredKg).toBe(
      (digesterStatus.herdHead as number) *
        DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
    );
  });

  test('F4: observation publishes power availability before any outage', async () => {
    const session = sessionAtDay(1);
    const obs = await invokeTool(session, 'get_observation', {});
    const power = (obs.data as ObservationDataView).infrastructure?.power;
    expect(power).not.toBeNull();
    expect(power?.available).toBe(true);
    expect(power?.gridUp).toBe(true);
    expect(power?.outageDaysRemaining).toBe(0);
    expect(power?.generatorFuelL).toBe(0);

    await invokeTool(session, 'report_grid_outage', { days: 2 });
    const outageObs = await invokeTool(session, 'get_observation', {});
    const outagePower = (outageObs.data as ObservationDataView).infrastructure
      ?.power;
    expect(outagePower?.available).toBe(false);
    expect(outagePower?.outageDaysRemaining).toBeGreaterThan(0);
  });

  test('F5: get_profit_levers gates the digester on the herd requirement', async () => {
    const session = sessionAtDay(1);
    const levers = await invokeTool(session, 'get_profit_levers', {});
    const report = (levers.data as LeversDataView).opportunityReport;
    const before = report?.find((row) => row.id === 'digester');
    expect(before?.available).toBe(false);
    expect(before?.headShortfall).toBe(40);
    expect(before?.requiredHead).toBe(100);

    await invokeTool(session, 'buy_livestock', { species: 'sheep', head: 50 });
    const leversAfter = await invokeTool(session, 'get_profit_levers', {});
    const after = (leversAfter.data as LeversDataView).opportunityReport?.find(
      (row) => row.id === 'digester',
    );
    expect(after?.available).toBe(true);
  });

  test('F6/F8: settlement debits feedstock and reports consistent cash', async () => {
    const session = await withQualifyingHerd(ENERGY_SETTLEMENT_DAYS, 100_000);
    await invokeTool(session, 'build_digester', {});
    const manureBefore = herdManureKg(session.run.state);
    const cashBefore = session.run.state.finance.cashCents;
    const settled = await invokeTool(session, 'settle_biogas_revenue', {});
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    const head = session.run.state.livestock.reduce(
      (total: number, herd: { head: number }) => total + herd.head,
      0,
    );
    const expectedFeedstock = head * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON;
    expect(data['feedstockKg']).toBe(expectedFeedstock);
    expect(herdManureKg(session.run.state)).toBe(
      manureBefore - expectedFeedstock,
    );
    expect(data['revenueCents']).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(data['grossRevenueCents']).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(data['netCashCents']).toBe(
      session.run.state.finance.cashCents - cashBefore,
    );
    expect(data['digestateKg']).toBe(head * DIGESTATE_KG_PER_HEAD_PER_SEASON);
    const status = await invokeTool(session, 'get_enterprise_status', {});
    const digesterStatus = (status.data as StatusDataView).digesterStatus;
    expect(digesterStatus.herdManureKg).toBe(herdManureKg(session.run.state));
    expect(digesterStatus.requiredFeedstockKg).toBe(expectedFeedstock);
  });

  test('F6: settlement refuses a herd with no feedstock', async () => {
    const session = await withQualifyingHerd(ENERGY_SETTLEMENT_DAYS, 0);
    await invokeTool(session, 'build_digester', {});
    const refused = await invokeTool(session, 'settle_biogas_revenue', {});
    expect(refused.code).toBe('INSUFFICIENT_FEEDSTOCK');
    expect((refused.data as Record<string, unknown>)['availableKg']).toBe(0);
  });

  test('F7: digestate application returns a meaningful soil nitrogen dose, cut in the winter window', async () => {
    const session = await withQualifyingHerd(ENERGY_SETTLEMENT_DAYS, 100_000);
    await invokeTool(session, 'build_digester', {});
    await invokeTool(session, 'settle_biogas_revenue', {});
    const soilBefore = session.run.state.fields[0].soil.nitrogenKgHa;
    const applied = await invokeTool(session, 'apply_digestate', {
      fieldId: 'F-001',
    });
    expect(applied.code).toBe('OK');
    const data = applied.data as Record<string, unknown>;
    expect(Number(data['digestateKg'])).toBeGreaterThan(0);
    // Day 365 falls inside the Dec 21-Apr 1 winter spreading window, so the
    // shared manure gate halves the dose and persists a manure_window record.
    expect(data['winterProhibited']).toBe(true);
    expect(Number(data['efficacyFactor'])).toBe(0.5);
    expect(Number(data['nitrogenKgHa'])).toBeGreaterThan(5);
    expect(session.run.state.fields[0].soil.nitrogenKgHa).toBe(
      soilBefore + Number(data['nitrogenKgHa']),
    );
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'manure_window'),
    ).toBe(true);
  });

  test('F9: settlement is refused before the due day and allowed on it', async () => {
    const early = await withQualifyingHerd(1, 100_000);
    await invokeTool(early, 'build_digester', {});
    const refused = await invokeTool(early, 'settle_biogas_revenue', {});
    expect(refused.code).toBe('NOT_DUE');

    const due = await withQualifyingHerd(ENERGY_SETTLEMENT_DAYS, 100_000);
    await invokeTool(due, 'build_digester', {});
    expect((await invokeTool(due, 'settle_biogas_revenue', {})).code).toBe(
      'OK',
    );
  });
});
