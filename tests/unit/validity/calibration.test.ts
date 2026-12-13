/** Calibration acceptance bands. */
import '../../../src/farmbench/engine/elevator.ts';
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { buildDefaultCalibrationObservations } from '../../../scripts/calibration-report.ts';
import { REQUIRED_SOURCE_CONSTANT_IDS } from '../../../src/farmbench/catalog/source-register.ts';
import {
  assertCalibrationBand,
  assertCalibrationBands,
  assertCalibrationSourceCoverage,
  CALIBRATION_BANDS,
  CALIBRATION_DEVIATION_REVIEWS,
  CALIBRATION_REVIEW_AS_OF,
  CALIBRATION_SOURCE_EXCLUSIONS,
  calibrationAcceptanceGate,
  calibrationEvidence,
  evaluateCalibrationBand,
  evaluateCalibrationBands,
  summarizeCalibrationBands,
  summarizeCalibrationSourceCoverage,
} from '../../../src/farmbench/validity/calibration.ts';

// @lat: [[unit-validity#Validity unit tests#calibration acceptance bands]]
const COVERAGE_EXCLUSIONS = [
  ...CALIBRATION_SOURCE_EXCLUSIONS,
  {
    sourceId: 'perennial-fast-bearing-yield-price',
    reason:
      'Catalog-authoritative provisional price for fast-bearing perennial blocks; no numeric acceptance band is published yet.',
  },
];

