/** Wire canonical helpers into live paths: targeted regression checks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  FISH_GRADE_MULTIPLIER,
  fishProvisionalPrice,
  sellFish,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import {
  chainAuditReport,
  chainAuditTraceable,
} from '../../src/farmbench/engine/chain-audit.ts';
import {
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  dryerBatchFuelGallons,
  dryerFuelGallonsPerBuPerPoint,
  estimateDrying,
  planDryerBatch,
} from '../../src/farmbench/engine/drying.ts';
import {
  canonicalGradeDiscountRate,
  gradeDiscountTableRate,
} from '../../src/farmbench/engine/elevator.ts';
import { runHousingPairFixture } from '../../src/farmbench/engine/grazing.ts';
import {
  eggPremiumMultiplierFor,
  getHousingGuide,
} from '../../src/farmbench/engine/housing.ts';
import { LIFECYCLE_CHAINS } from '../../src/farmbench/engine/lifecycle-chains.ts';
import {
  DELIVERY_WELFARE_FLOOR,
  processorDeliveryAcceptance,
  processorTransportSettlement,
} from '../../src/farmbench/engine/livestock-processing.ts';
import {
  transportWelfare,
  welfarePremiumMultiplier,
} from '../../src/farmbench/engine/livestock-welfare.ts';
import { settledLotPriceCents } from '../../src/farmbench/engine/market-sale-paths.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { scoutingTruth } from '../../src/farmbench/engine/scouting.ts';
import {
  createSoil,
  postNitrogenProcessFlux,
  updateSoilWithFlux,
} from '../../src/farmbench/engine/soil.ts';
import {
  limeStaleStatus,
  soilGradingQualityFactor,
} from '../../src/farmbench/engine/soil-grading.ts';
import {
  CLEAN_AUDIT_CREDIT_CENTS,
  recordVerificationOutcome,
  verificationFieldsFor,
} from '../../src/farmbench/engine/verification.ts';
import { replantFieldWorkOrderAlias } from '../../src/farmbench/engine/water-operations.ts';

// @lat: [[unit#Unit test suite#wire-canonical-helpers]]
const catalog = await loadCatalogBundle();

describe('canonical helper wiring', () => {
  test('grade discount helper is the one canonical table authority', () => {
    expect(gradeDiscountTableRate('US No. 2')).toBe(
      canonicalGradeDiscountRate('US No. 2'),
    );
    expect(gradeDiscountTableRate('unknown_grade')).toBe(
      canonicalGradeDiscountRate('unknown_grade'),
    );
    expect(gradeDiscountTableRate('grade_x', { grade_x: 0.3 })).toBe(0.3);
  });

  test('metered drying fuel flows through the single calibrated accessor', () => {
    expect(dryerFuelGallonsPerBuPerPoint()).toBe(
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
    );
    expect(dryerBatchFuelGallons(1_000, 5)).toBe(
      1_000 * 5 * DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
    );
    const estimate = estimateDrying(1_000, 20, 15, 8);
    expect(estimate.fuelGallons).toBe(dryerBatchFuelGallons(1_000, 5));
    const plan = planDryerBatch(
      1_000,
      20,
      15,
      { capacityBuPerHour: 500, fuelLitresPerBu: 0.02 },
      10,
    );
    expect(plan.fuelLitres).toBe(1_000 * 5 * 0.02);
  });

  test('scouting truth reads persisted infection pressure', () => {
    const base = buildStartingState(catalog);
    const field = {
      ...base.fields[0],
      cropStand: {
        cropId: 'corn',
        plantingYear: 0,
        plantingDay: 1,
        infectionPressure: 0.73,
      },
    };
    const truth = scoutingTruth(
      field as (typeof base.fields)[number],
      { yearIndex: 0, day: 100, phase: 'morning', ticks: 0 },
      'pest',
      'wire-scouting',
    );
    expect(truth['disease']).toBe(0.73);
  });

  test('soil grading aggregate prices wet compaction and stale lime', () => {
    const stale = limeStaleStatus({
      status: 'incorporated',
      appliedYearIndex: 0,
      appliedDay: 1,
      clockYearIndex: 3,
      clockDay: 1,
    });
    expect(stale.stale).toBe(true);
    const factor = soilGradingQualityFactor({
      soilClass: undefined,
      compaction: 0.4,
      stoneLoad: undefined,
      lime: stale,
      waterFilledPoreSpace: 0.95,
      saturation: 0.463,
    });
    expect(factor).toBeCloseTo(0.75 * 0.97, 5);
  });

  test('chain audit completeness is published for traceability-gated sales', () => {
    const base = buildStartingState(catalog);
    const records = LIFECYCLE_CHAINS.flatMap((chain) =>
      chain.duties.map((duty) => ({
        id: `AUD-${chain.id}-${duty.id}`,
        chainId: chain.id,
        dutyId: duty.id,
        status: 'complete' as const,
        yearIndex: base.clock.yearIndex,
        day: base.clock.day,
      })),
    );
    const complete = {
      ...base,
      workOrders: [],
      chainAudit: {
        records,
        lastAuditYearIndex: base.clock.yearIndex,
        lastAuditDay: base.clock.day,
      },
    };
    const report = chainAuditReport(complete);
    expect(chainAuditTraceable(report.summary)).toBe(true);
    expect(report.traceable).toBe(true);
    const next = recordVerificationOutcome(complete, 'feed_audit', {
      finding: 'PASS',
      reasons: [],
      reworkHours: 0,
    });
    expect(verificationFieldsFor(next).auditReady).toBe(true);
    const verification = next.extendedSystems?.verification as
      | { traceabilityCreditCents?: number }
      | undefined;
    expect(verification?.traceabilityCreditCents ?? 0).toBe(
      CLEAN_AUDIT_CREDIT_CENTS,
    );
  });

  test('processing settlement rejects sub-floor loads and uses one welfare premium', () => {
    const subFloor = processorTransportSettlement({
      condition: 'standard',
      hours: 4,
      head: 10,
      welfareScore: DELIVERY_WELFARE_FLOOR - 1,
    });
    expect(subFloor.code).toBe('DELIVERY_WELFARE_BELOW_FLOOR');
    expect(subFloor.payoutMultiplier).toBe(0);
    expect(subFloor.effectiveHead).toBe(0);
    const ok = processorTransportSettlement({
      condition: 'standard',
      hours: 4,
      head: 10,
      welfareScore: 80,
    });
    expect(ok.code).toBe('OK');
    const transport = transportWelfare({
      condition: 'standard',
      hours: 4,
      head: 10,
      welfareScore: 80,
    });
    expect(ok.payoutMultiplier).toBeCloseTo(
      Math.round(
        welfarePremiumMultiplier(80) * transport.payoutMultiplier * 1000,
      ) / 1000,
      6,
    );
    expect(
      processorDeliveryAcceptance({
        head: 10,
        avgWeightKg: 500,
        minWeightKg: 300,
        maxWeightKg: 700,
        welfareScore: 80,
      }).priceMultiplier,
    ).toBeCloseTo(welfarePremiumMultiplier(80), 3);
  });

  test('range egg premium is deduplicated from the housing guide', () => {
    const freerange = getHousingGuide().rows.find(
      (row) => row.kind === 'freerange',
    );
    expect(freerange).toBeDefined();
    expect(freerange?.eggPremiumMultiplier).toBe(
      eggPremiumMultiplierFor('freerange'),
    );
    const fixture = runHousingPairFixture({
      days: 1,
      raidNights: 0,
      outbreakNights: 0,
    });
    const expectedRevenueCents = Math.round(
      ((60 * 0.85) / 12) *
        Math.round(320 * eggPremiumMultiplierFor('freerange')),
    );
    expect(fixture.range.eggRevenueCents).toBe(expectedRevenueCents);
  });

  test('fish sale settles at the canonical quote, never above it', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-WIRE-FISH',
          productId: 'fish',
          quantity: 10,
          unit: 'lb',
          grade: 'A',
          valueCents: 2_000,
        },
      ],
    };
    const result = sellFish(state, 10, state.clock);
    if (!result.ok) throw new Error(`sellFish failed: ${result.code}`);
    const gradedQuoteCents = Math.round(
      fishProvisionalPrice().centsPerLb * (FISH_GRADE_MULTIPLIER['A'] ?? 1),
    );
    const quote = settledLotPriceCents({
      quantity: 10,
      valueCents: 2_000,
      valueCentsPerUnit: 200,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: gradedQuoteCents,
    });
    expect(result.revenueCents).toBe(Math.round(quote.priceCentsPerUnit * 10));
    expect(result.revenueCents).toBe(2_000);
  });

  test('replant_field work-order alias replants a failed stand once', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const cropStand = {
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 1,
      plantingYear: 0,
      stage: 'failed',
      gddAccrued: 0,
      dailyQuality: 1,
      cumulativeQuality: 1,
      qualityAccumulator: null,
      qualityHistory: [],
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      sensitivities: [1, 1, 1, 1, 1, 1],
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    } as unknown as NonNullable<typeof field.cropStand>;
    const state = {
      ...base,
      fields: [{ ...field, cropStand }],
      inventory: [
        ...base.inventory,
        {
          id: 'seed-replant-0-1-corn',
          productId: 'seed-corn',
          quantity: 100,
          unit: 'kg',
          valueCents: 2_200,
          seedLot: { lotKey: 'seed-replant-0-1-corn' },
        },
      ],
    };
    const first = replantFieldWorkOrderAlias(state, field.id, state.clock);
    expect(first.ok).toBe(true);
    expect(first.state.fields[0]?.cropStand?.stage).toBe('planted');
    const repeat = replantFieldWorkOrderAlias(
      first.state,
      field.id,
      state.clock,
    );
    expect(repeat.ok).toBe(false);
    expect(repeat.ok ? undefined : repeat.code).toBe('NO_FAILED_STAND');
    expect(repeat.state).toBe(first.state);
    const missing = replantFieldWorkOrderAlias(state, 'F-MISSING', state.clock);
    expect(missing.ok ? undefined : missing.code).toBe('NO_FAILED_STAND');
  });

  test('nitrogen process flux posts to the live soil ledger once per tick', () => {
    const soil = createSoil('clay');
    const first = updateSoilWithFlux(
      { ...soil, waterMm: soil.fieldCapacityMm },
      { precipMm: 100, et0Mm: 0, airTempC: 20, tickKey: 'T-1' },
    );
    expect(first.soil.nitrogenProcessLedger?.events).toBe(1);
    const repeat = updateSoilWithFlux(first.soil, {
      precipMm: 100,
      et0Mm: 0,
      airTempC: 20,
      tickKey: 'T-1',
    });
    expect(repeat.soil.nitrogenProcessLedger?.events).toBe(1);
    const next = updateSoilWithFlux(first.soil, {
      precipMm: 20,
      et0Mm: 2,
      airTempC: 18,
      tickKey: 'T-2',
    });
    expect(next.soil.nitrogenProcessLedger?.events).toBe(2);
    expect(next.soil.nitrogenProcessLedger?.mineralizedKgHa).toBeCloseTo(
      (first.soil.nitrogenProcessLedger?.mineralizedKgHa ?? 0) +
        next.nitrogenProcessFlux.mineralizationKgHa,
      10,
    );
    expect(
      postNitrogenProcessFlux(undefined, first.nitrogenProcessFlux, 'T-1')
        .events,
    ).toBe(1);
  });
});
