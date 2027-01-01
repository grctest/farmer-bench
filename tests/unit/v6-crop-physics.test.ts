import { describe, expect, it } from 'bun:test';
import {
  AGRONOMY_TICKS_PER_DAY,
  cropFullyCommittedForField,
  croppingFractionForField,
  WEED_CONTROL_FRESHNESS_DAYS,
  weededRecently,
} from '../../src/farmbench/engine/agronomy.ts';
import {
  cropRelevantBeneficialSuppression,
  cropRelevantPestIds,
} from '../../src/farmbench/engine/beneficials.ts';
import {
  SPRAY_DRIFT_EXPOSURE_FLOOR,
  SPRAY_WASHOFF_MAX_PCT,
  sprayComplaintMagnitude,
  sprayCoverageEfficacy,
  sprayDriftExposureFromGeometry,
  sprayPassGeometry,
  sprayRainWashoffFactor,
} from '../../src/farmbench/engine/crop-interventions.ts';
import { rootHoldingWindowStatus } from '../../src/farmbench/engine/crop-quality.ts';
import {
  combineLossAppliedOnOrder,
  harvestToInventory,
  hasCombineLossApplied,
  headerMismatchAtOrder,
} from '../../src/farmbench/engine/harvest.ts';
import { validatePastureAssignment } from '../../src/farmbench/engine/housing.ts';
import { authoritativeCreditedNRecommendation } from '../../src/farmbench/engine/nutrient-recommendations.ts';
import {
  kgToLotUnit,
  lotQuantityKg,
  pruneProcessedDays,
} from '../../src/farmbench/engine/postharvest.ts';
import {
  advanceWeedSeedbank,
  downforceWetnessForField,
  isTrafficable,
  type SoilState,
  seedbedWetnessForField,
  soilTrafficabilityReason,
} from '../../src/farmbench/engine/soil.ts';
import {
  LIME_STALE_DAYS,
  limeStaleStatus,
} from '../../src/farmbench/engine/soil-grading.ts';
import { residueTestFromLot } from '../../src/farmbench/engine/sprayer-hygiene.ts';
import {
  remainingSeasonGddForDay,
  seededFrostRiskForDay,
} from '../../src/farmbench/engine/varieties.ts';
import { wildlifeControlSuppressionForSpecies } from '../../src/farmbench/engine/wildlife.ts';
import {
  isBlockingLabelReason,
  STRICT_BLOCKING_LABEL_REASONS,
} from '../../src/farmbench/tools/work-order-label-checks.ts';

