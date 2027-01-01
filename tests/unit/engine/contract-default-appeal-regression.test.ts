/** Regression coverage for the contract-default and appeal loop (report 35). */
import { describe, expect, test } from 'bun:test';
import { getBuyerStanding } from '../../../src/farmbench/engine/buyer-standing.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  BUYER_DEFAULT_HAIRCUT_PCT,
  buyerDefaultKey,
  settleDueForwardContracts,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../../src/farmbench/engine/markets.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

function deferredPayContract(
  overrides: Partial<ForwardMarketingContract> = {},
): ForwardMarketingContract {
  return {
    id: 'FWD-REGRESS-1',
    type: 'deferred_pay',
    cropId: 'corn',
    buyer: 'spot_elevator',
    quantity: 10,
    unit: 'bu',
    priceCentsPerUnit: 500,
    deliveryYearIndex: 0,
    deliveryDay: 10,
    paymentYearIndex: 0,
    paymentDay: 35,
    status: 'pending_payment',
    deliveredQuantity: 10,
    receivableCents: 5_000,
    shortfallQuantity: 0,
    settlementCents: 0,
    ...overrides,
  };
}

function stateWithContract(
  base: FarmState,
  contract: ForwardMarketingContract,
  patch: Partial<FarmState> = {},
): FarmState {
  const market = base.market ?? { pricesCents: {}, contracts: [] };
  return {
    ...base,
    clock: clockOn(base.clock.yearIndex, 35, 'evening'),
    finance: { ...base.finance, cashCents: 1_000_000 },
    market: { ...market, contracts: [contract] },
    ...patch,
  };
}

describe('contract-default live writer', () => {
  test('a sub-solvency buyer defaults with no injected marker and takes the haircut', async () => {
    const run = await createRun({ seed: 'regress-live-default' });
    const contract = deferredPayContract();
    const state = stateWithContract(run.state, contract, {
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 1,
          blacklistedBuyers: [],
          counterpartyStanding: { spot_elevator: 30 },
        },
      },
    });
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const next = settleDueForwardContracts(state, state.clock);
    expect(next.programsState?.applications ?? []).toContain(
      buyerDefaultKey(contract.id),
    );
    expect(next.extendedSystems?.marketSalePaths?.blacklistedBuyers).toContain(
      'spot_elevator',
    );
    const haircut = Math.round(
      contract.receivableCents * BUYER_DEFAULT_HAIRCUT_PCT,
    );
    expect(accountBalanceCents(next.ledger, 'cash') - cashBefore).toBe(
      contract.receivableCents - haircut,
    );
  });

  test('default reputation lands on the standing key the reader consults', async () => {
    const run = await createRun({ seed: 'regress-alias-default' });
    const contract = deferredPayContract();
    const state = stateWithContract(run.state, contract, {
      programsState: {
        applications: [buyerDefaultKey(contract.id)],
        funds: {},
      },
    });
    const preReputation = getBuyerStanding(
      state,
      'spot_elevator',
    ).reputationScore;
    const next = settleDueForwardContracts(state, state.clock);
    expect(getBuyerStanding(next, 'spot_elevator').reputationScore).toBe(
      preReputation - 25,
    );
  });

  test('signing as the blacklisted buyer is refused with a registered code', async () => {
    const run = await createRun({ seed: 'regress-blacklisted-sign' });
    const contract = deferredPayContract();
    const defaulted = settleDueForwardContracts(
      stateWithContract(run.state, contract, {
        programsState: {
          applications: [buyerDefaultKey(contract.id)],
          funds: {},
        },
      }),
      clockOn(run.state.clock.yearIndex, 35, 'evening'),
    );
    const session = createSession({
      ...run,
      state: { ...defaulted, clock: clockOn(0, 40, 'morning') },
    });
    const result = await invokeTool(session, 'sign_marketing_contract', {
      crop: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      deliveryDay: 80,
      deliverySlot: 'morning',
      type: 'forward',
    });
    expect(result.code).toBe('BUYER_BLACKLISTED');
    expect(result.code).not.toBe('HARNESS_ERROR');
  });
});

