import { describe, expect, test } from 'bun:test';
import { buildDefaultCalibrationObservations } from '../../../scripts/calibration-report.ts';
import {
  assertCalibrationBand,
  assertCalibrationBands,
  CALIBRATION_BANDS,
  calibrationAcceptanceGate,
  calibrationEvidence,
  evaluateCalibrationBand,
  evaluateCalibrationBands,
  summarizeCalibrationBands,
} from '../../../src/farmbench/validity/calibration.ts';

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
    expect(summary.missing).toBe(0);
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
    const gate = calibrationAcceptanceGate(results);
    expect(gate.ok).toBe(true);
    expect(gate.blockers).toEqual([]);
    const deviations = results.filter(
      (result) => result.disposition === 'documented',
    );
    expect(deviations.map((result) => result.id).sort()).toEqual([
      'corn-gdd-to-maturity',
      'soil-denitrification-onset',
      'soybean-gdd-to-maturity',
      'soybean-planting-loss-late',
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
    const evidence = calibrationEvidence(results);
    expect(evidence.metrics).toHaveLength(CALIBRATION_BANDS.length);
    expect(evidence.documented).toHaveLength(4);
    expect([...evidence.accepted].sort()).toEqual([
      'corn-gdd-to-maturity',
      'soil-denitrification-onset',
      'soybean-gdd-to-maturity',
      'soybean-planting-loss-late',
    ]);
    expect(evidence.rejected).toEqual([]);
    expect(
      evidence.metrics.filter((metric) => !metric.withinBand),
    ).toHaveLength(0);
  });

  test('fails closed for an unaccepted out-of-band deviation', () => {
    const band = CALIBRATION_BANDS.find(
      (candidate) => candidate.id === 'corn-gdd-to-maturity',
    );
    if (band === undefined) throw new Error('corn GDD band is missing');
    const result = evaluateCalibrationBand(band, {
      id: band.id,
      value: band.min - 1,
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
