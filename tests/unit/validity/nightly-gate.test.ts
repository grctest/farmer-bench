/** Nightly gate: baseline drift detection and honest scope reporting. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildNightlyArtifact,
  compareNightlyBaseline,
  type NightlyArtifact,
  nightlyBaselinePin,
  readNightlyArtifact,
  runNightlyHarness,
} from '../../../src/farmbench/validity/nightly-harness.ts';
import { nightlyStatusSummary } from '../../../src/farmbench/validity/nightly-status.ts';

// @lat: [[unit-validity#Validity unit tests#harnesses are honest]]
describe('nightly gate scope and baseline', () => {
  test('a zero-sample run reports no sampled drivers but lists the selection', async () => {
    const report = await runNightlyHarness({
      masterSeed: 'scope',
      examples: 0,
      driverSamples: 0,
      days: 1,
    });
    expect(report.blocked).toBe(true);
    expect(report.driverSamples).toHaveLength(0);
    expect(report.driversSampled).toEqual([]);
    expect(report.driversSelected.length).toBeGreaterThan(0);
    expect(report.belowMinimums).toBe(false);
  }, 120_000);

  test('year drivers are selected only when the option asks for them', async () => {
    const dayOnly = await runNightlyHarness({
      masterSeed: 'scope-year',
      examples: 0,
      driverSamples: 0,
      days: 1,
    });
    const withYear = await runNightlyHarness({
      masterSeed: 'scope-year',
      examples: 0,
      driverSamples: 0,
      days: 1,
      includeYearDrivers: true,
    });
    expect(withYear.driversSelected.length).toBeGreaterThan(
      dayOnly.driversSelected.length,
    );
    expect(withYear.yearDriversIncluded).toBe(true);
    expect(dayOnly.yearDriversIncluded).toBe(false);
    expect(withYear.horizonsSampled).toEqual([1]);
  }, 120_000);

  test('below-minimum counts block only under requireMinimums', async () => {
    const strict = await runNightlyHarness({
      masterSeed: 'minimums',
      examples: 1,
      driverSamples: 0,
      days: 1,
      requireMinimums: true,
    });
    expect(strict.blocked).toBe(true);
    expect(strict.belowMinimums).toBe(true);
    const advisory = await runNightlyHarness({
      masterSeed: 'minimums',
      examples: 1,
      driverSamples: 0,
      days: 1,
      requireMinimums: false,
    });
    expect(advisory.belowMinimums).toBe(false);
  }, 120_000);
});

// @lat: [[unit-validity#Validity unit tests#evidence is verified, not trusted]]
describe('nightly baseline pin', () => {
  async function cleanReport() {
    return runNightlyHarness({
      masterSeed: 'baseline-probe',
      examples: 0,
      driverSamples: 0,
      days: 1,
    });
  }

  test('a committed pin pins the report and seed-set hashes', async () => {
    const report = await cleanReport();
    const artifact = buildNightlyArtifact('nightly', report);
    const pin = nightlyBaselinePin('nightly', artifact);
    expect(pin.schemaVersion).toBe(1);
    expect(pin.kind).toBe('nightly-baseline');
    expect(compareNightlyBaseline(artifact, pin).matched).toBe(true);
    // A full prior artifact is also a valid baseline.
    expect(compareNightlyBaseline(artifact, artifact).matched).toBe(true);
  }, 120_000);

  test('a drifted report hash never matches and the failure names the field', async () => {
    const report = await cleanReport();
    const artifact = buildNightlyArtifact('nightly', report);
    const drifted: NightlyArtifact = {
      ...artifact,
      reportHash: `${artifact.reportHash.slice(0, 8)}deadbeef`,
    };
    const driftedCheck = compareNightlyBaseline(drifted, artifact);
    expect(driftedCheck.matched).toBe(false);
    expect(driftedCheck.failures.join(' ')).toContain('reportHash');
    const seedDrift = compareNightlyBaseline(artifact, {
      ...nightlyBaselinePin('nightly', artifact),
      seedSetHash: 'ffffffff',
    });
    expect(seedDrift.matched).toBe(false);
    expect(seedDrift.failures.join(' ')).toContain('seedSetHash');
  }, 120_000);

  test('a missing or malformed pin fails closed instead of matching', async () => {
    const report = await cleanReport();
    const artifact = buildNightlyArtifact('nightly', report);
    for (const bogus of [null, [], 'nope', {}, { reportHash: 'x' }]) {
      expect(compareNightlyBaseline(artifact, bogus).matched).toBe(false);
    }
  }, 120_000);

  test('a tampered artifact is rejected when it is read back', async () => {
    const report = await cleanReport();
    const artifact = buildNightlyArtifact('nightly', report);
    const directory = mkdtempSync(join(tmpdir(), 'nightly-artifact-'));
    try {
      const artifactPath = join(directory, 'artifact.json');
      writeFileSync(artifactPath, JSON.stringify(artifact));
      expect((await readNightlyArtifact(artifactPath)).reportHash).toBe(
        artifact.reportHash,
      );
      const tampered = {
        ...artifact,
        report: { ...artifact.report, blocked: !artifact.report.blocked },
      };
      const tamperedPath = join(directory, 'tampered.json');
      writeFileSync(tamperedPath, JSON.stringify(tampered));
      await expect(readNightlyArtifact(tamperedPath)).rejects.toThrow(
        /reportHash/,
      );
      const wrapperPath = join(directory, 'summary.json');
      writeFileSync(wrapperPath, JSON.stringify({ artifact }));
      expect((await readNightlyArtifact(wrapperPath)).reportHash).toBe(
        artifact.reportHash,
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  test('the status summary reads the artifact and the committed pin', async () => {
    const report = await cleanReport();
    const artifact = buildNightlyArtifact('nightly', report);
    const pin = nightlyBaselinePin('nightly', artifact);
    const directory = mkdtempSync(join(tmpdir(), 'nightly-status-'));
    try {
      const empty = nightlyStatusSummary({ cwd: directory });
      expect(empty.available).toBe(false);
      expect(empty.baseline.present).toBe(false);
      expect(empty.baseline.matched).toBeNull();
      const { mkdirSync } = await import('node:fs');
      mkdirSync(join(directory, 'dist'), { recursive: true });
      mkdirSync(join(directory, 'docs', 'reference'), { recursive: true });
      writeFileSync(
        join(directory, 'dist', 'nightly-report.json'),
        JSON.stringify({
          kind: 'nightly_gate',
          ...pin,
          blocked: report.blocked,
          belowMinimums: report.belowMinimums,
          examples: report.examples,
          driverSampleCount: report.driverSamples.length,
          artifact,
        }),
      );
      writeFileSync(
        join(directory, 'docs', 'reference', 'nightly-baseline.json'),
        JSON.stringify(pin),
      );
      const summary = nightlyStatusSummary({ cwd: directory });
      expect(summary.available).toBe(true);
      expect(summary.blocked).toBe(report.blocked);
      expect(summary.reportHash).toBe(artifact.reportHash);
      expect(summary.seedSetHash).toBe(report.seedSetHash);
      expect(summary.baseline.present).toBe(true);
      expect(summary.baseline.matched).toBe(true);
      expect(summary.driversSampled).toEqual(report.driversSampled);
      // A drifted artifact must not read as a baseline match.
      writeFileSync(
        join(directory, 'dist', 'nightly-report.json'),
        JSON.stringify({
          kind: 'nightly_gate',
          blocked: report.blocked,
          reportHash: 'drifted',
          seedSetHash: report.seedSetHash,
          artifact: { ...artifact, reportHash: 'drifted' },
        }),
      );
      const drifted = nightlyStatusSummary({ cwd: directory });
      expect(drifted.baseline.matched).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);
});
