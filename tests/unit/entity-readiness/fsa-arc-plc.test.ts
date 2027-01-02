/** Entity-readiness FSA ARC/PLC implementation regressions (FA-01..FA-10). */
// @lat: [[unit-engine#Engine unit tests#FSA ARC/PLC Night posting]]
import { describe, expect, test } from 'bun:test';
import { FSA_CALIBRATED_RULES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { statusNoticesNight } from '../../../src/farmbench/engine/finance/compliance-night.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  ARC_MAX_PAYMENT_PCT,
  ARC_REVENUE_GUARANTEE_PCT,
  acreageReportKey,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  FSA_AGI_CEILING_CENTS,
  FSA_BASE_ACRE_FACTOR_PCT,
  FSA_PAYMENT_LIMIT_CENTS,
  postFsaArcPlc,
  programDocsClosedKey,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function nightContext(state: FarmState) {
  return {
    clock: state.clock,
    seed: 'fsa-entity-readiness',
    inspectionProbability: 0,
  } as Parameters<typeof statusNoticesNight>[1];
}

describe('entity-readiness FSA ARC/PLC', () => {
  test('FA-02: one per-person payment cap is shared across elected crops', async () => {
    const run = await createRun({ seed: 'fsa-shared-cap' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 215 },
      programs: {
        ...base.programs,
        baseAcres: { ...base.programs.baseAcres, corn: 500, soybean: 500 },
      },
      market: {
        ...base.market,
        pricesCents: { ...base.market.pricesCents, corn: 300, soybean: 300 },
      },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          'arc_plc:PLC:soybean',
          'fsa_election_day:0:corn:10',
          'fsa_election_day:0:soybean:10',
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 500 }),
          acreageReportKey({ yearIndex: 0, crop: 'soybean', filedAcres: 500 }),
          programDocsClosedKey('arc_plc', 0),
        ],
        funds: {},
      },
    };
    const before = accountBalanceCents(state.ledger, 'gov_payments');
    const settled = postFsaArcPlc(state, state.clock);
    // The uncapped crop payments exceed the shared limit; the combined gross
    // cannot exceed the per-person cap and the second crop is clipped.
    const expectedNet =
      FSA_PAYMENT_LIMIT_CENTS -
      Math.round((FSA_PAYMENT_LIMIT_CENTS * 5.7) / 100);
    expect(accountBalanceCents(settled.ledger, 'gov_payments') - before).toBe(
      expectedNet,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'FSA_PAYMENT_LIMIT_REACHED',
      ),
    ).toBe(true);
  });

  test('FA-03: get_programs publishes an arc_plc draft per base crop before enrolment', async () => {
    const run = await createRun({ seed: 'fsa-pre-enrolment' });
    const programs = (
      invoke('get_programs', run.state, {}).data as {
        programs: {
          programId: string;
          crop: string;
          enrolled: boolean;
          deadlines: { id: string; enablingTool: string }[];
        }[];
      }
    ).programs.filter((entry) => entry.programId === 'arc_plc');
    expect(programs.map((entry) => entry.crop).sort()).toEqual([
      'corn',
      'soybean',
      'winter_wheat',
    ]);
    for (const entry of programs) {
      expect(entry.enrolled).toBe(false);
      expect(entry.deadlines[0]?.id).toBe('fsa_election');
      expect(entry.deadlines[0]?.enablingTool).toBe('apply_grant');
    }
    const observation = buildObservation(run.state);
    expect(
      observation.sales?.programHints?.some(
        (hint) => hint.enablingTool === 'apply_grant',
      ),
    ).toBe(true);
    const deadlines = namedDeadlines(run.state, 0, 1);
    expect(
      deadlines.some(
        (deadline) =>
          deadline.kind === 'fsa_election' &&
          deadline.enablingTool === 'apply_grant',
      ),
    ).toBe(true);
  });

  test('FA-04: eligibility failure names the reason instead of PROGRAM_CONFLICT', async () => {
    const run = await createRun({ seed: 'fsa-agi-code' });
    const ineligible: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        taxLastFiled: {
          incomeCents: FSA_AGI_CEILING_CENTS + 1,
          yearIndex: 0,
          day: 1,
        },
      },
    };
    const rejected = invoke('apply_grant', ineligible, {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 20 },
    });
    expect(rejected.code).toBe('AGI_CEILING_EXCEEDED');
    expect(rejected.state).toBe(ineligible);

    // A genuine stacking conflict still uses PROGRAM_CONFLICT.
    const conflicted: FarmState = {
      ...run.state,
      programsState: { applications: ['crp:home_place_40'], funds: {} },
    };
    const conflict = invoke('apply_grant', conflicted, {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 20 },
    });
    expect(conflict.code).toBe('PROGRAM_CONFLICT');
  });

  test('FA-05: a year-0 closure does not satisfy the year-1 document gate', async () => {
    const run = await createRun({ seed: 'fsa-closure-year' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 215, yearIndex: 1 },
      market: {
        ...run.state.market,
        pricesCents: { ...run.state.market.pricesCents, corn: 300 },
      },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          'fsa_election_day:0:corn:10',
          acreageReportKey({ yearIndex: 1, crop: 'corn', filedAcres: 20 }),
          programDocsClosedKey('arc_plc', 0),
        ],
        funds: {},
      },
    };
    const withheld = postFsaArcPlc(state, state.clock);
    expect(
      withheld.notices.some(
        (notice) => notice.code === 'FSA_DOCUMENTS_INCOMPLETE',
      ),
    ).toBe(true);
    const closed: FarmState = {
      ...state,
      programsState: {
        ...state.programsState!,
        applications: [
          ...state.programsState!.applications,
          programDocsClosedKey('arc_plc', 1),
        ],
      },
    };
    const settled = postFsaArcPlc(closed, closed.clock);
    expect(
      settled.notices.some((notice) => notice.code === 'FSA_PAYMENT'),
    ).toBe(true);
  });

  test('FA-07: program constants are the calibrated rule values', () => {
    expect(FSA_AGI_CEILING_CENTS).toBe(FSA_CALIBRATED_RULES.agiLimitCents);
    expect(FSA_PAYMENT_LIMIT_CENTS).toBe(FSA_CALIBRATED_RULES.paymentCapCents);
    expect(FSA_BASE_ACRE_FACTOR_PCT).toBe(
      FSA_CALIBRATED_RULES.baseAcreFactorPct,
    );
    expect(ARC_REVENUE_GUARANTEE_PCT).toBe(
      FSA_CALIBRATED_RULES.arcRevenueGuaranteePct,
    );
    expect(ARC_MAX_PAYMENT_PCT).toBe(FSA_CALIBRATED_RULES.arcMaxPaymentPct);
  });

  test('FA-08: get_programs and get_fsa_payment publish the numeric terms', async () => {
    const run = await createRun({ seed: 'fsa-terms' });
    const programs = (
      invoke('get_programs', run.state, {}).data as {
        programs: { programId: string; terms: Record<string, number> }[];
      }
    ).programs.filter((entry) => entry.programId === 'arc_plc');
    expect(programs.length).toBeGreaterThan(0);
    for (const entry of programs) {
      expect(entry.terms['paymentLimitCents']).toBe(12_500_000);
      expect(entry.terms['baseAcreFactorPct']).toBe(85);
      expect(entry.terms['agiCeilingCents']).toBe(90_000_000);
      expect(entry.terms['acreageSpotTolerancePct']).toBe(
        FSA_ACREAGE_SPOT_TOLERANCE_PCT,
      );
    }
    const payment = invoke('get_fsa_payment', run.state, {
      programId: 'arc_plc',
      crop: 'corn',
    });
    expect(payment.code).toBe('OK');
    expect(
      (payment.data as { terms: Record<string, number> }).terms[
        'paymentLimitCents'
      ],
    ).toBe(12_500_000);
  });

  test('FA-09: a ledger once-key replay does not emit a phantom FSA_PAYMENT', async () => {
    const run = await createRun({ seed: 'fsa-once-key' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 215 },
      market: {
        ...base.market,
        pricesCents: { ...base.market.pricesCents, corn: 300 },
      },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          'fsa_election_day:0:corn:10',
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 20 }),
          programDocsClosedKey('arc_plc', 0),
        ],
        funds: {},
      },
    };
    const first = postFsaArcPlc(state, state.clock);
    expect(first.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      true,
    );
    // Lose the persisted marker but keep the ledger once-key: the replay must
    // not claim a posting that the ledger skipped.
    const stripped: FarmState = {
      ...first,
      notices: [],
      programsState: {
        ...first.programsState!,
        applications: first.programsState!.applications.filter(
          (entry) => !entry.startsWith('fsa_paid:'),
        ),
      },
    };
    const before = accountBalanceCents(stripped.ledger, 'gov_payments');
    const replay = postFsaArcPlc(stripped, stripped.clock);
    expect(replay.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      false,
    );
    expect(accountBalanceCents(replay.ledger, 'gov_payments')).toBe(before);
    expect(
      replay.programsState?.applications.some((entry) =>
        entry.startsWith('fsa_paid:'),
      ),
    ).toBe(false);
  });

  test('FA-10: pending-application notice clears after closure and dedupes per year', async () => {
    const run = await createRun({ seed: 'fsa-pending-notice' });
    const open: FarmState = {
      ...run.state,
      programsState: {
        applications: ['arc_plc:PLC:corn', 'fsa_election_day:0:corn:10'],
        funds: {},
      },
    };
    const first = statusNoticesNight(open, nightContext(open));
    const pendingFirst = first.notices.filter(
      (notice) => notice.code === 'PROGRAM_APPLICATION_PENDING',
    );
    expect(pendingFirst).toHaveLength(1);
    const second = statusNoticesNight(first, nightContext(open));
    expect(
      second.notices.filter(
        (notice) => notice.code === 'PROGRAM_APPLICATION_PENDING',
      ),
    ).toHaveLength(1);

    const closed: FarmState = {
      ...open,
      programsState: {
        ...open.programsState!,
        applications: [
          ...open.programsState!.applications,
          programDocsClosedKey('arc_plc', 0),
        ],
      },
    };
    const after = statusNoticesNight(closed, nightContext(closed));
    expect(
      after.notices.some(
        (notice) => notice.code === 'PROGRAM_APPLICATION_PENDING',
      ),
    ).toBe(false);
  });

  test('FA-01: benchmark recording rejects a crop with no reference yield', async () => {
    const run = await createRun({ seed: 'fsa-no-reference' });
    const noAph: FarmState = {
      ...run.state,
      programs: {
        ...run.state.programs,
        aph: { ...run.state.programs.aph, corn: 0 },
      },
      fields: run.state.fields.map((field) => ({
        ...field,
        fieldHistory: [],
      })),
    };
    const rejected = invoke('record_arc_benchmark', noAph, {
      crop: 'corn',
      yields: [180, 180, 180],
      priceCentsPerBu: 442,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});
