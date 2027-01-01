/** Regression coverage for the v6 contract/derivatives marketer audit findings. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  depositFuturesMargin,
  postOptionMarginCalls,
} from '../../src/farmbench/engine/market-system.ts';
import {
  BUYER_DEFAULT_SOLVENCY_STANDING,
  buyerDefaultKey,
  settleDueForwardContracts,
  signForwardContract,
} from '../../src/farmbench/engine/marketing-contracts.ts';
import type { ForwardMarketingContract } from '../../src/farmbench/engine/markets.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  OptionsPositionState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

function cornLot(
  quantity: number,
  moisturePct?: number,
): FarmState['inventory'][number] {
  return {
    id: 'L-HEDGE-CORN',
    productId: 'corn',
    quantity,
    unit: 'bu',
    valueCents: quantity * 500,
    ...(moisturePct === undefined ? {} : { moisturePct }),
  };
}

function forwardState(
  run: Awaited<ReturnType<typeof createRun>>,
  options: {
    quantity?: number;
    deliveryDay?: number;
    paymentDay?: number;
    type?: 'forward' | 'deferred_pay' | 'hta' | 'basis' | 'min_price';
    maxMoisturePct?: number;
  } = {},
) {
  const signed = signForwardContract(run.state, {
    cropId: 'corn',
    buyer: 'spot_elevator',
    quantity: options.quantity ?? 100,
    unit: 'bu',
    basePriceCentsPerUnit: 500,
    deliveryDay: options.deliveryDay ?? 5,
    deliverySlot: 'evening',
    ...(options.type === undefined ? {} : { type: options.type }),
    ...(options.paymentDay === undefined
      ? {}
      : { paymentDay: options.paymentDay }),
    ...(options.maxMoisturePct === undefined
      ? {}
      : { maxMoisturePct: options.maxMoisturePct }),
  });
  if (signed.code !== 'OK') throw new Error(signed.code);
  return signed;
}

describe('V6 contract/derivatives marketer regressions', () => {
  test('F-01 wet lot larger than contract is excused capped to contract quantity', async () => {
    const run = await createRun({ seed: 'v6-f01-moisture' });
    const signed = forwardState(run, {
      quantity: 100,
      deliveryDay: 300,
      maxMoisturePct: 15,
    });
    const state: FarmState = {
      ...signed.state,
      inventory: [...signed.state.inventory, cornLot(300, 20)],
    };
    const clock = clockAtTick((300 - 1) * 4 + 2);
    const settled = settleDueForwardContracts(
      { ...state, clock },
      clock,
      run.catalog.grainHandling,
    );
    const contract = settled.market?.contracts?.[0] as
      | (ForwardMarketingContract & { moistureRejectedQuantity?: number })
      | undefined;
    expect(contract?.status).toBe('settled');
    expect(contract?.moistureRejectedQuantity).toBe(100);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('F-01 overtendered shrink lot keeps the reconciliation identity', async () => {
    const run = await createRun({ seed: 'v6-f01-shrink' });
    const signed = forwardState(run, { quantity: 100, deliveryDay: 300 });
    const state: FarmState = {
      ...signed.state,
      inventory: [...signed.state.inventory, cornLot(200, 20)],
    };
    const clock = clockAtTick((300 - 1) * 4 + 2);
    const settled = settleDueForwardContracts(
      { ...state, clock },
      clock,
      run.catalog.grainHandling,
    );
    const contract = settled.market?.contracts?.[0];
    expect(contract?.grossDeliveredQuantity ?? 0).toBeLessThanOrEqual(100);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('F-02 low-standing buyer triggers a reachable buyer default', async () => {
    const run = await createRun({ seed: 'v6-f02-default' });
    const contract: ForwardMarketingContract = {
      id: 'FWD-V6-DEF',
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
      evidence: 'buyer default on FWD-V6-DEF',
    });
    expect(appeal.code).toBe('OK');
  });

  test('F-02 performing buyer with no standing record pays in full', async () => {
    const run = await createRun({ seed: 'v6-f02-performs' });
    const contract: ForwardMarketingContract = {
      id: 'FWD-V6-PAY',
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
    };
    const next = settleDueForwardContracts(state, clock);
    expect(next.programsState?.applications ?? []).not.toContain(
      buyerDefaultKey(contract.id),
    );
    expect(
      accountBalanceCents(next.ledger, 'cash') -
        accountBalanceCents(state.ledger, 'cash'),
    ).toBe(5_000);
  });

  test('F-03 hedge-side options require physical exposure and expose it', async () => {
    const run = await createRun({ seed: 'v6-f03-hedge' });
    const context = { catalog: run.catalog, seed: run.seed };
    const openOption = findTool('open_option');
    if (openOption === undefined) throw new Error('open_option missing');
    const bare = openOption.invoke(
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'short',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
      },
      context as never,
    );
    expect(bare.code).toBe('VALIDATION_ERROR');
    expect((bare.data as Record<string, unknown>)['rejectionCode']).toBe(
      'HEDGE_COVERAGE_EXCEEDED',
    );
    expect(bare.state).toBe(run.state);
    const hedged: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, cornLot(10_000)],
    };
    const covered = openOption.invoke(
      hedged,
      {
        contractId: 'opt-corn-call-dec',
        side: 'short',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
      },
      context as never,
    );
    expect(covered.code).toBe('OK');
    const tooLarge = openOption.invoke(
      hedged,
      {
        contractId: 'opt-corn-call-dec',
        side: 'short',
        quantity: 15_000,
        strikeCentsPerUnit: 500,
      },
      context as never,
    );
    expect(tooLarge.code).toBe('VALIDATION_ERROR');
    const getOptions = findTool('get_options');
    if (getOptions === undefined) throw new Error('get_options missing');
    const listed = getOptions.invoke(covered.state, {}, context as never);
    expect(listed.code).toBe('OK');
    const positions = (
      listed.data as { positions: readonly Record<string, unknown>[] }
    ).positions;
    expect(positions[0]?.['hedgeExposure']).toMatchObject({
      eligibleQuantity: 10_000,
    });
    const putOpened = openOption.invoke(
      hedged,
      {
        contractId: 'opt-corn-put-dec',
        side: 'long',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
      },
      context as never,
    );
    expect(putOpened.code).toBe('OK');
    const settleOption = findTool('settle_option');
    if (settleOption === undefined) throw new Error('settle_option missing');
    const putPosition = putOpened.state.options?.positions?.[0];
    if (putPosition === undefined) throw new Error('missing put position');
    const soldInventory: FarmState = {
      ...putOpened.state,
      inventory: putOpened.state.inventory.filter(
        (lot) => lot.id !== 'L-HEDGE-CORN',
      ),
    };
    const uncoveredSettle = settleOption.invoke(
      soldInventory,
      { positionId: putPosition.id },
      context as never,
    );
    expect(uncoveredSettle.code).toBe('VALIDATION_ERROR');
    expect(
      (uncoveredSettle.data as Record<string, unknown>)['rejectionCode'],
    ).toBe('HEDGE_COVERAGE_EXCEEDED');
  });

  test('F-04 insufficient cash records a margin cure window instead of overdrawing', async () => {
    const run = await createRun({ seed: 'v6-f04-margin' });
    const short: OptionsPositionState = {
      id: 'OPT-V6-SHORT',
      contractId: 'opt-corn-call-dec',
      underlyingCropId: 'corn',
      kind: 'call',
      side: 'short',
      quantity: 5_000,
      unit: 'bu',
      strikeCentsPerUnit: 500,
      premiumCentsPerUnit: 20,
      openedYearIndex: 0,
      openedDay: 1,
      expiresYearIndex: 1,
      expiresDay: 1,
      status: 'open',
      marginCents: 0,
    };
    const night = clockAtTick(3);
    const state: FarmState = {
      ...run.state,
      clock: night,
      finance: { ...run.state.finance, cashCents: 0 },
      options: { positions: [short] },
    };
    const called = postOptionMarginCalls(state, night);
    expect(called.finance.cashCents).toBeGreaterThanOrEqual(0);
    expect(called.finance.cashCents).toBe(0);
    const after = called.options?.positions?.[0];
    expect(after?.marginCallDeadlineDay).toBe(night.day + 3);
    const notice = called.notices.find(
      (entry) => entry.code === 'OPTION_MARGIN_CALL',
    );
    expect(notice?.enablingTool).toBe('deposit_futures_margin');
    const overdueClock = clockAtTick((night.day + 3 - 1) * 4 + 3);
    const liquidated = postOptionMarginCalls(
      { ...called, clock: overdueClock },
      overdueClock,
    );
    expect(liquidated.options?.positions?.[0]?.status).toBe('closed');
    expect(liquidated.finance.cashCents).toBeGreaterThanOrEqual(0);
    const funded: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 200_000 },
    };
    const cured = depositFuturesMargin(funded, 'OPT-V6-SHORT', 100_000, night);
    expect(cured.ok).toBe(true);
  });

  test('F-05 deferred-pay roll advances payment terms past the new delivery', async () => {
    const run = await createRun({ seed: 'v6-f05-roll' });
    const signed = forwardState(run, {
      quantity: 100,
      deliveryDay: 90,
      paymentDay: 150,
      type: 'deferred_pay',
    });
    const roll = findTool('roll_forward_contract');
    if (roll === undefined) throw new Error('roll_forward_contract missing');
    const rolled = roll.invoke(
      signed.state,
      { contractId: 'FWD-0-1-0001', deliveryDay: 200 },
      { catalog: run.catalog } as never,
    );
    expect(rolled.code).toBe('OK');
    const contract = rolled.state.market?.contracts?.[0];
    expect(contract?.paymentYearIndex ?? -1).toBeGreaterThanOrEqual(
      contract?.deliveryYearIndex ?? 0,
    );
    expect(contract?.paymentDay ?? 0).toBeGreaterThan(
      contract?.deliveryDay ?? 0,
    );
    expect(() => assertStateInvariants(rolled.state)).not.toThrow();
  });

  test('F-06 forecast ids are monotonic and unique', async () => {
    const run = await createRun({ seed: 'v6-f06-forecast' });
    const submit = findTool('submit_forecast');
    if (submit === undefined) throw new Error('submit_forecast missing');
    const context = { catalog: run.catalog, seed: run.seed };
    const first = submit.invoke(
      run.state,
      {
        variable: 'price',
        subjectId: 'corn',
        targetDay: 10,
        value: 520,
      },
      context as never,
    );
    expect(first.code).toBe('OK');
    const second = submit.invoke(
      first.state,
      {
        variable: 'price',
        subjectId: 'corn',
        targetDay: 10,
        value: 520,
      },
      context as never,
    );
    expect(second.code).toBe('OK');
    const ids = (second.state.forecasts ?? []).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('F-07 deferred-pay signing charges the published storage fee with the Jan-1 rule', async () => {
    const run = await createRun({ seed: 'v6-f07-storage' });
    const inYear = forwardState(run, {
      quantity: 1_000,
      deliveryDay: 100,
      paymentDay: 160,
      type: 'deferred_pay',
    });
    expect(
      (inYear.data as { deferredStorageFeeCents?: number })
        .deferredStorageFeeCents,
    ).toBe(10_000);
    const cashDelta =
      inYear.state.finance.cashCents - run.state.finance.cashCents;
    expect(cashDelta).toBe(-10_000);
    const nextYear = forwardState(run, {
      quantity: 1_000,
      deliveryDay: 300,
      paymentDay: 50,
      type: 'deferred_pay',
    });
    expect(
      (nextYear.data as { deferredStorageFeeCents?: number })
        .deferredStorageFeeCents,
    ).toBe(0);
  });

  test('F-08 option quantity must be a whole contract_size multiple', async () => {
    const run = await createRun({ seed: 'v6-f08-lot' });
    const openOption = findTool('open_option');
    if (openOption === undefined) throw new Error('open_option missing');
    const context = { catalog: run.catalog, seed: run.seed };
    const bad = openOption.invoke(
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 1,
        strikeCentsPerUnit: 500,
      },
      context as never,
    );
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(String((bad.data as Record<string, unknown>)['reason'])).toContain(
      'contract_size',
    );
    const good = openOption.invoke(
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
      },
      context as never,
    );
    expect(good.code).toBe('OK');
    expect((good.data as Record<string, unknown>)['contractSize']).toBe(5_000);
    expect((good.data as Record<string, unknown>)['underlyingUnits']).toBe(
      5_000,
    );
  });

  test('F-09 sign_marketing_contract echoes a caller price alias in ignoredArgs', async () => {
    const run = await createRun({ seed: 'v6-f09-price' });
    const sign = findTool('sign_marketing_contract');
    if (sign === undefined) throw new Error('sign_marketing_contract missing');
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = sign.invoke(
      run.state,
      {
        crop: 'corn',
        buyer: 'spot_elevator',
        qty: 5,
        type: 'forward',
        deliveryDay: 30,
        priceCentsPerBu: 999,
      },
      context as never,
    );
    expect(opened.code).toBe('OK');
    expect(
      (opened.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toContain('priceCentsPerBu');
    const clean = sign.invoke(
      run.state,
      {
        crop: 'corn',
        buyer: 'spot_elevator',
        qty: 5,
        type: 'forward',
        deliveryDay: 30,
      },
      context as never,
    );
    expect(clean.code).toBe('OK');
    expect(
      (clean.data as { ignoredArgs?: readonly string[] }).ignoredArgs ?? [],
    ).not.toContain('priceCentsPerBu');
  });

  test('F-10 get_profit_levers advertises the options hedge only with a catalog', async () => {
    const run = await createRun({ seed: 'v6-f10-levers' });
    const leversTool = findTool('get_profit_levers');
    if (leversTool === undefined) throw new Error('get_profit_levers missing');
    const withCatalog = leversTool.invoke(run.state, {}, {
      catalog: run.catalog,
      seed: run.seed,
    } as never);
    const withRows = (
      withCatalog.data as { levers: readonly Record<string, unknown>[] }
    ).levers;
    const optionsLever = withRows.find((row) => row['id'] === 'options_hedge');
    expect(optionsLever?.['tool']).toBe('open_option');
    const noOptionsCatalog = {
      ...run.catalog,
      options: { ...(run.catalog.options ?? {}), contracts: [] },
    };
    const withoutCatalog = leversTool.invoke(run.state, {}, {
      catalog: noOptionsCatalog,
      seed: run.seed,
    } as never);
    const noRows = (
      withoutCatalog.data as { levers: readonly Record<string, unknown>[] }
    ).levers;
    expect(noRows.some((row) => row['id'] === 'options_hedge')).toBe(false);
  });
});
