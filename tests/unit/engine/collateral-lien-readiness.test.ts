/** Collateral and lien-release readiness: refinance rebind, re-pledge, cure visibility. */
import { describe, expect, test } from 'bun:test';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_NEW_DEBT_MARKER,
  covenantMarkerKey,
  withCovenantMarker,
} from '../../../src/farmbench/engine/covenant-markers.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { issueTermLoan } from '../../../src/farmbench/engine/finance.ts';
import {
  checkLenderCovenants,
  collateralPledgedAt,
  covenantResults,
  flagCollateralSalesWithoutConsent,
  lienReleasedAt,
  rebindCollateralSecuredLoan,
  recordCollateralPledge,
  recordLienRelease,
} from '../../../src/farmbench/engine/lender.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#collateral-lien-readiness]]
const run = await createRun({ seed: 'collateral-lien-readiness' });
const machineId = run.state.machinery.machines[0]?.machineId ?? 'M-0';

async function sessionFor(state: FarmState) {
  return createSession({ ...run, state });
}

describe('collateral and lien-release readiness', () => {
  test('unbounded covenant ratios publish null observed values and stay hasheable', () => {
    const results = covenantResults({
      workingCapitalCents: 1_000_000,
      debtCents: 0,
      navCents: 1_000_000,
      currentAssetsCents: 1_000_000,
      currentLiabilitiesCents: 0,
      capexCents: 0,
      newDebtWithoutConsent: false,
      insuranceMaintained: true,
      collateralSoldWithoutConsent: false,
    });
    const currentRatio = results.find(
      (result) => result.covenant === 'min_current_ratio',
    );
    expect(currentRatio?.observed).toBeNull();
    expect(currentRatio?.unbounded).toBe(true);
    expect(currentRatio?.breached).toBe(false);
    expect(JSON.stringify(results).includes('Infinity')).toBe(false);
  });

  test('a released pledge can be re-encumbered with fresh dates', () => {
    const pledged = recordCollateralPledge([], 'COLL-1', undefined, {
      yearIndex: 0,
      day: 12,
    });
    expect(collateralPledgedAt(pledged, 'COLL-1')).toEqual({
      yearIndex: 0,
      day: 12,
    });
    const withPayoff = [...pledged, 'lender_payoff:COLL-1'];
    const released = recordLienRelease(withPayoff, 'COLL-1', 0, 40);
    expect(lienReleasedAt(released, 'COLL-1')).toEqual({
      yearIndex: 0,
      day: 40,
    });
    const repledged = recordCollateralPledge(released, 'COLL-1', undefined, {
      yearIndex: 1,
      day: 3,
    });
    expect(repledged).toContain('collateral_pledge:COLL-1');
    expect(repledged).not.toContain('lien_release:COLL-1');
    expect(repledged).not.toContain('lender_payoff:COLL-1');
    expect(collateralPledgedAt(repledged, 'COLL-1')).toEqual({
      yearIndex: 1,
      day: 3,
    });
  });

  test('the re-pledge path is reachable through the tools and re-blocks the sale', async () => {
    const session = await sessionFor(run.state);
    expect(
      (
        await invokeTool(session, 'pledge_collateral', {
          collateralId: machineId,
        })
      ).code,
    ).toBe('OK');
    expect(
      (await invokeTool(session, 'pay_off_lien', { collateralId: machineId }))
        .code,
    ).toBe('OK');
    expect(
      (await invokeTool(session, 'release_lien', { collateralId: machineId }))
        .code,
    ).toBe('OK');
    const again = await invokeTool(session, 'pledge_collateral', {
      collateralId: machineId,
    });
    expect(again.code).toBe('OK');
    const data = again.data as Record<string, unknown>;
    expect(data['alreadyPledged']).toBe(false);
    expect(Number(data['borrowingHeadroomCents'])).toBeGreaterThan(0);
    const blocked = await invokeTool(session, 'sell_machine', { machineId });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('a refinance rebinds the collateral loan and the lien stays releasable', async () => {
    const loaned = issueTermLoan(run.state, {
      id: 'LOAN-REFI',
      balanceCents: 100_000,
      annualInterestBps: 700,
      dueYearIndex: 1,
      dueDay: 100,
    });
    const session = await sessionFor(loaned);
    expect(
      (
        await invokeTool(session, 'pledge_collateral', {
          collateralId: machineId,
          loanId: 'LOAN-REFI',
        })
      ).code,
    ).toBe('OK');
    expect(
      (await invokeTool(session, 'refinance_loan', { loanId: 'LOAN-REFI' }))
        .code,
    ).toBe('OK');
    const applications = session.run.state.programsState?.applications ?? [];
    expect(applications).toContain(
      `collateral_secured:${machineId}:LOAN-REFI-refi-1`,
    );
    expect(
      (await invokeTool(session, 'pay_off_lien', { collateralId: machineId }))
        .code,
    ).toBe('OK');
    expect(
      (await invokeTool(session, 'release_lien', { collateralId: machineId }))
        .code,
    ).toBe('OK');
    expect(
      (await invokeTool(session, 'sell_machine', { machineId })).code,
    ).toBe('OK');
  });

  test('rebindCollateralSecuredLoan rewrites only the matching binding', () => {
    const rebound = rebindCollateralSecuredLoan(
      ['collateral_secured:A:OLD', 'collateral_secured:B:OTHER', 'other'],
      'OLD',
      'NEW',
    );
    expect(rebound).toEqual([
      'collateral_secured:A:NEW',
      'collateral_secured:B:OTHER',
      'other',
    ]);
  });

  test('an ignored loan id is not echoed as an applied binding', async () => {
    const session = await sessionFor(run.state);
    const result = await invokeTool(session, 'pledge_collateral', {
      collateralId: machineId,
      loanId: 'NO-SUCH-LOAN',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['appliedLoanId']).toBeNull();
    expect(data['ignoredArgs']).toContain('loanId');
  });

  test('a non-grain lot is refused as ineligible, an unknown id stays unknown', async () => {
    const eggLot = {
      id: 'LOT-EGG-READINESS',
      productId: 'eggs',
      quantity: 10,
      unit: 'dozen',
      valueCents: 5_000,
    };
    const session = await sessionFor({
      ...run.state,
      inventory: [...run.state.inventory, eggLot],
    });
    const ineligible = await invokeTool(session, 'pledge_collateral', {
      collateralId: eggLot.id,
    });
    expect(ineligible.code).toBe('INELIGIBLE_COLLATERAL');
    const unknown = await invokeTool(session, 'pledge_collateral', {
      collateralId: 'NOT-AN-ASSET',
    });
    expect(unknown.code).toBe('UNKNOWN_COLLATERAL');
  });

  test('a pledged contaminated egg lot cannot be destroyed without a release', async () => {
    const contaminated = {
      id: 'LOT-EGG-PLEDGED',
      productId: 'eggs',
      quantity: 10,
      unit: 'dozen',
      valueCents: 5_000,
      eggContaminationPct: 0.5,
    };
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, contaminated],
      programsState: {
        applications: [`collateral_pledge:${contaminated.id}`],
        funds: {},
      },
    };
    const session = await sessionFor(state);
    const result = await invokeTool(session, 'dispose_contaminated_eggs', {
      lotId: contaminated.id,
    });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('a pledged asset that vanishes without a release breaches the sale covenant', () => {
    const state: FarmState = {
      ...run.state,
      programsState: {
        applications: ['collateral_pledge:LOT-VANISHED'],
        funds: {},
      },
    };
    const flagged = flagCollateralSalesWithoutConsent(state);
    expect(
      flagged.programsState?.applications?.includes(
        covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 0),
      ),
    ).toBe(true);
    const live: FarmState = {
      ...run.state,
      programsState: {
        applications: [`collateral_pledge:${machineId}`],
        funds: {},
      },
    };
    expect(
      flagCollateralSalesWithoutConsent(live).programsState?.applications?.some(
        (entry) => entry.startsWith(`${COVENANT_COLLATERAL_SALE_MARKER}:`),
      ),
    ).toBe(false);
  });

  test('a breach publishes the cure day, breach names and a breach notice', () => {
    const marked = withCovenantMarker(run.state, COVENANT_NEW_DEBT_MARKER);
    const clock = { ...marked.clock, day: 306, phase: 'night' as const };
    const checked = checkLenderCovenants(marked, clock, 1_000_000);
    expect(
      checked.notices.some((notice) => notice.code === 'COVENANT_BREACH'),
    ).toBe(true);
    const deadlines = namedDeadlines(checked, clock.yearIndex, clock.day);
    expect(deadlines.some((deadline) => deadline.id === 'lender:cure:0')).toBe(
      true,
    );
    const observation = buildObservation(checked);
    expect(observation.lender?.cureByDay).toBe(313);
    expect(observation.lender?.openBreachCovenants).toContain('no_new_debt');
  });

  test('get_lender_status publishes the cure day and open breach list', async () => {
    const marked = withCovenantMarker(run.state, COVENANT_NEW_DEBT_MARKER);
    const clock = { ...marked.clock, day: 306, phase: 'night' as const };
    const checked = checkLenderCovenants(marked, clock, 1_000_000);
    const session = await sessionFor(checked);
    const result = await invokeTool(session, 'get_lender_status', {});
    const data = result.data as Record<string, unknown>;
    expect(data['cureByDay']).toBe(313);
    expect(data['openBreachCovenants']).toContain('no_new_debt');
    expect(data['waiverFeeCents']).toBeGreaterThan(0);
    expect(data['defaultImminent']).toBe(false);
  });
});
