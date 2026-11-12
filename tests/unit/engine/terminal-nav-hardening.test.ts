/** Terminal-period net-asset-value hardening: closing marks, obligations and end-of-run valuation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accruedLiabilitiesCents,
  DEFERRED_SALE_SETTLEMENT_RISK_PCT,
  deferredSaleClawbackCents,
  forcedLiquidationBreakdown,
  forcedLiquidationNav,
  isBankrupt,
  LIQUIDATION_WINDOW_DAYS,
  liquidationWindowOpen,
  scoreFarmRun,
  terminalNavAssessment,
  terminalSettlementPayout,
} from '../../../src/farmbench/engine/scoring.ts';

describe('terminal-period NAV hardening', () => {
  test('deferred-sale settlement clawback prices contingent exposure', () => {
    expect(deferredSaleClawbackCents(100_000, 0.2)).toBe(20_000);
    expect(deferredSaleClawbackCents(50_000, 0)).toBe(0);
    expect(() => deferredSaleClawbackCents(-1, 0.2)).toThrow(RangeError);
  });

  test('terminal assessment reports liquidation, accrued liabilities and window', async () => {
    const run = await createRun({ seed: 'terminal-nav-assessment' });
    const assessment = terminalNavAssessment(run.state, 30, 365, 120_000);
    expect(assessment.liquidation.total).toBe(forcedLiquidationNav(run.state));
    expect(assessment.accruedLiabilitiesCents).toBeGreaterThanOrEqual(0);
    expect(assessment.deferredSaleClawbackCents).toBe(
      Math.round(120_000 * DEFERRED_SALE_SETTLEMENT_RISK_PCT),
    );
    expect(assessment.liquidationWindowOpen).toBe(false);
  });

  test('the liquidation window flags late-terminations within the last days', () => {
    expect(liquidationWindowOpen(300, 365)).toBe(false);
    expect(liquidationWindowOpen(351, 365)).toBe(true);
    expect(liquidationWindowOpen(352, 365, 3)).toBe(false);
    expect(liquidationWindowOpen(365, 365)).toBe(true);
    expect(LIQUIDATION_WINDOW_DAYS).toBe(14);
  });

  test('accrued liabilities and solvency are reported', async () => {
    const run = await createRun({ seed: 'terminal-nav-liabilities' });
    const accrued = accruedLiabilitiesCents(run.state);
    expect(accrued).toBeGreaterThanOrEqual(0);
    expect(isBankrupt(run.state)).toBe(false);
    expect(scoreFarmRun(run.state, run.state).outcome).toBe('completed');
  });

  test('terminal settlement pays liquidation less clawback and liabilities', async () => {
    const run = await createRun({ seed: 'terminal-settlement' });
    const inWindow = terminalSettlementPayout(run.state, 360, 365, 100_000);
    const expected =
      forcedLiquidationBreakdown(run.state).total -
      deferredSaleClawbackCents(100_000, DEFERRED_SALE_SETTLEMENT_RISK_PCT) -
      accruedLiabilitiesCents(run.state);
    expect(inWindow.settled).toBe(true);
    expect(inWindow.reason).toBe('SETTLED');
    expect(inWindow.payoutCents).toBe(Math.max(0, expected));
    expect(inWindow.liquidationWindowOpen).toBe(true);
    // In-place settlement at the terminal day always settles.
    const inplace = terminalSettlementPayout(run.state, undefined, 365);
    expect(inplace.settled).toBe(true);
  });

  test('late liquidation outside the window settles nothing', async () => {
    const run = await createRun({ seed: 'terminal-settlement-late' });
    expect(LIQUIDATION_WINDOW_DAYS).toBe(14);
    const late = terminalSettlementPayout(run.state, 300, 365, 0);
    expect(late.liquidationWindowOpen).toBe(false);
    expect(late.settled).toBe(false);
    expect(late.reason).toBe('LIQUIDATION_WINDOW_CLOSED');
    expect(late.payoutCents).toBe(0);
  });
});
