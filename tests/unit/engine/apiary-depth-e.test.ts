/** Apiary quality and economics. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buyerStanding,
  dryStorageSuitability,
  extractionLabour,
  FORAGE_DEARTH_FLOOR,
  forageIndex,
  geographyForageFactor,
  honeyGrade,
  repositionCost,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#apiary quality and economics]]
describe('apiary quality and economics', () => {
  test('honey grades respond to moisture, purity, crystallization and residue', () => {
    expect(honeyGrade({ moisturePct: 17, floralPurityPct: 95 }).grade).toBe(
      'A',
    );
    expect(honeyGrade({ moisturePct: 19.5, floralPurityPct: 85 }).grade).toBe(
      'B',
    );
    expect(honeyGrade({ moisturePct: 21, floralPurityPct: 75 }).grade).toBe(
      'C',
    );
    expect(
      honeyGrade({
        moisturePct: 17,
        floralPurityPct: 95,
        residueViolation: true,
      }).grade,
    ).toBe('processing');
    expect(
      honeyGrade({ moisturePct: 17, floralPurityPct: 95 }).priceMultiplier,
    ).toBeGreaterThan(
      honeyGrade({ moisturePct: 21, floralPurityPct: 80 }).priceMultiplier,
    );
  });

  test('extraction labour scales with honey volume', () => {
    const small = extractionLabour({ honeyKg: 100 });
    const large = extractionLabour({ honeyKg: 400 });
    expect(large.workerHours).toBeGreaterThan(small.workerHours);
    expect(large.costCents).toBeGreaterThan(small.costCents);
  });

  test('dry storage keeps grade only under dry, cool conditions', () => {
    const good = dryStorageSuitability({
      moisturePct: 17,
      tempC: 18,
      humidityPct: 50,
      days: 120,
    });
    const poor = dryStorageSuitability({
      moisturePct: 21,
      tempC: 34,
      humidityPct: 80,
      days: 120,
    });
    expect(good.keepable).toBe(true);
    expect(good.gradeAfterDays).toBe('A');
    expect(poor.keepable).toBe(false);
    expect(poor.lossPct).toBeGreaterThan(good.lossPct);
  });

  test('forage index and geography respond to bloom weather and placement', () => {
    expect(
      forageIndex({
        tMaxC: 24,
        tMinC: 12,
        windMs: 2,
        precipMm: 0,
        blooming: true,
      }),
    ).toBe(1);
    expect(
      forageIndex({
        tMaxC: 24,
        tMinC: 12,
        windMs: 2,
        precipMm: 9,
        blooming: true,
      }),
    ).toBe(0);
    expect(
      forageIndex({
        tMaxC: 24,
        tMinC: 12,
        windMs: 2,
        precipMm: 0,
        blooming: false,
      }),
    ).toBe(FORAGE_DEARTH_FLOOR);
    const close = geographyForageFactor({
      distanceToBloomKm: 0.2,
      waterDistanceKm: 0.2,
      shadePct: 40,
      windbreak: true,
    });
    const far = geographyForageFactor({
      distanceToBloomKm: 2.8,
      waterDistanceKm: 2,
    });
    expect(close).toBeGreaterThan(far);
  });

  test('buyer standing rewards fulfilment and punishes residue', () => {
    const preferred = buyerStanding({
      deliveredContracts: 20,
      missedContracts: 0,
      residueViolations: 0,
      yearsTrading: 4,
    });
    const suspended = buyerStanding({
      deliveredContracts: 1,
      missedContracts: 9,
      residueViolations: 3,
    });
    expect(preferred.band).toBe('preferred');
    expect(preferred.premiumPct).toBeGreaterThan(suspended.premiumPct);
    expect(suspended.inspectionFrequency).toBeGreaterThan(
      preferred.inspectionFrequency,
    );
    expect(
      repositionCost({ colonies: 4, distanceKm: 3 }).costCents,
    ).toBeGreaterThan(0);
  });

  test('bees tool exposes grade, extraction, storage, forage, standing and repositioning', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    expect(established.code).toBe('OK');
    const state = {
      ...established.state,
      clock: { ...established.state.clock, day: 120 },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 12 },
      })),
    };

    const grade = manageBees(
      state,
      { action: 'grade', colonyId: 'B-001', moisturePct: 17.2 },
      { catalog },
    );
    expect(grade.code).toBe('OK');
    expect(grade.data).toMatchObject({
      grades: [{ colonyId: 'B-001', grade: 'A' }],
    });

    const extraction = manageBees(
      state,
      {
        action: 'extraction',
        quantityKg: 5,
        crewSize: 10,
        hourlyWageCents: 0,
      },
      { catalog },
    );
    expect(extraction.code).toBe('OK');
    expect(extraction.state).toBe(state);
    expect(
      (extraction.data as { advisoryOnly: boolean; quotedKg: number })
        .advisoryOnly,
    ).toBe(true);
    expect((extraction.data as { quotedKg: number }).quotedKg).toBe(5);
    expect((extraction.data as { ignoredArgs: string[] }).ignoredArgs).toEqual([
      'crewSize',
      'hourlyWageCents',
    ]);
    expect(
      (extraction.data as { workerHours: number }).workerHours,
    ).toBeGreaterThan(0);

    const storage = manageBees(
      state,
      {
        action: 'storage',
        moisturePct: 21,
        tempC: 34,
        humidityPct: 80,
        days: 90,
      },
      { catalog },
    );
    expect(storage.code).toBe('OK');
    expect(storage.data).toMatchObject({
      keepable: true,
      moisturePct: 17.5,
      storedGrade: 'A',
      ignoredArgs: ['moisturePct', 'tempC', 'humidityPct', 'days'],
    });

    const forage = manageBees(state, { action: 'forage' }, { catalog });
    expect(forage.code).toBe('OK');
    expect(
      (forage.data as { forageIndex: number }).forageIndex,
    ).toBeGreaterThanOrEqual(0);

    const standing = manageBees(
      state,
      {
        action: 'standing',
        deliveredContracts: 5,
        missedContracts: 1,
        residueViolations: 0,
      },
      { catalog },
    );
    expect(standing.code).toBe('OK');
    expect((standing.data as { score: number }).score).toBeGreaterThan(0);

    const repositioned = manageBees(
      state,
      {
        action: 'reposition',
        colonyId: 'B-001',
        site: 'near_bloom',
        distanceKm: 2,
      },
      { catalog },
    );
    expect(repositioned.code).toBe('OK');
    expect(repositioned.state.apiary[0]?.placement).toBe('near_bloom');
    expect(
      repositioned.state.apiary[0]?.placementFactor,
    ).toBeGreaterThanOrEqual(1.15);
    expect(repositioned.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyerStanding).not.toBeAny();
expectTypeOf(dryStorageSuitability).not.toBeAny();
expectTypeOf(extractionLabour).not.toBeAny();
expectTypeOf(forageIndex).not.toBeAny();
expectTypeOf(geographyForageFactor).not.toBeAny();
expectTypeOf(honeyGrade).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
expectTypeOf(repositionCost).not.toBeAny();
