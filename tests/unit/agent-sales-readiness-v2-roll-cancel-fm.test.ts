/** Sales-readiness v2: roll, cancel and evidence-gated force-majeure regressions. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { settleDueForwardContracts } from '../../src/farmbench/engine/marketing-contracts.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../src/farmbench/runner/dispatcher.ts';

function withNonTrafficableFields(state: FarmState, count: number): FarmState {
  const base = state.fields[0];
  if (base === undefined) throw new Error('run has no field');
  const extra = Array.from({ length: count - 1 }, (_, index) => {
    const id = `${base.id}-FM-${index + 1}`;
    return {
      ...base,
      id,
      trafficable: false,
      gridRef: { ...base.gridRef, fieldId: id },
    };
  });
  return {
    ...state,
    fields: [
      ...state.fields.map((field, index) =>
        index === 0 ? { ...field, trafficable: false } : field,
      ),
      ...extra,
    ],
  };
}

describe('sales-readiness v2 roll/cancel/force-majeure', () => {
  test('roll_forward_contract accepts the natural call, charges the published midpoint and ignores the override', async () => {
    const run = await createRun({ seed: 'rcfm-roll-natural' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 200,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    const cashBefore = session.run.state.finance.cashCents;

    const rolled = await invokeTool(session, 'roll_forward_contract', {
      contractId,
      deliveryDay: 240,
      feeCentsPerUnit: 3,
    });
    expect(rolled.code).toBe('OK');
    const data = rolled.data as {
      feeCents: number;
      publishedFeeCentsPerUnit: number;
      ignoredFeeOverride: boolean;
      deliveryDay: number;
      rolledToNextYear: boolean;
    };
    expect(data.publishedFeeCentsPerUnit).toBe(4);
    expect(data.feeCents).toBe(400);
    expect(data.ignoredFeeOverride).toBe(true);
    expect(data.deliveryDay).toBe(240);
    expect(data.rolledToNextYear).toBe(false);
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 400);
  });

  test('roll_forward_contract flags a past delivery day that rolls into next year', async () => {
    const run = await createRun({ seed: 'rcfm-roll-past' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 10,
      deliveryDay: 200,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: clockAtTick(196),
      },
    };
    const rolled = await invokeTool(session, 'roll_forward_contract', {
      contractId,
      deliveryDay: 20,
    });
    expect(rolled.code).toBe('OK');
    expect(
      (rolled.data as { rolledToNextYear: boolean }).rolledToNextYear,
    ).toBe(true);
  });

  test('cancel_forward_contract charges the published fee even for an in-band override', async () => {
    const run = await createRun({ seed: 'rcfm-cancel' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 200,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    const cashBefore = session.run.state.finance.cashCents;
    const cancelled = await invokeTool(session, 'cancel_forward_contract', {
      contractId,
      cancelFeeCents: 1000,
    });
    expect(cancelled.code).toBe('OK');
    const data = cancelled.data as {
      feeCents: number;
      publishedFeeCents: number;
      netCents: number;
      ignoredFeeOverride: boolean;
    };
    expect(data.publishedFeeCents).toBe(1250);
    expect(data.feeCents).toBe(1250);
    expect(data.ignoredFeeOverride).toBe(true);
    // Cancelling can never pay cash: the buyback floor keeps the spread <= 0.
    expect(data.netCents + data.feeCents).toBeLessThanOrEqual(0);
    expect(session.run.state.finance.cashCents).toBeLessThanOrEqual(
      cashBefore - 1250,
    );
  });

  test('force majeure filing needs a multi-day window and only covers contracts inside it', async () => {
    const run = await createRun({ seed: 'rcfm-fm-scope' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 2,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    const state = sessionState(session);
    session.run = {
      ...session.run,
      state: withNonTrafficableFields(state, 2),
    };

    // One non-trafficable field (4 ticks) cannot cover the 2-day (8-tick) window.
    const singleField = sessionState(session);
    session.run = {
      ...session.run,
      state: {
        ...singleField,
        fields: singleField.fields.map((field, index) =>
          index === 1 ? { ...field, trafficable: true } : field,
        ),
      },
    };
    const tooThin = await invokeTool(session, 'file_force_majeure', {
      evidence: 'storm report',
      contractId,
    });
    expect(tooThin.code).toBe('VALIDATION_ERROR');

    session.run = {
      ...session.run,
      state: withNonTrafficableFields(state, 2),
    };
    const filed = await invokeTool(session, 'file_force_majeure', {
      evidence: 'storm report',
      contractId,
    });
    expect(filed.code).toBe('OK');
    expect(session.run.state.forceMajeure).toMatchObject({
      filed: true,
      zeroTicks: 8,
      windowTicks: 8,
      filedDay: 1,
      expiresDay: 2,
      contractId,
    });

    const read = await invokeTool(session, 'get_force_majeure', {});
    expect(read.code).toBe('OK');
    expect((read.data as { filingTool: string }).filingTool).toBe(
      'file_force_majeure',
    );

    const terms = await invokeTool(session, 'get_contract_terms', {});
    expect(terms.code).toBe('OK');
    const termsData = terms.data as {
      claim: {
        filingTool: string;
        inspectorSignoff: boolean;
        weatherRecord: boolean;
      };
      contracts: { enablingTools: string[] }[];
      enablingTools: string[];
    };
    expect(termsData.claim.filingTool).toBe('file_force_majeure');
    expect(termsData.claim.inspectorSignoff).toBe(false);
    expect(termsData.claim.weatherRecord).toBe(true);
    expect(termsData.contracts[0]?.enablingTools).toContain(
      'file_force_majeure',
    );
    expect(termsData.enablingTools).toContain('claim_force_majeure');

    const claimed = await invokeTool(session, 'claim_force_majeure', {
      contractId,
    });
    expect(claimed.code).toBe('OK');
    expect(claimed.data).toMatchObject({
      status: 'ACT_OF_GOD',
      reconciliationCents: 1250,
    });
  });

  test('force majeure denial when the contract delivery is outside the window or expired', async () => {
    const run = await createRun({ seed: 'rcfm-fm-outside' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 10,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    session.run = {
      ...session.run,
      state: withNonTrafficableFields(sessionState(session), 2),
    };
    const filed = await invokeTool(session, 'file_force_majeure', {
      evidence: 'storm report',
      contractId,
    });
    expect(filed.code).toBe('OK');
    const denied = await invokeTool(session, 'claim_force_majeure', {
      contractId,
    });
    expect(denied.code).toBe('CLAIM_DENIED');
    expect((denied.data as { scopeEligible: boolean }).scopeEligible).toBe(
      false,
    );
    expect(sessionState(session).market?.contracts?.[0]?.status).toBe('open');

    // A filing expires once its delivery window closes.
    const inWindow = createSession(
      await createRun({ seed: 'rcfm-fm-expired' }),
    );
    const signedWindow = await invokeTool(inWindow, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 2,
    });
    const windowContractId = (signedWindow.data as { id: string }).id;
    inWindow.run = {
      ...inWindow.run,
      state: withNonTrafficableFields(sessionState(inWindow), 2),
    };
    expect(
      (
        await invokeTool(inWindow, 'file_force_majeure', {
          evidence: 'storm report',
          contractId: windowContractId,
        })
      ).code,
    ).toBe('OK');
    const expiredState = sessionState(inWindow);
    inWindow.run = {
      ...inWindow.run,
      state: {
        ...expiredState,
        clock: clockAtTick(16),
      },
    };
    const expiredClaim = await invokeTool(inWindow, 'claim_force_majeure', {
      contractId: windowContractId,
    });
    expect(expiredClaim.code).toBe('CLAIM_DENIED');
    expect(
      (expiredClaim.data as { scopeReason?: string }).scopeReason,
    ).toContain('expired');
  });

  test('relief reconciliation posts to accounts payable when cash cannot cover it', async () => {
    const run = await createRun({ seed: 'rcfm-fm-accrue' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 2,
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as { id: string }).id;
    session.run = {
      ...session.run,
      state: withNonTrafficableFields(sessionState(session), 2),
    };
    expect(
      (
        await invokeTool(session, 'file_force_majeure', {
          evidence: 'storm report',
          contractId,
        })
      ).code,
    ).toBe('OK');
    expect(
      (
        await invokeTool(session, 'claim_force_majeure', {
          contractId,
        })
      ).code,
    ).toBe('OK');

    const relieved = sessionState(session);
    const cashBalance = accountBalanceCents(relieved.ledger, 'cash');
    const drain = postLedgerEntry(
      relieved.ledger,
      relieved.clock,
      'test drain cash',
      [
        {
          accountId: 'marketing',
          direction: 'debit',
          amountCents: cashBalance,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: cashBalance,
        },
      ],
    );
    const drained: FarmState = {
      ...relieved,
      ledger: drain,
      finance: { ...relieved.finance, cashCents: 0 },
    };
    const settled = settleDueForwardContracts(drained, {
      ...drained.clock,
      day: 2,
    });
    expect(accountBalanceCents(settled.ledger, 'cash')).toBeGreaterThanOrEqual(
      0,
    );
    expect(settled.finance.cashCents).toBe(
      accountBalanceCents(settled.ledger, 'cash'),
    );
    const payable = settled.ledger.accounts.find(
      (account) => account.accountId === 'accounts_payable',
    );
    expect(payable?.creditsCents ?? 0).toBeGreaterThanOrEqual(1250);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('observation exposes signed contract rows after signing', async () => {
    const run = await createRun({ seed: 'rcfm-obs-contracts' });
    const session = createSession(run);
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 100,
      deliveryDay: 200,
    });
    expect(signed.code).toBe('OK');
    const observation = buildObservation(session.run.state);
    const rows = observation.sales?.contracts?.contracts ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toMatchObject({
      buyer: 'spot_elevator',
      cropId: 'corn',
      quantity: 100,
      deliveryDay: 200,
      status: 'open',
    });
    expect(rows[0]?.enablingTool).toBe('get_contract_terms');
  });
});
