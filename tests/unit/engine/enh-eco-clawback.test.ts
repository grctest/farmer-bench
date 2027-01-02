/**
 * Acceptance: ecosystem and land-enterprise clawbacks never drive cash below
 * zero and never silently forgive the unpaid remainder, and the permanence
 * years-held test uses the day within the year, not only the year difference.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  ecosystemCreditPaymentCents,
  ecosystemEnrollmentRecordForSeason,
  ecosystemSettlementMarker,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceLandEnterpriseNight,
  EARLY_EXIT_CLAWBACK_SHARE,
  enrollLandEnterprise,
  landEnterpriseClawbackPreviewCents,
  terminateLandEnterprise,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-eco-clawback]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

/** Drains cash to a target through the ledger so finance and ledger agree. */
function drainCash(state: FarmState, targetCashCents: number): FarmState {
  const delta = state.finance.cashCents - targetCashCents;
  if (delta <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Drain cash for clawback test',
    [
      { accountId: 'losses', direction: 'debit', amountCents: delta },
      { accountId: 'cash', direction: 'credit', amountCents: delta },
    ],
  );
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: targetCashCents },
  };
}

/** Verified one-season carbon record on 100 acres, started day 200 of year 0. */
function verifiedSeasonRecord(id: string) {
  const program = catalog.ecosystemMarkets?.programs.find(
    (candidate) => candidate.id === 'eco-carbon-cover',
  );
  if (program === undefined) throw new TypeError('missing eco-carbon-cover');
  const record = verifyEcosystemCredits({
    record: ecosystemEnrollmentRecordForSeason({
      id,
      program,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 100,
      yearIndex: 0,
      day: 200,
    }),
    program,
    yearIndex: 0,
    day: 300,
    practiceVerified: true,
  });
  // Clawback only recovers proceeds actually settled; mark the verified lot
  // paid so the early-exit fine has a base to apply to.
  return {
    record: ecosystemSettlementMarker(record, { yearIndex: 0, day: 300 }),
    program,
  };
}

/** Session carrying one verified record, with optional clock and cash overrides. */
async function ecosystemSession(input: {
  readonly record: EcosystemMarketRecordState;
  readonly cashCents?: number;
  readonly yearIndex?: number;
  readonly day?: number;
}) {
  const run = await createRun({ seed: 'enh-eco-clawback' });
  let state: FarmState = {
    ...run.state,
    clock: clockAtTick(
      (input.yearIndex ?? run.state.clock.yearIndex) * 1460 +
        ((input.day ?? run.state.clock.day) - 1) * 4,
    ),
    ecosystemMarkets: { records: [input.record] },
  };
  if (input.cashCents !== undefined) {
    state = drainCash(state, input.cashCents);
  }
  return createSession({ ...run, state });
}

describe('ecosystem clawback cash discipline', () => {
  test('a small clawback is fully paid from cash', async () => {
    const { record, program } = verifiedSeasonRecord('ECO-CLAW-POS');
    const expected =
      ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0) * 2;
    const session = await ecosystemSession({ record, day: 300 });
    const before = session.run.state.finance.cashCents;
    const payableBefore = accountBalanceCents(
      session.run.state.ledger,
      'accounts_payable',
    );
    const finesBefore = accountBalanceCents(session.run.state.ledger, 'fines');
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: record.id,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { clawbackCents: number }).clawbackCents).toBe(
      expected,
    );
    expect((result.data as { yearsHeld: number }).yearsHeld).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(before - expected);
    expect(
      accountBalanceCents(session.run.state.ledger, 'accounts_payable'),
    ).toBe(payableBefore);
    expect(accountBalanceCents(session.run.state.ledger, 'fines')).toBe(
      finesBefore + expected,
    );
    expect(session.run.state.ecosystemMarkets?.records?.[0]?.status).toBe(
      'cancelled',
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a clawback larger than cash leaves cash at zero and a payable remainder', async () => {
    const { record, program } = verifiedSeasonRecord('ECO-CLAW-NEG');
    const expected =
      ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0) * 2;
    const availableCash = 10_000;
    const session = await ecosystemSession({
      record,
      day: 300,
      cashCents: availableCash,
    });
    const payableBefore = accountBalanceCents(
      session.run.state.ledger,
      'accounts_payable',
    );
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: record.id,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { clawbackCents: number }).clawbackCents).toBe(
      expected,
    );
    expect(session.run.state.finance.cashCents).toBe(0);
    expect(session.run.state.finance.cashCents).toBeGreaterThanOrEqual(0);
    expect(
      accountBalanceCents(session.run.state.ledger, 'accounts_payable'),
    ).toBe(payableBefore + expected - availableCash);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('an enrollment held one day short of a year is not a full year', async () => {
    const { record, program } = verifiedSeasonRecord('ECO-CLAW-DAY');
    const expected =
      ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0) * 2;
    const justShort = await ecosystemSession({
      record,
      yearIndex: 1,
      day: 199,
    });
    const preview = await invokeTool(justShort, 'get_ecosystem_markets', {});
    const previewRecords = (
      preview.data as {
        records: readonly { pendingClawbackCents: number }[];
      }
    ).records;
    expect(previewRecords[0]?.pendingClawbackCents).toBe(expected);
    const cancelled = await invokeTool(
      justShort,
      'cancel_ecosystem_enrollment',
      { recordId: record.id },
    );
    expect((cancelled.data as { yearsHeld: number }).yearsHeld).toBe(0);
    expect((cancelled.data as { clawbackCents: number }).clawbackCents).toBe(
      expected,
    );

    const anniversary = await ecosystemSession({
      record,
      yearIndex: 1,
      day: 200,
    });
    const atAnniversary = await invokeTool(
      anniversary,
      'get_ecosystem_markets',
      {},
    );
    const anniversaryRecords = (
      atAnniversary.data as {
        records: readonly { pendingClawbackCents: number }[];
      }
    ).records;
    // One whole year held, but the catalog permanence obligation (10 years for
    // eco-carbon-cover) still applies, so the breach remains.
    expect(anniversaryRecords[0]?.pendingClawbackCents).toBe(expected);
    const stillBreached = await invokeTool(
      anniversary,
      'cancel_ecosystem_enrollment',
      { recordId: record.id },
    );
    expect((stillBreached.data as { yearsHeld: number }).yearsHeld).toBe(1);
    expect(
      (stillBreached.data as { clawbackCents: number }).clawbackCents,
    ).toBe(expected);
  });
});

