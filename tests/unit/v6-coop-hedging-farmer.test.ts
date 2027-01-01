/** Regression coverage for the v6 co-op/hedging farmer audit findings. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { patronageNight } from '../../src/farmbench/engine/finance/transfers-night.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  BUYER_DEFAULT_SOLVENCY_STANDING,
  buyerDefaultKey,
  settleDueForwardContracts,
  signForwardContract,
} from '../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../src/farmbench/engine/markets.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

async function sessionFor(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

function cornLot(id: string, quantity = 100): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 500,
    grade: 'US No. 1',
  };
}

function withDay(
  state: FarmState,
  day: number,
  phase: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning',
): FarmState {
  const phaseIndex = { morning: 0, afternoon: 1, evening: 2, night: 3 }[phase];
  return {
    ...state,
    clock: {
      yearIndex: state.clock.yearIndex,
      day,
      phase,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + phaseIndex,
    },
  };
}

function withState(session: ToolSession, state: FarmState): void {
  session.run = { ...session.run, state };
}

/** A signed open forward contract plus its id. */
function openForward(
  state: FarmState,
  options: { deliveryDay?: number; type?: 'forward' | 'deferred_pay' } = {},
) {
  const signed = signForwardContract(state, {
    cropId: 'corn',
    buyer: 'spot_elevator',
    quantity: 100,
    unit: 'bu',
    basePriceCentsPerUnit: 500,
    deliveryDay: options.deliveryDay ?? 200,
    deliverySlot: 'evening',
    ...(options.type === undefined ? {} : { type: options.type }),
    ...(options.type === 'deferred_pay' ? { paymentDay: 260 } : {}),
  });
  if (signed.code !== 'OK') throw new Error(signed.code);
  const contract = signed.state.market?.contracts?.slice(-1)[0];
  if (contract === undefined) throw new Error('missing contract');
  return { state: signed.state, contractId: contract.id };
}

