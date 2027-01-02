/** Owned-slice regressions: option margin disclosure and P&L, negotiation reopen, ignored-arg echoes, appeal restoration, HTA roll lock, blocked forward notices. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  restoreDefaultReputation,
  settleDueForwardContracts,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import {
  createNegotiationSession,
  reopenNegotiationSession,
  seededReservationPriceCents,
} from '../../../src/farmbench/engine/negotiation.ts';
import {
  openOptionPosition,
  optionMaintenanceMarginPct,
  optionMaintenanceRequiredCents,
  settleOptionPosition,
} from '../../../src/farmbench/engine/options.ts';
import { recordDefaultReputation } from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: unknown,
): ToolResult {
  const definition = findTool(name);
  if (definition === undefined) throw new Error(`${name} is not registered`);
  return definition.invoke(state, args, context as never) as ToolResult;
}

type ForwardContract = NonNullable<
  NonNullable<FarmState['market']>['contracts']
>[number];

function forwardContract(
  overrides: Partial<ForwardContract> & { id: string },
): ForwardContract {
  return {
    type: 'forward',
    cropId: 'corn',
    buyer: 'elevator',
    quantity: 100,
    unit: 'bu',
    priceCentsPerUnit: 400,
    deliveryYearIndex: 0,
    deliveryDay: 200,
    deliverySlot: 'evening',
    status: 'open',
    deliveredQuantity: 0,
    grossDeliveredQuantity: 0,
    scaleShrinkQuantity: 0,
    dryingFeeCents: 0,
    shortfallQuantity: 0,
    settlementCents: null,
    ...overrides,
  };
}

function optionContract(run: Awaited<ReturnType<typeof createRun>>) {
  const contract = run.catalog.options?.contracts.find(
    (candidate) => candidate.id === 'opt-corn-call-dec',
  );
  if (contract === undefined) throw new TypeError('missing corn call contract');
  return contract;
}

// @lat: [[unit-engine#Engine unit tests#options and structured marketing]]
describe('option margin disclosure', () => {
  test('get_options publishes maintenance margin, call amount and enabling tool', async () => {
    const run = await createRun({ seed: 'slice09-options-margin' });
    const contract = optionContract(run);
    const short = openOptionPosition({
      id: 'OPT-SLICE-SHORT',
      contract,
      side: 'short',
      quantity: 1_000,
      strikeCentsPerUnit: 500,
      openedYearIndex: run.state.clock.yearIndex,
      openedDay: run.state.clock.day,
    });
    const long = openOptionPosition({
      id: 'OPT-SLICE-LONG',
      contract,
      side: 'long',
      quantity: 1_000,
      strikeCentsPerUnit: 500,
      openedYearIndex: run.state.clock.yearIndex,
      openedDay: run.state.clock.day,
    });
    const state: FarmState = {
      ...run.state,
      // Zero posted margin so the maintenance floor is a positive call.
      options: { positions: [{ ...short, marginCents: 0 }, long] },
    };
    const result = invoke('get_options', state, {}, { catalog: run.catalog });
    expect(result.code).toBe('OK');
    const rows = (
      result.data as { positions: readonly Record<string, unknown>[] }
    ).positions;
    const shortRow = rows.find((row) => row['id'] === 'OPT-SLICE-SHORT');
    const longRow = rows.find((row) => row['id'] === 'OPT-SLICE-LONG');
    const mark = marketPrice(
      state.market ?? createMarketState(),
      marketCrop('corn'),
    );
    // Kind-aware maintenance basis: strike plus the short call's intrinsic at
    // the engine close, not the bare mark.
    const expectedRequired = optionMaintenanceRequiredCents({
      position: short,
      underlyingPriceCents: mark,
      maintenancePct: optionMaintenanceMarginPct(),
    });
    expect(shortRow?.['maintenanceMarginPct']).toBe(20);
    expect(shortRow?.['maintenanceRequiredCents']).toBe(expectedRequired);
    expect(shortRow?.['marginCallCents']).toBe(expectedRequired);
    expect(shortRow?.['enablingTool']).toBe('settle_option');
    expect(shortRow?.['expiresDay']).toBe(short.expiresDay);
    expect(longRow?.['maintenanceRequiredCents']).toBe(0);
    expect(longRow?.['marginCallCents']).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#options and structured marketing]]
describe('option settlement realized result', () => {
  test('long exercise reports lifetime P&L net of the premium while cash stays intrinsic', async () => {
    const run = await createRun({ seed: 'slice09-option-realized' });
    const contract = optionContract(run);
    const long = openOptionPosition({
      id: 'OPT-SLICE-EXERCISE',
      contract,
      side: 'long',
      quantity: 5_000,
      strikeCentsPerUnit: 500,
      openedYearIndex: 0,
      openedDay: 100,
      expiresYearIndex: 0,
      expiresDay: 320,
    });
    const premiumTotalCents = long.premiumCentsPerUnit * long.quantity;
    const exercised = settleOptionPosition({
      position: long,
      underlyingPriceCents: 560,
      yearIndex: 0,
      day: 320,
      exercise: true,
    });
    expect(exercised.cashCents).toBe(300_000);
    expect(exercised.realizedCents).toBe(300_000 - premiumTotalCents);
    expect(exercised.position.realizedCents).toBe(300_000 - premiumTotalCents);
    const expired = settleOptionPosition({
      position: long,
      underlyingPriceCents: 450,
      yearIndex: 0,
      day: 320,
      exercise: false,
    });
    expect(expired.cashCents).toBe(-premiumTotalCents);
    expect(expired.realizedCents).toBe(-premiumTotalCents);
  });
});

// @lat: [[unit-engine#Engine unit tests#multi-round negotiation]]
describe('negotiation reopen', () => {
  test('re-seeds the hidden reservation from the reopen day', async () => {
    const run = await createRun({ seed: 'slice09-reopen' });
    const profile = run.catalog.negotiation?.profiles.find(
      (candidate) => candidate.counterparty_kind === 'buyer',
    );
    if (profile === undefined) throw new TypeError('missing buyer profile');
    const session = createNegotiationSession({
      seed: 'slice09-reopen-seed',
      sessionId: 'N-SLICE-REOPEN',
      profile,
      counterpartyId: 'elevator_staff',
      subjectKind: 'output',
      fairPriceCents: 10_000_000,
      relationshipScore: 60,
      openedYearIndex: 0,
      openedDay: 10,
    });
    const refused = { ...session, status: 'refused' as const };
    const reopened = reopenNegotiationSession(refused, profile, 0, 300);
    expect(reopened).not.toBeNull();
    expect(reopened?.reservationPriceCents).toBe(
      seededReservationPriceCents({
        seed: 'slice09-reopen-seed',
        sessionId: 'N-SLICE-REOPEN',
        profile,
        subjectKind: 'output',
        fairPriceCents: 10_000_000,
        relationshipScore: 60,
        openedDay: 300,
      }),
    );
    expect(reopened?.reservationPriceCents).not.toBe(
      session.reservationPriceCents,
    );
    expect(reopened?.offers).toEqual([]);
    expect(reopened?.status).toBe('open');
    expect(
      reopenNegotiationSession(
        { ...session, status: 'accepted' },
        profile,
        0,
        300,
      ),
    ).toBeNull();
    expect(
      reopenNegotiationSession(
        { ...refused, note: 'settled' },
        profile,
        0,
        300,
      ),
    ).toBeNull();
  });
});

// @lat: [[unit-engine#Engine unit tests#multi-round negotiation]]
describe('negotiation argument echoes', () => {
  test('a supplied fair price is echoed even when it equals the engine value', async () => {
    const run = await createRun({ seed: 'slice09-ignored-args' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = invoke(
      'open_negotiation',
      run.state,
      {
        profileId: 'neg-supplier-standard',
        counterpartyId: 'supplier-1',
        subjectId: 'corn',
        subjectKind: 'input',
        fairPriceCents: 0,
      },
      context,
    );
    expect(opened.code).toBe('OK');
    expect(
      (opened.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('fairPriceCents');
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new TypeError('missing session');
    const engineFair =
      (session as { fairPriceCents?: number }).fairPriceCents ?? 0;
    const offer = invoke(
      'make_negotiation_offer',
      opened.state,
      {
        sessionId: session.id,
        fairPriceCents: engineFair,
        priceCents: 1,
      },
      context,
    );
    expect(
      (offer.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('fairPriceCents');
    const omitted = invoke(
      'make_negotiation_offer',
      offer.state,
      { sessionId: session.id, priceCents: 1 },
      context,
    );
    expect(
      (omitted.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toEqual([]);
  });
});

// @lat: [[unit-engine#Engine unit tests#options and structured marketing]]
describe('open_option argument echoes', () => {
  test('volatility and exercise are reported instead of silently dropped', async () => {
    const run = await createRun({ seed: 'slice09-open-option-args' });
    const context = { catalog: run.catalog, seed: run.seed };
    const baseArgs = {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5_000,
      strikeCentsPerUnit: 500,
    };
    const baseline = invoke('open_option', run.state, baseArgs, context);
    expect(baseline.code).toBe('OK');
    const withExtras = invoke(
      'open_option',
      run.state,
      { ...baseArgs, volatilityPct: 80, exercise: true },
      context,
    );
    expect(withExtras.code).toBe('OK');
    const data = withExtras.data as {
      ignoredArgs?: readonly string[];
      premiumCentsPerUnit?: number;
    };
    expect(data.ignoredArgs).toContain('volatilityPct');
    expect(data.ignoredArgs).toContain('exercise');
    expect(data.premiumCentsPerUnit).toBe(
      (
        baseline.data as {
          premiumCentsPerUnit?: number;
        }
      ).premiumCentsPerUnit,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#contract default standing and appeal gate]]
describe('contract-default appeal restoration', () => {
  test('restores nothing without a recorded default and clears one recorded default', async () => {
    const run = await createRun({ seed: 'slice09-restore-default' });
    const buyer = 'slice-appeal-buyer';
    const unchanged = restoreDefaultReputation(run.state, buyer);
    expect(unchanged).toBe(run.state);
    expect(unchanged.reputation?.counterparties?.[buyer]).toBeUndefined();
    const defaulted = recordDefaultReputation(run.state, buyer, 100_000);
    const before = defaulted.reputation?.counterparties?.[buyer];
    if (before === undefined) throw new TypeError('missing default record');
    expect(before.defaults).toBeGreaterThan(0);
    const restored = restoreDefaultReputation(defaulted, buyer);
    const after = restored.reputation?.counterparties?.[buyer];
    expect(after?.defaults).toBe(before.defaults - 1);
    expect(after?.score ?? 0).toBeGreaterThan(before.score);
  });
});

// @lat: [[unit-engine#Engine unit tests#contract roll and cancel math]]
describe('forward roll and blocked delivery', () => {
  test('rolling a priced HTA never re-locks it and an unpriced HTA stays unpriced', async () => {
    const run = await createRun({ seed: 'slice09-roll-hta' });
    const context = { catalog: run.catalog, seed: run.seed };
    const market = run.state.market ?? createMarketState();
    const spot = marketPrice(market, marketCrop('corn'));
    const priced = forwardContract({
      id: 'HTA-LOCKED',
      pricingVariant: 'hta',
      htaPriced: true,
      priceCentsPerUnit: 400,
      deliveryYearIndex: run.state.clock.yearIndex,
      deliveryDay: Math.min(365, run.state.clock.day + 5),
    });
    const pricedState: FarmState = {
      ...run.state,
      market: { ...market, contracts: [priced] },
    };
    const rolled = invoke(
      'roll_forward_contract',
      pricedState,
      {
        contractId: 'HTA-LOCKED',
        deliveryDay: Math.min(365, run.state.clock.day + 20),
      },
      context,
    );
    expect(rolled.code).toBe('OK');
    const lockedAfter = rolled.state.market?.contracts?.find(
      (candidate) => candidate.id === 'HTA-LOCKED',
    );
    expect(lockedAfter?.priceCentsPerUnit).toBe(400);
    expect(lockedAfter?.htaPriced).toBe(true);
    expect((rolled.data as { htaPriceLocked?: boolean }).htaPriceLocked).toBe(
      true,
    );
    expect((rolled.data as { priceDeltaCents?: number }).priceDeltaCents).toBe(
      0,
    );

    const unpriced = forwardContract({
      id: 'HTA-OPEN',
      pricingVariant: 'hta',
      htaPriced: false,
      priceCentsPerUnit: 400,
      deliveryYearIndex: run.state.clock.yearIndex,
      deliveryDay: Math.min(365, run.state.clock.day + 5),
    });
    const unpricedState: FarmState = {
      ...run.state,
      market: { ...market, contracts: [unpriced] },
    };
    const rolledOpen = invoke(
      'roll_forward_contract',
      unpricedState,
      {
        contractId: 'HTA-OPEN',
        deliveryDay: Math.min(365, run.state.clock.day + 20),
      },
      context,
    );
    expect(rolledOpen.code).toBe('OK');
    const openAfter = rolledOpen.state.market?.contracts?.find(
      (candidate) => candidate.id === 'HTA-OPEN',
    );
    expect(openAfter?.priceCentsPerUnit).toBe(spot);
    expect(openAfter?.htaPriced).not.toBe(true);
  });

  test('a due forward for a suspended buyer files one appealable notice', async () => {
    const run = await createRun({ seed: 'slice09-blocked-forward' });
    const clock = { ...run.state.clock, phase: 'evening' as const };
    const blocked = forwardContract({
      id: 'FWD-SLICE-BLOCKED',
      buyer: 'slice-blocked-buyer',
      deliveryYearIndex: clock.yearIndex,
      deliveryDay: clock.day,
    });
    const clear = forwardContract({
      id: 'FWD-SLICE-CLEAR',
      buyer: 'slice-clear-buyer',
      deliveryYearIndex: clock.yearIndex,
      deliveryDay: clock.day,
    });
    const prior = run.state.extendedSystems?.marketSalePaths;
    const state: FarmState = {
      ...run.state,
      clock,
      market: {
        ...(run.state.market ?? createMarketState()),
        contracts: [blocked, clear],
      },
      extendedSystems: {
        ...run.state.extendedSystems,
        marketSalePaths: {
          contracts: prior?.contracts ?? 0,
          ...prior,
          blacklistedBuyers: ['slice-blocked-buyer'],
        },
      },
    };
    const settled = settleDueForwardContracts(state, clock);
    const blockedNotices = settled.notices.filter(
      (notice) => notice.code === 'CONTRACT_BUYER_BLOCKED',
    );
    expect(blockedNotices).toHaveLength(1);
    expect(blockedNotices[0]?.id).toBe(
      'NOTICE-CONTRACT-BUYER-BLOCKED-FWD-SLICE-BLOCKED',
    );
    expect(
      (blockedNotices[0] as unknown as { enablingTool?: string } | undefined)
        ?.enablingTool,
    ).toBe('appeal_contract_default');
    expect(
      settled.market?.contracts?.find(
        (candidate) => candidate.id === 'FWD-SLICE-BLOCKED',
      )?.status,
    ).toBe('open');
    const again = settleDueForwardContracts(settled, clock);
    expect(
      again.notices.filter(
        (notice) => notice.code === 'CONTRACT_BUYER_BLOCKED',
      ),
    ).toHaveLength(1);
  });
});
