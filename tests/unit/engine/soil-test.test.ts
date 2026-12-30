/** Soil-test model. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  addSoilTestBusinessDays,
  assertSoilTestRecord,
  assessSoilTestSamplingConditions,
  createSoilTestRecord,
  interpolateSoilTestIdw,
  latestAvailableSoilTest,
  SOIL_TEST_ERROR_MODEL,
  soilTestCompositeCount,
  soilTestErrorModelForVersion,
  soilTestNitrateCredit,
  soilTestTurnaroundDays,
  type SoilTestRecord,
} from '../../../src/farmbench/engine/soil-test.ts';

// @lat: [[unit-engine#Engine unit tests#soil-test model]]
describe('soil-test model', () => {
  test('latest result-available test is chosen by availability date, not array tail', () => {
    const clock = { yearIndex: 0, day: 100, phase: 'daytime', ticks: 0 };
    const earlier = {
      id: 'T-EARLY',
      sampledAt: { yearIndex: 0, day: 1 },
      availableAt: { yearIndex: 0, day: 10 },
    } as unknown as SoilTestRecord;
    const later = {
      id: 'T-LATE',
      sampledAt: { yearIndex: 0, day: 2 },
      availableAt: { yearIndex: 0, day: 20 },
    } as unknown as SoilTestRecord;
    const pending = {
      id: 'T-PENDING',
      sampledAt: { yearIndex: 0, day: 90 },
      availableAt: { yearIndex: 0, day: 120 },
    } as unknown as SoilTestRecord;
    // Sampled later but available earlier: the result-available ordinal wins.
    expect(latestAvailableSoilTest([earlier, later, pending], clock)?.id).toBe(
      'T-LATE',
    );
    // Array order must not matter (the old `.at(-1)` tail read diverged).
    expect(latestAvailableSoilTest([later, earlier, pending], clock)?.id).toBe(
      'T-LATE',
    );
  });

  test('scales standard composites at the 20-acre boundary', () => {
    expect(soilTestCompositeCount(0.1)).toBe(1);
    expect(soilTestCompositeCount(20)).toBe(1);
    expect(soilTestCompositeCount(20.1)).toBe(2);
    expect(soilTestCompositeCount(40)).toBe(2);
    expect(soilTestCompositeCount(40.1)).toBe(3);
    expect(() => soilTestCompositeCount(0)).toThrow(RangeError);
    expect(soilTestCompositeCount(2.5, 'precision_grid')).toBe(1);
    expect(soilTestCompositeCount(2.51, 'precision_grid')).toBe(2);
    expect(soilTestCompositeCount(40, 'precision_grid')).toBe(16);
  });

  test('skips weekends and advances business days across crop years', () => {
    expect(addSoilTestBusinessDays({ yearIndex: 0, day: 5 }, 1)).toEqual({
      yearIndex: 0,
      day: 8,
    });
    expect(addSoilTestBusinessDays({ yearIndex: 0, day: 365 }, 1)).toEqual({
      yearIndex: 1,
      day: 1,
    });
  });

  test('maps turnaround draws to the specified 25/60/15 distribution', () => {
    expect(soilTestTurnaroundDays(0)).toBe(1);
    expect(soilTestTurnaroundDays(0.249999)).toBe(1);
    expect(soilTestTurnaroundDays(0.25)).toBe(2);
    expect(soilTestTurnaroundDays(0.849999)).toBe(2);
    expect(soilTestTurnaroundDays(0.85)).toBe(3);
    expect(() => soilTestTurnaroundDays(1)).toThrow(RangeError);
  });

  test('generates reproducible, noisy results for each composite', () => {
    const input = {
      id: 'ST-F-001-0-1-1',
      fieldId: 'F-001',
      acres: 40,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-reproducibility',
    };
    const first = createSoilTestRecord(input);
    expect(createSoilTestRecord(input)).toEqual(first);
    expect(first.composites).toHaveLength(2);
    expect(first.composites.map((sample) => sample.areaAcres)).toEqual([
      20, 20,
    ]);
    expect(first.costCents).toBe(3_000);
    expect(first.turnaroundBusinessDays).toBeGreaterThanOrEqual(1);
    expect(first.turnaroundBusinessDays).toBeLessThanOrEqual(3);
    for (const composite of first.composites) {
      expect(composite.analytes.ph * 10).toBeCloseTo(
        Math.round(composite.analytes.ph * 10),
      );
      expect(Number.isInteger(composite.analytes.phosphorusPpm)).toBe(true);
      expect(Number.isInteger(composite.analytes.potassiumPpm)).toBe(true);
      expect(composite.analytes.organicMatterPct * 10).toBeCloseTo(
        Math.round(composite.analytes.organicMatterPct * 10),
      );
    }
  });

  test('measures active nitrogen pools using the updated provisional error model', () => {
    const record = createSoilTestRecord({
      id: 'ST-N-001',
      fieldId: 'F-001',
      acres: 1,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-nitrogen',
    });
    const analytes = record.composites[0]?.analytes;
    expect(record.modelVersion).toBe('provisional-v2');
    expect(analytes?.nitrateNitrogenPpm).toBeGreaterThan(0);
    expect(analytes?.ammoniumNitrogenPpm).toBeGreaterThan(0);
    expect(Number.isInteger(analytes?.nitrateNitrogenPpm)).toBe(true);
    expect(Number.isInteger(analytes?.ammoniumNitrogenPpm)).toBe(true);
    expect(SOIL_TEST_ERROR_MODEL.phSamplingStandardDeviation).toBe(0.2);
    expect(SOIL_TEST_ERROR_MODEL.phLabStandardDeviation).toBe(0.05);
    expect(SOIL_TEST_ERROR_MODEL.nitrateLabCvFraction).toBe(0.1);
    expect(SOIL_TEST_ERROR_MODEL.phCombinedStandardDeviation).toBeCloseTo(
      Math.sqrt(0.2 ** 2 + 0.05 ** 2),
      12,
    );
  });

  test('preserves validation and error metadata for legacy soil-test records', () => {
    const current = createSoilTestRecord({
      id: 'ST-LEGACY-001',
      fieldId: 'F-001',
      acres: 1,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-legacy',
    });
    const legacy = {
      id: current.id,
      sampledAt: current.sampledAt,
      availableAt: current.availableAt,
      turnaroundBusinessDays: current.turnaroundBusinessDays,
      sampleDepthCm: current.sampleDepthCm,
      coresPerComposite: current.coresPerComposite,
      costCents: current.costCents,
      modelVersion: 'provisional-v1' as const,
      composites: current.composites.map((composite) => {
        const {
          nitrateNitrogenPpm: _nitrate,
          ammoniumNitrogenPpm: _ammonium,
          ...analytes
        } = composite.analytes;
        return { ...composite, analytes };
      }),
    };
    expect(() => assertSoilTestRecord(legacy, 1, initialClock())).not.toThrow();
    expect(
      soilTestErrorModelForVersion('provisional-v1')
        .phSamplingStandardDeviation,
    ).toBe(0.3);
  });

  test('creates seven-core grid composites and an IDW surface', () => {
    const input = {
      id: 'ST-GRID-001',
      fieldId: 'F-001',
      acres: 40,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-grid',
      samplingMode: 'precision_grid' as const,
      widthM: 600,
      lengthM: 270,
    };
    const record = createSoilTestRecord(input);
    expect(record.composites).toHaveLength(16);
    expect(record.coresPerComposite).toBe(7);
    expect(record.costCents).toBe(24_000);
    expect(
      record.composites.every((sample) => sample.location !== undefined),
    ).toBe(true);

    const surface = interpolateSoilTestIdw(
      record.composites,
      input.widthM,
      input.lengthM,
    );
    expect(surface).toHaveLength(25);
    expect(surface[0]?.analytes.nitrateNitrogenPpm).toBeGreaterThan(0);
  });

  test('flags application, saturation, and heavy-rain conditions', () => {
    expect(
      assessSoilTestSamplingConditions({
        daysSinceFertilizerApplication: 27,
      })[0]?.invalidatedAnalytes,
    ).toEqual(['all']);
    expect(
      assessSoilTestSamplingConditions({
        daysSinceManureApplication: 28,
      }),
    ).toHaveLength(0);
    expect(
      assessSoilTestSamplingConditions({
        waterContentFraction: 0.9 * 0.5,
        saturationFraction: 0.5,
        precipitationPastSevenDaysMm: 50,
        precipitationHistoryDays: 7,
      }),
    ).toHaveLength(0);
    const warnings = assessSoilTestSamplingConditions({
      waterContentFraction: 0.451,
      saturationFraction: 0.5,
      precipitationPastSevenDaysMm: 50.1,
      precipitationHistoryDays: 7,
    });
    expect(warnings).toHaveLength(2);
    expect(warnings.map((warning) => warning.cause)).toEqual([
      'waterlogging',
      'recent_heavy_rain',
    ]);
  });

  test('rejects persisted warnings that do not match sample conditions', () => {
    const record = createSoilTestRecord({
      id: 'ST-WARNING-INVARIANT',
      fieldId: 'F-001',
      acres: 1,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-warning-invariant',
      samplingConditions: { daysSinceFertilizerApplication: 1 },
    });
    expect(() =>
      assertSoilTestRecord(
        { ...record, invalidatedAnalytes: [] },
        1,
        initialClock(),
      ),
    ).toThrow('inconsistent sampling warnings');
  });

  test('applies the 30-day active-growth half-life and blocks invalid nitrate credit', () => {
    const record = createSoilTestRecord({
      id: 'ST-CREDIT-001',
      fieldId: 'F-001',
      acres: 1,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-credit',
    });
    const day30 = { ...initialClock(), day: 31 };
    const activeCredit = soilTestNitrateCredit(record, day30, true);
    const inactiveCredit = soilTestNitrateCredit(record, day30, false);
    expect(activeCredit?.ageDays).toBe(30);
    expect(activeCredit?.freshnessFactor).toBeCloseTo(0.5, 12);
    expect(activeCredit?.creditedKgHa).toBeCloseTo(
      (activeCredit?.measuredKgHa ?? 0) * 0.5,
      12,
    );
    expect(inactiveCredit?.freshnessFactor).toBe(1);

    const invalidRecord = createSoilTestRecord({
      id: 'ST-CREDIT-INVALID',
      fieldId: 'F-001',
      acres: 1,
      soil: createSoil('loam'),
      clock: initialClock(),
      seed: 'soil-test-credit-invalid',
      samplingConditions: { daysSinceFertilizerApplication: 2 },
    });
    expect(invalidRecord.uncertaintyMultiplier).toBe(2);
    expect(soilTestNitrateCredit(invalidRecord, day30, true)).toBeNull();
  });

  test('IDW returns exact values at sample locations', () => {
    const surface = interpolateSoilTestIdw(
      [
        {
          compositeIndex: 1,
          areaAcres: 1,
          location: { xM: 0, yM: 5 },
          analytes: {
            ph: 6,
            phosphorusPpm: 10,
            potassiumPpm: 100,
            organicMatterPct: 3,
          },
        },
        {
          compositeIndex: 2,
          areaAcres: 1,
          location: { xM: 10, yM: 5 },
          analytes: {
            ph: 7,
            phosphorusPpm: 20,
            potassiumPpm: 200,
            organicMatterPct: 4,
          },
        },
      ],
      10,
      10,
      1,
      3,
    );
    expect(surface[0]?.analytes.ph).toBe(6);
    expect(surface[1]?.analytes.ph).toBeCloseTo(6.5, 12);
    expect(surface[2]?.analytes.ph).toBe(7);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SOIL_TEST_ERROR_MODEL).not.toBeAny();
expectTypeOf(addSoilTestBusinessDays).not.toBeAny();
expectTypeOf(assertSoilTestRecord).not.toBeAny();
expectTypeOf(assessSoilTestSamplingConditions).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(createSoilTestRecord).not.toBeAny();
expectTypeOf(initialClock).not.toBeAny();
expectTypeOf(interpolateSoilTestIdw).not.toBeAny();
expectTypeOf(soilTestCompositeCount).not.toBeAny();
expectTypeOf(soilTestErrorModelForVersion).not.toBeAny();
expectTypeOf(soilTestNitrateCredit).not.toBeAny();
expectTypeOf(soilTestTurnaroundDays).not.toBeAny();
