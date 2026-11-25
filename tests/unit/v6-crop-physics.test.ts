import { describe, expect, it } from 'bun:test';
import { advanceWeedSeedbank, isTrafficable, soilTrafficabilityReason, type SoilState } from '../../src/farmbench/engine/soil.ts';
import {
  AGRONOMY_TICKS_PER_DAY,
  WEED_CONTROL_FRESHNESS_DAYS,
  weededRecently,
} from '../../src/farmbench/engine/agronomy.ts';
import {
  LIME_STALE_DAYS,
  limeStaleStatus,
} from '../../src/farmbench/engine/soil-grading.ts';
import {
  cropRelevantBeneficialSuppression,
  cropRelevantPestIds,
} from '../../src/farmbench/engine/beneficials.ts';
import {
  remainingSeasonGddForDay,
  seededFrostRiskForDay,
} from '../../src/farmbench/engine/varieties.ts';
import {
  kgToLotUnit,
  lotQuantityKg,
  pruneProcessedDays,
} from '../../src/farmbench/engine/postharvest.ts';
import {
  hasCombineLossApplied,
  harvestToInventory,
  headerMismatchAtOrder,
} from '../../src/farmbench/engine/harvest.ts';
import { residueTestFromLot } from '../../src/farmbench/engine/sprayer-hygiene.ts';
import {
  isBlockingLabelReason,
  STRICT_BLOCKING_LABEL_REASONS,
} from '../../src/farmbench/tools/work-order-label-checks.ts';
import { rootHoldingWindowStatus } from '../../src/farmbench/engine/crop-quality.ts';
import { authoritativeCreditedNRecommendation } from '../../src/farmbench/engine/nutrient-recommendations.ts';

const baseSoil: SoilState = {
  texture: 'loam',
  organicMatterPct: 3,
  waterMm: 150,
  fieldCapacityMm: 250,
  wiltingPointMm: 100,
  temperatureC: 12,
  nitrogenKgHa: 50,
  activeOrganicNitrogenKgHa: 1000,
  nitrateNitrogenKgHa: 20,
  ammoniumNitrogenKgHa: 5,
  bulkDensityGcm3: 1.35,
  saturation: 0.4,
  phosphorusKgHa: 30,
  potassiumKgHa: 150,
  ph: 6.5,
};

