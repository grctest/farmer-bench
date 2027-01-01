/** Parcel buy/sell, rent/lease and grazing tools from Plan 29 batch 6. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  CROP_SHARE_FIFTY_FIFTY_PCT,
  cropShareFiftyFiftyCents,
  DRAINAGE_ASSESSMENT_CENTS_PER_ACRE,
  drainageAssessmentCents,
  flexLeaseRentWithTriggerCents,
  grazingLeaseCents,
  PARCEL_CLOSING_COST_PCT,
  PRACTICE_PREMIUM_CENTS_PER_ACRE,
  parcelCapitalGainCents,
  parcelClosingCostsCents,
  practicePremiumCentsPerAcre,
  SEED_PRODUCTION_PREMIUM_PCT,
  seedProductionContractCents,
} from '../../../src/farmbench/engine/parcel-transfers.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#parcel buy/sell and grazing leases (Plan 29 batch 6)]]
describe('parcel buy/sell and grazing leases (Plan 29 batch 6)', () => {
  test('buying closes at market value and selling reports capital gains', () => {
    expect(PARCEL_CLOSING_COST_PCT).toBe(2);
    expect(parcelClosingCostsCents(1_000_000)).toBe(20_000);
    expect(parcelCapitalGainCents(1_200_000, 1_000_000)).toBe(200_000);
    expect(parcelCapitalGainCents(900_000, 1_000_000)).toBe(0);
  });

  test('flex leases add a bonus above the trigger and crop-share splits 50/50', () => {
    expect(
      flexLeaseRentWithTriggerCents({
        baseRentCents: 100_000,
        revenueCents: 150_000,
        triggerCents: 120_000,
        bonusSharePct: 50,
      }),
    ).toBe(115_000);
    expect(
      flexLeaseRentWithTriggerCents({
        baseRentCents: 100_000,
        revenueCents: 100_000,
        triggerCents: 120_000,
        bonusSharePct: 50,
      }),
    ).toBe(100_000);
    expect(CROP_SHARE_FIFTY_FIFTY_PCT).toBe(50);
    expect(
      cropShareFiftyFiftyCents({
        revenueCents: 200_000,
        seedCents: 20_000,
        fertilizerCents: 30_000,
        chemicalCents: 10_000,
        dryingCents: 0,
      }),
    ).toEqual({ landlordCents: 70_000, tenantCents: 70_000 });
  });

  test('grazing prices per acre or per AUM, plus drainage and practice premiums', () => {
    expect(grazingLeaseCents({ acres: 40, rateCentsPerAcre: 5_000 })).toBe(
      200_000,
    );
    expect(
      grazingLeaseCents({ animalUnitMonths: 20, rateCentsPerAum: 3_000 }),
    ).toBe(60_000);
    expect(() =>
      grazingLeaseCents({ acres: 40, rateCentsPerAum: 3_000 }),
    ).toThrow(RangeError);
    expect(DRAINAGE_ASSESSMENT_CENTS_PER_ACRE).toEqual({ min: 500, max: 2500 });
    expect(drainageAssessmentCents(40)).toBe(60_000);
    expect(() => drainageAssessmentCents(40, 100)).toThrow(RangeError);
    expect(PRACTICE_PREMIUM_CENTS_PER_ACRE).toEqual({ min: 1000, max: 2000 });
    expect(practicePremiumCentsPerAcre()).toBe(1500);
    expect(SEED_PRODUCTION_PREMIUM_PCT).toEqual({ min: 15, max: 25 });
    expect(seedProductionContractCents(100_000)).toBe(120_000);
  });

  test('sell_land removes owned parcels and lease_pasture records grazing terms', async () => {
    const run = await createRun({ seed: 'parcel-transfers-test' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        finance: { ...run.state.finance, cashCents: 50_000_000 },
        land: {
          parcels: [
            {
              parcelId: 'P-OWNED',
              acres: 40,
              soilClass: 'B',
              tenure: 'owned',
              annualRentCents: null,
              marketValueCents: 9_000_000,
            },
          ],
        },
        fields: [
          {
            id: 'F-900',
            parcelId: 'P-OWNED',
            acres: 40,
            widthM: 100,
            lengthM: 100,
            soilClass: 'B',
            trafficable: true,
            gddAccrued: 0,
            soil: run.state.fields[0]?.soil ?? createSoil('loam'),
          },
        ],
      },
    });
    const sold = await invokeTool(session, 'sell_land', {
      parcel_id: 'P-OWNED',
      cost_basis_cents: 8_000_000,
    });
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      parcelId: 'P-OWNED',
      acres: 40,
      salePriceCents: 9_000_000,
      priceSource: 'engine_quote',
      // The caller's cost_basis_cents is ignored: basis is the recorded
      // parcel value, so the gain is zero and closing costs come off the top.
      costBasisCents: 9_000_000,
      basisSource: 'parcel_state',
      capitalGainCents: 0,
      closingCostsCents: 180_000,
      netCashCents: 8_820_000,
      ignoredArgs: expect.arrayContaining(['cost_basis_cents']),
      callerPricing: {
        status: 'ignored',
        reason:
          'caller pricing not accepted; engine quote and recorded basis used',
      },
    });
    expect(
      session.run.state.land.parcels.some(
        (parcel) => parcel.parcelId === 'P-OWNED',
      ),
    ).toBe(false);
    const grazed = await invokeTool(session, 'lease_pasture', {
      acres: 40,
      rate_cents_per_acre: 5_000,
    });
    expect(grazed.code).toBe('OK');
    expect(grazed.data).toMatchObject({
      annualRentCents: 980_000,
      basis: 'per_acre',
      acres: 40,
      ignoredArgs: ['rateCentsPerAcre'],
    });
  });
});

expectTypeOf(parcelCapitalGainCents).not.toBeAny();
expectTypeOf(flexLeaseRentWithTriggerCents).not.toBeAny();
