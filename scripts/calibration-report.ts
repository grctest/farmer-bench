/** Reports catalog provenance coverage and optionally fails on unverified values. */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  buildCalibrationReport,
  type CalibrationBand,
  type CalibrationClaim,
  type CalibrationConfidence,
  calibrationReleaseGate,
} from '../src/farmbench/engine/calibration-registry.ts';

const ROOT = 'src/farmbench/catalog/data';

function walk(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile() && entry.name.endsWith('.json')) files.push(path);
  }
  return files;
}

function optionalString(
  record: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function optionalNumber(
  record: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function parseBand(value: unknown): CalibrationBand | undefined {
  if (value === null || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  const min = optionalNumber(record, 'min');
  const max = optionalNumber(record, 'max');
  if (min === undefined || max === undefined) return undefined;
  const unit = optionalString(record, 'unit');
  const basis = optionalString(record, 'basis');
  const tolerancePct = optionalNumber(record, 'tolerancePct', 'tolerance_pct');
  return {
    min,
    max,
    ...(unit === undefined ? {} : { unit }),
    ...(basis === undefined ? {} : { basis }),
    ...(tolerancePct === undefined ? {} : { tolerancePct }),
  };
}

/** Collects every catalog provenance block as a calibration claim. */
export function collectCalibrationClaims(
  root: string = ROOT,
): CalibrationClaim[] {
  const claims: CalibrationClaim[] = [];
  for (const file of walk(root)) {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    const visit = (value: unknown, path: string): void => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          visit(item, `${path}[${index}]`);
        });
        return;
      }
      if (value === null || typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      const provenance = record.provenance;
      if (provenance !== null && typeof provenance === 'object') {
        const sourceRecord = provenance as Record<string, unknown>;
        const confidenceRaw = sourceRecord.confidence;
        const confidence: CalibrationConfidence =
          confidenceRaw === 'medium' || confidenceRaw === 'high'
            ? confidenceRaw
            : 'low';
        const source = optionalString(sourceRecord, 'source') ?? 'unknown';
        const unit =
          optionalString(record, 'unit') ??
          optionalString(sourceRecord, 'unit');
        const edition = optionalString(
          sourceRecord,
          'edition',
          'datasetEdition',
          'dataset_edition',
        );
        const url = optionalString(sourceRecord, 'url', 'reference');
        const applicableRange = optionalString(
          sourceRecord,
          'applicableRange',
          'applicable_range',
          'range',
        );
        const testId = optionalString(
          sourceRecord,
          'testId',
          'test_id',
          'test',
        );
        const measuredDeviationPct = optionalNumber(
          sourceRecord,
          'measuredDeviationPct',
          'measured_deviation_pct',
          'deviationPct',
          'deviation_pct',
        );
        const reviewer = optionalString(sourceRecord, 'reviewer');
        const band = parseBand(sourceRecord.band);
        claims.push({
          id: `${relative(root, file)}:${path}`,
          source,
          confidence,
          ...(unit === undefined ? {} : { unit }),
          ...(edition === undefined ? {} : { edition }),
          ...(url === undefined ? {} : { url }),
          ...(applicableRange === undefined ? {} : { applicableRange }),
          ...(testId === undefined ? {} : { testId }),
          ...(band === undefined ? {} : { band }),
          ...(measuredDeviationPct === undefined
            ? {}
            : { measuredDeviationPct }),
          ...(reviewer === undefined ? {} : { reviewer }),
        });
      }
      for (const [key, child] of Object.entries(record)) {
        if (key === 'provenance') continue;
        visit(child, `${path}.${key}`);
      }
    };
    visit(parsed, '$');
  }
  return claims;
}

/** Runs the release report; prints JSON and returns a process exit code. */
export function runCalibrationReport(
  argv: readonly string[] = process.argv.slice(2),
  root: string = ROOT,
): number {
  const claims = collectCalibrationClaims(root);
  const report = buildCalibrationReport(claims);
  const gate = calibrationReleaseGate(claims, {
    acceptProvisional: argv.includes('--accept-provisional'),
  });
  console.log(
    JSON.stringify(
      {
        kind: 'calibration_report',
        status: gate.status,
        gate: {
          ok: gate.ok,
          reason: gate.reason,
          blockerCount: gate.blockers.length,
        },
        summary: report.summary,
        bySource: report.bySource,
        byConfidence: report.byConfidence,
        metadataGaps: report.metadataGaps,
        blockers: report.blockers.slice(0, 50),
      },
      null,
      2,
    ),
  );
  if (argv.includes('--strict') && !gate.ok) {
    console.error(gate.reason);
    return 1;
  }
  return 0;
}

if (import.meta.main) {
  process.exitCode = runCalibrationReport();
}
