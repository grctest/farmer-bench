/** Options pricing sales-readiness v2: quote/mark parity, kind-aware margin, reachable quotes. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../src/farmbench/engine/financial-lifecycle.ts';
import { assertLedgerBalanced } from '../../src/farmbench/engine/ledger.ts';
import {
  FUTURES_MAINTENANCE_MARGIN_RATE,
  marketPrice,
} from '../../src/farmbench/engine/markets.ts';
import {
  openOptionPosition,
  optionMaintenanceMarginPct,
  optionMaintenanceRequiredCents,
  optionMarginCallCents,
  optionMarkValueCents,
  optionTimeValueCents,
  quoteOptionPremiumCents,
} from '../../src/farmbench/engine/options.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

function contractsFor(run: Awaited<ReturnType<typeof createRun>>) {
  const call = run.catalog.options?.contracts.find(
    (candidate) => candidate.id === 'opt-corn-call-dec',
  );
  const put = run.catalog.options?.contracts.find(
    (candidate) => candidate.id === 'opt-corn-put-dec',
  );
  if (call === undefined || put === undefined) {
    throw new TypeError('missing corn option contracts');
  }
  return { call, put };
}

describe('options-pricing-farmer F-01: reachable pre-trade option quote', () => {
  test('get_option_contracts accepts crop, contract, strike and horizon arguments', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const all = await invokeTool(session, 'get_option_contracts', {});
    expect(all.code).toBe('OK');
    const rows = (all.data as { contracts: Record<string, unknown>[] })
      .contracts;
    expect(rows).toHaveLength(4);
    const cornCall = rows.find((row) => row['id'] === 'opt-corn-call-dec');
    if (cornCall === undefined) throw new TypeError('missing corn call');
    expect(cornCall['quotedPremiumCentsPerUnit']).toBeGreaterThan(
      cornCall['catalogFloorCentsPerUnit'] as number,
    );
    expect(cornCall['expiresYearIndex']).toBe(0);
    expect(cornCall['expiresDay']).toBe(265);
    expect(cornCall['listedSeries']).toEqual({
      expiresYearIndex: 0,
      expiresDay: 265,
    });

    for (const args of [
      { cropId: 'corn' },
      { crop: 'corn' },
      { crop_id: 'corn' },
    ]) {
      const filtered = await invokeTool(session, 'get_option_contracts', args);
      expect(filtered.code, JSON.stringify(args)).toBe('OK');
      expect(
        (filtered.data as { contracts: unknown[] }).contracts,
        JSON.stringify(args),
      ).toHaveLength(2);
    }

    const byId = await invokeTool(session, 'get_option_contracts', {
      contract_id: 'opt-corn-call-dec',
    });
    expect(byId.code).toBe('OK');
    expect((byId.data as { contracts: unknown[] }).contracts).toHaveLength(1);

    const nearExpiry = await invokeTool(session, 'get_option_contracts', {
      contract_id: 'opt-corn-call-dec',
      daysRemaining: 1,
    });
    expect(nearExpiry.code).toBe('OK');
    const nearRow = (
      nearExpiry.data as { contracts: Record<string, unknown>[] }
    ).contracts[0];
    expect(nearRow?.['daysRemaining']).toBe(1);
    expect(nearRow?.['quotedPremiumCentsPerUnit']).toBeLessThan(
      cornCall['quotedPremiumCentsPerUnit'] as number,
    );

    const unknownCrop = await invokeTool(session, 'get_option_contracts', {
      cropId: 'durian',
    });
    expect(unknownCrop.code).toBe('NOT_FOUND');

    const unknownContract = await invokeTool(session, 'get_option_contracts', {
      contract_id: 'opt-does-not-exist',
    });
    expect(unknownContract.code).toBe('UNKNOWN_CONTRACT');
  });

  test('pre-trade quote equals the premium open_option charges', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const quoteResult = await invokeTool(session, 'get_option_contracts', {
      contract_id: 'opt-corn-call-dec',
    });
    const quote = (quoteResult.data as { contracts: Record<string, unknown>[] })
      .contracts[0]?.['quotedPremiumCentsPerUnit'];
    const opened = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 400,
    });
    expect(opened.code).toBe('OK');
    expect(
      (opened.data as { premiumCentsPerUnit: number }).premiumCentsPerUnit,
    ).toBe(quote);
  });
});

describe('options-pricing-farmer F-02: quote and mark share one time-value base', () => {
  test('entry mark equals the entry premium and decays to zero at expiry', async () => {
    const run = await createRun({ seed: '1' });
    const { call } = contractsFor(run);
    const spot = marketPrice(run.state.market ?? { pricesCents: {} }, 'corn');
    const position = openOptionPosition({
      id: 'OPT-F02',
      contract: call,
      side: 'long',
      quantity: 100,
      strikeCentsPerUnit: 400,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: spot,
    });
    expect(position.entryTimeValueCentsPerUnit).toBe(3);
    expect(optionMarkValueCents(position, spot, 0, 1)).toBe(
      position.premiumCentsPerUnit * position.quantity,
    );
    const mid = optionMarkValueCents(position, spot, 0, 133);
    const late = optionMarkValueCents(position, spot, 0, 250);
    expect(mid).toBeLessThan(optionMarkValueCents(position, spot, 0, 1));
    expect(late).toBeLessThan(mid);
    expect(optionTimeValueCents(position, 0, position.expiresDay)).toBe(0);
  });

  test('quoteOptionPremiumCents uses the supplied listed term', () => {
    const contract = {
      id: 'opt-test',
      name: 'test call',
      underlying_crop_id: 'corn',
      kind: 'call' as const,
      unit: 'bu',
      contract_size: 5000,
      min_strike_cents: 400,
      max_strike_cents: 800,
      premium_pct: 4,
      margin_pct: 15,
      expiry_month: 11,
      expiry_day: 20,
      provenance: { source: 'estimate' as const, confidence: 'low' as const },
    };
    const fullTerm = quoteOptionPremiumCents({
      contract,
      strikeCentsPerUnit: 400,
      underlyingPriceCents: 460,
      daysRemaining: 264,
      termDays: 264,
    });
    const halfTerm = quoteOptionPremiumCents({
      contract,
      strikeCentsPerUnit: 400,
      underlyingPriceCents: 460,
      daysRemaining: 264,
      termDays: 528,
    });
    expect(fullTerm).toBe(63);
    expect(halfTerm).toBeLessThan(fullTerm);
  });
});

describe('options-pricing-farmer F-03: kind-aware short-option maintenance', () => {
  test('short put maintenance rises as the put deepens in the money', async () => {
    const run = await createRun({ seed: '1' });
    const { put, call } = contractsFor(run);
    const shortPut = openOptionPosition({
      id: 'OPT-SP',
      contract: put,
      side: 'short',
      quantity: 100,
      strikeCentsPerUnit: 800,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: 460,
    });
    const deepItm = optionMarginCallCents({
      position: shortPut,
      underlyingPriceCents: 300,
      maintenancePct: 20,
    });
    const atTheMoney = optionMarginCallCents({
      position: shortPut,
      underlyingPriceCents: 800,
      maintenancePct: 20,
    });
    const outOfMoney = optionMarginCallCents({
      position: shortPut,
      underlyingPriceCents: 900,
      maintenancePct: 20,
    });
    expect(deepItm).toBeGreaterThan(atTheMoney);
    expect(atTheMoney).toBeGreaterThanOrEqual(outOfMoney);
    expect(deepItm).toBeGreaterThan(0);

    const shortCall = openOptionPosition({
      id: 'OPT-SC',
      contract: call,
      side: 'short',
      quantity: 100,
      strikeCentsPerUnit: 400,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: 460,
    });
    const callAtStrike = optionMarginCallCents({
      position: shortCall,
      underlyingPriceCents: 400,
      maintenancePct: 20,
    });
    const callDeepItm = optionMarginCallCents({
      position: shortCall,
      underlyingPriceCents: 500,
      maintenancePct: 20,
    });
    expect(callDeepItm).toBeGreaterThan(callAtStrike);

    expect(
      optionMaintenanceRequiredCents({
        position: shortPut,
        underlyingPriceCents: 300,
        maintenancePct: 20,
      }),
    ).toBe(26_000);
  });

  test('get_options reports the same kind-aware maintenance requirement', async () => {
    const run = await createRun({ seed: '1' });
    const { put } = contractsFor(run);
    const shortPut = openOptionPosition({
      id: 'OPT-SP-DISPLAY',
      contract: put,
      side: 'short',
      quantity: 100,
      strikeCentsPerUnit: 800,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: 460,
    });
    const state = { ...run.state, options: { positions: [shortPut] } };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'get_options', {});
    expect(result.code).toBe('OK');
    const row = (result.data as { positions: Record<string, number>[] })
      .positions[0];
    const expectedPct = Math.max(
      optionMaintenanceMarginPct(),
      FUTURES_MAINTENANCE_MARGIN_RATE * 100,
    );
    expect(row?.['maintenanceMarginPct']).toBe(expectedPct);
    expect(row?.['maintenanceRequiredCents']).toBe(
      optionMaintenanceRequiredCents({
        position: shortPut,
        underlyingPriceCents: 460,
        maintenancePct: expectedPct,
      }),
    );
  });
});

describe('options-pricing-farmer F-04: open options stay visible in the observation', () => {
  test('default observation carries open option market positions', async () => {
    const run = await createRun({ seed: '1' });
    const { call } = contractsFor(run);
    const shortCall = openOptionPosition({
      id: 'OPT-OBS',
      contract: call,
      side: 'short',
      quantity: 100,
      strikeCentsPerUnit: 400,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: 460,
    });
    const state = { ...run.state, options: { positions: [shortCall] } };
    const session = createSession({ ...run, state });
    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const sales = (observation.data as { sales?: Record<string, unknown> })
      .sales;
    expect(sales?.['marketPositions']).toBeDefined();
    const marketPositions = sales?.['marketPositions'] as {
      optionsTotal: number;
      options: Record<string, unknown>[];
    };
    expect(marketPositions.optionsTotal).toBe(1);
    expect(marketPositions.options[0]?.['side']).toBe('short');
    expect(marketPositions.options[0]?.['enablingTool']).toBe('settle_option');
  });
});

describe('options-pricing-farmer F-05: option tool arguments are honoured or rejected', () => {
  test('open_option rejects the unhonoured daysRemaining argument at the schema', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 400,
      daysRemaining: 200,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(
      (rejected.data as { unsupportedArgs?: string[] }).unsupportedArgs,
    ).toContain('daysRemaining');
  });

  test('get_option_contracts advertises its handler keys and honours days/contract_id', async () => {
    const schemas = exportToolSchemas();
    const contractTool = schemas.find(
      (entry) => entry.name === 'get_option_contracts',
    );
    const props = Object.keys(
      (contractTool?.inputSchema as { properties?: object })?.properties ?? {},
    );
    for (const key of [
      'crop_id',
      'daysRemaining',
      'strikeCentsPerUnit',
      'contract_id',
      'days',
    ]) {
      expect(props, key).toContain(key);
    }
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const byDays = await invokeTool(session, 'get_option_contracts', {
      days: 1,
      contract_id: 'opt-corn-call-dec',
    });
    expect(byDays.code).toBe('OK');
    const row = (byDays.data as { contracts: Record<string, unknown>[] })
      .contracts[0];
    expect(row?.['daysRemaining']).toBe(1);
  });
});

describe('options-pricing-farmer settlement ledger', () => {
  test('expiry auto-settlement closes the short and releases margin balanced', async () => {
    const run = await createRun({ seed: '1' });
    const { call } = contractsFor(run);
    const spot = marketPrice(run.state.market ?? { pricesCents: {} }, 'corn');
    const shortCall = openOptionPosition({
      id: 'OPT-EXPIRY',
      contract: call,
      side: 'short',
      quantity: 100,
      strikeCentsPerUnit: 400,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: spot,
    });
    const withMargin = { ...shortCall, marginCents: 6000 };
    const state = {
      ...run.state,
      options: { positions: [withMargin] },
    };
    const result = advanceFinancialLifecycles(state, {
      yearIndex: 0,
      day: 265,
      phase: 'night',
      ticks: 0,
    });
    const settled = result.state.options?.positions?.[0];
    expect(settled?.status).toBe('exercised');
    expect(settled?.marginCents).toBe(0);
    expect(result.marginCallIds).toEqual([]);
    assertLedgerBalanced(result.state.ledger);
  });
});
