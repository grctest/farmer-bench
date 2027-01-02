/** Acceptance regressions for the admin program findings (P-01..P-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATED_PROGRAMS,
  crpAnnualPaymentCents,
  crpPaymentDay,
  crpRentalCentsPerAcre,
  fsaSignupOpen,
} from '../../src/farmbench/engine/calibrated-finance.ts';
import { crpRentalNight } from '../../src/farmbench/engine/finance/transfers-night.ts';
import {
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_PAID_PREFIX,
  FSA_PAYMENT_DAY,
  fsaEligibility,
  postFsaArcPlc,
} from '../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#admin-fixes-programs]]
const SEED = 'admin-fixes-programs';
const catalog = await loadCatalogBundle();

function base(day = 1): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day } };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('P-05 — acreage-report day 137 is enforced', () => {
  test('a day-138 report is rejected with a specific reason', () => {
    const state = base(138);
    const result = invoke('file_acreage_report', state, {
      crop: 'corn',
      filedAcres: 20,
    });
    expect(result.code).toBe('DEADLINE_PASSED');
    expect(dataOf(result)['reason']).toBe('ACREAGE_REPORT_LATE');
    expect(result.state).toBe(state);
  });

  test('a day-137 report persists its filing day', () => {
    const result = invoke('file_acreage_report', base(137), {
      crop: 'corn',
      filedAcres: 20,
    });
    expect(result.code).toBe('OK');
    const key = String(dataOf(result)['key']);
    expect(key.endsWith(`:${FSA_ACREAGE_REPORT_DEADLINE_DAY}`)).toBe(true);
  });

  test('a late filed report withholds the day-215 payment', () => {
    const initial = base(1);
    const acres = initial.fields[0]?.acres ?? 40;
    const state: FarmState = {
      ...initial,
      clock: { ...initial.clock, day: FSA_PAYMENT_DAY },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          `acreage_report:0:corn:${acres}:138`,
          'fsa_acreage_day:0:corn:138',
        ],
        funds: {},
      },
    };
    const next = postFsaArcPlc(state, state.clock);
    expect(
      next.notices.some((notice) => notice.code === 'ACREAGE_REPORT_LATE'),
    ).toBe(true);
    expect(next.programsState?.applications).not.toContain(
      `${FSA_PAID_PREFIX}0:corn`,
    );
  });
});

describe('P-01/P-03/P-06/P-09 — live eligibility and program boundaries', () => {
  test('fsaEligibility rejects a missing or late acreage report', () => {
    const common = {
      enrolledDay: 10,
      baseAcres: 40,
      adjustedGrossIncomeCents: 1_000,
      conservationCompliant: true,
    };
    expect(fsaEligibility({ ...common, acreageReportDay: null }).eligible).toBe(
      false,
    );
    expect(
      fsaEligibility({
        ...common,
        acreageReportDay: FSA_ACREAGE_REPORT_DEADLINE_DAY + 1,
      }).reasons,
    ).toContain('MISSING_ACREAGE_REPORT');
  });

  test('the published signup window is disclosed and optionally enforced', () => {
    expect(fsaSignupOpen(100)).toBe(false);
    expect(fsaSignupOpen(200)).toBe(true);
    const result = invoke('apply_grant', base(100), {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn' },
      strict: true,
    });
    expect(result.code).toBe('DEADLINE_PASSED');
    expect(dataOf(result)['signupWindowOpen']).toBe(false);
  });

  test('generic CRP submission redirects to enroll_crp', () => {
    const state = base();
    const result = invoke('apply_grant', state, { programId: 'crp' });
    expect(result.code).toBe('UNSUPPORTED');
    expect(dataOf(result)['enrollingTool']).toBe('enroll_crp');
    expect(result.state).toBe(state);
  });

  test('FSA day-215 settlement never pays a crp key', () => {
    const state: FarmState = {
      ...base(FSA_PAYMENT_DAY),
      programsState: {
        applications: ['crp:home_place_40'],
        funds: {},
      },
    };
    const next = postFsaArcPlc(state, state.clock);
    expect(next.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      false,
    );
  });
});

describe('P-04 — CRP terms and payment use the calibrated band', () => {
  test('the annual quote is the band midpoint capped at the published limit', () => {
    const expected = Math.min(
      CALIBRATED_PROGRAMS.crp.annualCapCents,
      Math.round(10 * crpRentalCentsPerAcre()),
    );
    expect(crpAnnualPaymentCents(10)).toBe(expected);
    expect(crpRentalCentsPerAcre()).toBeGreaterThanOrEqual(
      CALIBRATED_PROGRAMS.crp.minRentalCentsPerAcre,
    );
  });

  test('the Night sweep pays the calibrated rate, not the old $150/acre', () => {
    const initial = base(crpPaymentDay());
    const parcel = initial.land.parcels[0];
    if (parcel === undefined) throw new Error('missing parcel');
    const state: FarmState = {
      ...initial,
      land: {
        ...initial.land,
        parcels: initial.land.parcels.map((candidate) =>
          candidate.parcelId === parcel.parcelId
            ? {
                ...candidate,
                tenure: 'owned',
                acres: 10,
                marketValueCents: candidate.marketValueCents ?? 1_000_000,
              }
            : candidate,
        ),
      },
      programsState: {
        applications: [`crp:${parcel.parcelId}`],
        funds: {},
      },
    };
    const next = crpRentalNight(state, {
      clock: state.clock,
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(next.finance.cashCents).toBe(
      state.finance.cashCents + crpAnnualPaymentCents(10),
    );
  });
});
