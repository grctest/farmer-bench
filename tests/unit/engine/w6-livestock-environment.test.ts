/** W6: livestock environmental seams wired into the live tick and tools. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advanceReproductionNight } from '../../../src/farmbench/engine/advanced-reproduction.ts';
import { nextTankTempC } from '../../../src/farmbench/engine/dairy-operations.ts';
import {
  evaluateDisasterAid,
  recordAidFiling,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import {
  droughtForageFactor,
  paddockWaterShare,
  WINTER_BEDDING_MULTIPLIER,
  winterRationForHousing,
} from '../../../src/farmbench/engine/grazing.ts';
import {
  COLD_DANGER_WINDCHILL_C,
  coldStressIndex,
  HEAT_DANGER_THI,
  heatStressDanger,
  heatStressIndex,
  stressIsDangerous,
} from '../../../src/farmbench/engine/livestock-depth.ts';
import {
  footbathOrdinalFor,
  herdDiscipline,
  recordFootbath,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { processorPickupFromSale } from '../../../src/farmbench/engine/livestock-processing.ts';
import { conceptionProbability } from '../../../src/farmbench/engine/livestock-ration.ts';
import { claimNoticeMet } from '../../../src/farmbench/engine/non-crop-insurance.ts';
import {
  DISPOSAL_METHODS,
  predationIntroductionMultiplier,
  predationRiskView,
} from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Livestock environmental seams]]
describe('W6 livestock environmental seams', () => {
  test('thermal indices are calibrated and agree with the live bands', () => {
    expect(heatStressIndex(32, 50)).toBeGreaterThanOrEqual(HEAT_DANGER_THI);
    expect(stressIsDangerous(heatStressIndex(32, 50), 'heat', 50)).toBe(true);
    expect(stressIsDangerous(heatStressIndex(20, 50), 'heat', 50)).toBe(false);
    expect(coldStressIndex(-10, 0)).toBe(-10);
    expect(coldStressIndex(-10, 12)).toBeLessThan(COLD_DANGER_WINDCHILL_C);
    expect(stressIsDangerous(coldStressIndex(-10, 12), 'cold')).toBe(true);
    expect(stressIsDangerous(coldStressIndex(-10, 0), 'cold')).toBe(false);
  });

  test('heat danger uses one humidity-aware rule (F-1/F-7)', () => {
    for (const rh of [20, 30, 50, 70, 90]) {
      expect(
        stressIsDangerous(heatStressIndex(32, rh), 'heat', rh),
        `rh ${rh}`,
      ).toBe(heatStressDanger(32, rh));
    }
    // Rounding must not trip the warning below the tick's 32 C band.
    expect(heatStressDanger(31.4, 55.2)).toBe(false);
    expect(heatStressDanger(32, 55.2)).toBe(true);
  });

  test('ambient heat warms a healthy cooler tank; a serviced cooler holds target', () => {
    expect(
      nextTankTempC(3, { coolerFailure: false, ambientC: 35 }),
    ).toBeGreaterThan(4);
    expect(
      nextTankTempC(3, {
        coolerFailure: false,
        ambientC: 35,
        coolerCapacityCPerTick: 4.1,
      }),
    ).toBe(3);
    expect(nextTankTempC(3, { coolerFailure: true })).toBe(6);
  });

  test('winter bedding peak is consumed by the live winter ration', () => {
    const winter = winterRationForHousing({
      speciesId: 'sheep',
      housing: 'confined',
      cropYearDay: 350,
      tMinC: -4,
    });
    expect(winter.beddingKgPerHeadDay).toBeCloseTo(
      0.5 * WINTER_BEDDING_MULTIPLIER,
    );
    const summer = winterRationForHousing({
      speciesId: 'sheep',
      housing: 'confined',
      cropYearDay: 150,
      tMinC: 14,
    });
    expect(summer.beddingKgPerHeadDay).toBeLessThan(winter.beddingKgPerHeadDay);
  });

  test('footbath stamp clears the wet-month lameness penalty for 21 days', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const stamped = recordFootbath(herd, {
      yearIndex: 0,
      day: 95,
      phase: 'night',
      ticks: 0,
    });
    expect(footbathOrdinalFor(stamped)).toBe(95);
    expect(footbathOrdinalFor(herd)).toBeNull();
  });

  test('newborn cold-wet loss is default-on without a shelter seam', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const input = {
      seed: 'w6-cold-wet',
      day: 1,
      yearIndex: 0,
      phase: 'night',
      night: true,
      clockOrdinal: 1,
      calved: false,
      calvedSwine: false,
    };
    const open = herdDiscipline(
      {
        ...herd,
        speciesId: 'sheep',
        head: 40,
        daysSinceBirth: 2,
        shelterKind: 'open',
      },
      input,
    );
    const barn = herdDiscipline(
      {
        ...herd,
        speciesId: 'sheep',
        head: 40,
        daysSinceBirth: 2,
        shelterKind: 'barn',
      },
      input,
    );
    expect(open.headLost).toBeGreaterThan(0);
    expect(barn.headLost).toBe(0);
  });

  test('paddock water share scales grazing and drought withers regrowth', () => {
    expect(paddockWaterShare({ tMinC: -10, waterHeated: false })).toBeLessThan(
      paddockWaterShare({ tMinC: -10, waterHeated: true }),
    );
    expect(droughtForageFactor(true)).toBeLessThan(droughtForageFactor(false));
  });

  test('disaster-aid filings anchor acres and documents, and payout stays in-year', () => {
    const base = buildStartingState(catalog);
    const withEvent: FarmState = {
      ...base,
      clock: { ...base.clock, day: 120, ticks: 480 },
      events: [
        {
          id: 'EVT-DROUGHT',
          eventId: 'drought',
          name: 'Drought',
          day: 100,
          yearIndex: base.clock.yearIndex,
          phase: 'night',
          startTick: 0,
          expiresAtTick: 1000,
          severity: 'medium',
          affectedSystems: [],
        },
      ],
    };
    const withFiling = recordAidFiling(withEvent, {
      eventId: 'drought',
      yearIndex: base.clock.yearIndex,
      lossDay: 100,
      acres: 20,
      documents: ['feed_inventory', 'pasture_records', 'loss_evidence'],
    });
    const decided = evaluateDisasterAid(
      withFiling,
      {
        kind: 'feed',
        eventId: 'drought',
        lossDay: 100,
        reportedDay: 120,
        acres: 20,
        filedDocuments: ['feed_inventory', 'pasture_records', 'loss_evidence'],
        requiredDocuments: [
          'feed_inventory',
          'pasture_records',
          'loss_evidence',
        ],
      },
      3_000_000,
    );
    expect(decided.code).toBe('OK');
    expect(decided.dueDay).toBeLessThanOrEqual(365);
    expect(claimNoticeMet(100, 120, 30)).toBe(true);
  });

  test('disposal economics price methods and never raise risk above baseline', () => {
    expect(DISPOSAL_METHODS.render.costCents).toBeGreaterThan(0);
    expect(DISPOSAL_METHODS.render.predationFactor).toBeLessThan(1);
    expect(DISPOSAL_METHODS.compost.predationFactor).toBeLessThanOrEqual(1);
    expect(DISPOSAL_METHODS.bury.diseaseFactor).toBe(1);
  });

  test('predation risk view publishes the seasonal band', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) => ({
        ...herd,
        predation: {
          events: [],
          controls: [],
          beddingConditionPct: 90,
          pestCount: 4,
        },
      })),
    };
    const view = predationRiskView(state, 'w6-predation');
    expect(view.length).toBeGreaterThan(0);
    expect(view[0]?.nightlyRiskPct).toBeGreaterThanOrEqual(0);
    expect(
      predationIntroductionMultiplier(state.livestock[0] as never),
    ).toBeGreaterThanOrEqual(1);
  });

  test('scheduled processor pickup is a night-settleable item', () => {
    const item = processorPickupFromSale({
      herdId: 'H-001',
      species: 'feedlot',
      head: 10,
      amountCents: 100_000,
      yearIndex: 0,
      day: 360,
      scheduledCount: 0,
    });
    expect(item.kind).toBe('processing');
    expect(item.dueDay).toBeLessThanOrEqual(365);
    expect(item.quantity).toBe(10);
  });

  test('heat lowers AI conception odds on the night path', () => {
    expect(conceptionProbability({ tMaxC: 37 }).probability).toBeLessThan(
      conceptionProbability({ tMaxC: 22 }).probability,
    );
    const state = buildStartingState(catalog);
    expect(() =>
      advanceReproductionNight(state, state.clock, 'w6-ai'),
    ).not.toThrow();
  });
});