// @lat: [[unit#Unit test suite#v6-crop-physics]]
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
    expect(weededRecently(orders, 'F-001', { ticks: 100 + freshTicks })).toBe(
      true,
    );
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
      staleAfterDays: 200,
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
    const clock = {
      yearIndex: 0,
      day: 10,
      ticks: 0,
      phase: 'morning' as const,
    };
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
      { yearIndex: 0, day: 365, ticks: 0, phase: 'night' },
    );
    expect(pruned).toEqual({ '0:360': { A: 7 } });
  });

  it('keeps one tonne authority across postharvest and root capacity', () => {
    // `t` is a metric tonne here as in the root-capacity table, while
    // `short_ton` keeps its 2,000-lb meaning.
    expect(lotQuantityKg('t', 'corn', 1)).toBe(1000);
    expect(kgToLotUnit(1000, 't', 'corn')).toBe(1);
    expect(lotQuantityKg('short_ton', 'corn', 1)).toBeCloseTo(907.18474, 4);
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
    const clock = { yearIndex: 0, day: 365, ticks: 0, phase: 'night' as const };
    const status = rootHoldingWindowStatus(
      {
        id: 'L-root',
        productId: 'potato',
        unit: 'cwt',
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

  it('uses one pasture-assignment validator for the field-work assign branch', () => {
    const state = {
      fields: [{ id: 'F-001', acres: 100, soil: baseSoil }],
    };
    expect(validatePastureAssignment(state as never, 'F-001', 5).ok).toBe(true);
    expect(validatePastureAssignment(state as never, 'F-001', 101).code).toBe(
      'CAPACITY_EXCEEDED',
    );
    expect(validatePastureAssignment(state as never, 'F-999', 1).code).toBe(
      'UNKNOWN_ID',
    );
  });

  it('removes only enrolled acres from crop development', () => {
    const field = {
      id: 'F-001',
      acres: 100,
      enrolledAcres: 5,
      enterpriseUse: 'conservation_easement',
      soil: baseSoil,
    };
    expect(croppingFractionForField(field as never)).toBeCloseTo(0.95, 8);
    expect(cropFullyCommittedForField(field as never)).toBe(false);
    expect(
      cropFullyCommittedForField({
        ...field,
        enrolledAcres: 100,
      } as never),
    ).toBe(true);
  });

  it('gates wildlife damage through working, target-specific controls', () => {
    const clock = {
      yearIndex: 0,
      day: 10,
      ticks: 0,
      phase: 'morning' as const,
    };
    const field = {
      id: 'F-001',
      wildlife: {
        controls: [
          {
            id: 'WC-1',
            controlId: 'deer_fence',
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
        observations: [],
      },
    };
    const suppression = wildlifeControlSuppressionForSpecies(
      field as never,
      'deer',
      clock,
    );
    expect(suppression).toBeLessThan(1);
    expect(
      wildlifeControlSuppressionForSpecies(field as never, 'rabbit', clock),
    ).toBe(1);
    expect(
      wildlifeControlSuppressionForSpecies(
        {
          ...field,
          wildlife: {
            ...field.wildlife,
            controls: [
              {
                id: 'WC-old',
                controlId: 'deer_fence',
                installedYearIndex: 0,
                installedDay: 1,
              },
            ],
          },
        } as never,
        'deer',
        { ...clock, day: 400 },
      ),
    ).toBe(1);
  });

  it('exposes field-based adapters for live-WFPS order decisions', () => {
    expect(seedbedWetnessForField({ soil: baseSoil })).toBe(1);
    expect(downforceWetnessForField({ soil: baseSoil })).toBeGreaterThan(0);
    expect(
      seedbedWetnessForField({ soil: { ...baseSoil, waterMm: 390 } }),
    ).toBeLessThan(1);
  });

  it('reads the single combine-loss marker from an order effect too', () => {
    expect(combineLossAppliedOnOrder({ effectData: {} })).toBe(false);
    expect(
      combineLossAppliedOnOrder({
        effectData: { combineLossApplied: true },
      }),
    ).toBe(true);
  });
});

describe('E16 spray geometry authority and washoff', () => {
  it('derives one deterministic seeded geometry authority', () => {
    const first = sprayPassGeometry({
      seed: 'e16-authority',
      fieldId: 'F-001',
      day: 120,
      baseBufferM: 10,
    });
    const second = sprayPassGeometry({
      seed: 'e16-authority',
      fieldId: 'F-001',
      day: 120,
      baseBufferM: 10,
    });
    expect(first).toEqual(second);
    expect(first.bufferM).toBeGreaterThanOrEqual(10);
    expect(Number.isFinite(first.windMs)).toBe(true);
    expect(Number.isFinite(first.windDirectionDeg)).toBe(true);
    expect(Number.isFinite(first.sourceM.xM)).toBe(true);
  });

  it('gates exposure on downwind geometry, not a label or dose', () => {
    // Meteorological wind direction is the "from" bearing: wind from the west
    // (270) blows east, so the +x target is downwind and the -x target upwind.
    const geometry = {
      windMs: 8,
      windDirectionDeg: 270,
      bufferM: 10,
      sourceM: { xM: 0, yM: 0 },
    };
    const downwind = sprayDriftExposureFromGeometry({
      geometry,
      targetM: { xM: 500, yM: 0 },
    });
    const upwind = sprayDriftExposureFromGeometry({
      geometry,
      targetM: { xM: -500, yM: 0 },
    });
    expect(downwind).toBeGreaterThan(SPRAY_DRIFT_EXPOSURE_FLOOR);
    expect(upwind).toBe(0);
  });

  it('graduates the breach/complaint magnitude with exposure and bounds it', () => {
    expect(sprayComplaintMagnitude(0)).toBe(0.5);
    expect(sprayComplaintMagnitude(1)).toBe(1.5);
    expect(sprayComplaintMagnitude(4)).toBe(1.5);
    expect(sprayComplaintMagnitude(0.8)).toBeGreaterThan(
      sprayComplaintMagnitude(0.2),
    );
  });

  it('washes off only seeded rain inside the rainfast window, bounded', () => {
    let wet:
      | { readonly seed: string; readonly day: number; readonly factor: number }
      | undefined;
    search: for (let day = 1; day <= 180 && wet === undefined; day += 1) {
      for (let index = 1; index <= 60; index += 1) {
        const seed = String(index);
        const factor = sprayRainWashoffFactor({
          seed,
          fieldId: 'F-001',
          day,
          rainfastHours: 12,
        });
        if (factor > 0) {
          wet = { seed, day, factor };
          break search;
        }
      }
    }
    expect(wet).toBeDefined();
    if (wet === undefined) return;
    expect(wet.factor).toBeLessThanOrEqual(SPRAY_WASHOFF_MAX_PCT);
    expect(
      sprayRainWashoffFactor({
        seed: wet.seed,
        fieldId: 'F-001',
        day: wet.day,
        rainfastHours: 0,
      }),
    ).toBe(0);
    expect(
      sprayRainWashoffFactor({
        seed: wet.seed,
        fieldId: 'F-001',
        day: wet.day,
        rainfastHours: 12,
      }),
    ).toBe(wet.factor);
  });

  it('applies bounded washoff to coverage without changing the drift path', () => {
    const dry = sprayCoverageEfficacy({
      baseEfficacy: 0.9,
      setupFactor: 1,
      driftFactor: 0,
    });
    const streaky = sprayCoverageEfficacy({
      baseEfficacy: 0.9,
      setupFactor: 1,
      driftFactor: 0.5,
    });
    expect(streaky).toBe(0.825);
    const washed = sprayCoverageEfficacy({
      baseEfficacy: 0.9,
      setupFactor: 1,
      driftFactor: 0,
      washoffFactor: 0.3,
    });
    expect(washed).toBe(0.63);
    expect(washed).toBeLessThan(dry);
    expect(
      sprayCoverageEfficacy({
        baseEfficacy: 0.9,
        setupFactor: 1,
        washoffFactor: 1,
      }),
    ).toBe(0);
  });
});