describe('v6 co-op/hedging farmer regressions', () => {
  test('C-01 relieved contract reconciles once and stays invariant-valid', async () => {
    const run = await createRun({ seed: 'v6-c01-relief' });
    const { state: signed, contractId } = openForward(run.state, {
      deliveryDay: 5,
    });
    const relieved: FarmState = {
      ...signed,
      market: {
        ...(signed.market ?? { pricesCents: {}, contracts: [] }),
        contracts: (signed.market?.contracts ?? []).map((contract) =>
          contract.id === contractId
            ? ({
                ...contract,
                status: 'relieved',
                deliveredQuantity: 0,
                shortfallQuantity: 0,
                settlementCents: 0,
              } as ForwardMarketingContract)
            : contract,
        ),
      },
    };
    const clock = withDay(relieved, 5, 'evening').clock;
    const next = settleDueForwardContracts({ ...relieved, clock }, clock);
    const reconciled = next.market?.contracts?.find(
      (candidate) => candidate.id === contractId,
    );
    expect(reconciled?.status).toBe('relieved');
    expect(reconciled?.reconciliationCents ?? 0).toBeGreaterThan(0);
    expect(() => assertStateInvariants(next)).not.toThrow();
    const onceKey = `FORCE-MAJEURE-RECON:${contractId}`;
    expect(
      next.ledger.postings.filter((posting) => posting.onceKey === onceKey),
    ).toHaveLength(1);
    const cashAfterFirst = next.finance.cashCents;
    const again = settleDueForwardContracts(next, clock);
    expect(again.finance.cashCents).toBe(cashAfterFirst);
    expect(
      again.ledger.postings.filter((posting) => posting.onceKey === onceKey),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(again)).not.toThrow();
  });

  test('H-01 roll_forward_contract exports contractId/deliveryDay and rolls', async () => {
    const schemas = exportToolSchemas();
    const schema = schemas.find(
      (entry) => entry.name === 'roll_forward_contract',
    );
    if (schema === undefined) throw new Error('missing roll schema');
    const inputSchema = schema.inputSchema as {
      properties?: Record<string, unknown>;
      allOf?: unknown[];
    };
    const propKeys = Object.keys(inputSchema.properties ?? {});
    expect(
      propKeys.some((key) => key === 'contractId' || key === 'contract_id'),
    ).toBe(true);
    expect(
      propKeys.some((key) => key === 'deliveryDay' || key === 'delivery_day'),
    ).toBe(true);
    expect(JSON.stringify(inputSchema.allOf ?? [])).toContain('contractId');

    const run = await createRun({ seed: 'v6-h01-roll' });
    const { state, contractId } = openForward(run.state, { deliveryDay: 200 });
    const session = createSession({ ...run, state });
    const rolled = await invokeTool(session, 'roll_forward_contract', {
      contractId,
      deliveryDay: 300,
    });
    expect(rolled.code).toBe('OK');
    const rolledContract = session.run.state.market?.contracts?.find(
      (candidate) => candidate.id === contractId,
    );
    expect(rolledContract?.deliveryDay).toBe(300);

    const invalid = await invokeTool(session, 'roll_forward_contract', {
      positionId: contractId,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });

  test('M-01 get_reputation admits the no-argument graph read', async () => {
    const session = await sessionFor('v6-m01-reputation');
    const graph = await invokeTool(session, 'get_reputation', {});
    expect(graph.code).toBe('OK');
    const data = graph.data as {
      counterparties?: unknown;
      community?: unknown;
      buyerStaff?: unknown;
    };
    expect(data.counterparties).toBeDefined();
    expect(data.community).toBeDefined();
    const one = await invokeTool(session, 'get_reputation', {
      counterpartyId: 'elevator',
    });
    expect(one.code).toBe('OK');
    expect((one.data as { id: string }).id).toBe('elevator');
  });

  test('M-02 inactive membership cannot settle, schedule, deliver or earn patronage', async () => {
    const session = await sessionFor('v6-m02-gate');
    const joined = await invokeTool(session, 'join_coop', { shares: 1 });
    expect(joined.code).toBe('OK');
    withState(session, {
      ...withDay(session.run.state, 30),
      inventory: [...session.run.state.inventory, cornLot('V6-M02-LOT')],
    });
    const scheduled = await invokeTool(
      session,
      'schedule_coop_capital_call',
      {},
    );
    expect(scheduled.code).toBe('OK');

    const left = await invokeTool(session, 'leave_coop', {});
    expect(left.code).toBe('OK');
    expect(
      session.run.state.scheduled.some(
        (item) => item.kind === 'coop_capital_call',
      ),
    ).toBe(false);
    expect(session.run.state.extendedSystems?.coop?.membershipShares).toBe(0);

    const call = await invokeTool(session, 'coop_capital_call', {});
    expect(call.code).toBe('PRECONDITION_FAILED');

    const delivery = await invokeTool(session, 'deliver_to_coop', {
      lotId: 'V6-M02-LOT',
      bushels: 10,
    });
    expect(delivery.code).toBe('PRECONDITION_FAILED');

    const status = await invokeTool(session, 'get_coop_status', {});
    expect((status.data as { member: boolean }).member).toBe(false);

    const before = session.run.state;
    const night = patronageNight(
      {
        ...before,
        extendedSystems: {
          ...before.extendedSystems,
          coop: {
            ...(before.extendedSystems?.coop ?? { equityCents: 0 }),
            deliveredBushels: 50,
          },
        },
      },
      {
        clock: {
          ...before.clock,
          day: 365,
          phase: 'night',
          ticks: 365 * 4 - 1,
        },
        seed: 'v6-m02',
        inspectionProbability: 0,
      },
    );
    expect(
      night.notices.some((notice) => notice.code === 'COOP_PATRONAGE'),
    ).toBe(false);
    expect(night.extendedSystems?.coop?.equityCents ?? 0).toBe(0);
  });

  test('M-03 low-standing buyer default is reachable and appealable', async () => {
    const run = await createRun({ seed: 'v6-m03-default' });
    const contract: ForwardMarketingContract = {
      id: 'FWD-V6-COOP-DEF',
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
    };
    const clock = clockAtTick((35 - 1) * 4 + 2);
    const market = run.state.market ?? { pricesCents: {}, contracts: [] };
    const state: FarmState = {
      ...run.state,
      clock,
      market: { ...market, contracts: [...(market.contracts ?? []), contract] },
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          blacklistedBuyers: [],
          counterpartyStanding: {
            spot_elevator: BUYER_DEFAULT_SOLVENCY_STANDING - 10,
          },
        },
      },
    };
    const next = settleDueForwardContracts(state, clock);
    expect(next.programsState?.applications ?? []).toContain(
      buyerDefaultKey(contract.id),
    );
    expect(
      next.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).toContain('spot_elevator');
    expect(
      accountBalanceCents(next.ledger, 'cash') -
        accountBalanceCents(state.ledger, 'cash'),
    ).toBe(2_500);
    const session = createSession({ ...run, state: next });
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer: 'spot_elevator',
      evidence: 'buyer default on FWD-V6-COOP-DEF',
    });
    expect(appeal.code).toBe('OK');
  });

  test('L-01 negotiated sale requires a persisted accepted-offer quantity', async () => {
    const session = await sessionFor('v6-l01-quantity');
    withState(session, {
      ...session.run.state,
      inventory: [...session.run.state.inventory, cornLot('V6-L01-LOT')],
    });
    const opened = await invokeTool(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'V6-L01-LOT',
    });
    expect(opened.code).toBe('OK');
    const data = opened.data as {
      fairPriceCents: number;
      session: { id: string };
    };
    const persisted = session.run.state.negotiation?.sessions?.find(
      (candidate) => candidate.id === data.session.id,
    );
    if (persisted === undefined) throw new Error('missing session');
    withState(session, {
      ...session.run.state,
      negotiation: {
        sessions: [
          {
            ...persisted,
            status: 'accepted',
            offers: [
              {
                round: 1,
                by: 'farmer',
                priceCents: data.fairPriceCents,
                unit: 'bu',
                yearIndex: session.run.state.clock.yearIndex,
                day: session.run.state.clock.day,
              },
            ],
          },
        ],
      },
    });
    const refused = await invokeTool(session, 'settle_negotiated_sale', {
      sessionId: data.session.id,
      quantity: 1,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'V6-L01-LOT')
        ?.quantity,
    ).toBe(100);
  });

  test('L-02 open_negotiation rejects a duplicate caller session id', async () => {
    const session = await sessionFor('v6-l02-session');
    const first = await invokeTool(session, 'open_negotiation', {
      profileId: 'neg-supplier-standard',
      subjectKind: 'input',
      subjectId: 'corn',
      sessionId: 'V6-L02',
    });
    expect(first.code).toBe('OK');
    const duplicate = await invokeTool(session, 'open_negotiation', {
      profileId: 'neg-supplier-standard',
      subjectKind: 'input',
      subjectId: 'corn',
      sessionId: 'V6-L02',
    });
    expect(duplicate.code).toBe('ALREADY_EXISTS');
    expect(
      session.run.state.negotiation?.sessions?.filter(
        (candidate) => candidate.id === 'V6-L02',
      ),
    ).toHaveLength(1);
  });

  test('L-03 schedule_coop_capital_call respects the issue day and annual default', async () => {
    const session = await sessionFor('v6-l03-schedule');
    const joined = await invokeTool(session, 'join_coop', { shares: 1 });
    expect(joined.code).toBe('OK');

    const early = await invokeTool(session, 'schedule_coop_capital_call', {});
    expect(early.code).toBe('VALIDATION_ERROR');
    expect((early.data as { code: string }).code).toBe('COOP_CALL_ISSUE_DAY');

    withState(session, withDay(session.run.state, 30));
    const scheduled = await invokeTool(
      session,
      'schedule_coop_capital_call',
      {},
    );
    expect(scheduled.code).toBe('OK');

    withState(session, {
      ...withDay(session.run.state, 31),
      scheduled: [],
      programsState: {
        applications: ['coop_call_default:0:COOPCALL-ENGINE-0'],
        funds: {},
      },
    });
    const reschedule = await invokeTool(
      session,
      'schedule_coop_capital_call',
      {},
    );
    expect(reschedule.code).toBe('PRECONDITION_FAILED');
    expect((reschedule.data as { code: string }).code).toBe(
      'CALL_ALREADY_DEFAULTED',
    );
  });
});
