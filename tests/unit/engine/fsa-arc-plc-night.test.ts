/** FSA ARC/PLC Night posting: election, acreage spot check, payment, haircut. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  FSA_CALIBRATED_REFERENCE_CENTS,
  fsaNetPaymentCents,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  arcPaymentCents,
  fsaReceivableValuation,
  plcPaymentCents,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Runs one finance Night against a crafted clock. */
function nightTick(state: FarmState, day: number, yearIndex = 0): FarmState {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    yearIndex,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return createFinanceSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: 'fsa-night-harness' },
  );
}

// @lat: [[unit-engine#Engine unit tests#FSA ARC/PLC Night posting]]
describe('FSA ARC/PLC Night posting', () => {
  test('posts PLC on day 215 with election, report and a clean spot check', async () => {
    const run = await createRun({ seed: 'fsa-plc-night' });
    const session = createSession(run);
    const elected = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 40 },
    });
    expect(elected.code).toBe('OK');
    const closed = await invokeTool(session, 'close_program_documents', {
      programId: 'arc_plc',
      requiredDocuments: ['proof_of_loss'],
      documents: ['proof_of_loss'],
    });
    expect(closed.code).toBe('OK');
    // Filed acres match the planted stand so the spot check passes; market
    // spot below the calibrated reference so PLC pays on 85% of base acres.
    const withMarket: FarmState = {
      ...session.run.state,
      fields: session.run.state.fields.map((field) => ({
        ...field,
        cropStand: createCropStand({
          cropId: 'corn',
          baseTempC: 10,
          gddTarget: 1425,
          plantingDay: 100,
          plantingYear: 0,
          populationFactor: 1,
          seedQuality: 1,
          soilClassMultiplier: 1,
          plantingFitness: 1,
          yieldPotentialPerAcre: 200,
          yieldUnit: 'bu',
          valuation: {
            kind: 'annual',
            referencePriceCentsPerUnit: 460,
            harvestCostCentsPerUnit: 92,
            expectedCutsPerYear: 1,
            standLifeYears: 1,
            establishmentCostCentsPerAcre: 0,
          },
        }),
      })),
      market: { pricesCents: { corn: 300 } },
    };
    const govBefore = accountBalanceCents(withMarket.ledger, 'gov_payments');
    const next = nightTick(withMarket, 215);
    const expected = fsaNetPaymentCents(
      plcPaymentCents({
        baseAcres: session.run.state.programs.baseAcres['corn'] ?? 20,
        paymentYieldBuPerAcre: session.run.state.programs.aph['corn'] ?? 180,
        referencePriceCentsPerBu: FSA_CALIBRATED_REFERENCE_CENTS.corn,
        effectivePriceCentsPerBu: 300,
      }),
    );
    expect(expected).toBeGreaterThan(0);
    expect(accountBalanceCents(next.ledger, 'gov_payments')).toBe(
      govBefore + expected,
    );
    expect(next.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      true,
    );
    // Exactly once per year.
    const again = nightTick(next, 215);
    expect(accountBalanceCents(again.ledger, 'gov_payments')).toBe(
      govBefore + expected,
    );
  });

  test('withholds payment when the spot check fails', async () => {
    const run = await createRun({ seed: 'fsa-spot-fail' });
    const session = createSession(run);
    await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 500 },
    });
    const next = nightTick(session.run.state, 215);
    expect(
      next.notices.some(
        (notice) => notice.code === 'ACREAGE_SPOT_CHECK_FAILED',
      ),
    ).toBe(true);
    expect(accountBalanceCents(next.ledger, 'gov_payments')).toBe(
      accountBalanceCents(session.run.state.ledger, 'gov_payments'),
    );
  });

  test('stays quiet without an election', async () => {
    const run = await createRun({ seed: 'fsa-quiet' });
    const govBefore = accountBalanceCents(run.state.ledger, 'gov_payments');
    const next = nightTick(run.state, 215);
    expect(accountBalanceCents(next.ledger, 'gov_payments')).toBe(govBefore);
  });

  test('receivable valuation haircut is zero on the due day', () => {
    const valuation = fsaReceivableValuation(100_000, 0, 215, 0);
    expect(valuation).toMatchObject({
      grossCents: 100_000,
      haircutCents: 0,
    });
    const early = fsaReceivableValuation(100_000, 0, 100, 0);
    expect(early.haircutCents).toBe(10_000);
    expect(
      arcPaymentCents({
        baseAcres: 20,
        benchmarkRevenueCentsPerAcre: 100_000,
        actualRevenueCentsPerAcre: 50_000,
      }),
    ).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(arcPaymentCents).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(fsaReceivableValuation).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(plcPaymentCents).not.toBeAny();