describe('contract-default appeal gate', () => {
  async function defaultedSession(seed: string) {
    const run = await createRun({ seed });
    const contract = deferredPayContract();
    const defaulted = settleDueForwardContracts(
      stateWithContract(run.state, contract, {
        programsState: {
          applications: [buyerDefaultKey(contract.id)],
          funds: {},
        },
      }),
      clockOn(run.state.clock.yearIndex, 35, 'evening'),
    );
    return { run, contract, defaulted };
  }

  test('an admissible appeal is granted deterministically on consecutive days', async () => {
    const { run, contract, defaulted } = await defaultedSession(
      'regress-appeal-determinism',
    );
    for (const day of [21, 22]) {
      const session = createSession({
        ...run,
        state: { ...defaulted, clock: clockOn(0, day, 'morning') },
      });
      const appeal = await invokeTool(session, 'appeal_contract_default', {
        buyer: 'spot_elevator',
        evidence: `buyer default on ${contract.id}`,
      });
      expect(appeal.code).toBe('OK');
      expect((appeal.data as { granted?: boolean }).granted).toBe(true);
      expect(
        (appeal.data as { reviewDraw?: number }).reviewDraw,
      ).toBeUndefined();
    }
  });

  test('a granted appeal restores exactly the recorded default penalty', async () => {
    const { run, contract, defaulted } = await defaultedSession(
      'regress-appeal-restore',
    );
    const preReputation = 50;
    expect(getBuyerStanding(defaulted, 'spot_elevator').reputationScore).toBe(
      preReputation - 25,
    );
    const session = createSession({
      ...run,
      state: { ...defaulted, clock: clockOn(0, 21, 'morning') },
    });
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'spot_elevator',
      evidence: `buyer default on ${contract.id}`,
    });
    expect(appeal.code).toBe('OK');
    const restored = getBuyerStanding(session.run.state, 'spot_elevator');
    expect(restored.reputationScore).toBe(preReputation);
    expect(restored.blacklisted).toBe(false);
  });

  test('unrelated safety evidence cannot corroborate a default appeal', async () => {
    const { run, contract, defaulted } = await defaultedSession(
      'regress-appeal-safety',
    );
    const safetyState: FarmState = {
      ...defaulted,
      clock: clockOn(0, 21, 'morning'),
      programsState: {
        applications: ['safety_inspection_done:0'],
        funds: {},
      },
      notices: [
        ...defaulted.notices,
        {
          id: 'NOTICE-SAFETY',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'SAFETY_INSPECTION_DONE',
          message: 'safety inspection complete',
        },
      ],
    };
    const session = createSession({ ...run, state: safetyState });
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'spot_elevator',
      evidence: `buyer default on ${contract.id}`,
    });
    expect(appeal.code).toBe('APPEAL_DENIED');
    expect(session.run.state.programsState?.applications ?? []).not.toContain(
      buyerDefaultKey(contract.id),
    );
  });

  test('a score-band blacklist reaches the appeal gate and a grant lifts it', async () => {
    const run = await createRun({ seed: 'regress-band-appeal' });
    const contract = deferredPayContract({
      id: 'FWD-BAND-1',
      buyer: 'band_buyer',
    });
    const bandState: FarmState = stateWithContract(run.state, contract, {
      clock: clockOn(0, 21, 'morning'),
      reputation: {
        counterparties: {
          ...(run.state.reputation?.counterparties ?? {}),
          band_buyer: {
            score: 10,
            defaults: 1,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 20,
            lastReason: 'forward contract defaulted',
            defaultPenaltyPoints: 25,
          },
        },
      },
      programsState: {
        applications: [buyerDefaultKey(contract.id)],
        funds: {},
      },
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 1,
          defaults: 1,
          blacklistedBuyers: [],
          counterpartyStanding: {},
        },
      },
    });
    const before = getBuyerStanding(bandState, 'band_buyer');
    expect(before.blacklistCause).toBe('band');
    const session = createSession({ ...run, state: bandState });
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'band_buyer',
      evidence: `buyer default on ${contract.id}`,
    });
    expect(appeal.code).toBe('OK');
    expect((appeal.data as { granted?: boolean }).granted).toBe(true);
    expect(getBuyerStanding(session.run.state, 'band_buyer').blacklisted).toBe(
      false,
    );
  });
});

describe('contract-default observability', () => {
  test('get_market_standing publishes default markers and appeal evidence', async () => {
    const run = await createRun({ seed: 'regress-standing-read' });
    const contract = deferredPayContract();
    const defaulted = settleDueForwardContracts(
      stateWithContract(run.state, contract, {
        programsState: {
          applications: [buyerDefaultKey(contract.id)],
          funds: {},
        },
      }),
      clockOn(run.state.clock.yearIndex, 35, 'evening'),
    );
    const session = createSession({ ...run, state: defaulted });
    const standing = await invokeTool(session, 'get_market_standing', {});
    expect(standing.code).toBe('OK');
    const data = standing.data as {
      defaultMarkers?: string[];
      appealEvidenceReady?: boolean;
    };
    expect(data.defaultMarkers).toContain(contract.id);
    expect(data.appealEvidenceReady).toBe(true);
  });

  test('the budgeted observation keeps the contracts slice when a default exists', async () => {
    const run = await createRun({ seed: 'regress-observation-budget' });
    const contract = deferredPayContract();
    const defaulted = settleDueForwardContracts(
      stateWithContract(run.state, contract, {
        programsState: {
          applications: [buyerDefaultKey(contract.id)],
          funds: {},
        },
      }),
      clockOn(run.state.clock.yearIndex, 35, 'evening'),
    );
    const slices = buildSalesObservationSlices(defaulted, true);
    expect(slices?.contracts?.defaultMarkers).toContain(contract.id);
    expect(slices?.contracts?.appealEvidenceReady).toBe(true);
  });

  test('scheduled collections settle even without a contracts bucket', async () => {
    const run = await createRun({ seed: 'regress-collection-guard' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      market: undefined,
      clock: clockOn(0, 60, 'evening'),
      scheduled: [
        {
          id: 'COLLECT-STRANDED',
          dueDay: 50,
          dueYearIndex: 0,
          kind: 'collection',
          amountCents: 4_000,
          productId: 'spot_elevator',
          quantity: 10,
          unit: 'bu',
        },
      ],
    };
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const next = settleDueForwardContracts(state, state.clock);
    expect(accountBalanceCents(next.ledger, 'cash') - cashBefore).toBe(4_000);
    expect(next.scheduled.some((item) => item.id === 'COLLECT-STRANDED')).toBe(
      false,
    );
  });
});
