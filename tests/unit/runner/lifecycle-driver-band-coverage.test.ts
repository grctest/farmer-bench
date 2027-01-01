/** Lifecycle-driver registry coverage and per-band evaluation regressions. */
import { describe, expect, test } from 'bun:test';
import {
  assertDriverBandCoverage,
  DRIVER_BANDS,
  type DriverResult,
  driverRealismReport,
  driverWithinBand,
  evaluateDriverBands,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { isToleratedScriptedPlantRefusal } from '../../../src/farmbench/runner/scripted-day-loop.ts';

function driverResult(
  driverId: DriverResult['driverId'],
  seed: string,
  navCents: number,
  openingNavCents = 1000,
  outcome = 'completed',
): DriverResult {
  return {
    driverId,
    seed,
    days: 365,
    ticks: 1,
    finalHash: `${driverId}:${seed}`,
    navCents,
    openingNavCents,
    outcome,
    choresOk: 0,
    choresRejected: 0,
  };
}

describe('lifecycle driver band coverage', () => {
  test('shipped registry covers every driver 1:1', () => {
    const coverage = assertDriverBandCoverage();
    expect(coverage.complete).toBe(true);
    expect(coverage.drivers).toBe(25);
    expect(coverage.bands).toBe(25);
    expect(coverage.missingBands).toEqual([]);
    expect(coverage.extraBands).toEqual([]);
  });

  test('every shipped band driver is evaluated, including non-special drivers', () => {
    const inBand = evaluateDriverBands(
      [driverResult('dairy_day_loop', 'band-001', 1100)],
      'standard',
    );
    const dairyCheck = inBand.checks.find(
      (check) => check.id === 'driver-band-dairy_day_loop',
    );
    expect(dairyCheck?.pass).toBe(true);
    expect(inBand.pass).toBe(true);

    const outOfBand = evaluateDriverBands(
      [driverResult('dairy_day_loop', 'band-001', 3000)],
      'standard',
    );
    expect(
      outOfBand.checks.find(
        (check) => check.id === 'driver-band-dairy_day_loop',
      )?.pass,
    ).toBe(false);
    expect(outOfBand.pass).toBe(false);
  });

  test('paired checks require at least one same-seed pair and count unpaired seeds', () => {
    const evaluation = evaluateDriverBands(
      [
        driverResult('survivalist', 'seed-a', 1100),
        driverResult('noop_loop', 'seed-b', 900),
      ],
      'standard',
    );
    const paired = evaluation.checks.find(
      (check) => check.id === 'null-below-survivalist',
    );
    expect(paired?.pass).toBe(false);
    expect(paired?.pairedSeeds).toBe(0);
    expect(paired?.unpairedSeeds).toBe(1);
  });

  test('driverWithinBand remains fail-closed on invalid inputs', () => {
    expect(() => driverWithinBand('unknown_x' as never, 100, 100)).toThrow(
      /unknown lifecycle driver/,
    );
    expect(() => driverWithinBand('noop_loop', 0, 100)).toThrow(/out of range/);
    expect(() => driverWithinBand('noop_loop', Number.NaN, 100)).toThrow(
      /out of range/,
    );
  });

  test('driverRealismReport validates the raw opening NAV and reports probes', () => {
    expect(() =>
      driverRealismReport(
        'dairy_day_loop',
        driverResult('dairy_day_loop', 's', 1000, 0),
      ),
    ).toThrow(/out of range/);
    const report = driverRealismReport('dairy_day_loop', {
      ...driverResult('dairy_day_loop', 's', 1100),
      driverCallTrace: [
        { tool: 'manage_livestock', code: 'OK' },
        { tool: 'plant_field', code: 'FROST_RISK' },
      ],
    });
    expect(report.traced).toBe(true);
    expect(report.probeCount).toBe(2);
    expect(report.rejectedProbes).toBe(1);
    expect(report.withinBand).toBe(true);
    expect(report.probeTools).toEqual(['manage_livestock', 'plant_field']);
  });

  test('every shipped band produces a check when its driver is sampled', () => {
    const results = DRIVER_BANDS.map((band) =>
      driverResult(band.driverId, 'band-all', 1000),
    );
    const evaluation = evaluateDriverBands(results, 'standard');
    for (const band of DRIVER_BANDS) {
      expect(
        evaluation.checks.some(
          (check) => check.id === `driver-band-${band.driverId}`,
        ),
      ).toBe(true);
    }
  });

  test('oracle_partial carries a band check but no advantage gate', () => {
    const evaluation = evaluateDriverBands(
      [
        driverResult('oracle_partial', 'oracle-seed', 1100),
        driverResult('survivalist', 'oracle-seed', 1100),
      ],
      'standard',
    );
    expect(
      evaluation.checks.some(
        (check) => check.id === 'driver-band-oracle_partial',
      ),
    ).toBe(true);
    expect(
      evaluation.checks.some(
        (check) =>
          check.id.includes('oracle') &&
          (check.id.includes('advantage') || check.id.includes('beats')),
      ),
    ).toBe(false);
  });

  test('shipped bands stay provisional-interim', () => {
    for (const band of DRIVER_BANDS) {
      expect(band.basis).toBe('provisional-interim');
    }
  });
});

describe('scripted planting refusal tolerance', () => {
  test('FROST_RISK is tolerated like other closed weather windows', () => {
    for (const code of [
      'COLD_SEEDBED_ZERO_YIELD',
      'SMOKE_RESTRICTED',
      'LIGHTNING_WINDOW',
      'FROST_RISK',
    ]) {
      expect(isToleratedScriptedPlantRefusal(code)).toBe(true);
    }
    expect(isToleratedScriptedPlantRefusal('INSUFFICIENT_FUNDS')).toBe(false);
  });
});
