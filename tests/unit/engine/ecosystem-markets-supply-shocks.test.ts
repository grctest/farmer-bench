/** Ecosystem markets and supply shocks: carbon enrollment, verification, credits, shock pricing and rationing. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadEcosystemMarketCatalog } from '../../../src/farmbench/catalog/ecosystem-markets.ts';
import { loadSupplyShockCatalog } from '../../../src/farmbench/catalog/supply-shocks.ts';
import {
  ecosystemCreditPaymentCents,
  ecosystemCreditUnits,
  ecosystemEnrollmentRecord,
  ecosystemNavCents,
  ecosystemPermanenceClawback,
  ecosystemPracticeEligible,
  ecosystemRegistryFeeCents,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { fileOperationsLog } from '../../../src/farmbench/engine/operations-log.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  activeSupplyShocks,
  createSupplyShockRecord,
  expireSupplyShocks,
  rationedSupplyQuantity,
  rollSupplyShocks,
  supplyShockExpired,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
} from '../../../src/farmbench/engine/supply-shocks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  context: unknown,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
};

// @lat: [[unit-engine#Engine unit tests#carbon and ecosystem markets]]
describe('carbon and ecosystem markets', () => {
  test('eligibility, registry fees, verification and permanence clawbacks', async () => {
    const catalog = await loadEcosystemMarketCatalog();
    const carbon = catalog.programs.find(
      (program) => program.id === 'eco-carbon-cover',
    );
    if (carbon === undefined) throw new TypeError('missing carbon programme');
    expect(ecosystemPracticeEligible(carbon, 'corn', 'cover_crop')).toBe(true);
    expect(ecosystemPracticeEligible(carbon, 'corn', 'tillage')).toBe(false);
    expect(ecosystemRegistryFeeCents(carbon, 100)).toBe(35_000);
    expect(ecosystemCreditUnits(carbon, 100, 5, 10)).toBe(157.5);
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-1',
      program: carbon,
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 100,
      yearIndex: 0,
      day: 300,
      measurementUncertaintyPct: 10,
    });
    expect(record).toMatchObject({
      status: 'enrolled',
      registryFeeCents: 35_000,
      endsYearIndex: 5,
      permanenceYears: 10,
    });
    const verified = verifyEcosystemCredits({
      record,
      program: carbon,
      yearIndex: 1,
      day: 300,
      measurementUncertaintyPct: 10,
      practiceVerified: true,
    });
    expect(verified.status).toBe('verified');
    expect(verified.creditsIssued).toBe(157.5);
    expect(verified.creditUnit).toBe('tCO2e');
    expect(
      ecosystemCreditPaymentCents(carbon, verified.creditsIssued ?? 0),
    ).toBe(283_500);
    expect(ecosystemNavCents(verified, carbon)).toBe(248_500);
    expect(
      ecosystemPermanenceClawback({
        record: verified,
        program: carbon,
        yearsHeld: 2,
      }),
    ).toEqual({
      clawbackCents: 567_000,
      status: 'cancelled',
      reason: 'permanence_breach',
    });
    expect(
      ecosystemPermanenceClawback({
        record: verified,
        program: carbon,
        yearsHeld: 12,
        reversalPct: 20,
      }),
    ).toMatchObject({ clawbackCents: 56_700, reason: 'reversal' });
    expect(
      verifyEcosystemCredits({
        record,
        program: carbon,
        yearIndex: 1,
        day: 300,
        practiceVerified: false,
      }).status,
    ).toBe('rejected');

    const run = await createRun({ seed: 'ecosystem-tool-run' });
    const state = {
      ...run.state,
      ecosystemMarkets: { records: [verified] },
    };
    const result = tool(
      'get_ecosystem_markets',
      state,
      {},
      { catalog: run.catalog },
    );
    expect(result.data).toMatchObject({
      totalNavCents: 248_500,
      records: [expect.objectContaining({ id: 'ECO-1', status: 'verified' })],
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#supply-chain and infrastructure shocks]]
describe('supply-chain and infrastructure shocks', () => {
  test('shock duration, price, rationing, substitutes and expiry', async () => {
    const catalog = await loadSupplyShockCatalog();
    const fuel = catalog.shocks.find(
      (shock) => shock.id === 'shock-fuel-rationing',
    );
    if (fuel === undefined) throw new TypeError('missing fuel shock');
    const record = createSupplyShockRecord({
      id: 'SS-1',
      definition: fuel,
      clock: { yearIndex: 0, day: 100 },
      seed: 'shock-seed',
    });
    const same = createSupplyShockRecord({
      id: 'SS-1',
      definition: fuel,
      clock: { yearIndex: 0, day: 100 },
      seed: 'shock-seed',
    });
    expect(record).toEqual(same);
    expect(record.expiresDay).toBeGreaterThanOrEqual(114);
    expect(supplyShockExpired(record, { yearIndex: 0, day: 100 })).toBe(false);
    expect(
      activeSupplyShocks([record], { yearIndex: 0, day: 100 }),
    ).toHaveLength(1);
    expect(supplyShockPriceMultiplier([record], 'fuel')).toBe(1.5);
    expect(supplyShockRationingPct([record], 'fuel')).toBe(60);
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 100,
        rationingPct: 60,
      }),
    ).toEqual({
      availableQuantity: 60,
      shortfallQuantity: 40,
      substituteUsed: false,
    });
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 100,
        rationingPct: 60,
        substitutes: ['manure'],
        substituteRecoveryPct: 25,
      }),
    ).toMatchObject({ availableQuantity: 85, substituteUsed: true });
    const expired = expireSupplyShocks([record], { yearIndex: 1, day: 1 });
    expect(expired[0]?.status).toBe('expired');
    expect(activeSupplyShocks(expired, { yearIndex: 1, day: 1 })).toHaveLength(
      0,
    );

    expect(
      rollSupplyShocks({
        seed: 'shock-roll',
        definitions: catalog.shocks,
        yearIndex: 0,
        day: 10,
        frequencyMultiplier: 0,
      }),
    ).toHaveLength(0);
    expect(
      rollSupplyShocks({
        seed: 'shock-roll',
        definitions: catalog.shocks,
        yearIndex: 0,
        day: 10,
        frequencyMultiplier: 100,
      }),
    ).toHaveLength(catalog.shocks.length);

    const second = createSupplyShockRecord({
      id: 'SS-2',
      definition: {
        ...fuel,
        id: 'shock-fuel-second',
        price_multiplier: 2,
        rationing_pct: 45,
      },
      clock: { yearIndex: 0, day: 100 },
      seed: 'shock-seed-2',
    });
    expect(supplyShockPriceMultiplier([record, second], 'fuel')).toBe(3);
    expect(supplyShockRationingPct([record, second], 'fuel')).toBe(45);

    const run = await createRun({ seed: 'shock-tool-run' });
    const state = {
      ...run.state,
      supplyShocks: { records: [record] },
    };
    const result = tool(
      'get_supply_shocks',
      state,
      { category: 'fuel' },
      { catalog: run.catalog },
    );
    expect(result.data).toMatchObject({
      active: [expect.objectContaining({ id: 'SS-1', category: 'fuel' })],
      priceMultiplier: 1.5,
      rationingPct: 60,
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#ecosystem action-tool execution]]
describe('ecosystem action-tool execution', () => {
  test('enrollment, verification and settlement post balanced registry and credit cash', async () => {
    const run = await createRun({ seed: 'ecosystem-tools' });
    const context = { catalog: run.catalog, seed: run.seed };
    const enrolled = tool(
      'enroll_ecosystem_market',
      run.state,
      {
        programId: 'eco-carbon-cover',
        fieldId: 'F-001',
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
        measurementUncertaintyPct: 10,
      },
      context,
    );
    expect(enrolled.code).toBe('OK');
    expect(enrolled.data).toMatchObject({ feeCents: 14_000 });
    expect(enrolled.state.finance.cashCents).toBe(
      run.state.finance.cashCents - 14_000,
    );
    assertLedgerBalanced(enrolled.state.ledger);
    const recordId = (
      enrolled.state.ecosystemMarkets?.records?.[0] as
        | { id?: string }
        | undefined
    )?.id;
    if (recordId === undefined) throw new TypeError('missing ecosystem record');
    const logged = fileOperationsLog(enrolled.state, {
      action: 'plant',
      targetId: 'F-001',
      note: 'cover crop established',
    });
    if (!logged.ok) throw new TypeError('failed to file evidence');
    const verified = tool(
      'verify_ecosystem_credits',
      logged.state,
      {
        recordId,
        fieldId: 'F-001',
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
      context,
    );
    expect(verified.code).toBe('OK');
    expect(verified.data).toMatchObject({
      record: expect.objectContaining({
        status: 'verified',
        creditsIssued: 12.6,
      }),
    });
    expect(
      tool(
        'verify_ecosystem_credits',
        enrolled.state,
        { recordId, fieldId: 'F-001', loggedActions: ['plant'] },
        context,
      ).code,
    ).toBe('REJECTED');
    const settled = tool(
      'settle_ecosystem_credits',
      verified.state,
      { recordId },
      context,
    );
    expect(settled.code).toBe('OK');
    expect(settled.data).toMatchObject({ paymentCents: 22_680 });
    expect(settled.state.finance.cashCents).toBe(
      verified.state.finance.cashCents + 22_680,
    );
    assertLedgerBalanced(settled.state.ledger);
    expect(
      tool('settle_ecosystem_credits', settled.state, { recordId }, context)
        .code,
    ).toBe('ALREADY_SETTLED');
    expect(
      tool(
        'enroll_ecosystem_market',
        run.state,
        {
          programId: 'eco-carbon-cover',
          fieldId: 'F-001',
          cropId: 'corn',
          practice: 'tillage',
          acres: 10,
        },
        context,
      ).code,
    ).toBe('VALIDATION_ERROR');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activeSupplyShocks).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSupplyShockRecord).not.toBeAny();
expectTypeOf(ecosystemCreditPaymentCents).not.toBeAny();
expectTypeOf(ecosystemCreditUnits).not.toBeAny();
expectTypeOf(ecosystemEnrollmentRecord).not.toBeAny();
expectTypeOf(ecosystemNavCents).not.toBeAny();
expectTypeOf(ecosystemPermanenceClawback).not.toBeAny();
expectTypeOf(ecosystemPracticeEligible).not.toBeAny();
expectTypeOf(ecosystemRegistryFeeCents).not.toBeAny();
expectTypeOf(expireSupplyShocks).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadEcosystemMarketCatalog).not.toBeAny();
expectTypeOf(loadSupplyShockCatalog).not.toBeAny();
expectTypeOf(rationedSupplyQuantity).not.toBeAny();
expectTypeOf(rollSupplyShocks).not.toBeAny();
expectTypeOf(supplyShockExpired).not.toBeAny();
expectTypeOf(supplyShockPriceMultiplier).not.toBeAny();
expectTypeOf(supplyShockRationingPct).not.toBeAny();
expectTypeOf(verifyEcosystemCredits).not.toBeAny();
