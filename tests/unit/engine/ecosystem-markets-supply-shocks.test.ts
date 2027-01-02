/** Ecosystem markets and supply shocks: carbon enrollment, verification, credits, shock pricing and rationing. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadEcosystemMarketCatalog } from '../../../src/farmbench/catalog/ecosystem-markets.ts';
import { loadSupplyShockCatalog } from '../../../src/farmbench/catalog/supply-shocks.ts';
import {
  ecosystemCreditPaymentCents,
  ecosystemCreditsNavCents,
  ecosystemCreditUnits,
  ecosystemEnrollmentRecord,
  ecosystemNavCents,
  ecosystemPermanenceClawback,
  ecosystemPracticeEligible,
  ecosystemRegistryFeeCents,
  expireEcosystemRecordsForState,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { fileOperationsLog } from '../../../src/farmbench/engine/operations-log.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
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

/**
 * Adds a persisted PASS third-party inspection outcome on a field so a
 * `third_party` ecosystem program can verify. The catalog declares third-party
 * verification for carbon and biodiversity rows.
 */
function withThirdPartyClearance(
  state: FarmState,
  fieldId = 'F-001',
): FarmState {
  const orderId = `WO-TP-${fieldId}`;
  const order = {
    id: orderId,
    operation: 'verify_field',
    fieldId,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'verify_field', checkKind: 'dig_check' },
  } as unknown as FarmState['workOrders'][number];
  return {
    ...state,
    workOrders: [...state.workOrders, order],
    extendedSystems: {
      ...state.extendedSystems,
      verification: {
        ...(state.extendedSystems?.verification ?? {}),
        outcomes: [
          ...(state.extendedSystems?.verification?.outcomes ?? []),
          {
            key: `${orderId}:dig_check:${state.clock.yearIndex}:${state.clock.day}`,
            workOrderId: orderId,
            checkKind: 'dig_check' as const,
            finding: 'PASS' as const,
            reasons: [],
            reworkHours: 0,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          },
        ],
      },
    },
  };
}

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
      // Catalog permanence (10y) is independent of the 5y contract term.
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
    // The registry fee was already paid in cash at enrollment, so NAV carries
    // the credit value itself, not a second fee deduction (EC-05).
    expect(ecosystemNavCents(verified, carbon)).toBe(283_500);
    // Unsettled credits are still a receivable: there is nothing to claw back
    // until the payment is actually settled.
    expect(
      ecosystemPermanenceClawback({
        record: verified,
        program: carbon,
        yearsHeld: 2,
      }),
    ).toEqual({
      clawbackCents: 0,
      status: 'cancelled',
      reason: 'permanence_breach',
    });
    const settled = {
      ...verified,
      settledYearIndex: 1,
      settledDay: 300,
    };
    expect(
      ecosystemPermanenceClawback({
        record: settled,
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
        record: settled,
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
      totalNavCents: 283_500,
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
    ).toEqual({
      availableQuantity: 70,
      shortfallQuantity: 30,
      substituteUsed: true,
    });
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 100,
        rationingPct: 100,
        substitutes: ['manure'],
      }),
    ).toEqual({
      availableQuantity: 100,
      shortfallQuantity: 0,
      substituteUsed: false,
    });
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
    const prepared = fileOperationsLog(run.state, {
      action: 'plant',
      targetId: 'F-001',
      note: 'cover crop established',
    });
    if (!prepared.ok) throw new TypeError('failed to file evidence');
    const enrolled = tool(
      'enroll_ecosystem_market',
      prepared.state,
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
    const verified = tool(
      'verify_ecosystem_credits',
      withThirdPartyClearance(enrolled.state),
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
        {
          ...enrolled.state,
          extendedSystems: {
            ...enrolled.state.extendedSystems,
            operationsLog: [],
          },
        },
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

// @lat: [[unit-engine#Engine unit tests#carbon and ecosystem markets]]
describe('ecosystem claim integrity', () => {
  const enrollArgs = {
    programId: 'eco-carbon-cover',
    fieldId: 'F-001',
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
  };

  async function verifiedEcosystem(seed: string) {
    const run = await createRun({ seed });
    const context = { catalog: run.catalog, seed: run.seed };
    const prepared = fileOperationsLog(run.state, {
      action: 'plant',
      targetId: 'F-001',
      note: 'cover crop established',
    });
    if (!prepared.ok) throw new TypeError('failed to file evidence');
    const enrolled = tool(
      'enroll_ecosystem_market',
      prepared.state,
      enrollArgs,
      context,
    );
    expect(enrolled.code).toBe('OK');
    const recordId = (
      enrolled.state.ecosystemMarkets?.records?.[0] as
        | { id?: string }
        | undefined
    )?.id;
    if (recordId === undefined) throw new TypeError('missing ecosystem record');
    const verified = tool(
      'verify_ecosystem_credits',
      withThirdPartyClearance(enrolled.state),
      {
        recordId,
        fieldId: 'F-001',
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
      context,
    );
    expect(verified.code).toBe('OK');
    return { run, context, state: verified.state, recordId };
  }

  test('caller record ids are ignored and allocation follows the high-water mark', async () => {
    const run = await createRun({ seed: 'eco-id-high-water' });
    const context = { catalog: run.catalog, seed: run.seed };
    const prepared = fileOperationsLog(run.state, {
      action: 'plant',
      targetId: 'F-001',
      note: 'cover crop established',
    });
    if (!prepared.ok) throw new TypeError('failed to file evidence');
    const first = tool(
      'enroll_ecosystem_market',
      prepared.state,
      { ...enrollArgs, recordId: 'CALLER-ID' },
      context,
    );
    expect(first.code).toBe('OK');
    const firstRecord = first.state.ecosystemMarkets?.records?.[0];
    expect(firstRecord?.id).not.toBe('CALLER-ID');
    const mark = first.state.ecosystemMarkets?.nextRecordSequence ?? 0;
    expect(mark).toBeGreaterThan(0);
    const cleared: FarmState = {
      ...first.state,
      ecosystemMarkets: { ...first.state.ecosystemMarkets, records: [] },
    };
    const second = tool(
      'enroll_ecosystem_market',
      cleared,
      { ...enrollArgs, recordId: 'CALLER-ID' },
      context,
    );
    expect(second.code).toBe('OK');
    expect(second.state.ecosystemMarkets?.records?.[0]?.id).not.toBe(
      firstRecord?.id,
    );
    expect(second.state.ecosystemMarkets?.nextRecordSequence).toBe(mark + 1);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('a cancelled or expired record cannot be re-verified or settled', async () => {
    const { context, state, recordId } =
      await verifiedEcosystem('eco-cancel-guard');
    const cancelled = tool(
      'cancel_ecosystem_enrollment',
      state,
      { recordId },
      context,
    );
    expect(cancelled.code).toBe('OK');
    const reverified = tool(
      'verify_ecosystem_credits',
      cancelled.state,
      {
        recordId,
        fieldId: 'F-001',
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
      context,
    );
    expect(reverified.code).toBe('REJECTED');
    expect(
      (reverified.data as { reasons?: readonly string[] }).reasons,
    ).toContain('record_not_active');
    expect(
      tool('settle_ecosystem_credits', reverified.state, { recordId }, context)
        .code,
    ).toBe('NOT_VERIFIED');
    const expired: FarmState = {
      ...state,
      ecosystemMarkets: {
        ...state.ecosystemMarkets,
        records: (state.ecosystemMarkets?.records ?? []).map((record) =>
          record.id === recordId
            ? { ...record, status: 'expired' as const }
            : record,
        ),
      },
    };
    expect(
      tool(
        'verify_ecosystem_credits',
        expired,
        {
          recordId,
          fieldId: 'F-001',
          loggedActions: ['plant'],
          practice: 'cover_crop',
        },
        context,
      ).code,
    ).toBe('REJECTED');
  });

  test('F56-03 cancelling an enrolled (unverified) record releases the field with no clawback', async () => {
    const run = await createRun({ seed: 'eco-cancel-enrolled' });
    const context = { catalog: run.catalog, seed: run.seed };
    const prepared = fileOperationsLog(run.state, {
      action: 'plant',
      targetId: 'F-001',
      note: 'cover crop established',
    });
    if (!prepared.ok) throw new TypeError('failed to file evidence');
    const enrolled = tool(
      'enroll_ecosystem_market',
      prepared.state,
      enrollArgs,
      context,
    );
    expect(enrolled.code).toBe('OK');
    const recordId = (
      enrolled.state.ecosystemMarkets?.records?.[0] as
        | { id?: string }
        | undefined
    )?.id;
    if (recordId === undefined) throw new TypeError('missing ecosystem record');
    const cashBefore = enrolled.state.finance.cashCents;
    const cancelled = tool(
      'cancel_ecosystem_enrollment',
      enrolled.state,
      { recordId },
      context,
    );
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { clawbackCents?: number }).clawbackCents).toBe(
      0,
    );
    expect(
      cancelled.state.ecosystemMarkets?.records?.find(
        (record) => record.id === recordId,
      )?.status,
    ).toBe('cancelled');
    expect(cancelled.state.finance.cashCents).toBe(cashBefore);
    // The stacking slot is released: the same field-year can enroll again.
    const again = tool(
      'enroll_ecosystem_market',
      cancelled.state,
      enrollArgs,
      context,
    );
    expect(again.code).toBe('OK');
  });

  test('one field-year settles at most once across two records', async () => {
    const run = await createRun({ seed: 'eco-field-year-once' });
    const context = { catalog: run.catalog, seed: run.seed };
    const program = run.catalog.ecosystemMarkets?.programs.find(
      (candidate) => candidate.id === 'eco-carbon-cover',
    );
    if (program === undefined) throw new TypeError('missing carbon programme');
    const record = {
      ...ecosystemEnrollmentRecord({
        id: 'ECO-A',
        program,
        fieldId: 'F-001',
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
        yearIndex: 0,
        day: 1,
      }),
      status: 'verified' as const,
      creditsIssued: 14,
      settlementQuoteCents: ecosystemCreditPaymentCents(program, 14),
      lastVerificationYearIndex: 0,
      lastVerificationDay: 100,
    };
    const state: FarmState = {
      ...run.state,
      ecosystemMarkets: {
        records: [record, { ...record, id: 'ECO-B' }],
      },
    };
    const first = tool(
      'settle_ecosystem_credits',
      state,
      { recordId: 'ECO-A' },
      context,
    );
    expect(first.code).toBe('OK');
    expect(
      ecosystemCreditsNavCents(
        first.state,
        run.catalog.ecosystemMarkets?.programs ?? [],
      ),
    ).toBe(0);
    expect(
      tool(
        'settle_ecosystem_credits',
        first.state,
        { recordId: 'ECO-B' },
        context,
      ).code,
    ).toBe('ALREADY_SETTLED');
  });

  test('CRP and ecosystem claims cannot stack on the same field-year', async () => {
    const run = await createRun({ seed: 'eco-crp-guard' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const context = { catalog: run.catalog, seed: run.seed };
    const crpState: FarmState = {
      ...run.state,
      programsState: {
        applications: [`crp:${field.parcelId}`],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    expect(
      tool(
        'enroll_ecosystem_market',
        crpState,
        { ...enrollArgs, fieldId: field.id },
        context,
      ),
    ).toMatchObject({
      code: 'PROGRAM_CONFLICT',
      data: { conflictsWith: `crp:${field.parcelId}` },
    });
    expect(
      tool(
        'enroll_ecosystem_market_season',
        crpState,
        { ...enrollArgs, fieldId: field.id },
        context,
      ).code,
    ).toBe('PROGRAM_CONFLICT');
    const { state, recordId } = await verifiedEcosystem('eco-crp-settle-guard');
    const withCrp: FarmState = {
      ...state,
      programsState: {
        applications: [
          ...(state.programsState?.applications ?? []),
          `crp:${field.parcelId}`,
        ],
        funds: state.programsState?.funds ?? {},
      },
    };
    expect(
      tool('settle_ecosystem_credits', withCrp, { recordId }, context).code,
    ).toBe('PROGRAM_CONFLICT');
  });

  test('Night auto-settlement cannot pay an ecosystem record under CRP', async () => {
    const { state, recordId } = await verifiedEcosystem('eco-crp-night-guard');
    const field = state.fields.find((candidate) => candidate.id === 'F-001');
    if (field === undefined) throw new TypeError('missing field');
    const cashBefore = state.finance.cashCents;
    const withCrp: FarmState = {
      ...state,
      programsState: {
        applications: [`crp:${field.parcelId}`],
        funds: state.programsState?.funds ?? {},
      },
      ecosystemMarkets: {
        ...state.ecosystemMarkets,
        records: (state.ecosystemMarkets?.records ?? []).map((candidate) =>
          candidate.id === recordId
            ? {
                ...candidate,
                endsYearIndex: state.clock.yearIndex,
                endsDay: state.clock.day,
              }
            : candidate,
        ),
      },
    };
    const after = expireEcosystemRecordsForState(withCrp, withCrp.clock);
    expect(after.finance.cashCents).toBe(cashBefore);
    const record = after.ecosystemMarkets?.records?.find(
      (candidate) => candidate.id === recordId,
    );
    expect(record?.status).toBe('expired');
    expect(record?.settledYearIndex).toBeUndefined();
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
