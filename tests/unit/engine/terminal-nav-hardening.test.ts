/** Terminal-period net-asset-value hardening: closing marks, obligations and end-of-run valuation. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accruedLiabilitiesCents,
  canonicalNavBreakdown,
  computeDetailedNav,
  computeNav,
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
  withNpcCapacityAdjustmentForState,
} from '../../../src/farmbench/engine/scoring.ts';

// @lat: [[unit-engine#Engine unit tests#terminal-period NAV hardening]]
describe('terminal-period NAV hardening', () => {
  test('deferred-sale settlement clawback prices contingent exposure', () => {
    expect(deferredSaleClawbackCents(100_000, 0.2)).toBe(20_000);
    expect(deferredSaleClawbackCents(50_000, 0)).toBe(0);
    expect(() => deferredSaleClawbackCents(-1, 0.2)).toThrow(RangeError);
  });

  test('terminal assessment reports liquidation, accrued liabilities and window', async () => {
    const run = await createRun({ seed: 'terminal-nav-assessment' });
    const assessment = terminalNavAssessment(run.state, 30, 365, 120_000);
    expect(assessment.liquidation.total).toBe(
      canonicalNavBreakdown(run.state, 'forced').total,
    );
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
      canonicalNavBreakdown(run.state, 'forced').total -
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

  test('settlement accrues only flow liabilities: obligations are not double-counted', async () => {
    const run = await createRun({ seed: 'settlement-no-double-count' });
    const base = run.state;
    const withObligation = {
      ...base,
      obligations: [
        ...base.obligations,
        {
          id: 'test-ob-1',
          kind: 'lease_rent' as const,
          dueDay: 10,
          amountCents: 500_000,
        },
      ],
    };
    // Stock obligations live in liquidation.total; the accrual must ignore them.
    expect(accruedLiabilitiesCents(withObligation)).toBe(
      accruedLiabilitiesCents(base),
    );
    expect(withObligation.obligations).toHaveLength(
      base.obligations.length + 1,
    );
    const assessment = terminalNavAssessment(withObligation, 360, 365, 100_000);
    // The added obligation lands in the liquidation total exactly once.
    expect(
      assessment.liquidation.obligations -
        forcedLiquidationBreakdown(base).obligations,
    ).toBe(500_000);
    const payout = terminalSettlementPayout(withObligation, 360, 365, 100_000);
    expect(payout.payoutCents).toBe(
      Math.max(
        0,
        assessment.liquidation.total -
          assessment.deferredSaleClawbackCents -
          assessment.accruedLiabilitiesCents,
      ),
    );
  });

  test('forced NAV rounds once per bucket: lot splits do not shift the mark', async () => {
    const run = await createRun({ seed: 'lot-split-invariance' });
    const whole = {
      ...run.state,
      inventory: [
        {
          id: 'lot-whole',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 100,
        },
      ],
    };
    const split = {
      ...run.state,
      inventory: [
        {
          id: 'lot-a',
          productId: 'corn',
          quantity: 50,
          unit: 'bu',
          valueCents: 50,
        },
        {
          id: 'lot-b',
          productId: 'corn',
          quantity: 50,
          unit: 'bu',
          valueCents: 50,
        },
      ],
    };
    // Per-line rounding would give 43 + 43 = 86 vs 85 for the whole lot.
    expect(forcedLiquidationBreakdown(split).inventory).toBe(
      forcedLiquidationBreakdown(whole).inventory,
    );
    expect(forcedLiquidationBreakdown(split).inventory).toBe(
      Math.round(100 * 0.85),
    );
    expect(forcedLiquidationBreakdown(split).total).toBe(
      forcedLiquidationBreakdown(whole).total,
    );
  });

  test('same-state scoring applies each base own occupancy adjustment once', async () => {
    const run = await createRun({ seed: 'dual-basis-shared' });
    const score = scoreFarmRun(run.state, run.state);
    const bankrupt = scoreFarmRun(run.state, run.state, 'bankrupt');
    // Each terminal base is the opening fold plus that basis' own occupancy
    // adjustment, and both bases are outcome-invariant for the same state.
    expect(score.terminalBases?.holding.total).toBe(
      (score.openingBases?.holding.total ?? 0) +
        (score.terminalBases?.holding.npcCapacityAdjustmentCents ?? 0),
    );
    expect(score.terminalBases?.forced.total).toBe(
      (score.openingBases?.forced.total ?? 0) +
        (score.terminalBases?.forced.npcCapacityAdjustmentCents ?? 0),
    );
    expect(score.terminalBases?.holding.total).toBe(
      bankrupt.terminalBases?.holding.total,
    );
    expect(score.terminalBases?.forced.total).toBe(
      bankrupt.terminalBases?.forced.total,
    );
  });

  test('scores always carry both bases; terminal follows the resolved outcome', async () => {
    const run = await createRun({ seed: 'dual-basis' });
    const completed = scoreFarmRun(run.state, run.state);
    expect(completed.outcome).toBe('completed');
    if (
      completed.openingBases === undefined ||
      completed.terminalBases === undefined
    ) {
      throw new Error('completed score is missing a NAV basis');
    }
    const rawHolding = computeDetailedNav(run.state, run.state);
    const rawForced = forcedLiquidationBreakdown(
      run.state,
      undefined,
      run.state,
    );
    const adjustedHolding = withNpcCapacityAdjustmentForState(
      rawHolding,
      run.state,
    );
    const adjustedForced = withNpcCapacityAdjustmentForState(
      rawForced,
      run.state,
    );
    expect(completed.openingBases.holding.total).toBe(rawHolding.total);
    expect(completed.openingBases.forced.total).toBe(rawForced.total);
    expect(completed.terminalBases.holding.total).toBe(adjustedHolding.total);
    expect(completed.terminalBases.forced.total).toBe(adjustedForced.total);
    expect(completed.terminal.total).toBe(
      completed.terminalBases.holding.total,
    );
    const interrupted = scoreFarmRun(run.state, run.state, 'interrupted');
    if (interrupted.terminalBases === undefined) {
      throw new Error('interrupted score is missing a NAV basis');
    }
    expect(interrupted.terminal.total).toBe(
      interrupted.terminalBases.forced.total,
    );
    expect(interrupted.terminalBases.holding.total).toBe(adjustedHolding.total);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DEFERRED_SALE_SETTLEMENT_RISK_PCT).not.toBeAny();
expectTypeOf(LIQUIDATION_WINDOW_DAYS).not.toBeAny();
expectTypeOf(accruedLiabilitiesCents).not.toBeAny();
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(deferredSaleClawbackCents).not.toBeAny();
expectTypeOf(forcedLiquidationBreakdown).not.toBeAny();
expectTypeOf(forcedLiquidationNav).not.toBeAny();
expectTypeOf(isBankrupt).not.toBeAny();
expectTypeOf(liquidationWindowOpen).not.toBeAny();
expectTypeOf(scoreFarmRun).not.toBeAny();
expectTypeOf(terminalNavAssessment).not.toBeAny();
expectTypeOf(terminalSettlementPayout).not.toBeAny();