describe('land-enterprise clawback cash discipline', () => {
  function enrolledEasement(cashCents?: number): {
    readonly state: FarmState;
    readonly enrollmentId: string;
    readonly clawbackCents: number;
    readonly dutyClawbackCents: number;
  } {
    const base = buildStartingState(catalog);
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      10,
      base.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const state =
      cashCents === undefined
        ? enrolled.state
        : drainCash(enrolled.state, cashCents);
    return {
      state,
      enrollmentId: enrolled.data.enrollment.id,
      clawbackCents: landEnterpriseClawbackPreviewCents(
        state,
        enrolled.data.enrollment.id,
      ),
      dutyClawbackCents: Math.round(
        enrolled.data.enrollment.annualPaymentCents * EARLY_EXIT_CLAWBACK_SHARE,
      ),
    };
  }

  test('a small clawback is fully paid from cash', () => {
    const { state, enrollmentId, clawbackCents } = enrolledEasement();
    const before = state.finance.cashCents;
    const payableBefore = accountBalanceCents(state.ledger, 'accounts_payable');
    const ended = terminateLandEnterprise(state, enrollmentId, state.clock);
    expect(ended.ok).toBe(true);
    if (!ended.ok) throw new TypeError('terminate failed');
    expect(ended.state.finance.cashCents).toBe(before - clawbackCents);
    expect(accountBalanceCents(ended.state.ledger, 'accounts_payable')).toBe(
      payableBefore,
    );
    assertLedgerBalanced(ended.state.ledger);
  });

  test('a clawback larger than cash is not refused and books a payable', () => {
    const availableCash = 5_000;
    const { state, enrollmentId, clawbackCents } =
      enrolledEasement(availableCash);
    const payableBefore = accountBalanceCents(state.ledger, 'accounts_payable');
    const incomeBefore = accountBalanceCents(state.ledger, 'gov_payments');
    const ended = terminateLandEnterprise(state, enrollmentId, state.clock);
    expect(ended.ok).toBe(true);
    if (!ended.ok) throw new TypeError('terminate failed');
    expect(ended.state.finance.cashCents).toBe(0);
    expect(accountBalanceCents(ended.state.ledger, 'accounts_payable')).toBe(
      payableBefore + clawbackCents - availableCash,
    );
    expect(
      incomeBefore - accountBalanceCents(ended.state.ledger, 'gov_payments'),
    ).toBe(clawbackCents);
    assertLedgerBalanced(ended.state.ledger);
  });

  test('an unhonoured duty claws back the full amount instead of capping at cash', () => {
    const availableCash = 2_000;
    const { state, dutyClawbackCents: clawbackCents } =
      enrolledEasement(availableCash);
    const payableBefore = accountBalanceCents(state.ledger, 'accounts_payable');
    const clock = { ...state.clock, day: 121, phase: 'night' as const };
    const breached = advanceLandEnterpriseNight(state, clock);
    expect(breached.finance.cashCents).toBe(0);
    expect(
      accountBalanceCents(breached.ledger, 'accounts_payable') - payableBefore,
    ).toBe(clawbackCents - availableCash);
    const notice = breached.notices.find(
      (candidate) => candidate.code === 'LAND_ENTERPRISE_BREACH',
    );
    expect(notice?.message ?? '').toContain(
      `${clawbackCents - availableCash}c payable`,
    );
    assertLedgerBalanced(breached.ledger);
  });
});