describe('calibration acceptance bands', () => {
  test('cover every required domain with source-bound metadata', () => {
    expect(() => assertCalibrationBands(CALIBRATION_BANDS)).not.toThrow();
    const summary = summarizeCalibrationBands(
      evaluateCalibrationBands(
        CALIBRATION_BANDS,
        buildDefaultCalibrationObservations(),
      ),
    );
    expect(summary.total).toBe(CALIBRATION_BANDS.length);
    expect(summary.missing).toBe(2);
    expect(summary.incompatible).toBe(0);
    expect(summary.byDomain.weather).toBeGreaterThan(0);
    expect(summary.byDomain.soil_nutrients).toBeGreaterThan(0);
    expect(summary.byDomain.phenology).toBeGreaterThan(0);
    expect(summary.byDomain.stress).toBeGreaterThan(0);
    expect(summary.byDomain.harvest_drydown).toBeGreaterThan(0);
    expect(summary.byDomain.timing_curves).toBeGreaterThan(0);
    expect(summary.byDomain.recommendations).toBeGreaterThan(0);
    for (const domain of [
      'options',
      'negotiation',
      'ecosystem_markets',
      'supply_shocks',
      'genetics',
      'climate',
      'management_zones',
      'competitors',
      'events',
    ] as const) {
      expect(summary.byDomain[domain]).toBeGreaterThan(0);
    }
  });

  test('passes current engine values or documents each deviation', () => {
    const results = evaluateCalibrationBands(
      CALIBRATION_BANDS,
      buildDefaultCalibrationObservations(),
    );
    const gate = calibrationAcceptanceGate(
      results,
      CALIBRATION_DEVIATION_REVIEWS,
      CALIBRATION_REVIEW_AS_OF,
    );
    expect(gate.ok).toBe(false);
    expect(gate.blockers).toEqual([
      'market-analyst-accuracy: missing observation',
      'market-analyst-bias: missing observation',
    ]);
    const deviations = results.filter(
      (result) => result.disposition === 'documented',
    );
    expect(deviations.map((result) => result.id).sort()).toEqual([
      'corn-gdd-to-maturity',
      'soil-denitrification-onset',
      'soil-ph-optimum',
      'soybean-gdd-to-maturity',
      'soybean-planting-loss-late',
      'waterlogging-onset',
    ]);
    for (const deviation of deviations) {
      expect(deviation.deviationPct).not.toBeNull();
      expect(deviation.tolerancePct).toBeGreaterThan(0);
    }
  });

  test('emits V8 metrics while keeping documented deviations visible', () => {
    const results = evaluateCalibrationBands(
      CALIBRATION_BANDS,
      buildDefaultCalibrationObservations(),
    );
    const evidence = calibrationEvidence(
      results,
      CALIBRATION_DEVIATION_REVIEWS,
      CALIBRATION_REVIEW_AS_OF,
    );
    expect(evidence.metrics).toHaveLength(CALIBRATION_BANDS.length);
    expect(evidence.documented).toHaveLength(6);
    expect([...evidence.accepted].sort()).toEqual([
      'corn-gdd-to-maturity',
      'soil-denitrification-onset',
      'soil-ph-optimum',
      'soybean-gdd-to-maturity',
      'soybean-planting-loss-late',
    ]);
    expect(evidence.rejected).toEqual(['waterlogging-onset']);
    // Physics truth stays false for accepted deviations; the waiver is separate.
    const outOfBand = evidence.metrics.filter((metric) => !metric.withinBand);
    expect(outOfBand).toHaveLength(8);
    const unwaived = new Set([
      'waterlogging-onset',
      'market-analyst-accuracy',
      'market-analyst-bias',
    ]);
    for (const metric of outOfBand) {
      if (unwaived.has(metric.id)) {
        expect(metric.waived).toBe(false);
        expect(metric.decision).toBeUndefined();
      } else {
        expect(metric.waived).toBe(true);
        expect(metric.decision).toBe('accept');
      }
    }
  });

  test('fails closed for an unaccepted out-of-band deviation', () => {
    const band = CALIBRATION_BANDS.find(
      (candidate) => candidate.id === 'corn-gdd-to-maturity',
    );
    if (band === undefined) throw new Error('corn GDD band is missing');
    // Clearly outside both the band and its tolerance margin.
    const result = evaluateCalibrationBand(band, {
      id: band.id,
      value: band.min - 100,
      unit: band.unit,
    });
    const evidence = calibrationEvidence([result], []);
    expect(evidence.metrics[0]?.withinBand).toBe(false);
    expect(evidence.rejected).toEqual(['corn-gdd-to-maturity']);
  });

  test('fails closed on missing observations and unit mismatches', () => {
    const band = CALIBRATION_BANDS[0];
    if (band === undefined) throw new Error('calibration bands are empty');
    const missing = evaluateCalibrationBand(band, undefined);
    expect(missing.disposition).toBe('missing-observation');
    expect(calibrationAcceptanceGate([missing]).ok).toBe(false);

    const mismatch = evaluateCalibrationBand(band, {
      id: band.id,
      value: 1,
      unit: 'not-the-band-unit',
    });
    expect(mismatch.disposition).toBe('incompatible-units');
    expect(calibrationAcceptanceGate([mismatch]).ok).toBe(false);
  });

  test('binds every required source constant to a band or an explicit exclusion', () => {
    expect(() =>
      assertCalibrationSourceCoverage(
        CALIBRATION_BANDS,
        REQUIRED_SOURCE_CONSTANT_IDS,
        COVERAGE_EXCLUSIONS,
      ),
    ).not.toThrow();
    const coverage = summarizeCalibrationSourceCoverage(
      CALIBRATION_BANDS,
      REQUIRED_SOURCE_CONSTANT_IDS,
      COVERAGE_EXCLUSIONS,
    );
    expect(coverage.missing).toEqual([]);
    expect(coverage.unknownExclusions).toEqual([]);
    expect(coverage.redundantExclusions).toEqual([]);
    expect(coverage.banded + coverage.excluded).toBe(coverage.required);
    expect(COVERAGE_EXCLUSIONS.length).toBe(5);
  });

  test('treats non-finite observations as missing evidence', () => {
    const band = CALIBRATION_BANDS[0];
    if (band === undefined) throw new Error('calibration bands are empty');
    const result = evaluateCalibrationBand(band, {
      id: band.id,
      value: Number.NaN,
      unit: band.unit,
    });
    expect(result.observed).toBeNull();
    expect(result.disposition).toBe('missing-observation');
    expect(calibrationAcceptanceGate([result]).ok).toBe(false);
  });

  test('rejects unregistered sources and reversed bands', () => {
    const band = CALIBRATION_BANDS[0];
    if (band === undefined) throw new Error('calibration bands are empty');
    expect(() =>
      assertCalibrationBand({ ...band, sourceId: 'not-registered' }),
    ).toThrow('unregistered source');
    expect(() => assertCalibrationBand({ ...band, min: band.max + 1 })).toThrow(
      'reversed bounds',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CALIBRATION_BANDS).not.toBeAny();
expectTypeOf(CALIBRATION_SOURCE_EXCLUSIONS).not.toBeAny();
expectTypeOf(REQUIRED_SOURCE_CONSTANT_IDS).not.toBeAny();
expectTypeOf(assertCalibrationBand).not.toBeAny();
expectTypeOf(assertCalibrationBands).not.toBeAny();
expectTypeOf(assertCalibrationSourceCoverage).not.toBeAny();
expectTypeOf(buildDefaultCalibrationObservations).not.toBeAny();
expectTypeOf(calibrationAcceptanceGate).not.toBeAny();
expectTypeOf(calibrationEvidence).not.toBeAny();
expectTypeOf(evaluateCalibrationBand).not.toBeAny();
expectTypeOf(evaluateCalibrationBands).not.toBeAny();
expectTypeOf(summarizeCalibrationBands).not.toBeAny();
expectTypeOf(summarizeCalibrationSourceCoverage).not.toBeAny();
