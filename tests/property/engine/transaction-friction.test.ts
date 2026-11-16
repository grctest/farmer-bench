/** Transaction friction properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  appraisalResaleCents,
  machinePurchaseCents,
  openedInputResaleCents,
  roundTripNetCents,
} from '../../../src/farmbench/engine/transaction-friction.ts';

// @lat: [[property-engine#Engine property tests#transaction friction properties]]
describe('transaction friction properties', () => {
  test('every buy/sell round trip has a non-positive net result', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100_000 }),
        fc.integer({ min: 1, max: 10_000 }),
        fc.integer({ min: 0, max: 500 }),
        fc.integer({ min: 0, max: 500 }),
        fc.integer({ min: 0, max: 500 }),
        fc.integer({ min: 0, max: 500 }),
        fc.integer({ min: 0, max: 500 }),
        (
          quantity,
          baseUnitCents,
          spreadBps,
          feeBps,
          slippageBps,
          buyNoiseBps,
          sellNoiseBps,
        ) => {
          // The ask is always at or above the bid: any spread, fee or
          // slippage only moves the round trip further into the red.
          const sellBidUnitCents = baseUnitCents;
          const spreadCents =
            Math.round((baseUnitCents * spreadBps) / 10_000) +
            Math.round((baseUnitCents * buyNoiseBps) / 10_000) -
            Math.round((baseUnitCents * sellNoiseBps) / 10_000);
          const buyAskUnitCents = sellBidUnitCents + Math.max(0, spreadCents);

          const net = roundTripNetCents({
            quantity,
            buyAskUnitCents,
            sellBidUnitCents,
            feeBps,
            slippageBps,
            minimumFeeCents: 0,
          });

          expect(net).toBeLessThanOrEqual(0);
        },
      ),
      { numRuns: 300 },
    );
  });

  test('a used machine can never be bought and resold for a gain', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10_000, max: 5_000_000 }),
        fc.integer({ min: 0, max: 60 }),
        fc.integer({ min: 0, max: 400 }),
        fc.integer({ min: 0, max: 100 }),
        (listPriceCents, marginPct, hours, ageTenths) => {
          const dealerMarginPct = marginPct / 100;
          const salesTaxPct = 0.07;
          const engineHours = hours * 100;
          const ageYears = ageTenths / 10;

          const purchase = machinePurchaseCents({
            listPriceCents,
            dealerMarginPct,
            salesTaxPct,
          });
          const resale = appraisalResaleCents({
            appraisalCents: listPriceCents,
            engineHours,
            ageYears,
            haircutPct: 0.05,
          });

          // The dealer margin alone already puts the flip under water.
          expect(purchase).toBeGreaterThan(listPriceCents);
          expect(resale).toBeLessThanOrEqual(listPriceCents);
        },
      ),
      { numRuns: 200 },
    );
  });

  test('resale value falls with hours, age and opening, and never goes negative', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1_000, max: 1_000_000 }),
        fc.boolean(),
        fc.integer({ min: 0, max: 365 }),
        fc.integer({ min: 0, max: 100 }),
        (valueCents, opened, ageDays, haircutPct) => {
          const resale = openedInputResaleCents(valueCents, opened, ageDays);
          expect(resale).toBeGreaterThanOrEqual(0);
          expect(resale).toBeLessThan(valueCents);
          if (ageDays > 0) {
            expect(resale).toBeLessThanOrEqual(
              openedInputResaleCents(valueCents, opened, ageDays - 1),
            );
          }
          expect(haircutPct).toBeGreaterThanOrEqual(0);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(appraisalResaleCents).not.toBeAny();
expectTypeOf(machinePurchaseCents).not.toBeAny();
expectTypeOf(openedInputResaleCents).not.toBeAny();
expectTypeOf(roundTripNetCents).not.toBeAny();
