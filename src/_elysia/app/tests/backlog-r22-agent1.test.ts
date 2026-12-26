import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r22-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r22-agent1',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

interface LenderState {
  programsState?: {
    applications: string[];
    funds: Record<string, number>;
  };
  finance: Record<string, unknown>;
}

async function lenderContext(
  seed: string,
  applications: string[],
  finance: Record<string, unknown> = {},
) {
  const run = await createRun({ seed });
  const session = createSession(run);
  const state = session.run.state as unknown as LenderState;
  state.programsState = {
    applications,
    funds: {},
  };
  state.finance = { ...state.finance, ...finance };
  return buildTurnContext({
    session,
    sessionView: sessionView('run-ref'),
    turnId: 'turn-1',
    round: 0,
    phase: 'morning',
  });
}

describe('round-22 lender covenant and enforcement projection', () => {
  test('publishes every covenant test with observed and threshold', async () => {
    const context = await lenderContext('r22-covenants', [
      'collateral_pledge:LOT-1',
    ]);
    const covenants = context.desks?.lender?.covenants;
    expect(covenants?.length).toBe(7);
    const debtToNav = covenants?.find(
      (row) => row.covenant === 'max_debt_to_nav',
    );
    expect(debtToNav).toBeDefined();
    expect(typeof debtToNav?.threshold).toBe('number');
    expect(typeof debtToNav?.observed).toBe('number');
    expect(typeof debtToNav?.breached).toBe('boolean');
  });

  test('names the breach behind enforcement with its remedy', async () => {
    const context = await lenderContext('r22-breach-remedy', [
      'covenant_breach_open:0:max_debt_to_nav',
    ]);
    const lender = context.desks?.lender;
    expect(lender?.enforcementActive).toBe(true);
    expect(lender?.enforcement?.active).toBe(true);
    expect(lender?.enforcement?.reasons).toEqual([
      'Covenant breach: max_debt_to_nav',
    ]);
    expect(lender?.enforcement?.waiverFeeCents).toBe(25_000);
    expect(lender?.enforcement?.rateStepUpPts).toBe(1);
    expect(lender?.enforcement?.cureByDay).toBe(313);
    expect(lender?.enforcement?.cureTools).toContain('repay_operating_line');
    expect(lender?.enforcement?.cureTools).toContain('pledge_collateral');
  });

  test('names a defaulted term loan and the repayment verb', async () => {
    const context = await lenderContext(
      'r22-defaulted-loan',
      ['collateral_pledge:LOT-1'],
      { defaultedLoanId: 'LOAN-7' },
    );
    const lender = context.desks?.lender;
    expect(lender?.enforcement?.reasons).toContain(
      'Term loan in default: LOAN-7',
    );
    expect(lender?.enforcement?.defaultedLoanId).toBe('LOAN-7');
    expect(lender?.enforcement?.cureTools).toContain('repay_term_loan');
  });

  test('names a frozen operating line', async () => {
    const context = await lenderContext('r22-line-frozen', [
      'collateral_pledge:LOT-1',
      'line_frozen:0',
    ]);
    expect(context.desks?.lender?.enforcement?.lineFrozen).toBe(true);
    expect(context.desks?.lender?.enforcement?.reasons).toContain(
      'Operating line did not roll and is frozen',
    );
  });

  test('lists the review documents still missing from the package', async () => {
    const context = await lenderContext('r22-package-missing', [
      'collateral_pledge:LOT-1',
    ]);
    expect(context.desks?.lender?.missingPackageDocuments).toEqual([
      'balance_sheet',
      'cash_flow_projection',
      'prior_year_tax_return',
      'insurance_proof',
      'lease_copies',
      'crop_plan',
    ]);
    expect(context.desks?.lender?.enforcement?.cureTools).toContain(
      'file_lender_package',
    );
  });

  test('drops filed documents from the missing checklist', async () => {
    const context = await lenderContext('r22-package-partial', [
      'collateral_pledge:LOT-1',
      'lender_doc:0:balance_sheet',
      'lender_doc:0:crop_plan',
    ]);
    expect(context.desks?.lender?.missingPackageDocuments).toEqual([
      'cash_flow_projection',
      'prior_year_tax_return',
      'insurance_proof',
      'lease_copies',
    ]);
  });
});