describe('V6 crop physics remediation', () => {
  it('grows the weed seedbank per day rather than per tick', () => {
    const oneDay = advanceWeedSeedbank({
      current: 0.2,
      escaped: true,
      controlled: false,
      coverCrop: false,
      days: 1,
    });
    const oneTick = advanceWeedSeedbank({
      current: 0.2,
      escaped: true,
      controlled: false,
      coverCrop: false,
      days: 1 / AGRONOMY_TICKS_PER_DAY,
    });
    expect(oneDay - 0.2).toBeCloseTo(0.06, 8);
    expect(oneTick - 0.2).toBeCloseTo(0.015, 8);
    expect(() =>
      advanceWeedSeedbank({
        current: 0.2,
        escaped: true,
        controlled: false,
        coverCrop: false,
        days: -1,
      }),
    ).toThrow();
  });

  it('treats a weed pass as fresh only inside its completed-clock window', () => {
    const orders = [
      {
        fieldId: 'F-001',
        operation: 'weed',
        status: 'complete',
        lastProgressTick: 100,
      },
    ];
    const freshTicks = WEED_CONTROL_FRESHNESS_DAYS * AGRONOMY_TICKS_PER_DAY;
    expect(weededRecently(orders, 'F-001', { ticks: 100 })).toBe(true);
    expect(weededRecently(orders, 'F-001', { ticks: 100 + freshTicks })).toBe(true);
    expect(
      weededRecently(orders, 'F-001', { ticks: 100 + freshTicks + 1 }),
    ).toBe(false);
    expect(weededRecently(orders, 'F-002', { ticks: 100 })).toBe(false);
  });

  it('recomputes trafficability from live WFPS', () => {
    const soaked = { ...baseSoil, waterMm: 390 };
    expect(soilTrafficabilityReason(soaked)).toBe('saturated');
    expect(isTrafficable(soaked)).toBe(false);
    expect(isTrafficable(baseSoil)).toBe(true);
    expect(soilTrafficabilityReason({ ...baseSoil, temperatureC: 0 })).toBe(
      'frozen',
    );
  });

  it('keeps lime staleness reachable in-horizon and discloses the three-season rule', () => {
    const withinHorizon = limeStaleStatus({
      status: 'applied',
      appliedYearIndex: 0,
      appliedDay: 1,
      clockYearIndex: 0,
      clockDay: 300,
    });
    expect(withinHorizon.stale).toBe(true);
    expect(withinHorizon.paybackBeyondHorizon).toBe(false);
    const beyond = limeStaleStatus({
      status: 'applied',
      appliedYearIndex: 0,
      appliedDay: 1,
      clockYearIndex: 0,
      clockDay: 100,
      staleAfterDays: LIME_STALE_DAYS,
    });
    expect(beyond.paybackBeyondHorizon).toBe(true);
    expect(beyond.disclosure).toContain('PAYBACK_BEYOND_HORIZON');
  });

  it('suppresses only crop-relevant beneficial guilds', () => {
    expect(cropRelevantPestIds('soybean')).toContain('soybean_aphid');
    expect(cropRelevantPestIds('soybean')).not.toContain('corn_rootworm');
    const clock = { yearIndex: 0, day: 10, tick: 0, phase: 'morning' as const };
    const field = {
      id: 'F-001',
      beneficials: [
        {
          id: 'B-1',
          beneficialId: 'lady_beetle' as const,
          releasedYearIndex: 0,
          releasedDay: 1,
          untilDay: 30,
        },
      ],
    };
    expect(
      cropRelevantBeneficialSuppression(field as never, 'soybean', clock),
    ).toBeLessThan(1);
    expect(
      cropRelevantBeneficialSuppression(field as never, 'winter_wheat', clock),
    ).toBe(1);
  });

  it('publishes one season-GDD path and a finite seeded frost risk', () => {
    expect(remainingSeasonGddForDay(365)).toBe(0);
    expect(remainingSeasonGddForDay(355)).toBe(120);
    const risk = seededFrostRiskForDay('1', 100);
    expect(Number.isFinite(risk)).toBe(true);
    expect(risk).toBeGreaterThanOrEqual(0);
    expect(risk).toBeLessThanOrEqual(1);
  });

  it('converts native harvest units before postharvest capacity math', () => {
    expect(lotQuantityKg('lb', 'pumpkin', 100)).toBeCloseTo(45.3592, 3);
    expect(lotQuantityKg('bu', 'corn', 100)).toBeCloseTo(2540.116, 2);
    expect(lotQuantityKg('flurg', 'pumpkin', 100)).toBeUndefined();
    expect(lotQuantityKg('bu', 'pumpkin', 100)).toBeUndefined();
    expect(kgToLotUnit(45.3592, 'lb', 'pumpkin')).toBe(100);
    expect(kgToLotUnit(45.3592, 'flurg', 'pumpkin')).toBeUndefined();
    const pruned = pruneProcessedDays(
      { '0:1': { A: 5 }, '0:360': { A: 7 } },
      { yearIndex: 0, day: 365, tick: 0, phase: 'night' },
    );
    expect(pruned).toEqual({ '0:360': { A: 7 } });
  });

  it('writes the combine-loss marker exactly once and checks headers at order creation', () => {
    const lot = harvestToInventory({
      id: 'L-WO-1',
      cropId: 'corn',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 500,
      combineLossApplied: true,
    });
    expect(hasCombineLossApplied(lot)).toBe(true);
    expect(hasCombineLossApplied({ ...lot, combineLossApplied: false })).toBe(
      false,
    );
    expect(
      headerMismatchAtOrder({
        requestedHeaderId: 'corn_head',
        machineHeaderId: 'small_grain_head',
        compatibleHeaderIds: ['corn_head'],
      })?.code,
    ).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(
      headerMismatchAtOrder({
        requestedHeaderId: 'corn_head',
        machineHeaderId: 'corn_head',
        compatibleHeaderIds: ['corn_head'],
      }),
    ).toBeUndefined();
  });

  it('derives a repeatable residue test from lot id and seed', () => {
    const first = residueTestFromLot('L-WO-7', '1', 100);
    const second = residueTestFromLot('L-WO-7', '1', 100);
    expect(first).toEqual(second);
    expect(residueTestFromLot('L-WO-8', '1', 100).detected).toBe(
      residueTestFromLot('L-WO-8', '1', 100).detected,
    );
  });

  it('extends the label blocking set only under strict policy', () => {
    expect(isBlockingLabelReason('PHI')).toBe(true);
    expect(isBlockingLabelReason('STAGE_CUTOFF')).toBe(false);
    expect(isBlockingLabelReason('STAGE_CUTOFF', true)).toBe(true);
    expect(STRICT_BLOCKING_LABEL_REASONS.has('ANNUAL_RATE')).toBe(true);
  });

  it('reports root holding windows and an authoritative credited N rate', () => {
    const clock = { yearIndex: 0, day: 365, tick: 0, phase: 'night' as const };
    const status = rootHoldingWindowStatus(
      {
        id: 'L-root',
        productId: 'potato',
        unit: 'lb',
        quantity: 100,
        valueCents: 1000,
        storageQuality: {
          cropId: 'potato',
          storability: 0.9,
          storedYearIndex: 0,
          storedDay: 1,
        },
      } as never,
      clock,
    );
    expect(status.exceeded).toBe(true);
    expect(status.elapsedDays).toBe(364);
    const n = authoritativeCreditedNRecommendation({
      previousCropId: 'soybean',
      soilNitrateLbNPerAcre: 20,
    } as never);
    expect(Number.isFinite(n.rateLbNPerAcre)).toBe(true);
    expect(n.rateLbNPerAcre).toBeGreaterThan(0);
  });
});
